// Grava a landing rolando do topo ao fim, com movimento completo, em desktop e
// celular, e salva um quadro de cada seção.
//
// Existe porque o movimento da landing não aparece em print estático, e porque máquina com as animações do sistema desligadas
// reporta "reduzir movimento": o headless daqui força `no-preference`.
//
//   ng serve                                     # em outro terminal
//   node tests/screenshots/landing-rolagem.mjs   # de dentro de frontend/
//   SHOT_BASE_URL=http://localhost:4210 node tests/screenshots/landing-rolagem.mjs
//
// Saída (ignorada pelo Git): tests/screenshots/out/landing/
import { mkdir, readdir, rename, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const baseURL = process.env['SHOT_BASE_URL'] ?? 'http://localhost:4200';
const saida = fileURLToPath(new URL('./out/landing/', import.meta.url));
await mkdir(saida, { recursive: true });

const viewports = [
  { nome: 'desktop', width: 1440, height: 900, mobile: false },
  { nome: 'celular', width: 390, height: 844, mobile: true },
];

const browser = await chromium.launch();

for (const viewport of viewports) {
  const pasta = `${saida}${viewport.nome}/`;
  await rm(pasta, { recursive: true, force: true });
  await mkdir(pasta, { recursive: true });

  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 1,
    isMobile: viewport.mobile,
    hasTouch: viewport.mobile,
    reducedMotion: 'no-preference',
    recordVideo: { dir: pasta, size: { width: viewport.width, height: viewport.height } },
  });
  const page = await context.newPage();
  await page.goto(baseURL, { waitUntil: 'networkidle' });
  // Entrada da hero: janela, cartões e gravuras.
  await page.waitForTimeout(3000);

  // Rolagem contínua, um passo por quadro, para o vídeo mostrar o que a mão faz.
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        const fim = document.documentElement.scrollHeight - window.innerHeight;
        const passo = () => {
          window.scrollBy(0, 11);
          if (window.scrollY >= fim - 1) resolve(undefined);
          else requestAnimationFrame(passo);
        };
        requestAnimationFrame(passo);
      }),
  );
  await page.waitForTimeout(1500);

  // Um quadro por seção, fora do vídeo de rolagem contínua.
  const secoes = await page.evaluate(() =>
    [...document.querySelectorAll('.lp section[id], .lp footer')].map((s) => s.id || 'rodape'),
  );
  for (const id of secoes) {
    await page.evaluate((id) => {
      const alvo = document.querySelector(id === 'rodape' ? '.lp footer' : `#${id}`);
      window.scrollTo({ top: alvo.getBoundingClientRect().top + window.scrollY, behavior: 'instant' });
    }, id);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${pasta}${id}.png` });
  }

  await context.close();
  const video = (await readdir(pasta)).find((arquivo) => arquivo.endsWith('.webm'));
  if (video) await rename(`${pasta}${video}`, `${saida}landing-${viewport.nome}.webm`);
  console.log(`${viewport.nome}: ${saida}landing-${viewport.nome}.webm`);
}

await browser.close();
