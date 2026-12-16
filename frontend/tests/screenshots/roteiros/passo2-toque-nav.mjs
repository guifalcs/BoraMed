// Passo 2: feedback de toque na navegação (abas, menu lateral, avatar, sino).
// Cada toque é segurado ~350ms para o estado pressionado aparecer no vídeo.
export const nome = 'passo2-toque-nav';

const visivel = (loc) => loc.filter({ visible: true }).first();

export default async (page, { mobile, velocidade, pausa, segurar }) => {
  const link = (nome) => visivel(page.getByRole('link', { name: nome, exact: true }));
  const avatar = visivel(page.getByRole('button', { name: /menu do perfil/i }));
  const sino = visivel(page.getByRole('button', { name: /notifica/i }));

  const rodada = async (ms) => {
    await segurar(link('Início'), ms); await pausa(500);
    await segurar(link('Simulados'), ms); await pausa(1000);
    await segurar(link('Flashcards'), ms); await pausa(1000);
    await segurar(link('Início'), ms); await pausa(1000);
    await segurar(sino, ms); await pausa(700);
    await segurar(sino, ms); await pausa(500);
    await segurar(avatar, ms); await pausa(700);
    await segurar(avatar, ms); await pausa(600);
  };

  await pausa(500);
  await rodada(350);
  await velocidade(0.25);
  await rodada(1100);
  await velocidade(1);
};
