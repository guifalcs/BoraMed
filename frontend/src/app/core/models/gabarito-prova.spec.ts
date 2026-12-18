import { arteTipoProva } from './gabarito-prova';

describe('arteTipoProva', () => {
  it('acha a arte sem depender de caixa ou espaços, e devolve null para tipo sem arte', () => {
    expect(arteTipoProva(' Integradora ')).toBe('/gabaritos/tipos/integradora.webp');
    expect(arteTipoProva('n1')).toBe('/gabaritos/tipos/n1.webp');
    expect(arteTipoProva('OSCE')).toBeNull();
  });
});
