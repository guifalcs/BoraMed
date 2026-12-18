-- ============================================================================
-- Teste do MCP do aluno ("Conecte sua IA"): cota diária e revisão de tentativa.
--
-- O QUE VALIDA
--   1. privilégios: anon não executa as RPCs; authenticated não escreve em
--      mcp_aluno_uso (só lê a própria linha, via RLS);
--   2. mcp_aluno_autorizar: sem login = P0001; gratuito/essencial = P0011;
--      banido = P0009; peso negativo ou > 50 = P0004; Avançado passa;
--   3. cota de 200 pontos/dia: o débito é exato, a chamada que estouraria é
--      recusada (P0030) SEM debitar, e o limite exato (200) ainda passa;
--   4. a cota é por aluno: o uso de um não aparece nem consome o de outro;
--   5. mcp_aluno_uso_hoje reflete o uso do dia do próprio aluno;
--   6. mcp_revisar_tentativa: só a tentativa FINALIZADA do próprio aluno
--      (P0002 para outra pessoa, P0005 para não finalizada, P0031 para modo
--      'visualizar', P0009 banido, P0011 plano que não é Avançado, P0001 sem
--      login), com erradas antes das certas e paginação por offset.
--
-- Roda dentro de transação com ROLLBACK: não deixa resíduo no banco. A parte
-- 6 cria as próprias 6 questões (não depende de seed) e falha alto se algo
-- não for criado.
--
-- COMO RODAR (stack local):
--   docker exec -i supabase_db_ProjetoMed psql -U postgres -v ON_ERROR_STOP=1 \
--     < supabase/tests/mcp_aluno_test.sql
-- ============================================================================

\set ON_ERROR_STOP on

begin;

-- ─── Fixture ────────────────────────────────────────────────────────────────
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select ('9ab0d000-0000-0000-0000-00000000d00' || n)::uuid, '00000000-0000-0000-0000-000000000000',
       'authenticated', 'authenticated', 'mcp-test-' || n || '@boramed.test', '', now(),
       '{"provider":"email"}', '{}', now(), now()
from generate_series(1, 5) n;
-- d001 gratuito | d002 essencial | d003 avançado | d004 avançado banido | d005 avançado (outro aluno)

insert into public.assinatura (user_id, plano_id, status, proxima_cobranca)
select u, (select id from public.plano where tier = t order by ordem limit 1), 'authorized', now() + interval '30 days'
from (values ('9ab0d000-0000-0000-0000-00000000d002'::uuid, 'essencial'),
             ('9ab0d000-0000-0000-0000-00000000d003', 'avancado'),
             ('9ab0d000-0000-0000-0000-00000000d004', 'avancado'),
             ('9ab0d000-0000-0000-0000-00000000d005', 'avancado')) v(u, t);
update public.profiles set banido = true where id = '9ab0d000-0000-0000-0000-00000000d004';

-- Executa um comando como o papel corrente e devolve o SQLSTATE do erro (ou 'ok').
-- assert_failure (P0004) não é pego por `others`, daí o `or assert_failure`.
create function pg_temp.erro_de(q text) returns text language plpgsql as $$
begin execute q; return 'ok'; exception when others or assert_failure then return sqlstate; end $$;
grant execute on function pg_temp.erro_de(text) to anon, authenticated;

create function pg_temp.como(uid text) returns void language sql as $$
  select set_config('request.jwt.claims',
    case when uid is null then '{}' else json_build_object('sub', uid, 'role', 'authenticated')::text end, true);
$$;
grant execute on function pg_temp.como(text) to authenticated;

-- ─── 1) Privilégios ─────────────────────────────────────────────────────────
do $$
begin
  if has_function_privilege('anon', 'public.mcp_aluno_autorizar(integer)', 'execute') then
    raise exception 'FALHA: anon executa mcp_aluno_autorizar'; end if;
  if has_function_privilege('anon', 'public.mcp_aluno_uso_hoje()', 'execute') then
    raise exception 'FALHA: anon executa mcp_aluno_uso_hoje'; end if;
  if has_function_privilege('anon', 'public.mcp_revisar_tentativa(uuid, integer)', 'execute') then
    raise exception 'FALHA: anon executa mcp_revisar_tentativa'; end if;
  if has_table_privilege('anon', 'public.mcp_aluno_uso', 'select') then
    raise exception 'FALHA: anon lê mcp_aluno_uso'; end if;
  if has_table_privilege('authenticated', 'public.mcp_aluno_uso', 'insert')
     or has_table_privilege('authenticated', 'public.mcp_aluno_uso', 'update')
     or has_table_privilege('authenticated', 'public.mcp_aluno_uso', 'delete') then
    raise exception 'FALHA: authenticated escreve direto em mcp_aluno_uso'; end if;
  if not (select relrowsecurity from pg_class where oid = 'public.mcp_aluno_uso'::regclass) then
    raise exception 'FALHA: mcp_aluno_uso sem RLS'; end if;
end $$;

-- ─── 2) Quem pode autorizar ─────────────────────────────────────────────────
set local role authenticated;

do $$
declare r jsonb;
begin
  perform pg_temp.como(null);
  if pg_temp.erro_de('select mcp_aluno_autorizar(1)') <> 'P0001' then raise exception 'FALHA: sem login deveria dar P0001'; end if;

  perform pg_temp.como('9ab0d000-0000-0000-0000-00000000d001');
  if pg_temp.erro_de('select mcp_aluno_autorizar(1)') <> 'P0011' then raise exception 'FALHA: gratuito deveria dar P0011'; end if;

  perform pg_temp.como('9ab0d000-0000-0000-0000-00000000d002');
  if pg_temp.erro_de('select mcp_aluno_autorizar(1)') <> 'P0011' then raise exception 'FALHA: essencial deveria dar P0011'; end if;

  perform pg_temp.como('9ab0d000-0000-0000-0000-00000000d004');
  if pg_temp.erro_de('select mcp_aluno_autorizar(1)') <> 'P0009' then raise exception 'FALHA: banido deveria dar P0009'; end if;

  perform pg_temp.como('9ab0d000-0000-0000-0000-00000000d003');
  if pg_temp.erro_de('select mcp_aluno_autorizar(-1)') <> 'P0004' then raise exception 'FALHA: peso negativo deveria dar P0004'; end if;
  if pg_temp.erro_de('select mcp_aluno_autorizar(51)') <> 'P0004' then raise exception 'FALHA: peso 51 deveria dar P0004'; end if;
  if pg_temp.erro_de('select mcp_aluno_autorizar(null)') <> 'P0004' then raise exception 'FALHA: peso null deveria dar P0004'; end if;

  -- recusas acima não debitam nada
  if (mcp_aluno_uso_hoje()->>'usado')::int <> 0 then raise exception 'FALHA: recusa debitou pontos'; end if;

  r := mcp_aluno_autorizar(0);
  if r->>'nivel' <> 'avancado' or (r->>'usado')::int <> 0 or (r->>'limite')::int <> 200 then
    raise exception 'FALHA: peso 0 deveria passar sem debitar, veio %', r; end if;
end $$;

-- ─── 3) Cota diária de 200 pontos ───────────────────────────────────────────
do $$
declare r jsonb; v_detail text;
begin
  perform pg_temp.como('9ab0d000-0000-0000-0000-00000000d003');
  r := mcp_aluno_autorizar(5);
  if (r->>'usado')::int <> 5 then raise exception 'FALHA: 1ª chamada de peso 5 deveria usar 5, veio %', r; end if;
  for n in 1..38 loop perform mcp_aluno_autorizar(5); end loop;
  if (mcp_aluno_uso_hoje()->>'usado')::int <> 195 then raise exception 'FALHA: 39 x 5 deveria somar 195'; end if;

  if pg_temp.erro_de('select mcp_aluno_autorizar(10)') <> 'P0030' then raise exception 'FALHA: 195 + 10 deveria estourar (P0030)'; end if;
  if (mcp_aluno_uso_hoje()->>'usado')::int <> 195 then raise exception 'FALHA: chamada recusada por estouro debitou pontos'; end if;

  r := mcp_aluno_autorizar(5);
  if (r->>'usado')::int <> 200 then raise exception 'FALHA: 195 + 5 = 200 (limite exato) deveria passar, veio %', r; end if;
  if pg_temp.erro_de('select mcp_aluno_autorizar(1)') <> 'P0030' then raise exception 'FALHA: 201 deveria dar P0030'; end if;
  begin
    perform mcp_aluno_autorizar(1);
  exception when sqlstate 'P0030' then
    get stacked diagnostics v_detail = pg_exception_detail;
    if v_detail is distinct from '200' then raise exception 'FALHA: P0030 deveria levar o teto (200) no detail, veio %', v_detail; end if;
  end;
  if pg_temp.erro_de('select mcp_aluno_autorizar(0)') <> 'ok' then raise exception 'FALHA: peso 0 (quickstart) deveria passar mesmo com a cota cheia'; end if;
end $$;

-- ─── 4 e 5) Isolamento entre alunos e leitura do próprio uso ───────────────
do $$
declare r jsonb;
begin
  perform pg_temp.como('9ab0d000-0000-0000-0000-00000000d005');
  r := mcp_aluno_uso_hoje();
  if (r->>'usado')::int <> 0 or (r->>'limite')::int <> 200 then raise exception 'FALHA: outro aluno herdou o uso alheio, veio %', r; end if;
  if (select count(*) from public.mcp_aluno_uso) <> 0 then raise exception 'FALHA: RLS deixou ler o uso de outro aluno'; end if;
  if (mcp_aluno_autorizar(5)->>'usado')::int <> 5 then raise exception 'FALHA: cota do outro aluno deveria começar em 0'; end if;

  perform pg_temp.como('9ab0d000-0000-0000-0000-00000000d003');
  if (select count(*) from public.mcp_aluno_uso) <> 1 then raise exception 'FALHA: o aluno deveria ver só a própria linha'; end if;
  if pg_temp.erro_de('insert into public.mcp_aluno_uso (user_id, dia, pontos) values (auth.uid(), current_date + 1, 0)') = 'ok' then
    raise exception 'FALHA: aluno inseriu direto em mcp_aluno_uso'; end if;
end $$;

-- ─── 6) Revisão de tentativa ────────────────────────────────────────────────
reset role;

do $$
declare
  v_questoes uuid[] := array(select gen_random_uuid() from generate_series(1, 6));
  v_t_final uuid := '9ab0d000-0000-0000-0000-0000000000f1';
  v_t_aberta uuid := '9ab0d000-0000-0000-0000-0000000000f2';
  v_t_visualizar uuid := '9ab0d000-0000-0000-0000-0000000000f3';
begin
  -- 6 questões próprias, cada uma com 2 alternativas (a A é a correta)
  insert into public.questao (id, enunciado, formato)
  select q, 'Enunciado de teste ' || i, 'multipla_escolha' from unnest(v_questoes) with ordinality as t(q, i);
  insert into public.alternativa (questao_id, letra, texto, ordem, correta)
  select q, l, 'Alternativa ' || l, o, l = 'A' from unnest(v_questoes) q, (values ('A', 1), ('B', 2)) v(l, o);
  if (select count(*) from public.questao where id = any (v_questoes)) <> 6
     or (select count(*) from public.alternativa where questao_id = any (v_questoes)) <> 12 then
    raise exception 'FALHA: fixture de questões/alternativas não foi criada';
  end if;

  insert into public.tentativa (id, user_id, modo, status, total_questoes, acertos, finalizada_em) values
    (v_t_final, '9ab0d000-0000-0000-0000-00000000d003', 'simulado', 'finalizada', 6, 3, now()),
    (v_t_aberta, '9ab0d000-0000-0000-0000-00000000d003', 'simulado', 'em_andamento', 6, 0, null),
    (v_t_visualizar, '9ab0d000-0000-0000-0000-00000000d003', 'visualizar', 'finalizada', 0, 0, now());
  -- ordem 1..6; certas nas ordens 1, 2, 3 e erradas em 4, 5, 6
  insert into public.tentativa_resposta (tentativa_id, questao_id, correta, ordem_na_tentativa)
  select v_t_final, v_questoes[i], i <= 3, i from generate_series(1, 6) i;
  if (select count(*) from public.tentativa_resposta where tentativa_id = v_t_final) <> 6 then
    raise exception 'FALHA: fixture de respostas não foi criada';
  end if;
end $$;

set local role authenticated;

do $$
declare
  r jsonb;
  v_t_final uuid := '9ab0d000-0000-0000-0000-0000000000f1';
  v_t_aberta uuid := '9ab0d000-0000-0000-0000-0000000000f2';
  v_t_visualizar uuid := '9ab0d000-0000-0000-0000-0000000000f3';
begin
  perform pg_temp.como('9ab0d000-0000-0000-0000-00000000d003');
  if pg_temp.erro_de(format('select mcp_revisar_tentativa(%L)', v_t_aberta)) <> 'P0005' then
    raise exception 'FALHA: tentativa não finalizada deveria dar P0005'; end if;
  if pg_temp.erro_de(format('select mcp_revisar_tentativa(%L)', v_t_visualizar)) <> 'P0031' then
    raise exception 'FALHA: modo visualizar deveria dar P0031'; end if;
  if pg_temp.erro_de(format('select mcp_revisar_tentativa(%L)', gen_random_uuid())) <> 'P0002' then
    raise exception 'FALHA: tentativa inexistente deveria dar P0002'; end if;

  r := mcp_revisar_tentativa(v_t_final);
  if (r->>'total')::int <> 6 or (r->>'acertos')::int <> 3 or (r->>'tem_mais')::boolean or jsonb_array_length(r->'questoes') <> 6 then
    raise exception 'FALHA: revisão completa veio errada: total=% acertos=% n=%', r->>'total', r->>'acertos', jsonb_array_length(r->'questoes'); end if;
  if (select string_agg(x->>'acerto', ',') from jsonb_array_elements(r->'questoes') x) <> 'false,false,false,true,true,true' then
    raise exception 'FALHA: erradas deveriam vir antes das certas'; end if;

  r := mcp_revisar_tentativa(v_t_final, 4);
  if (r->>'offset')::int <> 4 or jsonb_array_length(r->'questoes') <> 2 then
    raise exception 'FALHA: offset 4 deveria devolver 2 questões, veio %', jsonb_array_length(r->'questoes'); end if;
  if (mcp_revisar_tentativa(v_t_final, -10)->>'offset')::int <> 0 then raise exception 'FALHA: offset negativo deveria virar 0'; end if;

  perform pg_temp.como('9ab0d000-0000-0000-0000-00000000d005');
  if pg_temp.erro_de(format('select mcp_revisar_tentativa(%L)', v_t_final)) <> 'P0002' then
    raise exception 'FALHA: tentativa de outro aluno deveria dar P0002 (sem vazar que existe)'; end if;

  perform pg_temp.como('9ab0d000-0000-0000-0000-00000000d004');
  if pg_temp.erro_de(format('select mcp_revisar_tentativa(%L)', v_t_final)) <> 'P0009' then
    raise exception 'FALHA: banido deveria dar P0009'; end if;

  -- Plano: a RPC é chamável direto pelo PostgREST, então ela mesma recusa quem não é Avançado,
  -- mesmo sendo dono de uma tentativa finalizada (vira essencial / gratuito no meio do caminho).
  reset role;
  update public.tentativa set user_id = '9ab0d000-0000-0000-0000-00000000d002' where id = v_t_final;
  set local role authenticated;
  perform pg_temp.como('9ab0d000-0000-0000-0000-00000000d002');
  if pg_temp.erro_de(format('select mcp_revisar_tentativa(%L)', v_t_final)) <> 'P0011' then
    raise exception 'FALHA: essencial deveria dar P0011 na revisão (dono da tentativa)'; end if;
  reset role;
  update public.tentativa set user_id = '9ab0d000-0000-0000-0000-00000000d001' where id = v_t_final;
  set local role authenticated;
  perform pg_temp.como('9ab0d000-0000-0000-0000-00000000d001');
  if pg_temp.erro_de(format('select mcp_revisar_tentativa(%L)', v_t_final)) <> 'P0011' then
    raise exception 'FALHA: gratuito deveria dar P0011 na revisão (dono da tentativa)'; end if;

  perform pg_temp.como(null);
  if pg_temp.erro_de(format('select mcp_revisar_tentativa(%L)', v_t_final)) <> 'P0001' then
    raise exception 'FALHA: sem login deveria dar P0001'; end if;
end $$;

reset role;
do $$ begin raise notice 'mcp_aluno_test: OK'; end $$;
rollback;
