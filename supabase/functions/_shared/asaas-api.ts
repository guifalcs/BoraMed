// Cliente mínimo da API do Asaas (assinatura mensal no cartão).
// ASAAS_API_URL aponta para o sandbox em dev; em produção o default vale.
import type { Deps } from './deps.ts';

const ASAAS_API = 'https://api.asaas.com/v3';

export interface AsaasResult {
  ok: boolean;
  status: number;
  body: Record<string, unknown>;
}

/** Chamada autenticada. `null` quando a chave não está configurada. */
export async function asaas(
  deps: Pick<Deps, 'env' | 'fetch'>,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  path: string,
  payload?: Record<string, unknown>,
): Promise<AsaasResult | null> {
  const key = deps.env('ASAAS_API_KEY');
  if (!key) return null;
  const base = (deps.env('ASAAS_API_URL') ?? ASAAS_API).replace(/\/$/, '');
  try {
    const res = await deps.fetch(`${base}${path}`, {
      method,
      headers: {
        access_token: key,
        'Content-Type': 'application/json',
        // O Asaas exige User-Agent em contas novas.
        'User-Agent': 'boramed',
      },
      body: payload ? JSON.stringify(payload) : undefined,
      signal: AbortSignal.timeout(15000),
    });
    const body = ((await res.json().catch(() => ({}))) ?? {}) as Record<string, unknown>;
    return { ok: res.ok, status: res.status, body };
  } catch (e) {
    // Rede/timeout: status 0, para o chamador tratar como falha temporária.
    console.error('Asaas: falha de rede', method, (e as Error).message);
    return { ok: false, status: 0, body: {} };
  }
}

/**
 * Remove a assinatura no Asaas (para de cobrar). `true` também quando ela já
 * não existe lá (404). `false` = continua viva: não a esconda localmente.
 */
export async function encerrarNoAsaas(
  deps: Pick<Deps, 'env' | 'fetch'>,
  subscriptionId: string,
): Promise<boolean> {
  const res = await asaas(deps, 'DELETE', `/subscriptions/${subscriptionId}`);
  if (res?.ok || res?.status === 404) return true;
  console.error('Asaas: falha ao remover assinatura', { subscriptionId, status: res?.status });
  return false;
}

/**
 * Antes de outra compra superar as assinaturas vivas do usuário, encerra no
 * Asaas as que nasceram lá (senão seguem cobrando sem dar acesso).
 */
export async function encerrarAsaasDoUsuario(
  deps: Pick<Deps, 'env' | 'fetch' | 'admin'>,
  userId: string,
): Promise<void> {
  const { data } = await deps.admin()
    .from('assinatura')
    .select('asaas_subscription_id')
    .eq('user_id', userId)
    .eq('status', 'authorized');
  for (const a of (data ?? []) as Array<{ asaas_subscription_id: string | null }>) {
    if (a.asaas_subscription_id) await encerrarNoAsaas(deps, a.asaas_subscription_id);
  }
}
