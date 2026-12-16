// Passo 3: estojo do marca-texto (abrir/fechar por clique e pelo atalho G,
// paleta de cores) e aba do suporte, numa prova em andamento.
// Cria uma tentativa por lado: apagar depois (ver docs/ui/animacoes.md).
export const nome = 'passo3-grifo';

const PROVA = 'bbbbbbbb-0004-0000-0000-000000000004'; // Treino Nacional — Cardiologia (seed)

export default async (page, { mobile, velocidade, pausa, url }) => {
  await page.goto(`${url}/dashboard/simulados/${PROVA}`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /^Iniciar/ }).first().click();
  // Se houver escolha de modo, confirma a padrão.
  const confirmar = page.getByRole('button', { name: /começar|iniciar|confirmar/i }).filter({ visible: true });
  await page.waitForURL(/\/tentativa\//, { timeout: 8000 }).catch(async () => {
    await confirmar.last().click();
    await page.waitForURL(/\/tentativa\//);
  });
  await page.waitForLoadState('networkidle');

  const barra = page.getByRole('toolbar', { name: 'Marca-texto' });
  const toggle = barra.getByRole('button').first();
  const toque = (loc) => (mobile ? loc.tap() : loc.click());
  const espectro = page.getByRole('button', { name: 'Escolher outra cor para grifar' });

  const rodada = async (ms) => {
    if (!mobile) {
      // Hover no estojo guardado: ele sai da borda; e na aba do suporte logo abaixo.
      await barra.hover(); await pausa(ms);
      await page.mouse.move(400, 300); await pausa(ms);
      await page.getByRole('button', { name: 'Abrir suporte' }).hover(); await pausa(ms);
      await page.mouse.move(400, 300); await pausa(ms);
    }
    await toque(toggle); await pausa(ms);          // abre o estojo
    await toque(espectro); await pausa(ms);        // abre a paleta
    await toque(espectro); await pausa(ms);        // fecha a paleta
    await toque(toggle); await pausa(ms);          // guarda o estojo
    if (!mobile) {
      await page.keyboard.press('g'); await pausa(ms); // atalho abre
      await page.keyboard.press('g'); await pausa(ms); // atalho guarda
    }
  };

  await pausa(400);
  await rodada(900);
  await velocidade(0.25);
  await rodada(2600);
  await velocidade(1);
};
