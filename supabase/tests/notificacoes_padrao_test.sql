-- Notificações automáticas (20261227230000_notificacoes_padrao.sql).
-- Só contra o banco LOCAL; tudo é desfeito no fim. Falhou = erro 'assert'.
--   docker exec -i supabase_db_ProjetoMed psql -U postgres -d postgres \
--     -v ON_ERROR_STOP=1 -f - < supabase/tests/notificacoes_padrao_test.sql
begin;
-- Tudo que já existe no banco conta como anunciado; sobra só o que o teste cria.
select public.gerar_notificacoes_diarias();

insert into public.plano (id, slug, nome, preco_centavos, frequency, frequency_type, tier) values
  ('aaaaaaaa-0000-0000-0000-0000000000a6', 'teste-notif-avancado', 'Teste Avançado', 100, 6, 'months', 'avancado'),
  ('aaaaaaaa-0000-0000-0000-0000000000e1', 'teste-notif-essencial', 'Teste Essencial', 100, 1, 'months', 'essencial');

create function pg_temp.aluno(n int, periodo int, plano text default null, vence interval default null, st text default 'authorized')
returns uuid language plpgsql as $$
declare u uuid := ('aaaaaaaa-1111-0000-0000-' || lpad(n::text, 12, '0'))::uuid;
begin
  insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
  values (u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'notif' || n || '@teste.local', now(),
          jsonb_build_object('full_name', 'Aluno ' || n, 'periodo', periodo), now(), now());
  if plano is not null then
    insert into public.assinatura (user_id, plano_id, status, proxima_cobranca, data_inicio)
    values (u, plano::uuid, st, now() + vence, now());
  end if;
  return u;
end $$;
create function pg_temp.tem(n int, t text) returns int language sql as $$
  select count(*)::int from public.notificacoes
   where user_id = ('aaaaaaaa-1111-0000-0000-' || lpad(n::text, 12, '0'))::uuid and titulo like t $$;

do $$
declare
  av text := 'aaaaaaaa-0000-0000-0000-0000000000a6'; es text := 'aaaaaaaa-0000-0000-0000-0000000000e1';
  u uuid; cat uuid; msg text;
begin
  u := pg_temp.aluno(1, 2, av, interval '90 days');              -- avançado, 2º período
  perform pg_temp.aluno(2, 1, av, interval '90 days');           -- avançado, outro período
  perform pg_temp.aluno(3, 2);                                   -- gratuito, 2º período
  perform pg_temp.aluno(4, 9, av, interval '6 days');            -- semestral vencendo
  perform pg_temp.aluno(5, 9, es, interval '6 days');            -- mensal: só avisa a 3 dias
  perform pg_temp.aluno(6, 9, es, interval '-1 day');            -- venceu ontem
  perform pg_temp.aluno(7, 9, es, interval '-10 days');          -- venceu faz tempo
  perform pg_temp.aluno(8, 9, av, interval '6 days');            -- renova sozinho
  update public.assinatura set asaas_subscription_id = 'sub_x' where user_id = 'aaaaaaaa-1111-0000-0000-000000000008';
  perform pg_temp.aluno(9, 2, av, interval '90 days', 'cancelled'); -- cancelou, mas ainda tem acesso

  assert pg_temp.tem(1, 'Sua conta está pronta') = 1, 'boas-vindas no cadastro';

  -- Três conquistas juntas viram um aviso; uma sozinha leva o nome.
  insert into public.user_conquista (user_id, conquista_id)
    select u, id from public.conquista_catalogo order by ordem limit 3;
  assert pg_temp.tem(1, 'Você desbloqueou 3 conquistas') = 1, 'conquistas agrupadas';
  insert into public.user_conquista (user_id, conquista_id)
    select u, id from public.conquista_catalogo order by ordem offset 3 limit 1;
  assert pg_temp.tem(1, 'Conquista desbloqueada: %') = 1, 'conquista única';

  -- Conteúdo: material do 2º período e deck sem período; rascunho fica de fora.
  insert into public.material_categoria (titulo, slug) values ('Teste notif', 'teste-notif') returning id into cat;
  insert into public.material_arquivo (categoria_id, titulo, storage_path, mime_type, periodo, ativo) values
    (cat, 'A', 'teste/a.pdf', 'application/pdf', 2, true), (cat, 'B', 'teste/b.pdf', 'application/pdf', 2, true),
    (cat, 'Rascunho', 'teste/c.pdf', 'application/pdf', 2, false);
  perform public.gerar_notificacoes_diarias();
  select mensagem into msg from public.notificacoes where user_id = u and titulo like 'Chegou conteúdo%';
  assert msg = '2 materiais', 'conta só o que está no ar: ' || coalesce(msg, 'nada');
  assert pg_temp.tem(2, 'Chegou conteúdo%') = 0, 'outro período não recebe';
  assert pg_temp.tem(3, 'Chegou conteúdo%') = 0, 'gratuito não recebe conteúdo do Avançado';
  assert pg_temp.tem(9, 'Chegou conteúdo%') = 1, 'cancelado com acesso recebe';

  assert pg_temp.tem(4, 'Seu plano vence em %') = 1, 'semestral a 6 dias';
  assert pg_temp.tem(5, 'Seu plano%') = 0, 'mensal a 6 dias ainda não';
  assert pg_temp.tem(6, 'Seu plano venceu') = 1, 'venceu ontem';
  assert pg_temp.tem(7, 'Seu plano%') = 0, 'venceu há 10 dias';
  assert pg_temp.tem(8, 'Seu plano%') = 0, 'renovação automática não avisa';

  -- Rodar de novo não repete nada; publicar o rascunho avisa.
  perform public.gerar_notificacoes_diarias();
  assert pg_temp.tem(1, 'Chegou conteúdo%') = 1 and pg_temp.tem(4, 'Seu plano%') = 1, 'sem repetição';
  update public.material_arquivo set ativo = true where titulo = 'Rascunho' and categoria_id = cat;
  perform public.gerar_notificacoes_diarias();
  assert pg_temp.tem(1, 'Chegou conteúdo%') = 2, 'rascunho publicado depois avisa';

  assert not exists (select 1 from public.notificacoes where user_id::text like 'aaaaaaaa-1111%'
                       and (length(titulo) > 60 or length(mensagem) > 37 or mensagem like E'%\n%')), 'texto curto, uma linha';
  assert not has_function_privilege('authenticated', 'public.gerar_notificacoes_diarias()', 'execute'), 'aluno não dispara a rotina';
  insert into public.notificacoes (id, user_id, tipo, titulo) values ('aaaaaaaa-3333-0000-0000-000000000001', u, 'info', 'Clique');
  assert not has_table_privilege('authenticated', 'public.notificacao_conteudo_avisado', 'select'), 'tabela interna fechada';
end $$;

-- Clique: só o dono registra, e só o primeiro vale.
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-1111-0000-0000-000000000002","role":"authenticated"}', true);
set local role authenticated;
select public.registrar_clique_notificacao('aaaaaaaa-3333-0000-0000-000000000001');
reset role;
do $$ begin assert (select clicada_em is null from public.notificacoes where id = 'aaaaaaaa-3333-0000-0000-000000000001'), 'clique de outro aluno'; end $$;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-1111-0000-0000-000000000001","role":"authenticated"}', true);
set local role authenticated;
select public.registrar_clique_notificacao('aaaaaaaa-3333-0000-0000-000000000001');
reset role;
do $$ begin assert (select clicada_em is not null from public.notificacoes where id = 'aaaaaaaa-3333-0000-0000-000000000001'), 'clique do dono'; end $$;
rollback;
\echo OK notificacoes_padrao
