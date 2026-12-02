-- Encerra a promoção de reta final (20261125120000): Avançado Mensal volta a
-- R$69,90 e sai o preço "de" riscado. A coluna preco_original_centavos fica
-- para promoções futuras; NULL = sem promoção. As duas colunas mudam no mesmo
-- UPDATE por causa do check preco_original_centavos > preco_centavos.

update public.plano
   set preco_centavos = 6990,
       preco_original_centavos = null
 where slug = 'mensal';
