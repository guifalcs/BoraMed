-- Assinatura mensal no cartão via Asaas (checkout hospedado). O Mercado Pago
-- segue no Pix e no semestral. Identificadores do Asaas para ligar a página de
-- pagamento (checkout) à intenção, e as cobranças recorrentes à assinatura.
ALTER TABLE public.pagamento_intencao ADD COLUMN IF NOT EXISTS asaas_checkout_id text;
ALTER TABLE public.assinatura ADD COLUMN IF NOT EXISTS asaas_subscription_id text;
ALTER TABLE public.pagamento ADD COLUMN IF NOT EXISTS asaas_payment_id text;

CREATE UNIQUE INDEX IF NOT EXISTS pagamento_intencao_asaas_checkout_id_key
  ON public.pagamento_intencao (asaas_checkout_id);
CREATE UNIQUE INDEX IF NOT EXISTS assinatura_asaas_subscription_id_key
  ON public.assinatura (asaas_subscription_id);
CREATE UNIQUE INDEX IF NOT EXISTS pagamento_asaas_payment_id_key
  ON public.pagamento (asaas_payment_id);
