import { describe, expect, it } from 'vitest';
import { deveFechar, projetar, velocidadeFinal } from './puxador-sheet.directive';

describe('puxador do sheet', () => {
  it('projeta a inércia na mesma direção da velocidade', () => {
    expect(projetar(0)).toBe(0);
    expect(projetar(1000)).toBeCloseTo(499, 0);
    expect(projetar(-1000)).toBeCloseTo(-499, 0);
  });

  it('fecha arrastando além da metade, mesmo devagar', () => {
    expect(deveFechar(260, 0, 500)).toBe(true);
    expect(deveFechar(200, 0, 500)).toBe(false);
    expect(deveFechar(80, 200, 460)).toBe(false);
  });

  it('fecha com um peteleco curto e rápido para baixo', () => {
    expect(deveFechar(70, 1200, 460)).toBe(true);
  });

  it('volta se o dedo inverteu para cima no fim', () => {
    expect(deveFechar(240, -800, 500)).toBe(false);
  });
});

describe('velocidadeFinal', () => {
  it('usa só os últimos 100ms', () => {
    const amostras = [
      { pos: 0, t: 0 },
      { pos: 100, t: 400 },
      { pos: 150, t: 450 },
    ];
    expect(velocidadeFinal(amostras, 200, 500)).toBeCloseTo(1000, 0);
  });

  it('dedo parado antes de soltar = velocidade zero', () => {
    const amostras = [
      { pos: 0, t: 0 },
      { pos: 150, t: 200 },
    ];
    expect(velocidadeFinal(amostras, 150, 450)).toBe(0);
  });
});
