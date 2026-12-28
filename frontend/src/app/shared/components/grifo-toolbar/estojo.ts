/** Desenho comum das barras do estojo da prova (marca-texto e lápis). */

/**
 * Fechada, a barra se esconde na borda como a aba do suporte logo abaixo:
 * encosta na direita, perde o arredondamento desse lado e sai deslizando no
 * hover. Sobra só o suficiente para o ícone aparecer — no toque, onde hover
 * não existe, essa sobra é o alvo do dedo. Aberta, ela vem inteira para
 * dentro da tela: a paleta não pode ficar meio de fora.
 * 220ms em `--ease-out`, igual à aba do suporte: o atalho `G` também abre o
 * estojo, e ação de teclado não pode esperar animação longa.
 */
export function classesBarraEstojo(ativo: boolean): string {
  const base =
    'pointer-events-auto flex items-center gap-1 border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 shadow-lg transition-transform duration-[220ms] ease-[var(--ease-out)]';
  // Aberta, a paleta tem atalhos + recentes + espectro + borracha + limpar:
  // no celular isso passa da largura da tela, então ela quebra em duas
  // fileiras em vez de vazar pela borda. `rounded-3xl` é o mesmo desenho do
  // `rounded-full` numa fileira e continua inteiro quando são duas.
  return ativo
    ? `${base} flex-wrap justify-end rounded-3xl max-w-[calc(100vw-1.5rem)]`
    : `${base} rounded-l-full border-r-0 translate-x-[calc(100%-2rem)] hover:translate-x-0 focus-within:translate-x-0`;
}

export function classesFerramentaEstojo(selecionada: boolean): string {
  const base = 'flex h-9 w-9 items-center justify-center rounded-full transition-colors';
  return selecionada
    ? `${base} bg-[var(--color-surface-2)] text-[var(--color-text)] ring-2 ring-[var(--color-text)]`
    : `${base} text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)]`;
}

export function classesAmostraEstojo(selecionada: boolean): string {
  const base = 'block h-6 w-6 rounded-full transition-transform';
  return selecionada
    ? `${base} scale-110 ring-2 ring-[var(--color-text)] ring-offset-1`
    : `${base} ring-1 ring-black/10 hover:scale-105`;
}
