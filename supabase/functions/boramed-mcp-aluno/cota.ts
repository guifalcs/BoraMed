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
export const MSG_ERRO_GENERICO = 'Não foi possível concluir agora. Tente de novo.'

export type Acesso = { ok: true } | { ok: false; status: 403; mensagem: string }

/** Porta da Edge Function, nesta ordem: banido, flag fechada (só admin passa), plano Avançado (nivel_acesso já conta admin como avançado). */
export function decidirAcesso(
  { banido, papel, nivel, flag }: { banido: boolean | null | undefined; papel: string | null | undefined; nivel: unknown; flag: string | undefined },
): Acesso {
  if (banido) return { ok: false, status: 403, mensagem: MSG_BANIDO }
  if (!passaPelaFlag(flag, papel)) return { ok: false, status: 403, mensagem: MSG_FLAG_FECHADA }
  if (nivel !== 'avancado') return { ok: false, status: 403, mensagem: MSG_PLANO }
  return { ok: true }
}

export function mensagemLimite(limite?: number | null): string {
  const teto = typeof limite === 'number' && Number.isFinite(limite) ? ` (${limite} pontos)` : ''
  return `Você atingiu o limite diário de uso da integração com a IA${teto}. Ele volta amanhã; enquanto isso, continue estudando direto na plataforma.`
}

/** Cabe o peso no que sobra do dia? Só leitura: o débito de verdade é mcp_aluno_autorizar, depois que a ferramenta deu certo. */
export function cabeNaCota(uso: { usado?: unknown; limite?: unknown } | null | undefined, peso: number): { cabe: true } | { cabe: false; limite: number } {
  const usado = Number(uso?.usado)
  const limite = Number(uso?.limite)
  if (!Number.isFinite(usado) || !Number.isFinite(limite)) return { cabe: false, limite: NaN } // sem leitura confiável, não executa
  return usado + peso <= limite ? { cabe: true } : { cabe: false, limite }
}

export type ErroRpc = { code?: string | null; message?: string | null; details?: string | null }

// Mensagens de regra de negócio das RPCs existentes que ajudam o aluno e não vazam nada interno.
const MENSAGENS_DE_NEGOCIO = ['Nenhuma questao encontrada', 'Limite de 50 decks', 'Titulo contem', 'Descricao contem']

/** Traduz o erro de uma RPC (PostgREST) para uma frase que a IA repassa ao aluno. Erro desconhecido vira frase genérica e vai para o log. */
export function mensagemErro(erro: ErroRpc): string {
  const msg = erro.message ?? ''
  if (erro.code === 'P0030' || msg.startsWith('mcp_aluno_limite_diario')) return mensagemLimite(Number.parseInt(erro.details ?? '', 10))
  if (erro.code === 'P0011' || msg.startsWith('mcp_aluno_plano_avancado') || msg.startsWith('tier_upgrade_required') || msg.startsWith('subscription_required')) return MSG_PLANO
  if (erro.code === 'P0009' || msg.startsWith('mcp_aluno_banido')) return MSG_BANIDO
  if (msg.startsWith('mcp_tentativa_nao_encontrada')) return 'Tentativa não encontrada. Use listar_minhas_tentativas para ver os ids das suas tentativas.'
  if (erro.code === 'P0031' || msg.startsWith('mcp_tentativa_visualizar')) return 'Esta tentativa foi só de visualização da prova, sem respostas do aluno. Não há o que revisar.'
  if (msg.startsWith('mcp_tentativa_nao_finalizada')) return 'Esta tentativa ainda não foi finalizada. A revisão só abre depois que o aluno termina o simulado na plataforma.'
  if (msg.startsWith('free_limit_reached')) return MSG_PLANO
  if (erro.code === 'P0001') return 'Sessão expirada. Reconecte o BoraMed na sua IA.'
  const negocio = MENSAGENS_DE_NEGOCIO.find((prefixo) => msg.startsWith(prefixo))
  if (negocio) return msg
  console.error('mcp-aluno: erro de RPC sem tradução', erro)
  return MSG_ERRO_GENERICO
}

export type Card = { frente: string; verso: string }

/** Parâmetros de flashcards_criar_deck. O deck do MCP é SEMPRE privado; frente/verso vazios (ou só espaços) são recusados. */
export function montarPayloadDeck(titulo: string, descricao: string | undefined, cards: Card[]): Record<string, unknown> {
  const limpos = cards.map((c) => ({ frente: c.frente.trim(), verso: c.verso.trim() }))
  if (limpos.length === 0) throw new Error('O deck precisa de ao menos 1 card.')
  if (limpos.some((c) => !c.frente || !c.verso)) throw new Error('Todo card precisa de frente e verso com texto.')
  const t = titulo.trim()
  if (t.length < 3) throw new Error('O título do deck precisa de ao menos 3 caracteres.')
  return { p_titulo: t, p_descricao: descricao?.trim() || null, p_publico: false, p_cards: limpos }
}

type SimuladoGerado = { prova_id: string; tentativa: { id: string }; questoes?: Array<{ temas?: Array<{ nome?: string }> }> }

/** O que a IA recebe de gerar_simulado: ids, quantidade, nomes de temas e o link. NUNCA enunciado, alternativa ou gabarito. */
export function resumirSimulado(data: SimuladoGerado, quantidadePedida: number) {
  const temas = [...new Set((data.questoes ?? []).flatMap((q) => (q.temas ?? []).map((t) => t.nome ?? '')).filter(Boolean))]
  return {
    prova_id: data.prova_id,
    tentativa_id: data.tentativa.id,
    quantidade: data.questoes?.length ?? quantidadePedida,
    temas,
    link: linkTentativa(data.prova_id, data.tentativa.id),
    instrucao: 'Entregue o link ao aluno para resolver na plataforma. Depois de finalizar, use revisar_tentativa com o tentativa_id.',
  }
}
