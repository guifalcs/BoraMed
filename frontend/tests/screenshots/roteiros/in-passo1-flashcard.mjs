// Rodada interrupt-ui, passo 1 (flashcard): (1) arrastar até perto da metade,
// PARAR e soltar: antes voava e respondia sozinho; depois volta. (2) peteleco:
// depois, o próximo card já aparece por baixo e responde ao toque na hora.
export const nome = 'in-passo1-flashcard';

const DECK = 'f1a90000-0000-0000-0000-000000000003';

export default async (page, { url, pausa }) => {
  const cdp = await page.context().newCDPSession(page);
  const toque = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const tenta = async (fn) => { try { await fn(); } catch { /* segue sincronizado */ } };
  const revelar = () => tenta(() => page.getByRole('button', { name: /mostrar resposta/i }).tap({ timeout: 1500 }));
  async function arrastar(dx, passos, espera, parado) {
    const bb = await page.locator('.exec-card').boundingBox();
    if (!bb) return;
    const x = bb.x + bb.width / 2, y = bb.y + bb.height / 2;
    await toque('touchStart', x, y);
    for (let i = 1; i <= passos; i++) { await toque('touchMove', x + (dx * i) / passos, y); if (espera) await page.waitForTimeout(espera); }
    if (parado) await page.waitForTimeout(parado);
    await toque('touchEnd');
  }

  await page.goto(`${url}/dashboard/flashcards/${DECK}/estudar`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await pausa(800);
  await revelar();
  await pausa(1300);
  await arrastar(150, 10, 30, 300); // até perto da metade, para, solta
  await pausa(2200);
  await revelar();
  await pausa(1000);
  await arrastar(90, 4, 0, 0); // peteleco
  // O navegador descarta toques até ~300ms depois de um arrasto (nas duas
  // versões); 400ms depois, o próximo card já está pronto.
  await page.waitForTimeout(400);
  await revelar();
  await pausa(2500);
};
