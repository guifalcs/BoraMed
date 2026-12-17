// Rodada break-ui, correções: a aluna "pior caso" (tests/break-ui/pior-caso.sql)
// nos dois lados, antes e depois. Mesmo percurso do diagnóstico, mais um toque
// no nome longo do ranking (mostra o nome inteiro).
//   ANTES_EMAIL=DEPOIS_EMAIL=maria.eduarda.albuquerque.vasconcellos@aluno.medicina-exemplo.edu.br
export const nome = 'bu-passo1-correcoes';

export default async (page, { url, pausa }) => {
  const tenta = async (fn) => { try { await fn(); } catch { /* lado sem o elemento: segue sincronizado */ } };
  const fecharPopups = async () => {
    for (const n of [/agora não/i, /pular por enquanto/i]) {
      const bt = page.getByRole('button', { name: n }).first();
      if (await bt.isVisible().catch(() => false)) await bt.click();
    }
  };
  const rolarAte = (loc) => tenta(async () => { await loc.first().evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'smooth' })); });

  // Início: cartão de progresso com XP grande.
  await page.goto(`${url}/dashboard`, { waitUntil: 'networkidle' });
  await fecharPopups();
  await pausa(1200);
  await page.mouse.wheel(0, 300);
  await pausa(2200);

  // Sino: contagem de não lidas.
  await page.evaluate(() => scrollTo({ top: 0 }));
  await tenta(() => page.locator('.sino-btn').filter({ visible: true }).first().tap());
  await pausa(2500);

  // Competitivo: ranking com nomes longos, só e-mail, 2 letras.
  await page.goto(`${url}/dashboard/competitivo`, { waitUntil: 'networkidle' });
  await fecharPopups();
  await pausa(600);
  await rolarAte(page.locator('.my-position'));
  await pausa(2500);
  await tenta(() => page.locator('.rank-nome').first().tap());
  await pausa(2200);
  await page.mouse.wheel(0, 420);
  await pausa(2500);

  // Perfil: campos e cartão competitivo.
  await page.goto(`${url}/dashboard/perfil`, { waitUntil: 'networkidle' });
  await fecharPopups();
  await pausa(600);
  await rolarAte(page.locator('.dados-email-field'));
  await pausa(2800);
  await rolarAte(page.locator('.perfil-competitivo-card'));
  await pausa(2800);
  await rolarAte(page.locator('.perfil-conquista-card'));
  await pausa(2500);
};
