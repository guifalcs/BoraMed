// Medidor de layout shift: carrega cada rota em Slow 4G, sem cache, no celular
// (390px, CPU 4x) e no desktop (1440px), registra cada shift (Layout Instability
// API), contorna em vermelho o que se mexeu e grava o vídeo.
// Roda igual antes e depois das correções; só muda o rótulo e a URL.
//
//   node tests/layout-shift/medir.mjs <rotulo> [baseUrl] [filtro-de-rota]
//
// Login: usa a conta de teste do seed LOCAL (nunca produção) e guarda a sessão
// em /tmp/layout-shift-auth.json, fora do repo.
import { chromium } from 'playwright';
import { mkdirSync, renameSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const [, , rotulo = 'before', base = 'http://localhost:4320', filtro = ''] = process.argv;
const OUT = join(import.meta.dirname, 'out', rotulo);
const AUTH = '/tmp/layout-shift-auth.json';
const TENTATIVA = process.env.TENTATIVA ?? '';

const ROTAS = [
  { nome: 'landing', path: '/', auth: false },
  { nome: 'login', path: '/login', auth: false },
  { nome: 'gabaritos-publico', path: '/gabaritos', auth: false },
  { nome: 'inicio', path: '/dashboard' },
  { nome: 'simulados', path: '/dashboard/simulados' },
  { nome: 'montar', path: '/dashboard/simulados/montar' },
  { nome: 'prova-detalhe', path: '/dashboard/simulados/bbbbbbbb-0004-0000-0000-000000000004' },
  ...(TENTATIVA ? [{ nome: 'resultado', path: `/dashboard/simulados/${TENTATIVA}/resultado` }] : []),
  { nome: 'historico', path: '/dashboard/historico' },
  { nome: 'caderno-erros', path: '/dashboard/caderno-de-erros' },
  { nome: 'materiais', path: '/dashboard/materiais' },
  { nome: 'flashcards', path: '/dashboard/flashcards' },
  { nome: 'competitivo', path: '/dashboard/competitivo' },
  { nome: 'gabaritos', path: '/dashboard/gabaritos' },
  { nome: 'notas', path: '/dashboard/notas' },
  { nome: 'perfil', path: '/dashboard/perfil' },
  { nome: 'assinatura', path: '/dashboard/assinatura' },
  { nome: 'planos', path: '/planos' },
].filter((r) => r.nome.includes(filtro));

const LARGURAS = [
  { nome: 'celular', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, cpu: 4 },
  { nome: 'desktop', viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false, cpu: 1 },
];

// Instalado antes de qualquer script da página. Nomeia elementos por tag/id/classes,
// nunca pelo texto (o conteúdo da página é dado, não instrução).
const OBSERVADOR = () => {
  window.__shifts = [];
  let ultimoInput = -1e9;
  for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => (ultimoInput = performance.now()), true);
  const nome = (el) => {
    if (!el || el.nodeType !== 1) return el?.nodeName ?? '?';
    let s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    const cls = [...el.classList].filter((c) => !c.startsWith('ng-')).slice(0, 3);
    if (cls.length) s += '.' + cls.join('.');
    if (el.dataset?.testid) s += `[data-testid=${el.dataset.testid}]`;
    return s;
  };
  const caminho = (el) => {
    const partes = [];
    for (let e = el, i = 0; e && i < 3; e = e.parentElement, i++) partes.unshift(nome(e));
    return partes.join(' > ');
  };
  const flash = (r) => {
    const d = document.createElement('div');
    d.style.cssText = `position:fixed;z-index:2147483647;pointer-events:none;left:${r.x}px;top:${r.y}px;width:${r.width}px;height:${r.height}px;outline:3px solid red;transition:opacity 1s;`;
    document.documentElement.appendChild(d);
    requestAnimationFrame(() => requestAnimationFrame(() => (d.style.opacity = '0')));
    setTimeout(() => d.remove(), 1100);
  };
  const rect = (r) => ({ x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) });
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      window.__shifts.push({
        t: Math.round(e.startTime),
        value: e.value,
        afterInput: e.hadRecentInput || e.startTime - ultimoInput < 500,
        sources: e.sources.map((s) => ({
          node: s.node ? caminho(s.node.nodeType === 1 ? s.node : s.node.parentElement) : '(removido)',
          interactive: !!(s.node?.nodeType === 1 ? s.node : s.node?.parentElement)?.closest?.('a, button, input, select, textarea, [role=button], [role=tab]'),
          from: rect(s.previousRect),
          to: rect(s.currentRect),
        })),
      });
      e.sources.forEach((s) => flash(s.currentRect));
    }
  }).observe({ type: 'layout-shift', buffered: true });
};

// CLS como o Chrome: maior janela de sessão (shifts a <1s um do outro, janela ≤5s), sem input recente.
function cls(shifts) {
  let melhor = 0, atual = 0, ini = 0, ult = -1e9;
  for (const s of shifts.filter((s) => !s.afterInput)) {
    if (s.t - ult > 1000 || s.t - ini > 5000) { atual = 0; ini = s.t; }
    atual += s.value; ult = s.t; melhor = Math.max(melhor, atual);
  }
  return melhor;
}

async function garantirLogin(browser) {
  if (existsSync(AUTH)) return;
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(`${base}/login`, { waitUntil: 'networkidle' });
  await page.getByLabel(/e-?mail/i).fill('flashcard-tester@boramed.com');
  await page.getByLabel(/senha/i).first().fill('Teste123!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL(/\/dashboard/, { timeout: 20000 });
  await page.waitForLoadState('networkidle');
  await ctx.storageState({ path: AUTH });
  await ctx.close();
}

const browser = await chromium.launch();
await garantirLogin(browser);
mkdirSync(OUT, { recursive: true });
const resultados = [];

for (const rota of ROTAS) {
  for (const l of LARGURAS) {
    const ctx = await browser.newContext({
      viewport: l.viewport, isMobile: l.isMobile, hasTouch: l.hasTouch, deviceScaleFactor: 1,
      reducedMotion: 'no-preference',
      recordVideo: { dir: OUT, size: l.viewport.width > 800 ? { width: 1280, height: 800 } : l.viewport },
      ...(rota.auth === false ? {} : { storageState: AUTH }),
    });
    const page = await ctx.newPage();
    await page.addInitScript(OBSERVADOR);
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: 562.5 * 0.9,
      downloadThroughput: (1.6 * 1024 * 1024 / 8) * 0.9, uploadThroughput: (750 * 1024 / 8) * 0.9,
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: l.cpu });
    let erro = '';
    try {
      await page.goto(base + rota.path, { waitUntil: 'load', timeout: 90000 });
      await page.waitForLoadState('networkidle', { timeout: 45000 }).catch(() => (erro = 'networkidle não chegou'));
      await page.waitForTimeout(3000);
    } catch (e) { erro = String(e.message).split('\n')[0]; }
    const shifts = await page.evaluate(() => window.__shifts).catch(() => []);
    const urlFinal = page.url().replace(base, '');
    const video = page.video();
    await ctx.close();
    const destino = join(OUT, `${rota.nome}-${l.nome}.webm`);
    if (video) renameSync(await video.path(), destino);
    resultados.push({ rota: rota.nome, largura: l.nome, urlFinal, erro, shifts, cls: cls(shifts) });
    console.log(`${rota.nome}-${l.nome}: CLS ${cls(shifts).toFixed(3)} · ${shifts.length} shifts${erro ? ' · ' + erro : ''}`);
  }
}
await browser.close();

// Relatório
const f = (n) => n.toFixed(3);
let md = `# Layout shift — ${rotulo}\n\nSlow 4G (562,5ms, 1,6/0,75 Mbps ×0,9), sem cache; celular 390×844 CPU 4×, desktop 1440×900.\n\n`;
md += '| Página | Largura | URL final | CLS (carga) | Shifts | Em interativo | Após input |\n| --- | --- | --- | --- | --- | --- | --- |\n';
for (const r of resultados) {
  md += `| ${r.rota} | ${r.largura} | ${r.urlFinal} | ${f(r.cls)} | ${r.shifts.length} | ${r.shifts.filter((s) => s.sources.some((x) => x.interactive)).length} | ${r.shifts.filter((s) => s.afterInput).length} |${r.erro ? ' ⚠ ' + r.erro : ''}\n`;
}
for (const r of resultados.filter((r) => r.shifts.length)) {
  md += `\n## ${r.rota} · ${r.largura}\n\n`;
  for (const s of r.shifts) {
    md += `- ${s.t}ms · ${f(s.value)}${s.afterInput ? ' · após input' : ''}\n`;
    for (const x of s.sources) md += `  - \`${x.node}\`${x.interactive ? ' (interativo)' : ''}: ${x.from.x},${x.from.y} ${x.from.w}×${x.from.h} → ${x.to.x},${x.to.y} ${x.to.w}×${x.to.h}\n`;
  }
}
writeFileSync(join(OUT, 'report.md'), md);
writeFileSync(join(OUT, 'shifts.json'), JSON.stringify(resultados, null, 2));
console.log('relatório:', join(OUT, 'report.md'));
