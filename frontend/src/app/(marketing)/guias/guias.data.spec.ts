import { describe, expect, it } from 'vitest';

import { GUIAS, getGuiaBySlug } from './guias.data';

describe('guias.data', () => {
  it('slugs únicos e cada guia acha pelo próprio slug', () => {
    expect(new Set(GUIAS.map((g) => g.slug)).size).toBe(GUIAS.length);
    for (const g of GUIAS) expect(getGuiaBySlug(g.slug)).toBe(g);
  });

  it('título até 60 caracteres e descrição até 155', () => {
    for (const g of GUIAS) {
      expect(g.metaTitle.length, g.slug).toBeLessThanOrEqual(60);
      expect(g.metaDescription.length, g.slug).toBeLessThanOrEqual(155);
    }
  });

  it('guia de provas antigas diz que o BoraMed não tem provas da Afya', () => {
    const g = getGuiaBySlug('provas-antigas-afya');
    expect(g?.metaTitle).toMatch(/Provas antigas Afya/);
    expect(g?.faq.find((f) => f.question.includes('provas antigas'))?.answer).toMatch(/^Não\. O BoraMed é uma plataforma independente/);
  });
});
