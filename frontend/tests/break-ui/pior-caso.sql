-- Dados "pior caso" para testar a UI com valores reais e difíceis (skill break-ui).
-- SÓ NO SUPABASE LOCAL. Nunca aplicar em produção. Idempotente.
--
--   docker exec -i supabase_db_<projeto> psql -U postgres < tests/break-ui/pior-caso.sql
--
-- Login: pior-caso@boramed.com / Teste123! (mesma senha do seed).
-- Cada valor é plausível: nome brasileiro longo de verdade, e-mail institucional
-- comprido, quem só tem e-mail (o ranking mostra a parte antes do @), nome de 2
-- letras, acento na inicial, perfil anônimo, ranking com 1.300 alunos.

create extension if not exists pgcrypto;

-- Usuários com nome (id fixo para os ajustes de baixo).
with novos(id, email, nome) as (
  values
    ('b4e4ca50-0000-0000-0000-000000000001'::uuid, 'maria.eduarda.albuquerque.vasconcellos@aluno.medicina-exemplo.edu.br', 'Maria Eduarda Albuquerque de Vasconcellos Cavalcanti Sampaio'),
    ('b4e4ca50-0000-0000-0000-000000000002'::uuid, 'jo@boramed-teste.dev', 'Jo'),
    ('b4e4ca50-0000-0000-0000-000000000003'::uuid, 'pedrohenrique.montenegro@boramed-teste.dev', 'Pedro Henrique de Albuquerque Montenegro Filho'),
    ('b4e4ca50-0000-0000-0000-000000000004'::uuid, 'joaopedro.davila@boramed-teste.dev', 'João Pedro D''Ávila Guimarães Júnior'),
    ('b4e4ca50-0000-0000-0000-000000000005'::uuid, 'joao.pedro.fernandes.albuquerque2003@boramed-teste.dev', ''),
    ('b4e4ca50-0000-0000-0000-000000000006'::uuid, 'isis@boramed-teste.dev', 'Ísis Nóbrega'),
    ('b4e4ca50-0000-0000-0000-000000000007'::uuid, 'anon@boramed-teste.dev', 'Rafaela Anônima Teste'),
    ('b4e4ca50-0000-0000-0000-000000000008'::uuid, 'ana@boramed-teste.dev', 'Ana')
)
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current,
  phone_change_token, reauthentication_token, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, is_sso_user, is_anonymous)
select id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', email,
  crypt('Teste123!', gen_salt('bf')), now(), '', '', '', '', '', '', '',
  '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', nome), now(), now(), false, false
from novos
on conflict (id) do nothing;

-- A multidão do ranking: 1.300 alunos com pouco XP na semana.
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current,
  phone_change_token, reauthentication_token, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, is_sso_user, is_anonymous)
select ('b4e4ca51-0000-0000-0000-' || lpad(to_hex(g), 12, '0'))::uuid, '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', 'multidao' || g || '@boramed-teste.dev', '', now(), '', '', '', '', '', '', '',
  '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', 'Aluno ' || g), now(), now(), false, false
from generate_series(1, 1300) g
on conflict (id) do nothing;

-- Perfil da aluna pior caso: nome sem limite no banco nem no formulário.
update public.profiles set
  nome_completo = 'Maria Eduarda Albuquerque de Vasconcellos Cavalcanti Sampaio',
  periodo = 12, faculdade_unidade = 'vitoria_da_conquista_ba', tipo_usuario = 'estudante_medicina'
where id = 'b4e4ca50-0000-0000-0000-000000000001';
update public.profiles set nome_completo = null where id = 'b4e4ca50-0000-0000-0000-000000000005';
update public.profiles set competir_publico = false where id = 'b4e4ca50-0000-0000-0000-000000000007';

-- Gamificação: veterana com muito XP acumulado e streak de mais de um ano,
-- mas que estudou pouco nesta semana (posição semanal lá embaixo).
insert into public.user_gamificacao_stats (user_id, xp_total, xp_semana_atual, semana_iso, nivel, streak_atual, streak_recorde, ultimo_dia_ativo, competir_publico, atualizado_em)
select id, xp_total, xp_semana, to_char((now() at time zone 'America/Sao_Paulo')::date, 'IYYY-"W"IW'), nivel, streak, recorde, current_date, publico, now()
from (values
  ('b4e4ca50-0000-0000-0000-000000000001'::uuid, 248930::bigint,     3, 99::smallint, 412::smallint, 512::smallint, true),
  ('b4e4ca50-0000-0000-0000-000000000002'::uuid, 182450,          15200, 87, 120, 240, true),
  ('b4e4ca50-0000-0000-0000-000000000003'::uuid, 154300,          12980, 80,  64, 101, true),
  ('b4e4ca50-0000-0000-0000-000000000004'::uuid, 120100,          11234, 72,  30,  45, true),
  ('b4e4ca50-0000-0000-0000-000000000005'::uuid,  98760,           9876, 65,  12,  40, true),
  ('b4e4ca50-0000-0000-0000-000000000006'::uuid,  45210,           8540, 40,   7,  22, true),
  ('b4e4ca50-0000-0000-0000-000000000007'::uuid,  30001,           7001, 33,   1,   9, false),
  ('b4e4ca50-0000-0000-0000-000000000008'::uuid,      1,              1,  0,   1,   1, true)
) v(id, xp_total, xp_semana, nivel, streak, recorde, publico)
on conflict (user_id) do update set xp_total = excluded.xp_total, xp_semana_atual = excluded.xp_semana_atual,
  semana_iso = excluded.semana_iso, nivel = excluded.nivel, streak_atual = excluded.streak_atual,
  streak_recorde = excluded.streak_recorde, ultimo_dia_ativo = excluded.ultimo_dia_ativo,
  competir_publico = excluded.competir_publico, atualizado_em = excluded.atualizado_em;

insert into public.user_gamificacao_stats (user_id, xp_total, xp_semana_atual, semana_iso, nivel, streak_atual, streak_recorde, ultimo_dia_ativo, atualizado_em)
select ('b4e4ca51-0000-0000-0000-' || lpad(to_hex(g), 12, '0'))::uuid, 50 + (g * 37) % 9000, 4 + (g * 13) % 900,
  to_char((now() at time zone 'America/Sao_Paulo')::date, 'IYYY-"W"IW'), 1 + (g % 20), g % 15, g % 30, current_date, now()
from generate_series(1, 1300) g
on conflict (user_id) do update set xp_total = excluded.xp_total, xp_semana_atual = excluded.xp_semana_atual,
  semana_iso = excluded.semana_iso, atualizado_em = excluded.atualizado_em;

-- Assinatura ativa (mesmo plano do usuário de teste), para abrir as telas pagas.
insert into public.assinatura (user_id, plano_id, status, proxima_cobranca, data_inicio)
select 'b4e4ca50-0000-0000-0000-000000000001', '99999999-0000-0000-0000-000000000001', 'authorized', now() + interval '90 days', now()
where not exists (select 1 from public.assinatura where user_id = 'b4e4ca50-0000-0000-0000-000000000001' and status = 'authorized');

-- Sem tour de boas-vindas por cima da tela.
insert into public.user_onboarding_state (user_id, flow_key, flow_version, status, completed_at)
values ('b4e4ca50-0000-0000-0000-000000000001', 'dashboard_intro', 1, 'completed', now())
on conflict (user_id, flow_key, flow_version) do update set status = 'completed', completed_at = now();

-- 128 notificações não lidas (badge do sino).
delete from public.notificacoes where user_id = 'b4e4ca50-0000-0000-0000-000000000001';
insert into public.notificacoes (user_id, tipo, titulo, mensagem, criado_em)
select 'b4e4ca50-0000-0000-0000-000000000001', 'sistema',
  case when g = 1 then 'Seu simulado "Integradora — Sistemas Orgânicos Integrados II (2º período)" foi corrigido pela Aurora'
       else 'Aviso ' || g end,
  case when g = 1 then 'Nota da discursiva: 7,25. Abra a correção para ver o comentário por critério e a resposta esperada completa.'
       else 'Mensagem ' || g end,
  now() - (g || ' minutes')::interval
from generate_series(1, 128) g;
