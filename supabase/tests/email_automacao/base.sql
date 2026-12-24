-- Réplica mínima do schema real, só com dados fictícios.
do $$ begin
 if not exists (select 1 from pg_roles where rolname='anon') then create role anon; end if;
 if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated; end if;
 if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role bypassrls; end if;
end $$;
create schema auth;
create table auth.users(id uuid primary key, email_confirmed_at timestamptz, deleted_at timestamptz);
create table public.profiles(id uuid primary key references auth.users(id) on delete cascade, email text not null, nome_completo text,
 criado_em timestamptz not null default now(), papel text not null default 'aluno', banido boolean not null default false,
 email_marketing_optout boolean not null default false, email_token uuid not null default gen_random_uuid());
create table public.assinatura(id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
 status text not null default 'pending', proxima_cobranca timestamptz, plano_id uuid, cortesia boolean not null default false, mp_preapproval_id text, asaas_subscription_id text, mp_payment_id text);
create unique index on public.assinatura(user_id) where status='authorized';
create table public.plano(id uuid primary key default gen_random_uuid(), nome text, frequency int);
insert into public.plano values('00000000-0000-0000-0000-0000000000a6','Avançado Semestral',6),('00000000-0000-0000-0000-0000000000a1','Essencial Mensal',1);
create table public.pagamento(id uuid primary key default gen_random_uuid(), criado_em timestamptz not null default now(),
 user_id uuid not null references public.profiles(id) on delete cascade, status text not null default 'pending', assinatura_id uuid, processado_em timestamptz, status_detail text, metodo_pagamento text, valor_centavos int, asaas_invoice_url text);
create table public.tentativa(id uuid primary key default gen_random_uuid(), user_id uuid, criado_em timestamptz default now(), finalizada_em timestamptz, pausada_em timestamptz);
create table public.acesso_log(id bigint generated always as identity, user_id uuid, ultimo_em timestamptz, impersonado boolean default false);
create table public.email_campanha_destinatario(id uuid primary key default gen_random_uuid(), user_id uuid, enviado_em timestamptz);
create table public.pagamento_intencao(id uuid primary key default gen_random_uuid(), criado_em timestamptz not null default now(),
 atualizado_em timestamptz not null default now(), user_id uuid not null references public.profiles(id) on delete cascade,
 metodo text, status text not null default 'criada', expira_em timestamptz);
create function public.update_atualizado_em() returns trigger language plpgsql as $$ begin new.atualizado_em=now(); return new; end $$;
create trigger t before update on public.pagamento_intencao for each row execute function public.update_atualizado_em();
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

create schema cron; create table cron.job(jobid serial, jobname text, schedule text, command text);
create function cron.schedule(a text,b text,c text) returns int language sql as $$ insert into cron.job(jobname,schedule,command) values(a,b,c) returning jobid $$;
create function cron.unschedule(j int) returns boolean language sql as $$ with d as (delete from cron.job where jobid=j returning 1) select count(*)>0 from d $$;
insert into cron.job(jobname,schedule,command) values('email-recusa','x','x'),('outro','x','x');
