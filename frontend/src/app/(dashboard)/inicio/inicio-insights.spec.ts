import { semanaDeEstudo, tendenciaNotas } from './inicio-insights';

describe('inicio-insights', () => {
  it('semanaDeEstudo soma questões por dia, de segunda a domingo, e ignora outras semanas', () => {
    const quarta = new Date(2026, 11, 16, 20); // quarta-feira
    const s = semanaDeEstudo(
      [
        { finalizada_em: new Date(2026, 11, 14, 9).toISOString(), total_questoes: 20 }, // segunda
        { finalizada_em: new Date(2026, 11, 16, 8).toISOString(), total_questoes: 10 }, // quarta
        { finalizada_em: new Date(2026, 11, 16, 19).toISOString(), total_questoes: 5 },
        { finalizada_em: new Date(2026, 11, 13, 9).toISOString(), total_questoes: 9 }, // domingo anterior
        { finalizada_em: null, total_questoes: 40 },
      ],
      quarta,
    );
    expect(s.dias.map((d) => d.questoes)).toEqual([20, 0, 15, 0, 0, 0, 0]);
    expect(s.total).toBe(35);
    expect(s.anterior).toBe(9);
    expect(s.diasAtivos).toBe(2);
    expect(s.dias.findIndex((d) => d.hoje)).toBe(2);
  });

  it('tendenciaNotas compara as mais recentes com as anteriores', () => {
    expect(tendenciaNotas([])).toBeNull();
    expect(tendenciaNotas([70])).toEqual({ recente: 70, anterior: null, delta: null });
    expect(tendenciaNotas([50, 60, 70, 80])).toEqual({ recente: 75, anterior: 55, delta: 20 });
    expect(tendenciaNotas([40, 50, 60])).toEqual({ recente: 60, anterior: 50, delta: 10 });
  });
});
