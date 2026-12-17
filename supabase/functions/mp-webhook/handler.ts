import type { Deps } from "../_shared/deps.ts";
import {
  classifyMpSignature,
  mapAuthorizedPaymentStatus,
  mpTopicToType,
} from "../_shared/mp-signature.ts";
import { syncAcessoUnicoPayment } from "../_shared/mp-payment-sync.ts";

// Webhook do Mercado Pago — fonte da verdade do status das assinaturas.
// Chamado pelo MP (não pelo app), então NÃO valida JWT; em vez disso valida a
// assinatura HMAC-SHA256 do header x-signature. Deve responder 200 em ≤22s.
// config.toml: verify_jwt = false para esta função.
//
// DOIS CANAIS, UM HANDLER (10/09/2026): o MP entrega o mesmo evento pelo
// webhook moderno (`?data.id=..&type=..`, assinado) e pelo IPN legado
// (`?id=..&topic=..`, SEM x-signature). O IPN sempre morreu em 401 aqui — era
// ruído inofensivo enquanto o canal moderno entregava. Quando o moderno passou
// a entregar só o `payment.created`, todo `payment.updated` do Pix caiu no IPN
// e sumiu: a intenção do aluno ficou `pendente` para sempre e o acesso pago
// nunca seria concedido. Agora a notificação SEM assinatura é aceita como
// GATILHO — nada do corpo dela é confiado, o estado vem sempre de um GET no
// recurso da nossa conta no MP, e o sync é idempotente. Assinatura PRESENTE e
// inválida continua 401: aí é adulteração, não canal legado.
const MP_API = "https://api.mercadopago.com";

export async function handleWebhook(
  req: Request,
  deps: Deps,
): Promise<Response> {
  if (req.method !== "POST") {
    return new Response("method not allowed", { status: 405 });
  }

  const mpToken = deps.env("MP_ACCESS_TOKEN");
  const webhookSecret = deps.env("MP_WEBHOOK_SECRET");
  if (!mpToken || !webhookSecret) {
    console.error("MP_ACCESS_TOKEN ou MP_WEBHOOK_SECRET ausente");
    return new Response("config error", { status: 500 });
  }

  const url = new URL(req.url);
  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    // Algumas notificações trazem dados só na querystring
  }

  // data.id pode vir na querystring (data.id) ou no corpo (data.id)
  const dataFromBody = (body["data"] as { id?: string | number } | undefined)
    ?.id;
  const dataId = String(
    url.searchParams.get("data.id") ?? url.searchParams.get("id") ??
      dataFromBody ?? "",
  );
  // `type` (webhook moderno) ou `topic` (IPN legado, ex.: "?topic=payment").
  const type = String(
    body["type"] ?? url.searchParams.get("type") ??
      mpTopicToType(
        String(body["topic"] ?? url.searchParams.get("topic") ?? ""),
      ),
  );
  // `action` (ex.: "payment.created", "payment.updated") distingue eventos
  // distintos do MP para o MESMO recurso (dataId); reentregas do mesmo evento
  // repetem a mesma action, então entram na chave de idempotência.
  const action = String(
    body["action"] ?? url.searchParams.get("action") ?? "",
  );

  // Validar assinatura HMAC
  const assinatura = await classifyMpSignature(req, dataId, webhookSecret);
  if (assinatura === "invalida") {
    console.error("x-signature inválido", { type, dataId });
    return new Response("invalid signature", { status: 401 });
  }
  const assinado = assinatura === "valida";
  if (!assinado) {
    console.log(
      "notificação sem x-signature (IPN legado): usada só como gatilho",
      {
        type,
        dataId,
      },
    );
  }

  if (!dataId) return new Response("ok", { status: 200 });

  const admin = deps.admin();

  // Idempotência: registra o evento ANTES de processar. Se a chave já existe
  // (23505), é uma reentrega/replay do MP do MESMO evento — responde 200 sem
  // reprocessar. Em caso de falha no processamento (catch abaixo ou usuário
  // não resolvido), o registro é removido para permitir retry do MP.
  //
  // O IPN legado NÃO tem `action`: todas as suas notificações para um mesmo
  // recurso (criado, aprovado, expirado) colidiriam na chave "<type>:<id>:ipn"
  // e só a primeira seria processada — exatamente o que precisamos evitar.
  // Por isso ele registra o evento para auditoria mas NUNCA usa o atalho de
  // replay: o estado real vem do GET no MP e o sync é idempotente.
  const idempotencyKey = `${type}:${dataId}:${assinado ? action : "ipn"}`;
  const { error: idempotencyError } = await admin
    .from("mp_webhook_evento")
    .insert({ id: idempotencyKey, payload: body });
  if (idempotencyError) {
    if ((idempotencyError as { code?: string }).code === "23505") {
      if (assinado) {
        console.log("webhook duplicado (replay), ignorando", {
          idempotencyKey,
        });
        return new Response("ok", { status: 200 });
      }
    } else {
      // Erro inesperado ao registrar (ex.: indisponibilidade momentânea da
      // tabela) — loga e segue processando para não bloquear o webhook por uma
      // falha de infraestrutura auxiliar.
      console.error(
        "erro ao registrar mp_webhook_evento:",
        (idempotencyError as { message?: string }).message,
      );
    }
  }

  // Remove o registro de idempotência: usado em toda saída não-2xx (pede
  // retry ao MP), para que a reentrega do MESMO evento seja reprocessada em
  // vez de cair no atalho de replay acima.
  const deleteEvento = async (): Promise<void> => {
    await admin.from("mp_webhook_evento").delete().eq("id", idempotencyKey);
  };
  const failAndRetry = async (): Promise<Response> => {
    await deleteEvento();
    return new Response("processing failed, retry", { status: 500 });
  };

  const mpGet = async (
    path: string,
  ): Promise<Record<string, unknown> | null> => {
    const res = await deps.fetch(`${MP_API}${path}`, {
      headers: { Authorization: `Bearer ${mpToken}` },
    });
    if (!res.ok) {
      console.error("MP GET error:", path, res.status);
      return null;
    }
    return await res.json().catch(() => null);
  };

  try {
    if (type === "subscription_preapproval") {
      const sub = await mpGet(`/preapproval/${dataId}`);
      if (sub) {
        const status = String(sub["status"] ?? "pending");
        const nextPayment = (sub["next_payment_date"] as string | undefined) ??
          null;
        const externalRef = sub["external_reference"] as string | undefined;
        const payerEmail = sub["payer_email"] as string | undefined;
        const planId = sub["preapproval_plan_id"] as string | undefined;

        // Resolver o usuário. Formatos do external_reference (único por
        // assinatura desde 2026-07-14 — repetido parecia card testing para o
        // antifraude; ticket MP WCS-42784):
        //   - "<user_id>:<nonce>" (fluxo por redirect) → profile pelo prefixo;
        //   - id da pagamento_intencao (checkout embutido) → user_id da intenção;
        //   - id do profile (preapprovals legados) → lookup direto.
        // Fallbacks: payer_email e, por fim, a assinatura já vinculada.
        let userId: string | null = null;
        if (externalRef) {
          const refBase = externalRef.split(":")[0];
          const { data: byRef } = await admin
            .from("profiles")
            .select("id")
            .eq("id", refBase)
            .maybeSingle();
          userId = byRef?.id ?? null;
          // Só consulta a intenção com UUID válido: a coluna é uuid e um
          // formato legado ("user:nonce") geraria erro de cast à toa.
          const UUID_RE =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
          if (!userId && UUID_RE.test(externalRef)) {
            const { data: byIntencao } = await admin
              .from("pagamento_intencao")
              .select("user_id")
              .eq("id", externalRef)
              .maybeSingle();
            userId = (byIntencao?.user_id as string | undefined) ?? null;
          }
        }
        if (!userId && payerEmail) {
          const { data: byEmail } = await admin
            .from("profiles")
            .select("id")
            .eq("email", payerEmail)
            .maybeSingle();
          userId = byEmail?.id ?? null;
        }
        // Fallback: o fluxo por redirect/plano não traz external_reference nem
        // (guest) payer_email. Se o mp-vincular já criou a assinatura pela sessão
        // autenticada, resolvemos o usuário pelo registro existente — assim
        // atualizações de status (cancelamento, renovação) seguem funcionando.
        if (!userId) {
          const { data: existente } = await admin
            .from("assinatura")
            .select("user_id")
            .eq("mp_preapproval_id", dataId)
            .maybeSingle();
          userId = (existente?.user_id as string | undefined) ?? null;
        }

        // Resolver o plano pelo preapproval_plan_id
        let planoId: string | null = null;
        if (planId) {
          const { data: plano } = await admin
            .from("plano")
            .select("id")
            .eq("mp_preapproval_plan_id", planId)
            .maybeSingle();
          planoId = plano?.id ?? null;
        }

        if (userId) {
          // B5: ao conceder/renovar acesso, supera (cancela) outras assinaturas
          // 'authorized' do usuário para manter no máximo uma ativa. Necessário
          // porque o acesso único (semestral) permanece 'authorized' após
          // expirar; sem isto, o índice único bloquearia a nova concessão.
          if (status === "authorized") {
            await admin
              .from("assinatura")
              .update({
                status: "cancelled",
                cancelada_em: deps.now().toISOString(),
              })
              .eq("user_id", userId)
              .eq("status", "authorized");
          }

          // Não sobrescreve proxima_cobranca com null em cancelamentos: o acesso
          // segue até o fim do período pago (carência). Só atualiza quando o MP
          // informa uma nova data.
          const row: Record<string, unknown> = {
            user_id: userId,
            mp_preapproval_id: dataId,
            status,
            data_inicio: (sub["date_created"] as string | undefined) ?? null,
            cancelada_em: status === "cancelled"
              ? deps.now().toISOString()
              : null,
          };
          // Só grava plano_id quando resolvido. O preapproval SEM plano associado
          // não traz preapproval_plan_id — preserva o plano_id setado na criação.
          if (planoId) row.plano_id = planoId;
          // Só sobrescreve proxima_cobranca com data FUTURA e em assinatura
          // ATIVA. O preapproval nasce com next_payment_date = date_created (a
          // 1ª fatura processa assíncrono); gravar essa data ≤ agora apagaria o
          // acesso provisório concedido pelo mp-processar-assinatura e trancaria
          // o assinante no paywall até a 1ª cobrança real (bug visto em produção
          // em 2026-07-09). Em CANCELAMENTO, o next_payment_date vira a data do
          // retry abortado (1 mês à frente) — gravá-la estenderia a carência de
          // quem nunca pagou (visto em produção em 2026-07-10, recusa da 1ª
          // cobrança); a carência correta é a que já está no banco.
          if (
            status === "authorized" &&
            nextPayment &&
            new Date(nextPayment).getTime() > deps.now().getTime()
          ) {
            row.proxima_cobranca = nextPayment;
          }
          await admin.from("assinatura").upsert(row, {
            onConflict: "mp_preapproval_id",
          });
          console.log("assinatura upsert", {
            dataId,
            status,
            userId: userId.slice(0, 8),
          });
        } else {
          // Usuário não resolvido: NÃO faz upsert com user_id null. Responde
          // 500 para o MP reenviar o webhook (a resolução pode passar a
          // funcionar, ex.: mp-vincular-assinatura criar o vínculo entre
          // tentativas); a reconciliação horária cobre o restante.
          console.error("webhook: usuário não resolvido", {
            dataId,
            externalRef,
            payerEmail,
          });
          return await failAndRetry();
        }
      }
    } else if (type === "subscription_authorized_payment") {
      const ap = await mpGet(`/authorized_payments/${dataId}`);
      if (ap) {
        const preapprovalId = ap["preapproval_id"] as string | undefined;
        const { data: assin } = preapprovalId
          ? await admin
            .from("assinatura")
            .select("id, user_id")
            .eq("mp_preapproval_id", preapprovalId)
            .maybeSingle()
          : { data: null };
        if (!assin) {
          // B1: a assinatura recorrente ainda não foi vinculada (o vínculo ocorre
          // no retorno do usuário). Responder não-2xx faz o MP reenviar depois,
          // evitando perder o registro da 1ª cobrança.
          console.warn(
            "authorized_payment sem assinatura vinculada; pedindo retry",
            { dataId },
          );
          await deleteEvento();
          return new Response("subscription not linked yet", { status: 409 });
        }
        // Mapeia o status do authorized_payment para o enum de pagamento.
        const apStatus = String(ap["status"] ?? "");
        // D4: além dos estados normais, mapeia estorno/chargeback da parcela
        // recorrente para refletir corretamente no financeiro. Acesso recorrente
        // não é revogado por 1 parcela estornada; quem governa o acesso é o
        // status do preapproval.
        let status = mapAuthorizedPaymentStatus(apStatus);
        // O ap.status fica 'pending'/'recycling' enquanto o MP reagenda retries,
        // mas a recusa real vive no pagamento subjacente (ap.payment.status).
        // Sem isto, cobrança recusada ficava 'pending' eterno no financeiro.
        const apPay = ap["payment"] as
          | { id?: string | number; status?: string; status_detail?: string }
          | undefined;
        if (status !== "approved" && apPay?.status === "rejected") {
          status = "rejected";
        }
        // O líquido (net_received_amount) e o método NÃO vêm no authorized_payment
        // — vivem no pagamento real subjacente (ap.payment.id). Sem buscá-los, as
        // cobranças recorrentes ficavam com liquido_centavos NULL e sumiam das
        // métricas de "Líquido" do financeiro. Buscamos o pagamento real para
        // refletir o líquido corretamente; mantemos o transaction_details do
        // próprio authorized_payment como fallback.
        const apTd = ap["transaction_details"] as {
          net_received_amount?: number;
        } | undefined;
        let liquidoCentavos = apTd?.net_received_amount != null
          ? Math.round(apTd.net_received_amount * 100)
          : null;
        let metodo: string | null = null;
        if (apPay?.id != null) {
          const realPay = await mpGet(`/v1/payments/${apPay.id}`);
          if (realPay) {
            const td = realPay["transaction_details"] as
              | { net_received_amount?: number }
              | undefined;
            if (td?.net_received_amount != null) {
              liquidoCentavos = Math.round(td.net_received_amount * 100);
            }
            metodo = (realPay["payment_method_id"] as string | undefined) ??
              null;
          }
        }
        await admin.from("pagamento").upsert(
          {
            user_id: assin.user_id,
            assinatura_id: assin.id,
            mp_authorized_payment_id: dataId,
            valor_centavos: ap["transaction_amount"]
              ? Math.round(Number(ap["transaction_amount"]) * 100)
              : null,
            liquido_centavos: liquidoCentavos,
            status,
            status_detail: apPay?.status_detail ?? null,
            metodo_pagamento: metodo,
            processado_em: (ap["date_created"] as string | undefined) ?? null,
          },
          { onConflict: "mp_authorized_payment_id" },
        );
      }
    } else if (type === "payment") {
      const pay = await mpGet(`/v1/payments/${dataId}`);
      if (pay) {
        // B3: trata SOMENTE pagamentos de ACESSO ÚNICO (semestral) — a lógica
        // vive em syncAcessoUnicoPayment, compartilhada com a resposta síncrona
        // do checkout embutido e com a reconciliação (mp-consultar-pagamento).
        // Payments legados (sem metadata.intencao_id) seguem o comportamento
        // original; `cancelled` (Pix/boleto expirado) marca a intenção como
        // expirada quando ela existe. O id vem do dataId (o recurso do MP traz
        // o mesmo valor em pay.id).
        // Cobrança de validação de uma ASSINATURA recusada: o /preapproval só
        // devolveu o genérico CC_VAL_433; o motivo real chega aqui. Completa a
        // intenção (external_reference = id dela) quando ainda está no genérico.
        const motivo = String(pay["status_detail"] ?? "");
        const ref = String(pay["external_reference"] ?? "");
        if (
          pay["status"] === "rejected" && /^[a-z0-9_]{3,60}$/.test(motivo) &&
          /^[0-9a-f-]{36}$/.test(ref)
        ) {
          console.error("payment rejeitado", { dataId, motivo });
          const { data: int } = await admin
            .from("pagamento_intencao")
            .select("id, status_detail")
            .eq("id", ref)
            .eq("tipo", "assinatura")
            .eq("status", "recusada")
            .maybeSingle();
          if (String(int?.status_detail ?? "").startsWith("card_rejected")) {
            await admin
              .from("pagamento_intencao")
              .update({ status_detail: motivo })
              .eq("id", ref);
          }
        }
        const r = await syncAcessoUnicoPayment(
          admin,
          { id: dataId, ...pay },
          deps.now(),
          {
            fetch: deps.fetch,
            token: mpToken,
          },
        );
        if (r.concessaoPendente) {
          // Payment approved cuja concessão falhou (ex.: recorrente 'authorized'
          // sobreviveu a um cancelamento com falha no MP e o índice único barrou
          // o acesso). Responder não-2xx faz o MP REENVIAR — cada retry reexecuta
          // o cancelamento e concede quando o MP voltar (mesmo padrão do B1).
          console.warn("payment approved sem acesso concedido; pedindo retry", {
            dataId,
          });
          await deleteEvento();
          return new Response("grant pending, retry", { status: 409 });
        }
      }
    }
  } catch (e) {
    console.error("erro processando webhook:", (e as Error).message);
    // Remove o registro de idempotência e responde 500: o MP reenvia o
    // evento e a reentrega é reprocessada normalmente (não fica presa no
    // atalho de replay, já que a chave de idempotência foi liberada).
    return await failAndRetry();
  }

  return new Response("ok", { status: 200 });
}
