import { describe, expect, it } from 'vitest';
import { alinhar, apagarNoCaminho, contorno, criarTraco, deslocar, tracoEm, type Forma } from './traco';

const linha = criarTraco({ cor: '#000000', pontos: [[0, 0], [100, 0]] });
const longe = criarTraco({ cor: '#000000', pontos: [[0, 80], [100, 80]] });

describe('traco', () => {
  it('gera contorno fechado e aceita um toque único (ponto)', () => {
    expect(contorno([[0, 0], [20, 5], [40, 0]])).toMatch(/^M.+Z$/);
    expect(contorno([[10, 10]])).toMatch(/^M.+Z$/);
    expect(contorno([])).toBe('');
    expect(contorno([[10, 10]])).not.toContain('NaN');
  });

  it('a pressão da caneta engrossa o traço', () => {
    const largura = (p: number) => {
      const ys = [...contorno([[0, 0, p], [30, 0, p], [60, 0, p]]).matchAll(/,(-?[\d.]+)/g)].map((m) => +m[1]);
      return Math.max(...ys) - Math.min(...ys);
    };
    expect(largura(1)).toBeGreaterThan(largura(0.1));
  });

  it('a borracha tira só o traço que tocou, mesmo entre dois pontos dele', () => {
    expect(apagarNoCaminho([linha, longe], [50, 5], [50, 5])).toEqual([longe]);
  });

  it('a borracha pega o traço que ficou no meio de um movimento rápido', () => {
    expect(apagarNoCaminho([linha, longe], [50, -200], [50, 40])).toEqual([longe]);
  });

  it('devolve a mesma lista quando não tocou em nada', () => {
    const tracos = [linha, longe];
    expect(apagarNoCaminho(tracos, [50, 40], [50, 40])).toBe(tracos);
  });

  const forma = (tipo: Forma) => criarTraco({ tipo, cor: '#000000', pontos: [[0, 0], [200, 100]] });

  it('a borracha pega a forma pelo contorno, e não pelo miolo', () => {
    expect(apagarNoCaminho([forma('retangulo')], [200, 50], [200, 50])).toEqual([]);
    expect(apagarNoCaminho([forma('elipse')], [100, 100], [100, 100])).toEqual([]);
    expect(apagarNoCaminho([forma('retangulo'), forma('elipse')], [100, 50], [100, 50])).toHaveLength(2);
    // Canto do retângulo que envolve a elipse: ali não há traço.
    expect(apagarNoCaminho([forma('elipse')], [2, 2], [2, 2])).toHaveLength(1);
  });

  it('mover pega a forma também pelo miolo, mas prefere o traço que está ali', () => {
    const caixa = forma('retangulo');
    const risco = criarTraco({ cor: '#000000', pontos: [[90, 50], [110, 50]] });
    expect(tracoEm([risco, caixa], [100, 50])).toBe(risco);
    expect(tracoEm([risco, caixa], [30, 50])).toBe(caixa);
    expect(tracoEm([risco, caixa], [300, 300])).toBeUndefined();
  });

  it('deslocar mantém a pressão da caneta', () => {
    const t = deslocar(criarTraco({ cor: '#000000', pontos: [[1, 2, 0.5]] }), 10, 20);
    expect(t.pontos).toEqual([[11, 22, 0.5]]);
  });

  it('alinhar faz quadrado para qualquer lado e linha a cada 45°', () => {
    expect(alinhar('elipse', [100, 100], [60, 90])).toEqual([60, 60]);
    expect(alinhar('linha', [0, 0], [100, 6])).toEqual([100.2, 0]);
  });
});
