import type { AuroraAlunoAtivo, AuroraLimite, AuroraUsoDia } from '../../core/models/aurora-admin.types';

export type Corte = 'plano' | 'cidade' | 'periodo';
export type Recorte = Record<Corte, string>;

const DIA_MS = 86_400_000;
/** Semanas do semestre e sessões por semana: os mesmos números de `aurora_teto_semana` e `aurora_reservar`. */
export const SEMANAS = 26;
export const SESSOES = 3;

export const somaDias = (dia: string, n: number) => new Date(Date.parse(dia) + n * DIA_MS).toISOString().slice(0, 10);
/** Segunda-feira da semana daquele dia. */
export const segunda = (dia: string) => somaDias(dia, -((new Date(dia).getUTCDay() + 6) % 7));

export const noRecorte = (x: Pick<AuroraUsoDia, Corte>, r: Recorte) =>
  (['plano', 'cidade', 'periodo'] as const).every((k) => r[k] === '' || String(x[k]) === r[k]);

export function agrupar<T, K>(itens: readonly T[], chave: (x: T) => K): Map<K, T[]> {
  const m = new Map<K, T[]>();
  for (const x of itens) {
    const g = m.get(chave(x));
    if (g) g.push(x);
    else m.set(chave(x), [x]);
  }
  return m;
}

export const soma = <T>(itens: readonly T[], valor: (x: T) => number) => itens.reduce((t, x) => t + valor(x), 0);

export function resumir(uso: readonly AuroraUsoDia[]) {
  const porAluno = [...agrupar(uso.filter((u) => u.n > 0), (u) => u.user_id).values()];
  return {
    usaram: porAluno.length,
    n: soma(uso, (u) => u.n),
    custo: soma(uso, (u) => u.custo),
    voltaram: porAluno.filter((d) => new Set(d.map((u) => segunda(u.dia))).size > 1).length,
    limite: new Set(uso.filter((u) => u.bateu_sessao || u.bateu_semana).map((u) => u.user_id)).size,
  };
}

/** Ativos = quem está no recorte hoje, mais quem usou quando estava nele (mudou de plano, por exemplo). */
export const contarAtivos = (alunos: readonly AuroraAlunoAtivo[], uso: readonly AuroraUsoDia[]) =>
  new Set([...alunos.map((a) => a.id), ...uso.map((u) => u.user_id)]).size;

/** Colunas do gráfico, com os dias ou semanas vazios incluídos. */
export function serie(uso: readonly AuroraUsoDia[], hoje: string, dias: number) {
  const porDia = dias <= 30, chave = porDia ? (d: string) => d : segunda, grupos = agrupar(uso, (u) => chave(u.dia));
  const pontos = [];
  for (let d = chave(somaDias(hoje, 1 - dias)); d <= hoje; d = somaDias(d, porDia ? 1 : 7)) {
    const doPonto = grupos.get(d) ?? [];
    const de = (fonte: AuroraUsoDia['fonte']) => doPonto.filter((u) => u.fonte === fonte);
    pontos.push({ dia: d, chat: de('chat'), correcao: de('correcao'), alunos: new Set(doPonto.filter((u) => u.n > 0).map((u) => u.user_id)).size });
  }
  return pontos;
}

/** Escala do eixo: até 4 passos redondos. */
export function escala(max: number, inteiro: boolean): { passo: number; topo: number } {
  if (max <= 0) return { passo: 1, topo: 1 };
  const base = 10 ** Math.floor(Math.log10(max));
  const passo = [0.25, 0.5, 1, 2, 2.5, 5].map((x) => x * base).find((x) => max / x <= 4 && (!inteiro || Number.isInteger(x))) ?? base;
  return { passo, topo: Math.ceil(max / passo) * passo };
}

/** Limite da semana em dólar, como o banco calcula. */
export const tetoSemana = (l: AuroraLimite, plano: 'essencial' | 'avancado', parte = l.parte) =>
  ((plano === 'avancado' ? l.liquido_avancado : l.liquido_essencial) * parte) / SEMANAS / l.dolar;

/**
 * Refaz o período com outro limite, para um plano. Acima do limite em uso é só um teto:
 * quem chegou ao limite poderia ter usado mais. As 5 horas são aproximadas pelo gasto do dia.
 */
export function simular(chat: readonly AuroraUsoDia[], teto: number, acima: boolean) {
  const faixas = [0, 0, 0, 0, 0];
  let sessao = 0, semana = 0;
  const alunos = [...agrupar(chat.filter((u) => u.custo > 0), (u) => u.user_id).values()];
  for (const dias of alunos) {
    const pico = Math.max(...[...agrupar(dias, (u) => segunda(u.dia)).values()].map((s) => soma(s, (u) => u.custo))) / teto;
    const bateu = pico >= 1 || (acima && dias.some((u) => u.bateu_semana));
    if (bateu) semana++;
    if (dias.some((u) => u.custo >= teto / SESSOES || (acima && u.bateu_sessao))) sessao++;
    faixas[bateu ? 4 : Math.min(3, Math.floor(pico * 4))]++;
  }
  return { usaram: alunos.length, sessao, semana, faixas };
}
