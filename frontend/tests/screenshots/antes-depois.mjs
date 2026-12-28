// Grava o mesmo roteiro no "antes" e no "depois" ao mesmo tempo e junta os dois
// vídeos lado a lado (antes à esquerda), para comparar uma mudança de UI.
//
// Existe porque movimento não aparece em print, e porque esta máquina reporta
// "reduzir movimento" (GNOME com animações desligadas): aqui o contexto força
// `no-preference` para o vídeo mostrar a animação real.
//
//   node tests/screenshots/antes-depois.mjs tests/screenshots/roteiros/<roteiro>.mjs [celular|desktop|ipad]
//   ANTES_URL=http://localhost:4211 DEPOIS_URL=http://localhost:4210 ...
//
// O roteiro exporta `nome` e `default async (page, { mobile, pausa, velocidade, segurar }) => {}`,
// que roda já logado no dashboard. Use `pausa(ms)` (não waitForTimeout) entre os
// passos: é o ponto em que os dois lados se sincronizam. Login: usuário de teste do Supabase LOCAL (seed).
// Saída (ignorada pelo Git): tests/screenshots/out/antes-depois/<nome>-<viewport>.mp4
import { execFileSync } from 'node:child_process';
import { mkdir, readdir, rm } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';

const [roteiroArg, viewportArg = 'celular'] = process.argv.slice(2);
if (!roteiroArg) throw new Error('uso: node antes-depois.mjs <roteiro.mjs> [celular|desktop|ipad]');
const roteiro = await import(pathToFileURL(resolve(roteiroArg)).href);

const VIEWPORTS = {
  celular: { width: 390, height: 844, mobile: true },
  desktop: { width: 1280, height: 800, mobile: false },
  ipad: { width: 820, height: 1180, mobile: true },
  // Celular pequeno (iPhone SE de 1ª geração, Androids de entrada): onde o texto aperta primeiro.
  pequeno: { width: 320, height: 640, mobile: true },
};
const vp = VIEWPORTS[viewportArg];
const lados = [
  // ANTES_EMAIL/DEPOIS_EMAIL: um usuário por lado (ex.: demo × pior caso, skill break-ui).
  { rotulo: process.env['ANTES_ROTULO'] ?? 'ANTES', url: process.env['ANTES_URL'] ?? 'http://localhost:4211', email: process.env['ANTES_EMAIL'] },
  { rotulo: process.env['DEPOIS_ROTULO'] ?? 'DEPOIS', url: process.env['DEPOIS_URL'] ?? 'http://localhost:4210', email: process.env['DEPOIS_EMAIL'] },
];
const saida = fileURLToPath(new URL('./out/antes-depois/', import.meta.url));
const tmp = `${saida}tmp-${roteiro.nome}-${viewportArg}/`;
await rm(tmp, { recursive: true, force: true });
await mkdir(tmp, { recursive: true });

async function logar(page, url, email) {
  await page.goto(`${url}/login`, { waitUntil: 'networkidle' });
  // Outro usuário do seed (ex.: sem assinatura, para ver o paywall): LOGIN_EMAIL=...
  await page.getByLabel(/e-?mail/i).fill(email ?? process.env['LOGIN_EMAIL'] ?? 'flashcard-tester@boramed.com');
  await page.getByLabel(/senha/i).first().fill('Teste123!');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL(/dashboard/, { waitUntil: 'commit' });
  await page.waitForLoadState('networkidle');
  // Tour e NPS aparecem para o usuário de teste; nenhum faz parte do roteiro.
  for (const nome of [/pular por enquanto/i, /agora não/i]) {
    const botao = page.getByRole('button', { name: nome });
    if (await botao.isVisible().catch(() => false)) await botao.click();
  }
}

// Encontro: os dois lados esperam um pelo outro a cada `pausa` do roteiro, para
// o antes e o depois mostrarem o mesmo passo no mesmo instante do vídeo.
const encontros = new Map();
function encontro(k) {
  let e = encontros.get(k);
  if (!e) {
    let liberar;
    e = { n: 0, p: new Promise((r) => (liberar = r)) };
    e.liberar = liberar;
    encontros.set(k, e);
  }
  if (++e.n === lados.length) e.liberar(Date.now());
  return e.p;
}

/** Segundo em que o quadro vermelho de sincronia some do vídeo (canto 8×8 deixa de ser vermelho). */
function fimDoMarcador(arquivo) {
  const fps = 50;
  const px = execFileSync('ffmpeg', [
    '-loglevel', 'error', '-i', arquivo, '-t', '60',
    '-vf', `fps=${fps},crop=8:8:0:0,scale=1:1`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-',
  ], { maxBuffer: 1 << 24 });
  const vermelho = (i) => px[i * 3] > 200 && px[i * 3 + 1] < 60 && px[i * 3 + 2] < 60;
  const quadros = px.length / 3;
  let i = 0;
  while (i < quadros && !vermelho(i)) i++;
  if (i === quadros) throw new Error(`marcador de sincronia não encontrado em ${arquivo}`);
  while (i < quadros && vermelho(i)) i++;
  return i / fps;
}

const browser = await chromium.launch();
const videos = await Promise.all(
  lados.map(async (lado) => {
    // Login fora da gravação: o vídeo começa já no dashboard.
    const auth = await browser.newContext({ viewport: vp, isMobile: vp.mobile, hasTouch: vp.mobile });
    await logar(await auth.newPage(), lado.url, lado.email);
    const storageState = await auth.storageState();
    await auth.close();

    const dir = `${tmp}${lado.rotulo}/`;
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.mobile,
      hasTouch: vp.mobile,
      deviceScaleFactor: 1,
      reducedMotion: 'no-preference',
      storageState,
      recordVideo: { dir, size: { width: vp.width, height: vp.height } },
    });
    const page = await ctx.newPage();
    await page.goto(`${lado.url}/dashboard`, { waitUntil: 'networkidle' });
    // Câmera lenta (CDP): `velocidade(0.25)` desacelera transições e animações CSS.
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Animation.enable');
    const velocidade = (playbackRate) => cdp.send('Animation.setPlaybackRate', { playbackRate });
    // O carregamento varia de lado a lado. No primeiro encontro os dois piscam
    // um quadro vermelho ao mesmo tempo; cada vídeo é cortado nesse quadro.
    let passo = 0;
    await encontro(passo);
    await page.evaluate(() => {
      const m = document.createElement('div');
      m.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#f00';
      document.documentElement.append(m);
      setTimeout(() => m.remove(), 300);
    });
    await page.waitForTimeout(500);
    const pausa = async (ms) => {
      await encontro(++passo);
      await page.waitForTimeout(ms);
    };
    // Pressiona e segura (toque no celular, mouse no desktop) para o vídeo mostrar o :active.
    const segurar = async (locator, ms = 350) => {
      const box = await locator.boundingBox();
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      if (vp.mobile) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await page.waitForTimeout(ms);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } else {
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.waitForTimeout(ms);
        await page.mouse.up();
      }
    };
    await roteiro.default(page, { mobile: vp.mobile, url: lado.url, velocidade, pausa, segurar });
    await page.waitForTimeout(800);
    await ctx.close();
    const [arquivo] = await readdir(dir);
    return { arquivo: `${dir}${arquivo}`, corte: fimDoMarcador(`${dir}${arquivo}`) };
  }),
);
await browser.close();

const fonte = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';
const rotulo = (txt) =>
  `drawtext=fontfile=${fonte}:text='${txt}':x=(w-tw)/2:y=12:fontsize=22:fontcolor=0x0f172a`;
// Faixa branca em cima para o rótulo não cobrir a tela gravada.
const faixa = 'pad=iw:ih+46:0:46:white';
const destino = `${saida}${roteiro.nome}-${viewportArg}.mp4`;
// Os dois lados não terminam no mesmo quadro; `shortest` corta no menor.
execFileSync('ffmpeg', [
  '-y', '-loglevel', 'error',
  '-ss', String(videos[0].corte), '-i', videos[0].arquivo,
  '-ss', String(videos[1].corte), '-i', videos[1].arquivo,
  '-filter_complex',
  `[0:v]${faixa},${rotulo(lados[0].rotulo)},pad=iw+16:ih:0:0:white[l];[1:v]${faixa},${rotulo(lados[1].rotulo)}[r];[l][r]hstack=inputs=2:shortest=1,pad=ceil(iw/2)*2:ceil(ih/2)*2`,
  '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', destino,
]);
await rm(tmp, { recursive: true, force: true });
console.log(destino);
