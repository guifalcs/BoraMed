export interface TrechoAurora {
  texto: string;
  forte: boolean;
}

export interface BlocoAurora {
  tipo: 'p' | 'ul' | 'ol';
  /** Primeiro número da lista numerada. */
  inicio: number;
  linhas: TrechoAurora[][];
}

const trechos = (linha: string): TrechoAurora[] =>
  linha
    .replace(/\s+—\s+/g, ', ')
    .split(/\*\*(.+?)\*\*/)
    .map((t, i) => ({ texto: t.replace(/(^|\s)\*(\S[^*]*)\*/g, '$1$2'), forte: i % 2 === 1 }))
    .filter((t) => t.texto);

/**
 * Texto da Aurora em blocos, para o template desenhar: parágrafo, lista e negrito.
 * Não usa o ngx-markdown de propósito: a resposta pode carregar texto de páginas da web,
 * e aqui imagem, link e HTML nunca viram elemento na tela.
 */
export function blocosDaAurora(texto: string): BlocoAurora[] {
  const blocos: BlocoAurora[] = [];
  for (const linha of texto.split('\n')) {
    if (!linha.trim()) continue;
    const item = /^\s*(?:[-•*]|(\d+)[.)])\s+(.*)/.exec(linha);
    const tipo = !item ? 'p' : item[1] ? 'ol' : 'ul';
    const conteudo = trechos(item ? item[2] : linha.trim().replace(/^#+\s*/, ''));
    const anterior = blocos.at(-1);
    if (tipo !== 'p' && anterior?.tipo === tipo) anterior.linhas.push(conteudo);
    else blocos.push({ tipo, inicio: Number(item?.[1] ?? 1), linhas: [conteudo] });
  }
  return blocos;
}
