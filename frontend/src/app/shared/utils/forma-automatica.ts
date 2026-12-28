/**
 * Forma automática: o traço à mão que o aluno segura no fim vira a forma que ele quis
 * desenhar. Geometria pura; na dúvida devolve `null` e o traço fica como foi feito.
 */
import { alinhar, arredondar, ateSegmento, cantos, type Forma, type PontoTraco } from './traco';

export interface FormaReconhecida {
  readonly tipo: Forma;
  readonly pontos: readonly PontoTraco[];
}

/** Menor que isto é letra: ninguém quer que o "O" da anotação vire um círculo. */
const TAMANHO_MINIMO = 40;
const AMOSTRAS = 72;
/** Quanto a mão pode tremer sem criar canto, em fração do tamanho: tenta da mais fina à mais solta. */
const TOLERANCIAS = [0.03, 0.045, 0.06, 0.08, 0.11];

export function reconhecerForma(pontos: readonly PontoTraco[]): FormaReconhecida | null {
  if (pontos.length < 2) return null;
  const [[x1, y1], [x2, y2]] = cantos(pontos);
  const diagonal = Math.hypot(x2 - x1, y2 - y1);
  if (diagonal < TAMANHO_MINIMO) return null;

  const [amostra, comprimento] = reamostrar(pontos);
  const [inicio, fim] = [amostra[0], amostra[amostra.length - 1]];
  const forma =
    distancia(inicio, fim) < comprimento * 0.2
      ? fechada(amostra, diagonal)
      : (reta(amostra, comprimento) ?? seta(amostra, diagonal));
  return forma && { ...forma, pontos: forma.pontos.map(([x, y]) => [arredondar(x), arredondar(y)]) };
}

function reta(p: readonly PontoTraco[], comprimento: number): FormaReconhecida | null {
  const [a, b] = [p[0], p[p.length - 1]];
  const corda = distancia(a, b);
  if (corda < comprimento * 0.9 || p.some((q) => ateSegmento(q, a, b) > corda * 0.09)) return null;
  // Quase deitada, em pé ou a 45°: endireita.
  const direita = alinhar('linha', a, b);
  return { tipo: 'linha', pontos: [a, distancia(direita, b) < corda * 0.08 ? direita : b] };
}

/** Haste, uma aba, volta à ponta, outra aba, num traço só. */
function seta(p: readonly PontoTraco[], diagonal: number): FormaReconhecida | null {
  for (const t of TOLERANCIAS) {
    const v = simplificar(p, diagonal * t);
    if (v.length === 5 && temAbas(v)) return { tipo: 'seta', pontos: [v[0], v[1]] };
  }
  return null;
}

function temAbas(v: readonly PontoTraco[]): boolean {
  const [cauda, ponta, aba1, volta, aba2] = v;
  const haste = distancia(cauda, ponta);
  if (distancia(ponta, volta) > haste * 0.2) return false;
  const abertura = (aba: PontoTraco, vertice: PontoTraco): number => {
    if (distancia(aba, vertice) > haste * 0.6) return 0;
    const [ux, uy, vx, vy] = [cauda[0] - vertice[0], cauda[1] - vertice[1], aba[0] - vertice[0], aba[1] - vertice[1]];
    return (Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy) * 180) / Math.PI;
  };
  const [g1, g2] = [abertura(aba1, ponta), abertura(aba2, volta)];
  const ehAba = (g: number): boolean => Math.abs(g) > 10 && Math.abs(g) < 80;
  return ehAba(g1) && ehAba(g2) && g1 * g2 < 0;
}

function fechada(p: readonly PontoTraco[], diagonal: number): FormaReconhecida | null {
  const [[x1, y1], [x2, y2]] = cantos(p);
  const [cx, cy, rx, ry] = [(x1 + x2) / 2, (y1 + y2) / 2, (x2 - x1) / 2, (y2 - y1) / 2];
  // Um risco de ida e volta também "fecha", mas não envolve nada.
  if (Math.min(rx, ry) < diagonal * 0.05) return null;
  // Os dois erros são a distância média até a forma, em fração do tamanho, para dar para comparar.
  const erroElipse =
    media(p.map(([x, y]) => Math.hypot(x - cx, y - cy) * Math.abs(1 - 1 / (Math.hypot((x - cx) / rx, (y - cy) / ry) || 1)))) /
    diagonal;

  // Começa no ponto mais longe do centro, que num polígono é sempre um canto: assim o
  // começo do traço, no meio de um lado, não conta como vértice.
  const longe = p.reduce((m, q, i) => (distancia(q, [cx, cy]) > distancia(p[m], [cx, cy]) ? i : m), 0);
  const volta = [...p.slice(longe), ...p.slice(0, longe), p[longe]];
  let [v, erroPoligono] = [[] as PontoTraco[], Infinity];
  for (const t of TOLERANCIAS) {
    const tentativa = simplificar(volta, diagonal * t).slice(0, -1);
    if (tentativa.length !== 3 && tentativa.length !== 4) continue;
    const lados = tentativa.map((a, i) => [a, tentativa[(i + 1) % tentativa.length]] as const);
    const erro = media(p.map((q) => Math.min(...lados.map(([a, b]) => ateSegmento(q, a, b))))) / diagonal;
    if (erro < erroPoligono) [v, erroPoligono] = [tentativa, erro];
  }

  if (erroPoligono < 0.035 && erroPoligono < erroElipse) {
    return v.length === 4 && v.every((a, i) => quaseReto(a, v[(i + 1) % 4]))
      ? { tipo: 'retangulo', pontos: caixa(...cantosMedios(v)) }
      : { tipo: 'poligono', pontos: v };
  }
  return erroElipse < 0.045 ? { tipo: 'elipse', pontos: caixa([x1, y1], [x2, y2]) } : null;
}

/** Quase quadrada, fica quadrada: é o que faz o círculo torto virar círculo. */
function caixa([x1, y1]: PontoTraco, [x2, y2]: PontoTraco): PontoTraco[] {
  const [l, a] = [x2 - x1, y2 - y1];
  if (Math.abs(l - a) > Math.max(l, a) * 0.15) return [[x1, y1], [x2, y2]];
  const [cx, cy, r] = [(x1 + x2) / 2, (y1 + y2) / 2, (l + a) / 4];
  return [[cx - r, cy - r], [cx + r, cy + r]];
}

/** Lado do retângulo no meio dos dois cantos que o formam. */
function cantosMedios(v: readonly PontoTraco[]): [PontoTraco, PontoTraco] {
  const [xs, ys] = [0, 1].map((eixo) => v.map((p) => p[eixo]).sort((a, b) => a - b));
  return [
    [(xs[0] + xs[1]) / 2, (ys[0] + ys[1]) / 2],
    [(xs[2] + xs[3]) / 2, (ys[2] + ys[3]) / 2],
  ];
}

/** Lado a menos de 13° da horizontal ou da vertical. */
function quaseReto([ax, ay]: PontoTraco, [bx, by]: PontoTraco): boolean {
  const [dx, dy] = [Math.abs(bx - ax), Math.abs(by - ay)];
  return Math.min(dx, dy) < Math.max(dx, dy) * 0.23;
}

/** Pontos a distâncias iguais: a mão para nos cantos e encheria só eles. */
function reamostrar(p: readonly PontoTraco[]): [PontoTraco[], number] {
  const ate = [0];
  for (let i = 1; i < p.length; i++) ate.push(ate[i - 1] + distancia(p[i - 1], p[i]));
  const total = ate[ate.length - 1];
  let i = 1;
  const saida = Array.from({ length: AMOSTRAS }, (_, n): PontoTraco => {
    const alvo = (total * n) / (AMOSTRAS - 1);
    while (i < p.length - 1 && ate[i] < alvo) i++;
    const t = (alvo - ate[i - 1]) / (ate[i] - ate[i - 1] || 1);
    return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t];
  });
  return [saida, total];
}

/** Ramer–Douglas–Peucker: fica só com os pontos onde o traço muda de direção. */
function simplificar(p: readonly PontoTraco[], tolerancia: number): PontoTraco[] {
  const [a, b] = [p[0], p[p.length - 1]];
  let [maior, onde] = [0, 0];
  for (let i = 1; i < p.length - 1; i++) {
    const d = ateSegmento(p[i], a, b);
    if (d > maior) [maior, onde] = [d, i];
  }
  if (maior <= tolerancia) return [a, b];
  return [...simplificar(p.slice(0, onde + 1), tolerancia).slice(0, -1), ...simplificar(p.slice(onde), tolerancia)];
}

function distancia([ax, ay]: PontoTraco, [bx, by]: PontoTraco): number {
  return Math.hypot(ax - bx, ay - by);
}

function media(n: readonly number[]): number {
  return n.reduce((s, v) => s + v, 0) / n.length;
}
