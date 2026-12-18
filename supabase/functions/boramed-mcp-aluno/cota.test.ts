import { assertEquals, assertStringIncludes } from '@std/assert'
import { linkRevisao, linkTentativa, mensagemErro, MSG_BANIDO, MSG_PLANO, passaPelaFlag, PESOS, SITE } from './cota.ts'

Deno.test('pesos: leitura 1, ações 5, quickstart 0', () => {
  assertEquals(PESOS.boramed_quickstart, 0)
  for (const f of ['meu_desempenho', 'listar_temas', 'listar_minhas_tentativas', 'minhas_notas', 'gabaritos_publicados'] as const) assertEquals(PESOS[f], 1)
  for (const f of ['gerar_simulado', 'revisar_tentativa', 'criar_deck_flashcards'] as const) assertEquals(PESOS[f], 5)
})

Deno.test('links apontam para as rotas reais do app', () => {
  assertEquals(linkTentativa('p1', 't1'), `${SITE}/dashboard/simulados/p1/tentativa/t1`)
  assertEquals(linkRevisao('p1', 't1'), `${SITE}/dashboard/simulados/p1/tentativa/t1/revisao`)
})

Deno.test('flag: fechada só admin; aberta só exatamente "true"', () => {
  assertEquals(passaPelaFlag('true', 'aluno'), true)
  assertEquals(passaPelaFlag(undefined, 'aluno'), false)
  assertEquals(passaPelaFlag('TRUE', 'aluno'), false)
  assertEquals(passaPelaFlag('1', null), false)
  assertEquals(passaPelaFlag(undefined, 'admin'), true)
  assertEquals(passaPelaFlag('false', 'super_admin'), true)
  assertEquals(passaPelaFlag(undefined, undefined), false)
})

Deno.test('erros do banco viram frases em português', () => {
  assertStringIncludes(mensagemErro({ code: 'P0030', message: 'mcp_aluno_limite_diario' }), 'limite diário')
  assertEquals(mensagemErro({ code: 'P0011', message: 'mcp_aluno_plano_avancado' }), MSG_PLANO)
  assertEquals(mensagemErro({ code: 'P0015', message: 'tier_upgrade_required: recurso disponivel apenas no plano Avancado' }), MSG_PLANO)
  assertEquals(mensagemErro({ code: 'P0009', message: 'mcp_aluno_banido' }), MSG_BANIDO)
  assertStringIncludes(mensagemErro({ code: 'P0002', message: 'mcp_tentativa_nao_encontrada' }), 'listar_minhas_tentativas')
  assertStringIncludes(mensagemErro({ code: 'P0005', message: 'mcp_tentativa_nao_finalizada' }), 'finalizada')
  assertStringIncludes(mensagemErro({ code: 'P0006', message: 'Quantidade deve ser entre 1 e 50' }), 'Quantidade deve ser entre 1 e 50')
  assertStringIncludes(mensagemErro({}), 'erro inesperado')
})

Deno.test('pesos: tabela inteira, sem ferramenta nova sem peso decidido', () => {
  assertEquals(
    { ...PESOS },
    {
      boramed_quickstart: 0,
      meu_desempenho: 1,
      listar_temas: 1,
      listar_minhas_tentativas: 1,
      minhas_notas: 1,
      gabaritos_publicados: 1,
      gerar_simulado: 5,
      revisar_tentativa: 5,
      criar_deck_flashcards: 5,
    },
  )
})

Deno.test('erros: o código SQLSTATE basta, mesmo com mensagem diferente ou vazia', () => {
  assertStringIncludes(mensagemErro({ code: 'P0030', message: 'qualquer coisa' }), '200 pontos')
  assertStringIncludes(mensagemErro({ code: 'P0030', message: null }), 'volta amanhã')
  assertEquals(mensagemErro({ code: 'P0011', message: null }), MSG_PLANO)
  assertEquals(mensagemErro({ code: 'P0009', message: 'qualquer coisa' }), MSG_BANIDO)
})

Deno.test('erros: o prefixo da mensagem basta, sem código', () => {
  assertStringIncludes(mensagemErro({ message: 'mcp_aluno_limite_diario' }), 'limite diário')
  assertEquals(mensagemErro({ message: 'mcp_aluno_plano_avancado' }), MSG_PLANO)
  assertEquals(mensagemErro({ message: 'mcp_aluno_banido' }), MSG_BANIDO)
  assertEquals(mensagemErro({ message: 'free_limit_reached' }), MSG_PLANO)
})

Deno.test('erros: P0001 sem outra pista é sessão expirada; mensagem desconhecida é repassada', () => {
  assertStringIncludes(mensagemErro({ code: 'P0001', message: 'não autenticado' }), 'Reconecte')
  assertEquals(mensagemErro({ code: '42501', message: 'permission denied' }), 'Não foi possível concluir: permission denied')
})

Deno.test('mensagens de plano e limite apontam para o site oficial, sem prometer o que não há', () => {
  assertStringIncludes(MSG_PLANO, `${SITE}/planos`)
  assertStringIncludes(MSG_PLANO, 'Avançado')
})
