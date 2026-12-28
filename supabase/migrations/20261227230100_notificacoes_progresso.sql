-- Notificações de progresso. Guia: docs/notificacoes.md
--   ao fechar a nota de um simulado: semanas seguidas, recorde, marco de questões, 3/5/7 dias na semana
--   segunda, 9h: resumo da semana anterior, só para quem treinou nela
-- A unidade é a semana, não o dia: o aluno típico treina 2 dias por semana, e
-- sequência diária viraria aviso de fracasso. Nada aqui compara para baixo.

create function public.notificacao_proximo_marco(p_questoes bigint)
returns integer language sql immutable
set search_path to 'public', 'pg_temp' as $$
  select min(m) from unnest(array[50, 100, 250, 500, 1000, 2500, 5000, 10000, 20000]) m where m > p_questoes;
$$;

-- ─── Ao fechar a nota ───────────────────────────────────────────────────────
create function public.notificar_progresso()
returns trigger language plpgsql security definer
set search_path to 'public', 'pg_temp' as $$
declare
  v_dia date := (new.finalizada_em at time zone 'America/Sao_Paulo')::date;
  v_antes bigint; v_marco int; v_dias int; v_semanas int; v_recorde numeric; v_provas int;
  v_primeiro_do_dia boolean;
  v_frases text[] := '{}';
begin
  with t as (
    select x.total_respondidas, (x.finalizada_em at time zone 'America/Sao_Paulo')::date as dia
      from public.tentativa x
     where x.user_id = new.user_id and x.id <> new.id and x.status = 'finalizada' and x.modo <> 'visualizar' and x.total_respondidas > 0
  ), semana as (  -- semanas distintas com treino; a ilha que termina nesta é a sequência
    select date_trunc('week', dia)::date as s from t union select date_trunc('week', v_dia)::date
  )
  select (select coalesce(sum(total_respondidas), 0) from t),
         (select count(distinct dia) + 1 from t where dia between date_trunc('week', v_dia)::date and v_dia - 1),
         not exists (select 1 from t where dia = v_dia),
         (select count(*) from (select s, row_number() over (order by s desc) as n from semana where s <= v_dia) i
           where s = date_trunc('week', v_dia)::date - 7 * (n - 1)::int)
    into v_antes, v_dias, v_primeiro_do_dia, v_semanas;

  if v_primeiro_do_dia and v_dias = 1 and v_semanas >= 2 then
    v_frases := v_frases || (v_semanas || ' semanas seguidas treinando');
  end if;

  -- Recorde só vale em prova inédita, no modo simulado e com 10 questões ou mais.
  if new.modo = 'simulado' and new.total_pontuaveis >= 10 and not exists (
       select 1 from public.tentativa x where x.user_id = new.user_id and x.id <> new.id
          and x.prova_id = new.prova_id and x.status = 'finalizada') then
    select max(nota), count(*) into v_recorde, v_provas from public.tentativa x
     where x.user_id = new.user_id and x.id <> new.id and x.status = 'finalizada'
       and x.modo = 'simulado' and x.total_pontuaveis >= 10;
    if v_provas >= 3 and new.nota > v_recorde then
      v_frases := v_frases || ('Sua melhor nota até agora: ' || round(new.nota) || '%');
    end if;
  end if;

  v_marco := public.notificacao_proximo_marco(v_antes);
  if v_marco <= v_antes + new.total_respondidas then
    -- Uma prova grande pode passar por dois marcos: vale o maior.
    while public.notificacao_proximo_marco(v_marco) <= v_antes + new.total_respondidas loop
      v_marco := public.notificacao_proximo_marco(v_marco);
    end loop;
    v_frases := v_frases || (v_marco || ' questões respondidas');
  end if;

  if v_primeiro_do_dia and v_dias in (3, 5, 7) then
    v_frases := v_frases || (v_dias || ' dias de treino nesta semana');
  end if;

  -- Um aviso por simulado: o primeiro feito é o título, o segundo, a mensagem.
  if cardinality(v_frases) > 0 then
    insert into public.notificacoes (user_id, tipo, titulo, mensagem, dados)
    values (new.user_id, 'conquista', v_frases[1],
            v_frases[2],
            jsonb_build_object('chave', 'progresso:' || new.id, 'link', '/dashboard/historico', 'link_label', 'Ver meu histórico'))
    on conflict do nothing;
  end if;
  return null;
exception when others then
  -- Um aviso nunca pode impedir o aluno de receber a nota.
  raise warning 'notificar_progresso: % (tentativa %)', sqlerrm, new.id;
  return null;
end $$;

create trigger trg_notificar_progresso
  after update of total_pontuaveis on public.tentativa
  for each row when (old.total_pontuaveis is null and new.total_pontuaveis is not null
                     and new.status = 'finalizada' and new.modo <> 'visualizar'
                     and new.total_respondidas > 0)  -- finalizar em branco não é treino
  execute function public.notificar_progresso();

-- ─── Resumo da semana ───────────────────────────────────────────────────────
-- p_segunda: segunda-feira da semana resumida (padrão: a que acabou).
create function public.gerar_resumo_semanal(p_segunda date default null)
returns void language plpgsql security definer
set search_path to 'public', 'pg_temp' as $$
declare
  v_ini date := coalesce(p_segunda, date_trunc('week', now() at time zone 'America/Sao_Paulo')::date - 7);
begin
  with t as materialized (
    select x.id, x.user_id, x.total_respondidas as questoes, x.pontos, x.total_pontuaveis,
           (x.finalizada_em at time zone 'America/Sao_Paulo')::date as dia
      from public.tentativa x
      join public.profiles pr on pr.id = x.user_id and pr.papel = 'aluno' and not pr.banido
     where x.status = 'finalizada' and x.modo <> 'visualizar' and x.total_respondidas > 0
       and (x.finalizada_em at time zone 'America/Sao_Paulo')::date < v_ini + 7
  ), semana as (
    select user_id,
           count(distinct dia) filter (where dia >= v_ini) as dias,
           coalesce(sum(questoes) filter (where dia >= v_ini), 0) as questoes,
           coalesce(sum(questoes) filter (where dia between v_ini - 7 and v_ini - 1), 0) as anterior,
           round(sum(pontos) filter (where dia >= v_ini) / nullif(sum(total_pontuaveis) filter (where dia >= v_ini), 0)) as acerto,
           sum(questoes) as total
      from t group by user_id
    having coalesce(sum(questoes) filter (where dia >= v_ini), 0) > 0
  ), tema as (  -- tema que mais subiu: 10+ questões na semana e 10+ antes, 10 pontos ou mais
    select distinct on (user_id) user_id, nome, antes, agora from (
      select t.user_id, te.nome,
             avg(coalesce(r.pontos, r.correta::int * 100)) filter (where t.dia < v_ini) as antes,
             avg(coalesce(r.pontos, r.correta::int * 100)) filter (where t.dia >= v_ini) as agora
        from t join semana s on s.user_id = t.user_id
        join public.tentativa_resposta r on r.tentativa_id = t.id and not r.anulada_usuario
                                        and coalesce(r.pontos, r.correta::int) is not null
        join public.questao q on q.id = r.questao_id and not q.anulada
        join public.questao_tema qt on qt.questao_id = r.questao_id
        join public.tema te on te.id = qt.tema_id
       group by t.user_id, te.id, te.nome
      having count(*) filter (where t.dia < v_ini) >= 10 and count(*) filter (where t.dia >= v_ini) >= 10
    ) x where agora - antes >= 10 order by user_id, agora - antes desc
  )
  insert into public.notificacoes (user_id, tipo, titulo, mensagem, dados)
  select s.user_id, 'info',
         'Sua semana: ' || s.questoes || case when s.questoes = 1 then ' questão' else ' questões' end
           || ' em ' || s.dias || case when s.dias = 1 then ' dia' else ' dias' end,
         coalesce(  -- uma linha só: a melhor notícia da semana
           left(te.nome, 40) || ': de ' || round(te.antes) || '% para ' || round(te.agora) || '%',
           case when s.anterior > 0 and s.questoes > s.anterior
                then (s.questoes - s.anterior) || ' a mais que na semana anterior' end,
           -- Só mostra o próximo marco quando mais uma semana igual já chega nele.
           case when public.notificacao_proximo_marco(s.total) - s.total <= s.questoes
                then 'Faltam ' || (public.notificacao_proximo_marco(s.total) - s.total)
                     || ' para chegar a ' || public.notificacao_proximo_marco(s.total) || ' questões' end,
           s.acerto || '% de acerto'),
         jsonb_build_object('chave', 'semana:' || v_ini, 'link', '/dashboard/historico', 'link_label', 'Ver meu histórico')
    from semana s left join tema te on te.user_id = s.user_id
  on conflict do nothing;
end $$;

revoke all on function public.notificacao_proximo_marco(bigint), public.notificar_progresso(),
  public.gerar_resumo_semanal(date) from public, anon, authenticated;

-- Segunda, 9h de Brasília.
select cron.schedule('resumo-semanal', '0 12 * * 1', 'select public.gerar_resumo_semanal()');
