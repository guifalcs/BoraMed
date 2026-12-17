// Rodada interrupt-ui, passo 2: fechar e reabrir logo em seguida (sino,
// suporte, janela de planos), em câmera lenta só nesse trecho. Antes: o painel
// novo nascia do zero (piscava ou voltava da borda). Depois: continua de onde
// o velho estava. ANTES_EMAIL=DEPOIS_EMAIL=aluno-notas@boramed.com
export const nome = 'in-passo2-reabrir';

export default async (page, { url, pausa }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Animation.enable');
  const lento = (r) => cdp.send('Animation.setPlaybackRate', { playbackRate: r });
  const centro = async (sel) => {
    const r = await page.locator(sel).locator('visible=true').first().boundingBox();
    return [Math.min(r.x + r.width / 2, 382), Math.min(r.y + r.height / 2, 836)];
  };
  // toque cru, sem esperas entre início e fim
  const toque = async ([x, y]) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  async function fecharEReabrir(gatilho, fechar) {
    const g = await centro(gatilho);
    await toque(g);
    await pausa(1200);
    const f = fechar ? await centro(fechar) : g;
    await lento(0.3);
    await toque(f);
    await page.waitForTimeout(60);
    await toque(g);
    await page.waitForTimeout(2200);
    await lento(1);
    await pausa(600);
    await toque(f); // fecha de vez
    await pausa(900);
  }

  await page.goto(`${url}/dashboard`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await pausa(600);
  await fecharEReabrir('.sino-btn', null);
  await fecharEReabrir('.widget-btn', '.drawer-close');
  await fecharEReabrir('.bottom-nav-item--bloqueado', 'button:text-is("Agora não")');
  await pausa(600);
};
