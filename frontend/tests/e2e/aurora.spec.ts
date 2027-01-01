import { expect, test, type Page } from '@playwright/test';
import { setupTierMocks, type Nivel } from './fixtures/tier.fixture';

const USO = (nivel: Nivel, over: Record<string, unknown> = {}) => ({
  nivel, ativo: true, pausa: null,
  sessao: { usado: 0.12, volta: '2099-01-01T12:00:00Z' }, semana: { usado: 0.04, volta: '2099-01-05T03:00:00Z' }, ...over,
});
const CONVERSA = '11111111-1111-4111-8111-111111111111';
const sse = (...eventos: unknown[]) => ({ status: 200, contentType: 'text/event-stream', body: eventos.map((e) => `data: ${JSON.stringify(e)}\n\n`).join('') });

/** Abre a aba pelo menu (rota protegida: navegação client-side). */
async function abrirAurora(page: Page, nivel: Nivel, uso: unknown = USO(nivel)) {
  await setupTierMocks(page, '/dashboard', {
    nivel,
    extraRoutes: async (p) => {
      await p.route('**/rest/v1/rpc/aurora_uso_atual**', (r) => r.fulfill({ json: uso }));
      await p.route('**/rest/v1/rpc/aurora_avaliar**', (r) => r.fulfill({ status: 204 }));
    },
  });
  await page.getByRole('link', { name: 'Aurora', exact: true }).filter({ visible: true }).first().click();
  await expect(page.getByRole('heading', { name: /Vamos estudar/ })).toBeVisible();
}

test.beforeEach(({}, info) => test.skip(info.project.name !== 'mocked', 'Rede interceptada.'));

test('pergunta, recebe a resposta com as páginas consultadas e a conversa ganha endereço', async ({ page }) => {
  await abrirAurora(page, 'avancado');
  let pedido: unknown;
  await page.route('**/functions/v1/aurora-chat', async (r) => {
    pedido = r.request().postDataJSON();
    await r.fulfill(sse(
      { tipo: 'texto', dado: 'Vou pesquisar.' }, { tipo: 'acao', dado: 'Lendo as páginas' },
      { tipo: 'texto', dado: 'A dose **mudou**.\n\n- <img src=x onerror=alert(1)>' }, { tipo: 'fontes', dado: [{ titulo: 'Nota técnica', url: 'https://www.gov.br/saude' }] },
      { tipo: 'fim', dado: { conversa_id: CONVERSA, uso: USO('avancado') } },
    ));
  });
  await page.getByRole('textbox', { name: 'Mensagem para a Aurora' }).fill('A vacina mudou?');
  await page.keyboard.press('Enter');
  const conversa = page.getByRole('log');
  await expect(conversa.locator('b')).toHaveText('mudou');
  await expect(page).toHaveURL(new RegExp(`conversa=${CONVERSA}`));
  expect(pedido).toEqual({ mensagem: 'A vacina mudou?', conversa_id: null, tentativa_resposta_id: null });
  await expect(conversa).not.toContainText('Vou pesquisar'); // o aviso antes da busca some
  await expect(conversa.locator('img')).toHaveCount(0); // HTML da resposta fica como texto
  await conversa.getByText('1 página consultada').click();
  await expect(conversa.getByRole('link', { name: 'Nota técnica' })).toHaveAttribute('rel', /noopener/);
});

test('pesquisa na web aparece enquanto acontece: pesquisando, lendo as páginas e a resposta', async ({ page }) => {
  // `route.fulfill` entrega tudo de uma vez; aqui o teste solta um evento por vez.
  await page.addInitScript(() => {
    const original = window.fetch;
    window.fetch = (alvo, init) => {
      if (!String(alvo instanceof Request ? alvo.url : alvo).includes('/aurora-chat')) return original(alvo, init);
      const corpo = new ReadableStream<Uint8Array>({
        start: (c) => void Object.assign(window, { solta: (e: unknown) => c.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(e)}\n\n`)) }),
      });
      return Promise.resolve(new Response(corpo, { headers: { 'Content-Type': 'text/event-stream' } }));
    };
  });
  // `solta` só existe depois que o app chama o fetch da Aurora, o que pode vir
  // depois do "Pensando…" aparecer: espera por ela antes de soltar o evento.
  const solta = async (tipo: string, dado: unknown = null) => {
    await page.waitForFunction(() => 'solta' in window);
    await page.evaluate((e) => (window as unknown as { solta: (e: unknown) => void }).solta(e), { tipo, dado });
  };
  await abrirAurora(page, 'avancado');
  await page.getByRole('textbox', { name: 'Mensagem para a Aurora' }).fill('Com que idade toma a vacina da dengue?');
  await page.keyboard.press('Enter');
  const conversa = page.getByRole('log');
  await expect(conversa).toContainText('Pensando…');
  await solta('texto', 'Vou verificar.');
  await solta('busca');
  await expect(conversa).toContainText('Pesquisando na web…');
  await expect(conversa).not.toContainText('Vou verificar');
  await solta('acao', 'Lendo as páginas');
  await solta('fontes', ['https://www.gov.br/a', 'https://www.gov.br/b', 'https://www.paho.org/c'].map((url) => ({ titulo: url, url })));
  await expect(conversa).toContainText('Lendo 3 páginas…');
  await expect(conversa).toContainText('gov.br, paho.org');
  await solta('texto', 'De 10 a 14 anos.');
  await expect(conversa).toContainText('3 páginas consultadas');
  await expect(conversa).toContainText('De 10 a 14 anos.');
  await expect(conversa).not.toContainText('Lendo');
});

test('IA fora do ar devolve o texto ao campo', async ({ page }) => {
  await abrirAurora(page, 'avancado');
  await page.route('**/functions/v1/aurora-chat', (r) => r.fulfill(sse({ tipo: 'texto', dado: 'É' }, { tipo: 'erro', dado: null })));
  const campo = page.getByRole('textbox', { name: 'Mensagem para a Aurora' });
  await campo.fill('Por que o pH sobe?');
  await page.getByRole('button', { name: 'Enviar' }).click();
  await expect(page.getByRole('alert')).toContainText('não conseguiu responder');
  await expect(campo).toHaveValue('Por que o pH sobe?');
  await expect(page.getByRole('log')).not.toContainText('Por que o pH sobe?');
});

test('chegou ao limite: o campo dá lugar ao aviso, com o Avançado para quem é do Essencial', async ({ page }) => {
  await abrirAurora(page, 'essencial');
  await page.route('**/functions/v1/aurora-chat', (r) =>
    r.fulfill({ status: 429, json: { erro: 'sessao', uso: USO('essencial', { sessao: { usado: 1, volta: '2099-01-01T12:00:00Z' } }) } }));
  await page.getByRole('button', { name: 'O que eu reviso primeiro?' }).click();
  await expect(page.getByText('Você chegou ao limite desta sessão')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Mensagem para a Aurora' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Ver o Avançado' })).toHaveAttribute('href', /origem=aurora-avancado/);
});

test('avaliação geral salva no toque', async ({ page }) => {
  await abrirAurora(page, 'avancado');
  const salvou = page.waitForRequest('**/rest/v1/rpc/aurora_avaliar**');
  await page.getByRole('button', { name: 'Avaliar a Aurora' }).click();
  await page.getByRole('radio', { name: '4 estrelas' }).check({ force: true });
  expect((await salvou).postDataJSON()).toEqual({ p_tipo: 'geral', p_estrelas: 4, p_relato: null, p_tentativa_resposta_id: null });
  await expect(page.getByLabel(/O que está bom e o que pode melhorar/)).toBeVisible();
});

test('gratuito vê o recurso com o plano em que ele começa', async ({ page }) => {
  await setupTierMocks(page, '/dashboard', { nivel: 'gratuito' });
  await page.getByRole('button', { name: 'Aurora (recurso do plano Essencial)' }).filter({ visible: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Converse com a Aurora' })).toBeVisible();
});

test('no celular, a Aurora fica no menu do perfil e o Competitivo na barra de baixo', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setupTierMocks(page, '/dashboard', { nivel: 'essencial' });
  const barra = page.getByRole('navigation', { name: 'Navegação principal' }).filter({ visible: true });
  await expect(barra.getByText('Competitivo')).toBeVisible();
  await expect(barra.getByText('Aurora')).toHaveCount(0);
  await page.getByRole('button', { name: /^Menu do perfil/ }).filter({ visible: true }).click();
  await page.getByRole('menuitem', { name: 'Aurora' }).filter({ visible: true }).click();
  await expect(page.getByRole('heading', { name: /Vamos estudar/ })).toBeVisible();
});

// Voz desligada na tela (`temMicrofone`); volta a rodar quando ela for religada.
test.skip('microfone: a fala cai no campo depois do que já estava escrito, e só vai quando o aluno envia', async ({ page }) => {
  await page.addInitScript(() => {
    class Falso {
      onresult?: (e: unknown) => void;
      onend?: () => void;
      start() { Object.assign(window, { fala: (...t: string[]) => this.onresult?.({ results: t.map((transcript) => [{ transcript }]) }) }); }
      stop() { this.onend?.(); }
      abort() { this.onend?.(); }
    }
    Object.assign(window, { SpeechRecognition: Falso, webkitSpeechRecognition: Falso });
  });
  let pedidos = 0;
  await abrirAurora(page, 'avancado');
  await page.route('**/functions/v1/aurora-chat', (r) => { pedidos++; return r.fulfill(sse({ tipo: 'texto', dado: 'Certo.' }, { tipo: 'fim', dado: { conversa_id: CONVERSA, uso: USO('avancado') } })); });
  const campo = page.getByRole('textbox', { name: 'Mensagem para a Aurora' });
  const fala = (...t: string[]) => page.evaluate((x) => (window as unknown as { fala: (...t: string[]) => void }).fala(...x), t);
  await campo.fill('Me explica');
  await page.getByRole('button', { name: 'Falar em vez de escrever' }).click();
  await expect(page.getByText('Ouvindo. Confira o texto antes de enviar.')).toBeVisible();
  await fala('o potencial', 'de ação');
  await expect(campo).toHaveValue('Me explica o potencial de ação');
  await page.getByRole('button', { name: 'Parar de ouvir' }).click();
  await expect(page.getByRole('button', { name: 'Falar em vez de escrever' })).toBeVisible();
  expect(pedidos).toBe(0);
  await page.getByRole('button', { name: 'Enviar' }).click();
  await expect(page.getByRole('log')).toContainText('Certo.');
  await fala('atrasado');
  await expect(campo).toHaveValue('');
});
