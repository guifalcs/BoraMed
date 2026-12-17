// Rodada mobile-native, passo 2: áreas seguras do iPhone.
// Simula a barra de gestos (34px, como no iPhone com Face ID) pelo CDP e
// desenha a "pílula" por cima da página, para ver o que fica embaixo dela.
export const nome = 'mn-passo2-areas-seguras';

const IPHONE = () => {
  addEventListener('DOMContentLoaded', () => {
    const pilula = document.createElement('div');
    pilula.style.cssText = 'position:fixed;left:50%;bottom:8px;width:134px;height:5px;margin-left:-67px;border-radius:3px;background:#111;z-index:2147483647;pointer-events:none';
    document.documentElement.appendChild(pilula);
  });
  addEventListener('touchstart', (e) => {
    for (const t of e.touches) {
      const d = document.createElement('div');
      d.style.cssText = `position:fixed;left:${t.clientX - 14}px;top:${t.clientY - 14}px;width:28px;height:28px;border-radius:50%;background:rgba(37,99,235,.45);z-index:2147483647;pointer-events:none;transition:opacity .5s .25s`;
      document.documentElement.appendChild(d);
      requestAnimationFrame(() => requestAnimationFrame(() => (d.style.opacity = '0')));
      setTimeout(() => d.remove(), 900);
    }
  }, { capture: true, passive: true });
};

export default async (page, { url, pausa }) => {
  const tenta = async (fn) => { try { await fn(); } catch { /* lado sem o elemento: segue sincronizado */ } };
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, bottom: 34 } });
  await page.addInitScript(IPHONE);

  await page.goto(`${url}/dashboard`, { waitUntil: 'networkidle' });
  await pausa(2500);
  await tenta(() => page.locator('.bottom-nav-item').nth(1).tap());
  await page.waitForLoadState('networkidle');
  await pausa(2200);

  // Suporte: o rodapé da gaveta (WhatsApp) também ficava na faixa da barra de gestos.
  await tenta(() => page.locator('.widget-btn').tap());
  await pausa(2800);
};
