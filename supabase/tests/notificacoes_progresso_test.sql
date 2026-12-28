-- Notificações de progresso (20261227230100_notificacoes_progresso.sql).
-- Só contra o banco LOCAL; tudo é desfeito no fim. Falhou = erro 'assert'.
--   docker exec -i supabase_db_ProjetoMed psql -U postgres -d postgres \
--     -v ON_ERROR_STOP=1 -f - < supabase/tests/notificacoes_progresso_test.sql
begin;
insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
select ('aaaaaaaa-2222-0000-0000-00000000000' || n)::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       'prog' || n || '@teste.local', now(), '{}', now(), now() from generate_series(1, 3) n;

-- Finaliza um simulado em `quando` (hora de Brasília) e fecha a nota, como consolidar_pontos_tentativa faz.
create function pg_temp.treino(n int, quando timestamp, q int, nota numeric, prova uuid default null, m text default 'simulado')
returns uuid language plpgsql as $$
declare i uuid;
begin
  insert into public.tentativa (user_id, prova_id, modo, status, total_questoes, total_respondidas, finalizada_em)
  values (('aaaaaaaa-2222-0000-0000-00000000000' || n)::uuid, prova, m, 'finalizada', q, q, quando at time zone 'America/Sao_Paulo')
  returning id into i;
  update public.tentativa x set pontos = q * treino.nota, total_pontuaveis = q, nota = treino.nota where id = i;
  return i;
end $$;
create function pg_temp.aviso(i uuid) returns text language sql as $$
  select titulo || coalesce(' | ' || mensagem, '') from public.notificacoes where dados->>'chave' = 'progresso:' || i $$;

do $$
declare i uuid; p uuid; r text; q uuid[]; te uuid; k int;
begin
  -- Semana de 02/11/2026 (segunda). 23h30 de domingo ainda é domingo em Brasília.
  assert pg_temp.aviso(pg_temp.treino(1, '2026-11-01 23:30', 20, 50)) is null, '1º treino, nada a comemorar';
  r := pg_temp.aviso(pg_temp.treino(1, '2026-11-02 08:00', 20, 60));
  assert r = '2 semanas seguidas treinando', 'semana seguida: ' || coalesce(r, 'nada');
  r := pg_temp.aviso(pg_temp.treino(1, '2026-11-02 20:00', 15, 55));
  assert r = '50 questões respondidas', 'marco; sem repetir a semana: ' || coalesce(r, 'nada');
  assert pg_temp.aviso(pg_temp.treino(1, '2026-11-03 10:00', 5, 100)) is null, 'prova curta não vale recorde';
  r := pg_temp.aviso(pg_temp.treino(1, '2026-11-04 10:00', 40, 80));
  assert r = 'Sua melhor nota até agora: 80% | 100 questões respondidas', 'juntas: ' || coalesce(r, 'nada');
  assert pg_temp.aviso(pg_temp.treino(1, '2026-11-04 21:00', 10, 70)) is null, 'nota menor fica em silêncio';

  -- Refazer a mesma prova não conta como recorde.
  select id into p from public.prova limit 1;
  perform pg_temp.treino(1, '2026-11-04 22:00', 10, 20, p);
  assert pg_temp.aviso(pg_temp.treino(1, '2026-11-04 23:00', 10, 95, p)) is null, 'prova refeita';
  -- Finalizar em branco não é treino.
  i := pg_temp.treino(1, '2026-11-09 10:00', 0, 0);
  assert pg_temp.aviso(i) is null, 'em branco não conta';
  -- Semana pulada: a sequência recomeça sem aviso negativo.
  assert pg_temp.aviso(pg_temp.treino(1, '2026-11-16 10:00', 5, 60)) is null, 'voltou depois de uma semana fora';
  -- Uma prova que atravessa dois marcos mostra só o maior.
  r := pg_temp.aviso(pg_temp.treino(2, '2026-11-02 10:00', 120, 60));
  assert r = '100 questões respondidas', 'maior marco: ' || coalesce(r, 'nada');
  assert pg_temp.aviso(pg_temp.treino(2, '2026-11-02 11:00', 200, 60, null, 'visualizar')) is null, 'visualizar não conta';

  -- Tema que subiu: 40% antes, 80% na semana.
  insert into public.tema (nome) values ('Tema Teste') returning id into te;
  select array_agg(id) into q from (select id from public.questao where not anulada limit 10) x;
  assert cardinality(q) = 10, 'o seed precisa de 10 questões';
  insert into public.questao_tema (questao_id, tema_id) select unnest(q), te on conflict do nothing;
  foreach k in array array[4, 8] loop
    i := pg_temp.treino(3, case k when 4 then timestamp '2026-10-28 10:00' else '2026-11-05 10:00' end, k * 5, k * 10);
    insert into public.tentativa_resposta (tentativa_id, questao_id, correta, ordem_na_tentativa)
    select i, q[n], n <= k, n from generate_series(1, 10) n;
  end loop;

  perform public.gerar_resumo_semanal('2026-11-02');
  perform public.gerar_resumo_semanal('2026-11-02');
  select string_agg(titulo || ' | ' || mensagem, ' ## ') into r
    from public.notificacoes where user_id = 'aaaaaaaa-2222-0000-0000-000000000003' and dados->>'chave' = 'semana:2026-11-02';
  assert r = 'Sua semana: 40 questões em 1 dia | Tema Teste: de 40% para 80%', 'resumo: ' || coalesce(r, 'nada');
  perform public.gerar_resumo_semanal('2026-11-09');
  assert not exists (select 1 from public.notificacoes where dados->>'chave' = 'semana:2026-11-09'
                       and user_id::text like 'aaaaaaaa-2222%'), 'quem não treinou não recebe resumo';
  assert not exists (select 1 from public.notificacoes where user_id::text like 'aaaaaaaa-2222%'
                       and (length(titulo) > 60 or length(mensagem) > 37 or mensagem like E'%\n%')), 'texto curto, uma linha';
  assert not has_function_privilege('authenticated', 'public.gerar_resumo_semanal(date)', 'execute'), 'aluno não dispara';
end $$;
rollback;
\echo OK notificacoes_progresso
