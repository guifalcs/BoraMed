// Passo 5: chevrons que giram (grade de questões no celular, comentários,
// FAQ do suporte) e toast com entrada e saída, numa prova em andamento.
// O toast é forçado derrubando o salvamento da resposta (page.route).
// Cria uma tentativa por lado: apagar depois (ver docs/ui/animacoes.md).
export const nome = 'passo5-icones';

const PROVA = 'bbbbbbbb-0004-0000-0000-000000000004'; // Treino Nacional — Cardiologia (seed)

export default async (page, { mobile, velocidade, pausa, url }) => {
  await page.goto(`${url}/dashboard/simulados/${PROVA}`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /^Iniciar/ }).first().click();
  const confirmar = page.getByRole('button', { name: /começar|iniciar|confirmar/i }).filter({ visible: true });
  await page.waitForURL(/\/tentativa\//, { timeout: 8000 }).catch(async () => {
    await confirmar.last().click();
    await page.waitForURL(/\/tentativa\//);
  });
  await page.waitForLoadState('networkidle');

  const toque = (loc) => (mobile ? loc.tap() : loc.click());
  const comentarios = page.getByRole('button', { name: /^Comentários/ });
  const grade = page.getByRole('button', { name: /Abrir grade de questões/ }).filter({ visible: true });

  const chevrons = async (ms) => {
    if (mobile) {
      await toque(grade); await pausa(ms);
      await toque(grade); await pausa(ms);
    }
    await comentarios.scrollIntoViewIfNeeded();
    await toque(comentarios); await pausa(ms);
    await toque(comentarios); await pausa(ms);
    await page.evaluate(() => window.scrollTo(0, 0)); await pausa(300);
  };

  await pausa(400);
  await chevrons(900);
  await velocidade(0.25);
  await chevrons(1800);
  await velocidade(1);

  // Toast: salvar resposta falha → aparece; fechar no X → sai.
  await page.route('**/rpc/salvar_resposta_tentativa', (r) => r.abort());
  for (const ms of [1500, 3500]) {
    if (ms > 1500) await velocidade(0.3);
    await page.keyboard.press('a');
    await pausa(ms);
    await toque(page.getByRole('button', { name: 'Fechar notificação' }).first());
    await pausa(ms);
  }
  await velocidade(1);
  await page.unroute('**/rpc/salvar_resposta_tentativa');

  // FAQ do suporte: chevron de cada pergunta.
  await toque(page.getByRole('button', { name: 'Abrir suporte' }));
  await pausa(700);
  const gaveta = page.getByRole('dialog', { name: 'Suporte' });
  await toque(gaveta.getByRole('button', { name: 'FAQ', exact: true }));
  await pausa(600);
  const pergunta = gaveta.locator('.faq-question').first();
  await toque(pergunta); await pausa(900);
  await toque(pergunta); await pausa(700);
  await velocidade(0.25);
  await toque(pergunta); await pausa(1800);
  await toque(pergunta); await pausa(1800);
  await velocidade(1);
};
