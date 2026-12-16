// Passo 7: toque no resto do app (competitivo agora responde ao dedo,
// materiais, planos) e cards de conquista do perfil sem "levantar" no hover.
export const nome = 'passo7-toque-resto';

export default async (page, { mobile, velocidade, pausa, segurar, url }) => {
  const tenta = async (fn) => { try { await fn(); } catch { /* lado sem o elemento: segue sincronizado */ } };
  const visivel = (loc) => loc.filter({ visible: true }).first();
  const apertar = async (loc) => tenta(async () => {
    await loc.waitFor({ timeout: 4000 }); await loc.scrollIntoViewIfNeeded();
    await velocidade(0.3); await segurar(loc, 1400); await velocidade(1);
  });

  // Competitivo: antes o toque só respondia com mouse.
  await page.goto(`${url}/dashboard/competitivo`, { waitUntil: 'networkidle' });
  await pausa(800);
  await apertar(visivel(page.locator('.ranking-tabs button, .secondary-action, .primary-action')));
  await pausa(1500);

  // Materiais: card de categoria.
  await page.goto(`${url}/dashboard/materiais`, { waitUntil: 'networkidle' });
  await pausa(800);
  await apertar(visivel(page.locator('main button.group, main a.group')));
  await pausa(1500);

  // Planos: botão de assinar.
  await page.goto(`${url}/planos`, { waitUntil: 'networkidle' });
  await pausa(800);
  await apertar(visivel(page.getByRole('button', { name: /assinar|quero|escolher/i })));
  await pausa(1500);

  // Perfil: conquistas não são clicáveis, não devem levantar no hover.
  if (!mobile) {
    await page.goto(`${url}/dashboard/perfil`, { waitUntil: 'networkidle' });
    await pausa(800);
    await tenta(async () => {
      const card = visivel(page.locator('.perfil-conquista-card:not(.perfil-conquista-card--locked), .perfil-conquista-card'));
      await card.scrollIntoViewIfNeeded(); await pausa(500);
      await card.hover(); await pausa(1500); await page.mouse.move(5, 5);
    });
    await pausa(1200);
  }
};
