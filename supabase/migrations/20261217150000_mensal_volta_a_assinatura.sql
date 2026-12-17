-- Os planos MENSAIS voltam a ser assinatura recorrente no cartão (preapproval),
-- agora na conta nova do Mercado Pago (aplicação "BoraMed Pagamentos").
--
-- `recorrente = true` faz o checkout embutido rotear o CARTÃO para
-- mp-processar-assinatura (POST /preapproval, status authorized). O Pix segue
-- disponível no mensal como pagamento avulso de 1 mês (mp-processar-pagamento),
-- sem renovação. Semestrais não mudam.
--
-- `mp_preapproval_plan_id` / `mp_init_point` apontavam para um plano da conta
-- ANTIGA do MP: com o token novo o POST /preapproval falharia. A assinatura
-- passa a ser criada "sem plano associado" (formato documentado pelo MP).
--
-- Quem tem acesso mensal avulso vigente não é afetado: o acesso vale até
-- `proxima_cobranca` e, ao expirar, a renovação já cai no modelo novo.

UPDATE public.plano
SET recorrente = true,
    mp_preapproval_plan_id = NULL,
    mp_init_point = NULL,
    descricao = CASE slug
      WHEN 'mensal' THEN 'Acesso completo. Assinatura mensal no cartão, cancele quando quiser.'
      ELSE 'Acesso aos treinos nacionais. Assinatura mensal no cartão, cancele quando quiser.'
    END
WHERE slug IN ('mensal', 'essencial-mensal');
