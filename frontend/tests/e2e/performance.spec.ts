import { expect, test } from '@playwright/test';
import { setupTierMocks } from './fixtures/tier.fixture';

test.use({ storageState: { cookies: [], origins: [] } });

test('landing móvel carrega só as fontes e imagens da primeira tela', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const recursos: string[] = [];
  page.on('request', (request) => recursos.push(request.url()));
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(
    recursos.some((url) =>
      /fonts\.(googleapis|gstatic)\.com|\/fonts\/inter-|\/rest\/v1\//.test(url),
    ),
  ).toBe(false);
  expect(recursos.some((url) => /\/landing-page\/logo(-192)?\.webp/.test(url))).toBe(false);
  expect(recursos.some((url) => url.includes('/landing-page/mascara-provas.webp'))).toBe(false);
  expect(recursos.filter((url) => /\/gravura-.*-190\.webp$/.test(url))).toHaveLength(2);
  expect(await page.evaluate(() => document.fonts.check('800 44px Gabarito'))).toBe(true);
});

test('painel consulta cada fila uma vez e só busca o suporte em uso', async ({ page }) => {
  const chamadas: string[] = [];
  page.on('request', (request) => {
    const caminho = new URL(request.url()).pathname;
    if (caminho.startsWith('/rest/v1/')) chamadas.push(caminho.split('/').pop()!);
  });
  const total = (nome: string) => chamadas.filter((chamada) => chamada === nome).length;
  await setupTierMocks(page, '/dashboard', {
    nivel: 'avancado',
    extraRoutes: async (p) => {
      await p.route('**/rpc/buscar_meus_tickets', (route) =>
        route.fulfill({
          json: ['A', 'B'].map((id) => ({
            id,
            titulo: 'Chamado ' + id,
            status: 'aberto',
            categoria: 'outro',
            criado_em: '2026-12-01',
          })),
        }),
      );
      await p.route('**/rpc/buscar_mensagens_ticket', (route) =>
        route.fulfill({
          json: [
            { id: 'msg', mensagem: 'Resposta do suporte', criado_em: '2026-12-02', is_admin: true },
          ],
        }),
      );
      await p.route('**/rpc/buscar_faq', (route) =>
        route.fulfill({
          json: [{ id: 'faq', pergunta: 'Qual é a dúvida?', resposta: 'Exemplo' }],
        }),
      );
    },
  });
  const abrir = page.getByRole('button', { name: 'Abrir suporte' });
  await expect(abrir).toBeVisible();
  await page.waitForLoadState('networkidle');
  for (const nome of [
    'profiles',
    'buscar_notificacoes',
    'notificacoes',
    'buscar_avisos_pendentes',
    'buscar_pesquisas_pendentes',
    'ultimo_gabarito_publicado_em',
  ]) {
    expect(total(nome), nome).toBe(1);
  }
  expect(total('buscar_faq') + total('buscar_meus_tickets')).toBe(0);

  await abrir.focus();
  await page.keyboard.press('Enter');
  const painel = page.getByRole('dialog', { name: 'Suporte' });
  await painel.getByRole('button', { name: 'Minhas solicitações' }).click();
  const chamado = painel.getByRole('button', { name: /Chamado A/ });
  await expect(chamado).toBeVisible();
  expect(total('buscar_faq') + total('buscar_mensagens_ticket')).toBe(0);
  await chamado.click();
  await expect(painel.getByText('Resposta do suporte')).toBeVisible();
  await chamado.click();
  await chamado.click();
  expect(total('buscar_mensagens_ticket')).toBe(1);
  expect(total('buscar_anexos_ticket')).toBe(1);
  await painel.getByRole('button', { name: 'FAQ' }).click();
  await expect(painel.getByText('Qual é a dúvida?')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(painel).toBeHidden();
});

test('perfil incompleto bloqueia o painel até a conclusão do formulário', async ({ page }) => {
  await setupTierMocks(page, '/dashboard', {
    extraRoutes: async (p) => {
      await p.route('**/rest/v1/profiles**', (route) =>
        route.fulfill({
          json: {
            id: 'user-test-tier',
            nome_completo: 'Teste',
            papel: 'aluno',
            faculdade_unidade: 'ipatinga_mg',
            periodo: route.request().method() === 'PATCH' ? 2 : null,
          },
        }),
      );
    },
  });
  const painel = page.locator('.shell');
  await expect(painel).toHaveJSProperty('inert', true);
  const dialog = page.getByRole('dialog', { name: 'Complete seus dados' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Continuar' }).click();
  await expect(dialog.locator('.ui-field__error')).toBeVisible();
  await dialog.getByRole('button', { name: 'Período' }).click();
  await page.getByRole('option', { name: '2º período', exact: true }).click();
  await dialog.getByRole('button', { name: 'Continuar' }).click();
  await expect(dialog).toBeHidden();
  await expect(painel).toHaveJSProperty('inert', false);
});
