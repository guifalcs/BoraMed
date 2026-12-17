import { describe, expect, it } from 'vitest';

import { recursosNoPeriodo } from './landing-para-quem.component';

describe('recursosNoPeriodo', () => {
  const prontos = (periodo: number) => recursosNoPeriodo(periodo).filter((r) => r.tem).length;

  it('no 1º e no 2º período tudo já existe', () => {
    expect(prontos(1)).toBe(5);
    expect(prontos(2)).toBe(5);
  });

  it('do 3º ao 8º ficam de fora só os recursos que param no 2º, com o motivo', () => {
    expect(prontos(3)).toBe(3);
    expect(prontos(8)).toBe(3);
    expect(
      recursosNoPeriodo(5)
        .filter((r) => !r.tem)
        .map((r) => r.rotulo),
    ).toEqual(['Em produção', 'Em breve']);
  });

  it('do 9º ao 12º sobra o gabarito extraoficial', () => {
    expect(
      recursosNoPeriodo(9)
        .filter((r) => r.tem)
        .map((r) => r.nome),
    ).toEqual(['Gabarito extraoficial no dia da prova']);
    expect(prontos(12)).toBe(1);
  });
});
