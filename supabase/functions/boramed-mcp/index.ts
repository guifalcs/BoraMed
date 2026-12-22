import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createMcpHandler, McpServer } from 'npm:@modelcontextprotocol/server@^2.0.0'
import { pipeline } from 'npm:@supabase/middleware@1'
import { fromSupabaseUrl, withOAuthProtectedResource, withSupabase } from 'npm:@supabase/server@1'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'npm:zod@^4.3.6'
import type { Database } from './database.types.ts'
import { mudancaOficial } from './deck-oficial.ts'
import { parseRespostasGabarito, type QuestaoGabarito } from './gabarito-respostas.ts'
import { conferirSomas, herdarIds, type EixoNota } from './notas-regulamento.ts'

const ALLOWED_EMAIL = 'arthurcoelho3524@gmail.com'
const QUESTION_FORMATS = ['multipla_escolha', 'resposta_aberta_curta', 'verdadeiro_falso', 'associacao'] as const
const QUESTION_TYPES = ['nacional', 'processual', 'laboratorio'] as const
const PROOF_FORMATS = ['nacional', 'processual', 'laboratorio', 'multiestacoes'] as const

const IMAGE_TARGETS = {
  flashcard: { bucket: 'flashcard-imagens', maxBytes: 2 * 1024 * 1024 },
  questao: { bucket: 'questao-imagens', maxBytes: 5 * 1024 * 1024 },
} as const

type Db = ReturnType<typeof createClient<Database>>
type Entity = 'questao' | 'prova' | 'material' | 'flashcard_deck'

function result(data: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data) }] }
}

function fail(message: string): never {
  throw new Error(message)
}

function imageType(bytes: Uint8Array): { mime: string; ext: string } | null {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end))
  if (bytes[0] === 0x89 && ascii(1, 4) === 'PNG') return { mime: 'image/png', ext: 'png' }
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' }
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return { mime: 'image/webp', ext: 'webp' }
  return null
}

async function readImageUrl(source: string, maxBytes: number): Promise<Uint8Array> {
  const url = new URL(source)
  if (url.protocol !== 'https:') fail('A URL de origem precisa usar https.')
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) })
  if (!res.ok || !res.body) fail(`Não foi possível baixar a imagem (HTTP ${res.status}).`)
  const declared = Number(res.headers.get('content-length') ?? 0)
  if (declared > maxBytes) fail(`A imagem passa do limite de ${maxBytes / 1024 / 1024} MiB.`)
  const chunks: Uint8Array[] = []
  let total = 0
  for await (const chunk of res.body) {
    total += chunk.byteLength
    if (total > maxBytes) fail(`A imagem passa do limite de ${maxBytes / 1024 / 1024} MiB.`)
    chunks.push(chunk)
  }
  const bytes = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength }
  return bytes
}

async function owned(db: Db, entity: Entity, id: string, ownerId: string): Promise<void> {
  const { data, error } = await db.from('mcp_created_content')
    .select('entity_id').eq('entity_type', entity).eq('entity_id', id).eq('owner_id', ownerId).maybeSingle()
  if (error) fail(`Falha ao validar autoria: ${error.message}`)
  if (!data) fail('Este registro não foi criado por este usuário via MCP; alteração recusada.')
}

async function markOwned(db: Db, entity: Entity, id: string, ownerId: string): Promise<void> {
  const { error } = await db.from('mcp_created_content').insert({ entity_type: entity, entity_id: id, owner_id: ownerId })
  if (error) fail(`Registro criado, mas não foi possível gravar a autoria MCP: ${error.message}`)
}

async function deleteOwned(db: Db, entity: Entity, id: string, ownerId: string): Promise<void> {
  const { error } = await db.from('mcp_created_content').delete()
    .eq('entity_type', entity).eq('entity_id', id).eq('owner_id', ownerId)
  if (error) fail(`Falha ao remover autoria MCP: ${error.message}`)
}



// Em produção a IA conecta por https://www.boramedoficial.com.br/ia-conteudo (rewrite da Vercel).
// A metadata anuncia o endereço público; o emissor do token continua sendo o Auth do Supabase.
const URL_PUBLICA = Deno.env.get('MCP_CONTEUDO_URL_PUBLICA')
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')
const recursoOAuth = URL_PUBLICA && SUPABASE_URL
  ? withOAuthProtectedResource({ resourceServer: URL_PUBLICA, authorizationServer: fromSupabaseUrl(SUPABASE_URL) })
  : withOAuthProtectedResource()

Deno.serve(pipeline(
  [recursoOAuth, withSupabase<Database>({ auth: 'user' })],
  async (req, { supabase }) => {
    const { data: authData, error: authError } = await supabase.auth.getUser()
    const user = authData.user
    if (authError || !user || user.email?.toLowerCase() !== ALLOWED_EMAIL) {
      return Response.json({ error: 'Acesso restrito à conta autorizada.' }, { status: 403 })
    }

    const { data: profile, error: profileError } = await supabase.from('profiles')
      .select('papel, banido').eq('id', user.id).maybeSingle()
    if (profileError || !profile || profile.banido || typeof profile.papel !== 'string' || !['admin', 'super_admin'].includes(profile.papel)) {
      return Response.json({ error: 'A conta autorizada precisa estar ativa e ter papel de admin.' }, { status: 403 })
    }

    const url = Deno.env.get('SUPABASE_URL')
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!url || !serviceKey) return Response.json({ error: 'Configuração interna incompleta.' }, { status: 500 })
    const db = createClient<Database>(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
    const userDb = supabase as Db
    const handler = createMcpHandler(() => {
      const server = new McpServer({ name: 'BoraMed Conteúdo', version: '1.0.0' })

      server.registerTool('boramed_quickstart', {
        description: 'Lista os tipos de conteúdo e os limites de autoria do BoraMed MCP.',
        inputSchema: z.object({}), annotations: { readOnlyHint: true },
      }, async () => result({
        acesso: 'leitura do acervo de conteúdo da plataforma; escrita e remoção apenas em registros criados pelo usuário via MCP, exceto gabaritos extraoficiais, dimensões de nota (Minhas notas) e temas (incluindo vincular/desvincular questões de qualquer autor), que têm CRUD completo',
        ferramentas: ['listar_dimensoes_nota', 'obter_dimensoes_nota', 'criar_dimensoes_nota', 'atualizar_dimensoes_nota', 'publicar_dimensoes_nota', 'excluir_dimensoes_nota', 'listar_gabaritos', 'obter_gabarito', 'criar_gabarito', 'atualizar_gabarito', 'publicar_gabarito', 'excluir_gabarito', 'buscar_questoes', 'obter_questao', 'criar_questao', 'atualizar_questao', 'excluir_questao', 'listar_provas', 'obter_prova', 'criar_prova', 'atualizar_prova', 'excluir_prova', 'listar_materiais', 'obter_material_pdf', 'criar_material_pdf', 'atualizar_material', 'excluir_material', 'enviar_imagem', 'listar_flashcards', 'criar_deck_flashcards', 'atualizar_deck_flashcards', 'excluir_deck_flashcards', 'listar_taxonomia', 'listar_temas', 'obter_tema', 'criar_tema', 'criar_temas_em_lote', 'atualizar_tema', 'excluir_tema', 'vincular_questoes_tema', 'desvincular_questoes_tema', 'definir_temas_questao'],
      }))

      server.registerTool('buscar_questoes', {
        description: 'Busca questões do acervo inteiro por texto, disciplina ou tipo. A leitura inclui alternativas e gabarito para uso editorial.',
        inputSchema: z.object({ termo: z.string().max(200).optional(), tipo: z.enum(QUESTION_TYPES).optional(), disciplina_id: z.string().uuid().optional(), limite: z.number().int().min(1).max(100).default(20), offset: z.number().int().min(0).default(0) }),
        annotations: { readOnlyHint: true },
      }, async ({ termo, tipo, disciplina_id, limite, offset }) => {
        let query = db.from('questao').select('id,enunciado,enunciado_apoio,formato,tipo_questao,disciplina_id,status,explicacao,referencia,fonte,imagem_url,autor_id,criado_em,atualizado_em', { count: 'exact' }).order('criado_em', { ascending: false }).range(offset, offset + limite - 1)
        if (tipo) query = query.eq('tipo_questao', tipo)
        if (disciplina_id) query = query.eq('disciplina_id', disciplina_id)
        if (termo) query = query.ilike('enunciado', `%${termo.replaceAll('%', '\\%').replaceAll('_', '\\_')}%`)
        const { data, error, count } = await query
        if (error) fail(error.message)
        return result({ total: count, questoes: data })
      })

      server.registerTool('obter_questao', {
        description: 'Lê uma questão existente, incluindo alternativas e temas.',
        inputSchema: z.object({ id: z.string().uuid() }), annotations: { readOnlyHint: true },
      }, async ({ id }) => {
        const [{ data: question, error }, { data: alternatives, error: altError }, { data: topics, error: topicsError }] = await Promise.all([
          db.from('questao').select('*').eq('id', id).maybeSingle(),
          db.from('alternativa').select('*').eq('questao_id', id).order('ordem'),
          db.from('questao_tema').select('tema_id,principal').eq('questao_id', id),
        ])
        if (error || altError || topicsError) fail(error?.message ?? altError?.message ?? topicsError?.message ?? 'Falha ao ler questão')
        if (!question) fail('Questão não encontrada.')
        return result({ ...question, alternativas: alternatives, temas: topics })
      })

      const questionFields = z.object({
        enunciado: z.string().min(1).max(30000), enunciado_apoio: z.string().max(30000).nullable().optional(),
        formato: z.enum(QUESTION_FORMATS), tipo_questao: z.enum(QUESTION_TYPES), status: z.enum(['rascunho', 'ativa', 'em_revisao', 'publicada', 'arquivada']).default('rascunho'),
        disciplina_id: z.string().uuid().nullable().optional(), imagem_url: z.string().url().nullable().optional(), imagem_legenda: z.string().max(1000).nullable().optional(),
        explicacao: z.string().max(30000).nullable().optional(), referencia: z.string().max(4000).nullable().optional(), fonte: z.string().max(1000).nullable().optional(),
        resposta_correta_texto: z.string().max(5000).nullable().optional(), respostas_aceitas: z.array(z.string().max(1000)).max(50).optional(),
        resposta_modelo: z.string().max(30000).nullable().optional(), pontos_chave: z.array(z.string().max(500)).max(100).default([]), criterios_correcao: z.string().max(10000).nullable().optional(),
        nivel_bloom: z.number().int().min(1).max(6).nullable().optional(), formato_prova: z.enum(['N1', 'N2', 'teste_progresso', 'integradora']).nullable().optional(),
        alternativas: z.array(z.object({ letra: z.string().min(1).max(5), texto: z.string().min(1).max(5000), correta: z.boolean(), imagem_url: z.string().url().nullable().optional() })).max(10).default([]),
        tema_ids: z.array(z.string().uuid()).max(20).default([]),
      })

      server.registerTool('criar_questao', {
        description: 'Cria uma questão autoral com alternativas e temas opcionais; a questão fica inicialmente como rascunho.',
        inputSchema: questionFields, annotations: { destructiveHint: false },
      }, async (input) => {
        if (input.formato === 'multipla_escolha' && (input.alternativas.length < 2 || input.alternativas.filter((a) => a.correta).length !== 1)) fail('Questão de múltipla escolha precisa de ao menos duas alternativas e exatamente uma correta.')
        if (input.formato !== 'resposta_aberta_curta' && input.alternativas.length < 2) fail('Este formato exige pelo menos duas alternativas.')
        const { alternativas, tema_ids, ...fields } = input
        const { data: question, error } = await db.from('questao').insert({
          ...fields, autor_id: user.id, origem_geracao: 'manual', revisado: false, anulada: false,
          tipo_questao: fields.tipo_questao,
        }).select('id,enunciado,formato,tipo_questao,status').single()
        if (error || !question) fail(error?.message ?? 'Não foi possível criar questão.')
        const rollback = async () => { await db.from('questao').delete().eq('id', question.id) }
        if (alternativas.length) {
          const { error: altError } = await db.from('alternativa').insert(alternativas.map((a, i) => ({ ...a, questao_id: question.id, ordem: i })))
          if (altError) { await rollback(); fail(altError.message) }
        }
        if (tema_ids.length) {
          const { error: themeError } = await db.from('questao_tema').insert(tema_ids.map((tema_id, i) => ({ questao_id: question.id, tema_id, principal: i === 0 })))
          if (themeError) { await rollback(); fail(themeError.message) }
        }
        await markOwned(db, 'questao', question.id, user.id)
        return result(question)
      })

      server.registerTool('atualizar_questao', {
        description: 'Atualiza questão criada por este usuário via MCP. Se alternativas ou temas forem informados, substitui as listas existentes.',
        inputSchema: z.object({ id: z.string().uuid(), alteracoes: questionFields.partial() }),
      }, async ({ id, alteracoes }) => {
        await owned(db, 'questao', id, user.id)
        const { alternativas, tema_ids, ...fields } = alteracoes
        if (Object.keys(fields).length) {
          const { error } = await db.from('questao').update({ ...fields, atualizado_em: new Date().toISOString() }).eq('id', id)
          if (error) fail(error.message)
        }
        if (alternativas) {
          if (alteracoes.formato === 'multipla_escolha' && (alternativas.length < 2 || alternativas.filter((a) => a.correta).length !== 1)) fail('Múltipla escolha precisa de exatamente uma alternativa correta.')
          const { error } = await db.from('alternativa').delete().eq('questao_id', id)
          if (error) fail(error.message)
          if (alternativas.length) {
            const { error: insertError } = await db.from('alternativa').insert(alternativas.map((a, i) => ({ ...a, questao_id: id, ordem: i })))
            if (insertError) fail(insertError.message)
          }
        }
        if (tema_ids) {
          const { error } = await db.from('questao_tema').delete().eq('questao_id', id)
          if (error) fail(error.message)
          if (tema_ids.length) {
            const { error: insertError } = await db.from('questao_tema').insert(tema_ids.map((tema_id, i) => ({ questao_id: id, tema_id, principal: i === 0 })))
            if (insertError) fail(insertError.message)
          }
        }
        return result({ id, atualizado: true })
      })

      server.registerTool('excluir_questao', {
        description: 'Exclui questão criada por este usuário via MCP.',
        inputSchema: z.object({ id: z.string().uuid() }), annotations: { destructiveHint: true },
      }, async ({ id }) => {
        await owned(db, 'questao', id, user.id)
        const { error } = await db.from('questao').delete().eq('id', id)
        if (error) fail(error.message)
        await deleteOwned(db, 'questao', id, user.id)
        return result({ id, excluida: true })
      })

      server.registerTool('listar_provas', {
        description: 'Lista provas autorais e provas do acervo para consulta editorial.',
        inputSchema: z.object({ termo: z.string().max(200).optional(), formato: z.enum(PROOF_FORMATS).optional(), limite: z.number().int().min(1).max(100).default(30), offset: z.number().int().min(0).default(0) }), annotations: { readOnlyHint: true },
      }, async ({ termo, formato, limite, offset }) => {
        let query = db.from('prova').select('id,nome,tipo,origem,formato,subtipo,subtipo_nacional,periodo,qtd_questoes,publicada,arquivada,criado_por,criado_em', { count: 'exact' }).order('criado_em', { ascending: false }).range(offset, offset + limite - 1)
        if (formato) query = query.eq('formato', formato)
        if (termo) query = query.ilike('nome', `%${termo.replaceAll('%', '\\%').replaceAll('_', '\\_')}%`)
        const { data, error, count } = await query
        if (error) fail(error.message)
        return result({ total: count, provas: data })
      })

      server.registerTool('obter_prova', {
        description: 'Lê uma prova existente com seus metadados e questões na ordem da prova, incluindo alternativas e temas.',
        inputSchema: z.object({ id: z.string().uuid() }), annotations: { readOnlyHint: true },
      }, async ({ id }) => {
        const [{ data: proof, error }, { data: links, error: linksError }] = await Promise.all([
          db.from('prova').select('*').eq('id', id).maybeSingle(),
          db.from('prova_questao').select('questao_id,ordem').eq('prova_id', id).order('ordem'),
        ])
        if (error || linksError) fail(error?.message ?? linksError?.message ?? 'Falha ao ler prova')
        if (!proof) fail('Prova não encontrada.')
        const questionIds = (links ?? []).map((link) => String(link.questao_id))
        if (questionIds.length === 0) return result({ ...proof, questoes: [] })
        const [{ data: questions, error: questionsError }, { data: alternatives, error: alternativesError }, { data: topics, error: topicsError }] = await Promise.all([
          db.from('questao').select('*').in('id', questionIds),
          db.from('alternativa').select('*').in('questao_id', questionIds).order('ordem'),
          db.from('questao_tema').select('questao_id,tema_id,principal').in('questao_id', questionIds),
        ])
        if (questionsError || alternativesError || topicsError) fail(questionsError?.message ?? alternativesError?.message ?? topicsError?.message ?? 'Falha ao ler questões da prova')
        const questionRows = (questions ?? []) as Array<Record<string, unknown>>
        const alternativeRows = (alternatives ?? []) as Array<Record<string, unknown>>
        const topicRows = (topics ?? []) as Array<Record<string, unknown>>
        const byId = new Map(questionRows.map((question) => [String(question['id']), question]))
        return result({
          ...proof,
          questoes: (links ?? []).map((link) => {
            const question = byId.get(String(link.questao_id))
            return {
              ordem: link.ordem,
              questao: question ? {
                ...question,
                alternativas: alternativeRows.filter((item) => item['questao_id'] === question['id']),
                temas: topicRows.filter((item) => item['questao_id'] === question['id']).map((item) => ({ tema_id: item['tema_id'], principal: item['principal'] })),
              } : null,
            }
          }),
        })
      })

      server.registerTool('criar_prova', {
        description: 'Cria uma prova autoral e vincula questões existentes na ordem informada.',
        inputSchema: z.object({ nome: z.string().min(3).max(250), formato: z.enum(PROOF_FORMATS), disciplina_id: z.string().uuid().nullable().optional(), periodo: z.number().int().min(1).max(20).nullable().optional(), subtipo: z.string().max(80).nullable().optional(), subtipo_nacional: z.enum(['N1', 'N2', 'teste_progresso', 'integradora']).nullable().optional(), questao_ids: z.array(z.string().uuid()).min(1).max(200), publicar: z.boolean().default(false) }),
      }, async ({ nome, formato, disciplina_id, periodo, subtipo, subtipo_nacional, questao_ids, publicar }) => {
        if (new Set(questao_ids).size !== questao_ids.length) fail('A prova não pode conter a mesma questão mais de uma vez.')
        const isTP = (subtipo ?? subtipo_nacional) === 'teste_progresso'
        if (isTP === (periodo != null)) fail('Período deve ser nulo para teste de progresso e preenchido nos demais subtipos.')
        const { data: proof, error } = await db.from('prova').insert({
          nome, tipo: 'autoral', origem: 'autoral', formato, disciplina_id: disciplina_id ?? null,
          periodo: periodo ?? null, subtipo: subtipo ?? null, subtipo_nacional: subtipo_nacional ?? null,
          qtd_questoes: questao_ids.length, publicada: publicar, arquivada: false, criado_por: user.id,
        }).select('id,nome,formato,qtd_questoes,publicada').single()
        if (error || !proof) fail(error?.message ?? 'Não foi possível criar a prova.')
        const { error: linkError } = await db.from('prova_questao').insert(questao_ids.map((questao_id, ordem) => ({ prova_id: proof.id, questao_id, ordem: ordem + 1 })))
        if (linkError) { await db.from('prova').delete().eq('id', proof.id); fail(linkError.message) }
        await markOwned(db, 'prova', proof.id, user.id)
        return result(proof)
      })

      server.registerTool('atualizar_prova', {
        description: 'Atualiza metadados e composição de prova criada por este usuário via MCP.',
        inputSchema: z.object({ id: z.string().uuid(), alteracoes: z.object({ nome: z.string().min(3).max(250).optional(), publicada: z.boolean().optional(), arquivada: z.boolean().optional(), questao_ids: z.array(z.string().uuid()).min(1).max(200).optional() }) }),
      }, async ({ id, alteracoes }) => {
        await owned(db, 'prova', id, user.id)
        const { questao_ids, ...fields } = alteracoes
        if (Object.keys(fields).length) {
          const { error } = await db.from('prova').update({ ...fields, atualizado_em: new Date().toISOString() }).eq('id', id)
          if (error) fail(error.message)
        }
        if (questao_ids) {
          if (new Set(questao_ids).size !== questao_ids.length) fail('A prova não pode conter questões repetidas.')
          const { error: deleteError } = await db.from('prova_questao').delete().eq('prova_id', id)
          if (deleteError) fail(deleteError.message)
          const { error: insertError } = await db.from('prova_questao').insert(questao_ids.map((questao_id, ordem) => ({ prova_id: id, questao_id, ordem: ordem + 1 })))
          if (insertError) fail(insertError.message)
          const { error: countError } = await db.from('prova').update({ qtd_questoes: questao_ids.length }).eq('id', id)
          if (countError) fail(countError.message)
        }
        return result({ id, atualizado: true })
      })

      server.registerTool('excluir_prova', {
        description: 'Exclui uma prova criada por este usuário via MCP sem excluir as questões vinculadas.',
        inputSchema: z.object({ id: z.string().uuid() }), annotations: { destructiveHint: true },
      }, async ({ id }) => {
        await owned(db, 'prova', id, user.id)
        const { error: linksError } = await db.from('prova_questao').delete().eq('prova_id', id)
        if (linksError) fail(linksError.message)
        const { error } = await db.from('prova').delete().eq('id', id)
        if (error) fail(error.message)
        await deleteOwned(db, 'prova', id, user.id)
        return result({ id, excluida: true })
      })

      server.registerTool('listar_materiais', {
        description: 'Lista categorias, tópicos e PDFs do acervo de materiais de estudo.',
        inputSchema: z.object({ categoria_id: z.string().uuid().optional(), termo: z.string().max(200).optional(), limite: z.number().int().min(1).max(100).default(50), offset: z.number().int().min(0).default(0) }), annotations: { readOnlyHint: true },
      }, async ({ categoria_id, termo, limite, offset }) => {
        let query = db.from('material_arquivo').select('id,categoria_id,topico_id,titulo,descricao,storage_path,mime_type,tamanho_bytes,ordem,ativo,criado_em', { count: 'exact' }).order('ordem').range(offset, offset + limite - 1)
        if (categoria_id) query = query.eq('categoria_id', categoria_id)
        if (termo) query = query.ilike('titulo', `%${termo.replaceAll('%', '\\%').replaceAll('_', '\\_')}%`)
        const [{ data, error, count }, { data: categories, error: catError }, { data: topics, error: topicError }] = await Promise.all([
          query, db.from('material_categoria').select('id,slug,titulo,descricao,ordem,ativo').order('ordem'),
          db.from('material_topico').select('id,categoria_id,titulo,ordem,ativo').order('ordem'),
        ])
        if (error || catError || topicError) fail(error?.message ?? catError?.message ?? topicError?.message ?? 'Falha ao ler materiais')
        return result({ total: count, materiais: data, categorias: categories, topicos: topics })
      })

      server.registerTool('obter_material_pdf', {
        description: 'Gera um link assinado de curta duração para ler um PDF existente do acervo.',
        inputSchema: z.object({ id: z.string().uuid() }), annotations: { readOnlyHint: true },
      }, async ({ id }) => {
        const { data: file, error } = await db.from('material_arquivo').select('titulo,descricao,storage_path,mime_type,tamanho_bytes').eq('id', id).maybeSingle()
        if (error || !file || typeof file.storage_path !== 'string') fail(error?.message ?? 'Material não encontrado.')
        const { data: signed, error: signedError } = await db.storage.from('materiais').createSignedUrl(file.storage_path, 900)
        if (signedError || !signed) fail(signedError?.message ?? 'Não foi possível preparar o PDF.')
        return result({ titulo: file.titulo, descricao: file.descricao, mime_type: file.mime_type, tamanho_bytes: file.tamanho_bytes, url_temporaria: signed.signedUrl, expira_em_segundos: 900 })
      })

      server.registerTool('criar_material_pdf', {
        description: 'Envia um PDF para o bucket privado de materiais e cria o registro editorial. Aceita arquivo base64 até 12 MiB.',
        inputSchema: z.object({ categoria_id: z.string().uuid(), topico_id: z.string().uuid().nullable().optional(), titulo: z.string().min(1).max(250), descricao: z.string().max(3000).nullable().optional(), conteudo_base64: z.string().min(20).max(16_800_000), ordem: z.number().int().min(0).default(0) }),
      }, async ({ categoria_id, topico_id, titulo, descricao, conteudo_base64, ordem }) => {
        const bytes = Uint8Array.from(atob(conteudo_base64.replace(/^data:application\/pdf;base64,/, '')), (c) => c.charCodeAt(0))
        if (bytes.byteLength > 12 * 1024 * 1024 || new TextDecoder().decode(bytes.slice(0, 5)) !== '%PDF-') fail('O arquivo precisa ser um PDF válido de até 12 MiB.')
        const objectPath = `mcp/${user.id}/${crypto.randomUUID()}.pdf`
        const { error: uploadError } = await db.storage.from('materiais').upload(objectPath, bytes, { contentType: 'application/pdf', upsert: false })
        if (uploadError) fail(uploadError.message)
        const { data: material, error } = await db.from('material_arquivo').insert({ categoria_id, topico_id: topico_id ?? null, titulo, descricao: descricao ?? null, storage_path: objectPath, mime_type: 'application/pdf', tamanho_bytes: bytes.byteLength, ordem, ativo: true }).select('id,categoria_id,topico_id,titulo,descricao,storage_path,tamanho_bytes,ativo').single()
        if (error || !material) { await db.storage.from('materiais').remove([objectPath]); fail(error?.message ?? 'Não foi possível criar o material.') }
        await markOwned(db, 'material', material.id, user.id)
        return result(material)
      })

      server.registerTool('atualizar_material', {
        description: 'Atualiza metadados de material criado por este usuário via MCP.',
        inputSchema: z.object({ id: z.string().uuid(), alteracoes: z.object({ categoria_id: z.string().uuid().optional(), topico_id: z.string().uuid().nullable().optional(), titulo: z.string().min(1).max(250).optional(), descricao: z.string().max(3000).nullable().optional(), ordem: z.number().int().min(0).optional(), ativo: z.boolean().optional() }) }),
      }, async ({ id, alteracoes }) => {
        await owned(db, 'material', id, user.id)
        const { error } = await db.from('material_arquivo').update(alteracoes).eq('id', id)
        if (error) fail(error.message)
        return result({ id, atualizado: true })
      })

      server.registerTool('excluir_material', {
        description: 'Exclui um material criado por este usuário via MCP e remove seu PDF do bucket privado.',
        inputSchema: z.object({ id: z.string().uuid() }), annotations: { destructiveHint: true },
      }, async ({ id }) => {
        await owned(db, 'material', id, user.id)
        const { data: file, error: readError } = await db.from('material_arquivo').select('storage_path').eq('id', id).single()
        if (readError || !file || typeof file.storage_path !== 'string') fail(readError?.message ?? 'Material não encontrado.')
        const { error } = await db.from('material_arquivo').delete().eq('id', id)
        if (error) fail(error.message)
        await db.storage.from('materiais').remove([file.storage_path])
        await deleteOwned(db, 'material', id, user.id)
        return result({ id, excluido: true })
      })

      server.registerTool('enviar_imagem', {
        description: 'Envia uma imagem PNG, JPEG ou WEBP para o Storage do BoraMed e devolve a URL para usar em frente_imagem_url/verso_imagem_url de flashcards (destino flashcard, até 2 MiB) ou em imagem_url de questões e alternativas (destino questao, até 5 MiB). Informe conteudo_base64 ou url_origem (https), nunca os dois.',
        inputSchema: z.object({ destino: z.enum(['flashcard', 'questao']), conteudo_base64: z.string().min(20).max(7_000_000).optional(), url_origem: z.string().url().max(2000).optional() }),
      }, async ({ destino, conteudo_base64, url_origem }) => {
        if (!conteudo_base64 === !url_origem) fail('Informe conteudo_base64 ou url_origem, apenas um dos dois.')
        const target = IMAGE_TARGETS[destino]
        const bytes = conteudo_base64
          ? Uint8Array.from(atob(conteudo_base64.replace(/^data:image\/[a-z]+;base64,/, '')), (c) => c.charCodeAt(0))
          : await readImageUrl(url_origem!, target.maxBytes)
        if (bytes.byteLength > target.maxBytes) fail(`A imagem passa do limite de ${target.maxBytes / 1024 / 1024} MiB.`)
        const type = imageType(bytes)
        if (!type) fail('O arquivo precisa ser uma imagem PNG, JPEG ou WEBP válida.')
        // Flashcards só aceitam imagens em user/<id>/ (flashcards_imagem_url_valida).
        const objectPath = destino === 'flashcard'
          ? `user/${user.id}/mcp/${crypto.randomUUID()}.${type.ext}`
          : `mcp/${user.id}/${crypto.randomUUID()}.${type.ext}`
        const { error } = await db.storage.from(target.bucket).upload(objectPath, bytes, { contentType: type.mime, upsert: false })
        if (error) fail(error.message)
        // Mesma forma que o painel grava; o frontend assina a URL quando o bucket é privado.
        const { data } = db.storage.from(target.bucket).getPublicUrl(objectPath)
        return result({ url: data.publicUrl, destino, mime_type: type.mime, tamanho_bytes: bytes.byteLength })
      })

      server.registerTool('listar_flashcards', {
        description: 'Lista todos os decks de flashcards e os cards correspondentes.',
        inputSchema: z.object({ termo: z.string().max(200).optional(), limite: z.number().int().min(1).max(100).default(30), offset: z.number().int().min(0).default(0) }), annotations: { readOnlyHint: true },
      }, async ({ termo, limite, offset }) => {
        let query = db.from('flashcard_decks').select('id,user_id,oficial,titulo,descricao,publico,periodo,cards_count,criado_em,atualizado_em', { count: 'exact' }).order('criado_em', { ascending: false }).range(offset, offset + limite - 1)
        if (termo) query = query.ilike('titulo', `%${termo.replaceAll('%', '\\%').replaceAll('_', '\\_')}%`)
        const { data: decks, error, count } = await query
        if (error) fail(error.message)
        const ids = (decks ?? []).map((d) => d.id)
        const { data: cards, error: cardError } = ids.length ? await db.from('flashcard_cards').select('id,deck_id,posicao,frente,verso,frente_imagem_url,verso_imagem_url').in('deck_id', ids).order('posicao') : { data: [], error: null }
        if (cardError) fail(cardError.message)
        return result({ total: count, decks: (decks ?? []).map((d) => ({ ...d, cards: (cards ?? []).filter((c) => c.deck_id === d.id) })) })
      })

      const periodoDeck = z.number().int().min(1).max(12).nullable().optional().describe('Período do curso (1 a 12) para o filtro da biblioteca; null = todos os períodos. Omitido na atualização, mantém o atual.')
      const cardsSchema = z.array(z.object({ frente: z.string().max(2000).default(''), verso: z.string().max(2000).default(''), frente_imagem_url: z.string().url().nullable().optional(), verso_imagem_url: z.string().url().nullable().optional() })).min(1).max(200)
      server.registerTool('criar_deck_flashcards', {
        description: 'Cria um deck de flashcards com até 200 cards. Com oficial=true (só admin), o deck entra em "Decks oficiais", sem autor, em vez da comunidade; publico=false deixa em rascunho.',
        inputSchema: z.object({ titulo: z.string().min(3).max(120), descricao: z.string().max(500).nullable().optional(), publico: z.boolean().default(true), oficial: z.boolean().default(false), periodo: periodoDeck, cards: cardsSchema }),
      }, async ({ titulo, descricao, publico, oficial, periodo, cards }) => {
        const campos = { p_titulo: titulo, p_descricao: descricao ?? null, p_publico: publico, p_cards: cards, p_periodo: periodo ?? null }
        // Oficial usa a mesma RPC da aba de admin, que confere is_admin() no banco.
        const { data: id, error } = oficial
          ? await userDb.rpc('flashcards_admin_salvar_deck_oficial', { p_deck_id: null, ...campos })
          : await userDb.rpc('flashcards_criar_deck', campos)
        if (error || typeof id !== 'string') fail(error?.message ?? 'Não foi possível criar deck.')
        await markOwned(db, 'flashcard_deck', id, user.id)
        return result({ id, titulo, oficial, quantidade_cards: cards.length })
      })

      server.registerTool('atualizar_deck_flashcards', {
        description: 'Atualiza um deck e sua lista completa de cards, somente se criado por este usuário via MCP. oficial=true (só admin) move o deck para "Decks oficiais"; false devolve para os decks do usuário; sem o campo, mantém como está.',
        inputSchema: z.object({ id: z.string().uuid(), titulo: z.string().min(3).max(120), descricao: z.string().max(500).nullable().optional(), publico: z.boolean().default(true), oficial: z.boolean().optional(), periodo: periodoDeck, cards: cardsSchema }),
      }, async ({ id, titulo, descricao, publico, oficial, periodo, cards }) => {
        await owned(db, 'flashcard_deck', id, user.id)
        const { data: atual, error: atualError } = await db.from('flashcard_decks').select('oficial').eq('id', id).maybeSingle()
        if (atualError || !atual) fail(atualError?.message ?? 'Deck não encontrado.')
        const { error } = await userDb.rpc('flashcards_atualizar_deck', { p_deck_id: id, p_titulo: titulo, p_descricao: descricao ?? null, p_publico: publico, p_cards: cards, ...(periodo === undefined ? {} : { p_periodo: periodo }) })
        if (error) fail(error.message)
        // Service role: quem autoriza é a checagem de papel admin feita acima, a cada requisição.
        const mudanca = mudancaOficial(oficial, atual.oficial === true, user.id)
        if (mudanca) {
          const { error: oficialError } = await db.from('flashcard_decks').update(mudanca).eq('id', id)
          if (oficialError) fail(`Conteúdo atualizado, mas não foi possível alterar oficial: ${oficialError.message}`)
        }
        return result({ id, atualizado: true, oficial: oficial ?? atual.oficial, quantidade_cards: cards.length })
      })

      server.registerTool('excluir_deck_flashcards', {
        description: 'Exclui um deck criado por este usuário via MCP e as imagens que ele enviou pelo MCP para esse deck.',
        inputSchema: z.object({ id: z.string().uuid() }), annotations: { destructiveHint: true },
      }, async ({ id }) => {
        await owned(db, 'flashcard_deck', id, user.id)
        const { data: cards } = await db.from('flashcard_cards').select('frente_imagem_url,verso_imagem_url').eq('deck_id', id)
        const { error } = await db.from('flashcard_decks').delete().eq('id', id)
        if (error) fail(error.message)
        // Remove só imagens enviadas pelo MCP; imagens reaproveitadas do acervo ficam.
        const marker = `/flashcard-imagens/user/${user.id}/mcp/`
        const paths = (cards ?? []).flatMap((c) => [c.frente_imagem_url, c.verso_imagem_url])
          .filter((u): u is string => typeof u === 'string' && u.includes(marker))
          .map((u) => u.slice(u.indexOf(marker) + '/flashcard-imagens/'.length).split(/[?#]/)[0])
        if (paths.length) await db.storage.from('flashcard-imagens').remove(paths)
        await deleteOwned(db, 'flashcard_deck', id, user.id)
        return result({ id, excluido: true })
      })


      // ── Gabaritos extraoficiais (CRUD completo) ───────────────────────────
      const questaoGabaritoSchema = z.object({
        numero: z.number().int().min(1).max(200),
        resposta: z.enum(['A', 'B', 'C', 'D', 'E']).nullable().optional(),
        anulada: z.boolean().default(false),
        area: z.string().max(60).nullable().optional(),
        comentario: z.string().max(1000).nullable().optional(),
      })
      const cabecalhoGabarito = z.object({
        tipo_prova: z.string().min(1).max(40).describe('N1, N2, P1, P2, Integradora, TPI, SOI, HAM ou outro nome curto'),
        periodo: z.number().int().min(1).max(12),
        semestre: z.string().regex(/^\d{4}\.[12]$/).describe('Ex.: 2026.2'),
        data_prova: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
        titulo: z.string().max(120).nullable().optional().describe('Opcional; sem título vira "N2 · 3º período"'),
        observacao: z.string().max(600).nullable().optional(),
        qtd_alternativas: z.number().int().min(2).max(5).default(5),
        conferido_oficial: z.boolean().default(false),
      })
      const folhaGabarito = {
        respostas: z.string().max(4000).optional().describe('Atalho: sequência como "ABCDXA?E…" ou "1-A 2-B". X = anulada, ? = em análise.'),
        questoes: z.array(questaoGabaritoSchema).min(1).max(200).optional().describe('Folha detalhada, com área/comentário por questão. Substitui a folha inteira.'),
      }

      const cadernoGabaritoSchema = z.object({
        nome: z.string().min(1).max(40).describe('O que está na capa do caderno: "Azul", "Caderno B"…'),
        ...folhaGabarito,
      })
      const cadernosGabarito = z.array(cadernoGabaritoSchema).min(1).max(12)
        .describe('Prova com vários cadernos: um item por caderno, cada um com a sua folha (respostas OU questoes). Todos com o mesmo nº de questões. Em vez de respostas/questoes na raiz.')
      type CadernoPayload = { id?: string; nome: string; questoes: QuestaoGabarito[] }
      const chaveNome = (n: string) => n.trim().toLocaleLowerCase('pt-BR')

      const montarFolha = (qtd: number, respostas?: string, questoes?: z.infer<typeof questaoGabaritoSchema>[]): QuestaoGabarito[] | null => {
        if (respostas && questoes) fail('Informe respostas OU questoes, não os dois.')
        if (respostas) return parseRespostasGabarito(respostas, qtd)
        if (questoes) {
          return [...questoes].sort((a, b) => a.numero - b.numero).map((q) => ({
            numero: q.numero, resposta: q.anulada ? null : (q.resposta ?? null), anulada: q.anulada, area: q.area ?? null, comentario: q.comentario ?? null,
          }))
        }
        return null
      }

      const lerGabarito = async (slug: string) => {
        const { data, error } = await userDb.rpc('get_gabarito_prova', { p_slug: slug })
        if (error) fail(error.message)
        if (!data) fail('Gabarito não encontrado.')
        return data as Record<string, unknown> & { id: string; slug: string; qtd_alternativas: number; cadernos: { id: string; nome: string; questoes: QuestaoGabarito[] }[] }
      }

      const avisarAlunos = async (id: string) => {
        const app = await userDb.rpc('admin_publicar_gabarito_prova', { p_id: id, p_publicar: true, p_notificar: true })
        if (app.error) fail(app.error.message)
        const email = await userDb.functions.invoke('enviar-campanha-email', { body: { modo: 'gabarito', gabarito_id: id } })
        return {
          notificados_no_app: (app.data as { notificados?: number } | null)?.notificados ?? 0,
          email: email.error ? { erro: email.error.message } : email.data,
        }
      }

      server.registerTool('listar_gabaritos', {
        description: 'Lista todos os gabaritos extraoficiais (rascunhos e publicados) com progresso, visualizações e estado do aviso por app/e-mail.',
        inputSchema: z.object({}), annotations: { readOnlyHint: true },
      }, async () => {
        const { data, error } = await userDb.rpc('admin_listar_gabaritos_provas')
        if (error) fail(error.message)
        return result({ gabaritos: data })
      })

      server.registerTool('obter_gabarito', {
        description: 'Lê um gabarito (inclusive rascunho) com a folha de respostas completa.',
        inputSchema: z.object({ slug: z.string().min(1).max(80) }), annotations: { readOnlyHint: true },
      }, async ({ slug }) => result(await lerGabarito(slug)))

      server.registerTool('criar_gabarito', {
        description: 'Cria um gabarito extraoficial de prova. Prova com um caderno só: informe respostas ou questoes. Prova com vários cadernos (Azul, Verde, A, B…): informe `cadernos`, cada um com nome e a sua folha. Por padrão fica em rascunho; com publicar=true vai ao ar, e com avisar_alunos=true avisa os alunos do período (no app, todos; por e-mail, até 50, fora de Ipatinga primeiro). Devolve o slug e o link público.',
        inputSchema: cabecalhoGabarito.extend({ ...folhaGabarito, cadernos: cadernosGabarito.optional(), publicar: z.boolean().default(false), avisar_alunos: z.boolean().default(false) }),
      }, async ({ respostas, questoes, cadernos, publicar, avisar_alunos, ...cabecalho }) => {
        let cadernosPayload: CadernoPayload[]
        if (cadernos) {
          if (respostas || questoes) fail('Informe cadernos OU respostas/questoes na raiz, não os dois.')
          cadernosPayload = cadernos.map((c) => {
            const folha = montarFolha(cabecalho.qtd_alternativas, c.respostas, c.questoes)
            if (!folha) fail(`Informe respostas ou questoes para o caderno "${c.nome}".`)
            return { nome: c.nome, questoes: folha }
          })
        } else {
          const folha = montarFolha(cabecalho.qtd_alternativas, respostas, questoes)
          if (!folha) fail('Informe respostas, questoes ou cadernos.')
          cadernosPayload = [{ nome: 'Caderno único', questoes: folha }]
        }
        const { data, error } = await userDb.rpc('admin_salvar_gabarito_prova', { p_payload: { ...cabecalho, cadernos: cadernosPayload } })
        if (error) fail(error.message)
        const salvo = data as { id: string; slug: string }
        let publicacao: unknown = null
        if (publicar) {
          const pub = await userDb.rpc('admin_publicar_gabarito_prova', { p_id: salvo.id, p_publicar: true, p_notificar: false })
          if (pub.error) fail(`Criado como rascunho, mas não publicou: ${pub.error.message}`)
          publicacao = avisar_alunos ? await avisarAlunos(salvo.id) : pub.data
        }
        return result({ ...salvo, link_publico: `https://www.boramedoficial.com.br/gabaritos/${salvo.slug}`, publicado: publicar, publicacao })
      })

      server.registerTool('atualizar_gabarito', {
        description: 'Atualiza qualquer gabarito: cabeçalho e/ou folhas. Gabarito de um caderno: respostas ou questoes substituem a folha. Com vários cadernos: use `caderno` (nome) junto de respostas/questoes para trocar a folha de UM caderno, ou `cadernos` para redefinir a lista (casa por nome: quem já existe mantém o link; o que não vier é excluído). O slug e o link nunca mudam.',
        inputSchema: z.object({
          slug: z.string().min(1).max(80),
          alteracoes: cabecalhoGabarito.partial().extend({
            ...folhaGabarito,
            caderno: z.string().min(1).max(40).optional().describe('Nome do caderno a que respostas/questoes se aplicam (obrigatório se a prova tem mais de um).'),
            cadernos: cadernosGabarito.optional(),
          }),
        }),
      }, async ({ slug, alteracoes }) => {
        const atual = await lerGabarito(slug)
        const { respostas, questoes, caderno, cadernos, ...cabecalho } = alteracoes
        const qtd = cabecalho.qtd_alternativas ?? atual.qtd_alternativas
        let cadernosPayload: CadernoPayload[]
        if (cadernos) {
          if (respostas || questoes || caderno) fail('Informe cadernos OU respostas/questoes (com `caderno`), não os dois.')
          cadernosPayload = cadernos.map((c) => {
            const existente = atual.cadernos.find((x) => chaveNome(x.nome) === chaveNome(c.nome))
            const folha = montarFolha(qtd, c.respostas, c.questoes) ?? existente?.questoes
            if (!folha) fail(`O caderno "${c.nome}" é novo: informe respostas ou questoes para ele.`)
            return { id: existente?.id, nome: c.nome, questoes: folha }
          })
        } else {
          cadernosPayload = atual.cadernos.map((c) => ({ id: c.id, nome: c.nome, questoes: c.questoes }))
          const folha = montarFolha(qtd, respostas, questoes)
          if (folha) {
            if (cadernosPayload.length > 1 && !caderno) {
              fail(`Este gabarito tem ${cadernosPayload.length} cadernos (${cadernosPayload.map((c) => c.nome).join(', ')}): informe \`caderno\` com o nome do que você quer atualizar.`)
            }
            const alvo = caderno ? cadernosPayload.find((c) => chaveNome(c.nome) === chaveNome(caderno)) : cadernosPayload[0]
            if (!alvo) fail(`Caderno "${caderno}" não existe neste gabarito. Use \`cadernos\` para criar.`)
            alvo.questoes = folha
          } else if (caderno) {
            fail('Informe respostas ou questoes junto de `caderno`.')
          }
        }
        const payload = {
          id: atual.id,
          tipo_prova: atual['tipo_prova'], periodo: atual['periodo'], semestre: atual['semestre'], data_prova: atual['data_prova'],
          titulo: atual['titulo'], observacao: atual['observacao'], qtd_alternativas: atual.qtd_alternativas, conferido_oficial: atual['conferido_oficial'],
          ...cabecalho,
          cadernos: cadernosPayload,
        }
        const { data, error } = await userDb.rpc('admin_salvar_gabarito_prova', { p_payload: payload })
        if (error) fail(error.message)
        return result({ ...(data as object), atualizado: true })
      })

      server.registerTool('publicar_gabarito', {
        description: 'Publica (publicar=true) ou tira do ar (publicar=false) um gabarito. Com avisar_alunos=true, avisa o período: notificação no app para todos e e-mail para até 50 (fora de Ipatinga primeiro). Cada canal sai uma vez só por gabarito.',
        inputSchema: z.object({ slug: z.string().min(1).max(80), publicar: z.boolean().default(true), avisar_alunos: z.boolean().default(false) }),
      }, async ({ slug, publicar, avisar_alunos }) => {
        const atual = await lerGabarito(slug)
        const { data, error } = await userDb.rpc('admin_publicar_gabarito_prova', { p_id: atual.id, p_publicar: publicar, p_notificar: false })
        if (error) fail(error.message)
        const aviso = publicar && avisar_alunos ? await avisarAlunos(atual.id) : null
        return result({ slug, ...(data as object), aviso, link_publico: `https://www.boramedoficial.com.br/gabaritos/${slug}` })
      })

      server.registerTool('excluir_gabarito', {
        description: 'Exclui definitivamente um gabarito (o link público para de funcionar).',
        inputSchema: z.object({ slug: z.string().min(1).max(80) }), annotations: { destructiveHint: true },
      }, async ({ slug }) => {
        const atual = await lerGabarito(slug)
        const { error } = await userDb.rpc('admin_excluir_gabarito_prova', { p_id: atual.id })
        if (error) fail(error.message)
        return result({ slug, excluido: true })
      })

      // ── Dimensões de nota por período (Minhas notas; CRUD completo) ──────────
      const subitemNotaSchema = z.object({
        nome: z.string().min(1).max(120),
        pontos: z.number().positive().max(100),
        descricao: z.string().max(300).nullable().optional(),
      })
      const itemNotaSchema = subitemNotaSchema.extend({
        subitens: z.array(subitemNotaSchema).min(2).max(12).optional()
          .describe('Partes com nota própria (parciais, encontros, etapas). Precisam somar os pontos do item; a nota do aluno vai em cada parte.'),
      })
      const dimensaoNotaSchema = z.object({
        tipo: z.enum(['cognitiva', 'habilidades', 'unica']).describe('cognitiva = teoria; habilidades = Habilidades e Atitudes (prática); unica = dimensão única (sozinha no eixo)'),
        nome: z.string().max(80).optional().describe('Opcional; padrão "Dimensão Cognitiva", "Habilidades e Atitudes" ou "Conhecimentos, Habilidades e Atitudes"'),
        itens: z.array(itemNotaSchema).min(1).max(30).describe('Avaliações da dimensão; normalmente somam 100'),
      })
      const eixoNotaSchema = z.object({
        sigla: z.string().min(1).max(20).describe('Ex.: "SOI III"'),
        nome: z.string().min(1).max(120).describe('Ex.: "Sistemas Orgânicos Integrados III"'),
        exame_especial: z.boolean().optional().describe('A cognitiva deste eixo admite exame especial (SOI/HAM/IESC/MCM sim; PIEPE não). Em atualizar, omitido mantém o valor atual; em criar, omitido = false.'),
        dimensoes: z.array(dimensaoNotaSchema).min(1).max(3),
      })
      const cabecalhoNota = z.object({
        periodo: z.number().int().min(1).max(12),
        semestre: z.string().regex(/^\d{4}\.[12]$/).describe('Ex.: 2027.1'),
        titulo: z.string().max(120).nullable().optional().describe('Opcional; sem título vira "3º período · 2027.1"'),
        fonte: z.string().max(160).nullable().optional().describe('Ex.: "Regulamento do sistema de avaliação 2027.1"'),
        nota_minima: z.number().positive().max(100).default(70).describe('% mínimo de cada dimensão'),
        nota_minima_exame: z.number().min(0).max(100).default(40).describe('% mínimo da cognitiva para o exame especial'),
        frequencia_minima: z.number().int().min(0).max(100).default(75),
        observacao: z.string().max(1000).nullable().optional(),
      })
      type RegulamentoNota = z.infer<typeof cabecalhoNota> & { id: string; status: string; eixos: EixoNota[] }

      const lerRegulamentoNota = async (id: string): Promise<RegulamentoNota> => {
        const { data, error } = await userDb.rpc('admin_get_notas_regulamento', { p_id: id })
        if (error) fail(error.message)
        return data as RegulamentoNota
      }
      /**
       * Resolve o regulamento de um período. Para leitura, prefere o publicado.
       * Para escrita (`exigirUnico`), se houver mais de um não arquivado (ex.:
       * o publicado 2026.2 e um rascunho 2027.1), recusa e pede o id: errar o
       * alvo mexeria no que os alunos estão vendo.
       */
      const idPorPeriodo = async (periodo: number, exigirUnico = false): Promise<string> => {
        const { data, error } = await userDb.rpc('admin_listar_notas_regulamentos')
        if (error) fail(error.message)
        const lista = (data ?? []) as { id: string; periodo: number; status: string; semestre: string }[]
        const doPeriodo = lista.filter((r) => r.periodo === periodo)
        if (exigirUnico) {
          const vivos = doPeriodo.filter((r) => r.status !== 'arquivado')
          if (vivos.length > 1) {
            fail(`O ${periodo}º período tem ${vivos.length} regulamentos (${vivos.map((r) => `${r.semestre} ${r.status}: ${r.id}`).join('; ')}). Informe o id.`)
          }
          if (vivos.length === 1) return vivos[0].id
        }
        const alvo = doPeriodo.find((r) => r.status === 'publicado') ?? [...doPeriodo].sort((a, b) => b.semestre.localeCompare(a.semestre))[0]
        if (!alvo) fail(`Nenhum regulamento cadastrado para o ${periodo}º período.`)
        return alvo.id
      }
      const publicarNota = async (id: string, publicar: boolean, avisar: boolean) => {
        const { data, error } = await userDb.rpc('admin_publicar_notas_regulamento', { p_id: id, p_publicar: publicar, p_notificar: publicar && avisar })
        if (error) fail(error.message)
        return data as { status: string; notificados: number; arquivado_id: string | null }
      }
      const idOuPeriodo = z.object({
        id: z.string().uuid().optional(),
        periodo: z.number().int().min(1).max(12).optional().describe('Alternativa ao id: pega o publicado do período (ou o rascunho mais recente)'),
      })

      server.registerTool('listar_dimensoes_nota', {
        description: 'Lista os regulamentos de dimensões de nota (Minhas notas) por período: status (rascunho/publicado/arquivado), eixos e quantos alunos do período já lançaram notas.',
        inputSchema: z.object({}), annotations: { readOnlyHint: true },
      }, async () => {
        const { data, error } = await userDb.rpc('admin_listar_notas_regulamentos')
        if (error) fail(error.message)
        return result({ regulamentos: data })
      })

      server.registerTool('obter_dimensoes_nota', {
        description: 'Lê a árvore completa de um regulamento de notas (eixos → dimensões → itens → subitens, com pontos) e quantos alunos lançaram nota em cada item. Informe id ou periodo.',
        inputSchema: idOuPeriodo, annotations: { readOnlyHint: true },
      }, async ({ id, periodo }) => {
        if (!id && !periodo) fail('Informe id ou periodo.')
        return result(await lerRegulamentoNota(id ?? await idPorPeriodo(periodo!)))
      })

      server.registerTool('criar_dimensoes_nota', {
        description: 'Cadastra o regulamento de notas de um período (ex.: a partir do PDF/Word do sistema de avaliação): eixos (SOI, HAM, IESC, MCM, PIEPE…), cada um com dimensões cognitiva + habilidades (independentes, 70 em cada) ou uma dimensão única, e os itens com pontos. Itens divididos (APG 20+15, Memorial 2,5+2,5…) vão em subitens. Nasce rascunho; com publicar=true vai ao ar para os alunos do período (arquivando o publicado anterior do mesmo período) e com avisar_alunos=true eles recebem aviso no sino.',
        inputSchema: cabecalhoNota.extend({
          eixos: z.array(eixoNotaSchema).min(1).max(15),
          publicar: z.boolean().default(false),
          avisar_alunos: z.boolean().default(true),
        }),
      }, async ({ eixos, publicar, avisar_alunos, ...cabecalho }) => {
        const { data, error } = await userDb.rpc('admin_salvar_notas_regulamento', { p_payload: { ...cabecalho, eixos } })
        if (error) fail(error.message)
        const salvo = data as { id: string }
        const publicacao = publicar ? await publicarNota(salvo.id, true, avisar_alunos) : null
        return result({ ...salvo, status: publicacao?.status ?? 'rascunho', publicacao, avisos: conferirSomas(eixos), editar_no_admin: `https://www.boramedoficial.com.br/admin/notas/${salvo.id}` })
      })

      server.registerTool('atualizar_dimensoes_nota', {
        description: 'Atualiza um regulamento de notas: cabeçalho e/ou a árvore de eixos. Se mandar `eixos`, ela SUBSTITUI a árvore inteira; ids são herdados casando eixo pela sigla, dimensão pelo tipo e item/subitem pelo nome, então as notas já lançadas pelos alunos nos itens que continuam são preservadas (as dos itens removidos são apagadas; a resposta conta quantas).',
        inputSchema: idOuPeriodo.extend({
          alteracoes: cabecalhoNota.partial().extend({ eixos: z.array(eixoNotaSchema).min(1).max(15).optional() }),
        }),
      }, async ({ id, periodo, alteracoes }) => {
        if (!id && !periodo) fail('Informe id ou periodo.')
        const atual = await lerRegulamentoNota(id ?? await idPorPeriodo(periodo!, true))
        const { eixos, ...cabecalho } = alteracoes
        const arvore = eixos ? herdarIds(atual.eixos, eixos) : atual.eixos
        const payload = {
          id: atual.id,
          periodo: atual.periodo, semestre: atual.semestre, titulo: atual.titulo, fonte: atual.fonte,
          nota_minima: atual.nota_minima, nota_minima_exame: atual.nota_minima_exame,
          frequencia_minima: atual.frequencia_minima, observacao: atual.observacao,
          ...cabecalho,
          eixos: arvore,
        }
        const { data, error } = await userDb.rpc('admin_salvar_notas_regulamento', { p_payload: payload })
        if (error) fail(error.message)
        return result({ ...(data as object), atualizado: true, avisos: conferirSomas(arvore) })
      })

      server.registerTool('publicar_dimensoes_nota', {
        description: 'Publica (publicar=true) ou tira do ar (publicar=false) um regulamento de notas. Só um fica no ar por período: publicar arquiva o anterior. Com avisar_alunos=true (padrão), os alunos do período recebem aviso no sino, uma vez só por regulamento.',
        inputSchema: idOuPeriodo.extend({ publicar: z.boolean().default(true), avisar_alunos: z.boolean().default(true) }),
      }, async ({ id, periodo, publicar, avisar_alunos }) => {
        if (!id && !periodo) fail('Informe id ou periodo.')
        const alvo = id ?? await idPorPeriodo(periodo!, true)
        const reg = await lerRegulamentoNota(alvo)
        return result({ id: alvo, periodo: reg.periodo, semestre: reg.semestre, ...(await publicarNota(alvo, publicar, avisar_alunos)) })
      })

      server.registerTool('excluir_dimensoes_nota', {
        description: 'Exclui definitivamente um regulamento de notas e as notas que os alunos lançaram nele. Exige o id (obtenha com listar_dimensoes_nota). Regulamento no ar precisa sair do ar antes (publicar_dimensoes_nota com publicar=false).',
        inputSchema: z.object({ id: z.string().uuid() }), annotations: { destructiveHint: true },
      }, async ({ id }) => {
        const { error } = await userDb.rpc('admin_excluir_notas_regulamento', { p_id: id })
        if (error) fail(error.message)
        return result({ id, excluido: true })
      })

      server.registerTool('listar_taxonomia', {
        description: 'Lista disciplinas, temas e categorias necessárias para criar questões e materiais.',
        inputSchema: z.object({}), annotations: { readOnlyHint: true },
      }, async () => {
        const [{ data: disciplines, error: dError }, { data: themes, error: tError }, { data: categories, error: cError }, { data: topics, error: pError }] = await Promise.all([
          db.from('disciplina').select('id,nome,periodo').order('periodo').order('nome'),
          db.from('tema').select('id,nome,disciplina_id').order('nome'),
          db.from('material_categoria').select('id,slug,titulo,descricao,ordem,ativo').order('ordem'),
          db.from('material_topico').select('id,categoria_id,titulo,ordem,ativo').order('ordem'),
        ])
        if (dError || tError || cError || pError) fail(dError?.message ?? tError?.message ?? cError?.message ?? pError?.message ?? 'Falha ao ler taxonomia')
        return result({ disciplinas: disciplines, temas: themes, categorias_materiais: categories, topicos_materiais: topics })
      })

      // ---- Temas: CRUD completo, sem a trava de autoria ----
      // As escritas usam o token do próprio usuário (userDb): as políticas de
      // tema/questao_tema exigem is_admin(), que continua sendo a autorização.

      const TEMA_COLS = 'id,nome,disciplina_id,parent_id,tipos_prova,criado_em,atualizado_em'
      const tiposProva = z.array(z.enum(QUESTION_TYPES)).min(1).max(3).nullable()
        .describe('Tipos de prova em que o tema aparece. null = todos.')

      async function temaExiste(id: string): Promise<void> {
        const { data, error } = await db.from('tema').select('id').eq('id', id).maybeSingle()
        if (error) fail(error.message)
        if (!data) fail(`Tema ${id} não encontrado.`)
      }

      // Impede que um tema vire subtema dele mesmo ou de um descendente.
      async function semCiclo(id: string, novoPai: string): Promise<void> {
        let atual: string | null = novoPai
        for (let i = 0; atual && i < 50; i++) {
          if (atual === id) fail('O tema pai escolhido é o próprio tema ou um subtema dele.')
          const resp: { data: { parent_id?: unknown } | null; error: { message: string } | null } =
            await db.from('tema').select('parent_id').eq('id', atual).maybeSingle()
          if (resp.error) fail(resp.error.message)
          if (!resp.data) fail(`Tema pai ${atual} não encontrado.`)
          atual = (resp.data.parent_id as string | null) ?? null
        }
      }

      // Garante um tema principal em cada questão que ainda tem temas.
      async function corrigirPrincipal(questaoIds: string[]): Promise<void> {
        if (!questaoIds.length) return
        const { data, error } = await db.from('questao_tema').select('questao_id,tema_id,principal').in('questao_id', questaoIds)
        if (error) fail(error.message)
        const porQuestao = new Map<string, { tema_id: string; principal: boolean }[]>()
        for (const row of data ?? []) {
          const lista = porQuestao.get(row['questao_id'] as string) ?? []
          lista.push({ tema_id: row['tema_id'] as string, principal: row['principal'] as boolean })
          porQuestao.set(row['questao_id'] as string, lista)
        }
        for (const [questaoId, temas] of porQuestao) {
          if (temas.some((t) => t.principal)) continue
          const { error: upError } = await userDb.from('questao_tema').update({ principal: true })
            .eq('questao_id', questaoId).eq('tema_id', temas[0].tema_id)
          if (upError) fail(upError.message)
        }
      }

      async function questoesExistentes(ids: string[]): Promise<{ existentes: string[]; nao_encontradas: string[] }> {
        const { data, error } = await db.from('questao').select('id').in('id', ids)
        if (error) fail(error.message)
        const set = new Set((data ?? []).map((q) => q.id))
        return { existentes: ids.filter((id) => set.has(id)), nao_encontradas: ids.filter((id) => !set.has(id)) }
      }

      server.registerTool('listar_temas', {
        description: 'Lista os temas com disciplina, tema pai, tipos de prova e quantidade de questões vinculadas (qualquer status).',
        inputSchema: z.object({
          termo: z.string().max(200).optional(), disciplina_id: z.string().uuid().optional(),
          parent_id: z.string().uuid().optional().describe('Só os subtemas diretos deste tema.'),
          tipo_prova: z.enum(QUESTION_TYPES).optional().describe('Temas que aparecem neste tipo de prova (inclui os de todos os tipos).'),
        }), annotations: { readOnlyHint: true },
      }, async ({ termo, disciplina_id, parent_id, tipo_prova }) => {
        let query = db.from('tema').select(`${TEMA_COLS},questao_tema(count)`).order('nome')
        if (termo) query = query.ilike('nome', `%${termo.replaceAll('%', '\\%').replaceAll('_', '\\_')}%`)
        if (disciplina_id) query = query.eq('disciplina_id', disciplina_id)
        if (parent_id) query = query.eq('parent_id', parent_id)
        if (tipo_prova) query = query.or(`tipos_prova.is.null,tipos_prova.cs.{${tipo_prova}}`)
        const { data, error } = await query
        if (error) fail(error.message)
        const temas = ((data ?? []) as Record<string, unknown>[]).map(({ questao_tema, ...tema }) => ({
          ...tema, qtd_questoes: (questao_tema as { count: number }[] | undefined)?.[0]?.count ?? 0,
        }))
        return result({ total: temas.length, temas })
      })

      server.registerTool('obter_tema', {
        description: 'Lê um tema com tema pai, subtemas e as questões vinculadas (paginadas).',
        inputSchema: z.object({ id: z.string().uuid(), limite: z.number().int().min(1).max(200).default(50), offset: z.number().int().min(0).default(0) }),
        annotations: { readOnlyHint: true },
      }, async ({ id, limite, offset }) => {
        const [{ data: tema, error }, { data: subtemas, error: sError }, { data: vinculos, error: vError, count }] = await Promise.all([
          db.from('tema').select(TEMA_COLS).eq('id', id).maybeSingle(),
          db.from('tema').select('id,nome').eq('parent_id', id).order('nome'),
          db.from('questao_tema').select('principal,questao:questao_id(id,enunciado,tipo_questao,formato,status,disciplina_id)', { count: 'exact' })
            .eq('tema_id', id).range(offset, offset + limite - 1),
        ])
        if (error || sError || vError) fail(error?.message ?? sError?.message ?? vError?.message ?? 'Falha ao ler tema')
        if (!tema) fail('Tema não encontrado.')
        const questoes = (vinculos ?? []).map((v) => {
          const q = v['questao'] as Record<string, unknown> | null
          const enunciado = typeof q?.['enunciado'] === 'string' ? q['enunciado'] as string : ''
          return { ...q, enunciado: enunciado.length > 300 ? `${enunciado.slice(0, 300)}…` : enunciado, principal: v['principal'] }
        })
        return result({ ...tema, subtemas, total_questoes: count, questoes })
      })

      server.registerTool('criar_tema', {
        description: 'Cadastra um tema (ou subtema, com parent_id). Use listar_taxonomia para os ids de disciplina.',
        inputSchema: z.object({
          nome: z.string().trim().min(1).max(200), disciplina_id: z.string().uuid().nullable().default(null),
          parent_id: z.string().uuid().nullable().default(null), tipos_prova: tiposProva.default(null),
        }), annotations: { destructiveHint: false },
      }, async (input) => {
        if (input.parent_id) await temaExiste(input.parent_id)
        const { data, error } = await userDb.from('tema').insert(input).select(TEMA_COLS).single()
        if (error || !data) fail(error?.message ?? 'Não foi possível criar o tema.')
        return result(data)
      })

      server.registerTool('criar_temas_em_lote', {
        description: 'Cadastra muitos temas de uma vez (até 1000). Pula os que já existem com o mesmo nome (sem diferenciar maiúsculas) na mesma disciplina, então pode ser repetido sem duplicar.',
        inputSchema: z.object({
          temas: z.array(z.object({
            nome: z.string().trim().min(1).max(200), disciplina_id: z.string().uuid().nullable().default(null),
            parent_id: z.string().uuid().nullable().default(null), tipos_prova: tiposProva.default(null),
          })).min(1).max(1000),
        }), annotations: { destructiveHint: false },
      }, async ({ temas }) => {
        const { data: atuais, error: readError } = await db.from('tema').select('nome,disciplina_id')
        if (readError) fail(readError.message)
        const chave = (nome: string, disciplina: unknown) => `${nome.trim().toLowerCase()}|${disciplina ?? ''}`
        const vistos = new Set((atuais ?? []).map((t) => chave(t['nome'] as string, t['disciplina_id'])))
        const novos: typeof temas = []
        const ja_existiam: string[] = []
        for (const tema of temas) {
          const k = chave(tema.nome, tema.disciplina_id)
          if (vistos.has(k)) { ja_existiam.push(tema.nome); continue }
          vistos.add(k)
          novos.push(tema)
        }
        const pais = [...new Set(novos.map((t) => t.parent_id).filter((id): id is string => !!id))]
        if (pais.length) {
          const { data, error } = await db.from('tema').select('id').in('id', pais)
          if (error) fail(error.message)
          const achados = new Set((data ?? []).map((t) => t.id))
          const faltando = pais.filter((id) => !achados.has(id))
          if (faltando.length) fail(`Temas pai não encontrados: ${faltando.join(', ')}`)
        }
        const criados: unknown[] = []
        for (let i = 0; i < novos.length; i += 200) {
          const { data, error } = await userDb.from('tema').insert(novos.slice(i, i + 200)).select('id,nome,disciplina_id')
          if (error) fail(`${error.message} (${criados.length} temas já tinham sido criados antes do erro; repita a chamada que eles serão pulados)`)
          criados.push(...(data ?? []))
        }
        return result({ criados: criados.length, ja_existiam: ja_existiam.length, nomes_ja_existentes: ja_existiam, temas: criados })
      })

      server.registerTool('atualizar_tema', {
        description: 'Atualiza qualquer tema: nome, disciplina, tema pai (null = vira raiz) e tipos de prova.',
        inputSchema: z.object({
          id: z.string().uuid(),
          alteracoes: z.object({
            nome: z.string().trim().min(1).max(200), disciplina_id: z.string().uuid().nullable(),
            parent_id: z.string().uuid().nullable(), tipos_prova: tiposProva,
          }).partial(),
        }),
      }, async ({ id, alteracoes }) => {
        if (!Object.keys(alteracoes).length) fail('Nenhuma alteração informada.')
        await temaExiste(id)
        if (alteracoes.parent_id) await semCiclo(id, alteracoes.parent_id)
        const { data, error } = await userDb.from('tema').update(alteracoes).eq('id', id).select(TEMA_COLS).single()
        if (error || !data) fail(error?.message ?? 'Não foi possível atualizar o tema.')
        return result(data)
      })

      server.registerTool('excluir_tema', {
        description: 'Exclui qualquer tema. As questões não são apagadas, só perdem o vínculo com ele; os subtemas sobem para o pai do tema excluído.',
        inputSchema: z.object({ id: z.string().uuid() }), annotations: { destructiveHint: true },
      }, async ({ id }) => {
        const { data: afetadas, error: aError } = await db.from('questao_tema').select('questao_id').eq('tema_id', id)
        if (aError) fail(aError.message)
        const { data, error } = await userDb.rpc('admin_deletar_tema', { p_tema_id: id })
        if (error) fail(error.message)
        await corrigirPrincipal((afetadas ?? []).map((r) => r['questao_id'] as string))
        return result({ id, excluido: true, ...(data as Record<string, unknown>) })
      })

      server.registerTool('vincular_questoes_tema', {
        description: 'Vincula questões do acervo (qualquer autor) a um tema, sem tirar os outros temas delas. Questão sem tema recebe este como principal; com principal=true ele vira o principal de todas.',
        inputSchema: z.object({ tema_id: z.string().uuid(), questao_ids: z.array(z.string().uuid()).min(1).max(200), principal: z.boolean().default(false) }),
      }, async ({ tema_id, questao_ids, principal }) => {
        await temaExiste(tema_id)
        const { existentes, nao_encontradas } = await questoesExistentes([...new Set(questao_ids)])
        if (existentes.length) {
          if (principal) {
            const { error } = await userDb.from('questao_tema').update({ principal: false }).in('questao_id', existentes).neq('tema_id', tema_id)
            if (error) fail(error.message)
          }
          const { error } = await userDb.from('questao_tema')
            .upsert(existentes.map((questao_id) => ({ questao_id, tema_id, principal })), { onConflict: 'questao_id,tema_id' })
          if (error) fail(error.message)
          await corrigirPrincipal(existentes)
        }
        return result({ tema_id, vinculadas: existentes.length, nao_encontradas })
      })

      server.registerTool('desvincular_questoes_tema', {
        description: 'Tira o vínculo de questões com um tema. As questões continuam no acervo; se o tema era o principal, outro tema da questão assume.',
        inputSchema: z.object({ tema_id: z.string().uuid(), questao_ids: z.array(z.string().uuid()).min(1).max(200) }),
        annotations: { destructiveHint: true },
      }, async ({ tema_id, questao_ids }) => {
        const ids = [...new Set(questao_ids)]
        const { data, error } = await userDb.from('questao_tema').delete().eq('tema_id', tema_id).in('questao_id', ids).select('questao_id')
        if (error) fail(error.message)
        await corrigirPrincipal(ids)
        return result({ tema_id, desvinculadas: (data ?? []).length })
      })

      server.registerTool('definir_temas_questao', {
        description: 'Substitui todos os temas de qualquer questão do acervo. O primeiro da lista vira o principal; lista vazia deixa a questão sem tema.',
        inputSchema: z.object({ questao_id: z.string().uuid(), tema_ids: z.array(z.string().uuid()).max(20) }),
      }, async ({ questao_id, tema_ids }) => {
        const { existentes } = await questoesExistentes([questao_id])
        if (!existentes.length) fail('Questão não encontrada.')
        const unicos = [...new Set(tema_ids)]
        if (unicos.length) {
          const { data, error } = await db.from('tema').select('id').in('id', unicos)
          if (error) fail(error.message)
          const achados = new Set((data ?? []).map((t) => t.id))
          const faltando = unicos.filter((id) => !achados.has(id))
          if (faltando.length) fail(`Temas não encontrados: ${faltando.join(', ')}`)
        }
        const { data: anteriores, error: readError } = await db.from('questao_tema').select('tema_id,principal').eq('questao_id', questao_id)
        if (readError) fail(readError.message)
        const { error } = await userDb.from('questao_tema').delete().eq('questao_id', questao_id)
        if (error) fail(error.message)
        if (unicos.length) {
          const { error: insertError } = await userDb.from('questao_tema').insert(unicos.map((tema_id, i) => ({ questao_id, tema_id, principal: i === 0 })))
          if (insertError) {
            if (anteriores?.length) await userDb.from('questao_tema').insert(anteriores.map((r) => ({ ...r, questao_id })))
            fail(insertError.message)
          }
        }
        return result({ questao_id, temas: unicos.map((tema_id, i) => ({ tema_id, principal: i === 0 })) })
      })

      return server
    })
    return handler.fetch(req)
  },
))
