import { describe, expect, it } from 'vitest';
import { blocosDaAurora } from './aurora-texto.util';

const texto = (t: string) => blocosDaAurora(t).map((b) => `${b.tipo}${b.inicio}:${b.linhas.map((l) => l.map((x) => (x.forte ? `<${x.texto}>` : x.texto)).join('')).join('|')}`);

describe('blocosDaAurora', () => {
  it('separa parágrafos, listas e negrito', () => {
    expect(texto('A **febre** sobe.\n\n- um\n- **dois**\n\n1. a\n\n2. b\nFim')).toEqual(['p1:A <febre> sobe.', 'ul1:um|<dois>', 'ol1:a|b', 'p1:Fim']);
  });

  it('tira título, itálico e travessão', () => {
    expect(texto('## Resumo\nO *baço* filtra — e guarda.')).toEqual(['p1:Resumo', 'p1:O baço filtra, e guarda.']);
  });

  it('lista numerada interrompida continua a contagem', () => {
    expect(texto('1. a\n- x\n2. b')).toEqual(['ol1:a', 'ul1:x', 'ol2:b']);
  });

  it('imagem, link e HTML ficam como texto', () => {
    const cru = '![x](https://mal.test/?d=1) <img src=x onerror=alert(1)>';
    expect(texto(cru)).toEqual([`p1:${cru}`]);
  });

  it('negrito ainda chegando não quebra', () => {
    expect(texto('A **feb')).toEqual(['p1:A **feb']);
    expect(blocosDaAurora('')).toEqual([]);
  });
});
