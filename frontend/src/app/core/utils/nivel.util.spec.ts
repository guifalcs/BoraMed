import { progressoNivel } from './nivel.util';

describe('progressoNivel', () => {
  it('calcula quanto falta dentro do nível', () => {
    expect(progressoNivel(10)).toEqual({ nivel: 0, xp: 10, pct: 10, faltam: 90 });
    expect(progressoNivel(250)).toEqual({ nivel: 1, xp: 250, pct: 50, faltam: 150 });
    expect(progressoNivel(400, 2)).toEqual({ nivel: 2, xp: 400, pct: 0, faltam: 500 });
  });
});
