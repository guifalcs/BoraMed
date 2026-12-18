import { test, expect, type Page } from '@playwright/test';
import { setupTierMocks, setupAndNavigate, type TierMockOptions } from './fixtures/tier.fixture';
import { ConectarIaPage } from './pages/conectar-ia.page';

// E2E de "Conecte sua IA" (MCP do aluno). Projeto `mocked`: rede 100% interceptada,
// sessão via cookie base64- (ver fixtures/tier.fixture.ts).
//
// Exige um build com `environment.mcpAluno = true` (environment.local.ts em dev; o
// environment.e2e.ts segue com a flag desligada). Com ela desligada o cartão não existe
// e os testes falham de propósito: a flag fechada é coberta pelos unit specs.
//   E2E_BASE_URL=http://localhost:4230 npx playwright test conectar-ia --project=mocked

test.use({ storageState: { cookies: [], origins: [] } });

const grant = (id: string, nome: string) => ({
  client: { id, name: nome, uri: '', logo_uri: '' },
  scopes: ['openid'],
  granted_at: new Date().toISOString(),
});

interface Mocks {
  usado?: number;
  grants?: ReturnType<typeof grant>[];
  /** Coleta o body dos DELETE de grants (revogação). */
  revogacoes?: string[];
}

/** Rotas específicas da tela: cota do dia (RPC) e conexões OAuth (Auth). */
function mocksDaPagina({ usado = 36, grants = [], revogacoes }: Mocks = {}): NonNullable<TierMockOptions['extraRoutes']> {
  return async (page: Page) => {
    await page.route('**/rest/v1/rpc/mcp_aluno_uso_hoje**', (route) => {
      void route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ usado, limite: 200 }) });
    });
    await page.route('**/auth/v1/user/oauth/grants**', (route) => {
      const req = route.request();
      if (req.method() === 'DELETE') {
        revogacoes?.push(req.url());
        grants.length = 0; // a lista seguinte já vem sem o grant revogado
        void route.fulfill({ status: 204, body: '' });
        return;
      }
      void route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(grants) });
    });
  };
}

test.describe('Conecte sua IA: plano Avançado', () => {
  test('o cartão da sidebar leva à página com hero, pedido copiável, uso e conexões vazias', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const ia = new ConectarIaPage(page);
    await setupTierMocks(page, '/dashboard', { nivel: 'avancado', extraRoutes: mocksDaPagina({ usado: 36 }) });

    await expect(ia.cartaoLink).toBeVisible({ timeout: 10_000 });
    await expect(ia.cartaoBloqueado).toHaveCount(0);
    await ia.cartaoLink.click();

    await expect(page).toHaveURL(/\/dashboard\/conectar-ia$/, { timeout: 10_000 });
    await expect(ia.titulo).toBeVisible();
    await expect(ia.hero).toBeVisible();
    await expect(ia.usoHoje).toContainText('36');
    await expect(ia.usoHoje).toContainText('de 200');
    await expect(ia.conexoesAtivas).toContainText('0');
    await expect(ia.conexoesAutorizadas).toContainText('Nenhuma IA conectada ainda');

    await ia.copiarPedido.click();
    await expect(ia.copiarPedido).toContainText('Copiado');
    expect(await ia.textoCopiado()).toContain('/functions/v1/boramed-mcp-aluno');
  });

  test('"Copiar só o endereço" copia apenas a URL do servidor', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const ia = new ConectarIaPage(page);
    await setupAndNavigate(page, '/dashboard/conectar-ia', { nivel: 'avancado', extraRoutes: mocksDaPagina() });

    await expect(ia.hero).toBeVisible({ timeout: 10_000 });
    await ia.copiarEndereco.click();

    const copiado = await ia.textoCopiado();
    expect(copiado).toMatch(/^https?:\/\/\S+\/functions\/v1\/boramed-mcp-aluno$/);
  });

  test('lista a conexão autorizada e revoga depois da confirmação', async ({ page }) => {
    const revogacoes: string[] = [];
    const ia = new ConectarIaPage(page);
    await setupAndNavigate(page, '/dashboard/conectar-ia', {
      nivel: 'avancado',
      extraRoutes: mocksDaPagina({ grants: [grant('client-claude', 'Claude')], revogacoes }),
    });

    await expect(ia.conexoesAutorizadas).toContainText('Claude', { timeout: 10_000 });
    await expect(ia.conexoesAtivas).toContainText('1');

    await ia.revogarAcesso.click();
    const dialogo = page.getByRole('dialog', { name: 'Revogar acesso?' });
    await expect(dialogo).toBeVisible();
    await dialogo.getByRole('button', { name: 'Revogar acesso' }).click();

    await expect(ia.conexoesAutorizadas).toContainText('Nenhuma IA conectada ainda', { timeout: 10_000 });
    expect(revogacoes).toHaveLength(1);
  });
});

test.describe('Conecte sua IA: sem o plano Avançado', () => {
  for (const nivel of ['essencial', 'gratuito'] as const) {
    test(`${nivel}: o cartão vira botão com selo do plano e o clique abre o paywall`, async ({ page }) => {
      const ia = new ConectarIaPage(page);
      await setupTierMocks(page, '/dashboard', { nivel });

      await expect(ia.cartaoBloqueado).toBeVisible({ timeout: 10_000 });
      await expect(ia.cartaoBloqueado).toContainText('Avançado');
      await expect(ia.cartaoLink).toHaveCount(0);

      await ia.cartaoBloqueado.click();

      const dialogo = page.getByRole('dialog', { name: /Conecte sua IA/ });
      await expect(dialogo).toBeVisible({ timeout: 5_000 });
      await expect(dialogo).toContainText('Incluso no plano Avançado.');
      await expect(page).toHaveURL(/\/dashboard$/);
    });
  }

  test('essencial: acessar a URL direto redireciona para /planos?origem=conectar-ia', async ({ page }) => {
    await setupAndNavigate(page, '/dashboard/conectar-ia', { nivel: 'essencial' });

    await expect(page).toHaveURL(/\/planos\?origem=conectar-ia/, { timeout: 10_000 });
    await expect(page.getByRole('heading', { name: 'Conecte sua IA no plano Avançado' })).toBeVisible();
  });
});
