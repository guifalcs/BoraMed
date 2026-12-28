import { describe, expect, it } from 'vitest';
import type { AuroraAlunoAtivo, AuroraUsoDia } from '../../core/models/aurora-admin.types';
import { contarAtivos, escala, noRecorte, resumir, segunda, serie, simular, tetoSemana } from './aurora-metricas.util';

const uso = (over: Partial<AuroraUsoDia>): AuroraUsoDia => ({
  user_id: 'a', dia: '2026-12-28', fonte: 'chat', plano: 'essencial', cidade: null, periodo: 1, n: 1, custo: 0.01, entrada: 0, cache: 0, buscas: 0,
  fora: 0, pausas: 0, falhas: 0, cartoes: 0, aba: 0, discursiva: 0, objetiva: 0, bateu_sessao: false, bateu_semana: false, ...over,
});

describe('métricas da Aurora', () => {
  it('semana começa na segunda, inclusive no domingo e na virada do ano', () => {
    expect(['2026-12-27', '2026-12-28', '2027-01-03'].map(segunda)).toEqual(['2026-12-21', '2026-12-28', '2026-12-28']);
  });

  it('resumo conta alunos, quem voltou e quem chegou ao limite; dia só com limite não é uso', () => {
    const r = resumir([
      uso({}), uso({ dia: '2026-12-20', n: 3 }), // a: duas semanas
      uso({ user_id: 'b', n: 2, bateu_sessao: true }),
      uso({ user_id: 'c', n: 0, custo: 0, bateu_semana: true }),
    ]);
    expect(r).toEqual({ usaram: 2, n: 6, custo: expect.closeTo(0.03), voltaram: 1, limite: 2 });
  });

  it('quem usou e depois mudou de plano ainda conta como ativo no recorte', () => {
    const recorte = { plano: 'gratuito', cidade: '', periodo: '' };
    const linhas = [uso({ user_id: 'a', plano: 'gratuito' })].filter((u) => noRecorte(u, recorte));
    const alunos = [{ id: 'a', plano: 'essencial' }, { id: 'b', plano: 'gratuito' }] as AuroraAlunoAtivo[];
    expect(contarAtivos(alunos.filter((a) => a.plano === 'gratuito'), linhas)).toBe(2);
  });

  it('gráfico traz os dias vazios, e acima de 30 dias agrupa por semana', () => {
    const dias = serie([uso({}), uso({ user_id: 'b', fonte: 'correcao' })], '2026-12-28', 7);
    expect(dias.map((p) => p.dia)).toEqual(['2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28']);
    expect(dias.at(-1)).toMatchObject({ alunos: 2 });
    const semanas = serie([uso({ dia: '2026-12-27' })], '2026-12-28', 90);
    expect([semanas.length, semanas.at(-2)!.chat.length, semanas.at(-1)!.dia]).toEqual([14, 1, '2026-12-28']);
  });

  it('eixo com passo redondo, inteiro quando conta pessoas', () => {
    expect(escala(7, true)).toEqual({ passo: 2, topo: 8 });
    expect(escala(1, true)).toEqual({ passo: 1, topo: 1 });
    expect(escala(0.9, false).topo).toBeCloseTo(1);
    expect(escala(0, false)).toEqual({ passo: 1, topo: 1 });
  });

  it('limite da semana bate com o banco e a simulação separa quem chegou nele', () => {
    const teto = tetoSemana({ parte: 0.08, liquido_essencial: 68.94, liquido_avancado: 231.57, dolar: 6, teto_mensal_usd: 30 }, 'essencial');
    expect(teto).toBeCloseTo(0.03535, 4);
    const linhas = [
      uso({ user_id: 'a', custo: teto * 0.3 }), // 30% da semana, abaixo de uma sessão
      uso({ user_id: 'b', dia: '2026-12-28', custo: teto * 0.6 }), uso({ user_id: 'b', dia: '2026-12-29', custo: teto * 0.5 }), // cheia em dois dias
      uso({ user_id: 'c', custo: teto * 0.1, bateu_semana: true }), // chegou a um limite menor
    ];
    expect(simular(linhas, teto, false)).toEqual({ usaram: 3, sessao: 1, semana: 1, faixas: [1, 1, 0, 0, 1] });
    expect(simular(linhas, teto, true)).toMatchObject({ semana: 2 });
  });
});
