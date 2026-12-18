import { assertEquals } from "@std/assert";
import { handleCriarCheckoutAsaas } from "./handler.ts";
import { FakeDb, fakeFetch, makeDeps } from "../_shared/test/fake.ts";

const ATTEMPT = "11111111-1111-4111-8111-111111111111";
const ENV = { ASAAS_API_KEY: "$aact_hmlg_x", ASAAS_API_URL: "https://asaas.test/v3" };
const baseDb = (extra: Record<string, unknown[]> = {}) =>
  new FakeDb({
    plano: [
      { id: "pl-m", slug: "essencial-mensal", nome: "Essencial Mensal", ativo: true, recorrente: true, preco_centavos: 2390 },
      { id: "pl-s", slug: "semestral", nome: "Semestral", ativo: true, recorrente: false, preco_centavos: 8340 },
    ],
    ...extra,
  });
const request = (body: unknown) =>
  new Request("https://proj.supabase.co/functions/v1/asaas-criar-checkout", {
    method: "POST",
    headers: { "content-type": "application/json", Authorization: "Bearer jwt" },
    body: JSON.stringify(body),
  });
const okFetch = () =>
  fakeFetch([{ match: "/checkouts", body: { id: "ck-1", link: "https://asaas.test/checkoutSession/show/ck-1" } }]);

Deno.test("asaas-criar-checkout: cria a página e grava o id do checkout na intenção", async () => {
  const db = baseDb();
  let enviado: Record<string, unknown> = {};
  const fetch = ((url: string, init: RequestInit) => {
    enviado = { url, headers: init.headers, body: JSON.parse(String(init.body)) };
    return Promise.resolve(new Response(JSON.stringify({ id: "ck-1", link: "https://asaas.test/c/ck-1" })));
  }) as unknown as typeof globalThis.fetch;
  const res = await handleCriarCheckoutAsaas(
    request({ attempt_id: ATTEMPT, plano_slug: "essencial-mensal" }),
    makeDeps({ db, fetch, env: ENV, caller: { id: "user-1", email: "a@b.com" } }),
  );
  assertEquals(res.status, 200);
  assertEquals((await res.json()).link, "https://asaas.test/c/ck-1");
  const int = db.rows("pagamento_intencao")[0];
  assertEquals(int.asaas_checkout_id, "ck-1");
  assertEquals(int.status, "pendente");
  assertEquals(int.valor_centavos, 2390);
  assertEquals(enviado.url, "https://asaas.test/v3/checkouts");
  const body = enviado.body as Record<string, unknown>;
  assertEquals(body.chargeTypes, ["RECURRENT"]);
  assertEquals(body.billingTypes, ["CREDIT_CARD"]);
  assertEquals((body.items as { value: number }[])[0].value, 23.9);
  assertEquals((body.subscription as { cycle: string }).cycle, "MONTHLY");
  assertEquals((body.callback as { successUrl: string }).successUrl, "https://boramed.com/assinatura/retorno");
});

Deno.test("asaas-criar-checkout: plano não recorrente → 400", async () => {
  const res = await handleCriarCheckoutAsaas(
    request({ attempt_id: ATTEMPT, plano_slug: "semestral" }),
    makeDeps({ db: baseDb(), fetch: okFetch(), env: ENV, caller: { id: "user-1" } }),
  );
  assertEquals(res.status, 400);
});

Deno.test("asaas-criar-checkout: acesso ativo → 409, sem chamar o Asaas", async () => {
  const db = baseDb({ assinatura: [{ id: "a1", user_id: "user-1", status: "authorized", proxima_cobranca: "2026-12-01T00:00:00Z" }] });
  const res = await handleCriarCheckoutAsaas(
    request({ attempt_id: ATTEMPT, plano_slug: "essencial-mensal" }),
    makeDeps({ db, env: ENV, caller: { id: "user-1" } }),
  );
  assertEquals(res.status, 409);
  assertEquals(db.rows("pagamento_intencao").length, 0);
});

Deno.test("asaas-criar-checkout: sem chave configurada → 503", async () => {
  const res = await handleCriarCheckoutAsaas(
    request({ attempt_id: ATTEMPT, plano_slug: "essencial-mensal" }),
    makeDeps({ db: baseDb(), caller: { id: "user-1" } }),
  );
  assertEquals(res.status, 503);
});

Deno.test("asaas-criar-checkout: Asaas fora do ar → 502 e intenção cancelada", async () => {
  const db = baseDb();
  const res = await handleCriarCheckoutAsaas(
    request({ attempt_id: ATTEMPT, plano_slug: "essencial-mensal" }),
    makeDeps({ db, fetch: fakeFetch([{ match: "/checkouts", status: 500, body: {} }]), env: ENV, caller: { id: "user-1" } }),
  );
  assertEquals(res.status, 502);
  assertEquals(db.rows("pagamento_intencao")[0].status, "cancelada");
});

Deno.test("asaas-criar-checkout: sem JWT → 401", async () => {
  const res = await handleCriarCheckoutAsaas(
    new Request("https://x/asaas-criar-checkout", { method: "POST", body: "{}" }),
    makeDeps({ db: baseDb(), env: ENV }),
  );
  assertEquals(res.status, 401);
});

Deno.test("asaas-criar-checkout: 1ª cobrança é hoje em Brasília, mesmo depois das 21h (já amanhã em UTC)", async () => {
  let corpo: Record<string, unknown> = {};
  const fetch = ((_url: string, init: RequestInit) => {
    corpo = JSON.parse(String(init.body));
    return Promise.resolve(new Response(JSON.stringify({ id: "ck-1", link: "https://asaas.test/c/ck-1" })));
  }) as unknown as typeof globalThis.fetch;
  await handleCriarCheckoutAsaas(
    request({ attempt_id: ATTEMPT, plano_slug: "essencial-mensal" }),
    makeDeps({ db: baseDb(), fetch, env: ENV, now: new Date("2026-12-18T01:30:00.000Z"), caller: { id: "user-1", email: "a@b.com" } }),
  );
  assertEquals((corpo.subscription as { nextDueDate: string }).nextDueDate, "2026-12-17");
});

Deno.test("asaas-criar-checkout: abrir outra página cancela a anterior (uma página viva por aluno)", async () => {
  const db = baseDb({
    pagamento_intencao: [{ id: "int-0", user_id: "user-1", status: "pendente", asaas_checkout_id: "ck-0", criado_em: "2026-12-17T14:59:00.000Z" }],
  });
  const urls: string[] = [];
  const fetch = ((url: string) => {
    urls.push(url);
    return Promise.resolve(new Response(JSON.stringify({ id: "ck-1", link: "https://asaas.test/c/ck-1" })));
  }) as unknown as typeof globalThis.fetch;
  const res = await handleCriarCheckoutAsaas(
    request({ attempt_id: ATTEMPT, plano_slug: "essencial-mensal" }),
    makeDeps({ db, fetch, env: ENV, caller: { id: "user-1", email: "a@b.com" } }),
  );
  assertEquals(res.status, 200);
  assertEquals(urls[0], "https://asaas.test/v3/checkouts/ck-0/cancel");
  assertEquals(db.rows("pagamento_intencao").find((i) => i.id === "int-0")!.status, "cancelada");
});

Deno.test("asaas-criar-checkout: cupom cobra o valor com desconto e avisa o preço cheio depois", async () => {
  const db = baseDb({ cupom: [{ id: "cup-1", meses_desconto: 3 }] });
  let item: { value: number; description: string } | undefined;
  const fetch = ((_u: string, init: RequestInit) => {
    item = JSON.parse(String(init.body)).items[0];
    return Promise.resolve(new Response(JSON.stringify({ id: "ck-1", link: "https://asaas.test/c/ck-1" })));
  }) as unknown as typeof globalThis.fetch;
  const deps = makeDeps({ db, fetch, env: ENV, caller: { id: "user-1", email: "a@b.com" } });
  const admin = deps.admin();
  // validar_cupom é a fonte do desconto; aqui devolve 20% de 23,90.
  // deno-lint-ignore no-explicit-any
  deps.admin = () => ({ ...admin, from: (t: string) => admin.from(t), rpc: () => Promise.resolve({ data: [{ valido: true, cupom_id: "cup-1", desconto_centavos: 478 }], error: null }) }) as any;
  const res = await handleCriarCheckoutAsaas(request({ attempt_id: ATTEMPT, plano_slug: "essencial-mensal", cupom_codigo: "X20" }), deps);
  assertEquals(res.status, 200);
  const int = db.rows("pagamento_intencao")[0];
  assertEquals([int.valor_centavos, int.desconto_centavos, int.cupom_id], [1912, 478, "cup-1"]);
  assertEquals(item, { ...item!, value: 19.12, description: "3 primeiros meses com desconto, depois R$ 23,90 por mês" });
});
