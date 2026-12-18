import { olharPara } from './aurora-bolha.component';

describe('olharPara', () => {
  it('olha na direção do ponteiro, limitado a 1', () => {
    expect(olharPara(1000, 0)).toEqual({ ex: 1, ey: 0 });
    const perto = olharPara(0, 80);
    expect(perto.ex).toBe(0);
    expect(perto.ey).toBeCloseTo(0.5);
  });

  it('fica no centro quando o ponteiro está em cima da bolha', () => {
    expect(olharPara(0, 0)).toEqual({ ex: 0, ey: 0 });
  });
});
