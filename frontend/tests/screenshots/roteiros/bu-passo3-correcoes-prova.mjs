// Rodada break-ui, parte 2 (correções): a aluna "pior caso" nos dois lados.
//   ANTES_EMAIL=DEPOIS_EMAIL=maria.eduarda.albuquerque.vasconcellos@aluno.medicina-exemplo.edu.br
//   PIOR_TENTATIVA=<tentativa finalizada>  PIOR_EM_ANDAMENTO=<tentativa em andamento>
export const nome = 'bu-passo3-correcoes-prova';

const PROVA = 'b4e4ca52-0000-0000-0000-0000000000f0';
const DECK = 'b4e4ca52-0000-0000-0000-0000000000d1';

export default async (page, { url, pausa }) => {
  const tenta = async (fn) => { try { await fn(); } catch { /* segue sincronizado */ } };
  const rolar = (loc) => tenta(async () => { if (await loc.count()) await loc.first().evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'smooth' })); });
  const fin = process.env['PIOR_TENTATIVA'];
  const and = process.env['PIOR_EM_ANDAMENTO'];

  // Prova em andamento: cabeçalho com o nome da prova.
  await page.goto(`${url}/dashboard/simulados/${PROVA}/tentativa/${and}`, { waitUntil: 'networkidle' });
  await pausa(2500);

  // Revisão: título + tabela; arrasta a tabela para ver a coluna do lactato.
  await page.goto(`${url}/dashboard/simulados/${PROVA}/tentativa/${fin}/revisao`, { waitUntil: 'networkidle' });
  await pausa(2200);
  await rolar(page.locator('table'));
  await pausa(1500);
  await tenta(async () => {
    const t = page.locator('table').first();
    await t.evaluate((e) => e.scrollTo({ left: e.scrollWidth, behavior: 'smooth' }));
  });
  await pausa(2500);

  // Caderno de erros: "Foco sugerido".
  await page.goto(`${url}/dashboard/caderno-de-erros`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await pausa(2200);

  // Flashcards: abas e verso longo.
  await page.goto(`${url}/dashboard/flashcards`, { waitUntil: 'networkidle' });
  await pausa(2000);
  await page.goto(`${url}/dashboard/flashcards/${DECK}/estudar`, { waitUntil: 'networkidle' });
  await rolar(page.locator('app-flashcard-flip'));
  await pausa(1000);
  await tenta(() => page.locator('app-flashcard-flip').first().tap());
  await pausa(3000);
};
