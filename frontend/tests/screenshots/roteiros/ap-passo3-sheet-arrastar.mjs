// Rodada apple-design, passo 3: no celular, o aviso de recurso pago (e avisos,
// pesquisa, trocar cartão) sobe de baixo como sheet e fecha arrastando a alça.
// Usuário sem assinatura: ANTES_EMAIL=DEPOIS_EMAIL=aluno-notas@boramed.com
export const nome = 'ap-passo3-sheet-arrastar';

export default async (page, { url, pausa }) => {
  const cdp = await page.context().newCDPSession(page);
  const toque = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const aberto = async () => (await page.locator('[role=dialog]').count()) > 0;
  // Mesmo ponto nos dois lados: centro do topo do card (onde fica a alça).
  async function arrastar(dy, passos, espera) {
    const card = await page.locator('[role=dialog] > div').first().boundingBox();
    if (!card) return;
    const x = card.x + card.width / 2, y = card.y + 12;
    await toque('touchStart', x, y);
    for (let i = 1; i <= passos; i++) { await toque('touchMove', x, y + (dy * i) / passos); if (espera) await page.waitForTimeout(espera); }
    if (espera) await page.waitForTimeout(250);
    await toque('touchEnd');
  }
  const abrir = async () => { await page.locator('.bottom-nav-item--bloqueado').first().tap(); };
  const fecharSeAberto = async () => { if (await aberto()) await page.getByRole('button', { name: 'Agora não' }).tap().catch(() => {}); };

  await page.goto(`${url}/dashboard`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await pausa(1000);

  await abrir();
  await pausa(2000);
  await arrastar(110, 12, 30); // puxão curto: volta
  await pausa(1800);
  await arrastar(330, 20, 30); // arrasto longo: fecha
  await pausa(1500);
  await fecharSeAberto();
  await pausa(1000);

  await abrir();
  await pausa(1800);
  await arrastar(70, 4, 0); // peteleco rápido: fecha
  await pausa(1500);
  await fecharSeAberto();
  await pausa(1200);
};
