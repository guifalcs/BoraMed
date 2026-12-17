// Rodada choreograph, passo 1: entrada da tela de resultado do simulado,
// 1x em velocidade normal e 1x a 25% (câmera lenta) para ver a ordem.
// ANTES_EMAIL=DEPOIS_EMAIL=usuário do pior-caso.sql (maria.eduarda…)
export const nome = 'co-passo1-resultado';

const URL_RES = '/dashboard/simulados/b4e4ca52-0000-0000-0000-0000000000f0/tentativa/bcd6ded1-3203-44f2-9b9b-3f37f04bc771/resultado';

export default async (page, { url, pausa }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Animation.enable');
  await page.goto(`${url}/dashboard`, { waitUntil: 'networkidle' });
  await pausa(600);
  await page.goto(`${url}${URL_RES}`, { waitUntil: 'commit' });
  await pausa(2500);
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 0.25 });
  await page.reload({ waitUntil: 'commit' });
  await pausa(5000);
};
