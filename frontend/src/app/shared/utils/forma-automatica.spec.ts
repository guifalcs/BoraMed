import { describe, expect, it } from 'vitest';
import { reconhecerForma } from './forma-automatica';
import type { PontoTraco } from './traco';

/** Liga os vértices com um tremor lento, como o da mão, e sempre igual. */
function mao(vertices: readonly PontoTraco[], tremor = 2.5): PontoTraco[] {
  return vertices.slice(1).flatMap((b, i) => {
    const a = vertices[i];
    return Array.from({ length: 30 }, (_, k) => [
      a[0] + ((b[0] - a[0]) * k) / 29 + tremor * Math.sin(i * 2 + k / 6),
      a[1] + ((b[1] - a[1]) * k) / 29 + tremor * Math.cos(i * 3 + k / 7),
    ]);
  });
}
const arco = (voltas: number, rx: number, ry: number): PontoTraco[] =>
  Array.from({ length: 80 }, (_, i) => {
    const a = (i / 79) * voltas * 2 * Math.PI;
    return [200 + (rx + 3 * Math.sin(3 * a)) * Math.cos(a), 200 + (ry + 3 * Math.cos(2 * a)) * Math.sin(a)];
  });
const tipo = (p: readonly PontoTraco[]) => reconhecerForma(p)?.tipo ?? null;

describe('reconhecerForma', () => {
  it('círculo torto vira círculo perfeito, mesmo passando do ponto', () => {
    const forma = reconhecerForma(arco(1.08, 80, 76));
    expect(forma?.tipo).toBe('elipse');
    const [[x1, y1], [x2, y2]] = forma!.pontos;
    expect(x2 - x1).toBeCloseTo(y2 - y1, 0);
    expect(tipo(arco(1, 140, 50))).toBe('elipse');
  });

  it('retângulo começado no meio de um lado, com os lados retos', () => {
    const forma = reconhecerForma(mao([[100, 0], [220, 4], [218, 110], [2, 106], [0, 2], [104, 1]]));
    expect(forma?.tipo).toBe('retangulo');
    const [[x1, y1], [x2, y2]] = forma!.pontos;
    expect(Math.max(Math.abs(x1), Math.abs(y1), Math.abs(x2 - 220), Math.abs(y2 - 108))).toBeLessThan(8);
  });

  it('triângulo e losango mantêm os vértices', () => {
    expect(reconhecerForma(mao([[0, 160], [90, 0], [180, 160], [2, 158]]))?.pontos).toHaveLength(3);
    const losango = reconhecerForma(mao([[80, 0], [160, 100], [80, 200], [0, 100], [80, 2]]));
    expect([losango?.tipo, losango?.pontos.length]).toEqual(['poligono', 4]);
  });

  it('linha quase deitada endireita; inclinada fica como está', () => {
    const [a, b] = reconhecerForma(mao([[0, 0], [200, 9]]))!.pontos;
    expect(b[1]).toBeCloseTo(a[1], 0);
    const [c, d] = reconhecerForma(mao([[0, 0], [200, 60]]))!.pontos;
    expect(d[1] - c[1]).toBeGreaterThan(50);
  });

  it('seta num traço só, da cauda para a ponta', () => {
    const forma = reconhecerForma(mao([[0, 0], [200, 0], [165, -28], [199, 1], [166, 27]]));
    expect(forma?.tipo).toBe('seta');
    expect(forma!.pontos[1][0]).toBeGreaterThan(190);
  });

  it('na dúvida não mexe: letra, onda, arco aberto, ida e volta, ponto', () => {
    expect(tipo(arco(1, 12, 14))).toBeNull();
    expect(tipo(mao([[0, 100], [20, 0], [50, 60], [80, 0], [100, 100]]))).toBeNull();
    expect(tipo(Array.from({ length: 80 }, (_, i) => [i * 3, 25 * Math.sin(i / 6)]))).toBeNull();
    expect(tipo(arco(0.7, 80, 80))).toBeNull();
    expect(tipo([[0, 0], [0, 100], [0, 200], [0, 100], [0, 1]])).toBeNull();
    expect(tipo([[10, 10]])).toBeNull();
  });
});
