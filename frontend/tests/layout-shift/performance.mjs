// Mediana de três aberturas a frio por rota. Usar com o build production,e2e
// e o proxy gzip descritos em docs/ui/performance.md, sempre em localhost.
import { chromium } from 'playwright';

const porta = Number(process.argv[2] ?? 4323);
const origem = new URL('http://localhost:' + porta);
const rotas = ['/', '/login', '/dashboard', '/dashboard/simulados', '/dashboard/historico'];

async function sessaoLocal(browser) {
  const page = await browser.newPage();
  // As credenciais do seed local só podem ir ao Supabase local.
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    return [origem.origin, 'http://127.0.0.1:54321'].includes(url.origin)
      ? route.continue()
      : route.abort();
  });
  await page.goto(new URL('/login', origem).href, { waitUntil: 'networkidle' });
  await page.getByLabel(/e-?mail/i).fill('flashcard-tester@boramed.com');
  await page.getByLabel(/senha/i).first().fill('Teste123!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL(/\/dashboard/);
  await page.waitForLoadState('networkidle');
  const estado = await page.context().storageState();
  await page.close();
  return estado;
}

async function medir(browser, rota, estado) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    storageState: rota.startsWith('/dashboard') ? estado : undefined,
  });
  const erros = [];
  page.on('pageerror', (err) => erros.push(err.message));
  await page.addInitScript(() => {
    new PerformanceObserver((lista) => {
      window.ultimoLcp = lista.getEntries().at(-1)?.startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: 400000,
    uploadThroughput: 150000,
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 3 });
  await page.goto(new URL(rota, origem).href, { waitUntil: 'networkidle' });
  // A hidratação pode iniciar o canvas depois da primeira pausa da rede.
  if (rota === '/') {
    await page.waitForFunction(() => {
      const recursos = performance.getEntriesByType('resource');
      const gravuras = [...document.querySelectorAll('canvas[data-peca]')];
      return gravuras.length === 2 && gravuras.every((canvas) =>
        recursos.some((r) => new URL(r.name).pathname === canvas.dataset.peca && r.encodedBodySize > 0),
      );
    });
  }
  await page.waitForTimeout(650);
  if (new URL(page.url()).pathname !== rota || erros.length) {
    throw new Error('Falha ao abrir ' + rota + ' ' + erros.join(', '));
  }
  const amostra = await page.evaluate(() => {
    const entradas = [
      ...performance.getEntriesByType('navigation'),
      ...performance.getEntriesByType('resource'),
    ];
    const recursos = entradas.map((e) => ({
      caminho: new URL(e.name).pathname,
      bytes: e.encodedBodySize,
    }));
    return {
      fcpMs: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime),
      lcpMs: Math.round(window.ultimoLcp),
      jsBytes: recursos.filter((r) => r.caminho.endsWith('.js')).reduce((s, r) => s + r.bytes, 0),
      bytes: recursos.reduce((s, r) => s + r.bytes, 0),
      api: recursos.filter((r) => r.caminho.startsWith('/rest/v1/')).length,
    };
  });
  await page.close();
  if (!amostra.lcpMs || !amostra.fcpMs) throw new Error('Medição incompleta em ' + rota);
  return amostra;
}

const browser = await chromium.launch();
try {
  const estado = await sessaoLocal(browser);
  const amostras = new Map(rotas.map((rota) => [rota, []]));
  for (let i = 0; i < 3; i++) {
    for (const rota of rotas) {
      const dados = await medir(browser, rota, estado);
      amostras.get(rota).push(dados);
      console.log(i + 1, rota, dados);
    }
  }
  const medianas = rotas.map((rota) => {
    const linhas = amostras.get(rota);
    const resumo = { rota };
    for (const campo of Object.keys(linhas[0])) {
      resumo[campo] = linhas.map((l) => l[campo]).sort((a, b) => a - b)[1];
    }
    return resumo;
  });
  console.table(medianas);
} finally {
  await browser.close();
}
