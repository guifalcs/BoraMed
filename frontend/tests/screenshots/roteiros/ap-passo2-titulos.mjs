// Rodada apple-design, passo 2: título grande do iOS nas telas principais,
// igual em todas; telas internas (deck, montar simulado) ficam no tamanho normal.
export const nome = 'ap-passo2-titulos';

export default async (page, { url, pausa }) => {
  for (const r of ['simulados', 'flashcards', 'caderno-de-erros', 'historico', 'materiais', 'perfil', 'simulados/montar']) {
    await page.goto(`${url}/dashboard/${r}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(700);
    await pausa(1800);
  }
};
