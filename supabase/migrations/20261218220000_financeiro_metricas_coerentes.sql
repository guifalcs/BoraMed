-- Revisão do financeiro do admin (18/12/2026). Funções reescritas a partir da
-- definição de produção, mudando só o que está listado aqui:
--
-- 1. Mês em Brasília. O banco roda em UTC: venda depois das 21h do último dia
--    do mês caía no mês seguinte ("Receita no mês", série mensal, lucro).
-- 2. "Assinaturas ativas" = quem tem acesso pago agora, contado por aluno. Quem
--    cancelou a renovação segue com acesso até o fim do período pago e contava
--    como inativo.
-- 3. "Novas no mês" = alunos cuja PRIMEIRA compra aprovada foi neste mês. Antes
--    contava linhas de assinatura criadas no mês: recompra do mensal avulso
--    virava "nova" e quem já cancelou a renovação sumia.
-- 4. "saidas_no_mes" (novo): alunos cujo acesso pago terminou neste mês sem
--    outro acesso pago. Cobre Pix de 1 mês, semestral e o mensal de pagamento
--    único, que acabam sem "cancelar" e nunca entravam em cancelamentos.
-- 5. "pagamentos_aprovados_mes" (novo): a tela mostrava o total histórico
--    embaixo da receita do mês.
--
-- MRR e previsão já foram corrigidos em 20261218210000 e seguem iguais.
-- create or replace preserva os grants.

CREATE OR REPLACE FUNCTION public.admin_get_financeiro()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  result jsonb;
  tz text := 'America/Sao_Paulo';
  inicio_mes timestamptz := date_trunc('month', now() AT TIME ZONE tz) AT TIME ZONE tz;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'permission_denied';
  END IF;

  SELECT jsonb_build_object(
    -- Alunos com acesso PAGO agora (inclui quem cancelou a renovação e segue
    -- no período pago). Cortesia não conta.
    'assinaturas_ativas', (
      SELECT count(DISTINCT user_id) FROM assinatura
      WHERE NOT cortesia
        AND (
          (status = 'authorized' AND (proxima_cobranca IS NULL OR proxima_cobranca > now()))
          OR (status = 'cancelled' AND proxima_cobranca > now())
        )
    ),
    -- Acessos de cortesia ativos (visibilidade, fora do financeiro).
    'cortesias_ativas', (
      SELECT count(*) FROM assinatura
      WHERE status = 'authorized' AND cortesia
        AND (proxima_cobranca IS NULL OR proxima_cobranca > now())
    ),
    -- Cancelamentos REAIS: ex-pagante que saiu (ver cabeçalho da migration 20260708133958).
    'assinaturas_canceladas', (
      SELECT count(*) FROM assinatura a
      WHERE a.status = 'cancelled' AND NOT a.cortesia
        AND EXISTS (
          SELECT 1 FROM pagamento pg
          WHERE pg.assinatura_id = a.id AND pg.status = 'approved'
        )
        AND NOT EXISTS (
          SELECT 1 FROM assinatura b
          WHERE b.user_id = a.user_id AND b.id <> a.id
            AND b.status = 'authorized' AND NOT b.cortesia
        )
    ),
    -- Alunos cuja primeira compra aprovada foi neste mês.
    'novas_no_mes', (
      SELECT count(*) FROM (
        SELECT user_id, min(COALESCE(processado_em, criado_em)) AS primeira
        FROM pagamento WHERE status = 'approved'
        GROUP BY user_id
      ) t
      WHERE t.primeira >= inicio_mes
    ),
    'cancelamentos_no_mes', (
      SELECT count(*) FROM assinatura a
      WHERE a.cancelada_em >= inicio_mes AND NOT a.cortesia
        AND EXISTS (
          SELECT 1 FROM pagamento pg
          WHERE pg.assinatura_id = a.id AND pg.status = 'approved'
        )
        AND NOT EXISTS (
          SELECT 1 FROM assinatura b
          WHERE b.user_id = a.user_id AND b.id <> a.id
            AND b.status = 'authorized' AND NOT b.cortesia
        )
    ),
    -- Acesso pago terminou neste mês e o aluno não tem outro acesso pago agora.
    'saidas_no_mes', (
      SELECT count(DISTINCT a.user_id) FROM assinatura a
      WHERE NOT a.cortesia
        AND a.status IN ('authorized', 'cancelled')
        AND a.proxima_cobranca >= inicio_mes AND a.proxima_cobranca <= now()
        AND EXISTS (
          SELECT 1 FROM pagamento pg
          WHERE pg.assinatura_id = a.id AND pg.status IN ('approved', 'refunded', 'charged_back')
        )
        AND NOT EXISTS (
          SELECT 1 FROM assinatura b
          WHERE b.user_id = a.user_id AND NOT b.cortesia
            AND b.status IN ('authorized', 'cancelled')
            AND b.proxima_cobranca > now()
        )
    ),
    'mrr_centavos', COALESCE((
      SELECT sum(
        CASE
          WHEN p.frequency_type = 'months' THEN p.preco_centavos / GREATEST(p.frequency, 1)
          WHEN p.frequency_type = 'days'   THEN (p.preco_centavos * 30) / GREATEST(p.frequency, 1)
          ELSE p.preco_centavos
        END
      )
      FROM assinatura a JOIN plano p ON p.id = a.plano_id
      WHERE a.status = 'authorized' AND NOT a.cortesia AND p.recorrente
        AND (a.mp_preapproval_id IS NOT NULL OR a.asaas_subscription_id IS NOT NULL)
        AND (a.proxima_cobranca IS NULL OR a.proxima_cobranca > now())
    ), 0),
    'previsao_30d_centavos', COALESCE((
      SELECT sum(p.preco_centavos)
      FROM assinatura a JOIN plano p ON p.id = a.plano_id
      WHERE a.status = 'authorized' AND NOT a.cortesia AND p.recorrente
        AND (a.mp_preapproval_id IS NOT NULL OR a.asaas_subscription_id IS NOT NULL)
        AND a.proxima_cobranca > now()
        AND a.proxima_cobranca <= now() + interval '30 days'
    ), 0),
    'receita_total_centavos', COALESCE((
      SELECT sum(valor_centavos) FROM pagamento WHERE status = 'approved'
    ), 0),
    'receita_mes_centavos', COALESCE((
      SELECT sum(valor_centavos) FROM pagamento
      WHERE status = 'approved' AND COALESCE(processado_em, criado_em) >= inicio_mes
    ), 0),
    -- Líquido: usa o bruto quando o líquido for desconhecido, para não subestimar.
    'receita_liquida_total_centavos', COALESCE((
      SELECT sum(COALESCE(liquido_centavos, valor_centavos)) FROM pagamento WHERE status = 'approved'
    ), 0),
    'receita_liquida_mes_centavos', COALESCE((
      SELECT sum(COALESCE(liquido_centavos, valor_centavos)) FROM pagamento
      WHERE status = 'approved' AND COALESCE(processado_em, criado_em) >= inicio_mes
    ), 0),
    'pagamentos_aprovados',  (SELECT count(*) FROM pagamento WHERE status = 'approved'),
    'pagamentos_aprovados_mes', (
      SELECT count(*) FROM pagamento
      WHERE status = 'approved' AND COALESCE(processado_em, criado_em) >= inicio_mes
    ),
    'pagamentos_recusados',  (SELECT count(*) FROM pagamento WHERE status = 'rejected'),
    'por_plano', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('slug', p.slug, 'nome', p.nome, 'ativas', t.ativas) ORDER BY p.ordem)
      FROM plano p
      JOIN LATERAL (
        SELECT count(*) AS ativas FROM assinatura a
        WHERE a.plano_id = p.id AND a.status = 'authorized' AND NOT a.cortesia
          AND (a.proxima_cobranca IS NULL OR a.proxima_cobranca > now())
      ) t ON true
    ), '[]'::jsonb)
  ) INTO result;

  RETURN result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_get_resultado_financeiro(p_meses integer DEFAULT 12)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  result      jsonb;
  tz          text := 'America/Sao_Paulo';
  inicio_mes  date := date_trunc('month', now() AT TIME ZONE tz)::date;
  -- Início do mês em Brasília como instante, para comparar com timestamptz.
  inicio_mes_ts timestamptz := inicio_mes::timestamp AT TIME ZONE tz;
  meses       integer := LEAST(GREATEST(COALESCE(p_meses, 12), 1), 36);
  inicio_serie date;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'permission_denied';
  END IF;

  inicio_serie := (inicio_mes - make_interval(months => meses - 1))::date;

  SELECT jsonb_build_object(
    'despesas_mes_centavos', COALESCE((
      SELECT sum(valor_centavos) FROM despesa WHERE competencia >= inicio_mes
    ), 0),
    'despesas_total_centavos', COALESCE((SELECT sum(valor_centavos) FROM despesa), 0),
    'fixo_mensal_centavos', COALESCE((
      SELECT sum(valor_centavos) FROM despesa
      WHERE recorrencia = 'mensal' AND competencia >= inicio_mes
    ), 0),
    'receita_liquida_mes_centavos', COALESCE((
      SELECT sum(COALESCE(liquido_centavos, valor_centavos)) FROM pagamento
      WHERE status = 'approved' AND COALESCE(processado_em, criado_em) >= inicio_mes_ts
    ), 0),
    'receita_liquida_total_centavos', COALESCE((
      SELECT sum(COALESCE(liquido_centavos, valor_centavos)) FROM pagamento
      WHERE status = 'approved'
    ), 0),
    'lancamentos', (SELECT count(*) FROM despesa),
    'por_categoria', COALESCE((
      SELECT jsonb_agg(x ORDER BY x->>'categoria')
      FROM (
        SELECT jsonb_build_object(
                 'categoria', d.categoria,
                 'total_centavos', sum(d.valor_centavos),
                 'mes_centavos', COALESCE(sum(d.valor_centavos) FILTER (WHERE d.competencia >= inicio_mes), 0)
               ) AS x
        FROM despesa d
        GROUP BY d.categoria
      ) t
    ), '[]'::jsonb),
    'por_mes', COALESCE((
      SELECT jsonb_agg(
               jsonb_build_object(
                 'mes', to_char(m.mes, 'YYYY-MM'),
                 'receita_liquida_centavos', r.receita,
                 'despesas_centavos', dsp.despesas,
                 'lucro_centavos', r.receita - dsp.despesas
               ) ORDER BY m.mes
             )
      FROM (
        SELECT g::date AS mes
        FROM generate_series(inicio_serie::timestamp, inicio_mes::timestamp, interval '1 month') AS g
      ) m
      CROSS JOIN LATERAL (
        SELECT COALESCE(sum(COALESCE(pg.liquido_centavos, pg.valor_centavos)), 0)::bigint AS receita
        FROM pagamento pg
        WHERE pg.status = 'approved'
          AND date_trunc('month', COALESCE(pg.processado_em, pg.criado_em) AT TIME ZONE tz)::date = m.mes
      ) r
      CROSS JOIN LATERAL (
        SELECT COALESCE(sum(d.valor_centavos), 0)::bigint AS despesas
        FROM despesa d
        WHERE date_trunc('month', d.competencia)::date = m.mes
      ) dsp
    ), '[]'::jsonb)
  ) INTO result;

  result := result || jsonb_build_object(
    'lucro_mes_centavos',
      (result->>'receita_liquida_mes_centavos')::bigint - (result->>'despesas_mes_centavos')::bigint,
    'lucro_total_centavos',
      (result->>'receita_liquida_total_centavos')::bigint - (result->>'despesas_total_centavos')::bigint
  );

  RETURN result;
END;
$function$;
