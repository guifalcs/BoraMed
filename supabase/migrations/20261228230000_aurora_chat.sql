-- Chat da Aurora: conversa, limites por gasto, proteções, avaliações e métricas.
-- Decisões e números em docs/aurora-chat.md.
-- Nada aqui é escrito direto pelo aluno: conversa e gasto passam pela Edge Function
-- `aurora-chat` (service_role) e a avaliação passa por RPC.

-- ── Tabelas ───────────────────────────────────────────────────────────────────

create table public.aurora_conversa (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  titulo text not null check (char_length(titulo) between 1 and 120),
  -- Questão que abriu a conversa. O contexto é lido do banco a cada mensagem.
  tentativa_resposta_id uuid references public.tentativa_resposta(id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index aurora_conversa_user_idx on public.aurora_conversa (user_id, atualizado_em desc);
create index aurora_conversa_tentativa_resposta_idx on public.aurora_conversa (tentativa_resposta_id);

create table public.aurora_mensagem (
  id uuid primary key default gen_random_uuid(),
  conversa_id uuid not null references public.aurora_conversa(id) on delete cascade,
  -- Pergunta e resposta entram na mesma transação (mesmo `now()`): a ordem vem daqui.
  ordem bigint generated always as identity,
  papel text not null check (papel in ('user', 'assistant')),
  texto text not null,
  cartoes jsonb not null default '[]'::jsonb,
  fontes jsonb not null default '[]'::jsonb,
  criado_em timestamptz not null default now()
);
create index aurora_mensagem_conversa_idx on public.aurora_mensagem (conversa_id, ordem);

-- Uma linha por resposta ou bloqueio. Sem texto da conversa. Plano, cidade e período são os
-- do momento do uso: quem muda de plano não leva o histórico junto.
create table public.aurora_evento (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  tipo text not null check (tipo in ('resposta', 'falha', 'pausa', 'limite_sessao', 'limite_semana', 'limite_teto')),
  origem text check (origem in ('aba', 'discursiva', 'objetiva')),
  fora boolean not null default false,
  cartao_avancado boolean not null default false,
  ferramentas text[] not null default '{}',
  buscas integer not null default 0,
  modelo text,
  provedor text,
  tokens_entrada integer not null default 0,
  tokens_cache integer not null default 0,
  tokens_saida integer not null default 0,
  custo_usd numeric not null default 0 check (custo_usd >= 0),
  duracao_ms integer,
  plano text not null check (plano in ('gratuito', 'essencial', 'avancado')),
  cidade text,
  periodo smallint,
  criado_em timestamptz not null default now()
);
create index aurora_evento_criado_em_idx on public.aurora_evento (criado_em desc);
create index aurora_evento_user_idx on public.aurora_evento (user_id, criado_em desc);

create table public.aurora_uso (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  sessao_inicio timestamptz,
  sessao_gasto numeric not null default 0,
  semana date,
  semana_gasto numeric not null default 0,
  respondendo_desde timestamptz,
  fora_seguidas integer not null default 0,
  pausa_ate timestamptz,
  criado_em timestamptz not null default now()
);

-- Cada mudança é uma linha nova: vale a mais recente, e o histórico fica de graça.
create table public.aurora_limite (
  id uuid primary key default gen_random_uuid(),
  parte numeric not null check (parte between 0.03 and 0.15),
  liquido_essencial numeric not null check (liquido_essencial > 0),
  liquido_avancado numeric not null check (liquido_avancado > 0),
  dolar numeric not null check (dolar > 0),
  teto_mensal_usd numeric not null check (teto_mensal_usd between 0 and 1000),
  criado_por uuid references public.profiles(id) on delete set null,
  criado_em timestamptz not null default now()
);
create index aurora_limite_criado_por_idx on public.aurora_limite (criado_por);
create index aurora_limite_criado_em_idx on public.aurora_limite (criado_em desc);
-- 8% do líquido médio por semestre de ago a dez/2026, já sem taxa e cupom.
insert into public.aurora_limite (parte, liquido_essencial, liquido_avancado, dolar, teto_mensal_usd)
values (0.08, 68.94, 231.57, 6, 30);

create table public.aurora_avaliacao (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  tipo text not null check (tipo in ('geral', 'correcao')),
  semana date not null,
  tentativa_resposta_id uuid references public.tentativa_resposta(id) on delete set null,
  estrelas smallint not null check (estrelas between 1 and 5),
  relato text check (char_length(relato) between 1 and 1000),
  -- Só na correção, e só com relato: resposta do aluno e correção, para a equipe entender o caso.
  trecho jsonb,
  modelo text,
  plano text not null check (plano in ('gratuito', 'essencial', 'avancado')),
  cidade text,
  periodo smallint,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check (tipo = 'correcao' or (tentativa_resposta_id is null and trecho is null))
);
create unique index aurora_avaliacao_geral_key on public.aurora_avaliacao (user_id, semana) where tipo = 'geral';
create unique index aurora_avaliacao_correcao_key on public.aurora_avaliacao (user_id, tentativa_resposta_id) where tipo = 'correcao';
create index aurora_avaliacao_tentativa_resposta_idx on public.aurora_avaliacao (tentativa_resposta_id);
create index aurora_avaliacao_atualizado_idx on public.aurora_avaliacao (atualizado_em desc);

-- ── RLS e grants ──────────────────────────────────────────────────────────────

alter table public.aurora_conversa enable row level security;
alter table public.aurora_mensagem enable row level security;
alter table public.aurora_evento enable row level security;
alter table public.aurora_uso enable row level security;
alter table public.aurora_limite enable row level security;
alter table public.aurora_avaliacao enable row level security;

revoke all on public.aurora_conversa, public.aurora_mensagem, public.aurora_evento, public.aurora_uso,
  public.aurora_limite, public.aurora_avaliacao from public, anon, authenticated;
grant select, delete on public.aurora_conversa to authenticated;
grant select on public.aurora_mensagem, public.aurora_avaliacao, public.aurora_limite to authenticated;
grant all on public.aurora_conversa, public.aurora_mensagem, public.aurora_evento, public.aurora_uso,
  public.aurora_limite, public.aurora_avaliacao to service_role;

-- Só o dono. Nem o admin lê conversa: o painel trabalha com `aurora_evento`, que não tem texto.
create policy aurora_conversa_select_own on public.aurora_conversa for select to authenticated
  using (user_id = (select auth.uid()) and not (select public.is_banned()));
create policy aurora_conversa_delete_own on public.aurora_conversa for delete to authenticated
  using (user_id = (select auth.uid()) and not (select public.is_banned()));
create policy aurora_mensagem_select_own on public.aurora_mensagem for select to authenticated
  using (not (select public.is_banned()) and exists (
    select 1 from public.aurora_conversa c where c.id = conversa_id and c.user_id = (select auth.uid())));
create policy aurora_avaliacao_select_own on public.aurora_avaliacao for select to authenticated
  using (user_id = (select auth.uid()));
create policy aurora_limite_select_admin on public.aurora_limite for select to authenticated
  using ((select public.is_admin()));

comment on table public.aurora_evento is 'Uma linha por resposta ou bloqueio do chat da Aurora, sem texto. Leitura só por admin_aurora_dados().';
comment on table public.aurora_uso is 'Janelas de gasto do chat (5 h e semana), pausa e vez. Escrita só pela Edge Function aurora-chat.';

-- Conta excluída: a nota fica para a média, o que a pessoa escreveu some.
create function public.aurora_avaliacao_anonimizar() returns trigger
  language plpgsql set search_path to 'public', 'pg_temp' as $$
begin
  if new.user_id is null and old.user_id is not null then
    new.relato := null; new.trecho := null;
  end if;
  return new;
end $$;
revoke all on function public.aurora_avaliacao_anonimizar() from public, anon, authenticated;
create trigger aurora_avaliacao_anonimizar before update of user_id on public.aurora_avaliacao
  for each row execute function public.aurora_avaliacao_anonimizar();

-- ── Limites e uso ─────────────────────────────────────────────────────────────

-- Semana = (líquido do semestre × parte) ÷ 26 semanas; sessão de 5 h = um terço da semana.
create function public.aurora_teto_semana(p_plano text) returns numeric
  language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select case p_plano when 'avancado' then l.liquido_avancado when 'essencial' then l.liquido_essencial else 0 end
    * l.parte / 26 / l.dolar
  from public.aurora_limite l order by l.criado_em desc, l.id limit 1;
$$;

create function public.aurora_semana_atual() returns date
  language sql stable set search_path to 'public', 'pg_temp' as $$
  select date_trunc('week', now() at time zone 'America/Sao_Paulo')::date;
$$;

/* O que o aluno pode saber: porcentagens e horários, nunca dinheiro. */
create function public.aurora_estado(p_user_id uuid, p_plano text) returns jsonb
  language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  with teto as (select nullif(public.aurora_teto_semana(p_plano), 0) as semana),
  u as (
    select
      case when x.sessao_inicio > now() - interval '5 hours' then x.sessao_inicio end as inicio,
      case when x.sessao_inicio > now() - interval '5 hours' then x.sessao_gasto else 0 end as sessao,
      case when x.semana = public.aurora_semana_atual() then x.semana_gasto else 0 end as semana,
      case when x.pausa_ate > now() then x.pausa_ate end as pausa
    from (select 1) um left join public.aurora_uso x on x.user_id = p_user_id
  )
  select jsonb_build_object(
    'nivel', p_plano,
    'ativo', coalesce((select a.ativo from public.ia_agente a where a.slug = 'aurora-chat'), false),
    'sessao', jsonb_build_object('usado', round(least(1, coalesce(u.sessao * 3 / teto.semana, 0)), 4), 'volta', u.inicio + interval '5 hours'),
    'semana', jsonb_build_object('usado', round(least(1, coalesce(u.semana / teto.semana, 0)), 4),
      'volta', (public.aurora_semana_atual() + 7)::timestamp at time zone 'America/Sao_Paulo'),
    'pausa', u.pausa)
  from u, teto;
$$;

create function public.aurora_uso_atual() returns jsonb
  language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $$
begin
  if auth.uid() is null then raise exception 'Usuario nao autenticado' using errcode = 'P0001'; end if;
  return public.aurora_estado(auth.uid(), public.nivel_acesso());
end $$;

/* Reserva a vez de responder ou diz por que não. O plano chega da Edge Function, que o lê
   com o token do aluno (`nivel_acesso()` devolve 'gratuito' para service_role). */
create function public.aurora_reservar(p_user_id uuid, p_plano text) returns jsonb
  language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare
  u public.aurora_uso%rowtype;
  v_teto numeric := public.aurora_teto_semana(p_plano);
  v_semana date := public.aurora_semana_atual();
  v_motivo text;
begin
  if p_plano is null or p_plano not in ('essencial', 'avancado') then
    return jsonb_build_object('ok', false, 'motivo', 'plano');
  end if;
  insert into public.aurora_uso (user_id) values (p_user_id) on conflict (user_id) do nothing;
  select * into u from public.aurora_uso where user_id = p_user_id for update;
  if u.semana is distinct from v_semana then u.semana := v_semana; u.semana_gasto := 0; end if;
  if u.sessao_inicio is null or u.sessao_inicio <= now() - interval '5 hours' then
    u.sessao_inicio := null; u.sessao_gasto := 0;
  end if;

  v_motivo := case
    when public.is_banned(p_user_id) then 'banido'
    when not coalesce((select a.ativo from public.ia_agente a where a.slug = 'aurora-chat'), false) then 'desligada'
    -- Resposta que morreu no meio (deploy, tempo esgotado) solta a vez depois de 3 minutos.
    when u.respondendo_desde > now() - interval '3 minutes' then 'ocupada'
    when u.pausa_ate > now() then 'pausa'
    when u.semana_gasto >= v_teto then 'semana'
    when u.sessao_gasto >= v_teto / 3 then 'sessao'
    -- Freio geral: protege o saldo do provedor, que é o mesmo da correção das discursivas.
    when (select coalesce(sum(e.custo_usd), 0) from public.aurora_evento e
          where e.criado_em >= date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo')
      >= (select l.teto_mensal_usd from public.aurora_limite l order by l.criado_em desc, l.id limit 1) then 'teto'
  end;

  if v_motivo is null then
    update public.aurora_uso set respondendo_desde = now(), sessao_inicio = coalesce(u.sessao_inicio, now()),
      sessao_gasto = u.sessao_gasto, semana = u.semana, semana_gasto = u.semana_gasto where user_id = p_user_id;
    return jsonb_build_object('ok', true);
  end if;

  -- No máximo um registro por minuto: insistir contra o limite não enche a tabela.
  if v_motivo in ('semana', 'sessao', 'teto') and not exists (
    select 1 from public.aurora_evento e where e.user_id = p_user_id and e.tipo = 'limite_' || v_motivo
      and e.criado_em > now() - interval '1 minute') then
    insert into public.aurora_evento (user_id, tipo, plano, cidade, periodo)
    select p_user_id, 'limite_' || v_motivo, p_plano, p.faculdade_unidade, p.periodo from public.profiles p where p.id = p_user_id;
  end if;
  return jsonb_build_object('ok', false, 'motivo', v_motivo, 'uso', public.aurora_estado(p_user_id, p_plano));
end $$;

/* Fecha a vez numa transação só: debita o custo real, registra o evento, conta bobeira e salva a conversa. */
create function public.aurora_concluir(p_user_id uuid, p_plano text, p_evento jsonb, p_conversa jsonb default null) returns jsonb
  language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare
  v_custo numeric := greatest(coalesce((p_evento->>'custo_usd')::numeric, 0), 0);
  v_fora boolean := coalesce((p_evento->>'fora')::boolean, false);
  v_ok boolean := p_evento->>'tipo' = 'resposta';
  v_semana date := public.aurora_semana_atual();
  v_perfil public.profiles%rowtype;
  v_teto numeric := public.aurora_teto_semana(p_plano);
  v_uso public.aurora_uso%rowtype;
  v_conversa uuid;
begin
  select * into v_perfil from public.profiles where id = p_user_id;
  if not found then return null; end if; -- conta excluída no meio da resposta

  update public.aurora_uso u set
    respondendo_desde = null,
    sessao_gasto = u.sessao_gasto + v_custo,
    semana_gasto = case when u.semana = v_semana then u.semana_gasto else 0 end + v_custo,
    semana = v_semana,
    -- 5 mensagens seguidas fora do assunto: pausa de 10 minutos. Pergunta de estudo zera a conta.
    fora_seguidas = case when not v_ok then u.fora_seguidas when not v_fora or u.fora_seguidas >= 4 then 0 else u.fora_seguidas + 1 end,
    pausa_ate = case when v_ok and v_fora and u.fora_seguidas >= 4 then now() + interval '10 minutes' else u.pausa_ate end
  where u.user_id = p_user_id
  returning u.* into v_uso;

  insert into public.aurora_evento (user_id, tipo, origem, fora, cartao_avancado, ferramentas, buscas, modelo, provedor,
    tokens_entrada, tokens_cache, tokens_saida, custo_usd, duracao_ms, plano, cidade, periodo)
  values (p_user_id, case when v_ok then 'resposta' else 'falha' end, p_evento->>'origem', v_fora,
    coalesce((p_evento->>'cartao_avancado')::boolean, false),
    array(select jsonb_array_elements_text(coalesce(p_evento->'ferramentas', '[]'::jsonb))),
    coalesce((p_evento->>'buscas')::integer, 0), p_evento->>'modelo', p_evento->>'provedor',
    coalesce((p_evento->>'tokens_entrada')::integer, 0), coalesce((p_evento->>'tokens_cache')::integer, 0),
    coalesce((p_evento->>'tokens_saida')::integer, 0), v_custo, (p_evento->>'duracao_ms')::integer,
    p_plano, v_perfil.faculdade_unidade, v_perfil.periodo);
  -- O limite é contado aqui, quando o gasto cruza a linha: a tela fecha o campo e quase ninguém chega a insistir.
  insert into public.aurora_evento (user_id, tipo, plano, cidade, periodo)
  select p_user_id, x.tipo, p_plano, v_perfil.faculdade_unidade, v_perfil.periodo
  from (values ('pausa', v_uso.pausa_ate > now()), ('limite_sessao', v_uso.sessao_gasto >= v_teto / 3), ('limite_semana', v_uso.semana_gasto >= v_teto)) x(tipo, vale)
  where x.vale;

  if v_ok and p_conversa is not null then
    if p_conversa->>'id' is null then
      insert into public.aurora_conversa (user_id, titulo, tentativa_resposta_id)
      values (p_user_id, left(coalesce(nullif(btrim(p_conversa->>'titulo'), ''), 'Conversa'), 120), (p_conversa->>'tentativa_resposta_id')::uuid)
      returning id into v_conversa;
    else
      -- Apagada enquanto a Aurora respondia: não volta sozinha.
      update public.aurora_conversa set atualizado_em = now()
      where id = (p_conversa->>'id')::uuid and user_id = p_user_id returning id into v_conversa;
    end if;
    if v_conversa is not null then
      insert into public.aurora_mensagem (conversa_id, papel, texto) values (v_conversa, 'user', p_conversa->>'pergunta');
      insert into public.aurora_mensagem (conversa_id, papel, texto, cartoes, fontes)
      values (v_conversa, 'assistant', p_conversa->>'resposta', coalesce(p_conversa->'cartoes', '[]'::jsonb), coalesce(p_conversa->'fontes', '[]'::jsonb));
    end if;
  end if;
  return jsonb_build_object('conversa_id', v_conversa, 'uso', public.aurora_estado(p_user_id, p_plano));
end $$;

-- ── O que a Aurora pode ler do aluno ──────────────────────────────────────────

-- Assinante, não banido. Usada pelas leituras abaixo, que também são chamáveis direto pelo PostgREST.
create function public.aurora_exigir_assinante() returns uuid
  language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $$
begin
  if auth.uid() is null then raise exception 'Usuario nao autenticado' using errcode = 'P0001'; end if;
  if public.is_banned() then raise exception 'Usuario banido' using errcode = 'P0009'; end if;
  if public.nivel_acesso() = 'gratuito' then
    raise exception 'subscription_required: assinatura ativa necessaria' using errcode = 'P0009';
  end if;
  return auth.uid();
end $$;

/* A questão que abre a conversa, com gabarito: só do próprio aluno e só com a prova finalizada. */
create function public.aurora_contexto_questao(p_tentativa_resposta_id uuid) returns jsonb
  language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $$
declare
  v_uid uuid := public.aurora_exigir_assinante();
  v jsonb;
begin
  select jsonb_strip_nulls(jsonb_build_object(
      'formato', case when q.formato = 'resposta_aberta_curta' then 'discursiva' else 'objetiva' end,
      'temas', (select jsonb_agg(t.nome order by t.nome) from public.questao_tema qt join public.tema t on t.id = qt.tema_id where qt.questao_id = q.id),
      'enunciado', concat_ws(E'\n\n', nullif(btrim(q.enunciado_apoio), ''), q.enunciado),
      -- A IA não vê a imagem: precisa saber que ela existe para não inventar o que há nela.
      'imagem_que_voce_nao_ve', case when q.imagem_url is not null
          or exists (select 1 from public.alternativa a where a.questao_id = q.id and a.imagem_url is not null)
        then coalesce(nullif(btrim(q.imagem_legenda), ''), 'sem legenda') end,
      'anulada', case when q.anulada or tr.anulada_usuario then true end,
      'explicacao', q.explicacao))
    || case when q.formato = 'resposta_aberta_curta' then jsonb_strip_nulls(jsonb_build_object(
      'resposta_modelo', q.resposta_modelo, 'resposta_do_aluno', coalesce(nullif(btrim(tr.resposta_texto), ''), '(em branco)'),
      'nota', rc.pontos, 'feedback', rc.feedback, 'pontos_atendidos', rc.pontos_atendidos, 'pontos_faltantes', rc.pontos_faltantes, 'erros', rc.erros))
    else jsonb_build_object('alternativas', (
      select coalesce(jsonb_agg(jsonb_build_object('letra', a.letra, 'texto', a.texto, 'correta', a.correta,
        'escolhida', coalesce(a.id = tr.alternativa_id, false)) order by a.ordem), '[]'::jsonb)
      from public.alternativa a where a.questao_id = q.id)) end
  into v
  from public.tentativa_resposta tr
  join public.tentativa t on t.id = tr.tentativa_id
  join public.questao q on q.id = tr.questao_id
  left join public.resposta_correcao rc on rc.tentativa_resposta_id = tr.id and rc.status = 'corrigida'
  where tr.id = p_tentativa_resposta_id and t.user_id = v_uid and t.status = 'finalizada' and t.modo <> 'visualizar';
  if v is null then raise exception 'questao_nao_encontrada' using errcode = 'P0002'; end if;
  return v;
end $$;

/* Até 6 questões erradas de um simulado finalizado, já enxutas: o que a IA lê é o que a gente paga. */
create function public.aurora_erros_simulado(p_tentativa_id uuid) returns jsonb
  language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $$
declare
  v_uid uuid := public.aurora_exigir_assinante();
  v_nota numeric;
  v jsonb;
begin
  select t.nota into v_nota from public.tentativa t
  where t.id = p_tentativa_id and t.user_id = v_uid and t.status = 'finalizada' and t.modo <> 'visualizar';
  if not found then raise exception 'simulado_nao_encontrado' using errcode = 'P0002'; end if;

  with erradas as (
    select tr.id, tr.questao_id, tr.alternativa_id, tr.resposta_texto, tr.ordem_na_tentativa
    from public.tentativa_resposta tr join public.questao q on q.id = tr.questao_id
    where tr.tentativa_id = p_tentativa_id and not tr.anulada_usuario and not q.anulada
      -- Mesma régua do caderno de erros: abaixo de 70 conta como erro.
      and coalesce(tr.pontos::numeric, tr.correta::int * 100, 0) < 70
  ), temas as (
    select t.nome, count(*) as n from erradas e join public.questao_tema qt on qt.questao_id = e.questao_id
    join public.tema t on t.id = qt.tema_id group by t.nome
  )
  select jsonb_build_object(
    'nota', v_nota,
    'total_erradas', (select count(*) from erradas),
    'erradas_por_tema', (select coalesce(jsonb_object_agg(nome, n), '{}'::jsonb) from temas),
    'mostrando', least(6, (select count(*) from erradas)),
    'erradas', (select coalesce(jsonb_agg(x.item order by x.ordem, x.id), '[]'::jsonb) from (
      select e.id, e.ordem_na_tentativa as ordem, jsonb_build_object(
        'temas', (select coalesce(jsonb_agg(t.nome order by t.nome), '[]'::jsonb) from public.questao_tema qt join public.tema t on t.id = qt.tema_id where qt.questao_id = q.id),
        'enunciado', left(concat_ws(E'\n', nullif(btrim(q.enunciado_apoio), ''), q.enunciado), 900),
        'marcou', coalesce((select a.texto from public.alternativa a where a.id = e.alternativa_id), left(nullif(btrim(e.resposta_texto), ''), 600), '(em branco)'),
        'correta', coalesce((select string_agg(a.texto, ' | ' order by a.ordem) from public.alternativa a where a.questao_id = q.id and a.correta), left(q.resposta_modelo, 600)),
        'explicacao', left(q.explicacao, 900)) as item
      from erradas e join public.questao q on q.id = e.questao_id
      order by e.ordem_na_tentativa, e.id limit 6) x))
  into v;
  return v;
end $$;

-- ── Avaliação ─────────────────────────────────────────────────────────────────

create function public.aurora_avaliar(p_tipo text, p_estrelas integer, p_relato text default null, p_tentativa_resposta_id uuid default null)
  returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare
  v_uid uuid := auth.uid();
  v_relato text := nullif(btrim(coalesce(p_relato, '')), '');
  v_semana date := public.aurora_semana_atual();
  v_perfil public.profiles%rowtype;
  v_trecho jsonb;
  v_modelo text;
  v_id uuid;
begin
  if v_uid is null then raise exception 'Usuario nao autenticado' using errcode = 'P0001'; end if;
  if public.is_banned() then raise exception 'Usuario banido' using errcode = 'P0009'; end if;
  if p_estrelas is null or p_estrelas not between 1 and 5 or p_tipo is null or p_tipo not in ('geral', 'correcao') or char_length(v_relato) > 1000 then
    raise exception 'avaliacao_invalida' using errcode = 'P0004';
  end if;

  if p_tipo = 'geral' then
    perform public.aurora_exigir_assinante(); -- o gratuito não tem o chat
    select e.modelo into v_modelo from public.aurora_evento e
    where e.user_id = v_uid and e.tipo = 'resposta' order by e.criado_em desc limit 1;
  else
    select jsonb_build_object('resposta_do_aluno', tr.resposta_texto, 'nota', rc.pontos, 'feedback', rc.feedback), rc.modelo
    into v_trecho, v_modelo
    from public.resposta_correcao rc
    join public.tentativa_resposta tr on tr.id = rc.tentativa_resposta_id
    join public.tentativa t on t.id = tr.tentativa_id
    where rc.tentativa_resposta_id = p_tentativa_resposta_id and t.user_id = v_uid and rc.status = 'corrigida';
    if not found then raise exception 'correcao_nao_encontrada' using errcode = 'P0002'; end if;
  end if;

  select * into v_perfil from public.profiles where id = v_uid;
  -- Mudar só a nota mantém o relato que já foi enviado.
  update public.aurora_avaliacao a set estrelas = p_estrelas, relato = coalesce(v_relato, a.relato),
    trecho = case when v_relato is not null and p_tipo = 'correcao' then v_trecho else a.trecho end, atualizado_em = now()
  where a.user_id = v_uid and a.tipo = p_tipo
    and case when p_tipo = 'geral' then a.semana = v_semana else a.tentativa_resposta_id = p_tentativa_resposta_id end
  returning a.id into v_id;
  if v_id is null then
    insert into public.aurora_avaliacao (user_id, tipo, semana, tentativa_resposta_id, estrelas, relato, trecho, modelo, plano, cidade, periodo)
    values (v_uid, p_tipo, v_semana, case when p_tipo = 'correcao' then p_tentativa_resposta_id end, p_estrelas, v_relato,
      case when v_relato is not null and p_tipo = 'correcao' then v_trecho end, v_modelo, public.nivel_acesso(), v_perfil.faculdade_unidade, v_perfil.periodo);
  end if;
  return jsonb_build_object('estrelas', p_estrelas);
end $$;

-- ── Admin ─────────────────────────────────────────────────────────────────────

create function public.admin_aurora_salvar_limite(p_parte numeric, p_teto_mensal_usd numeric) returns void
  language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
begin
  if not public.is_admin() then raise exception 'permission_denied'; end if;
  insert into public.aurora_limite (parte, liquido_essencial, liquido_avancado, dolar, teto_mensal_usd, criado_por)
  select p_parte, l.liquido_essencial, l.liquido_avancado, l.dolar, p_teto_mensal_usd, auth.uid()
  from public.aurora_limite l order by l.criado_em desc, l.id limit 1;
end $$;

/* Uso por aluno e por dia, sem texto de conversa. Os cortes são somados na tela.
   shortcut: devolve linhas por aluno/dia; somar aqui quando passar de uns 2 mil alunos ativos. */
create function public.admin_aurora_dados(p_dias integer default 30) returns jsonb
  language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $$
declare
  v_dias integer := least(greatest(coalesce(p_dias, 30), 1), 366);
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_desde timestamptz := (v_hoje - v_dias + 1)::timestamp at time zone 'America/Sao_Paulo';
begin
  if not public.is_admin() then raise exception 'permission_denied'; end if;
  return (
    with uso as (
      select e.user_id, (e.criado_em at time zone 'America/Sao_Paulo')::date as dia, 'chat' as fonte, e.plano, e.cidade, e.periodo,
        count(*) filter (where e.tipo = 'resposta') as n, sum(e.custo_usd) as custo,
        sum(e.tokens_entrada) as entrada, sum(e.tokens_cache) as cache, sum(e.buscas) as buscas,
        count(*) filter (where e.fora) as fora, count(*) filter (where e.tipo = 'pausa') as pausas,
        count(*) filter (where e.tipo = 'falha') as falhas, count(*) filter (where e.cartao_avancado) as cartoes,
        count(*) filter (where e.tipo = 'resposta' and e.origem = 'aba') as aba,
        count(*) filter (where e.tipo = 'resposta' and e.origem = 'discursiva') as discursiva,
        count(*) filter (where e.tipo = 'resposta' and e.origem = 'objetiva') as objetiva,
        bool_or(e.tipo = 'limite_sessao') as bateu_sessao, bool_or(e.tipo = 'limite_semana') as bateu_semana
      from public.aurora_evento e where e.criado_em >= v_desde and e.user_id is not null
      group by 1, 2, 4, 5, 6
      union all
      -- Correção não guarda o plano da época: vem da assinatura que valia no dia. Cidade e período são os atuais.
      select t.user_id, (rc.criado_em at time zone 'America/Sao_Paulo')::date, 'correcao',
        coalesce((select coalesce(pl.tier, 'avancado') from public.assinatura a left join public.plano pl on pl.id = a.plano_id
          where a.user_id = t.user_id and a.status in ('authorized', 'cancelled') and coalesce(a.data_inicio, a.criado_em) <= rc.criado_em
            and (a.proxima_cobranca is null or a.proxima_cobranca >= rc.criado_em)
          order by coalesce(a.data_inicio, a.criado_em) desc limit 1), 'gratuito'),
        p.faculdade_unidade, p.periodo, count(*), sum(coalesce(rc.custo_usd, 0)), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, false, false
      from public.resposta_correcao rc
      join public.tentativa_resposta tr on tr.id = rc.tentativa_resposta_id
      join public.tentativa t on t.id = tr.tentativa_id
      join public.profiles p on p.id = t.user_id
      where rc.status = 'corrigida' and rc.criado_em >= v_desde
      group by 1, 2, 4, 5, 6
    ),
    notas as (
      select a.* from public.aurora_avaliacao a where a.atualizado_em >= v_desde
    ),
    ativos as (
      select user_id from uso union select user_id from notas where user_id is not null
      union select l.user_id from public.acesso_log l where l.ultimo_em >= v_desde
      union select t.user_id from public.tentativa t where t.iniciada_em >= v_desde
    )
    select jsonb_build_object(
      'hoje', v_hoje, 'dias', v_dias,
      'limite', (select to_jsonb(l) - 'criado_por' from public.aurora_limite l order by l.criado_em desc, l.id limit 1),
      'gasto_mes_usd', (select coalesce(sum(e.custo_usd), 0) from public.aurora_evento e
        where e.criado_em >= date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo'),
      'alunos', (select coalesce(jsonb_agg(jsonb_build_object(
          'id', p.id, 'nome', coalesce(nullif(btrim(p.nome_completo), ''), split_part(p.email, '@', 1)), 'email', p.email,
          'equipe', p.papel <> 'aluno', 'plano', public.nivel_acesso(p.id), 'cidade', p.faculdade_unidade, 'periodo', p.periodo)), '[]'::jsonb)
        from public.profiles p where p.id in (select user_id from ativos)),
      'uso', (select coalesce(jsonb_agg(to_jsonb(u)), '[]'::jsonb) from uso u),
      'avaliacoes', (select coalesce(jsonb_agg(jsonb_build_object(
          'id', n.id, 'user_id', n.user_id, 'tipo', n.tipo, 'estrelas', n.estrelas, 'relato', n.relato, 'trecho', n.trecho,
          'plano', n.plano, 'cidade', n.cidade, 'periodo', n.periodo, 'dia', (n.atualizado_em at time zone 'America/Sao_Paulo')::date)
          order by n.atualizado_em desc), '[]'::jsonb) from notas n)));
end $$;

-- ── Quem pode chamar o quê ────────────────────────────────────────────────────

revoke all on function public.aurora_teto_semana(text), public.aurora_semana_atual(), public.aurora_estado(uuid, text),
  public.aurora_reservar(uuid, text), public.aurora_concluir(uuid, text, jsonb, jsonb), public.aurora_exigir_assinante()
  from public, anon, authenticated;
grant execute on function public.aurora_reservar(uuid, text), public.aurora_concluir(uuid, text, jsonb, jsonb) to service_role;

revoke all on function public.aurora_uso_atual(), public.aurora_contexto_questao(uuid), public.aurora_erros_simulado(uuid),
  public.aurora_avaliar(text, integer, text, uuid), public.admin_aurora_salvar_limite(numeric, numeric), public.admin_aurora_dados(integer)
  from public, anon;
grant execute on function public.aurora_uso_atual(), public.aurora_contexto_questao(uuid), public.aurora_erros_simulado(uuid),
  public.aurora_avaliar(text, integer, text, uuid), public.admin_aurora_salvar_limite(numeric, numeric), public.admin_aurora_dados(integer)
  to authenticated, service_role;

-- Liga/desliga e regras extras do chat, no mesmo lugar do agente da correção (/admin/ia).
insert into public.ia_agente (slug, nome, ativo, temperatura, max_resposta_chars)
values ('aurora-chat', 'Aurora (chat)', true, 0.3, 2000)
on conflict (slug) do nothing;
