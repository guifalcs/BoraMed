import type { Deps } from "../_shared/deps.ts";
import { hasActiveAccess } from "../_shared/access.ts";
import { corsHeaders, json } from "../_shared/cors.ts";
import { asaas } from "../_shared/asaas-api.ts";
import { cupomErro } from "../mp-processar-pagamento/handler.ts";

// Assinatura MENSAL no cartão via Asaas: cria a página de pagamento hospedada
// (POST /checkouts, RECURRENT) e devolve o link. O aluno digita o cartão na
// página do Asaas — os dados nunca passam pelo BoraMed. O acesso é concedido
// pelo asaas-webhook quando a 1ª cobrança confirma; a intenção guarda o id do
// checkout, que é o que o Asaas devolve em cada cobrança (ele NÃO propaga o
// externalReference pelo checkout — verificado no sandbox em 2026-12-17).

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

const dataBrasilia = (d: Date, locale: string) =>
  new Intl.DateTimeFormat(locale, { timeZone: "America/Sao_Paulo" }).format(d);

export async function handleCriarCheckoutAsaas(
  req: Request,
  deps: Deps,
): Promise<Response> {
  const cors = corsHeaders(req);
  const reply = (data: unknown, status = 200) => json(data, status, cors);

  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "method not allowed" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return reply({ error: "missing token" }, 401);
  const { data: callerData, error: callerError } = await deps
    .caller(authHeader)
    .auth.getUser();
  if (callerError || !callerData.user) {
    return reply({ error: "unauthorized" }, 401);
  }
  const user = callerData.user;

  let body: { attempt_id?: string; plano_slug?: string; cupom_codigo?: string };
  try {
    body = await req.json();
  } catch {
    return reply({ error: "invalid body" }, 400);
  }
  const attemptId = body.attempt_id;
  if (!attemptId || typeof attemptId !== "string" || !UUID_RE.test(attemptId)) {
    return reply({ error: "invalid attempt_id" }, 400);
  }
  if (!body.plano_slug || typeof body.plano_slug !== "string") {
    return reply({ error: "invalid plano_slug" }, 400);
  }

  const appUrl = (deps.env("APP_URL") ?? "").replace(/\/$/, "");
  if (!deps.env("ASAAS_API_KEY") || !appUrl) {
    return reply({ error: "Assinatura no cartão indisponível no momento." }, 503);
  }

  const admin = deps.admin();

  const { data: plano } = await admin
    .from("plano")
    .select("id, nome, ativo, recorrente, preco_centavos")
    .eq("slug", body.plano_slug)
    .maybeSingle();
  if (!plano) return reply({ error: "plano não encontrado" }, 404);
  if (!plano.ativo) return reply({ error: "plano inativo" }, 400);
  if (!plano.recorrente) return reply({ error: "plano não é recorrente" }, 400);

  // Bloqueia cobrança dupla enquanto houver acesso ativo.
  const { data: assinaturas } = await admin
    .from("assinatura")
    .select("status, proxima_cobranca")
    .eq("user_id", user.id)
    .in("status", ["authorized", "cancelled", "paused"]);
  const linhas = assinaturas ?? [];
  if (
    hasActiveAccess(
      linhas.filter((a) => a.status !== "paused"),
      deps.now().getTime(),
    )
  ) {
    const carencia = linhas.find((a) => a.status === "cancelled" && a.proxima_cobranca);
    const ativa = linhas.some((a) => a.status === "authorized");
    return reply({
      error: !ativa && carencia
        ? `Sua assinatura foi cancelada e o acesso segue até ${
          dataBrasilia(new Date(carencia.proxima_cobranca!), "pt-BR")
        }. Depois dessa data você pode assinar de novo.`
        : "Você já tem um acesso ativo. Não é preciso pagar de novo.",
    }, 409);
  }
  if (linhas.some((a) => a.status === "paused")) {
    return reply({
      error:
        'Sua assinatura está pausada. Reative-a em "Minha assinatura" para voltar a estudar.',
    }, 409);
  }

  const desde = new Date(deps.now().getTime() - RATE_LIMIT_WINDOW_MS)
    .toISOString();
  const { data: recentes } = await admin
    .from("pagamento_intencao")
    .select("id, asaas_checkout_id")
    .eq("user_id", user.id)
    .gte("criado_em", desde);
  if (
    (recentes ?? []).filter((r) => r.asaas_checkout_id).length >= RATE_LIMIT_MAX
  ) {
    return reply({
      error: "Muitas tentativas em pouco tempo. Aguarde alguns minutos.",
    }, 429);
  }

  // Uma página viva por aluno: as anteriores são canceladas, para ninguém
  // pagar duas (aba esquecida, voltar e clicar de novo).
  const { data: abertas } = await admin
    .from("pagamento_intencao")
    .select("id, asaas_checkout_id")
    .eq("user_id", user.id)
    .eq("status", "pendente");
  for (const i of abertas ?? []) {
    if (!i.asaas_checkout_id) continue;
    await asaas(deps, "POST", `/checkouts/${i.asaas_checkout_id}/cancel`);
    await admin
      .from("pagamento_intencao")
      .update({ status: "cancelada", status_detail: "substituida" })
      .eq("id", i.id)
      .eq("status", "pendente");
  }

  // Cupom: o desconto vale nas N primeiras cobranças (cupom.meses_desconto);
  // o asaas-webhook sobe a assinatura para o preço cheio depois da N-ésima.
  let cupomId: string | null = null;
  let desconto = 0;
  let meses = 1;
  const cupomCodigo = typeof body.cupom_codigo === "string" ? body.cupom_codigo.trim() : "";
  if (cupomCodigo) {
    const { data: cupData, error: cupError } = await admin.rpc("validar_cupom", {
      p_codigo: cupomCodigo,
      p_plano_slug: body.plano_slug,
      p_user_id: user.id,
    });
    const cup = Array.isArray(cupData) ? cupData[0] : cupData;
    if (cupError || !cup?.valido) return reply({ error: cupomErro(cup?.motivo) }, 400);
    cupomId = (cup.cupom_id as string | null) ?? null;
    desconto = Math.min(Number(cup.desconto_centavos) || 0, plano.preco_centavos);
    const { data: c } = await admin
      .from("cupom")
      .select("meses_desconto")
      .eq("id", cupomId)
      .maybeSingle();
    meses = Number(c?.meses_desconto) || 1;
  }
  const valor = plano.preco_centavos - desconto;
  // O Asaas não cobra menos de R$ 5,00 no cartão.
  if (valor < 500) {
    return reply({ error: "Este cupom não pode ser usado na assinatura no cartão. Use o Pix." }, 400);
  }
  const cheio = (plano.preco_centavos / 100).toFixed(2).replace(".", ",");

  const { data: intencao, error: intencaoError } = await admin
    .from("pagamento_intencao")
    .insert({
      user_id: user.id,
      plano_id: plano.id,
      tipo: "assinatura",
      idempotency_key: attemptId,
      valor_centavos: valor,
      desconto_centavos: desconto,
      cupom_id: cupomId,
      metodo: "credit_card",
      parcelas: 1,
      status: "criada",
    })
    .select("id")
    .single();
  if (intencaoError || !intencao) {
    // Duplo clique com o mesmo attempt_id: a 1ª chamada já está criando a página.
    return reply({ error: "Pagamento em processamento. Aguarde…" }, 409);
  }

  const retorno = `${appUrl}/checkout/${encodeURIComponent(body.plano_slug)}`;
  // O Asaas só aceita callback https público (recusa localhost). Em dev,
  // ASAAS_RETORNO_URL aponta para o redirecionador mp-retorno via túnel.
  const devRetorno = deps.env("ASAAS_RETORNO_URL");
  const res = await asaas(deps, "POST", "/checkouts", {
    billingTypes: ["CREDIT_CARD"],
    chargeTypes: ["RECURRENT"],
    minutesToExpire: 60,
    externalReference: intencao.id,
    callback: devRetorno
      ? { successUrl: devRetorno, cancelUrl: devRetorno, expiredUrl: devRetorno }
      : {
        successUrl: `${appUrl}/assinatura/retorno`,
        cancelUrl: retorno,
        expiredUrl: retorno,
      },
    // name tem limite de 30 caracteres no Asaas.
    items: [{
      name: `BoraMed ${plano.nome}`.slice(0, 30),
      description: desconto
        ? `${meses === 1 ? "1º mês" : `${meses} primeiros meses`} com desconto, depois R$ ${cheio} por mês`
        : "Assinatura mensal, cancele quando quiser",
      quantity: 1,
      value: valor / 100,
    }],
    subscription: {
      cycle: "MONTHLY",
      // Hoje em Brasília: em UTC, quem paga depois das 21h cairia em "amanhã"
      // e o Asaas não cobraria na hora.
      nextDueDate: dataBrasilia(deps.now(), "en-CA"),
    },
  });
  const checkoutId = res?.body["id"];
  const link = res?.body["link"];
  if (
    !res?.ok || typeof checkoutId !== "string" || typeof link !== "string"
  ) {
    console.error("Asaas /checkouts error:", res?.status);
    await admin
      .from("pagamento_intencao")
      .update({ status: "cancelada", status_detail: "asaas_indisponivel" })
      .eq("id", intencao.id);
    return reply({
      error: "Pagamento temporariamente indisponível. Tente novamente.",
    }, 502);
  }

  await admin
    .from("pagamento_intencao")
    .update({ asaas_checkout_id: checkoutId, status: "pendente" })
    .eq("id", intencao.id);

  return reply({ intencao_id: intencao.id, link });
}
