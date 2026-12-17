import type { Deps } from "../_shared/deps.ts";
import { asaas } from "../_shared/asaas-api.ts";

// Webhook do Asaas (assinatura mensal no cartão). Sem JWT: valida o header
// `asaas-access-token` contra ASAAS_WEBHOOK_TOKEN. Sempre responde 200 quando
// processou (o Asaas pausa a fila após 15 falhas seguidas); 500 só em erro
// nosso, para ele reenviar.
//
// Ligação cobrança → aluno: renovações chegam com payment.subscription (já
// gravado em assinatura.asaas_subscription_id); a 1ª cobrança chega com
// payment.checkoutSession, que casa com pagamento_intencao.asaas_checkout_id.

const APROVADO = new Set(["PAYMENT_CONFIRMED", "PAYMENT_RECEIVED"]);
const RECUSADO = new Set([
  "PAYMENT_OVERDUE",
  "PAYMENT_CREDIT_CARD_CAPTURE_REFUSED",
  "PAYMENT_REPROVED_BY_RISK_ANALYSIS",
]);
const DEVOLVIDO: Record<string, string> = {
  PAYMENT_REFUNDED: "refunded",
  PAYMENT_CHARGEBACK_REQUESTED: "charged_back",
};

/** Fim do dia (Brasília) do vencimento seguinte: o acesso cobre o dia da cobrança. */
export function proximaCobranca(dueDate: string): string {
  const [y, m, d] = dueDate.slice(0, 10).split("-").map(Number);
  // 23:59:59 em -03:00 = 02:59:59 UTC do dia seguinte.
  return new Date(Date.UTC(y, m, d + 1, 2, 59, 59)).toISOString();
}

function tokenConfere(recebido: string | null, esperado: string): boolean {
  if (!recebido || recebido.length !== esperado.length) return false;
  let diff = 0;
  for (let i = 0; i < esperado.length; i++) {
    diff |= recebido.charCodeAt(i) ^ esperado.charCodeAt(i);
  }
  return diff === 0;
}

export async function handleAsaasWebhook(
  req: Request,
  deps: Deps,
): Promise<Response> {
  if (req.method !== "POST") {
    return new Response("method not allowed", { status: 405 });
  }
  const token = deps.env("ASAAS_WEBHOOK_TOKEN");
  if (!token) {
    console.error("ASAAS_WEBHOOK_TOKEN ausente");
    return new Response("not configured", { status: 500 });
  }
  if (!tokenConfere(req.headers.get("asaas-access-token"), token)) {
    return new Response("unauthorized", { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return new Response("invalid body", { status: 400 });
  }
  const evento = String(body["event"] ?? "");
  const eventoId = String(body["id"] ?? "");
  if (!evento || !eventoId) return new Response("ok", { status: 200 });

  const admin = deps.admin();
  const chave = `asaas:${eventoId}`;
  const { error: dup } = await admin
    .from("mp_webhook_evento")
    .insert({ id: chave, payload: { event: evento } });
  if ((dup as { code?: string } | null)?.code === "23505") {
    return new Response("ok", { status: 200 });
  }

  try {
    await processar(evento, body, deps);
    return new Response("ok", { status: 200 });
  } catch (e) {
    console.error("asaas-webhook: erro processando", evento, (e as Error).message);
    await admin.from("mp_webhook_evento").delete().eq("id", chave);
    return new Response("processing failed, retry", { status: 500 });
  }
}

async function processar(
  evento: string,
  body: Record<string, unknown>,
  deps: Deps,
): Promise<void> {
  const admin = deps.admin();
  const agora = deps.now().toISOString();

  if (evento === "SUBSCRIPTION_DELETED" || evento === "SUBSCRIPTION_INACTIVATED") {
    const subId = (body["subscription"] as { id?: string } | undefined)?.id;
    if (!subId) return;
    // Mantém proxima_cobranca: o período já pago continua valendo (carência).
    await admin
      .from("assinatura")
      .update({ status: "cancelled", cancelada_em: agora })
      .eq("asaas_subscription_id", subId)
      .neq("status", "cancelled");
    return;
  }

  if (evento === "CHECKOUT_EXPIRED" || evento === "CHECKOUT_CANCELED") {
    const ckId = (body["checkout"] as { id?: string } | undefined)?.id;
    if (!ckId) return;
    await admin
      .from("pagamento_intencao")
      .update({ status: evento === "CHECKOUT_EXPIRED" ? "expirada" : "cancelada" })
      .eq("asaas_checkout_id", ckId)
      .eq("status", "pendente");
    return;
  }

  const pay = body["payment"] as Record<string, unknown> | undefined;
  const payId = pay?.["id"];
  if (!pay || typeof payId !== "string") return;
  const subId = typeof pay["subscription"] === "string" ? pay["subscription"] : null;
  const ckId = typeof pay["checkoutSession"] === "string" ? pay["checkoutSession"] : null;

  let { data: assin } = subId
    ? await admin
      .from("assinatura")
      .select("id, user_id, status, proxima_cobranca")
      .eq("asaas_subscription_id", subId)
      .maybeSingle()
    : { data: null };
  const { data: intencao } = !assin && ckId
    ? await admin
      .from("pagamento_intencao")
      .select("id, user_id, plano_id")
      .eq("asaas_checkout_id", ckId)
      .maybeSingle()
    : { data: null };
  if (!assin && !intencao) {
    // Cobrança que não nasceu do BoraMed (ex.: criada à mão no painel).
    console.warn("asaas-webhook: cobrança sem vínculo", { evento, payId });
    return;
  }
  const userId = (assin?.user_id ?? intencao?.user_id) as string;

  const centavos = (v: unknown) =>
    typeof v === "number" ? Math.round(v * 100) : null;
  const bandeira = (pay["creditCard"] as { creditCardBrand?: string } | undefined)
    ?.creditCardBrand;
  const gravarPagamento = (status: string, statusDetail: string | null) =>
    admin.from("pagamento").upsert(
      {
        user_id: userId,
        assinatura_id: assin?.id ?? null,
        asaas_payment_id: payId,
        valor_centavos: centavos(pay["value"]),
        liquido_centavos: centavos(pay["netValue"]),
        status,
        status_detail: statusDetail,
        metodo_pagamento: bandeira ? bandeira.toLowerCase() : "credit_card",
        processado_em: agora,
        ...(intencao ? { intencao_id: intencao.id } : {}),
      },
      { onConflict: "asaas_payment_id" },
    );

  if (APROVADO.has(evento)) {
    const proxima = proximaCobranca(String(pay["dueDate"] ?? agora));
    if (!assin) {
      if (!subId) return;
      // Uma assinatura viva só: supera outra 'authorized' do usuário.
      await admin
        .from("assinatura")
        .update({ status: "cancelled", cancelada_em: agora })
        .eq("user_id", userId)
        .eq("status", "authorized");
      const { data: nova, error } = await admin
        .from("assinatura")
        .upsert(
          {
            user_id: userId,
            plano_id: intencao!.plano_id,
            asaas_subscription_id: subId,
            status: "authorized",
            data_inicio: agora,
            proxima_cobranca: proxima,
            cancelada_em: null,
          },
          { onConflict: "asaas_subscription_id" },
        )
        .select("id, user_id, status, proxima_cobranca")
        .single();
      if (error || !nova) throw new Error("falha ao criar assinatura");
      assin = nova;
      await admin
        .from("pagamento_intencao")
        .update({ status: "aprovada", status_detail: null })
        .eq("id", intencao!.id);
    } else if (
      assin.status !== "cancelled" &&
      (!assin.proxima_cobranca || assin.proxima_cobranca < proxima)
    ) {
      // Renovação: estende o acesso (nunca encurta — CONFIRMED e RECEIVED da
      // mesma cobrança chegam os dois).
      await admin
        .from("assinatura")
        .update({ status: "authorized", proxima_cobranca: proxima })
        .eq("id", assin.id);
    }
    await gravarPagamento("approved", null);
    return;
  }

  if (RECUSADO.has(evento)) {
    await gravarPagamento("rejected", evento.toLowerCase());
    // 1ª cobrança recusada pela página: a intenção vira recusada. Renovação
    // recusada não mexe no acesso — ele termina sozinho em proxima_cobranca.
    if (intencao) {
      await admin
        .from("pagamento_intencao")
        .update({ status: "recusada", status_detail: "card_rejected" })
        .eq("id", intencao.id)
        .eq("status", "pendente");
    }
    return;
  }

  const devolvido = DEVOLVIDO[evento];
  if (devolvido && assin) {
    await gravarPagamento(devolvido, null);
    // Estorno/contestação: revoga o acesso na hora e encerra a recorrência.
    await admin
      .from("assinatura")
      .update({ status: "cancelled", cancelada_em: agora, proxima_cobranca: agora })
      .eq("id", assin.id);
    if (subId) await asaas(deps, "DELETE", `/subscriptions/${subId}`);
  }
}
