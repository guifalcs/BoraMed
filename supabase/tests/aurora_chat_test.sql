-- ============================================================================
-- Teste do chat da Aurora: privilégios, limites, pausa, conversa, contexto da questão, avaliação e admin.
--
-- O QUE VALIDA
--   1. privilégios: anon não chama nada; aluno não escreve em tabela nenhuma nem chama as RPCs do servidor;
--   2. reserva: gratuito e banido não entram; uma resposta por vez; sessão, semana e teto do mês barram;
--   3. conclusão: debita o custo, registra o evento e salva a conversa; falha debita e não salva;
--   4. pausa: 5 mensagens seguidas fora do assunto, e pergunta de estudo zera a conta;
--   5. RLS: ninguém lê a conversa de outro aluno, nem o admin;
--   6. contexto e erros: só do próprio aluno, com a prova finalizada; gratuito não recebe gabarito;
--   7. avaliação: uma geral por semana e uma por correção; mudar a nota mantém o relato;
--   8. admin: só admin lê métricas e muda limite.
--
-- Roda em transação com ROLLBACK. COMO RODAR:
--   docker exec -i supabase_db_ProjetoMed psql -U postgres -v ON_ERROR_STOP=1 < supabase/tests/aurora_chat_test.sql
-- ============================================================================

\set ON_ERROR_STOP on
begin;

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select ('a0504a00-0000-0000-0000-00000000000' || n)::uuid, '00000000-0000-0000-0000-000000000000',
       'authenticated', 'authenticated', 'aurora-test-' || n || '@boramed.test', '', now(), '{"provider":"email"}', '{}', now(), now()
from generate_series(1, 6) n;
-- 1 gratuito | 2 essencial | 3 avançado | 4 avançado banido | 5 avançado (outro aluno) | 6 admin
insert into public.assinatura (user_id, plano_id, status, proxima_cobranca)
select ('a0504a00-0000-0000-0000-00000000000' || n)::uuid, (select id from public.plano where tier = t order by ordem limit 1), 'authorized', now() + interval '30 days'
from (values (2, 'essencial'), (3, 'avancado'), (4, 'avancado'), (5, 'avancado')) v(n, t);
update public.profiles set banido = true where id = 'a0504a00-0000-0000-0000-000000000004';
update public.profiles set papel = 'admin' where id = 'a0504a00-0000-0000-0000-000000000006';
update public.profiles set periodo = 2, faculdade_unidade = 'abaetetuba_pa' where id = 'a0504a00-0000-0000-0000-000000000003';

create function pg_temp.erro_de(q text) returns text language plpgsql as $$
begin execute q; return 'ok'; exception when others or assert_failure then return sqlstate; end $$;
create function pg_temp.u(n int) returns uuid language sql as $$ select ('a0504a00-0000-0000-0000-00000000000' || n)::uuid $$;
create function pg_temp.como(n int) returns void language sql as $$
  select set_config('request.jwt.claims', case when n is null then '{}' else json_build_object('sub', pg_temp.u(n), 'role', 'authenticated')::text end, true);
$$;
create function pg_temp.confere(ok boolean, msg text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'FALHA: %', msg; end if; end $$;
grant execute on all functions in schema pg_temp to anon, authenticated, service_role;

-- ─── 1) Privilégios ─────────────────────────────────────────────────────────
do $$
declare t text; f text;
begin
  foreach t in array array['aurora_conversa', 'aurora_mensagem', 'aurora_evento', 'aurora_uso', 'aurora_limite', 'aurora_avaliacao'] loop
    perform pg_temp.confere((select relrowsecurity from pg_class where oid = ('public.' || t)::regclass), 'RLS desligada em ' || t);
    perform pg_temp.confere(not has_table_privilege('anon', 'public.' || t, 'select,insert,update,delete'), 'anon alcança ' || t);
    perform pg_temp.confere(not has_table_privilege('authenticated', 'public.' || t, 'insert,update'), 'aluno escreve em ' || t);
  end loop;
  perform pg_temp.confere(not has_table_privilege('authenticated', 'public.aurora_evento', 'select')
    and not has_table_privilege('authenticated', 'public.aurora_uso', 'select'), 'aluno lê evento ou uso');
  for f in select p.oid::regprocedure::text from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname ~ '^(admin_)?aurora_' loop
    perform pg_temp.confere(not has_function_privilege('anon', f, 'execute'), 'anon executa ' || f);
  end loop;
  foreach f in array array['public.aurora_reservar(uuid, text)', 'public.aurora_concluir(uuid, text, jsonb, jsonb)', 'public.aurora_estado(uuid, text)', 'public.aurora_teto_semana(text)'] loop
    perform pg_temp.confere(not has_function_privilege('authenticated', f, 'execute'), 'aluno executa ' || f);
  end loop;
end $$;

-- ─── 2, 3 e 4) Reserva, conclusão, limites e pausa ──────────────────────────
set local role service_role;
do $$
declare
  r jsonb; c uuid; i int;
  v_semana numeric := 231.57 * 0.08 / 26 / 6; -- teto da semana do Avançado, em dólar
  ev jsonb := '{"tipo":"resposta","origem":"aba","custo_usd":0.0005,"modelo":"m","ferramentas":["meu_desempenho"],"tokens_entrada":100,"tokens_cache":90}';
begin
  perform pg_temp.confere(aurora_reservar(pg_temp.u(1), 'gratuito')->>'motivo' = 'plano', 'gratuito entrou');
  perform pg_temp.confere(aurora_reservar(pg_temp.u(4), 'avancado')->>'motivo' = 'banido', 'banido entrou');
  perform pg_temp.confere((aurora_reservar(pg_temp.u(3), 'avancado')->>'ok')::boolean, 'avançado não entrou');
  perform pg_temp.confere(aurora_reservar(pg_temp.u(3), 'avancado')->>'motivo' = 'ocupada', 'duas respostas ao mesmo tempo');

  r := aurora_concluir(pg_temp.u(3), 'avancado', ev, '{"titulo":"Ciclo de Krebs","pergunta":"O que é?","resposta":"É a via."}');
  c := (r->>'conversa_id')::uuid;
  perform pg_temp.confere(c is not null and (select count(*) = 2 from aurora_mensagem where conversa_id = c), 'conversa não foi salva');
  perform pg_temp.confere((select string_agg(papel, ',' order by ordem) from aurora_mensagem where conversa_id = c) = 'user,assistant', 'ordem das mensagens');
  perform pg_temp.confere((r#>>'{uso,semana,usado}')::numeric = round(0.0005 / v_semana, 4), 'semana mostra a parte errada: ' || (r#>>'{uso,semana,usado}'));
  perform pg_temp.confere((r#>>'{uso,sessao,usado}')::numeric = round(0.0005 * 3 / v_semana, 4), 'sessão mostra a parte errada');
  perform pg_temp.confere(not (r->'uso')::text ~* 'usd|custo|gasto', 'o aluno veria dinheiro');
  perform pg_temp.confere((select plano = 'avancado' and cidade = 'abaetetuba_pa' and periodo = 2 from aurora_evento where user_id = pg_temp.u(3) and tipo = 'resposta'), 'evento sem o perfil do momento');

  -- continuar a mesma conversa; a de outro aluno não aceita escrita
  perform aurora_reservar(pg_temp.u(3), 'avancado');
  perform aurora_concluir(pg_temp.u(3), 'avancado', ev, jsonb_build_object('id', c, 'pergunta', 'E depois?', 'resposta', 'Vai para a cadeia.'));
  perform pg_temp.confere((select count(*) = 4 from aurora_mensagem where conversa_id = c), 'conversa não continuou');
  r := aurora_concluir(pg_temp.u(5), 'avancado', ev, jsonb_build_object('id', c, 'pergunta', 'x', 'resposta', 'y'));
  perform pg_temp.confere(r->>'conversa_id' is null and (select count(*) = 4 from aurora_mensagem where conversa_id = c), 'outro aluno escreveu na conversa');

  -- falha: cobra o que gastou, solta a vez e não salva
  perform aurora_reservar(pg_temp.u(3), 'avancado');
  perform aurora_concluir(pg_temp.u(3), 'avancado', '{"tipo":"falha","custo_usd":0.0002}', null);
  perform pg_temp.confere((select respondendo_desde is null and semana_gasto = 0.0012 from aurora_uso where user_id = pg_temp.u(3)), 'falha não debitou ou não soltou a vez');

  -- pausa: 4 fora + 1 de estudo não pausa; 5 seguidas pausam
  for i in 1..4 loop perform aurora_concluir(pg_temp.u(3), 'avancado', ev || '{"fora":true}'); end loop;
  perform aurora_concluir(pg_temp.u(3), 'avancado', ev);
  for i in 1..4 loop perform aurora_concluir(pg_temp.u(3), 'avancado', ev || '{"fora":true}'); end loop;
  perform pg_temp.confere((aurora_reservar(pg_temp.u(3), 'avancado')->>'ok')::boolean, 'pausou antes da quinta');
  r := aurora_concluir(pg_temp.u(3), 'avancado', ev || '{"fora":true}');
  perform pg_temp.confere(r#>>'{uso,pausa}' is not null and aurora_reservar(pg_temp.u(3), 'avancado')->>'motivo' = 'pausa', 'quinta fora do assunto não pausou');
  perform pg_temp.confere((select count(*) = 1 from aurora_evento where user_id = pg_temp.u(3) and tipo = 'pausa'), 'evento de pausa');
  update aurora_uso set pausa_ate = null where user_id = pg_temp.u(3);

  -- sessão cheia barra; passadas 5 horas, volta; semana cheia barra mesmo com sessão nova; semana nova zera
  update aurora_uso set sessao_inicio = now(), sessao_gasto = v_semana / 3 - 0.0001 where user_id = pg_temp.u(3);
  perform aurora_concluir(pg_temp.u(3), 'avancado', ev);
  perform pg_temp.confere((select count(*) = 1 from aurora_evento where user_id = pg_temp.u(3) and tipo = 'limite_sessao'), 'cruzar o limite não foi registrado');
  perform pg_temp.confere(aurora_reservar(pg_temp.u(3), 'avancado')->>'motivo' = 'sessao', 'sessão cheia não barrou');
  perform aurora_reservar(pg_temp.u(3), 'avancado');
  perform pg_temp.confere((select count(*) = 1 from aurora_evento where user_id = pg_temp.u(3) and tipo = 'limite_sessao'), 'insistir encheu a tabela de eventos');
  update aurora_uso set sessao_inicio = now() - interval '5 hours' where user_id = pg_temp.u(3);
  perform pg_temp.confere((aurora_reservar(pg_temp.u(3), 'avancado')->>'ok')::boolean, 'sessão vencida não zerou');
  update aurora_uso set respondendo_desde = null, sessao_inicio = null, semana_gasto = v_semana where user_id = pg_temp.u(3);
  perform pg_temp.confere(aurora_reservar(pg_temp.u(3), 'avancado')->>'motivo' = 'semana', 'semana cheia não barrou');
  perform pg_temp.confere(aurora_reservar(pg_temp.u(2), 'essencial')->>'ok' = 'true', 'essencial não entrou');
  update aurora_uso set semana = semana - 7 where user_id = pg_temp.u(3);
  perform pg_temp.confere((aurora_reservar(pg_temp.u(3), 'avancado')->>'ok')::boolean, 'semana nova não zerou');
  update aurora_uso set respondendo_desde = now() - interval '3 minutes' where user_id = pg_temp.u(3);
  perform pg_temp.confere((aurora_reservar(pg_temp.u(3), 'avancado')->>'ok')::boolean, 'vez presa não soltou');

  -- teto do mês (de todos os alunos) e botão de desligar
  insert into aurora_evento (user_id, tipo, custo_usd, plano) values (pg_temp.u(5), 'resposta', 1000, 'avancado');
  perform pg_temp.confere(aurora_reservar(pg_temp.u(5), 'avancado')->>'motivo' = 'teto', 'teto do mês não barrou');
  delete from aurora_evento where custo_usd = 1000;
  update ia_agente set ativo = false where slug = 'aurora-chat';
  perform pg_temp.confere(aurora_reservar(pg_temp.u(5), 'avancado')->>'motivo' = 'desligada', 'desligada respondeu');
  update ia_agente set ativo = true where slug = 'aurora-chat';
end $$;
reset role;

-- ─── 5) RLS ─────────────────────────────────────────────────────────────────
set local role authenticated;
do $$
begin
  perform pg_temp.como(3);
  perform pg_temp.confere((select count(*) = 1 from aurora_conversa) and (select count(*) = 4 from aurora_mensagem), 'dono não lê a própria conversa');
  perform pg_temp.confere(pg_temp.erro_de('select 1 from aurora_evento') = '42501', 'aluno lê eventos');
  perform pg_temp.confere((select count(*) = 0 from aurora_limite), 'aluno lê os limites em dinheiro');
  perform pg_temp.confere(aurora_uso_atual()->>'nivel' = 'avancado', 'uso atual');
  perform pg_temp.como(5);
  perform pg_temp.confere((select count(*) = 0 from aurora_conversa) and (select count(*) = 0 from aurora_mensagem), 'outro aluno lê a conversa');
  delete from aurora_conversa;
  perform pg_temp.como(6);
  perform pg_temp.confere((select count(*) = 0 from aurora_conversa) and (select count(*) = 0 from aurora_mensagem), 'admin lê a conversa do aluno');
  perform pg_temp.como(3);
  perform pg_temp.confere((select count(*) = 1 from aurora_conversa), 'outro aluno apagou a conversa');
end $$;
reset role;

-- ─── 6) Contexto da questão e erros ─────────────────────────────────────────
do $$
declare q uuid[] := array(select gen_random_uuid() from generate_series(1, 9)); d uuid := gen_random_uuid();
begin
  perform pg_temp.como(null); -- `autor_id` nasce com o usuário logado
  insert into questao (id, enunciado, formato, explicacao, imagem_url)
  select x, 'Enunciado ' || i, 'multipla_escolha', 'Explicação ' || i, case when i = 1 then 'https://x/y.png' end from unnest(q) with ordinality t(x, i);
  insert into alternativa (questao_id, letra, texto, ordem, correta) select x, l, 'Alternativa ' || l, o, l = 'A' from unnest(q) x, (values ('A', 1), ('B', 2)) v(l, o);
  insert into questao (id, enunciado, formato, resposta_modelo) values (d, 'Explique', 'resposta_aberta_curta', 'O gabarito');
  insert into tentativa (id, user_id, modo, status, total_questoes, acertos, nota, finalizada_em) values
    ('a0504a00-0000-0000-0000-0000000000f1', pg_temp.u(3), 'simulado', 'finalizada', 10, 1, 10, now()),
    ('a0504a00-0000-0000-0000-0000000000f2', pg_temp.u(3), 'simulado', 'em_andamento', 1, 0, null, null),
    ('a0504a00-0000-0000-0000-0000000000f3', pg_temp.u(1), 'simulado', 'finalizada', 1, 0, 0, now());
  -- 1 a 8 erradas (a 8 anulada pelo aluno), 9 certa, 10 discursiva com 40
  insert into tentativa_resposta (id, tentativa_id, questao_id, alternativa_id, correta, ordem_na_tentativa, anulada_usuario)
  select ('a0504a00-0000-0000-0000-0000000001' || lpad(i::text, 2, '0'))::uuid, 'a0504a00-0000-0000-0000-0000000000f1', q[i],
    (select id from alternativa where questao_id = q[i] and letra = case when i = 9 then 'A' else 'B' end), i = 9, i, i = 8 from generate_series(1, 9) i;
  insert into tentativa_resposta (id, tentativa_id, questao_id, resposta_texto, pontos, ordem_na_tentativa)
  values ('a0504a00-0000-0000-0000-000000000110', 'a0504a00-0000-0000-0000-0000000000f1', d, 'Minha resposta', 40, 10);
  insert into resposta_correcao (tentativa_resposta_id, status, pontos, feedback, modelo)
  values ('a0504a00-0000-0000-0000-000000000110', 'corrigida', 40, 'Faltou o mecanismo', 'm')
  on conflict (tentativa_resposta_id) do update set status = 'corrigida', pontos = 40, feedback = 'Faltou o mecanismo', modelo = 'm';
  insert into tentativa_resposta (id, tentativa_id, questao_id, correta, ordem_na_tentativa) values
    ('a0504a00-0000-0000-0000-000000000201', 'a0504a00-0000-0000-0000-0000000000f2', q[1], false, 1),
    ('a0504a00-0000-0000-0000-000000000301', 'a0504a00-0000-0000-0000-0000000000f3', q[1], false, 1);
end $$;

set local role authenticated;
do $$
declare r jsonb; ctx text := 'select aurora_contexto_questao(''a0504a00-0000-0000-0000-000000000%s'')';
begin
  perform pg_temp.como(3);
  r := aurora_contexto_questao('a0504a00-0000-0000-0000-000000000101');
  perform pg_temp.confere(r->>'formato' = 'objetiva' and r->>'imagem_que_voce_nao_ve' = 'sem legenda' and r#>>'{alternativas,0,correta}' = 'true' and r#>>'{alternativas,1,escolhida}' = 'true', 'contexto da objetiva: ' || r::text);
  r := aurora_contexto_questao('a0504a00-0000-0000-0000-000000000110');
  perform pg_temp.confere(r->>'formato' = 'discursiva' and r->>'nota' = '40' and r->>'resposta_modelo' = 'O gabarito' and r->>'resposta_do_aluno' = 'Minha resposta', 'contexto da discursiva: ' || r::text);
  perform pg_temp.confere(pg_temp.erro_de(format(ctx, '201')) = 'P0002', 'gabarito vazou com a prova em andamento');

  r := aurora_erros_simulado('a0504a00-0000-0000-0000-0000000000f1');
  perform pg_temp.confere((r->>'total_erradas')::int = 8 and jsonb_array_length(r->'erradas') = 6 and r#>>'{erradas,0,marcou}' = 'Alternativa B' and r#>>'{erradas,0,correta}' = 'Alternativa A', 'erros do simulado: ' || r::text);
  perform pg_temp.confere(pg_temp.erro_de('select aurora_erros_simulado(''a0504a00-0000-0000-0000-0000000000f2'')') = 'P0002', 'erros com a prova em andamento');

  perform pg_temp.como(5);
  perform pg_temp.confere(pg_temp.erro_de(format(ctx, '101')) = 'P0002', 'contexto de outro aluno');
  perform pg_temp.confere(pg_temp.erro_de('select aurora_erros_simulado(''a0504a00-0000-0000-0000-0000000000f1'')') = 'P0002', 'erros de outro aluno');
  perform pg_temp.como(1);
  perform pg_temp.confere(pg_temp.erro_de(format(ctx, '301')) = 'P0009', 'gratuito recebeu gabarito');
  perform pg_temp.como(4);
  perform pg_temp.confere(pg_temp.erro_de(format(ctx, '101')) = 'P0009', 'banido recebeu gabarito');
  perform pg_temp.como(null);
  perform pg_temp.confere(pg_temp.erro_de(format(ctx, '101')) = 'P0001', 'sem login recebeu gabarito');

  -- ─── 7) Avaliação ─────────────────────────────────────────────────────────
  perform pg_temp.como(3);
  perform aurora_avaliar('geral', 4);
  perform aurora_avaliar('geral', 2, '  Podia explicar mais  ');
  perform aurora_avaliar('geral', 5);
  perform pg_temp.confere((select count(*) = 1 and max(estrelas) = 5 and max(relato) = 'Podia explicar mais' and max(modelo) = 'm' from aurora_avaliacao where tipo = 'geral'), 'geral: uma por semana, mantendo o relato');
  perform aurora_avaliar('correcao', 1, null, 'a0504a00-0000-0000-0000-000000000110');
  perform pg_temp.confere((select trecho is null from aurora_avaliacao where tipo = 'correcao'), 'trecho foi guardado sem relato');
  perform aurora_avaliar('correcao', 2, 'Nota baixa demais', 'a0504a00-0000-0000-0000-000000000110');
  perform pg_temp.confere((select count(*) = 1 and max(trecho->>'feedback') = 'Faltou o mecanismo' from aurora_avaliacao where tipo = 'correcao'), 'correção: uma por questão, com trecho');
  perform pg_temp.confere(pg_temp.erro_de('select aurora_avaliar(''geral'', 6)') = 'P0004', 'nota 6 passou');
  perform pg_temp.confere(pg_temp.erro_de('select aurora_avaliar(''geral'', null)') = 'P0004', 'nota nula passou');
  perform pg_temp.confere(pg_temp.erro_de(format('select aurora_avaliar(''geral'', 5, %L)', repeat('a', 1001))) = 'P0004', 'relato gigante passou');
  perform pg_temp.como(5);
  perform pg_temp.confere(pg_temp.erro_de('select aurora_avaliar(''correcao'', 5, null, ''a0504a00-0000-0000-0000-000000000110'')') = 'P0002', 'avaliou a correção de outro');
  perform pg_temp.confere((select count(*) = 0 from aurora_avaliacao), 'lê avaliação de outro');
  perform pg_temp.como(1);
  perform pg_temp.confere(pg_temp.erro_de('select aurora_avaliar(''geral'', 5)') = 'P0009', 'gratuito avaliou o chat');

  -- ─── 8) Admin ─────────────────────────────────────────────────────────────
  perform pg_temp.como(3);
  perform pg_temp.confere(pg_temp.erro_de('select admin_aurora_dados(30)') = 'P0001' and pg_temp.erro_de('select admin_aurora_salvar_limite(0.1, 30)') = 'P0001', 'aluno entrou no admin');
  perform pg_temp.como(6);
  r := admin_aurora_dados(30);
  perform pg_temp.confere(exists (select 1 from jsonb_array_elements(r->'uso') x where x->>'user_id' = pg_temp.u(3)::text and x->>'fonte' = 'chat' and (x->>'fora')::int = 9 and (x->>'bateu_semana')::boolean), 'métricas do chat');
  perform pg_temp.confere(exists (select 1 from jsonb_array_elements(r->'uso') x where x->>'user_id' = pg_temp.u(3)::text and x->>'fonte' = 'correcao' and x->>'plano' = 'avancado'), 'métricas da correção');
  perform pg_temp.confere(jsonb_array_length(r->'avaliacoes') = 2 and r#>>'{limite,parte}' = '0.08', 'avaliações e limite no admin');
  perform pg_temp.confere(not r::text like '%Ciclo de Krebs%', 'texto da conversa apareceu no admin');
  perform pg_temp.confere(pg_temp.erro_de('select admin_aurora_salvar_limite(0.5, 30)') = '23514', 'limite absurdo passou');
end $$;
reset role;

-- Conta excluída: a nota fica, o texto some, a conversa também. A chave da correção sai antes porque o
-- Postgres a reconfere quando a linha nasceu nesta mesma transação (fora do teste isso não acontece).
update public.aurora_avaliacao set tentativa_resposta_id = null where user_id = pg_temp.u(3);
delete from auth.users where id = pg_temp.u(3);
do $$ begin
  perform pg_temp.confere((select count(*) = 2 and count(relato) = 0 and count(trecho) = 0 from aurora_avaliacao where user_id is null), 'relato de conta excluída ficou');
  perform pg_temp.confere(not exists (select 1 from aurora_conversa where user_id = pg_temp.u(3)), 'conversa de conta excluída ficou');
  raise notice 'aurora_chat_test: OK';
end $$;
rollback;
