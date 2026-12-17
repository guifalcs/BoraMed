// Rodada break-ui, parte 2 (diagnóstico): telas de prova, revisão, caderno de
// erros e flashcards com a aluna de demonstração × a aluna "pior caso"
// (tests/break-ui/pior-caso.sql + pior-caso-prova.sql), em 320px.
// O lado é reconhecido pelas iniciais do avatar (FT = demo, ME = pior caso).
export const nome = 'bu-passo2-pior-caso-prova';

const IDS = {
  FT: { prova: 'bbbbbbbb-0003-0000-0000-000000000003', fin: '24ffa779-66ad-44fa-afa2-4cff2d7f1996', deck: 'f1a90000-0000-0000-0000-000000000003' },
  ME: { prova: 'b4e4ca52-0000-0000-0000-0000000000f0', fin: process.env['PIOR_TENTATIVA'] ?? '', deck: 'b4e4ca52-0000-0000-0000-0000000000d1' },
};

export default async (page, { url, pausa }) => {
  const tenta = async (fn) => { try { await fn(); } catch { /* lado sem o elemento: segue sincronizado */ } };
  const rolar = (loc) => tenta(async () => { if (await loc.count()) await loc.first().evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'smooth' })); });
  await page.goto(`${url}/dashboard`, { waitUntil: 'networkidle' });
  const quem = (await page.locator('app-ui-avatar').first().innerText().catch(() => 'FT')).trim() === 'ME' ? 'ME' : 'FT';
  const id = IDS[quem];
  await pausa(300);

  // Revisão: título longo espremido pelo botão, depois a tabela de exames.
  await page.goto(`${url}/dashboard/simulados/${id.prova}/tentativa/${id.fin}/revisao`, { waitUntil: 'networkidle' });
  await pausa(2500);
  await rolar(page.locator('table'));
  await pausa(3000);

  // Caderno de erros: cartão "Foco sugerido".
  await page.goto(`${url}/dashboard/caderno-de-erros`, { waitUntil: 'networkidle' });
  await pausa(2500);

  // Flashcards: verso longo.
  await page.goto(`${url}/dashboard/flashcards/${id.deck}/estudar`, { waitUntil: 'networkidle' });
  await pausa(1200);
  await rolar(page.locator('app-flashcard-flip'));
  await pausa(800);
  await tenta(() => page.locator('app-flashcard-flip').first().tap());
  await pausa(3000);
};
