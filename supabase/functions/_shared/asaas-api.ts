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
  method: 'GET' | 'POST' | 'DELETE',
  path: string,
  payload?: Record<string, unknown>,
): Promise<AsaasResult | null> {
  const key = deps.env('ASAAS_API_KEY');
  if (!key) return null;
  const base = (deps.env('ASAAS_API_URL') ?? ASAAS_API).replace(/\/$/, '');
  const res = await deps.fetch(`${base}${path}`, {
    method,
    headers: {
      access_token: key,
      'Content-Type': 'application/json',
      // O Asaas exige User-Agent em contas novas.
      'User-Agent': 'boramed',
    },
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const body = ((await res.json().catch(() => ({}))) ?? {}) as Record<string, unknown>;
  return { ok: res.ok, status: res.status, body };
}
