import { expect, it } from 'vitest';
import { grupoDaConversa } from './grupo-da-conversa.util';

it('agrupa pelo dia do calendário, não por 24 horas', () => {
  const agora = new Date(2026, 11, 28, 0, 30);
  const em = (...d: [number, number, number, number, number]) => grupoDaConversa(new Date(...d), agora);
  expect(em(2026, 11, 28, 0, 10)).toBe('Hoje');
  expect(em(2026, 11, 27, 23, 50)).toBe('Ontem');
  expect(em(2026, 11, 21, 8, 0)).toBe('Últimos 7 dias');
  expect(em(2026, 11, 20, 23, 0)).toBe('Mais antigas');
});
