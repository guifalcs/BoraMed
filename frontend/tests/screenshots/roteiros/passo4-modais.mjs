// Passo 4: modais e gaveta. Paywall (item bloqueado da navegação) e gaveta do
// suporte, abrindo e fechando, normal e em câmera lenta.
// Rodar com usuário sem assinatura: LOGIN_EMAIL=flashcard-sem-assinatura@boramed.com
// Esse usuário entra com o modal de dados obrigatórios: o roteiro o preenche e
// fecha (a saída do modal também é parte do passo). Depois, devolver ao banco:
//   update profiles set faculdade_unidade = null, periodo = null where id = <usuário>;
//   delete from user_onboarding_state where user_id = <usuário>;
//   delete from pesquisa_dispensa where user_id = <usuário> and dispensado_em > <início da gravação>;
//   (o usuário do seed já tem dispensas próprias: não apagar as anteriores)
export const nome = 'passo4-modais';

const visivel = (loc) => loc.filter({ visible: true }).first();

export default async (page, { mobile, velocidade, pausa }) => {
  const toque = (loc) => (mobile ? loc.tap() : loc.click());
  const bloqueado = visivel(page.getByRole('button', { name: /plano Avançado/i }));
  const fecharPaywall = visivel(page.getByRole('dialog').getByRole('button', { name: 'Fechar' }));
  const suporte = page.getByRole('button', { name: 'Abrir suporte' });
  const fecharGaveta = visivel(page.getByRole('dialog', { name: 'Suporte' }).getByRole('button', { name: 'Fechar' }));

  const rodada = async (ms) => {
    await toque(bloqueado); await pausa(ms);
    await toque(fecharPaywall); await pausa(ms);
    await toque(suporte); await pausa(ms);
    await toque(fecharGaveta); await pausa(ms);
  };

  // Modal de dados obrigatórios: preenche e fecha (saída em câmera lenta).
  await pausa(1200);
  const dados = page.getByRole('dialog', { name: 'Complete seus dados' });
  for (const campo of ['Unidade Afya', 'Período']) {
    await toque(dados.getByRole('button', { name: campo }));
    await pausa(700);
    await toque(page.getByRole('option').first());
    await pausa(500);
  }
  await velocidade(0.25);
  await toque(dados.getByRole('button', { name: 'Continuar' }));
  await pausa(1800);
  await velocidade(1);
  // Depois dos dados abre o tour (fora do escopo); ao pulá-lo entra a pesquisa
  // rápida, que é modal deste passo: entrada e saída em câmera lenta.
  await toque(page.getByRole('button', { name: /pular por enquanto/i }));
  await velocidade(0.25);
  const agoraNao = page.getByRole('dialog', { name: 'Pesquisa rápida' }).getByRole('button', { name: /agora não/i });
  await agoraNao.waitFor({ timeout: 10000 });
  await pausa(2500);
  await toque(agoraNao);
  await pausa(2000);
  await velocidade(1);

  await pausa(500);
  await rodada(1000);
  await velocidade(0.25);
  await rodada(2400);
  await velocidade(1);
};
