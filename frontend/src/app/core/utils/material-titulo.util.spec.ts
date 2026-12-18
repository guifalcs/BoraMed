import { partesDoTitulo } from './material-titulo.util';

describe('partesDoTitulo', () => {
  it('separa sigla, número e título', () => {
    expect(partesDoTitulo('APG 5 · Potencial de Ação, Condução Elétrica')).toEqual({
      sigla: 'APG',
      numero: '5',
      titulo: 'Potencial de Ação, Condução Elétrica',
    });
    expect(partesDoTitulo('APG 29-30 · Anabolismo e Catabolismo').numero).toBe('29-30');
  });

  it('devolve o título inteiro fora do padrão', () => {
    expect(partesDoTitulo('Guia de lâminas do coração')).toEqual({
      sigla: null,
      numero: null,
      titulo: 'Guia de lâminas do coração',
    });
  });
});
