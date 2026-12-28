-- Notificações automáticas do sino. Guia: docs/notificacoes.md
--   boas-vindas          no cadastro
--   conquista            ao desbloquear (uma por vez, mesmo com várias juntas)
--   conteúdo novo        1x por dia, um aviso por aluno, do período e do plano dele
--   plano vencendo/venceu  para quem não renova sozinho
-- O sino só alcança quem já abriu o app: "volte a treinar" é papel do e-mail.

-- ─── Dedupe: a mesma chave nunca avisa duas vezes o mesmo aluno ─────────────
create unique index notificacoes_user_chave_idx
  on public.notificacoes (user_id, (dados->>'chave')) where dados ? 'chave';

-- ─── Boas-vindas ────────────────────────────────────────────────────────────
create function public.notificar_boas_vindas()
returns trigger language plpgsql security definer
set search_path to 'public', 'pg_temp' as $$
begin
  insert into public.notificacoes (user_id, tipo, titulo, mensagem, dados)
  values (new.id, 'sistema', 'Sua conta está pronta',
          'Bora pro primeiro simulado?',
          '{"chave": "boas_vindas", "link": "/dashboard/simulados", "link_label": "Fazer um simulado"}')
  on conflict do nothing;
  return null;
end $$;

create trigger trg_notificar_boas_vindas
  after insert on public.profiles
  for each row execute function public.notificar_boas_vindas();

-- ─── Conquistas ─────────────────────────────────────────────────────────────
-- Por statement: um simulado pode desbloquear cinco de uma vez, e isso é um aviso só.
create function public.notificar_conquistas()
returns trigger language plpgsql security definer
set search_path to 'public', 'pg_temp' as $$
begin
  insert into public.notificacoes (user_id, tipo, titulo, mensagem, dados)
  select n.user_id, 'conquista',
         case when count(*) = 1 then 'Conquista desbloqueada: ' || min(c.nome)
              else 'Você desbloqueou ' || count(*) || ' conquistas' end,
         -- Uma só: o título já diz tudo.
         case when count(*) > 1 then (array_agg(c.nome order by c.ordem))[1] || ' e mais ' || count(*) - 1 end,
         '{"link": "/dashboard/competitivo", "link_label": "Ver conquistas"}'
    from novas n join public.conquista_catalogo c on c.id = n.conquista_id
   group by n.user_id;
  return null;
end $$;

create trigger trg_notificar_conquistas
  after insert on public.user_conquista
  referencing new table as novas
  for each statement execute function public.notificar_conquistas();

-- ─── Conteúdo novo ──────────────────────────────────────────────────────────
-- Registro do que já foi anunciado. Tabela à parte, e não data de criação, para
-- pegar também o que foi criado como rascunho e publicado depois.
create table public.notificacao_conteudo_avisado (
  item_id    uuid primary key,
  avisado_em timestamptz not null default now()
);
alter table public.notificacao_conteudo_avisado enable row level security;
revoke all on public.notificacao_conteudo_avisado from public, anon, authenticated;

create function public.notificacao_conteudo_visivel()
returns table (item_id uuid, tipo text, periodo integer)
language sql stable security definer
set search_path to 'public', 'pg_temp' as $$
  select id, 'material', periodo::integer from public.material_arquivo where ativo
  union all
  select id, 'deck', periodo::integer from public.flashcard_decks where oficial and publico and cards_count > 0
  union all
  select id, 'prova', periodo from public.prova
   where formato = 'nacional' and origem <> 'personalizado' and not arquivada and qtd_questoes > 0;
$$;

-- O que já está no ar hoje não é novidade.
insert into public.notificacao_conteudo_avisado (item_id)
select item_id from public.notificacao_conteudo_visivel();

-- ─── Rotina diária ──────────────────────────────────────────────────────────
create function public.gerar_notificacoes_diarias()
returns void language plpgsql security definer
set search_path to 'public', 'pg_temp' as $$
begin
  with visivel as materialized (
    select * from public.notificacao_conteudo_visivel()
  ), novo as (
    insert into public.notificacao_conteudo_avisado (item_id)
    select item_id from visivel
    on conflict do nothing
    returning item_id
  ), aluno as (
    -- Não usa nivel_acesso(): fora de uma sessão ela devolve sempre 'gratuito'.
    select pr.id, pr.periodo, exists (
             select 1 from public.assinatura a left join public.plano p on p.id = a.plano_id
              where a.user_id = pr.id and (a.plano_id is null or p.tier = 'avancado')
                and ((a.status = 'authorized' and (a.proxima_cobranca is null or a.proxima_cobranca > now()))
                  or (a.status = 'cancelled' and a.proxima_cobranca > now()))) as avancado
      from public.profiles pr join auth.users u on u.id = pr.id
     where pr.papel = 'aluno' and not pr.banido and u.email_confirmed_at is not null and u.deleted_at is null
  ), resumo as (
    select al.id,
           count(*) filter (where v.tipo = 'material') as materiais,
           count(*) filter (where v.tipo = 'deck') as decks,
           count(*) filter (where v.tipo = 'prova') as provas
      from novo n join visivel v using (item_id)
      join aluno al on (v.periodo is null or v.periodo = al.periodo)
                   and (v.tipo = 'prova' or al.avancado)  -- materiais e flashcards são do Avançado
     group by al.id
  )
  insert into public.notificacoes (user_id, tipo, titulo, mensagem, dados)
  select id, 'info', 'Chegou conteúdo novo',
         concat_ws(', ',
           case when materiais > 0 then materiais || case when materiais = 1 then ' material' else ' materiais' end end,
           case when decks > 0 then decks || case when decks = 1 then ' deck' else ' decks' end end,
           case when provas > 0 then provas || case when provas = 1 then ' prova' else ' provas' end end),
         jsonb_build_object('link', case when materiais > 0 then '/dashboard/materiais'
                                         when decks > 0 then '/dashboard/flashcards'
                                         else '/dashboard/simulados' end,
                            'link_label', 'Ver agora')
    from resumo;

  -- Mesmo público e prazos do e-mail plano_vencendo: semestral e mensal no Pix.
  with plano_atual as (
    select a.user_id, a.id, a.proxima_cobranca as vence, coalesce(p.frequency, 1) >= 6 as longo
      from public.assinatura a
      join public.plano p on p.id = a.plano_id
      join public.profiles pr on pr.id = a.user_id and pr.papel = 'aluno' and not pr.banido
     where a.status = 'authorized' and not a.cortesia
       and a.mp_preapproval_id is null and a.asaas_subscription_id is null
       and a.proxima_cobranca between now() - interval '3 days' and now() + interval '7 days'
       and not exists (select 1 from public.assinatura o
                        where o.user_id = a.user_id and o.id <> a.id and o.status in ('authorized', 'cancelled')
                          and o.proxima_cobranca > greatest(a.proxima_cobranca, now()))
  )
  insert into public.notificacoes (user_id, tipo, titulo, mensagem, dados)
  select user_id, 'aviso',
         case when vence > now()
              then 'Seu plano vence em ' || to_char(vence at time zone 'America/Sao_Paulo', 'DD/MM')
              else 'Seu plano venceu' end,
         case when vence > now()
              then 'Ele não renova sozinho.'
              else 'Seu histórico está salvo.' end,
         case when vence > now()
              then jsonb_build_object('link', '/dashboard/assinatura', 'link_label', 'Ver minha assinatura')
              else jsonb_build_object('link', '/planos', 'link_label', 'Renovar meu plano') end
         || jsonb_build_object('chave', case when vence > now() then 'vencendo:' else 'venceu:' end
                                        || id || ':' || extract(epoch from vence)::bigint)
    from plano_atual
   where longo or vence <= now() + interval '3 days'
  on conflict do nothing;
end $$;

revoke all on function public.notificar_boas_vindas(), public.notificar_conquistas(),
  public.notificacao_conteudo_visivel(), public.gerar_notificacoes_diarias() from public, anon, authenticated;

-- 9h de Brasília.
select cron.schedule('notificacoes-diarias', '0 12 * * *', 'select public.gerar_notificacoes_diarias()');
