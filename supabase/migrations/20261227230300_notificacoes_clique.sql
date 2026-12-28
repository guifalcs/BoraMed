-- Abrir o sino marca tudo como lido, então "lida" deixa de medir interesse.
-- clicada_em guarda o primeiro clique no link do aviso.
alter table public.notificacoes add column clicada_em timestamptz;

create function public.registrar_clique_notificacao(p_id uuid)
returns void language sql security invoker
set search_path to 'public', 'pg_temp' as $$
  update public.notificacoes set clicada_em = now()
   where id = p_id and user_id = (select auth.uid()) and clicada_em is null;
$$;

revoke all on function public.registrar_clique_notificacao(uuid) from public, anon;
grant execute on function public.registrar_clique_notificacao(uuid) to authenticated;
