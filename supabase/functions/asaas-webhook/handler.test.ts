import { assertEquals } from "@std/assert";
import { handleAsaasWebhook, proximaCobranca, reconciliarAsaas } from "./handler.ts";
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

// fetch que anota as chamadas e responde 200, salvo as rotas em `falhas`.
const gravador = (falhas: Record<string, number> = {}) => {
  const chamadas: string[] = [];
  // deno-lint-ignore no-explicit-any
  const fetch = (url: any, init: any) => {
    chamadas.push(`${init?.method} ${String(url).replace(/^https:\/\/[^/]+(\/v3)?/, "")}`);
    const status = Object.entries(falhas).find(([m]) => String(url).includes(m))?.[1] ?? 200;
    return Promise.resolve({ ok: status < 300, status, json: () => Promise.resolve({}) } as Response);
  };
  return { chamadas, fetch };
};
const VENCIDA = "2026-12-01T02:59:59.000Z";

Deno.test("asaas-webhook: 1ª cobrança cria a assinatura, encerra a vencida no provedor e desliga os avisos do Asaas", async () => {
  const db = dbComIntencao({
    assinatura: [{ id: "velha", user_id: "user-1", status: "authorized", mp_preapproval_id: "P", proxima_cobranca: VENCIDA }],
  });
  const g = gravador();
  const res = await handleAsaasWebhook(
    hook({ id: "evt_1", event: "PAYMENT_CONFIRMED", payment: payment({ customer: "cus_1" }) }),
    makeDeps({ db, env: { ...ENV, MP_ACCESS_TOKEN: "mp" }, now: NOW, fetch: g.fetch }),
  );
  assertEquals(res.status, 200);
  const nova = db.rows("assinatura").find((a) => a.asaas_subscription_id === "sub_1")!;
  assertEquals([nova.status, nova.user_id, nova.plano_id, nova.proxima_cobranca],
    ["authorized", "user-1", "pl-m", "2027-01-18T02:59:59.000Z"]);
  assertEquals(db.rows("assinatura").find((a) => a.id === "velha")!.status, "cancelled");
  assertEquals(g.chamadas, ["PUT /preapproval/P", "PUT /customers/cus_1"]);
  const pag = db.rows("pagamento")[0];
  assertEquals([pag.asaas_payment_id, pag.status, pag.valor_centavos, pag.liquido_centavos, pag.metodo_pagamento, pag.intencao_id],
    ["pay_1", "approved", 2390, 2294, "visa", "int-1"]);
  assertEquals(db.rows("pagamento_intencao")[0].status, "aprovada");
});

Deno.test("asaas-webhook: quem já tem acesso recebe o estorno e mantém o plano vigente", async () => {
  const db = dbComIntencao({
    assinatura: [{ id: "semestral", user_id: "user-1", status: "authorized", plano_id: "pl-avancado", mp_payment_id: "9", proxima_cobranca: "2027-06-01T00:00:00.000Z" }],
  });
  const g = gravador();
  const res = await run(db, { id: "evt_1", event: "PAYMENT_CONFIRMED", payment: payment() }, g.fetch);
  assertEquals(res.status, 200);
  assertEquals(g.chamadas, ["POST /payments/pay_1/refund", "DELETE /subscriptions/sub_1"]);
  assertEquals(db.rows("assinatura").map((a) => [a.id, a.status]), [["semestral", "authorized"]]);
  assertEquals([db.rows("pagamento")[0].status, db.rows("pagamento")[0].status_detail], ["refunded", "acesso_ja_ativo"]);
  assertEquals(db.rows("pagamento_intencao")[0].status, "cancelada");
  assertEquals(db.rows("notificacoes").length, 1);
});

Deno.test("asaas-webhook: estorno indisponível → 500 para o Asaas reenviar, sem conceder nada", async () => {
  const db = dbComIntencao({
    assinatura: [{ id: "ativa", user_id: "user-1", status: "authorized", proxima_cobranca: "2027-06-01T00:00:00.000Z" }],
  });
  const res = await run(db, { id: "evt_1", event: "PAYMENT_CONFIRMED", payment: payment() }, gravador({ "/refund": 500 }).fetch);
  assertEquals(res.status, 500);
  assertEquals(db.rows("assinatura").length, 1);
  assertEquals(db.rows("mp_webhook_evento").length, 0);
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

Deno.test("asaas-webhook: RECEIVED não mexe na data do pagamento já confirmado", async () => {
  const db = dbComIntencao();
  const g = gravador();
  await run(db, { id: "evt_1", event: "PAYMENT_CONFIRMED", payment: payment() }, g.fetch);
  await handleAsaasWebhook(
    hook({ id: "evt_2", event: "PAYMENT_RECEIVED", payment: payment() }),
    makeDeps({ db, env: ENV, now: new Date("2027-01-18T12:00:00.000Z"), fetch: g.fetch }),
  );
  assertEquals(db.rows("pagamento")[0].processado_em, NOW.toISOString());
});

Deno.test("asaas-webhook: renovação recusada avisa o aluno uma vez e guarda o link da fatura", async () => {
  const db = new FakeDb({
    assinatura: [{ id: "a1", user_id: "user-1", status: "authorized", asaas_subscription_id: "sub_1", proxima_cobranca: "2027-01-18T02:59:59.000Z" }],
  });
  const p = payment({ id: "pay_2", checkoutSession: null, invoiceUrl: "https://asaas.test/i/2" });
  await run(db, { id: "evt_a", event: "PAYMENT_CREDIT_CARD_CAPTURE_REFUSED", payment: p });
  await run(db, { id: "evt_b", event: "PAYMENT_OVERDUE", payment: p });
  assertEquals(db.rows("notificacoes").length, 1);
  // O sino só navega por `dados.link`.
  assertEquals(db.rows("notificacoes")[0].dados, { link: "/dashboard/assinatura" });
  assertEquals([db.rows("pagamento")[0].asaas_invoice_url, db.rows("pagamento")[0].liquido_centavos], ["https://asaas.test/i/2", null]);
});

Deno.test("asaas-webhook: estorno de um mês antigo não derruba o mês atual", async () => {
  const db = new FakeDb({
    assinatura: [{ id: "a1", user_id: "user-1", status: "authorized", asaas_subscription_id: "sub_1", proxima_cobranca: "2027-02-18T02:59:59.000Z" }],
    pagamento: [
      { id: "p1", assinatura_id: "a1", asaas_payment_id: "pay_1", status: "approved", processado_em: "2026-12-17T15:00:00.000Z" },
      { id: "p2", assinatura_id: "a1", asaas_payment_id: "pay_2", status: "approved", processado_em: "2027-01-17T15:00:00.000Z" },
    ],
  });
  const g = gravador();
  await run(db, { id: "evt_r", event: "PAYMENT_REFUNDED", payment: payment({ checkoutSession: null }) }, g.fetch);
  assertEquals(db.rows("pagamento").find((p) => p.id === "p1")!.status, "refunded");
  assertEquals(db.rows("assinatura")[0].status, "authorized");
  assertEquals(g.chamadas, []);
});

Deno.test("asaas-webhook: estorno com o Asaas fora do ar → 500 (não deixa cobrando quem perdeu o acesso)", async () => {
  const db = new FakeDb({
    assinatura: [{ id: "a1", user_id: "user-1", status: "authorized", asaas_subscription_id: "sub_1", proxima_cobranca: "2027-01-18T02:59:59.000Z" }],
    pagamento: [{ id: "p1", assinatura_id: "a1", asaas_payment_id: "pay_1", status: "approved", processado_em: "2026-12-17T15:00:00.000Z" }],
  });
  const res = await run(db, { id: "evt_r", event: "PAYMENT_REFUNDED", payment: payment({ checkoutSession: null }) }, gravador({ "/subscriptions/": 500 }).fetch);
  assertEquals(res.status, 500);
});

Deno.test("reconciliação Asaas: recupera a cobrança cujo aviso se perdeu e ignora as já registradas", async () => {
  const db = dbComIntencao({
    pagamento: [{ id: "p0", asaas_payment_id: "pay_0", status: "approved" }],
  });
  // deno-lint-ignore no-explicit-any
  const fetch = ((url: any) => {
    const data = String(url).includes("/payments?")
      ? [{ id: "pay_0", subscription: "sub_0" }, payment({ customer: "cus_1" }), { id: "pay_x", subscription: "sub_alheia" }]
      : [];
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ data }) } as Response);
  }) as typeof globalThis.fetch;
  const n = await reconciliarAsaas(makeDeps({ db, env: ENV, now: NOW, fetch }));
  assertEquals(n, 1);
  assertEquals(db.rows("assinatura").map((a) => [a.asaas_subscription_id, a.status]), [["sub_1", "authorized"]]);
  assertEquals(db.rows("pagamento_intencao")[0].status, "aprovada");
  assertEquals(db.rows("pagamento").length, 2);
});

// Cupom de 20% no Essencial mensal: 19,12 com desconto, 23,90 cheio.
const dbCupom = (meses: number) =>
  new FakeDb({
    pagamento_intencao: [{ id: "int-1", user_id: "user-1", plano_id: "pl-m", asaas_checkout_id: "ck-1", status: "pendente", cupom_id: "cup-1" }],
    cupom: [{ id: "cup-1", meses_desconto: meses }],
    plano: [{ id: "pl-m", preco_centavos: 2390 }],
  });
const comDesconto = (id: string, dueDate: string, primeira = false) =>
  payment({ id, value: 19.12, netValue: 18.25, dueDate, checkoutSession: primeira ? "ck-1" : null });

Deno.test("asaas-webhook: cupom de 1 mês → paga a 1ª com desconto e a assinatura sobe para o preço cheio", async () => {
  const db = dbCupom(1);
  const g = gravador();
  assertEquals((await run(db, { id: "e1", event: "PAYMENT_CONFIRMED", payment: comDesconto("pay_1", "2026-12-17", true) }, g.fetch)).status, 200);
  assertEquals(g.chamadas, ["PUT /subscriptions/sub_1"]);
  // 2ª cobrança já no preço cheio: não chama o Asaas de novo nem entra na comissão.
  await run(db, { id: "e2", event: "PAYMENT_CONFIRMED", payment: payment({ id: "pay_2", checkoutSession: null, dueDate: "2027-01-17" }) }, g.fetch);
  assertEquals(g.chamadas.length, 1);
  assertEquals(db.rows("pagamento").map((p) => p.intencao_id ?? null), ["int-1", null]);
});

Deno.test("asaas-webhook: cupom de 3 meses → só sobe o preço depois da 3ª, e as 3 contam para a comissão", async () => {
  const db = dbCupom(3);
  const g = gravador();
  await run(db, { id: "e1", event: "PAYMENT_CONFIRMED", payment: comDesconto("pay_1", "2026-12-17", true) }, g.fetch);
  await run(db, { id: "e2", event: "PAYMENT_CONFIRMED", payment: comDesconto("pay_2", "2027-01-17") }, g.fetch);
  assertEquals(g.chamadas, []);
  await run(db, { id: "e3", event: "PAYMENT_CONFIRMED", payment: comDesconto("pay_3", "2027-02-17") }, g.fetch);
  assertEquals(g.chamadas, ["PUT /subscriptions/sub_1"]);
  assertEquals(db.rows("pagamento").map((p) => p.intencao_id), ["int-1", "int-1", "int-1"]);
});

Deno.test("asaas-webhook: Asaas fora do ar ao subir o preço → 500 para reenviar", async () => {
  const res = await run(dbCupom(1), { id: "e1", event: "PAYMENT_CONFIRMED", payment: comDesconto("pay_1", "2026-12-17", true) }, gravador({ "/subscriptions/": 500 }).fetch);
  assertEquals(res.status, 500);
});
