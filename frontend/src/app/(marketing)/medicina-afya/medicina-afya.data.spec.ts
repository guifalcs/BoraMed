import { describe, expect, it } from 'vitest';

import {
  DISCIPLINAS,
  DESCRICAO_HUB,
  PERIODOS,
  TITULO_HUB,
  caminhoDisciplina,
  descricaoDisciplina,
  descricaoPeriodo,
  disciplinaPorSlug,
  eixoDa,
  faqDisciplina,
  periodoPorSlug,
  slugPeriodo,
  tituloDisciplina,
  tituloPeriodo,
} from './medicina-afya.data';

const SUFIXO = ' | BoraMed'.length;

describe('medicina-afya.data', () => {
  it('tem disciplinas e só as que têm questão', () => {
    expect(DISCIPLINAS.length).toBeGreaterThan(0);
    expect(DISCIPLINAS.every((d) => d.questoes > 0)).toBe(true);
  });

  it('o slug do período vai e volta, e período inexistente não resolve', () => {
    for (const p of PERIODOS) expect(periodoPorSlug(slugPeriodo(p))).toBe(p);
    expect(periodoPorSlug('99o-periodo')).toBeUndefined();
    expect(periodoPorSlug('soi-3')).toBeUndefined();
  });

  it('toda disciplina resolve pelo próprio caminho, e caminhos não se repetem', () => {
    const caminhos = DISCIPLINAS.map(caminhoDisciplina);
    expect(new Set(caminhos).size).toBe(caminhos.length);
    for (const d of DISCIPLINAS) {
      expect(disciplinaPorSlug(d.periodo, d.slug)).toBe(d);
      expect(caminhoDisciplina(d)).toMatch(/^\/medicina-afya\/\d+o-periodo\/[a-z0-9-]+$/);
    }
  });

  it('disciplina de outro período não resolve no período errado', () => {
    const d = DISCIPLINAS[0];
    const outro = PERIODOS.find((p) => p !== d.periodo);
    if (outro !== undefined) expect(disciplinaPorSlug(outro, d.slug)).toBeUndefined();
  });

  it('títulos cabem em 60 caracteres com o sufixo e descrições em 155', () => {
    expect(TITULO_HUB.length + SUFIXO).toBeLessThanOrEqual(70);
    expect(DESCRICAO_HUB.length).toBeLessThanOrEqual(155);
    for (const d of DISCIPLINAS) {
      expect(tituloDisciplina(d).length, d.sigla).toBeLessThanOrEqual(60);
      expect(descricaoDisciplina(d).length, d.sigla).toBeLessThanOrEqual(155);
    }
    for (const p of PERIODOS) {
      expect(tituloPeriodo(p).length).toBeLessThanOrEqual(60);
      expect(descricaoPeriodo(p).length, `${p}º período`).toBeLessThanOrEqual(155);
    }
  });

  it('toda disciplina do acervo tem texto próprio de eixo', () => {
    for (const d of DISCIPLINAS) expect(eixoDa(d).prefixo, d.sigla).not.toBe('');
  });

  it('o FAQ nunca promete prova da Afya e diz que a plataforma é independente', () => {
    for (const d of DISCIPLINAS) {
      const faq = faqDisciplina(d);
      const provasAntigas = faq.find((f) => f.pergunta.includes('provas antigas'));
      expect(provasAntigas?.resposta).toMatch(/^Não\. O BoraMed é uma plataforma independente/);
      expect(faq.some((f) => f.pergunta.includes('discursiva'))).toBe(d.discursivas > 0);
    }
  });
});
