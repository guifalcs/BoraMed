// Chat da Aurora. Uma chamada = uma mensagem do aluno, respondida em streaming (SSE).
// O histórico sai SEMPRE do banco, nunca do navegador, e o plano, do banco com o token do aluno.
//
// Antes de responder: { erro } com 4xx/5xx (ver RECUSAS). Depois: eventos
//   acao (status) | texto (pedaço) | cartao | fontes | fim { conversa_id, uso } | erro

import type { Deps } from '../_shared/deps.ts';
import { corsHeaders, json } from '../_shared/cors.ts';
import type { Plano } from './acoes.ts';
import { responder, type Turno, usoVazio } from './agente.ts';

const MAX_CHARS = 2000;
// Abaixo dos 150 s da Edge Function e dos 3 min em que `aurora_reservar` solta uma vez presa.
const PRAZO_MS = 110_000;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const RECUSAS: Record<string, number> = { plano: 403, banido: 403, desligada: 503, teto: 503, ocupada: 409, pausa: 429, sessao: 429, semana: 429 };

type Contexto = { formato: 'discursiva' | 'objetiva'; enunciado: string } & Record<string, unknown>;

export async function handleAuroraChat(req: Request, deps: Deps): Promise<Response> {
  const cors = corsHeaders(req);
  const recusar = (erro: string, status: number, extra: Record<string, unknown> = {}) => json({ erro, ...extra }, status, cors);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return recusar('metodo', 405);

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return recusar('login', 401);
  const db = deps.caller(authHeader);
  const { data: { user } } = await db.auth.getUser();
  if (!user) return recusar('login', 401);

  const corpo = await req.json().catch(() => null) as Record<string, unknown> | null;
  const mensagem = typeof corpo?.mensagem === 'string' ? corpo.mensagem.trim() : '';
  const id = (v: unknown) => (v == null ? null : typeof v === 'string' && UUID.test(v) ? v : undefined);
  const conversaId = id(corpo?.conversa_id);
  let questaoId = id(corpo?.tentativa_resposta_id);
  if (!mensagem || mensagem.length > MAX_CHARS || conversaId === undefined || questaoId === undefined) return recusar('mensagem', 400);

  const url = deps.env('AI_GRADING_BASE_URL');
  const chave = deps.env('AURORA_CHAT_API_KEY') ?? deps.env('AI_GRADING_API_KEY'); // chave própria: teto de gasto separado da correção
  if (!url || !chave) return recusar('desligada', 503);

  const admin = deps.admin();
  const [{ data: plano, error: erroPlano }, config] = await Promise.all([db.rpc('nivel_acesso'), deps.loadIaConfig('aurora-chat')]);
  if (erroPlano) return recusar('indisponivel', 500);

  // ---- Conversa e questão, com o token do aluno: a RLS responde "não existe" para o que é de outro ----
  let historico: Turno[] = [];
  if (conversaId) {
    const { data: conversa } = await db.from('aurora_conversa').select('tentativa_resposta_id').eq('id', conversaId).maybeSingle();
    if (!conversa) return recusar('conversa', 404);
    questaoId = conversa.tentativa_resposta_id as string | null;
    const { data, error } = await db.from('aurora_mensagem').select('papel, texto').eq('conversa_id', conversaId).order('ordem', { ascending: false }).limit(1000);
    if (error) return recusar('indisponivel', 500);
    historico = (data as { papel: Turno['role']; texto: string }[]).reverse().map((m) => ({ role: m.papel, content: m.texto }));
  }
  let contexto: Contexto | null = null;
  if (questaoId) {
    const { data, error } = await db.rpc('aurora_contexto_questao', { p_tentativa_resposta_id: questaoId });
    // P0009 é o plano: quem recusa é a reserva, logo abaixo, com a mensagem certa.
    if (error && error.code !== 'P0009') return recusar(error.code === 'P0002' ? 'questao' : 'indisponivel', error.code === 'P0002' ? 404 : 500);
    contexto = data as Contexto | null;
  }

  const { data: vez, error: erroVez } = await admin.rpc('aurora_reservar', { p_user_id: user.id, p_plano: plano });
  if (erroVez) {
    console.error('aurora-chat: reserva falhou', erroVez.message);
    return recusar('indisponivel', 500);
  }
  if (!vez.ok) return recusar(vez.motivo, RECUSAS[vez.motivo] ?? 500, { uso: vez.uso });

  // ---- Resposta ----
  const inicio = deps.now().getTime(), uso = usoVazio(), codificador = new TextEncoder();
  let saida: ReadableStreamDefaultController<Uint8Array> | null = null;
  const emitir = (tipo: string, dado: unknown) => saida?.enqueue(codificador.encode(`data: ${JSON.stringify({ tipo, dado })}\n\n`));
  const concluir = async (tipo: 'resposta' | 'falha', conversa: Record<string, unknown> | null) => {
    const { data, error } = await admin.rpc('aurora_concluir', {
      p_user_id: user.id,
      p_plano: plano,
      p_evento: {
        tipo, origem: contexto?.formato ?? 'aba', fora: uso.fora, cartao_avancado: uso.cartoes.some((c) => c.tipo === 'avancado'),
        ferramentas: uso.ferramentas, buscas: uso.buscas, modelo: uso.modelo, provedor: uso.provedor,
        tokens_entrada: uso.entrada, tokens_cache: uso.cache, tokens_saida: uso.saida, custo_usd: uso.custo, duracao_ms: deps.now().getTime() - inicio,
      },
      p_conversa: conversa,
    });
    if (error) throw new Error(`aurora_concluir: ${error.message}`);
    return data;
  };

  const trabalho = async () => {
    let respondeu = false;
    try {
      const resposta = await responder({
        historico: [...historico, { role: 'user', content: mensagem }], contexto, plano: plano as Plano, regrasExtras: config?.regras_extras,
        temperatura: config?.temperatura ?? 0.3, agora: deps.now(), db, uso, emitir,
        conexao: { url, chave, reserva: deps.env('AI_GRADING_MODEL'), fetch: deps.fetch, sinal: AbortSignal.timeout(PRAZO_MS) },
      });
      respondeu = true;
      emitir('fim', await concluir('resposta', {
        id: conversaId, tentativa_resposta_id: questaoId, pergunta: mensagem, resposta, cartoes: uso.cartoes, fontes: uso.fontes,
        titulo: (contexto?.enunciado ?? mensagem).replace(/\s+/g, ' ').slice(0, 80),
      }));
    } catch (e) {
      console.error('aurora-chat:', e instanceof Error ? e.message : e);
      // shortcut: chamada cortada no meio não informa o custo e sai de graça para o aluno; o teto da chave no provedor segura.
      if (!respondeu) await concluir('falha', null).catch((x) => console.error('aurora-chat:', x.message));
      emitir('erro', null);
    } finally {
      saida?.close();
    }
  };

  // Se o aluno sai da tela, a resposta termina, é salva e é cobrada mesmo assim: cancelar perderia o cache já pago.
  const corrente = new ReadableStream<Uint8Array>({
    start(c) {
      saida = c;
      const p = trabalho();
      (globalThis as { EdgeRuntime?: { waitUntil(p: Promise<unknown>): void } }).EdgeRuntime?.waitUntil(p);
    },
    cancel() {
      saida = null;
    },
  });
  return new Response(corrente, { headers: { ...cors, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' } });
}
