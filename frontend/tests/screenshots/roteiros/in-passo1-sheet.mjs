// Rodada interrupt-ui, passo 1 (sheet): arrastar a alça até o meio, PARAR o
// dedo e soltar. Antes: contava como arremesso e fechava. Depois: volta.
// ANTES_EMAIL=DEPOIS_EMAIL=aluno-notas@boramed.com
export const nome = 'in-passo1-sheet';

export default async (page, { url, pausa }) => {
  const cdp = await page.context().newCDPSession(page);
  const toque = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const aberto = async () => (await page.locator('[role=dialog]').count()) > 0;
  const abrir = async () => { if (!(await aberto())) await page.locator('.bottom-nav-item--bloqueado').first().tap(); };
  async function arrastarParar(dy) {
    const card = await page.locator('[role=dialog] > div').first().boundingBox();
    if (!card) return;
    const x = card.x + card.width / 2, y = card.y + 12;
    await toque('touchStart', x, y);
    for (let i = 1; i <= 12; i++) { await toque('touchMove', x, y + (dy * i) / 12); await page.waitForTimeout(25); }
    await page.waitForTimeout(300); // dedo parado
    await toque('touchEnd');
  }

  await page.goto(`${url}/dashboard`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await pausa(800);
  await abrir();
  await pausa(1800);
  await arrastarParar(200);
  await pausa(2200);
  await abrir();
  await pausa(1200);
  await arrastarParar(215);
  await pausa(2200);
};
