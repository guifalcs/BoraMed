// Passo 1: menu do perfil, sino e select (abrir/fechar), normal e em câmera lenta.
export const nome = 'passo1-menus';

const visivel = (loc) => loc.filter({ visible: true }).first();

export default async (page, { mobile, velocidade, pausa }) => {
  const toque = async (loc) => (mobile ? loc.tap() : loc.click());
  const fora = async () => {
    // Fecha tocando numa área vazia (o backdrop do menu cobre a tela).
    if (mobile) await page.touchscreen.tap(30, 420);
    else await page.mouse.click(900, 450);
  };
  const avatar = visivel(page.getByRole('button', { name: /menu do perfil/i }));
  const sino = visivel(page.getByRole('button', { name: /notifica/i }));

  const ciclo = async (espera) => {
    await toque(avatar); await pausa(espera);
    await fora(); await pausa(espera);
    await toque(sino); await pausa(espera);
    await toque(sino); await pausa(espera);
  };

  await pausa(600);
  await ciclo(900);
  await velocidade(0.2);
  await ciclo(2200);
  await velocidade(1);

  // Select: Flashcards › Comunidade › "Ordenar por".
  await page.goto(page.url().replace(/\/dashboard.*/, '/dashboard/flashcards'), { waitUntil: 'networkidle' });
  await toque(page.getByRole('tab', { name: /comunidade/i }).or(page.getByRole('button', { name: /comunidade/i })).first());
  await pausa(800);
  const select = page.getByRole('button', { name: /ordenar por/i });
  await select.scrollIntoViewIfNeeded();
  await toque(select); await pausa(900);
  await toque(select); await pausa(700);
  await velocidade(0.2);
  await toque(select); await pausa(2000);
  await toque(select); await pausa(1600);
  await velocidade(1);
};
