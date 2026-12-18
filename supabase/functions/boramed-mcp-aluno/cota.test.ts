import { assert, assertEquals, assertNotEquals, assertStringIncludes, assertThrows } from '@std/assert'
import {
  cabeNaCota, decidirAcesso, linkRevisao, linkTentativa, mensagemErro, mensagemLimite, montarPayloadDeck, MSG_BANIDO, MSG_ERRO_GENERICO,
  MSG_FLAG_FECHADA, MSG_PLANO, passaPelaFlag, PESOS, resumirSimulado, SITE,
} from './cota.ts'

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
  assertStringIncludes(mensagemErro({ code: 'P0031', message: 'mcp_tentativa_visualizar' }), 'visualização')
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
  assertStringIncludes(mensagemErro({ code: 'P0030', message: 'qualquer coisa', details: '200' }), '(200 pontos)')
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

Deno.test('limite: usa o teto devolvido pelo banco, nunca um número fixo', () => {
  assertStringIncludes(mensagemErro({ code: 'P0030', details: '350' }), '(350 pontos)')
  assertStringIncludes(mensagemLimite(150), '(150 pontos)')
  const semTeto = mensagemLimite(null)
  assertStringIncludes(semTeto, 'limite diário')
  assert(!/\d/.test(semTeto), 'sem teto conhecido, não inventa número')
  assert(!/\d/.test(mensagemErro({ code: 'P0030', details: null })))
})

Deno.test('erros: P0001 sem outra pista é sessão expirada', () => {
  assertStringIncludes(mensagemErro({ code: 'P0001', message: 'não autenticado' }), 'Reconecte')
})

Deno.test('erros: desconhecido vira frase genérica e o original vai para o log', () => {
  const original = console.error
  const logs: unknown[][] = []
  console.error = (...args: unknown[]) => { logs.push(args) }
  try {
    assertEquals(mensagemErro({ code: '42501', message: 'permission denied for table x' }), MSG_ERRO_GENERICO)
    assertEquals(mensagemErro({}), MSG_ERRO_GENERICO)
    assertEquals(MSG_ERRO_GENERICO, 'Não foi possível concluir agora. Tente de novo.')
    assertEquals(logs.length, 2)
    assertStringIncludes(JSON.stringify(logs[0]), 'permission denied for table x')
  } finally {
    console.error = original
  }
})

Deno.test('erros: regras de negócio úteis das RPCs existentes passam como estão', () => {
  const nenhuma = 'Nenhuma questao encontrada para os temas selecionados. Tente selecionar outros temas ou reduzir a quantidade.'
  assertEquals(mensagemErro({ code: 'P0004', message: nenhuma }), nenhuma)
  assertEquals(mensagemErro({ code: 'P0012', message: 'Limite de 50 decks por usuario atingido' }), 'Limite de 50 decks por usuario atingido')
  assertEquals(mensagemErro({ code: 'P0009', message: 'subscription_required: assinatura ativa necessaria' }), MSG_PLANO)
})

Deno.test('mensagens de plano e limite apontam para o site oficial, sem prometer o que não há', () => {
  assertStringIncludes(MSG_PLANO, `${SITE}/planos`)
  assertStringIncludes(MSG_PLANO, 'Avançado')
})

Deno.test('cabeNaCota: só leitura, limite exato passa, estouro e leitura inválida não', () => {
  assertEquals(cabeNaCota({ usado: 195, limite: 200 }, 5), { cabe: true })
  assertEquals(cabeNaCota({ usado: 196, limite: 200 }, 5), { cabe: false, limite: 200 })
  assertEquals(cabeNaCota({ usado: 200, limite: 200 }, 0), { cabe: true })
  assertEquals(cabeNaCota({ usado: 0, limite: 200 }, 5), { cabe: true })
  assertEquals(cabeNaCota(null, 1).cabe, false)
  assertEquals(cabeNaCota({ usado: 'x', limite: 200 }, 1).cabe, false)
})

// ── Porta de acesso: banido > flag > plano ──────────────────────────────────
const aluno = { banido: false, papel: 'aluno', nivel: 'avancado', flag: 'true' }

Deno.test('acesso: avançado com a flag aberta passa', () => {
  assertEquals(decidirAcesso(aluno), { ok: true })
})

Deno.test('acesso: banido é recusado antes de tudo, mesmo admin avançado com flag aberta', () => {
  assertEquals(decidirAcesso({ ...aluno, banido: true }), { ok: false, status: 403, mensagem: MSG_BANIDO })
  assertEquals(decidirAcesso({ ...aluno, banido: true, papel: 'super_admin' }), { ok: false, status: 403, mensagem: MSG_BANIDO })
  assertEquals(decidirAcesso({ ...aluno, banido: true, flag: undefined, nivel: 'gratuito' }), { ok: false, status: 403, mensagem: MSG_BANIDO })
})

Deno.test('acesso: flag fechada recusa aluno (mesmo avançado) antes de olhar o plano', () => {
  assertEquals(decidirAcesso({ ...aluno, flag: undefined }), { ok: false, status: 403, mensagem: MSG_FLAG_FECHADA })
  assertEquals(decidirAcesso({ ...aluno, flag: 'false', nivel: 'gratuito' }), { ok: false, status: 403, mensagem: MSG_FLAG_FECHADA })
  assertEquals(decidirAcesso({ ...aluno, flag: 'TRUE' }), { ok: false, status: 403, mensagem: MSG_FLAG_FECHADA })
})

Deno.test('acesso: com a flag fechada, admin e super_admin passam (nivel_acesso conta admin como avançado)', () => {
  assertEquals(decidirAcesso({ ...aluno, flag: undefined, papel: 'admin' }), { ok: true })
  assertEquals(decidirAcesso({ ...aluno, flag: undefined, papel: 'super_admin' }), { ok: true })
})

Deno.test('acesso: flag aberta, plano que não é avançado é recusado com a mensagem de plano', () => {
  for (const nivel of ['gratuito', 'essencial', null, undefined, 'AVANCADO']) {
    assertEquals(decidirAcesso({ ...aluno, nivel }), { ok: false, status: 403, mensagem: MSG_PLANO })
  }
  // admin sem plano avançado segue a regra do plano (o banco decide o nível)
  assertEquals(decidirAcesso({ ...aluno, papel: 'admin', nivel: 'essencial' }), { ok: false, status: 403, mensagem: MSG_PLANO })
})

// ── Payloads e resultados ───────────────────────────────────────────────────
Deno.test('deck: sempre privado, mesmo se o cliente tentar mandar público', () => {
  const payload = montarPayloadDeck('Revisão de cardio', 'erros da P1', [{ frente: 'Q', verso: 'R' }])
  assertEquals(payload['p_publico'], false)
  // campo extra vindo do cliente (publico: true) não chega ao payload
  const comExtra = montarPayloadDeck('Revisão', undefined, [{ frente: 'Q', verso: 'R', publico: true } as never])
  assertEquals(comExtra['p_publico'], false)
  assertEquals(Object.keys(comExtra).sort(), ['p_cards', 'p_descricao', 'p_publico', 'p_titulo'])
  assertEquals(comExtra['p_cards'], [{ frente: 'Q', verso: 'R' }])
})

Deno.test('deck: aparas em título, descrição e cards', () => {
  assertEquals(montarPayloadDeck('  Título  ', '   ', [{ frente: ' a ', verso: '\nb\n' }]), {
    p_titulo: 'Título', p_descricao: null, p_publico: false, p_cards: [{ frente: 'a', verso: 'b' }],
  })
})

Deno.test('deck: recusa card vazio ou só espaços, lista vazia e título curto', () => {
  assertThrows(() => montarPayloadDeck('Título', undefined, [{ frente: '   ', verso: 'b' }]), Error, 'frente e verso')
  assertThrows(() => montarPayloadDeck('Título', undefined, [{ frente: 'a', verso: '' }]), Error, 'frente e verso')
  assertThrows(() => montarPayloadDeck('Título', undefined, [{ frente: 'a', verso: 'b' }, { frente: '\t', verso: 'b' }]), Error, 'frente e verso')
  assertThrows(() => montarPayloadDeck('Título', undefined, []), Error, 'ao menos 1 card')
  assertThrows(() => montarPayloadDeck('  ab ', undefined, [{ frente: 'a', verso: 'b' }]), Error, 'título')
})

Deno.test('gerar_simulado: devolve ids, temas e link; nenhum conteúdo de questão', () => {
  const bruto = {
    prova_id: 'p1',
    tentativa: { id: 't1', status: 'em_andamento' },
    questoes: [
      { id: 'q1', enunciado: 'ENUNCIADO SECRETO', gabarito: 'B', explicacao: 'EXPLICACAO', alternativas: [{ texto: 'ALT', correta: true }], temas: [{ nome: 'Cardio' }, { nome: 'Pneumo' }] },
      { id: 'q2', enunciado: 'OUTRO', temas: [{ nome: 'Cardio' }] },
    ],
  }
  const r = resumirSimulado(bruto, 10)
  assertEquals(r.quantidade, 2)
  assertEquals(r.temas, ['Cardio', 'Pneumo'])
  assertEquals(r.link, linkTentativa('p1', 't1'))
  assertEquals(Object.keys(r).sort(), ['instrucao', 'link', 'prova_id', 'quantidade', 'temas', 'tentativa_id'])
  const json = JSON.stringify(r)
  for (const proibido of ['ENUNCIADO', 'OUTRO', 'EXPLICACAO', 'ALT', 'gabarito', 'alternativas', 'q1']) assert(!json.includes(proibido), `vazou ${proibido}`)
  assertNotEquals(r.tentativa_id, undefined)
})

Deno.test('gerar_simulado: sem questões na resposta usa a quantidade pedida', () => {
  assertEquals(resumirSimulado({ prova_id: 'p', tentativa: { id: 't' } }, 7).quantidade, 7)
})
