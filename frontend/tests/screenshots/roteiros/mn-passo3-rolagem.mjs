// Rodada mobile-native, passo 3: rolagem de dentro de uma lista que arrastava a
// página atrás ao chegar no fim (lista de temas do "Montar simulado").
// Arrastos com toque de verdade (CDP touchStart/Move/End) e ponto azul no dedo.
export const nome = 'mn-passo3-rolagem';

const PONTO = () => {
  let d;
  const pos = (t) => `left:${t.clientX - 14}px;top:${t.clientY - 14}px`;
  addEventListener('touchstart', (e) => {
    d = document.createElement('div');
    d.style.cssText = `position:fixed;${pos(e.touches[0])};width:28px;height:28px;border-radius:50%;background:rgba(37,99,235,.45);z-index:2147483647;pointer-events:none`;
    document.documentElement.appendChild(d);
  }, { capture: true, passive: true });
  addEventListener('touchmove', (e) => { if (d) d.style.cssText = d.style.cssText.replace(/left:[^;]+;top:[^;]+/, pos(e.touches[0])); }, { capture: true, passive: true });
  addEventListener('touchend', () => { d?.remove(); d = null; }, { capture: true, passive: true });
};

export default async (page, { url, pausa }) => {
  const cdp = await page.context().newCDPSession(page);
  await page.addInitScript(PONTO);
  const arrastar = async (x, y, dy) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 25; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - (dy * i) / 25 }] });
      await page.waitForTimeout(20);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };

  await page.goto(`${url}/dashboard/simulados/montar`, { waitUntil: 'networkidle' });
  const lista = page.locator('.max-h-64.overflow-y-auto').filter({ visible: true }).first();
  await lista.evaluate((e) => { e.scrollIntoView({ block: 'center' }); e.scrollTop = e.scrollHeight - e.clientHeight - 260; });
  await pausa(1500);
  const bx = await lista.boundingBox();
  const x = bx.x + bx.width / 2;
  const y = bx.y + bx.height / 2 + 80;
  // Rola a lista até o fim e continua arrastando: é aí que a página atrás andava.
  for (let i = 0; i < 4; i++) {
    await arrastar(x, y, 160);
    await pausa(900);
  }
  await pausa(1500);
};
