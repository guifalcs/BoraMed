-- MRR e previsão de 30 dias passam a contar só assinaturas com cobrança
-- automática (Mercado Pago preapproval ou Asaas). Antes, compra avulsa de
-- plano mensal (Pix, ou o mensal de pagamento único de out-nov/2026) entrava
-- como receita recorrente, mas acaba sem renovar.
-- create or replace preserva os grants da função.
CREATE OR REPLACE FUNCTION public.admin_get_financeiro()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  result jsonb;
  inicio_mes timestamptz := date_trunc('month', now());
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'permission_denied';
  END IF;

  SELECT jsonb_build_object(
    -- Ativas PAGANTES (cortesia não conta como assinatura paga).
    'assinaturas_ativas', (
      SELECT count(*) FROM assinatura
      WHERE status = 'authorized' AND NOT cortesia
        AND (proxima_cobranca IS NULL OR proxima_cobranca > now())
    ),
    -- Acessos de cortesia ativos (visibilidade, fora do financeiro).
    'cortesias_ativas', (
      SELECT count(*) FROM assinatura
      WHERE status = 'authorized' AND cortesia
        AND (proxima_cobranca IS NULL OR proxima_cobranca > now())
    ),
    -- Cancelamentos REAIS: ex-pagante que saiu (ver cabeçalho da migration).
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
    'novas_no_mes', (SELECT count(*) FROM assinatura WHERE status = 'authorized' AND NOT cortesia AND criado_em >= inicio_mes),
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
$function$

;
