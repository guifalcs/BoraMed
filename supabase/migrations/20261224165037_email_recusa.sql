-- Fluxo de e-mails de pagamento recusado (1h, 24h, 3 dias).
-- Esta migration NÃO envia nada e NÃO cria cron: só a fila e as regras.
-- O envio fica na edge function (próxima etapa), que chama:
--   email_recusa_inscrever() -> email_recusa_reservar(n) -> email_recusa_concluir(...)

create table public.email_automacao_envio (
  id            uuid primary key default gen_random_uuid(),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  fluxo         text not null check (fluxo in ('pagamento_recusado')),
  etapa         smallint not null check (etapa between 1 and 3),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  intencao_id   uuid not null references public.pagamento_intencao(id) on delete cascade,
  inicio_em     timestamptz not null,           -- momento da recusa
  agendado_para timestamptz not null,
  status        text not null default 'pendente'
                check (status in ('pendente','enviando','enviado','falhou','cancelado')),
  motivo        text,                           -- por que foi cancelado
  tentativas    smallint not null default 0,
  provider_id   text,
  erro          text,
  enviado_em    timestamptz,
  unique (fluxo, intencao_id, etapa)
);

create index email_automacao_envio_fila_idx
  on public.email_automacao_envio (agendado_para) where status in ('pendente','enviando');
create index email_automacao_envio_user_idx
  on public.email_automacao_envio (user_id, fluxo, criado_em desc);
create index email_automacao_envio_intencao_idx
  on public.email_automacao_envio (intencao_id);

create trigger email_automacao_envio_set_atualizado_em
  before update on public.email_automacao_envio
  for each row execute function public.update_atualizado_em();

alter table public.email_automacao_envio enable row level security;
revoke all on public.email_automacao_envio from public, anon, authenticated;
grant all on public.email_automacao_envio to service_role;

-- Motivo para NÃO enviar (null = pode enviar).
-- Não usa tem_assinatura_ativa(): chamada pelo service_role ela devolve false
-- para outro usuário, e quem já pagou receberia a cobrança.
create function public.email_recusa_impedimento(p_user_id uuid, p_inicio timestamptz)
returns text language sql stable security definer
set search_path to 'public', 'pg_temp' as $$
  select case
    when exists (
      select 1 from public.assinatura a
      where a.user_id = p_user_id
        and ((a.status = 'authorized' and (a.proxima_cobranca is null or a.proxima_cobranca > now()))
          or (a.status = 'cancelled' and a.proxima_cobranca > now()))
    ) then 'acesso_ativo'
    when exists (
      select 1 from public.pagamento g
      where g.user_id = p_user_id and g.criado_em >= p_inicio
        and g.status in ('approved','refunded','charged_back')
    ) or exists (
      select 1 from public.pagamento_intencao i
      where i.user_id = p_user_id and i.atualizado_em >= p_inicio and i.status = 'aprovada'
    ) then 'pagou'
    when not exists (
      select 1 from public.profiles p join auth.users u on u.id = p.id
      where p.id = p_user_id and p.papel = 'aluno' and not p.banido
        and p.email <> '' and u.email_confirmed_at is not null and u.deleted_at is null
    ) then 'conta_inelegivel'
    when exists (
      select 1 from public.profiles p where p.id = p_user_id and p.email_marketing_optout
    ) then 'descadastrado'
  end;
$$;

-- Coloca na fila quem teve recusa nas últimas 24h. Uma sequência por pessoa a
-- cada 30 dias: nova recusa no meio do caminho não reinicia nem duplica.
create function public.email_recusa_inscrever()
returns integer language plpgsql security definer
set search_path to 'public', 'pg_temp' as $$
declare v_total integer;
begin
  perform pg_advisory_xact_lock(hashtext('email_recusa_inscrever'));
  with primeira as (
    select distinct on (i.user_id) i.id, i.user_id, i.atualizado_em as inicio
    from public.pagamento_intencao i
    where i.status = 'recusada' and i.atualizado_em > now() - interval '24 hours'
    order by i.user_id, i.atualizado_em
  ), nova as (
    insert into public.email_automacao_envio
      (fluxo, etapa, user_id, intencao_id, inicio_em, agendado_para)
    select 'pagamento_recusado', e.etapa, p.user_id, p.id, p.inicio, p.inicio + e.espera
    from primeira p
    cross join (values (1, interval '1 hour'), (2, interval '24 hours'), (3, interval '3 days'))
      as e(etapa, espera)
    where public.email_recusa_impedimento(p.user_id, p.inicio) is null
      and not exists (
        select 1 from public.email_automacao_envio x
        where x.user_id = p.user_id and x.fluxo = 'pagamento_recusado'
          and x.inicio_em > now() - interval '30 days')
    on conflict do nothing
    returning user_id
  )
  select count(distinct user_id) into v_total from nova;
  return v_total;
end $$;

-- Recheca todo mundo, cancela quem saiu do fluxo e reserva o que vence agora.
create function public.email_recusa_reservar(p_limite integer default 50)
returns table (id uuid, etapa smallint, user_id uuid, email text, nome_completo text, email_token uuid)
language plpgsql security definer
set search_path to 'public', 'pg_temp' as $$
#variable_conflict use_column
begin
  -- Worker morreu no meio: devolve à fila (o id é a chave de idempotência no
  -- provedor, então repetir não duplica) ou desiste após 3 tentativas.
  update public.email_automacao_envio e
     set status = case when e.tentativas >= 3 then 'falhou' else 'pendente' end,
         erro = 'envio interrompido'
   where e.status = 'enviando' and e.atualizado_em < now() - interval '15 minutes';

  update public.email_automacao_envio e
     set status = 'cancelado', motivo = x.impedimento
    from (select f.id, public.email_recusa_impedimento(f.user_id, f.inicio_em) as impedimento
            from public.email_automacao_envio f where f.status = 'pendente') x
   where e.id = x.id and e.status = 'pendente' and x.impedimento is not null;

  -- Fila atrasada: manda só a etapa mais recente, nunca duas de uma vez.
  update public.email_automacao_envio e
     set status = 'cancelado', motivo = 'atrasado'
   where e.status = 'pendente'
     and exists (select 1 from public.email_automacao_envio d
                  where d.intencao_id = e.intencao_id and d.fluxo = e.fluxo and d.etapa > e.etapa
                    and (d.agendado_para <= now() or d.status in ('enviando','enviado')));

  return query
  with alvo as (
    select e.id from public.email_automacao_envio e
    where e.status = 'pendente' and e.agendado_para <= now()
      -- Está com Pix ou checkout aberto agora: espera a próxima rodada.
      and not exists (
        select 1 from public.pagamento_intencao i
        where i.user_id = e.user_id and i.status in ('criada','processando','pendente')
          and coalesce(i.expira_em, i.atualizado_em + interval '1 hour') > now())
      -- No mínimo 12h entre dois e-mails do fluxo.
      and not exists (
        select 1 from public.email_automacao_envio s
        where s.user_id = e.user_id and s.fluxo = e.fluxo and s.id <> e.id
          and (s.status = 'enviando' or s.enviado_em > now() - interval '12 hours'))
    order by e.agendado_para
    limit least(greatest(coalesce(p_limite, 50), 0), 100)
    for update skip locked
  ), reservado as (
    update public.email_automacao_envio e
       set status = 'enviando', tentativas = e.tentativas + 1, erro = null
      from alvo where e.id = alvo.id
    returning e.id, e.etapa, e.user_id
  )
  select r.id, r.etapa, r.user_id, p.email, p.nome_completo, p.email_token
  from reservado r join public.profiles p on p.id = r.user_id;
end $$;

create function public.email_recusa_concluir(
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

revoke all on function public.email_recusa_impedimento(uuid, timestamptz) from public, anon, authenticated;
revoke all on function public.email_recusa_inscrever() from public, anon, authenticated;
revoke all on function public.email_recusa_reservar(integer) from public, anon, authenticated;
revoke all on function public.email_recusa_concluir(uuid, boolean, text, text) from public, anon, authenticated;
grant execute on function public.email_recusa_impedimento(uuid, timestamptz) to service_role;
grant execute on function public.email_recusa_inscrever() to service_role;
grant execute on function public.email_recusa_reservar(integer) to service_role;
grant execute on function public.email_recusa_concluir(uuid, boolean, text, text) to service_role;
