// Rodada apple-design, passo 1: cabeçalho e barra de baixo como vidro fosco.
// Rola devagar para o conteúdo passar por baixo das barras.
export const nome = 'ap-passo1-barras-vidro';

export default async (page, { url, pausa }) => {
  const rolarAte = (y, ms) => page.evaluate(([y, ms]) => new Promise((ok) => {
    const y0 = scrollY, t0 = performance.now();
    const passo = (t) => { const k = Math.min(1, (t - t0) / ms); scrollTo(0, y0 + (y - y0) * (0.5 - Math.cos(Math.PI * k) / 2)); k < 1 ? requestAnimationFrame(passo) : ok(); };
    requestAnimationFrame(passo);
  }), [y, ms]);

  await page.goto(`${url}/dashboard`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  await pausa(1500);
  // Pausas com cartões coloridos atrás das barras, onde o vidro aparece.
  await rolarAte(260, 2200);
  await pausa(2500);
  await rolarAte(980, 2600);
  await pausa(2500);

  await page.goto(`${url}/dashboard/simulados`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await pausa(1000);
  await rolarAte(Math.min(330, await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)), 2200);
  await pausa(2500);
};
