// Rodada remove-animations, passo 1: início (anel e barras não se redesenham
// do zero; gradiente do topo parado) e caderno de erros (sem brilho correndo
// nos cards). ANTES_EMAIL=DEPOIS_EMAIL=flashcard-tester (padrão do gravador)
export const nome = 'rm-passo1-decoracao';

export default async (page, { url, pausa }) => {
  await page.goto(`${url}/dashboard`, { waitUntil: 'networkidle' });
  await pausa(5000);
  await page.mouse.wheel(0, 500);
  await pausa(2500);
  await page.goto(`${url}/dashboard/caderno-de-erros`, { waitUntil: 'networkidle' });
  await pausa(5000);
};
