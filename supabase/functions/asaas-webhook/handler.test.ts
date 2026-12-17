import { assertEquals } from "@std/assert";
import { handleAsaasWebhook, proximaCobranca } from "./handler.ts";
import { FakeDb, makeDeps } from "../_shared/test/fake.ts";

const TOKEN = "tok_0123456789abcdef0123456789abcdef";
const ENV = { ASAAS_WEBHOOK_TOKEN: TOKEN, ASAAS_API_KEY: "$aact_hmlg_x", ASAAS_API_URL: "https://asaas.test/v3" };
const NOW = new Date("2026-12-17T15:00:00.000Z");
const hook = (body: unknown, token: string | null = TOKEN) =>
  new Request("https://proj.supabase.co/functions/v1/asaas-webhook", {
    method: "POST",
    headers: { "content-type": "application/json", ...(token ? { "asaas-access-token": token } : {}) },
    body: JSON.stringify(body),
  });
const payment = (extra: Record<string, unknown> = {}) => ({
  id: "pay_1", subscription: "sub_1", checkoutSession: "ck-1", value: 23.9, netValue: 22.94,
  dueDate: "2026-12-17", billingType: "CREDIT_CARD", creditCard: { creditCardBrand: "VISA" }, ...extra,
});
const dbComIntencao = (extra: Record<string, unknown[]> = {}) =>
  new FakeDb({
    pagamento_intencao: [{ id: "int-1", user_id: "user-1", plano_id: "pl-m", asaas_checkout_id: "ck-1", status: "pendente" }],
    ...extra,
  });
// deno-lint-ignore no-explicit-any
const run = (db: FakeDb, body: unknown, fetch?: any) =>
  handleAsaasWebhook(hook(body), makeDeps({ db, env: ENV, now: NOW, fetch }));

Deno.test("asaas-webhook: token errado ou ausente → 401", async () => {
  const deps = makeDeps({ db: new FakeDb(), env: ENV });
  assertEquals((await handleAsaasWebhook(hook({ id: "e", event: "X" }, "errado"), deps)).status, 401);
  assertEquals((await handleAsaasWebhook(hook({ id: "e", event: "X" }, null), deps)).status, 401);
});

Deno.test("asaas-webhook: 1ª cobrança confirmada cria a assinatura, o pagamento e aprova a intenção", async () => {
  const db = dbComIntencao({ assinatura: [{ id: "velha", user_id: "user-1", status: "authorized", mp_preapproval_id: "P" }] });
  const res = await run(db, { id: "evt_1", event: "PAYMENT_CONFIRMED", payment: payment() });
  assertEquals(res.status, 200);
  const nova = db.rows("assinatura").find((a) => a.asaas_subscription_id === "sub_1")!;
  assertEquals(nova.status, "authorized");
  assertEquals(nova.user_id, "user-1");
  assertEquals(nova.plano_id, "pl-m");
  assertEquals(nova.proxima_cobranca, "2027-01-18T02:59:59.000Z");
  assertEquals(db.rows("assinatura").find((a) => a.id === "velha")!.status, "cancelled");
  const pag = db.rows("pagamento")[0];
  assertEquals([pag.asaas_payment_id, pag.status, pag.valor_centavos, pag.liquido_centavos, pag.metodo_pagamento, pag.intencao_id],
    ["pay_1", "approved", 2390, 2294, "visa", "int-1"]);
  assertEquals(db.rows("pagamento_intencao")[0].status, "aprovada");
});

Deno.test("asaas-webhook: evento repetido não reprocessa; CONFIRMED + RECEIVED não duplicam pagamento", async () => {
  const db = dbComIntencao();
  await run(db, { id: "evt_1", event: "PAYMENT_CONFIRMED", payment: payment() });
  await run(db, { id: "evt_1", event: "PAYMENT_CONFIRMED", payment: payment() });
  await run(db, { id: "evt_2", event: "PAYMENT_RECEIVED", payment: payment() });
  assertEquals(db.rows("assinatura").length, 1);
  assertEquals(db.rows("pagamento").length, 1);
});

Deno.test("asaas-webhook: renovação estende o acesso e registra novo pagamento", async () => {
  const db = new FakeDb({
    assinatura: [{ id: "a1", user_id: "user-1", status: "authorized", asaas_subscription_id: "sub_1", proxima_cobranca: "2027-01-18T02:59:59.000Z" }],
  });
  await run(db, { id: "evt_3", event: "PAYMENT_CONFIRMED", payment: payment({ id: "pay_2", checkoutSession: null, dueDate: "2027-01-17" }) });
  assertEquals(db.rows("assinatura")[0].proxima_cobranca, "2027-02-18T02:59:59.000Z");
  assertEquals(db.rows("pagamento")[0].assinatura_id, "a1");
});

Deno.test("asaas-webhook: renovação recusada registra a recusa e não mexe no acesso", async () => {
  const db = new FakeDb({
    assinatura: [{ id: "a1", user_id: "user-1", status: "authorized", asaas_subscription_id: "sub_1", proxima_cobranca: "2027-01-18T02:59:59.000Z" }],
  });
  await run(db, { id: "evt_4", event: "PAYMENT_CREDIT_CARD_CAPTURE_REFUSED", payment: payment({ id: "pay_2", checkoutSession: null }) });
  assertEquals(db.rows("pagamento")[0].status, "rejected");
  assertEquals(db.rows("assinatura")[0].status, "authorized");
  assertEquals(db.rows("assinatura")[0].proxima_cobranca, "2027-01-18T02:59:59.000Z");
});

Deno.test("asaas-webhook: assinatura removida no Asaas → cancelada, período pago preservado", async () => {
  const db = new FakeDb({
    assinatura: [{ id: "a1", user_id: "user-1", status: "authorized", asaas_subscription_id: "sub_1", proxima_cobranca: "2027-01-18T02:59:59.000Z" }],
  });
  await run(db, { id: "evt_5", event: "SUBSCRIPTION_DELETED", subscription: { id: "sub_1" } });
  assertEquals(db.rows("assinatura")[0].status, "cancelled");
  assertEquals(db.rows("assinatura")[0].proxima_cobranca, "2027-01-18T02:59:59.000Z");
});

Deno.test("asaas-webhook: estorno revoga o acesso na hora e encerra a recorrência no Asaas", async () => {
  const db = new FakeDb({
    assinatura: [{ id: "a1", user_id: "user-1", status: "authorized", asaas_subscription_id: "sub_1", proxima_cobranca: "2027-01-18T02:59:59.000Z" }],
  });
  const chamadas: string[] = [];
  const fetch = ((url: string, init: RequestInit) => {
    chamadas.push(`${init.method} ${url}`);
    return Promise.resolve(new Response(JSON.stringify({ deleted: true })));
  }) as unknown as typeof globalThis.fetch;
  await run(db, { id: "evt_6", event: "PAYMENT_REFUNDED", payment: payment({ checkoutSession: null }) }, fetch);
  assertEquals(db.rows("assinatura")[0].status, "cancelled");
  assertEquals(db.rows("assinatura")[0].proxima_cobranca, NOW.toISOString());
  assertEquals(db.rows("pagamento")[0].status, "refunded");
  assertEquals(chamadas, ["DELETE https://asaas.test/v3/subscriptions/sub_1"]);
});

Deno.test("asaas-webhook: página expirada marca a intenção; cobrança sem vínculo é ignorada com 200", async () => {
  const db = dbComIntencao();
  await run(db, { id: "evt_7", event: "CHECKOUT_EXPIRED", checkout: { id: "ck-1" } });
  assertEquals(db.rows("pagamento_intencao")[0].status, "expirada");
  const res = await run(db, { id: "evt_8", event: "PAYMENT_CONFIRMED", payment: payment({ subscription: "sub_x", checkoutSession: "ck-x" }) });
  assertEquals(res.status, 200);
  assertEquals(db.rows("assinatura").length, 0);
});

Deno.test("proximaCobranca: fim do dia (Brasília) do vencimento seguinte", () => {
  assertEquals(proximaCobranca("2026-12-17"), "2027-01-18T02:59:59.000Z");
  assertEquals(proximaCobranca("2026-12-31"), "2027-02-01T02:59:59.000Z");
});
