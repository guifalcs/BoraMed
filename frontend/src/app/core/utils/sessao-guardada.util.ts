/**
 * Há sessão do Supabase guardada neste navegador? A sessão vive só no cookie
 * `sb-<projeto>-auth-token` (em pedaços `.0`, `.1` quando é grande), e o cliente
 * não lê sessão da URL (`detectSessionInUrl: false`). Sem o cookie não há o que
 * restaurar, e a tela não precisa baixar o cliente de autenticação para saber.
 */
export const temSessaoGuardada = (cookies: string): boolean =>
  /(?:^|;\s*)sb-[^=;]*-auth-token/.test(cookies);
