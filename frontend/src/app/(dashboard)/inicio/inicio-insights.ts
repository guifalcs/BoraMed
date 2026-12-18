/** Contas da tela Início: ritmo da semana, tendência das notas e o desenho da linha. */

export interface DiaDaSemana {
  rotulo: string;
  questoes: number;
  hoje: boolean;
}

const ROTULOS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

/** Questões de simulados finalizados em cada dia da semana atual (segunda a domingo) e o total da semana anterior. */
export function semanaDeEstudo(
  tentativas: readonly { finalizada_em: string | null; total_questoes: number }[],
  agora = new Date(),
): { dias: DiaDaSemana[]; total: number; diasAtivos: number; anterior: number } {
  const segunda = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - ((agora.getDay() + 6) % 7));
  const dias = ROTULOS.map((rotulo, i) => ({ rotulo, questoes: 0, hoje: i === (agora.getDay() + 6) % 7 }));
  let anterior = 0;
  for (const t of tentativas) {
    if (!t.finalizada_em) continue;
    const d = new Date(t.finalizada_em);
    const i = Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - segunda.getTime()) / 86_400_000);
    if (i >= 0 && i < 7) dias[i].questoes += t.total_questoes;
    else if (i >= -7 && i < 0) anterior += t.total_questoes;
  }
  return {
    dias,
    total: dias.reduce((s, d) => s + d.questoes, 0),
    diasAtivos: dias.filter((d) => d.questoes > 0).length,
    anterior,
  };
}

const media = (v: readonly number[]) => Math.round(v.reduce((a, b) => a + b, 0) / v.length);

/**
 * Média das notas mais recentes contra a das anteriores (até 4 de cada lado).
 * `notas` em ordem cronológica. Com menos de 2 notas não há o que comparar.
 */
export function tendenciaNotas(notas: readonly number[]): { recente: number; anterior: number | null; delta: number | null } | null {
  if (notas.length === 0) return null;
  if (notas.length === 1) return { recente: notas[0], anterior: null, delta: null };
  const n = Math.min(4, Math.floor(notas.length / 2));
  const recente = media(notas.slice(-n));
  const anterior = media(notas.slice(-2 * n, -n));
  return { recente, anterior, delta: recente - anterior };
}
