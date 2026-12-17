# Assinatura mensal no cartão via Asaas

Estado em 17/12/2026: implementada e validada no sandbox, **desligada em produção**.
O Mercado Pago segue responsável pelo Pix e pelo semestral.

## Por que existe

- `/preapproval` do Mercado Pago: 1 assinatura aprovada em 17 tentativas desde
  julho; a cobrança de validação cai no antifraude (`cc_rejected_high_risk`).
- Recorrência própria no Mercado Pago (cartão salvo + `/v1/payments`) não
  funciona: sem CVV a API responde `security_code_id can't be null`.

## Fluxo

1. Checkout do plano mensal, sem cupom, com `environment.assinaturaCartaoAsaas`
   ligado: o cartão sai do Payment Brick e vira o botão "Assinar com cartão".
2. `asaas-criar-checkout` cria a intenção e a página hospedada
   (`POST /checkouts`, `RECURRENT`, `CREDIT_CARD`) e devolve o `link`.
3. O aluno preenche identificação, endereço e cartão na página do Asaas.
4. `asaas-webhook` recebe `PAYMENT_CONFIRMED`, cria a `assinatura`
   (`asaas_subscription_id`), o `pagamento` e aprova a intenção.
5. O retorno (`/assinatura/retorno`) depende de o aluno clicar em "Acompanhar
   meu pedido" na página do Asaas; o acesso não depende disso.

## Como a cobrança é ligada ao aluno

Pelo checkout o Asaas **não** propaga o `externalReference`. Ele devolve
`checkoutSession` na assinatura e na cobrança:

- 1ª cobrança: `payment.checkoutSession` = `pagamento_intencao.asaas_checkout_id`.
- Renovações: `payment.subscription` = `assinatura.asaas_subscription_id`.

## Eventos tratados

| Evento | Efeito |
|---|---|
| `PAYMENT_CONFIRMED`, `PAYMENT_RECEIVED` | cria/renova a assinatura; `proxima_cobranca` = fim do dia do vencimento seguinte |
| `PAYMENT_OVERDUE`, `PAYMENT_CREDIT_CARD_CAPTURE_REFUSED`, `PAYMENT_REPROVED_BY_RISK_ANALYSIS` | registra a recusa; o acesso termina sozinho em `proxima_cobranca` |
| `PAYMENT_REFUNDED`, `PAYMENT_CHARGEBACK_REQUESTED` | revoga o acesso na hora e remove a assinatura no Asaas |
| `SUBSCRIPTION_DELETED`, `SUBSCRIPTION_INACTIVATED` | cancela, preservando o período pago |
| `CHECKOUT_EXPIRED`, `CHECKOUT_CANCELED` | marca a intenção |

Idempotência: `mp_webhook_evento` com a chave `asaas:<id do evento>`.

## Limites conhecidos

- A página do Asaas exige e-mail, nome, CPF, celular e endereço completo. Só
  dá para pré-preencher enviando **todos** esses dados, que o BoraMed não tem.
- Não há troca de cartão hospedada: o aluno cancela e assina de novo.
- Pausar/reativar não existe para assinaturas do Asaas.
- O que o Asaas faz numa renovação recusada (novas tentativas) não está
  documentado; só foi validado o caminho feliz e o cancelamento.
- O callback precisa ser https público. Em dev, `ASAAS_RETORNO_URL` aponta para
  `mp-retorno` atrás de um túnel.

## Para ligar em produção

1. Conta real do Asaas (CNPJ do MEI) aprovada.
2. Secrets: `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN` (não definir `ASAAS_API_URL`
   nem `ASAAS_RETORNO_URL`).
3. Deploy de `asaas-criar-checkout`, `asaas-webhook` e `mp-gerenciar-assinatura`.
4. Webhook no Asaas apontando para `.../functions/v1/asaas-webhook`, com o
   mesmo token e os eventos da tabela acima.
5. `assinaturaCartaoAsaas: true` em `environment.prod.ts` e atualizar os e2e do
   mensal no cartão, que hoje cobrem o fluxo do Mercado Pago.

## Sandbox

Conta separada em `sandbox.asaas.com`; chave `$aact_hmlg_` em
`supabase/functions/.env.local` com `ASAAS_API_URL=https://api-sandbox.asaas.com/v3`.
Cartão que aprova: `4444 4444 4444 4448`; que recusa: `5184 0197 4037 3151`.
A página tem proteção contra robôs: o pagamento do teste é manual.
