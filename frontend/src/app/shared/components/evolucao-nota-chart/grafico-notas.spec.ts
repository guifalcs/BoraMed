import { describe, expect, it } from 'vitest';
import { corDaNota, graficoNotas } from './grafico-notas';

describe('grafico-notas', () => {
  it('graficoNotas só desenha com duas notas ou mais e põe a maior mais alto', () => {
    expect(graficoNotas([{ nota: 70, rotulo: 'a' }], 760, 338)).toBeNull();
    const g = graficoNotas([{ nota: 40, rotulo: 'a' }, { nota: 80, rotulo: 'b' }], 760, 338)!;
    expect(g.pontos[1].y).toBeLessThan(g.pontos[0].y);
    expect(g.grades.map((x) => x.valor)).toEqual([0, 25, 50, 75, 100]);
    expect(g.caminho.startsWith('M48 ')).toBe(true);
  });

  it('corDaNota segue os cortes 50 e 70', () => {
    expect([49, 50, 69, 70].map(corDaNota)).toEqual(['#ef4444', '#f59e0b', '#f59e0b', '#10b981']);
  });
});
