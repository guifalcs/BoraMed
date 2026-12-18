-- Parcelamento sem juros cai de 6x para 3x (decisão de 17/12/2026).
-- O teto em si vive no checkout e na edge mp-processar-pagamento; aqui só a
-- descrição dos planos que citava 6x.
UPDATE public.plano
   SET descricao = replace(descricao, 'até 6x sem juros', 'até 3x sem juros')
 WHERE descricao LIKE '%até 6x sem juros%';
