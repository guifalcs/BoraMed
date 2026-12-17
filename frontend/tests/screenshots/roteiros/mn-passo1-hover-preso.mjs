// Rodada mobile-native, passo 1: hover que fica preso depois do toque.
// No celular o navegador aplica :hover no primeiro toque e não solta até tocar
// em outro lugar. Toques com `tap()` (o mesmo caminho de um dedo) e um ponto
// azul onde o dedo encosta.
export const nome = 'mn-passo1-hover-preso';

const PONTO = () => {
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
  const tocar = (loc) => tenta(async () => {
    await loc.waitFor({ timeout: 4000 }); await loc.scrollIntoViewIfNeeded(); await pausa(400);
    await loc.tap();
  });
  await page.addInitScript(PONTO);

  // Perfil: os cards de conquista não são clicáveis, mas o toque deixava o anel colorido preso.
  await page.goto(`${url}/dashboard/perfil`, { waitUntil: 'networkidle' });
  await pausa(600);
  const cards = page.locator('.perfil-conquista-card:not(.perfil-conquista-card--locked)');
  await tenta(async () => { await cards.first().scrollIntoViewIfNeeded(); await page.mouse.wheel(0, 120); });
  await pausa(800);
  await tocar(cards.nth(0));
  await pausa(1800);
  await tocar(cards.nth(1));
  await pausa(1800);

  // Suporte: aba e pergunta frequente ficavam com fundo cinza depois do toque.
  await tocar(page.locator('.widget-btn'));
  await pausa(1200);
  await tocar(page.locator('.drawer-tab').nth(1));
  await pausa(1500);
  await tocar(page.locator('.drawer-tab').nth(2));
  await pausa(1500);
  await tocar(page.locator('.faq-question').first());
  await pausa(1500);
  await tocar(page.locator('.faq-question').first());
  await pausa(2200);
};
