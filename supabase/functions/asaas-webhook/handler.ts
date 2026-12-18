import type { Deps } from "../_shared/deps.ts";
import { asaas, encerrarNoAsaas } from "../_shared/asaas-api.ts";
import { hasActiveAccess } from "../_shared/access.ts";
import { mpPut } from "../_shared/mp-api.ts";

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
    if (!body || typeof body !== "object") throw new Error("vazio");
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

// Escritas do webhook não podem falhar caladas: o evento ficaria marcado como
// tratado e o Asaas não reenviaria (aluno pagou e ficou sem acesso).
// deno-lint-ignore no-explicit-any
async function ok<T = any>(q: PromiseLike<{ data: T; error: unknown }>): Promise<T> {
  const { data, error } = await q;
  if (error) throw new Error(`db: ${(error as { message?: string }).message ?? "erro"}`);
  return data;
}

/**
 * Cupom na assinatura: o desconto vale nas N primeiras cobranças
 * (cupom.meses_desconto). As renovações com desconto ficam ligadas à intenção
 * de origem (é o que a comissão lê) e, paga a N-ésima, a assinatura sobe para
 * o preço cheio no Asaas. Se o Asaas falhar, lança: o aviso é reenviado.
 */
async function fimDoCupom(
  deps: Deps,
  assinaturaId: string,
  subId: string,
  payId: string,
  valorPago: number | null,
): Promise<void> {
  const admin = deps.admin();
  const cobrancas = await ok(
    admin
      .from("pagamento")
      .select("intencao_id, status, asaas_payment_id")
      .eq("assinatura_id", assinaturaId)
      .in("status", ["approved", "refunded"])
      .order("processado_em", { ascending: true }),
  ) as Array<{ intencao_id: string | null; status: string; asaas_payment_id: string | null }>;
  const origem = cobrancas.find((c) => c.intencao_id);
  if (!origem) return;
  const intencao = await ok(
    admin
      .from("pagamento_intencao")
      .select("cupom_id, plano_id")
      .eq("id", origem.intencao_id)
      .maybeSingle(),
  ) as { cupom_id: string | null; plano_id: string } | null;
  if (!intencao?.cupom_id) return;
  const cupom = await ok(
    admin.from("cupom").select("meses_desconto").eq("id", intencao.cupom_id).maybeSingle(),
  ) as { meses_desconto: number } | null;
  const plano = await ok(
    admin.from("plano").select("preco_centavos").eq("id", intencao.plano_id).maybeSingle(),
  ) as { preco_centavos: number } | null;
  if (!plano) return;
  const meses = cupom?.meses_desconto ?? 1;
  const pagos = cobrancas.length;

  if (pagos <= meses && cobrancas.some((c) => c.asaas_payment_id === payId && !c.intencao_id)) {
    await ok(
      admin
        .from("pagamento")
        .update({ intencao_id: origem.intencao_id })
        .eq("asaas_payment_id", payId),
    );
  }
  // Só chama o Asaas enquanto a cobrança ainda vem com desconto (não a cada mês para sempre).
  if (pagos >= meses && valorPago !== null && valorPago < plano.preco_centavos) {
    const r = await asaas(deps, "PUT", `/subscriptions/${subId}`, {
      value: plano.preco_centavos / 100,
      updatePendingPayments: true,
    });
    if (!r?.ok) throw new Error("assinatura segue com o valor do cupom");
  }
}

/** Trata um aviso do Asaas. Exportado para a reconciliação reaplicar um aviso perdido. */
export async function processar(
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
    await ok(
      admin
        .from("assinatura")
        .update({ status: "cancelled", cancelada_em: agora })
        .eq("asaas_subscription_id", subId)
        .neq("status", "cancelled"),
    );
    return;
  }

  if (evento === "CHECKOUT_EXPIRED" || evento === "CHECKOUT_CANCELED") {
    const ckId = (body["checkout"] as { id?: string } | undefined)?.id;
    if (!ckId) return;
    await ok(
      admin
        .from("pagamento_intencao")
        .update({ status: evento === "CHECKOUT_EXPIRED" ? "expirada" : "cancelada" })
        .eq("asaas_checkout_id", ckId)
        .eq("status", "pendente"),
    );
    return;
  }

  const pay = body["payment"] as Record<string, unknown> | undefined;
  const payId = pay?.["id"];
  if (!pay || typeof payId !== "string") return;
  const subId = typeof pay["subscription"] === "string" ? pay["subscription"] : null;
  const ckId = typeof pay["checkoutSession"] === "string" ? pay["checkoutSession"] : null;

  let assin = subId
    ? await ok(
      admin
        .from("assinatura")
        .select("id, user_id, status, proxima_cobranca")
        .eq("asaas_subscription_id", subId)
        .maybeSingle(),
    )
    : null;
  const intencao = !assin && ckId
    ? await ok(
      admin
        .from("pagamento_intencao")
        .select("id, user_id, plano_id")
        .eq("asaas_checkout_id", ckId)
        .maybeSingle(),
    )
    : null;
  if (!assin && !intencao) {
    // Cobrança que não nasceu do BoraMed (ex.: criada à mão no painel). A
    // criação de cobranças futuras de qualquer cliente também cai aqui.
    if (evento !== "PAYMENT_CREATED") {
      console.warn("asaas-webhook: cobrança sem vínculo", { evento, payId });
    }
    return;
  }
  const userId = (assin?.user_id ?? intencao?.user_id) as string;

  const centavos = (v: unknown) =>
    typeof v === "number" ? Math.round(v * 100) : null;
  const bandeira = (pay["creditCard"] as { creditCardBrand?: string } | undefined)
    ?.creditCardBrand;
  const anterior = await ok(
    admin
      .from("pagamento")
      .select("id, status")
      .eq("asaas_payment_id", payId)
      .maybeSingle(),
  ) as { id: string; status: string } | null;
  /** Grava o pagamento. Devolve false quando nada mudou (mesmo status). */
  const gravarPagamento = async (status: string, statusDetail: string | null) => {
    // Estorno é definitivo: uma confirmação atrasada não o desfaz.
    if (anterior?.status === "refunded" || anterior?.status === status) return false;
    const linha = {
      user_id: userId,
      assinatura_id: assin?.id ?? null,
      asaas_payment_id: payId,
      asaas_invoice_url: typeof pay["invoiceUrl"] === "string" ? pay["invoiceUrl"] : null,
      valor_centavos: centavos(pay["value"]),
      // Líquido só existe em cobrança paga.
      liquido_centavos: status === "rejected" ? null : centavos(pay["netValue"]),
      status,
      status_detail: statusDetail,
      metodo_pagamento: bandeira ? bandeira.toLowerCase() : "credit_card",
      ...(intencao ? { intencao_id: intencao.id } : {}),
    };
    // processado_em fica com a 1ª gravação: o RECEIVED chega ~32 dias depois
    // e jogaria a receita para o mês seguinte no financeiro.
    await ok(
      anterior
        ? admin.from("pagamento").update(linha).eq("id", anterior.id)
        : admin.from("pagamento").insert({ ...linha, processado_em: agora }),
    );
    return true;
  };
  const avisar = (titulo: string, mensagem: string) =>
    ok(
      admin.from("notificacoes").insert({
        user_id: userId,
        tipo: "aviso",
        titulo,
        mensagem,
        dados: { link: "/dashboard/assinatura" },
      }),
    );

  if (APROVADO.has(evento)) {
    const proxima = proximaCobranca(String(pay["dueDate"] ?? agora));
    if (!assin) {
      if (!subId) {
        console.error("asaas-webhook: 1ª cobrança sem assinatura", { payId });
        return;
      }
      if (anterior?.status === "refunded") return;
      const linhas = await ok(
        admin
          .from("assinatura")
          .select("id, status, proxima_cobranca, mp_preapproval_id, asaas_subscription_id")
          .eq("user_id", userId)
          .in("status", ["authorized", "cancelled", "paused"]),
      ) as Array<{
        id: string;
        status: string;
        proxima_cobranca: string | null;
        mp_preapproval_id: string | null;
        asaas_subscription_id: string | null;
      }>;

      // Já tem acesso (pagou duas páginas, ou comprou outro plano enquanto a
      // página estava aberta): devolve o dinheiro e encerra a assinatura nova,
      // em vez de derrubar o plano vigente.
      if (
        linhas.some((a) => a.status === "paused") ||
        hasActiveAccess(linhas.filter((a) => a.status !== "paused"), deps.now().getTime())
      ) {
        const estorno = await asaas(deps, "POST", `/payments/${payId}/refund`);
        // Falha temporária: o Asaas reenvia. Recusa definitiva (4xx): segue,
        // registra como cobrado e fica para o suporte devolver à mão.
        if (!estorno || estorno.status === 0 || estorno.status >= 500) {
          throw new Error("estorno indisponível");
        }
        if (!estorno.ok) {
          console.error("asaas-webhook: estorno recusado, devolver à mão", { payId });
        }
        if (!(await encerrarNoAsaas(deps, subId))) throw new Error("assinatura duplicada viva");
        await gravarPagamento(
          estorno.ok ? "refunded" : "approved",
          estorno.ok ? "acesso_ja_ativo" : "acesso_ja_ativo_sem_estorno",
        );
        await ok(
          admin
            .from("pagamento_intencao")
            .update({ status: "cancelada", status_detail: "acesso_ja_ativo" })
            .eq("id", intencao!.id),
        );
        if (estorno.ok) {
          await avisar(
            "Devolvemos um pagamento em duplicidade",
            "Você já tinha um acesso ativo quando esta assinatura foi paga. Estornamos o valor no cartão e a cobrança não vai se repetir.",
          );
        }
        return;
      }

      // Uma assinatura viva só: supera a 'authorized' vencida do usuário,
      // encerrando-a no provedor de origem. Se o provedor falhar, a linha fica
      // como está e o índice único abaixo falha: o Asaas reenvia o aviso.
      const mpToken = deps.env("MP_ACCESS_TOKEN");
      for (const a of linhas.filter((l) => l.status === "authorized")) {
        if (a.asaas_subscription_id && !(await encerrarNoAsaas(deps, a.asaas_subscription_id))) {
          continue;
        }
        if (a.mp_preapproval_id) {
          const r = mpToken
            ? await mpPut(
              { fetch: deps.fetch, token: mpToken },
              `/preapproval/${a.mp_preapproval_id}`,
              { status: "cancelled" },
            ).catch(() => null)
            : null;
          if (!r?.ok) {
            console.error("asaas-webhook: falha ao cancelar preapproval superado", { id: a.id });
            continue;
          }
        }
        await ok(
          admin
            .from("assinatura")
            .update({ status: "cancelled", cancelada_em: agora })
            .eq("id", a.id),
        );
      }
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
      await ok(
        admin
          .from("pagamento_intencao")
          .update({ status: "aprovada", status_detail: null })
          .eq("id", intencao!.id),
      );
      // Sem e-mail/SMS do Asaas para o aluno (são cobrados do BoraMed e
      // confundem: a cobrança é automática). Quem avisa é o BoraMed.
      if (typeof pay["customer"] === "string") {
        const r = await asaas(deps, "PUT", `/customers/${pay["customer"]}`, {
          notificationDisabled: true,
        });
        if (!r?.ok) console.error("asaas-webhook: avisos do Asaas seguem ligados", { payId });
      }
    } else if (
      assin.status !== "cancelled" &&
      (!assin.proxima_cobranca || assin.proxima_cobranca < proxima)
    ) {
      // Renovação: estende o acesso (nunca encurta — CONFIRMED e RECEIVED da
      // mesma cobrança chegam os dois).
      await ok(
        admin
          .from("assinatura")
          .update({ status: "authorized", proxima_cobranca: proxima })
          .eq("id", assin.id),
      );
    }
    await gravarPagamento("approved", null);
    if (subId && assin) await fimDoCupom(deps, assin.id, subId, payId, centavos(pay["value"]));
    return;
  }

  if (RECUSADO.has(evento)) {
    // Cada nova tentativa do Asaas repete o aviso: só a 1ª conta.
    if (anterior?.status === "approved") return;
    const novo = await gravarPagamento("rejected", evento.toLowerCase());
    // 1ª cobrança recusada pela página: a intenção vira recusada. Renovação
    // recusada não mexe no acesso — ele termina sozinho em proxima_cobranca.
    if (intencao) {
      await ok(
        admin
          .from("pagamento_intencao")
          .update({ status: "recusada", status_detail: "card_rejected" })
          .eq("id", intencao.id)
          .eq("status", "pendente"),
      );
    } else if (novo && assin?.status === "authorized") {
      await avisar(
        "Não conseguimos cobrar seu cartão",
        "A renovação da sua assinatura foi recusada. Pague a fatura pendente com outro cartão para não perder o acesso.",
      );
    }
    return;
  }

  const devolvido = DEVOLVIDO[evento];
  if (devolvido && assin) {
    // Só o estorno da cobrança mais recente derruba o acesso: devolver um mês
    // antigo não pode tirar o mês atual, já pago.
    const ultima = await ok(
      admin
        .from("pagamento")
        .select("asaas_payment_id")
        .eq("assinatura_id", assin.id)
        .eq("status", "approved")
        .order("processado_em", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ) as { asaas_payment_id: string | null } | null;
    await gravarPagamento(devolvido, null);
    if (ultima && ultima.asaas_payment_id !== payId) return;
    // Revoga o acesso na hora e encerra a recorrência.
    await ok(
      admin
        .from("assinatura")
        .update({ status: "cancelled", cancelada_em: agora, proxima_cobranca: agora })
        .eq("id", assin.id),
    );
    // Se não encerrar, o Asaas reenvia: não pode seguir cobrando quem perdeu o acesso.
    if (subId && !(await encerrarNoAsaas(deps, subId))) {
      throw new Error("assinatura estornada segue viva no Asaas");
    }
  }
}

/**
 * Rede de segurança para aviso perdido (fila do Asaas pausada, 500 nosso):
 * relê no Asaas as cobranças confirmadas dos últimos dias e reaplica as que o
 * BoraMed não registrou. Devolve quantas recuperou.
 */
export async function reconciliarAsaas(deps: Deps): Promise<number> {
  const desde = new Date(deps.now().getTime() - 3 * 24 * 60 * 60 * 1000)
    .toISOString().slice(0, 10);
  // shortcut: uma página de 100; paginar quando passar de ~30 assinaturas/dia.
  const res = await asaas(
    deps,
    "GET",
    `/payments?status=CONFIRMED&limit=100&dueDate%5Bge%5D=${desde}`,
  );
  if (!res?.ok) {
    if (res) console.error("reconciliação Asaas: falha ao listar cobranças", res.status);
    return 0;
  }
  const cobrancas = (res.body["data"] ?? []) as Array<Record<string, unknown>>;
  const ids = cobrancas.map((c) => String(c["id"]));
  if (!ids.length) return 0;
  const conhecidas = new Set(
    (await ok(
      deps.admin().from("pagamento").select("asaas_payment_id").in("asaas_payment_id", ids),
    ) as Array<{ asaas_payment_id: string }>).map((p) => p.asaas_payment_id),
  );
  let recuperadas = 0;
  for (const payment of cobrancas) {
    if (conhecidas.has(String(payment["id"]))) continue;
    try {
      await processar("PAYMENT_CONFIRMED", { payment }, deps);
      const { data } = await deps.admin().from("pagamento").select("id")
        .eq("asaas_payment_id", String(payment["id"])).maybeSingle();
      if (data) {
        recuperadas++;
        console.error("reconciliação Asaas: aviso perdido recuperado", payment["id"]);
      }
    } catch (e) {
      console.error("reconciliação Asaas: erro", payment["id"], (e as Error).message);
    }
  }
  return recuperadas;
}
