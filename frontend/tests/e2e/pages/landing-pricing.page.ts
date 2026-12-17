import { type Page, type Locator } from '@playwright/test';

type Plano = 'gratis' | 'essencial' | 'avancado';

/** Page object da seção #planos da landing (marketing, sem autenticação). */
export class LandingPricingPage {
  readonly section: Locator;
  readonly toggleMensal: Locator;
  readonly toggleSemestral: Locator;
  /** Cabeçalhos das colunas da tabela: um por plano (Grátis, Essencial, Avançado). */
  readonly colunas: Locator;
  readonly featuredFlag: Locator;

  constructor(private readonly page: Page) {
    this.section = page.locator('#planos');
    const ciclo = this.section.getByRole('group', { name: 'Ciclo de pagamento' });
    this.toggleMensal = ciclo.getByRole('button', { name: 'Mensal' });
    this.toggleSemestral = ciclo.getByRole('button', { name: /Semestral/ });
    this.colunas = this.section.locator('thead th[data-c]');
    this.featuredFlag = this.section.getByText('Recomendado');
  }

  coluna(plano: Plano): Locator {
    return this.section.locator(`thead th[data-c="${plano}"]`);
  }

  /** Célula de um plano na linha cujo título começa com `linha`. */
  celula(linha: string, plano: Plano): Locator {
    return this.section
      .locator('tbody tr')
      .filter({ has: this.page.locator('th', { hasText: linha }) })
      .locator(`td[data-c="${plano}"]`);
  }

  async goto(): Promise<void> {
    await this.page.goto('/#planos');
  }
}
