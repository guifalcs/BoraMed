-- Link da fatura no Asaas: é onde o aluno paga, com outro cartão, uma
-- renovação recusada (o Asaas não tem troca de cartão hospedada).
ALTER TABLE public.pagamento ADD COLUMN IF NOT EXISTS asaas_invoice_url text;
