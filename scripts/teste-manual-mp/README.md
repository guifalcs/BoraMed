# Scripts do teste manual F5 (MP TEST real, sem mocks)

Runners Playwright headless que preenchem o **Payment Brick real** e exercitam
o checkout embutido contra o Mercado Pago em modo TEST + stack Supabase local.
Criados na F5-manual de 2026-07-03; ampliados em 2026-07-06 — ver
`docs/HANDOFF-CHECKOUT-EMBUTIDO.md`.

Pré-requisitos: `supabase start` + `functions serve --env-file
supabase/functions/.env.local` + `ng serve` (ver TESTE-PAGAMENTO-LOCAL.md).
Screenshots vão para o diretório atual (ou `OUT_DIR`).

## Credenciais — matriz do sandbox (descoberta em 2026-07-06)

O sandbox exige **pares diferentes** conforme o endpoint. Recomendado: usar
sempre a app do vendedor de teste ("BoraMed Teste" 908829636068202 — o webhook
dela já aponta p/ o túnel) e trocar só o par:

| Fluxo | Credenciais (front `environment.local.ts` + edge `.env.local`) | payer (e-mail da conta logada) |
|---|---|---|
| `/preapproval` (mensal C1/C3/C5/C10) | **APP_USR do vendedor** | comprador de teste (obrigatório) |
| `/v1/payments` (semestral/Pix/boleto/3DS) | **TEST- do vendedor** | comprador de teste (obrigatório) |
| `/v1/payments` (alternativa) | TEST- da conta produtiva | **NÃO** pode ser test user (400 Invalid users involved) |

Sempre trocar public key (front) e access token (edge) **juntos** e reiniciar o
`functions serve`. Com o par do vendedor, o e-mail da conta BoraMed logada
precisa ser o do comprador de teste. No banco local:

```sql
update auth.users  set email='test_user_3564881035891632645@testuser.com' where email='teste@boramed.com';
update public.profiles set email='test_user_3564881035891632645@testuser.com' where email='teste@boramed.com';
```

(Um `db reset` recria `teste@boramed.com` — repita o update. Passe o e-mail aos
runners via `EMAIL=...`.)

### Vendedor de teste da conta nova (2026-12-17)

Depois da migração do Mercado Pago para a conta do BoraMed foram criados, nela,
o vendedor `TESTUSER3402939129792842109` (app "BoraMed Sandbox Assinatura",
6224738799711157) e o comprador `test_user_4729700066845293860@testuser.com`.

- Essa app **não tem credenciais `TEST-`** (a página nem existe): serve só para
  `/preapproval`, com o par `APP_USR`. Para Pix/boleto/3DS (`/v1/payments`)
  continue no par `TEST-` do vendedor antigo + comprador antigo — com `APP_USR`
  o MP responde `401 Unauthorized use of live credentials`.
- `/preapproval` com par `TEST-` responde `400 Resource not found`.
- Mastercard de teste: `/preapproval` devolve
  `Unsupported_credit_card_for_recurring_payment` e o Brick nem resolve o BIN.
  Use o Visa `4235 6477 2802 5682`.
- `mp-seller-login.mjs` aceita `MP_TEST_SELLER=<usuário>` e, sem
  `MP_TEST_SELLER_PASS`, o humano digita a senha na janela. Confira que o login
  foi do usuário de TESTE (cookie `orgnickp` em `session.json`), não da conta real.
- `api-assinatura.mjs`: fumaça do contrato direto na API (cria sem plano
  associado, consulta, troca cartão com Device ID, cancela). `HOLDER=OTHE`
  exercita a recusa (`CC_VAL_433`).
- Runners de tela aceitam `BASE=http://localhost:4290` (a 4200 costuma estar
  ocupada por outra sessão) e o usuário local não pode ser admin (admin tem
  acesso e o checkout redireciona): `update profiles set papel='aluno'`.
- Banner de recusa anterior confunde o runner: `delete from pagamento_intencao`
  entre os casos.

### Bateria completa (2026-12-17)

- `f5-cartoes.mjs`: `MOBILE=1` roda em 390x844; `RETRY=<titular>` mede se a
  recusa ficou visível e tenta de novo na mesma página. Titulares cobertos no
  avulso: APRO, OTHE, CONT, CALL, FUND, SECU, EXPI, FORM, CARD, INST, DUPL,
  LOCK, CTNA, ATTE, BLAC, UNSU, TEST.
- Na assinatura o sandbox devolve sempre `CC_VAL_433`, qualquer que seja o
  titular de recusa: não dá para exercitar motivos específicos.
- **3DS:** o Status Screen Brick responde `404 Failed to get payment data` em
  `GET /bricks/payments/<id>` com o par `TEST-` do vendedor de teste, então o
  challenge não abre no sandbox (nem o de sucesso nem o de falha). A tela de
  falha foi validada; o challenge em si, não.
- Estados da tela de status que o sandbox não produz (Pix pago, expirado,
  estornado, recusa tardia) foram forçados com `update pagamento_intencao`
  no banco local, com a tela aberta.

## Variáveis dos runners

- `EMAIL` — login na plataforma (default `teste@boramed.com` / senha `Teste123!`).
- `CARD` — nº do cartão de teste (default Mastercard `5031 4332 1540 6351`).
  Com a public key APP_USR do vendedor o BIN do Mastercard **não resolve** —
  use o Visa: `CARD='4235 6477 2802 5682'`.
- `PLANO` — `semestral` (default) ou `mensal` (f5-cartoes).
- `OUT_DIR` — pasta dos screenshots.

| Script | O que faz |
|---|---|
| `f5-cartoes.mjs [HOLDER] [parcelas]` | Cartões no `/checkout/<PLANO>`. Sem args roda FUND, SECU, CALL e APRO 6x. Ex.: `PLANO=mensal CARD='4235 6477 2802 5682' EMAIL=test_user_... node f5-cartoes.mjs APRO` |
| `f5-pix-boleto-3ds.mjs pix\|boleto\|3ds` | Pix (QR/countdown), boleto (endereço; **Estado = UF "SP"**, nome por extenso é recusado pelo MP) e challenge 3DS |
| `api-409.mjs` | Direto na API: card token via public key + `mp-processar-assinatura` → valida o 409 de acesso ativo |
| `manual-mensal.mjs` | Abre `/dashboard/assinatura` e tenta cancelar — serve p/ C3 (cancelar → carência) e p/ acessos manuais/cortesia |
| `mp-seller-login.mjs` | Login **headed** no MP como vendedor de teste (humano resolve o captcha, se aparecer); salva `session.json` (gitignored). `MP_TEST_SELLER_PASS` obrigatória |
| `mp-seller-credentials.mjs` | Com a sessão salva, captura as credenciais APP_USR da app "BoraMed Teste" → `creds.json` + screenshot (gitignored) |
| `vendedor-login.mjs [rota]` | Variante **headless** do login (funciona quando não há captcha — caso do Linux em 2026-07-06): loga e abre a rota do painel (default `webhooks`) — útil p/ reconfigurar a URL do webhook quando o túnel mudar |

## Webhook de teste (túnel)

O webhook da app do vendedor aponta para um túnel local:
`cloudflared tunnel --url http://127.0.0.1:54321 --protocol http2` — o
`--protocol http2` é OBRIGATÓRIO em redes que degradam QUIC (o MP recebe 502;
caso da rede Linux em 2026-07-06, onde o ngrok é bloqueado de vez).
A URL do quick tunnel **muda a cada sessão** → reconfigure em
painel → app 908829636068202 → Webhooks (abas teste E produção), eventos
"Pagamentos" + "Planos e assinaturas". O secret (Assinatura secreta) vai em
`MP_WEBHOOK_SECRET` no `.env.local` (não muda ao trocar a URL).

Atenção ao rate limit real (5 tentativas/15min por usuário): entre baterias,
`delete from pagamento_intencao` no banco local libera.
