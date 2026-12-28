// Abrir o sino marca como lido: o contador some sem clicar em nenhum aviso.
export const nome = 'notificacoes-sino';

export default async function roteiro(page, { pausa }) {
  const sino = page.locator('.sino-btn:visible').first();
  await pausa(1200);
  await sino.click();
  await pausa(2800);
  await page.keyboard.press('Escape');
  await pausa(1800);
  await sino.click();
  await pausa(1800);
}
