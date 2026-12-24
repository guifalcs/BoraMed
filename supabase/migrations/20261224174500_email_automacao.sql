-- E-mails automáticos: generaliza a fila de pagamento recusado para seis fluxos.
--   pagamento_recusado  1h, 24h, 3 dias após a recusa
--   plano_vencendo      7 dias antes (3 no mensal), 1h depois e 3 dias depois de vencer
--   renovacao_recusada  na hora e 2 dias depois
--   pagamento_aprovado  na hora
--   ativacao            1, 3 e 7 dias após o cadastro, até o 1º simulado
--   inatividade         14 e 30 dias sem aparecer, só em período letivo
-- Quem envia é a edge function email-automacao, chamada pelo pg_cron. Nada sai
-- para aluno sem o secret EMAIL_AUTOMACAO_ATIVO=true.

drop function public.email_recusa_concluir(uuid, boolean, text, text);
drop function public.email_recusa_reservar(integer);
drop function public.email_recusa_inscrever();
drop function public.email_recusa_impedimento(uuid, timestamptz);

-- ─── Liga/desliga por fluxo ─────────────────────────────────────────────────
create table public.email_automacao_fluxo (
  fluxo      text primary key,
  ativo      boolean not null default true,
  marketing  boolean not null,            -- respeita descadastro, horário e limite semanal
  prioridade smallint not null            -- menor sai primeiro quando dois disputam o dia
);
insert into public.email_automacao_fluxo values
  ('pagamento_aprovado', true, false, 1),
  ('renovacao_recusada', true, false, 2),
  ('pagamento_recusado', true, true,  3),
  ('plano_vencendo',     true, true,  4),
  ('ativacao',           true, true,  5),
  ('inatividade',        true, true,  6);

-- ─── Período letivo (o "saudade" não sai nas férias) ────────────────────────
-- 2027.1: unidades da Afya começam entre 18 e 25/01; a contagem começa em 28/01
-- para o primeiro e-mail (14 dias depois) cair após o Carnaval.
-- 2027.2: estimativa, conferir quando a Afya publicar o calendário.
create table public.email_periodo_letivo (
  inicio date primary key,
  fim    date not null,
  check (fim > inicio)
);
insert into public.email_periodo_letivo values ('2027-01-28', '2027-06-18'), ('2027-08-09', '2027-11-27');

-- ─── Fila ───────────────────────────────────────────────────────────────────
alter table public.email_automacao_envio
  drop constraint email_automacao_envio_fluxo_check,
  drop column intencao_id,                -- leva junto o unique e o índice antigos
  add column chave text not null,         -- o que originou a sequência (intenção, assinatura, pagamento…)
  add constraint email_automacao_envio_fluxo_fkey foreign key (fluxo) references public.email_automacao_fluxo(fluxo),
  add constraint email_automacao_envio_unico unique (fluxo, chave, etapa);

alter table public.email_automacao_fluxo enable row level security;
alter table public.email_periodo_letivo enable row level security;
revoke all on public.email_automacao_fluxo, public.email_periodo_letivo from public, anon, authenticated;
grant all on public.email_automacao_fluxo, public.email_periodo_letivo to service_role;

-- ─── Apoio ──────────────────────────────────────────────────────────────────
-- Última vez que o aluno apareceu (treino ou acesso; suporte entrando na conta não conta).
create function public.email_ultima_atividade(p_user_id uuid)
returns timestamptz language sql stable security definer
set search_path to 'public', 'pg_temp' as $$
  select greatest(
    (select max(greatest(t.criado_em, t.finalizada_em, t.pausada_em)) from public.tentativa t where t.user_id = p_user_id),
    (select max(l.ultimo_em) from public.acesso_log l where l.user_id = p_user_id and not coalesce(l.impersonado, false)));
$$;

-- Motivo para NÃO enviar (null = pode). Reavaliado a cada rodada.
create function public.email_automacao_impedimento(p_fluxo text, p_user_id uuid, p_chave text, p_inicio timestamptz)
returns text language plpgsql stable security definer
set search_path to 'public', 'pg_temp' as $$
declare
  v_perfil record;
  v_ass public.assinatura;
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  select p.email_marketing_optout as optout, f.marketing into v_perfil
    from public.profiles p join auth.users u on u.id = p.id
    cross join public.email_automacao_fluxo f
   where p.id = p_user_id and f.fluxo = p_fluxo and p.papel = 'aluno' and not p.banido
     and p.email <> '' and u.email_confirmed_at is not null and u.deleted_at is null;
  if not found then return 'conta_inelegivel'; end if;
  if v_perfil.marketing and v_perfil.optout then return 'descadastrado'; end if;

  if p_fluxo = 'pagamento_recusado' then
    -- Não usa tem_assinatura_ativa(): pelo service_role ela devolve false.
    if exists (select 1 from public.assinatura a where a.user_id = p_user_id
                and ((a.status = 'authorized' and (a.proxima_cobranca is null or a.proxima_cobranca > now()))
                  or (a.status = 'cancelled' and a.proxima_cobranca > now()))) then return 'acesso_ativo'; end if;
    if exists (select 1 from public.pagamento g where g.user_id = p_user_id and g.criado_em >= p_inicio
                and g.status in ('approved','refunded','charged_back'))
       or exists (select 1 from public.pagamento_intencao i where i.user_id = p_user_id
                and i.atualizado_em >= p_inicio and i.status = 'aprovada') then return 'pagou'; end if;

  elsif p_fluxo = 'plano_vencendo' then
    -- chave = assinatura:vencimento (epoch)
    select * into v_ass from public.assinatura a where a.id = split_part(p_chave, ':', 1)::uuid;
    if not found or v_ass.proxima_cobranca is null
       or extract(epoch from v_ass.proxima_cobranca)::bigint::text <> split_part(p_chave, ':', 2) then return 'mudou'; end if;
    if exists (select 1 from public.assinatura a where a.user_id = p_user_id and a.id <> v_ass.id
                and a.status in ('authorized','cancelled')
                and (a.proxima_cobranca > greatest(v_ass.proxima_cobranca, now())
                  or (a.status = 'authorized' and a.proxima_cobranca is null))) then return 'renovou'; end if;
    if v_ass.status <> 'authorized' then return 'mudou'; end if;

  elsif p_fluxo = 'renovacao_recusada' then
    if not exists (select 1 from public.pagamento g where g.id = p_chave::uuid and g.status = 'rejected')
       or exists (select 1 from public.pagamento g where g.user_id = p_user_id and g.status = 'approved'
                   and coalesce(g.processado_em, g.criado_em) >= p_inicio) then return 'pagou'; end if;
    if not exists (select 1 from public.pagamento g join public.assinatura a on a.id = g.assinatura_id
                    where g.id = p_chave::uuid and a.status = 'authorized') then return 'cancelou'; end if;

  elsif p_fluxo = 'pagamento_aprovado' then
    if not exists (select 1 from public.pagamento g where g.id = p_chave::uuid and g.status = 'approved')
      then return 'estornado'; end if;

  elsif p_fluxo = 'ativacao' then
    if exists (select 1 from public.tentativa t where t.user_id = p_user_id) then return 'treinou'; end if;

  elsif p_fluxo = 'inatividade' then
    if public.email_ultima_atividade(p_user_id) > p_inicio then return 'voltou'; end if;
    if not exists (select 1 from public.email_periodo_letivo l where v_hoje between l.inicio and l.fim)
      then return 'ferias'; end if;
  end if;
  return null;
end $$;

-- ─── Entrada na fila ────────────────────────────────────────────────────────
create function public.email_automacao_inscrever(p_fluxos text[] default null)
returns integer language plpgsql security definer
set search_path to 'public', 'pg_temp' as $$
declare
  v_total integer;
  v_letivo timestamptz;
begin
  perform pg_advisory_xact_lock(hashtext('email_automacao_inscrever'));
  select l.inicio::timestamp at time zone 'America/Sao_Paulo' into v_letivo
    from public.email_periodo_letivo l
   where (now() at time zone 'America/Sao_Paulo')::date between l.inicio and l.fim;

  with candidato as (
    -- Uma sequência por pessoa a cada 30 dias: nova recusa não reinicia.
    select * from (
      select distinct on (i.user_id) 'pagamento_recusado' as fluxo, i.user_id, i.id::text as chave, i.atualizado_em as inicio,
             array[i.atualizado_em + interval '1 hour', i.atualizado_em + interval '24 hours', i.atualizado_em + interval '3 days'] as quando
      from public.pagamento_intencao i
      where i.status = 'recusada' and i.atualizado_em > now() - interval '24 hours'
        and not exists (select 1 from public.email_automacao_envio x where x.user_id = i.user_id
                         and x.fluxo = 'pagamento_recusado' and x.inicio_em > now() - interval '30 days')
      order by i.user_id, i.atualizado_em) r

    union all  -- só quem não renova sozinho: semestral e mensal avulso no Pix
    select 'plano_vencendo', a.user_id, a.id || ':' || extract(epoch from a.proxima_cobranca)::bigint, now(),
           array[a.proxima_cobranca - case when coalesce(p.frequency, 1) >= 6 then interval '7 days' else interval '3 days' end,
                 a.proxima_cobranca + interval '1 hour', a.proxima_cobranca + interval '3 days']
    from public.assinatura a join public.plano p on p.id = a.plano_id
    where a.status = 'authorized' and not a.cortesia
      and a.mp_preapproval_id is null and a.asaas_subscription_id is null
      and a.proxima_cobranca > now() - interval '3 days'
      and a.proxima_cobranca <= now() + case when coalesce(p.frequency, 1) >= 6 then interval '7 days' else interval '3 days' end

    union all  -- recorrente que já pagou ao menos uma vez
    select 'renovacao_recusada', g.user_id, g.id::text, coalesce(g.processado_em, g.criado_em),
           array[now(), now() + interval '2 days']
    from public.pagamento g join public.assinatura a on a.id = g.assinatura_id
    where g.status = 'rejected' and coalesce(g.processado_em, g.criado_em) > now() - interval '24 hours'
      and (a.asaas_subscription_id is not null or a.mp_preapproval_id is not null)
      and exists (select 1 from public.pagamento o where o.assinatura_id = a.id and o.status = 'approved')

    union all
    select 'pagamento_aprovado', g.user_id, g.id::text, coalesce(g.processado_em, g.criado_em), array[now()]
    from public.pagamento g join public.assinatura a on a.id = g.assinatura_id
    where g.status = 'approved' and coalesce(g.processado_em, g.criado_em) > now() - interval '24 hours'
      and g.status_detail is distinct from 'acesso_ja_ativo_sem_estorno'
      and g.metodo_pagamento is distinct from 'manual' and not a.cortesia

    union all
    select 'ativacao', p.id, p.id::text, p.criado_em,
           array[p.criado_em + interval '1 day', p.criado_em + interval '3 days', p.criado_em + interval '7 days']
    from public.profiles p
    where p.criado_em > now() - interval '3 days'

    union all  -- a contagem recomeça no início das aulas: férias não são sumiço
    select 'inatividade', u.id, u.id || ':' || u.ultima::date, now(), array[now(), now() + interval '16 days']
    from (select p.id, public.email_ultima_atividade(p.id) as ultima from public.profiles p
           where v_letivo is not null and p.papel = 'aluno'
             and exists (select 1 from public.tentativa t where t.user_id = p.id)) u
    where greatest(u.ultima, v_letivo) <= now() - interval '14 days'
      and u.ultima > now() - interval '240 days'
      and not exists (select 1 from public.email_automacao_envio x where x.user_id = u.id
                       and x.fluxo = 'inatividade' and x.criado_em > now() - interval '45 days')
  ), nova as (
    insert into public.email_automacao_envio (fluxo, chave, etapa, user_id, inicio_em, agendado_para)
    select c.fluxo, c.chave, q.etapa, c.user_id, c.inicio, q.quando
    from candidato c
    join public.email_automacao_fluxo f on f.fluxo = c.fluxo and f.ativo and (p_fluxos is null or f.fluxo = any (p_fluxos))
    cross join lateral unnest(c.quando) with ordinality as q(quando, etapa)
    where not exists (select 1 from public.email_automacao_envio x where x.fluxo = c.fluxo and x.chave = c.chave)
      and public.email_automacao_impedimento(c.fluxo, c.user_id, c.chave, c.inicio) is null
    on conflict do nothing
    returning fluxo, chave
  )
  select count(distinct (fluxo, chave)) into v_total from nova;
  return v_total;
end $$;

-- ─── Dados do texto, lidos na hora do envio ─────────────────────────────────
create function public.email_automacao_dados(p_fluxo text, p_chave text)
returns jsonb language plpgsql stable security definer
set search_path to 'public', 'pg_temp' as $$
begin
  if p_fluxo = 'plano_vencendo' then
    return (select jsonb_build_object('plano', p.nome, 'vence_em', a.proxima_cobranca)
              from public.assinatura a join public.plano p on p.id = a.plano_id
             where a.id = split_part(p_chave, ':', 1)::uuid);
  elsif p_fluxo in ('renovacao_recusada', 'pagamento_aprovado') then
    return (select jsonb_build_object('plano', p.nome, 'vence_em', a.proxima_cobranca, 'valor_centavos', g.valor_centavos,
                     'metodo', g.metodo_pagamento, 'fatura_url', g.asaas_invoice_url,
                     'recorrente', a.asaas_subscription_id is not null or a.mp_preapproval_id is not null,
                     'primeiro', not exists (select 1 from public.pagamento o where o.user_id = g.user_id and o.id <> g.id
                                              and o.status = 'approved'))
              from public.pagamento g join public.assinatura a on a.id = g.assinatura_id
              left join public.plano p on p.id = a.plano_id
             where g.id = p_chave::uuid);
  elsif p_fluxo = 'ativacao' then
    return (select jsonb_build_object('tem_plano', exists (select 1 from public.assinatura a
              where a.user_id = p_chave::uuid and a.status = 'authorized'
                and (a.proxima_cobranca is null or a.proxima_cobranca > now()))));
  end if;
  return '{}'::jsonb;
end $$;

-- ─── Reserva ────────────────────────────────────────────────────────────────
create function public.email_automacao_reservar(p_limite integer default 20, p_fluxos text[] default null)
returns table (id uuid, fluxo text, etapa smallint, user_id uuid, email text, nome_completo text, email_token uuid, dados jsonb)
language plpgsql security definer
set search_path to 'public', 'pg_temp' as $$
#variable_conflict use_column
declare
  v_hora int := extract(hour from now() at time zone 'America/Sao_Paulo');
  -- Teto diário do "saudade": na volta às aulas entra muita gente de uma vez.
  v_saudade int;
begin
  -- Envio interrompido volta à fila: o id é a chave de idempotência no provedor.
  update public.email_automacao_envio e
     set status = case when e.tentativas >= 3 then 'falhou' else 'pendente' end, erro = 'envio interrompido'
   where e.status = 'enviando' and e.atualizado_em < now() - interval '15 minutes';

  update public.email_automacao_envio e set status = 'cancelado', motivo = x.impedimento
    from (select f.id, public.email_automacao_impedimento(f.fluxo, f.user_id, f.chave, f.inicio_em) as impedimento
            from public.email_automacao_envio f where f.status = 'pendente') x
   where e.id = x.id and e.status = 'pendente' and x.impedimento is not null;

  -- Atrasou: vale só a etapa mais recente, e nada com mais de 3 dias. O aviso
  -- antes de vencer continua útil até o vencimento.
  update public.email_automacao_envio e set status = 'cancelado', motivo = 'atrasado'
   where e.status = 'pendente'
     and (exists (select 1 from public.email_automacao_envio d
                   where d.fluxo = e.fluxo and d.chave = e.chave and d.etapa > e.etapa
                     and (d.agendado_para <= now() or d.status in ('enviando','enviado')))
       or (e.agendado_para < now() - interval '3 days'
           and not (e.fluxo = 'plano_vencendo' and e.etapa = 1) and e.fluxo <> 'inatividade'));

  select 40 - count(*) into v_saudade from public.email_automacao_envio s
   where s.fluxo = 'inatividade' and (s.status = 'enviando' or s.enviado_em > now() - interval '24 hours');

  return query
  with pronto as (
    select e.id, e.agendado_para, f.prioridade,
           row_number() over (partition by e.user_id, f.marketing order by f.prioridade, e.agendado_para) as vez,
           row_number() over (partition by e.fluxo order by e.agendado_para, e.id) as ordem, e.fluxo
    from public.email_automacao_envio e join public.email_automacao_fluxo f on f.fluxo = e.fluxo
    where e.status = 'pendente' and e.agendado_para <= now() and f.ativo
      and (p_fluxos is null or f.fluxo = any (p_fluxos))
      -- Convite para treinar ou renovar só em horário decente.
      and (not f.marketing or e.fluxo = 'pagamento_recusado' or v_hora between 9 and 19)
      -- Está com Pix ou checkout aberto agora: espera a próxima rodada.
      and (e.fluxo not in ('pagamento_recusado','plano_vencendo') or not exists (
        select 1 from public.pagamento_intencao i
        where i.user_id = e.user_id and i.status in ('criada','processando','pendente')
          and coalesce(i.expira_em, i.atualizado_em + interval '1 hour') > now()))
      -- Entre dois convites para a mesma pessoa: 12h no mínimo.
      and (not f.marketing or not exists (
        select 1 from public.email_automacao_envio s join public.email_automacao_fluxo sf on sf.fluxo = s.fluxo
        where s.user_id = e.user_id and sf.marketing and s.id <> e.id
          and (s.status = 'enviando' or s.enviado_em > now() - interval '12 hours')))
      -- Ativação e saudade: até 2 convites por semana e nunca no dia de uma campanha.
      and (e.fluxo not in ('ativacao','inatividade') or (
        (select count(*) from public.email_automacao_envio s join public.email_automacao_fluxo sf on sf.fluxo = s.fluxo
          where s.user_id = e.user_id and sf.marketing and s.enviado_em > now() - interval '6 days 12 hours') < 2
        and not exists (select 1 from public.email_campanha_destinatario c
          where c.user_id = e.user_id and c.enviado_em > now() - interval '24 hours')))
  ), alvo as (
    select e.id from public.email_automacao_envio e join pronto p on p.id = e.id
    where e.status = 'pendente' and p.vez = 1 and (p.fluxo <> 'inatividade' or p.ordem <= v_saudade)
    order by p.prioridade, p.agendado_para
    limit least(greatest(coalesce(p_limite, 20), 0), 100)
    for update of e skip locked
  ), reservado as (
    update public.email_automacao_envio e
       set status = 'enviando', tentativas = e.tentativas + 1, erro = null
      from alvo where e.id = alvo.id
    returning e.id, e.fluxo, e.etapa, e.user_id, e.chave
  )
  select r.id, r.fluxo, r.etapa, r.user_id, p.email, p.nome_completo, p.email_token,
         public.email_automacao_dados(r.fluxo, r.chave)
  from reservado r join public.profiles p on p.id = r.user_id;
end $$;

create function public.email_automacao_concluir(
  p_id uuid, p_ok boolean, p_provider_id text default null, p_erro text default null)
returns text language sql security definer
set search_path to 'public', 'pg_temp' as $$
  update public.email_automacao_envio e
     set status = case when p_ok then 'enviado' when e.tentativas >= 3 then 'falhou' else 'pendente' end,
         provider_id = p_provider_id,
         erro = case when p_ok then null else left(p_erro, 500) end,
         enviado_em = case when p_ok then now() end,
         agendado_para = case when p_ok then e.agendado_para else now() + interval '15 minutes' end
   where e.id = p_id and e.status = 'enviando'
  returning e.status;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'email_ultima_atividade(uuid)', 'email_automacao_impedimento(text, uuid, text, timestamptz)',
    'email_automacao_inscrever(text[])', 'email_automacao_dados(text, text)',
    'email_automacao_reservar(integer, text[])', 'email_automacao_concluir(uuid, boolean, text, text)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

-- ─── Agendamento ────────────────────────────────────────────────────────────
select cron.unschedule(jobid) from cron.job where jobname in ('email-recusa', 'email-automacao');
select cron.schedule('email-automacao', '3-59/10 * * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
           || '/functions/v1/email-automacao',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body := '{"modo":"real"}'::jsonb,
    timeout_milliseconds := 60000
  );
$$);
