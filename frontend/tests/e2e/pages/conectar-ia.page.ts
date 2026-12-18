import { type Page, type Locator } from '@playwright/test';

/** Page object de "Conecte sua IA": cartão da sidebar + página /dashboard/conectar-ia. */
export class ConectarIaPage {
  readonly cartaoLink: Locator;
  readonly cartaoBloqueado: Locator;
  readonly titulo: Locator;
  readonly hero: Locator;
  readonly copiarPedido: Locator;
  readonly copiarEndereco: Locator;
  readonly usoHoje: Locator;
  readonly conexoesAtivas: Locator;
  readonly conexoesAutorizadas: Locator;
  readonly revogarAcesso: Locator;

  constructor(private readonly page: Page) {
    const sidebar = page.locator('.sidebar-cartao-ia');
    this.cartaoLink = sidebar.getByRole('link', { name: /Conecte sua IA/ });
    this.cartaoBloqueado = sidebar.getByRole('button', { name: /Conecte sua IA/ });
    this.titulo = page.getByRole('heading', { name: 'Conecte sua IA', level: 1 });
    this.hero = page.getByRole('heading', { name: 'Use o BoraMed dentro da sua IA' });
    this.copiarPedido = page.getByRole('button', { name: /Copiar pedido|Copiado/ });
    this.copiarEndereco = page.getByRole('button', { name: /Copiar só o endereço/ });
    this.usoHoje = page.locator('section[aria-labelledby="uso-titulo"]');
    this.conexoesAtivas = page.locator('section[aria-labelledby="ativas-titulo"]');
    this.conexoesAutorizadas = page.locator('section[aria-labelledby="conexoes-titulo"]');
    this.revogarAcesso = this.conexoesAutorizadas.getByRole('button', { name: 'Revogar acesso' });
  }

  /** Texto atual da área de transferência do navegador (precisa da permissão clipboard-read). */
  async textoCopiado(): Promise<string> {
    return this.page.evaluate(() => navigator.clipboard.readText());
  }
}
