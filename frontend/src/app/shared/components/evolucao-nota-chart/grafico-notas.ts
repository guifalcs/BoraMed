export interface GraficoNotas {
  caminho: string;
  area: string;
  pontos: { x: number; y: number; nota: number; rotulo: string }[];
  grades: { y: number; valor: number }[];
}

/**
 * Linha suave das notas, de 0 a 100, num quadro largura x altura. Reserva margem à
 * esquerda para o eixo e embaixo para os rótulos. Precisa de duas notas ou mais.
 */
export function graficoNotas(itens: readonly { nota: number; rotulo: string }[], largura: number, altura: number): GraficoNotas | null {
  if (itens.length < 2) return null;
  const esquerda = 48;
  const direita = 22;
  const topo = 24;
  const base = altura - 26;
  const y = (v: number) => +(base - (v / 100) * (base - topo)).toFixed(1);
  const pontos = itens.map((it, i) => ({
    x: +(esquerda + (i * (largura - esquerda - direita)) / (itens.length - 1)).toFixed(1),
    y: y(it.nota),
    nota: it.nota,
    rotulo: it.rotulo,
  }));
  const caminho = pontos
    .map((p, i) => {
      if (i === 0) return `M${p.x} ${p.y}`;
      const a = pontos[i - 1];
      const meio = +((a.x + p.x) / 2).toFixed(1);
      return `C${meio} ${a.y} ${meio} ${p.y} ${p.x} ${p.y}`;
    })
    .join(' ');
  return {
    caminho,
    area: `${caminho} L${pontos[pontos.length - 1].x} ${base} L${pontos[0].x} ${base}z`,
    pontos,
    grades: [0, 25, 50, 75, 100].map((valor) => ({ y: y(valor), valor })),
  };
}

/** Cor da nota (mesmos cortes do resto da plataforma): 70 ou mais, 50 a 69, abaixo de 50. */
export function corDaNota(nota: number): string {
  return nota >= 70 ? '#10b981' : nota >= 50 ? '#f59e0b' : '#ef4444';
}
