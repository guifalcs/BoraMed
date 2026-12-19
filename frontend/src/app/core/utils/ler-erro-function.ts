/**
 * Extrai a mensagem de `{ error: "..." }` devolvida por uma edge function.
 * O `FunctionsHttpError` do supabase-js só expõe "Edge Function returned a
 * non-2xx status code" em `.message` e guarda a Response original em `.context`
 * — sem isto, o admin veria sempre o mesmo texto genérico no lugar de
 * "remetente inválido" ou "nenhum destinatário nesse segmento".
 */
export async function lerErroFunction(error: unknown): Promise<string | null> {
  const contexto = (error as { context?: unknown }).context;
  if (!(contexto instanceof Response)) return null;
  try {
    const corpo: unknown = await contexto.clone().json();
    const mensagem = (corpo as { error?: unknown }).error;
    return typeof mensagem === 'string' ? mensagem : null;
  } catch {
    return null;
  }
}
