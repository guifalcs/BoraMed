import { getStroke } from 'perfect-freehand';

/** `[x, y]` ou `[x, y, pressão]`, em px a partir do canto do cartão da questão. */
export type PontoTraco = readonly number[];

/** `poligono` só nasce da forma automática (triângulo, losango): não tem botão próprio. */
export type Forma = 'linha' | 'seta' | 'retangulo' | 'elipse' | 'poligono';
export type TipoTraco = 'lapis' | 'pincel' | 'texto' | Forma;

export interface Traco {
  readonly tipo: TipoTraco;
  readonly cor: string;
  readonly espessura: number;
  /** Traço à mão: o caminho. Forma: os dois cantos (ou pontas); polígono: os vértices. Texto: o canto de cima. */
  readonly pontos: readonly PontoTraco[];
  readonly texto?: string;
  /** `d` do `<path>`, calculado uma vez, quando o traço termina. */
  readonly d: string;
}

export const CORES_DESENHO = ['#0a1033', '#2563eb', '#dc2626'] as const;
export const ESPESSURAS = [2, 3, 5, 8, 12] as const;

const RAIO_BORRACHA = 10;
const ENTRELINHA = 1.25;

export function criarTraco({
  tipo = 'lapis',
  cor,
  espessura = 3,
  pontos,
  texto,
}: Pick<Traco, 'cor' | 'pontos'> & Partial<Traco>): Traco {
  return { tipo, cor, espessura, pontos, texto, d: caminho(tipo, pontos, espessura) };
}

export function ehForma(tipo: string): tipo is Forma {
  return ['linha', 'seta', 'retangulo', 'elipse', 'poligono'].includes(tipo);
}

function caminho(tipo: TipoTraco, pontos: readonly PontoTraco[], espessura: number): string {
  if (tipo === 'texto') return '';
  if (tipo === 'lapis') return contorno(pontos, espessura);
  if (tipo === 'pincel') return contorno(pontos, espessura * 3, 0);
  if (tipo === 'poligono') return `M${pontos.map(([x, y]) => `${x},${y}`).join('L')}Z`;

  const [[ax, ay], [bx, by]] = [pontos[0], pontos[pontos.length - 1]];
  if (tipo === 'retangulo') return `M${ax},${ay}H${bx}V${by}H${ax}Z`;
  if (tipo === 'elipse') {
    const [rx, ry] = [Math.abs(bx - ax) / 2, Math.abs(by - ay) / 2];
    const meio = (ay + by) / 2;
    return `M${ax},${meio}A${rx},${ry} 0 1 0 ${bx},${meio}A${rx},${ry} 0 1 0 ${ax},${meio}Z`;
  }
  const reta = `M${ax},${ay}L${bx},${by}`;
  if (tipo === 'linha') return reta;
  const angulo = Math.atan2(by - ay, bx - ax);
  const [p, q] = [2.6, -2.6].map((abertura) => {
    const tamanho = 8 + espessura * 2.5;
    return `${(bx + tamanho * Math.cos(angulo + abertura)).toFixed(1)},${(by + tamanho * Math.sin(angulo + abertura)).toFixed(1)}`;
  });
  return `${reta}M${p}L${bx},${by}L${q}`;
}

/** Contorno do traço à mão. Sem pressão nos pontos (mouse e dedo), ela sai da velocidade. */
export function contorno(pontos: readonly PontoTraco[], espessura = 3, variacao = 0.5): string {
  if (!pontos.length) return '';
  const borda = getStroke(pontos as number[][], {
    size: espessura,
    thinning: variacao,
    streamline: 0.35,
    simulatePressure: pontos[0].length < 3,
  });
  // Curva passando pelo meio de cada par de pontos: tira as quinas do polígono.
  const meio = borda.map((p, i) => {
    const q = borda[(i + 1) % borda.length];
    return `${((p[0] + q[0]) / 2).toFixed(1)},${((p[1] + q[1]) / 2).toFixed(1)}`;
  });
  const curvas = borda.map((p, i) => `Q${p[0].toFixed(1)},${p[1].toFixed(1)} ${meio[i]}`);
  return `M${meio[meio.length - 1]}${curvas.join('')}Z`;
}

/** Com Shift: quadrado, círculo, ou linha a cada 45°. */
export function alinhar(forma: Forma, [ax, ay]: PontoTraco, [bx, by]: PontoTraco): PontoTraco {
  const [dx, dy] = [bx - ax, by - ay];
  if (forma === 'linha' || forma === 'seta') {
    const angulo = (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI) / 4;
    const tamanho = Math.hypot(dx, dy);
    return [arredondar(ax + tamanho * Math.cos(angulo)), arredondar(ay + tamanho * Math.sin(angulo))];
  }
  const lado = Math.max(Math.abs(dx), Math.abs(dy));
  return [ax + (dx < 0 ? -lado : lado), ay + (dy < 0 ? -lado : lado)];
}

export function fonteDoTexto(espessura: number): number {
  return 14 + espessura * 2;
}

/** shortcut: largura estimada pela média das letras; medir no canvas se a borracha errar textos longos. */
export function tamanhoDoTexto(texto: string, espessura: number): readonly [number, number] {
  const linhas = texto.split('\n');
  const fonte = fonteDoTexto(espessura);
  return [Math.max(...linhas.map((l) => l.length)) * fonte * 0.55, linhas.length * fonte * ENTRELINHA];
}

export function deslocar(traco: Traco, dx: number, dy: number): Traco {
  return criarTraco({
    ...traco,
    pontos: traco.pontos.map(([x, y, ...pressao]) => [arredondar(x + dx), arredondar(y + dy), ...pressao]),
  });
}

export function arredondar(n: number): number {
  return Math.round(n * 10) / 10;
}

/** O traço mais de cima neste ponto. Forma também vale pelo miolo, se não houver nada mais exato. */
export function tracoEm(tracos: readonly Traco[], ponto: PontoTraco): Traco | undefined {
  const deCima = [...tracos].reverse();
  return (
    deCima.find((t) => encosta(t, ponto)) ??
    deCima.find((t) => ['retangulo', 'elipse', 'poligono'].includes(t.tipo) && dentro(...cantos(t.pontos), ponto))
  );
}

/** Borracha de traço inteiro: tira tudo o que ela tocou no caminho entre `de` e `ate`. */
export function apagarNoCaminho(
  tracos: readonly Traco[],
  de: PontoTraco,
  ate: PontoTraco,
): readonly Traco[] {
  // Num movimento rápido os eventos ficam longe um do outro: anda no máximo um raio por vez.
  const passos = Math.max(1, Math.ceil(Math.hypot(ate[0] - de[0], ate[1] - de[1]) / RAIO_BORRACHA));
  const paradas = Array.from({ length: passos + 1 }, (_, i) => [
    de[0] + ((ate[0] - de[0]) * i) / passos,
    de[1] + ((ate[1] - de[1]) * i) / passos,
  ]);
  const restantes = tracos.filter((t) => !paradas.some((p) => encosta(t, p)));
  return restantes.length === tracos.length ? tracos : restantes;
}

function encosta(traco: Traco, ponto: PontoTraco): boolean {
  if (traco.tipo === 'texto') {
    const [[x, y], [largura, altura]] = [traco.pontos[0], tamanhoDoTexto(traco.texto ?? '', traco.espessura)];
    return dentro([x, y], [x + largura, y + altura], ponto);
  }
  const alcance = RAIO_BORRACHA + (traco.espessura * (traco.tipo === 'pincel' ? 3 : 1)) / 2;
  const linha = eixo(traco);
  return linha.some((a, i) => ateSegmento(ponto, a, linha[i + 1] ?? a) <= alcance);
}

/** Distância do ponto ao segmento `a`–`b`. */
export function ateSegmento([x, y]: PontoTraco, [ax, ay]: PontoTraco, [bx, by]: PontoTraco): number {
  const [dx, dy] = [bx - ax, by - ay];
  const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(ax + t * dx - x, ay + t * dy - y);
}

/** Linha quebrada por onde o traço passa. */
function eixo({ tipo, pontos }: Traco): readonly PontoTraco[] {
  if (tipo === 'poligono') return [...pontos, pontos[0]];
  if (tipo !== 'retangulo' && tipo !== 'elipse') return pontos;
  const [[ax, ay], [bx, by]] = pontos;
  if (tipo === 'retangulo') return [[ax, ay], [bx, ay], [bx, by], [ax, by], [ax, ay]];
  return Array.from({ length: 33 }, (_, i) => {
    const a = (i * Math.PI) / 16;
    return [(ax + bx + (bx - ax) * Math.cos(a)) / 2, (ay + by + (by - ay) * Math.sin(a)) / 2];
  });
}

/** Cantos de cima à esquerda e de baixo à direita da caixa que envolve os pontos. */
export function cantos(pontos: readonly PontoTraco[]): readonly [PontoTraco, PontoTraco] {
  const [xs, ys] = [pontos.map((p) => p[0]), pontos.map((p) => p[1])];
  return [
    [Math.min(...xs), Math.min(...ys)],
    [Math.max(...xs), Math.max(...ys)],
  ];
}

function dentro([ax, ay]: PontoTraco, [bx, by]: PontoTraco, [x, y]: PontoTraco): boolean {
  return x >= ax && x <= bx && y >= ay && y <= by;
}
