// Rodada remove-animations, passo 2: a barra de carregamento do topo só
// aparece se o carregamento passar de 200ms. Primeiro navegações rápidas
// (antes: piscava; depois: nada), depois rede lenta (as duas mostram a barra).
export const nome = 'rm-passo2-barra-topo';

export default async (page, { url, pausa }) => {
  const cdp = await page.context().newCDPSession(page);
  const ir = async (nome) => { await page.locator('.bottom-nav').getByText(nome, { exact: true }).click(); await pausa(1100); };
  await page.goto(`${url}/dashboard`, { waitUntil: 'networkidle' });
  await pausa(1000);
  for (const n of ['Simulados', 'Flashcards', 'Competitivo', 'Início', 'Flashcards', 'Competitivo']) await ir(n);
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 562, downloadThroughput: 180000, uploadThroughput: 84000 });
  for (const n of ['Início', 'Flashcards']) { await ir(n); await pausa(1500); }
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await pausa(500);
};
