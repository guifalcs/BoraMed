/**
 * Progresso dentro do nível atual. Regra do banco: nivel = floor(sqrt(xp / 100)),
 * então o nível N começa em N² × 100 XP e dura (2N + 1) × 100 XP.
 */
export function progressoNivel(xp: number, nivelInformado?: number | null): { nivel: number; xp: number; pct: number; faltam: number } {
  const nivel = nivelInformado ?? Math.floor(Math.sqrt(Math.max(0, xp) / 100));
  const base = nivel * nivel * 100;
  const span = (2 * nivel + 1) * 100;
  const dentro = Math.max(0, xp - base);
  const pct = Math.min(100, Math.round((dentro / span) * 100));
  return { nivel, xp, pct, faltam: Math.max(0, span - dentro) };
}
