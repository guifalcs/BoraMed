import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createMcpHandler, McpServer } from 'npm:@modelcontextprotocol/server@^2.0.0'
import { pipeline } from 'npm:@supabase/middleware@1'
import { withOAuthProtectedResource, withSupabase } from 'npm:@supabase/server@1'
import type { createClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'npm:zod@^4.3.6'
import {
  linkRevisao, linkTentativa, mensagemErro, MSG_BANIDO, MSG_FLAG_FECHADA, MSG_PLANO, passaPelaFlag, PESOS, SITE,
  type ErroRpc, type Ferramenta,
} from './cota.ts'
import type { Database } from './database.types.ts'

// MCP do aluno ("Conecte sua IA"). Diferente do MCP de conteúdo (admin), aqui NÃO existe service role:
// toda leitura/escrita usa o token do próprio aluno, então RLS e as RPCs SECURITY DEFINER decidem.
// Plano Avançado, banimento e cota diária são reforçados no banco (mcp_aluno_autorizar).

type Db = ReturnType<typeof createClient<Database>>

const TIPOS = ['nacional', 'processual', 'laboratorio'] as const
const FORMATOS_QUESTAO = ['fechadas', 'discursivas', 'misto'] as const

function result(data: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data) }] }
}

function fail(message: string): never {
  throw new Error(message)
}

function forbidden(message: string) {
  return Response.json({ error: message }, { status: 403 })
}

Deno.serve(pipeline(
  [withOAuthProtectedResource(), withSupabase<Database>({ auth: 'user' })],
  async (req, { supabase }) => {
    const db = supabase as Db
    const { data: authData, error: authError } = await db.auth.getUser()
    const user = authData.user
    if (authError || !user) return Response.json({ error: 'Sessão inválida. Reconecte o BoraMed na sua IA.' }, { status: 401 })

    const [profileRes, nivelRes] = await Promise.all([
      db.from('profiles').select('papel, banido').eq('id', user.id).maybeSingle(),
      db.rpc('nivel_acesso'),
    ])
    const profile = profileRes.data as { papel?: string | null; banido?: boolean | null } | null
    if (profileRes.error || nivelRes.error || !profile) return Response.json({ error: 'Não foi possível validar a sua conta agora.' }, { status: 500 })
    if (profile.banido) return forbidden(MSG_BANIDO)
    // Flag no servidor: fechada = só admin. Quem decide o resto é o plano (nivel_acesso já conta admin como avançado).
    if (!passaPelaFlag(Deno.env.get('MCP_ALUNO_ABERTO'), profile.papel)) return forbidden(MSG_FLAG_FECHADA)
    if (nivelRes.data !== 'avancado') return forbidden(MSG_PLANO)

    const rpc = async (nome: string, args?: Record<string, unknown>): Promise<unknown> => {
      const { data, error } = await db.rpc(nome, args as never)
      if (error) fail(mensagemErro(error as ErroRpc))
      return data
    }

    const handler = createMcpHandler(() => {
      const server = new McpServer({ name: 'BoraMed', version: '1.0.0' })

      // Todas as ferramentas passam por aqui: cobra o peso (e revalida plano/banimento/limite no banco) antes de executar.
      function ferramenta<S extends z.ZodObject>(
        nome: Ferramenta,
        config: { description: string; inputSchema: S; annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean } },
        fn: (input: z.infer<S>) => Promise<unknown>,
      ) {
        // shortcut: cast para never porque o overload do SDK não infere o tipo do schema genérico; o input já é tipado por S.
        server.registerTool(nome, config as never, (async (input: z.infer<S>) => {
          const { error } = await db.rpc('mcp_aluno_autorizar', { p_peso: PESOS[nome] } as never)
          if (error) fail(mensagemErro(error as ErroRpc))
          return result(await fn(input))
        }) as never)
      }

      ferramenta('boramed_quickstart', {
        description: 'Comece por aqui. Explica o que o BoraMed MCP faz, quais ferramentas existem, o que ele NÃO mostra e quanto do limite diário já foi usado. Chame uma vez no início da conversa.',
        inputSchema: z.object({}), annotations: { readOnlyHint: true },
      }, async () => ({
        o_que_e: 'Conexão do aluno do plano Avançado do BoraMed com a sua IA de chat. A IA lê o desempenho do aluno, monta simulados e flashcards e ajuda a estudar os erros.',
        o_que_o_servidor_faz: [
          'Todas as consultas rodam com a conta do próprio aluno: só aparecem dados dele e o conteúdo liberado para o plano.',
          'O sorteio de questões é feito no servidor do BoraMed (gerar_simulado). A IA não escolhe nem vê as questões do simulado; o aluno resolve na plataforma pelo link devolvido.',
          'Não existe busca de questões nem gabarito de questão que o aluno não respondeu. A revisão (revisar_tentativa) só abre tentativas já finalizadas e mostra gabarito e explicação das questões que o aluno respondeu naquela tentativa.',
          'Materiais em PDF não passam por aqui.',
        ],
        como_ajudar_o_aluno: [
          'Entender pontos fracos: meu_desempenho, depois revisar_tentativa nas tentativas recentes (listar_minhas_tentativas dá os ids).',
          'Treinar: listar_temas para achar os temas e gerar_simulado para montar o treino; entregue o link ao aluno.',
          'Fixar: criar_deck_flashcards com os erros do aluno (sempre privado, só texto).',
        ],
        ferramentas: Object.entries(PESOS).map(([nome, peso]) => ({ nome, pontos: peso })),
        limite_diario: 'Cada chamada consome pontos do limite diário do aluno (renova à meia-noite de Brasília). Se acabar, a ferramenta avisa e o aluno continua estudando na plataforma.',
        uso_hoje: await rpc('mcp_aluno_uso_hoje'),
      }))

      ferramenta('meu_desempenho', {
        description: 'Resumo do desempenho do aluno: taxa de acerto geral, última nota, tema mais fraco, desempenho por tema (do pior para o melhor) e o resumo do caderno de erros. Use para perguntas como "como estou indo?" ou "o que devo estudar?".',
        inputSchema: z.object({}), annotations: { readOnlyHint: true },
      }, async () => {
        const [kpis, temas, erros] = await Promise.all([rpc('get_historico_kpis'), rpc('get_desempenho_por_tema'), rpc('get_caderno_erros_resumo')])
        const porTema = ((temas ?? []) as Array<{ taxa?: number | null }>).slice().sort((a, b) => (a.taxa ?? 0) - (b.taxa ?? 0)).slice(0, 60)
        return { resumo: kpis, desempenho_por_tema: porTema, caderno_de_erros: erros }
      })

      ferramenta('listar_temas', {
        description: 'Lista os temas de estudo do BoraMed com a quantidade de questões disponíveis em cada um (só nome, disciplina e contagem; nunca as questões). Use para descobrir os tema_ids antes de gerar_simulado.',
        inputSchema: z.object({ tipo: z.enum(TIPOS).optional().describe('Filtra a contagem por tipo de questão'), formato_questao: z.enum(FORMATOS_QUESTAO).optional().describe('fechadas (múltipla escolha), discursivas ou misto') }),
        annotations: { readOnlyHint: true },
      }, async ({ tipo, formato_questao }) => {
        const rows = (await rpc('listar_temas_com_contagem', { p_tipo_questao: tipo ?? null, p_formato_questao: formato_questao ?? null }) ?? []) as Array<Record<string, unknown>>
        return {
          temas: rows.filter((t) => Number(t['qtd_questoes']) > 0)
            .map((t) => ({ tema_id: t['id'], nome: t['nome'], disciplina: t['disciplina'], periodo: t['periodo'], questoes_disponiveis: t['qtd_questoes'] })),
        }
      })

      ferramenta('gerar_simulado', {
        description: 'Monta um simulado personalizado para o aluno (sorteio feito no servidor do BoraMed) e devolve o link para ele resolver na plataforma. A IA não recebe as questões. Use depois de listar_temas quando o aluno pedir treino por tema; sem tema_ids sorteia de todo o acervo.',
        inputSchema: z.object({
          tema_ids: z.array(z.string().uuid()).max(30).optional().describe('Ids vindos de listar_temas; omita para sortear de todos os temas'),
          quantidade: z.number().int().min(1).max(50).default(10),
          tipo: z.enum(TIPOS).optional().describe('nacional, processual ou laboratorio; omita para todos'),
          formato_questao: z.enum(FORMATOS_QUESTAO).default('fechadas'),
          modo: z.enum(['simulado', 'estudo']).default('simulado').describe('simulado = cronometrado, estudo = com feedback na hora'),
        }),
      }, async ({ tema_ids, quantidade, tipo, formato_questao, modo }) => {
        const data = await rpc('gerar_simulado_personalizado', {
          p_tema_ids: tema_ids && tema_ids.length > 0 ? tema_ids : null,
          p_qtd: quantidade, p_modo: modo, p_tipo_questao: tipo ?? null, p_formato: tipo ?? null, p_formato_questao: formato_questao,
        }) as { prova_id: string; tentativa: { id: string }; questoes?: Array<{ temas?: Array<{ nome?: string }> }> }
        const temas = [...new Set((data.questoes ?? []).flatMap((q) => (q.temas ?? []).map((t) => t.nome ?? '')).filter(Boolean))]
        return {
          prova_id: data.prova_id, tentativa_id: data.tentativa.id, quantidade: data.questoes?.length ?? quantidade, temas,
          link: linkTentativa(data.prova_id, data.tentativa.id),
          instrucao: 'Entregue o link ao aluno para resolver na plataforma. Depois de finalizar, use revisar_tentativa com o tentativa_id.',
        }
      })

      ferramenta('listar_minhas_tentativas', {
        description: 'Lista as tentativas já finalizadas do aluno (mais recentes primeiro) com nota, acertos e o tentativa_id para usar em revisar_tentativa.',
        inputSchema: z.object({ limite: z.number().int().min(1).max(30).default(10) }), annotations: { readOnlyHint: true },
      }, async ({ limite }) => {
        const { data, error } = await db.from('tentativa')
          .select('id, prova_id, modo, nota, total_questoes, acertos, finalizada_em, prova_snapshot, prova:prova_id(nome, tipo, formato)')
          .eq('user_id', user.id).eq('status', 'finalizada').neq('modo', 'visualizar')
          .order('finalizada_em', { ascending: false }).limit(limite)
        if (error) fail(mensagemErro(error as ErroRpc))
        return {
          tentativas: ((data ?? []) as unknown as Array<Record<string, unknown>>).map((t) => {
            const prova = t['prova'] as { nome?: string; tipo?: string; formato?: string } | null
            const snapshot = t['prova_snapshot'] as { nome?: string } | null
            return {
              tentativa_id: t['id'], prova_id: t['prova_id'], nome: prova?.nome ?? snapshot?.nome ?? 'Simulado personalizado',
              tipo: prova?.tipo ?? null, formato: prova?.formato ?? null, modo: t['modo'], nota: t['nota'], acertos: t['acertos'],
              total_questoes: t['total_questoes'], finalizada_em: t['finalizada_em'],
              link_revisao: t['prova_id'] ? linkRevisao(String(t['prova_id']), String(t['id'])) : null,
            }
          }),
        }
      })

      ferramenta('revisar_tentativa', {
        description: 'Revisa UMA tentativa finalizada do aluno: enunciado, alternativas (qual é a correta e qual ele marcou), acerto, explicação, referência e temas; erradas primeiro, até 40 questões por chamada (use pagina para ver as demais). Em discursivas traz a resposta do aluno e a correção da IA. Use para explicar os erros ou montar flashcards. Para ver várias tentativas, chame uma por vez.',
        inputSchema: z.object({ tentativa_id: z.string().uuid(), pagina: z.number().int().min(1).max(20).default(1).describe('Página de 40 questões; só precisa passar da 1 se tem_mais for true') }),
        annotations: { readOnlyHint: true },
      }, async ({ tentativa_id, pagina }) => {
        const r = await rpc('mcp_revisar_tentativa', { p_tentativa_id: tentativa_id, p_offset: (pagina - 1) * 40 }) as Record<string, unknown>
        const provaId = r['prova_id'] ? String(r['prova_id']) : null
        return {
          ...r, pagina, link_revisao: provaId ? linkRevisao(provaId, tentativa_id) : null,
          observacao: 'tem_imagem=true: a imagem da questão aparece só na plataforma; peça ao aluno para abrir o link_revisao se precisar dela.',
        }
      })

      ferramenta('criar_deck_flashcards', {
        description: 'Cria um deck PRIVADO de flashcards (só texto) na conta do aluno, com 1 a 200 cards. Use para transformar os erros ou temas fracos do aluno em cards de revisão. Peça confirmação do conteúdo antes de criar.',
        inputSchema: z.object({
          titulo: z.string().min(3).max(120), descricao: z.string().max(500).optional(),
          cards: z.array(z.object({ frente: z.string().min(1).max(2000), verso: z.string().min(1).max(2000) })).min(1).max(200),
        }),
      }, async ({ titulo, descricao, cards }) => {
        const id = await rpc('flashcards_criar_deck', { p_titulo: titulo, p_descricao: descricao ?? null, p_publico: false, p_cards: cards })
        if (typeof id !== 'string') fail('Não foi possível criar o deck.')
        return { deck_id: id, titulo, quantidade_cards: cards.length, privado: true, link: `${SITE}/dashboard/flashcards` }
      })

      ferramenta('minhas_notas', {
        description: 'Mostra as notas que o aluno lançou em "Minhas notas" no período dele, com o regulamento de avaliação publicado (eixos, dimensões e pontos). Use para calcular quanto falta para passar.',
        inputSchema: z.object({}), annotations: { readOnlyHint: true },
      }, async () => await rpc('get_minhas_notas'))

      ferramenta('gabaritos_publicados', {
        description: 'Gabaritos extraoficiais já publicados no BoraMed. Sem slug, lista os gabaritos (filtre por periodo 1 a 12); com slug, traz o gabarito completo daquela prova.',
        inputSchema: z.object({ slug: z.string().min(1).max(200).optional(), periodo: z.number().int().min(1).max(12).optional() }),
        annotations: { readOnlyHint: true },
      }, async ({ slug, periodo }) => slug
        ? { gabarito: await rpc('get_gabarito_prova', { p_slug: slug }) }
        : { gabaritos: await rpc('listar_gabaritos_provas', { p_periodo: periodo ?? null }) })

      return server
    })
    return handler.fetch(req)
  },
))
