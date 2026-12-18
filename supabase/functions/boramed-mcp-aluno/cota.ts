// Regras puras do MCP do aluno: pesos da cota diária, links e tradução de erros.
// A cota em si (200 pontos/dia) e a trava de plano moram no banco (mcp_aluno_autorizar);
// aqui só o que o servidor precisa para cobrar o peso certo e falar em português.

export const SITE = 'https://www.boramedoficial.com.br'

/** Peso (em pontos) de cada ferramenta. Leitura = 1; o que grava ou monta algo = 5; quickstart é grátis. */
export const PESOS = {
  boramed_quickstart: 0,
  meu_desempenho: 1,
  listar_temas: 1,
  listar_minhas_tentativas: 1,
  minhas_notas: 1,
  gabaritos_publicados: 1,
  gerar_simulado: 5,
  revisar_tentativa: 5,
  criar_deck_flashcards: 5,
} as const

export type Ferramenta = keyof typeof PESOS

export function linkTentativa(provaId: string, tentativaId: string): string {
  return `${SITE}/dashboard/simulados/${provaId}/tentativa/${tentativaId}`
}

export function linkRevisao(provaId: string, tentativaId: string): string {
  return `${linkTentativa(provaId, tentativaId)}/revisao`
}

/** Fora da flag (MCP_ALUNO_ABERTO !== 'true') só admin passa; com ela aberta, quem decide é o plano. */
export function passaPelaFlag(flag: string | undefined, papel: string | null | undefined): boolean {
  if (flag === 'true') return true
  return papel === 'admin' || papel === 'super_admin'
}

export const MSG_FLAG_FECHADA = 'O BoraMed com sua IA ainda não está liberado para a sua conta. Em breve ele abre para os alunos do plano Avançado.'
export const MSG_PLANO = 'Conectar sua IA ao BoraMed é um recurso do plano Avançado. Veja os planos em ' + SITE + '/planos.'
export const MSG_BANIDO = 'Sua conta está suspensa e não pode usar esta integração.'

export type ErroRpc = { code?: string | null; message?: string | null }

/** Traduz o erro de uma RPC (PostgREST) para uma frase que a IA repassa ao aluno. */
export function mensagemErro(erro: ErroRpc): string {
  const msg = erro.message ?? ''
  if (erro.code === 'P0030' || msg.startsWith('mcp_aluno_limite_diario')) {
    return 'Você atingiu o limite diário de uso da integração com a IA (200 pontos). Ele volta amanhã; enquanto isso, continue estudando direto na plataforma.'
  }
  if (erro.code === 'P0011' || msg.startsWith('mcp_aluno_plano_avancado') || msg.startsWith('tier_upgrade_required')) return MSG_PLANO
  if (erro.code === 'P0009' || msg.startsWith('mcp_aluno_banido')) return MSG_BANIDO
  if (msg.startsWith('mcp_tentativa_nao_encontrada')) return 'Tentativa não encontrada. Use listar_minhas_tentativas para ver os ids das suas tentativas.'
  if (msg.startsWith('mcp_tentativa_nao_finalizada')) return 'Esta tentativa ainda não foi finalizada. A revisão só abre depois que o aluno termina o simulado na plataforma.'
  if (msg.startsWith('free_limit_reached')) return MSG_PLANO
  if (erro.code === 'P0001') return 'Sessão expirada. Reconecte o BoraMed na sua IA.'
  return `Não foi possível concluir: ${msg || 'erro inesperado'}`
}
