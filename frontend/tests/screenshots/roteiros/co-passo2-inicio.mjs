// Rodada choreograph, passo 2: entrada dos blocos do início (1ª visita da
// sessão; o recarregar zera a flag), normal e a 25%.
export const nome = 'co-passo2-inicio';

export default async (page, { url, pausa }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Animation.enable');
  await page.goto(`${url}/dashboard`, { waitUntil: 'networkidle' });
  await pausa(1500);
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 0.25 });
  await page.reload({ waitUntil: 'commit' });
  await pausa(5000);
};
