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

## Regras de proteção

- **Uma página viva por aluno**: criar outra cancela a anterior
  (`POST /checkouts/{id}/cancel`).
- **1ª cobrança de quem já tem acesso** (duas páginas pagas, ou comprou outro
  plano com a página aberta): estorno automático (`POST /payments/{id}/refund`),
  assinatura nova removida, plano vigente intacto, aviso no sino. Se o Asaas
  recusar o estorno (4xx), o pagamento fica `approved` com
  `status_detail = acesso_ja_ativo_sem_estorno` para devolução manual.
- **Assinatura superada** (a anterior estava `authorized` mas vencida): é
  encerrada no provedor de origem antes de virar `cancelled`. Vale também quando
  uma compra no Mercado Pago supera uma assinatura do Asaas.
- **Estorno/contestação**: só derruba o acesso se for da cobrança mais recente;
  se o Asaas não remover a assinatura, o webhook responde 500 para ele reenviar.
- **Erro de banco** em qualquer escrita do webhook vira 500 (reenvio), nunca 200.
- **`nextDueDate`** é a data de hoje em Brasília, não em UTC.
- **`processado_em`** do pagamento é a data da confirmação; o `PAYMENT_RECEIVED`
  (crédito, ~32 dias depois) não a altera.

## Cupom de desconto

- O aluno aplica o cupom no checkout e o botão "Assinar com cartão" continua
  disponível. `asaas-criar-checkout` recebe `cupom_codigo`, valida por
  `validar_cupom` (mesma fonte do Mercado Pago) e cria a página já com o valor
  com desconto; a intenção guarda `cupom_id` e `desconto_centavos`.
- **Período do cupom:** `cupom.meses_desconto` (1 a 12, padrão 1), campo "Meses
  com desconto" em `/admin/cupons`. Vale só para a assinatura no cartão.
- **Volta ao preço cheio:** quando a N-ésima cobrança é confirmada, o
  `asaas-webhook` altera o valor da assinatura no Asaas para o preço do plano
  (`PUT /subscriptions/{id}`). Se o Asaas falhar, responde 500 e o aviso é
  reenviado. Enquanto chegar cobrança com valor menor que o do plano depois do
  período, a correção é tentada de novo.
- **Comissão:** as cobranças dentro do período ficam ligadas à intenção de
  origem (`pagamento.intencao_id`), que é o que `comissao_vendas_calculadas`
  lê. Renovação no preço cheio não gera comissão.
- O checkout avisa o aluno antes de pagar: "No cartão, o cupom vale no 1º mês e
  depois a assinatura segue por R$ X por mês". A página do Asaas repete na
  descrição do item.
- Valor com desconto abaixo de R$ 5,00 é recusado no cartão (mínimo do Asaas).
- Não observado: a cobrança do 2º mês saindo com o valor novo. No ambiente de
  testes o Asaas ainda não tinha gerado a cobrança seguinte horas depois da
  primeira, então a troca de valor chega antes dela.

## Renovação recusada

O Asaas tenta o cartão de novo por até 2 dias após o vencimento e depois
desiste; o aluno precisa pagar a fatura com outro cartão. O BoraMed grava
`pagamento.asaas_invoice_url`, avisa no sino (uma vez por cobrança) e mostra em
"Minha assinatura" o estado "Pagamento recusado" com o botão "Pagar fatura
pendente". O acesso segue até `proxima_cobranca` e volta quando a fatura é paga.
Os e-mails/SMS do Asaas ao aluno são desligados (`notificationDisabled`) na
1ª cobrança: custam R$ 0,99 por cobrança paga e confundem.

## Aviso perdido (reconciliação)

`mp-reconciliar-assinaturas` (pg_cron, de hora em hora) chama `reconciliarAsaas`:
lista no Asaas as cobranças `CONFIRMED` com vencimento nos últimos 3 dias
(`GET /payments?status=CONFIRMED&dueDate[ge]=`), ignora as que já têm
`pagamento` e reaplica as demais como se o aviso tivesse chegado. Cobre a 1ª
cobrança e as renovações. Não cobre recusa, estorno nem cancelamento perdidos.
O Asaas pausa a fila após 15 falhas seguidas e avisa por e-mail na 5ª e na 10ª;
para reativar: `POST /webhooks/{id}/removeBackoff`. O filtro `checkoutSession`
da API não funciona (testado no sandbox), por isso a busca é por data.

## Limites conhecidos

- A página do Asaas exige e-mail, nome, CPF, celular e endereço completo. Só
  dá para pré-preencher enviando **todos** esses dados, que o BoraMed não tem.
- Não há troca de cartão hospedada: o aluno cancela e assina de novo.
- Pausar/reativar não existe para assinaturas do Asaas.
- A sequência real de avisos numa renovação recusada não foi observada (o
  sandbox não adianta o tempo); o tratamento segue a documentação do Asaas.
- Estorno que chega antes da confirmação da mesma cobrança é ignorado.
- O callback precisa ser https público. Em dev, `ASAAS_RETORNO_URL` aponta para
  `mp-retorno` atrás de um túnel.

## Para ligar em produção

1. Conta real do Asaas (CNPJ do MEI) aprovada.
2. Secrets: `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN` (não definir `ASAAS_API_URL`
   nem `ASAAS_RETORNO_URL`).
3. Deploy de `asaas-criar-checkout`, `asaas-webhook` e `mp-gerenciar-assinatura`.
4. Webhook no Asaas apontando para `.../functions/v1/asaas-webhook`, com o
   mesmo token e os eventos da tabela acima.
5. `assinaturaCartaoAsaas: true` em `environment.prod.ts`. Os e2e seguem com a
   flag desligada (`environment.e2e.ts`) e cobrem o fluxo do Mercado Pago; o
   fluxo do Asaas não tem e2e porque a página dele exige pagamento manual.

Ligado em produção em 18/12/2026 (todos os passos acima feitos).

## Sandbox

Conta separada em `sandbox.asaas.com`; chave `$aact_hmlg_` em
`supabase/functions/.env.local` com `ASAAS_API_URL=https://api-sandbox.asaas.com/v3`.
Cartão que aprova: `4444 4444 4444 4448`; que recusa: `5184 0197 4037 3151`.
A página tem proteção contra robôs: o pagamento do teste é manual.
