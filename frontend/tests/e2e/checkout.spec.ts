import { test, expect, type Page } from '@playwright/test';

// E2E do checkout EMBUTIDO (Payment Brick): toda a rede é mockada (projeto
// `mocked` do CI) e o SDK do Mercado Pago é stubado via page.route — o stub
// expõe os callbacks do Brick e renderiza um botão "Pagar (stub)" que dispara
// o onSubmit com o form_data configurado em window.__stubFormData.

// ─── Dados de teste ──────────────────────────────────────────────────────────

const planoMocks = [
  {
    id: 'plano-mensal-1',
    slug: 'mensal',
    nome: 'Mensal',
    descricao: 'Acesso completo. Assinatura mensal no cartão, cancele quando quiser.',
    preco_centavos: 6990,
    moeda: 'BRL',
    frequency: 1,
    frequency_type: 'months',
    recorrente: true,
    ativo: true,
    ordem: 1,
    tier: 'avancado',
  },
  // Segundo plano recorrente (slug antigo dos testes de assinatura).
  {
    id: 'plano-legado-1',
    slug: 'recorrente-legado',
    nome: 'Recorrente',
    descricao: 'Assinatura recorrente legada',
    preco_centavos: 4990,
    moeda: 'BRL',
    frequency: 1,
    frequency_type: 'months',
    recorrente: true,
    ativo: true,
    ordem: 3,
    tier: 'avancado',
  },
  {
    id: 'plano-semestral-1',
    slug: 'semestral',
    nome: 'Semestral',
    descricao: 'Melhor custo-benefício por 6 meses',
    preco_centavos: 29940,
    moeda: 'BRL',
    frequency: 6,
    frequency_type: 'months',
    recorrente: false,
    ativo: true,
    ordem: 2,
    tier: 'avancado',
  },
];

const fakeUser = {
  id: 'user-test-checkout',
  email: 'checkout@boramed.com',
  app_metadata: { provider: 'email', providers: ['email'] },
  user_metadata: { full_name: 'Usuário Checkout' },
  aud: 'authenticated',
  role: 'authenticated',
  created_at: '2024-01-01T00:00:00Z',
};

const fakeProfile = {
  id: 'user-test-checkout',
  nome_completo: 'Usuário Checkout',
  email: 'checkout@boramed.com',
  papel: 'aluno',
  avatar_url: null,
  tipo_usuario: null,
  periodo: null,
  faculdade_rede: null,
  competir_publico: false,
  criado_em: '2024-01-01T00:00:00Z',
  atualizado_em: '2024-01-01T00:00:00Z',
};

test.use({ storageState: { cookies: [], origins: [] } });

const FAKE_ACCESS_TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' +
  btoa(
    JSON.stringify({
      sub: 'user-test-checkout',
      email: 'checkout@boramed.com',
      role: 'authenticated',
      exp: 9999999999,
    }),
  ) +
  '.fake-signature';

const SUPABASE_COOKIE_NAME = 'sb-127-auth-token';
const FAR_FUTURE_EXPIRES_AT = 4070908800;

const fakeSession = {
  access_token: FAKE_ACCESS_TOKEN,
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: FAR_FUTURE_EXPIRES_AT,
  refresh_token: 'fake-refresh-token',
  user: fakeUser,
};

const FAKE_COOKIE_VALUE = `base64-${Buffer.from(JSON.stringify(fakeSession), 'utf8').toString('base64url')}`;

// ─── Stub do SDK do Mercado Pago ─────────────────────────────────────────────

/**
 * Shim do sdk.mercadopago.com/js/v2: implementa MercadoPago().bricks().create
 * para os bricks `payment` e `statusScreen`. O brick `payment` renderiza um
 * botão data-testid="stub-pagar" que chama o onSubmit real do componente com
 * window.__stubFormData; o `statusScreen` renderiza data-testid="stub-status-screen".
 */
const SDK_STUB = `
window.__brickSettings = {};
window.MercadoPago = class {
  constructor(publicKey, opts) { this.publicKey = publicKey; }
  bricks() {
    return {
      create: async (brick, containerId, settings) => {
        window.__brickSettings[brick] = settings;
        const el = document.getElementById(containerId);
        // Montar substitui o conteúdo do container (como o Brick real faz no
        // unmount/remount — ex.: ao aplicar um cupom e remontar com novo valor).
        if (el) el.innerHTML = '';
        if (brick === 'payment' && el) {
          const btn = document.createElement('button');
          btn.textContent = 'Pagar (stub)';
          btn.setAttribute('data-testid', 'stub-pagar');
          btn.onclick = () => {
            const data = window.__stubFormData || {
              selectedPaymentMethod: 'credit_card',
              formData: {
                token: 'tok-stub',
                payment_method_id: 'master',
                installments: 1,
                payer: { email: 'checkout@boramed.com' },
              },
            };
            Promise.resolve(settings.callbacks.onSubmit(data)).catch(() => {});
          };
          el.appendChild(btn);
        }
        if (brick === 'statusScreen' && el) {
          const div = document.createElement('div');
          div.setAttribute('data-testid', 'stub-status-screen');
          div.textContent = 'Challenge 3DS (stub)';
          el.appendChild(div);
          // creq 'falha': simula o challenge que não abre (o Brick chama onError).
          if (settings.initialization?.additionalInfo?.creq === 'falha') {
            settings.callbacks.onError({ message: 'Failed to get payment data' });
            return { unmount: () => {} };
          }
        }
        if (settings.callbacks && settings.callbacks.onReady) settings.callbacks.onReady();
        return { unmount: () => {} };
      },
    };
  }
};
`;

// ─── Setup ───────────────────────────────────────────────────────────────────

interface SetupOpts {
  temAcesso?: boolean;
  sdkFalha?: boolean;
  intencao?: () => Record<string, unknown> | null;
  extraRoutes?: (page: Page) => Promise<void>;
}

async function setupCheckout(page: Page, targetUrl: string, opts: SetupOpts = {}): Promise<void> {
  await page.context().addCookies([
    {
      name: SUPABASE_COOKIE_NAME,
      value: FAKE_COOKIE_VALUE,
      domain: 'localhost',
      path: '/',
      httpOnly: false,
      secure: false,
      sameSite: 'Lax',
    },
  ]);

  // Fallback genérico do PostgREST (registrado primeiro = menor prioridade).
  await page.route('**/rest/v1/**', (route) => {
    void route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });

  await page.route('**/auth/v1/user', (route) => {
    void route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fakeUser) });
  });
  await page.route('**/auth/v1/token**', (route) => {
    void route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...fakeSession }),
    });
  });
  await page.route('**/rest/v1/profiles**', (route) => {
    void route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fakeProfile) });
  });
  await page.route('**/rest/v1/rpc/tem_assinatura_ativa**', (route) => {
    void route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(opts.temAcesso ?? false),
    });
  });
  await page.route('**/rest/v1/plano**', (route) => {
    void route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(planoMocks) });
  });
  await page.route('**/rest/v1/pagamento_intencao**', (route) => {
    const intencao = opts.intencao?.() ?? null;
    void route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(intencao),
    });
  });
  await page.route('**/realtime/v1/**', (route) => void route.abort());

  // SDK do Mercado Pago: stub ou falha de carregamento.
  await page.route('https://sdk.mercadopago.com/js/v2', (route) => {
    if (opts.sdkFalha) {
      void route.abort();
    } else {
      void route.fulfill({ status: 200, contentType: 'application/javascript', body: SDK_STUB });
    }
  });

  if (opts.extraRoutes) await opts.extraRoutes(page);

  await page.goto(targetUrl);
}

/** Define o form_data que o stub entregará ao onSubmit do Brick. */
async function setStubFormData(page: Page, formData: Record<string, unknown>): Promise<void> {
  await page.evaluate((fd) => {
    (window as unknown as Record<string, unknown>)['__stubFormData'] = fd;
  }, formData);
}

const intencaoBase = {
  id: 'int-e2e-1',
  user_id: 'user-test-checkout',
  plano_id: 'plano-semestral-1',
  tipo: 'acesso_unico',
  mp_payment_id: '999',
  valor_centavos: 29940,
  metodo: 'master',
  parcelas: 3,
  status: 'pendente',
  status_detail: null,
  expira_em: null,
  criado_em: '2026-07-03T12:00:00.000Z',
};

// ─── Testes ──────────────────────────────────────────────────────────────────

test.describe('Checkout embutido (/checkout/:plano)', () => {
  test('monta o Payment Brick com o resumo e preço do plano', async ({ page }) => {
    await setupCheckout(page, '/checkout/semestral');

    await expect(page.getByRole('heading', { name: 'Plano Semestral' })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('R$ 299,40')).toBeVisible();
    await expect(page.getByTestId('stub-pagar')).toBeVisible({ timeout: 10_000 });
  });

  test('aplica cupom (20% off) e envia o código no pagamento', async ({ page }) => {
    await setupCheckout(page, '/checkout/semestral', {
      extraRoutes: async (p) => {
        await p.route('**/rest/v1/rpc/validar_cupom**', (route) => {
          void route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify([
              {
                valido: true,
                motivo: 'ok',
                cupom_id: 'cup-calouro',
                valor_original_centavos: 29940,
                desconto_centavos: 5988,
                valor_final_centavos: 23952,
              },
            ]),
          });
        });
        await p.route('**/functions/v1/mp-processar-pagamento**', (route) => {
          void route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              intencao_id: 'int-cup-1',
              payment_id: '123',
              status: 'approved',
              status_detail: 'accredited',
            }),
          });
        });
      },
    });

    await expect(page.getByRole('heading', { name: 'Plano Semestral' })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('R$ 299,40')).toBeVisible();

    // Aplica o cupom → preço com desconto e confirmação visível.
    await page.getByTestId('cupom-input').fill('calouro20');
    await page.getByTestId('cupom-aplicar').click();
    await expect(page.getByText('Cupom CALOURO20 aplicado')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('R$ 239,52')).toBeVisible();

    // Paga e confere que o código (normalizado) foi enviado à edge.
    await setStubFormData(page, {
      selectedPaymentMethod: 'credit_card',
      formData: {
        token: 'tok-stub',
        payment_method_id: 'master',
        installments: 1,
        payer: { email: 'checkout@boramed.com' },
      },
    });
    const reqPromise = page.waitForRequest('**/functions/v1/mp-processar-pagamento**');
    await page.getByTestId('stub-pagar').click();
    const req = await reqPromise;
    expect((req.postDataJSON() as Record<string, unknown>)?.['cupom_codigo']).toBe('CALOURO20');
  });

  test('cupom inválido exibe erro e mantém o preço cheio', async ({ page }) => {
    await setupCheckout(page, '/checkout/semestral', {
      extraRoutes: async (p) => {
        await p.route('**/rest/v1/rpc/validar_cupom**', (route) => {
          void route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify([
              {
                valido: false,
                motivo: 'expirado',
                cupom_id: 'cup-calouro',
                valor_original_centavos: 29940,
                desconto_centavos: 0,
                valor_final_centavos: 29940,
              },
            ]),
          });
        });
      },
    });

    await expect(page.getByRole('heading', { name: 'Plano Semestral' })).toBeVisible({ timeout: 10_000 });
    await page.getByTestId('cupom-input').fill('CALOURO20');
    await page.getByTestId('cupom-aplicar').click();
    await expect(page.getByTestId('cupom-erro')).toContainText('expirou');
    await expect(page.getByText('R$ 299,40')).toBeVisible();
    await expect(page.getByText('Cupom CALOURO20 aplicado')).toHaveCount(0);
  });

  test('usuário com acesso ativo é redirecionado ao dashboard sem checkout', async ({ page }) => {
    await setupCheckout(page, '/checkout/semestral', { temAcesso: true });
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10_000 });
  });

  test('plano inexistente volta para /planos', async ({ page }) => {
    await setupCheckout(page, '/checkout/nao-existe');
    await expect(page).toHaveURL(/\/planos/, { timeout: 10_000 });
  });

  test('SDK do MP não carrega → mensagem de fallback com "Tentar novamente"', async ({ page }) => {
    await setupCheckout(page, '/checkout/semestral', { sdkFalha: true });

    await expect(
      page.getByText(/Não foi possível carregar o pagamento seguro/i),
    ).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: /Tentar novamente/i })).toBeVisible();
  });

  test('pagamento aprovado → tela de sucesso → dashboard', async ({ page }) => {
    // O guard inicial do checkout usa o MESMO RPC tem_assinatura_ativa que a
    // confirmação pós-aprovação — o flag só vira true depois do pagamento,
    // simulando o acesso concedido pelo sync/webhook.
    let acessoLiberado = false;
    await setupCheckout(page, '/checkout/semestral', {
      intencao: () => ({ ...intencaoBase, status: 'aprovada', status_detail: 'accredited' }),
      extraRoutes: async (p) => {
        await p.route('**/functions/v1/mp-processar-pagamento**', (route) => {
          acessoLiberado = true;
          void route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              intencao_id: 'int-e2e-1',
              payment_id: '999',
              status: 'approved',
              status_detail: 'accredited',
            }),
          });
        });
        await p.route('**/rest/v1/rpc/tem_assinatura_ativa**', (route) => {
          void route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(acessoLiberado),
          });
        });
      },
    });

    await expect(page.getByTestId('stub-pagar')).toBeVisible({ timeout: 10_000 });
    await page.getByTestId('stub-pagar').click();

    await expect(page).toHaveURL(/\/checkout\/status\/int-e2e-1/, { timeout: 10_000 });
    await expect(page.getByTestId('status-aprovado')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole('heading', { name: /Pagamento aprovado/i })).toBeVisible();

    await expect(page.getByTestId('ir-dashboard')).toBeVisible({ timeout: 20_000 });
    await page.getByTestId('ir-dashboard').click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15_000 });
  });

  test('cartão recusado (insufficient_amount) → banner específico e retry no próprio checkout', async ({ page }) => {
    await setupCheckout(page, '/checkout/semestral', {
      extraRoutes: async (p) => {
        await p.route('**/functions/v1/mp-processar-pagamento**', (route) => {
          void route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              intencao_id: 'int-e2e-1',
              payment_id: '999',
              status: 'rejected',
              status_detail: 'cc_rejected_insufficient_amount',
            }),
          });
        });
      },
    });

    await expect(page.getByTestId('stub-pagar')).toBeVisible({ timeout: 10_000 });
    await page.getByTestId('stub-pagar').click();

    const banner = page.getByTestId('checkout-recusa');
    await expect(banner).toBeVisible({ timeout: 10_000 });
    await expect(banner).toContainText('Saldo ou limite insuficiente');
    await expect(banner).toContainText(/Pix/);
    // Saídas: Pix em 1 clique e, por ser falta de limite no semestral, os mensais.
    await expect(page.getByTestId('pagar-com-pix')).toBeVisible();
    await expect(page.getByTestId('ver-planos-mensais')).toContainText('R$ 49,90');
    // Permanece no checkout, com o Brick disponível para nova tentativa.
    await expect(page).toHaveURL(/\/checkout\/semestral/);
    await expect(page.getByTestId('stub-pagar')).toBeVisible();

    await page.getByTestId('ver-planos-mensais').click();
    await expect(page).toHaveURL(/\/planos\?ciclo=mensal/, { timeout: 10_000 });
  });

  test('antifraude (high_risk) → "Pagar com Pix" gera o Pix em 1 clique, sem token de cartão', async ({ page }) => {
    const expiraEm = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const corpos: Array<Record<string, unknown>> = [];
    await setupCheckout(page, '/checkout/semestral', {
      intencao: () => ({
        ...intencaoBase,
        id: 'int-pix-1',
        metodo: 'pix',
        parcelas: null,
        status: 'pendente',
        status_detail: 'pending_waiting_transfer',
        expira_em: expiraEm,
      }),
      extraRoutes: async (p) => {
        await p.route('**/functions/v1/mp-processar-pagamento**', (route) => {
          const body = route.request().postDataJSON() as Record<string, unknown>;
          corpos.push(body);
          const formData = body['form_data'] as Record<string, unknown>;
          const pix = formData['payment_method_id'] === 'pix';
          void route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(
              pix
                ? {
                    intencao_id: 'int-pix-1',
                    payment_id: '1001',
                    status: 'pending',
                    status_detail: 'pending_waiting_transfer',
                    pix: {
                      qr_code: 'PIX-1-CLIQUE',
                      qr_code_base64: Buffer.from('fake-png').toString('base64'),
                      ticket_url: null,
                      expira_em: expiraEm,
                    },
                  }
                : {
                    intencao_id: 'int-card-1',
                    payment_id: '1000',
                    status: 'rejected',
                    status_detail: 'cc_rejected_high_risk',
                  },
            ),
          });
        });
      },
    });

    await expect(page.getByTestId('stub-pagar')).toBeVisible({ timeout: 10_000 });
    await page.getByTestId('stub-pagar').click();

    const banner = page.getByTestId('checkout-recusa');
    await expect(banner).toContainText('Recusado pela análise de segurança', { timeout: 10_000 });
    // Não é falta de limite: não sugere o mensal.
    await expect(page.getByTestId('ver-planos-mensais')).toHaveCount(0);

    await page.getByTestId('pagar-com-pix').click();
    await expect(page).toHaveURL(/\/checkout\/status\/int-pix-1/, { timeout: 10_000 });
    await expect(page.getByRole('heading', { name: /Pague com Pix/i })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('pix-qr')).toBeVisible();

    expect(corpos).toHaveLength(2);
    const fdPix = corpos[1]['form_data'] as Record<string, unknown>;
    expect(fdPix['payment_method_id']).toBe('pix');
    expect(fdPix['token']).toBeUndefined();
    expect(corpos[1]['attempt_id']).not.toBe(corpos[0]['attempt_id']);
  });

  test('429 no cartão (teto anti card testing) → mensagem clara e saída pelo Pix', async ({ page }) => {
    await setupCheckout(page, '/checkout/semestral', {
      extraRoutes: async (p) => {
        await p.route('**/functions/v1/mp-processar-pagamento**', (route) => {
          void route.fulfill({
            status: 429,
            contentType: 'application/json',
            body: JSON.stringify({
              error:
                'Muitas tentativas com cartão em pouco tempo. Por segurança, aguarde 15 minutos para tentar de novo com cartão, ou pague com Pix agora: a aprovação é na hora.',
            }),
          });
        });
      },
    });

    await expect(page.getByTestId('stub-pagar')).toBeVisible({ timeout: 10_000 });
    await page.getByTestId('stub-pagar').click();

    const banner = page.getByTestId('checkout-recusa');
    await expect(banner).toContainText('Muitas tentativas com cartão', { timeout: 10_000 });
    await expect(banner).toContainText('15 minutos');
    await expect(page.getByTestId('pagar-com-pix')).toBeVisible();
  });

  test('erro técnico da edge nunca aparece cru (401 do gateway → sessão expirada)', async ({ page }) => {
    await setupCheckout(page, '/checkout/semestral', {
      extraRoutes: async (p) => {
        await p.route('**/functions/v1/mp-processar-pagamento**', (route) => {
          void route.fulfill({
            status: 401,
            contentType: 'application/json',
            body: JSON.stringify({ code: 401, message: 'Invalid JWT' }),
          });
        });
      },
    });

    await expect(page.getByTestId('stub-pagar')).toBeVisible({ timeout: 10_000 });
    await page.getByTestId('stub-pagar').click();

    const banner = page.getByTestId('checkout-recusa');
    await expect(banner).toContainText(/sessão expirou/i, { timeout: 10_000 });
    await expect(banner).not.toContainText('Invalid JWT');
    // Não é recusa do cartão: nada de Pix aqui.
    await expect(page.getByTestId('pagar-com-pix')).toHaveCount(0);
  });

  test('cupom aplicado sobrevive ao reload (ida e volta da tela de status)', async ({ page }) => {
    await setupCheckout(page, '/checkout/semestral', {
      extraRoutes: async (p) => {
        await p.route('**/rest/v1/rpc/validar_cupom**', (route) => {
          void route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify([
              {
                valido: true,
                motivo: 'ok',
                cupom_id: 'cup-calouro',
                valor_original_centavos: 29940,
                desconto_centavos: 5988,
                valor_final_centavos: 23952,
              },
            ]),
          });
        });
      },
    });

    await expect(page.getByRole('heading', { name: 'Plano Semestral' })).toBeVisible({ timeout: 10_000 });
    await page.getByTestId('cupom-input').fill('calouro20');
    await page.getByTestId('cupom-aplicar').click();
    await expect(page.getByText('Cupom CALOURO20 aplicado')).toBeVisible({ timeout: 10_000 });

    await page.reload();
    await expect(page.getByText('Cupom CALOURO20 aplicado')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('R$ 239,52')).toBeVisible();
    // O Brick já monta com o valor com desconto.
    const amount = await page.evaluate(
      () =>
        (window as unknown as Record<string, Record<string, { initialization?: { amount?: number } }>>)
          ['__brickSettings']['payment']?.initialization?.amount,
    );
    expect(amount).toBeCloseTo(239.52, 2);
  });

  test('cartão anterior ainda em análise → aviso para não pagar de novo (evita cobrança dupla)', async ({ page }) => {
    await setupCheckout(page, '/checkout/semestral', {
      intencao: () => ({
        ...intencaoBase,
        id: 'int-analise-1',
        status: 'pendente',
        status_detail: 'pending_review_manual',
        criado_em: new Date(Date.now() - 30 * 1000).toISOString(),
      }),
    });

    const aviso = page.getByTestId('checkout-pendente');
    await expect(aviso).toBeVisible({ timeout: 10_000 });
    await expect(aviso).toContainText('em análise');
    await expect(aviso).toContainText('cobrado duas vezes');
    await page.getByTestId('checkout-pendente-link').click();
    await expect(page).toHaveURL(/\/checkout\/status\/int-analise-1/, { timeout: 10_000 });
  });

  test('falha de rede na edge → mensagem genérica sem sair do checkout', async ({ page }) => {
    await setupCheckout(page, '/checkout/semestral', {
      extraRoutes: async (p) => {
        await p.route('**/functions/v1/mp-processar-pagamento**', (route) => void route.abort());
      },
    });

    await expect(page.getByTestId('stub-pagar')).toBeVisible({ timeout: 10_000 });
    await page.getByTestId('stub-pagar').click();

    const banner = page.getByTestId('checkout-recusa');
    await expect(banner).toBeVisible({ timeout: 10_000 });
    await expect(banner).toContainText(/Não foi possível processar/i);
    await expect(page).toHaveURL(/\/checkout\/semestral/);
  });

  test('Pix: QR + copia-e-cola + countdown; polling libera ao aprovar', async ({ page }) => {
    const expiraEm = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    let consultas = 0;
    await setupCheckout(page, '/checkout/semestral', {
      // 1ª leitura: pendente; a partir da 3ª: aprovada (simula o webhook).
      intencao: () => {
        consultas += 1;
        return {
          ...intencaoBase,
          metodo: 'pix',
          parcelas: null,
          status: consultas >= 3 ? 'aprovada' : 'pendente',
          expira_em: expiraEm,
        };
      },
      extraRoutes: async (p) => {
        await p.route('**/functions/v1/mp-processar-pagamento**', (route) => {
          void route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              intencao_id: 'int-e2e-1',
              payment_id: '999',
              status: 'pending',
              status_detail: 'pending_waiting_transfer',
              pix: {
                qr_code: 'PIX-COPIA-E-COLA-STUB',
                qr_code_base64: Buffer.from('fake-png').toString('base64'),
                ticket_url: 'https://mp.com/pix/1',
                expira_em: expiraEm,
              },
            }),
          });
        });
      },
    });

    await expect(page.getByTestId('stub-pagar')).toBeVisible({ timeout: 10_000 });
    await setStubFormData(page, {
      selectedPaymentMethod: 'bank_transfer',
      formData: { payment_method_id: 'pix', payer: { email: 'checkout@boramed.com' } },
    });
    await page.getByTestId('stub-pagar').click();

    await expect(page).toHaveURL(/\/checkout\/status\/int-e2e-1/, { timeout: 10_000 });
    await expect(page.getByRole('heading', { name: /Pague com Pix/i })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('pix-qr')).toBeVisible();
    await expect(page.getByTestId('pix-countdown')).toContainText(/2\d:\d{2}/);
    await expect(page.getByTestId('pix-copiar')).toBeVisible();

    // Polling (3s) detecta a aprovação vinda "do webhook".
    await expect(page.getByTestId('status-aprovado')).toBeVisible({ timeout: 20_000 });
  });

  test('boleto: link para abrir + "Já paguei, verificar"', async ({ page }) => {
    const expiraEm = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
    await setupCheckout(page, '/checkout/semestral', {
      intencao: () => ({
        ...intencaoBase,
        metodo: 'bolbradesco',
        parcelas: null,
        status: 'pendente',
        status_detail: 'pending_waiting_payment',
        expira_em: expiraEm,
      }),
      extraRoutes: async (p) => {
        await p.route('**/functions/v1/mp-processar-pagamento**', (route) => {
          void route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              intencao_id: 'int-e2e-1',
              payment_id: '999',
              status: 'pending',
              status_detail: 'pending_waiting_payment',
              boleto: { url: 'https://mp.com/boleto/e2e', expira_em: expiraEm },
            }),
          });
        });
        await p.route('**/functions/v1/mp-consultar-pagamento**', (route) => {
          void route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ status: 'pending', status_detail: 'pending_waiting_payment' }),
          });
        });
      },
    });

    await expect(page.getByTestId('stub-pagar')).toBeVisible({ timeout: 10_000 });
    await setStubFormData(page, {
      selectedPaymentMethod: 'ticket',
      formData: {
        payment_method_id: 'bolbradesco',
        payer: {
          email: 'checkout@boramed.com',
          identification: { type: 'CPF', number: '12345678909' },
        },
      },
    });
    await page.getByTestId('stub-pagar').click();

    await expect(page.getByTestId('status-boleto')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('boleto-link')).toHaveAttribute('href', 'https://mp.com/boleto/e2e');
    await expect(page.getByText(/acesso será liberado automaticamente/i)).toBeVisible();

    await page.getByTestId('ja-paguei').click();
    await expect(page.getByText(/Ainda não identificamos o pagamento/i)).toBeVisible({ timeout: 10_000 });
  });

  test('3DS: challenge do banco montado no Status Screen Brick', async ({ page }) => {
    await setupCheckout(page, '/checkout/semestral', {
      intencao: () => ({
        ...intencaoBase,
        status: 'pendente',
        status_detail: 'pending_challenge',
      }),
      extraRoutes: async (p) => {
        await p.route('**/functions/v1/mp-processar-pagamento**', (route) => {
          void route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              intencao_id: 'int-e2e-1',
              payment_id: '999',
              status: 'pending',
              status_detail: 'pending_challenge',
              three_ds: { external_resource_url: 'https://acs.banco.com/challenge', creq: 'creq-stub' },
            }),
          });
        });
      },
    });

    await expect(page.getByTestId('stub-pagar')).toBeVisible({ timeout: 10_000 });
    await page.getByTestId('stub-pagar').click();

    await expect(page.getByRole('heading', { name: /Confirmação do seu banco/i })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('stub-status-screen')).toBeVisible({ timeout: 10_000 });
  });

  test('3DS que não abre → saídas claras (Pix e tentar de novo), sem o erro genérico do Brick', async ({ page }) => {
    await setupCheckout(page, '/checkout/semestral', {
      intencao: () => ({
        ...intencaoBase,
        status: 'pendente',
        status_detail: 'pending_challenge',
      }),
      extraRoutes: async (p) => {
        await p.route('**/functions/v1/mp-processar-pagamento**', (route) => {
          void route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              intencao_id: 'int-e2e-1',
              payment_id: '999',
              status: 'pending',
              status_detail: 'pending_challenge',
              three_ds: { external_resource_url: 'https://acs.banco.com/challenge', creq: 'falha' },
            }),
          });
        });
      },
    });

    await expect(page.getByTestId('stub-pagar')).toBeVisible({ timeout: 10_000 });
    await page.getByTestId('stub-pagar').click();

    await expect(page.getByRole('heading', { name: /Confirmação do seu banco/i })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('tres-ds-falhou')).toContainText('nenhum valor foi cobrado', { timeout: 10_000 });
    await expect(page.getByTestId('stub-status-screen')).toBeHidden();
    await expect(page.getByTestId('status-pagar-com-pix')).toBeVisible();
    await expect(page.getByTestId('tentar-novamente')).toBeVisible();
  });

  test('pagamento em análise (pending_contingency) → estado pendente informativo', async ({ page }) => {
    await setupCheckout(page, '/checkout/semestral', {
      intencao: () => ({
        ...intencaoBase,
        status: 'pendente',
        status_detail: 'pending_contingency',
      }),
      extraRoutes: async (p) => {
        await p.route('**/functions/v1/mp-processar-pagamento**', (route) => {
          void route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              intencao_id: 'int-e2e-1',
              payment_id: '999',
              status: 'in_process',
              status_detail: 'pending_contingency',
            }),
          });
        });
      },
    });

    await expect(page.getByTestId('stub-pagar')).toBeVisible({ timeout: 10_000 });
    await page.getByTestId('stub-pagar').click();

    await expect(page.getByTestId('status-pendente')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/em análise/i).first()).toBeVisible();
  });

  test('mensal: Brick com cartão (1x) + Pix, e o cartão ASSINA via mp-processar-assinatura', async ({ page }) => {
    let bodyAssinatura: Record<string, unknown> | null = null;
    let chamouPagamento = false;
    await setupCheckout(page, '/checkout/mensal', {
      intencao: () => ({
        ...intencaoBase,
        tipo: 'assinatura',
        plano_id: 'plano-mensal-1',
        valor_centavos: 6990,
        metodo: 'credit_card',
        parcelas: 1,
        status: 'aprovada',
      }),
      extraRoutes: async (p) => {
        await p.route('**/functions/v1/mp-processar-assinatura**', (route) => {
          bodyAssinatura = route.request().postDataJSON() as Record<string, unknown>;
          void route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ intencao_id: 'int-e2e-1', status: 'authorized', status_detail: null }),
          });
        });
        await p.route('**/functions/v1/mp-processar-pagamento**', (route) => {
          chamouPagamento = true;
          void route.fulfill({ status: 500, contentType: 'application/json', body: '{}' });
        });
      },
    });

    await expect(page.getByRole('heading', { name: 'Plano Mensal' })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('Assinatura mensal — cancele quando quiser')).toBeVisible();
    await expect(page.getByTestId('nota-mensal')).toContainText('renova todo mês');
    await expect(page.getByTestId('nota-mensal')).toContainText('No Pix, você paga 1 mês');
    await expect(page.getByTestId('stub-pagar')).toBeVisible({ timeout: 10_000 });

    // Cartão em 1x + Pix; boleto fica fora do mensal.
    const brickPayment = await page.evaluate(
      () =>
        (window as unknown as Record<string, Record<string, { customization?: { paymentMethods?: Record<string, unknown> } }>>)
          ['__brickSettings']['payment']?.customization?.paymentMethods,
    );
    expect(brickPayment?.['creditCard']).toBe('all');
    expect(brickPayment?.['maxInstallments']).toBe(1);
    expect(brickPayment?.['bankTransfer']).toBe('all');
    expect(brickPayment?.['ticket']).toBeUndefined();

    await page.getByTestId('stub-pagar').click();

    await expect(page).toHaveURL(/\/checkout\/status\/int-e2e-1/, { timeout: 10_000 });
    await expect(page.getByTestId('status-aprovado')).toBeVisible({ timeout: 10_000 });

    expect(chamouPagamento).toBe(false);
    expect(bodyAssinatura).not.toBeNull();
    const enviado = bodyAssinatura as unknown as Record<string, unknown>;
    expect(enviado['plano_slug']).toBe('mensal');
    expect(enviado['card_token_id']).toBe('tok-stub');
    // Nenhum valor/preço sai do cliente.
    expect(enviado['amount']).toBeUndefined();
    expect(enviado['preco_centavos']).toBeUndefined();
  });

  test('mensal: Pix escolhido no Brick paga 1 mês avulso (mp-processar-pagamento, sem assinatura)', async ({ page }) => {
    const expiraEm = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    let bodyPagamento: Record<string, unknown> | null = null;
    let chamouAssinatura = false;
    await setupCheckout(page, '/checkout/mensal', {
      intencao: () => ({
        ...intencaoBase,
        id: 'int-pix-m',
        plano_id: 'plano-mensal-1',
        valor_centavos: 6990,
        metodo: 'pix',
        parcelas: null,
        status: 'pendente',
        status_detail: 'pending_waiting_transfer',
        expira_em: expiraEm,
      }),
      extraRoutes: async (p) => {
        await p.route('**/functions/v1/mp-processar-assinatura**', (route) => {
          chamouAssinatura = true;
          void route.fulfill({ status: 500, contentType: 'application/json', body: '{}' });
        });
        await p.route('**/functions/v1/mp-processar-pagamento**', (route) => {
          bodyPagamento = route.request().postDataJSON() as Record<string, unknown>;
          void route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              intencao_id: 'int-pix-m',
              payment_id: '2001',
              status: 'pending',
              status_detail: 'pending_waiting_transfer',
              pix: {
                qr_code: 'PIX-MENSAL',
                qr_code_base64: Buffer.from('fake-png').toString('base64'),
                ticket_url: null,
                expira_em: expiraEm,
              },
            }),
          });
        });
      },
    });

    await expect(page.getByTestId('stub-pagar')).toBeVisible({ timeout: 10_000 });
    await setStubFormData(page, {
      selectedPaymentMethod: 'bank_transfer',
      formData: { payment_method_id: 'pix', payer: { email: 'checkout@boramed.com' } },
    });
    await page.getByTestId('stub-pagar').click();

    await expect(page).toHaveURL(/\/checkout\/status\/int-pix-m/, { timeout: 10_000 });
    await expect(page.getByTestId('pix-qr')).toBeVisible({ timeout: 10_000 });
    expect(chamouAssinatura).toBe(false);
    const enviado = bodyPagamento as unknown as Record<string, unknown>;
    expect(enviado['plano_slug']).toBe('mensal');
    expect((enviado['form_data'] as Record<string, unknown>)['payment_method_id']).toBe('pix');
  });

  test('mensal: cartão recusado na assinatura → "Pagar 1 mês com Pix" gera o Pix em 1 clique', async ({ page }) => {
    const expiraEm = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    let bodyPagamento: Record<string, unknown> | null = null;
    await setupCheckout(page, '/checkout/mensal', {
      intencao: () => ({
        ...intencaoBase,
        id: 'int-pix-m2',
        plano_id: 'plano-mensal-1',
        valor_centavos: 6990,
        metodo: 'pix',
        parcelas: null,
        status: 'pendente',
        status_detail: 'pending_waiting_transfer',
        expira_em: expiraEm,
      }),
      extraRoutes: async (p) => {
        await p.route('**/functions/v1/mp-processar-assinatura**', (route) => {
          void route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              intencao_id: 'int-rec-1',
              status: 'rejected',
              status_detail: 'card_rejected:cc_val_433_credit_card_validation_has_failed',
            }),
          });
        });
        await p.route('**/functions/v1/mp-processar-pagamento**', (route) => {
          bodyPagamento = route.request().postDataJSON() as Record<string, unknown>;
          void route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              intencao_id: 'int-pix-m2',
              payment_id: '2002',
              status: 'pending',
              status_detail: 'pending_waiting_transfer',
              pix: {
                qr_code: 'PIX-MENSAL-2',
                qr_code_base64: Buffer.from('fake-png').toString('base64'),
                ticket_url: null,
                expira_em: expiraEm,
              },
            }),
          });
        });
      },
    });

    await expect(page.getByTestId('stub-pagar')).toBeVisible({ timeout: 10_000 });
    await page.getByTestId('stub-pagar').click();

    await expect(page.getByTestId('checkout-recusa')).toBeVisible({ timeout: 10_000 });
    const pix = page.getByTestId('pagar-com-pix');
    await expect(pix).toContainText('Pagar 1 mês com Pix');
    await pix.click();

    await expect(page).toHaveURL(/\/checkout\/status\/int-pix-m2/, { timeout: 10_000 });
    await expect(page.getByTestId('pix-qr')).toBeVisible({ timeout: 10_000 });
    const fd = (bodyPagamento as unknown as Record<string, unknown>)['form_data'] as Record<string, unknown>;
    expect(fd['payment_method_id']).toBe('pix');
    expect(fd['token']).toBeUndefined();
  });

  test('mensal com cupom: o Brick fica só com Pix e a nota explica que o cupom não vale na assinatura', async ({ page }) => {
    await setupCheckout(page, '/checkout/mensal', {
      extraRoutes: async (p) => {
        await p.route('**/rest/v1/rpc/validar_cupom**', (route) => {
          void route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify([
              {
                valido: true,
                motivo: 'ok',
                cupom_id: 'cup-yas',
                valor_original_centavos: 6990,
                desconto_centavos: 1398,
                valor_final_centavos: 5592,
              },
            ]),
          });
        });
      },
    });

    await expect(page.getByTestId('stub-pagar')).toBeVisible({ timeout: 10_000 });
    await page.getByTestId('cupom-input').fill('yas20');
    await page.getByTestId('cupom-aplicar').click();
    await expect(page.getByText('Cupom YAS20 aplicado')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('R$ 55,92')).toBeVisible();
    await expect(page.getByText('1 mês no Pix, sem renovação')).toBeVisible();
    await expect(page.getByTestId('nota-mensal')).toContainText('O cupom vale no Pix');

    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (window as unknown as Record<string, Record<string, { customization?: { paymentMethods?: Record<string, unknown> } }>>)
              ['__brickSettings']['payment']?.customization?.paymentMethods,
        ),
      )
      .toEqual({ bankTransfer: 'all' });
  });

  test('recorrente (segundo plano): submit envia card_token e assinatura autorizada → status aprovado', async ({ page }) => {
    let bodyEnviado: Record<string, unknown> | null = null;
    await setupCheckout(page, '/checkout/recorrente-legado', {
      intencao: () => ({
        ...intencaoBase,
        tipo: 'assinatura',
        plano_id: 'plano-legado-1',
        metodo: 'credit_card',
        parcelas: 1,
        status: 'aprovada',
      }),
      extraRoutes: async (p) => {
        await p.route('**/functions/v1/mp-processar-assinatura**', (route) => {
          bodyEnviado = route.request().postDataJSON() as Record<string, unknown>;
          void route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ intencao_id: 'int-e2e-1', status: 'authorized', status_detail: null }),
          });
        });
        await p.route('**/rest/v1/rpc/tem_assinatura_ativa**', (route) => {
          void route.fulfill({ status: 200, contentType: 'application/json', body: 'false' });
        });
      },
    });

    await expect(page.getByRole('heading', { name: 'Plano Recorrente' })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('stub-pagar')).toBeVisible({ timeout: 10_000 });
    await page.getByTestId('stub-pagar').click();

    await expect(page).toHaveURL(/\/checkout\/status\/int-e2e-1/, { timeout: 10_000 });
    await expect(page.getByTestId('status-aprovado')).toBeVisible({ timeout: 10_000 });

    expect(bodyEnviado).not.toBeNull();
    const enviado = bodyEnviado as unknown as Record<string, unknown>;
    expect(enviado['plano_slug']).toBe('recorrente-legado');
    expect(enviado['card_token_id']).toBe('tok-stub');
    expect(typeof enviado['attempt_id']).toBe('string');
    // Nenhum valor/preço sai do cliente.
    expect(enviado['amount']).toBeUndefined();
    expect(enviado['preco_centavos']).toBeUndefined();
  });
});

test.describe('Tela de status (/checkout/status/:id)', () => {
  test('cartão em análise recusado ~1 min depois → motivo + Pagar com Pix leva ao QR em 1 clique', async ({ page }) => {
    const expiraEm = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    let leiturasCartao = 0;
    const corpos: Array<Record<string, unknown>> = [];
    await setupCheckout(page, '/checkout/status/int-card-2', {
      extraRoutes: async (p) => {
        await p.route('**/rest/v1/pagamento_intencao**', (route) => {
          const url = route.request().url();
          let intencao: Record<string, unknown> | null;
          if (url.includes('int-pix-2')) {
            intencao = {
              ...intencaoBase,
              id: 'int-pix-2',
              metodo: 'pix',
              parcelas: null,
              status: 'pendente',
              status_detail: 'pending_waiting_transfer',
              expira_em: expiraEm,
            };
          } else {
            // Leitura da tela de status (id=eq.int-card-2) e do aviso do
            // checkout (criado_em=gte…): o cartão sai de "em análise" para
            // recusado pelo antifraude, como em produção.
            if (url.includes('int-card-2')) leiturasCartao += 1;
            const recusado = leiturasCartao >= 2 || !url.includes('int-card-2');
            intencao = {
              ...intencaoBase,
              id: 'int-card-2',
              status: recusado ? 'recusada' : 'pendente',
              status_detail: recusado ? 'cc_rejected_high_risk' : 'pending_review_manual',
              criado_em: new Date().toISOString(),
            };
          }
          void route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(intencao) });
        });
        await p.route('**/functions/v1/mp-processar-pagamento**', (route) => {
          corpos.push(route.request().postDataJSON() as Record<string, unknown>);
          void route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              intencao_id: 'int-pix-2',
              payment_id: '2002',
              status: 'pending',
              status_detail: 'pending_waiting_transfer',
              pix: {
                qr_code: 'PIX-POS-RECUSA',
                qr_code_base64: Buffer.from('fake-png').toString('base64'),
                ticket_url: null,
                expira_em: expiraEm,
              },
            }),
          });
        });
      },
    });

    // 1ª leitura: em análise, com a orientação de manter a página aberta.
    await expect(page.getByTestId('status-pendente')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('status-pendente')).toContainText('página aberta');

    // Polling traz a recusa assíncrona com o motivo e a saída pelo Pix.
    const recusado = page.getByTestId('status-recusado');
    await expect(recusado).toBeVisible({ timeout: 15_000 });
    await expect(recusado).toContainText('Recusado pela análise de segurança');
    await expect(page.getByTestId('tentar-novamente')).toContainText('outro cartão');

    await page.getByTestId('status-pagar-com-pix').click();
    // Checkout gera o Pix sozinho e já leva ao QR da nova intenção.
    await expect(page).toHaveURL(/\/checkout\/status\/int-pix-2/, { timeout: 15_000 });
    await expect(page.getByRole('heading', { name: /Pague com Pix/i })).toBeVisible({ timeout: 10_000 });
    expect(corpos).toHaveLength(1);
    expect((corpos[0]['form_data'] as Record<string, unknown>)['payment_method_id']).toBe('pix');
    expect((corpos[0]['form_data'] as Record<string, unknown>)['token']).toBeUndefined();
  });

  test('webhook perdido: a tela reconsulta o MP sozinha e libera o Pix pago', async ({ page }) => {
    test.setTimeout(60_000);
    const expiraEm = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    let aprovadoNoMp = false;
    let consultas = 0;
    await setupCheckout(page, '/checkout/status/int-pix-3', {
      // O banco só muda quando a reconsulta ativa roda o sync (webhook nunca chega).
      intencao: () => ({
        ...intencaoBase,
        id: 'int-pix-3',
        metodo: 'pix',
        parcelas: null,
        status: aprovadoNoMp ? 'aprovada' : 'pendente',
        status_detail: aprovadoNoMp ? 'accredited' : 'pending_waiting_transfer',
        expira_em: expiraEm,
      }),
      extraRoutes: async (p) => {
        await p.route('**/functions/v1/mp-consultar-pagamento**', (route) => {
          consultas += 1;
          aprovadoNoMp = true;
          void route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ status: 'approved', status_detail: 'accredited' }),
          });
        });
      },
    });

    await expect(page.getByRole('heading', { name: /Pague com Pix/i })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('status-aprovado')).toBeVisible({ timeout: 40_000 });
    expect(consultas).toBeGreaterThanOrEqual(1);
  });

  test('falha ao carregar a intenção → estado de erro com "Tentar de novo" (não some calado)', async ({ page }) => {
    await setupCheckout(page, '/checkout/status/int-qualquer', {
      extraRoutes: async (p) => {
        // 500 (o postgrest-js já retenta sozinho 503/520 e falha de rede).
        await p.route('**/rest/v1/pagamento_intencao**', (route) => {
          void route.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"erro interno"}' });
        });
      },
    });

    await expect(page.getByTestId('status-erro')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('status-recarregar')).toBeVisible();
    await expect(page).toHaveURL(/\/checkout\/status\/int-qualquer/);
  });

  test('3DS de cartão expirado → copy de cartão (não "código") e saída pelo Pix', async ({ page }) => {
    await setupCheckout(page, '/checkout/status/int-3ds-1', {
      intencao: () => ({ ...intencaoBase, id: 'int-3ds-1', status: 'expirada', status_detail: 'expired' }),
    });

    const expirado = page.getByTestId('status-expirado');
    await expect(expirado).toBeVisible({ timeout: 10_000 });
    await expect(expirado).toContainText('A confirmação do banco expirou');
    await expect(page.getByTestId('status-pagar-com-pix')).toBeVisible();
  });
});
