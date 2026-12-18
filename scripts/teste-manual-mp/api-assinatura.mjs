// Fumaça do contrato de ASSINATURA direto na API do MP (sandbox), com o mesmo
// payload do mp-processar-assinatura: preapproval SEM plano associado,
// status authorized, Device ID no header. Depois troca o cartão e cancela.
// Uso: PAYER=test_user_...@testuser.com [CARD=...] node api-assinatura.mjs
// Credenciais: environment.local.ts + .env.local, ou MP_PUBLIC_KEY / MP_TOKEN no ambiente.
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

const ler = (rel, re) => readFileSync(new URL(rel, import.meta.url), 'utf8').match(re)?.[1];
const publicKey = process.env.MP_PUBLIC_KEY ?? ler('../../frontend/src/environments/environment.local.ts', /mercadoPagoPublicKey:\s*'([^']+)'/);
const token = process.env.MP_TOKEN ?? ler('../../supabase/functions/.env.local', /^MP_ACCESS_TOKEN=(\S+)/m);
const PAYER = process.env.PAYER;
const CARD = (process.env.CARD ?? '5031433215406351').replace(/\s/g, '');
if (!publicKey || !token || !PAYER) throw new Error('faltam public key, access token ou PAYER');

const MP = 'https://api.mercadopago.com';
const auth = { Authorization: `Bearer ${token}`, 'content-type': 'application/json', 'X-meli-session-id': 'armor.teste-fumaca' };
const cardToken = async () => {
  const t = await fetch(`${MP}/v1/card_tokens?public_key=${publicKey}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      card_number: CARD,
      expiration_month: 11,
      expiration_year: 2030,
      security_code: '123',
      cardholder: { name: process.env.HOLDER ?? 'APRO', identification: { type: 'CPF', number: '12345678909' } },
    }),
  }).then((r) => r.json());
  if (!t.id) throw new Error('card token falhou: ' + JSON.stringify(t).slice(0, 300));
  return t.id;
};
const passo = (nome, ok, extra = '') => {
  console.log(`${ok ? 'OK  ' : 'FALHA'} ${nome} ${extra}`);
  if (!ok) process.exitCode = 1;
};

const criar = await fetch(`${MP}/preapproval`, {
  method: 'POST',
  headers: { ...auth, 'X-Idempotency-Key': randomUUID() },
  body: JSON.stringify({
    reason: 'Assinatura BoraMed - Plano Essencial Mensal',
    external_reference: randomUUID(),
    payer_email: PAYER,
    card_token_id: await cardToken(),
    back_url: 'https://www.boramedoficial.com.br/assinatura/retorno',
    status: 'authorized',
    auto_recurring: { frequency: 1, frequency_type: 'months', transaction_amount: 23.9, currency_id: 'BRL' },
  }),
});
const pre = await criar.json();
passo('POST /preapproval (sem plano, authorized)', criar.ok && pre.status === 'authorized', `http=${criar.status} status=${typeof pre.status === 'string' ? pre.status : pre.message}`);
if (!pre.id) process.exit(1);

const lido = await fetch(`${MP}/preapproval/${pre.id}`, { headers: auth }).then((r) => r.json());
passo('GET /preapproval', lido.status === 'authorized' && !lido.preapproval_plan_id, `next_payment_date=${lido.next_payment_date}`);

const faturas = await fetch(`${MP}/authorized_payments/search?preapproval_id=${pre.id}`, { headers: auth });
passo('GET /authorized_payments/search', faturas.ok, `http=${faturas.status} n=${(await faturas.json()).results?.length ?? '?'}`);

const troca = await fetch(`${MP}/preapproval/${pre.id}`, {
  method: 'PUT',
  headers: auth,
  body: JSON.stringify({ card_token_id: await cardToken() }),
});
passo('PUT /preapproval (trocar cartão, com Device ID)', troca.ok, `http=${troca.status}`);

const cancel = await fetch(`${MP}/preapproval/${pre.id}`, { method: 'PUT', headers: auth, body: JSON.stringify({ status: 'cancelled' }) });
passo('PUT /preapproval (cancelar)', cancel.ok && (await cancel.json()).status === 'cancelled', `http=${cancel.status}`);
