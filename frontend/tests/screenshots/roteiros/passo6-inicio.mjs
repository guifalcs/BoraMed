// Passo 6: tela de início. Entrada em cascata (primeira visita x volta pela
// navegação), hover que agora levanta os cards e toque que afunda.
export const nome = 'passo6-inicio';

export default async (page, { mobile, velocidade, pausa, segurar, url }) => {
  const link = (nome) => page.getByRole('link', { name: nome, exact: true }).filter({ visible: true }).first();
  const ranking = page.getByRole('link', { name: /ranking/i }).filter({ visible: true }).first();

  // 1. Primeira visita (recarrega a página), em câmera lenta.
  await velocidade(0.35);
  await page.goto(`${url}/dashboard`, { waitUntil: 'commit' });
  await pausa(4000);
  await velocidade(1);
  await pausa(600);

  // 2. Vai a Simulados e volta: antes a cascata roda de novo, depois não.
  for (let i = 0; i < 2; i++) {
    await link('Simulados').click(); await pausa(1300);
    await link('Início').click(); await pausa(1800);
  }

  // 3. Hover (desktop) e toque nos cards.
  await ranking.scrollIntoViewIfNeeded(); await pausa(600);
  if (!mobile) {
    await ranking.hover(); await pausa(1200);
    await page.mouse.move(5, 5); await pausa(900);
  }
  await velocidade(0.3);
  await segurar(ranking, 1500); await pausa(1500);
  await velocidade(1);
  // Volta sem seguir o link (o toque não deve navegar no vídeo).
  if (!page.url().endsWith('/dashboard')) { await page.goBack(); await pausa(1200); }
};
