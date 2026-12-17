// Rodada apple-design, passo 4: com a resposta à mostra, arrastar o flashcard
// para a direita = Acertei, para a esquerda = Errei.
export const nome = 'ap-passo4-arrastar-flashcard';

const DECK = 'f1a90000-0000-0000-0000-000000000003';

export default async (page, { url, pausa }) => {
  const cdp = await page.context().newCDPSession(page);
  const toque = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const tenta = async (fn) => { try { await fn(); } catch { /* segue sincronizado */ } };
  async function arrastar(dx, passos, espera) {
    const bb = await page.locator('.exec-card').boundingBox();
    if (!bb) return;
    const x = bb.x + bb.width / 2, y = bb.y + bb.height / 2;
    await toque('touchStart', x, y);
    for (let i = 1; i <= passos; i++) { await toque('touchMove', x + (dx * i) / passos, y); if (espera) await page.waitForTimeout(espera); }
    if (espera) await page.waitForTimeout(350);
    await toque('touchEnd');
  }
  const revelar = () => tenta(() => page.getByRole('button', { name: /mostrar resposta/i }).tap({ timeout: 1500 }));

  await page.goto(`${url}/dashboard/flashcards/${DECK}/estudar`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await pausa(1200);
  await revelar();
  await pausa(1500);
  await arrastar(110, 10, 40); // pouco: o selo aparece e o card volta
  await pausa(1800);
  await arrastar(250, 16, 30); // bastante para a direita: Acertei
  await pausa(1800);
  await revelar();
  await pausa(1500);
  await arrastar(-90, 4, 0); // peteleco para a esquerda: Errei
  await pausa(2200);
};
