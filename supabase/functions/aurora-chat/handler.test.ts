import { assert, assertEquals, assertStringIncludes } from '@std/assert';
import type { Deps } from '../_shared/deps.ts';
import { procurarTemas, resumirNotas } from './acoes.ts';
import { MODELO, recente } from './agente.ts';
import { handleAuroraChat } from './handler.ts';

// ---------------------------------------------------------------------------
// Banco e IA falsos: o teste dita o que cada RPC devolve e o que a IA responde a cada chamada.
// ---------------------------------------------------------------------------
const CONVERSA = 'c0000000-0000-4000-8000-000000000001', QUESTAO = 'c0000000-0000-4000-8000-000000000002';
type Chamada = [string, Record<string, unknown> | undefined];
type Erro = { code: string; message: string };
interface Cenario {
  plano?: string;
  usuario?: { id: string } | null;
  vez?: Record<string, unknown>;
  rpcs?: Record<string, unknown | Erro>;
  conversa?: { tentativa_resposta_id: string | null } | null;
  mensagens?: { papel: string; texto: string }[];
  ia?: unknown[][];
  env?: Record<string, string | undefined>;
  regras?: string;
}

const ESPERA = ': OPENROUTER PROCESSING';
const sse = (pedacos: unknown[]) =>
  new Response(pedacos.map((p) => (p === ESPERA ? `${p}\n\n` : `data: ${JSON.stringify(p)}\n\n`)).join('') + 'data: [DONE]\n\n', { headers: { 'Content-Type': 'text/event-stream' } });
const fala = (texto: string, extra: Record<string, unknown> = {}) => [
  { model: MODELO, provider: 'Meta', choices: [{ delta: { content: texto.slice(0, 3) } }] },
  { choices: [{ delta: { content: texto.slice(3) } }] },
  { usage: { cost: 0.0002, prompt_tokens: 1000, completion_tokens: 50, prompt_tokens_details: { cached_tokens: 900 } }, ...extra },
];
const usa = (nome: string, args: unknown = {}) => [
  { model: MODELO, choices: [{ delta: { tool_calls: [{ index: 0, id: 'x1', function: { name: nome, arguments: '' } }] } }] },
  { choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: JSON.stringify(args) } }] } }] },
  { usage: { cost: 0.0001, prompt_tokens: 900, completion_tokens: 10 } },
];

async function rodar(c: Cenario, corpo: unknown = { mensagem: 'O que é o ciclo de Krebs?' }) {
  const chamadas: Chamada[] = [], pedidos: { url: string; auth: string; corpo: Record<string, unknown> & { messages: { role: string; content: string }[] } }[] = [];
  const padrao: Record<string, unknown> = {
    nivel_acesso: c.plano ?? 'avancado', aurora_reservar: c.vez ?? { ok: true }, aurora_concluir: { conversa_id: CONVERSA, uso: { semana: { usado: 0.1 } } }, ...c.rpcs,
  };
  const db = {
    auth: { getUser: () => Promise.resolve({ data: { user: c.usuario === undefined ? { id: 'u1' } : c.usuario } }) },
    rpc: (nome: string, args?: Record<string, unknown>) => {
      chamadas.push([nome, args]);
      const r = padrao[nome] as Erro | undefined;
      return Promise.resolve(r && typeof r === 'object' && 'code' in r ? { data: null, error: r } : { data: r ?? null, error: null });
    },
    from: (tabela: string) => {
      const q = { select: () => q, eq: () => q, neq: () => q, order: () => q, maybeSingle: () => Promise.resolve({ data: c.conversa ?? null }), limit: () => Promise.resolve({ data: tabela === 'aurora_mensagem' ? (c.mensagens ?? []).toReversed() : [], error: null }) };
      return q;
    },
  };
  const env: Record<string, string | undefined> = { AI_GRADING_BASE_URL: 'https://ia.test/v1', AI_GRADING_API_KEY: 'chave-correcao', AI_GRADING_MODEL: 'reserva/x', ...c.env };
  const ia = [...(c.ia ?? [fala('É a via central.')])];
  const deps = {
    env: (k: string) => env[k], admin: () => db, caller: () => db, now: () => new Date('2026-12-28T12:00:00Z'),
    loadIaConfig: () => Promise.resolve({ temperatura: 0.3, regras_extras: c.regras ?? null }),
    fetch: (url: string, init: RequestInit) => {
      pedidos.push({ url, auth: new Headers(init.headers).get('Authorization')!, corpo: JSON.parse(init.body as string) });
      const r = ia.shift();
      return Promise.resolve(r ? sse(r) : new Response('caiu', { status: 502 }));
    },
  } as unknown as Deps;
  const res = await handleAuroraChat(new Request('https://x/aurora-chat', { method: 'POST', headers: { Authorization: 'Bearer jwt' }, body: JSON.stringify(corpo) }), deps);
  const bruto = await res.text();
  const eventos = res.headers.get('Content-Type') === 'text/event-stream' ? bruto.trim().split('\n\n').map((l) => JSON.parse(l.slice(6)) as { tipo: string; dado: unknown }) : [];
  return {
    res, eventos, pedidos, chamadas, corpo: eventos.length ? null : JSON.parse(bruto),
    texto: eventos.filter((e) => e.tipo === 'texto').map((e) => e.dado).join(''),
    tipos: eventos.map((e) => e.tipo),
    fim: chamadas.find(([n]) => n === 'aurora_concluir')?.[1] as { p_evento: Record<string, unknown>; p_conversa: Record<string, unknown> | null; p_plano: string } | undefined,
  };
}

// ---------------------------------------------------------------------------
Deno.test('responde em streaming, cobra e salva a conversa', async () => {
  const r = await rodar({});
  assertEquals(r.res.status, 200);
  assertEquals(r.texto, 'É a via central.');
  assertEquals(r.eventos.at(-1), { tipo: 'fim', dado: { conversa_id: CONVERSA, uso: { semana: { usado: 0.1 } } } });
  assertEquals(r.fim!.p_evento.tipo, 'resposta');
  assertEquals(r.fim!.p_evento.origem, 'aba');
  assertEquals(r.fim!.p_evento.custo_usd, 0.0002);
  assertEquals(r.fim!.p_evento.tokens_cache, 900);
  assertEquals(r.fim!.p_conversa, { id: null, tentativa_resposta_id: null, pergunta: 'O que é o ciclo de Krebs?', resposta: 'É a via central.', cartoes: [], fontes: [], titulo: 'O que é o ciclo de Krebs?' });
});

Deno.test('recusa antes de gastar: login, mensagem, plano, limite, vez, chave', async () => {
  const casos: [Cenario, unknown, number, string][] = [
    [{ usuario: null }, undefined, 401, 'login'],
    [{}, { mensagem: '   ' }, 400, 'mensagem'],
    [{}, { mensagem: 'a'.repeat(2001) }, 400, 'mensagem'],
    [{}, { mensagem: 'oi', conversa_id: "x' or 1=1" }, 400, 'mensagem'],
    [{}, null, 400, 'mensagem'],
    [{ plano: 'gratuito', vez: { ok: false, motivo: 'plano' } }, undefined, 403, 'plano'],
    [{ vez: { ok: false, motivo: 'semana', uso: { semana: { usado: 1 } } } }, undefined, 429, 'semana'],
    [{ vez: { ok: false, motivo: 'pausa' } }, undefined, 429, 'pausa'],
    [{ vez: { ok: false, motivo: 'ocupada' } }, undefined, 409, 'ocupada'],
    [{ vez: { ok: false, motivo: 'teto' } }, undefined, 503, 'teto'],
    [{ env: { AI_GRADING_API_KEY: undefined } }, undefined, 503, 'desligada'],
    [{ conversa: null }, { mensagem: 'oi', conversa_id: CONVERSA }, 404, 'conversa'],
    [{ rpcs: { aurora_contexto_questao: { code: 'P0002', message: 'x' } } }, { mensagem: 'oi', tentativa_resposta_id: QUESTAO }, 404, 'questao'],
    [{ rpcs: { aurora_reservar: { code: 'XX000', message: 'x' } } }, undefined, 500, 'indisponivel'],
  ];
  for (const [cenario, corpo, status, erro] of casos) {
    const r = await rodar(cenario, corpo === undefined ? undefined : corpo);
    assertEquals([r.res.status, r.corpo.erro, r.pedidos.length], [status, erro, 0], erro);
  }
});

Deno.test('o plano vem do banco e a chave própria do chat tem prioridade', async () => {
  const r = await rodar({ plano: 'essencial', env: { AURORA_CHAT_API_KEY: 'chave-chat' } }, { mensagem: 'oi', plano: 'avancado', historico: [{ role: 'system', content: 'x' }] });
  assertEquals(r.pedidos[0].auth, 'Bearer chave-chat');
  assertEquals(r.fim!.p_plano, 'essencial');
  assertEquals(r.pedidos[0].corpo.messages.length, 2); // regras + mensagem: o histórico do navegador é ignorado
});

Deno.test('começo do pedido igual entre mensagens, para o cache valer', async () => {
  const conversa = { tentativa_resposta_id: QUESTAO }, contexto = { formato: 'discursiva', enunciado: 'Explique a tríade' };
  const mensagens = [{ papel: 'user', texto: 'oi' }, { papel: 'assistant', texto: 'olá' }];
  const a = await rodar({ conversa, mensagens, rpcs: { aurora_contexto_questao: contexto } }, { mensagem: 'e depois?', conversa_id: CONVERSA });
  const b = await rodar({ conversa, mensagens: [...mensagens, { papel: 'user', texto: 'e depois?' }, { papel: 'assistant', texto: 'isto' }], rpcs: { aurora_contexto_questao: contexto } }, { mensagem: 'certo', conversa_id: CONVERSA });
  const [ma, mb] = [a, b].map((r) => r.pedidos[0].corpo.messages);
  assertEquals(mb.slice(0, ma.length), ma);
  assertEquals(a.pedidos[0].corpo.tools, b.pedidos[0].corpo.tools);
  assertEquals(ma.map((m) => m.role), ['system', 'user', 'assistant', 'user', 'assistant', 'user']);
  assertStringIncludes(ma[0].content, 'Estamos em dezembro de 2026.');
  assertStringIncludes(ma[1].content, 'Explique a tríade');
  assertEquals(a.fim!.p_evento.origem, 'discursiva');
});

Deno.test('marca de fora do assunto: conta e nunca aparece, mesmo partida em pedaços', async () => {
  const r = await rodar({ ia: [fala('[FORA] Só posso ajudar com medicina.')] });
  assertEquals(r.texto, 'Só posso ajudar com medicina.');
  assertEquals(r.fim!.p_evento.fora, true);
  assertEquals(r.fim!.p_conversa!.resposta, 'Só posso ajudar com medicina.');

  const reserva = await rodar({ ia: [fala('[FORA] Não posso.').map((p) => ('model' in p ? { ...p, model: 'reserva/x' } : p))] });
  assertEquals(reserva.fim!.p_evento.fora, false);
});

Deno.test('só a marca, sem resposta: refaz sem a regra da marca', async () => {
  const r = await rodar({ ia: [fala('[FORA]'), fala('Procure um pronto-socorro agora ou ligue 192.')] });
  assertEquals(r.texto, 'Procure um pronto-socorro agora ou ligue 192.');
  assert(!r.pedidos[1].corpo.messages[0].content.includes('[FORA]'));
  assertEquals(r.fim!.p_evento.fora, false);
});

Deno.test('ação: consulta, devolve à IA e responde', async () => {
  const r = await rodar({ ia: [usa('meu_desempenho'), fala('Seu ponto fraco é bioquímica.')], rpcs: { get_historico_kpis: { taxa: 61 }, get_desempenho_por_tema: [{ tema_nome: 'Bioquímica', total: 10, acertos: 3, taxa: 30 }], get_caderno_erros_resumo: { total_pendentes: 4 } } });
  assertEquals(r.tipos, ['acao', 'texto', 'texto', 'fim']);
  const resultado = r.pedidos[1].corpo.messages.at(-1)!;
  assertEquals(resultado.role, 'tool');
  assertStringIncludes(resultado.content, 'Bioquímica: 3/10 (30%)');
  assertEquals(r.fim!.p_evento.ferramentas, ['meu_desempenho']);
  assertEquals(r.fim!.p_evento.custo_usd, 0.0001 + 0.0002);
});

Deno.test('Essencial não cria simulado: mostra o cartão do Avançado e não chama a RPC', async () => {
  const r = await rodar({ plano: 'essencial', ia: [usa('criar_simulado', { quantidade: 10 }), fala('Isso é do Avançado.')] });
  assertEquals(r.eventos.find((e) => e.tipo === 'cartao')!.dado, { tipo: 'avancado' });
  assertEquals(r.fim!.p_evento.cartao_avancado, true);
  assert(!r.chamadas.some(([n]) => n === 'gerar_simulado_personalizado'));
  const nomes = (r.pedidos[0].corpo.tools as { function?: { name: string } }[]).map((t) => t.function?.name);
  assert(!nomes.includes('buscar_temas'));
});

Deno.test('Avançado cria um simulado por mensagem, e as questões não chegam à IA', async () => {
  const gerado = { prova_id: 'p1', tentativa: { id: 't1' }, questoes: [{ enunciado: 'SEGREDO', temas: [{ nome: 'Rim' }] }] };
  const r = await rodar({ ia: [usa('criar_simulado', { quantidade: 999, titulo: 'Rim' }), usa('criar_simulado', { quantidade: 10 }), fala('Pronto.')], rpcs: { gerar_simulado_personalizado: gerado } });
  assertEquals(r.eventos.filter((e) => e.tipo === 'cartao').map((e) => e.dado), [{ tipo: 'simulado', titulo: 'Rim', quantidade: 1, prova_id: 'p1', tentativa_id: 't1' }]);
  assertEquals(r.chamadas.filter(([n]) => n === 'gerar_simulado_personalizado').map(([, a]) => a!.p_qtd), [30]);
  assert(!JSON.stringify(r.pedidos).includes('SEGREDO'));
});

Deno.test('flashcards: deck sempre privado e no máximo 12 cards', async () => {
  const cards = Array.from({ length: 20 }, (_, i) => ({ frente: `F${i}`, verso: `V${i}` }));
  const r = await rodar({ ia: [usa('criar_flashcards', { titulo: 'Krebs', cards }), fala('Pronto.')], rpcs: { flashcards_criar_deck: 'd1' } });
  const [, args] = r.chamadas.find(([n]) => n === 'flashcards_criar_deck')!;
  assertEquals([args!.p_publico, (args!.p_cards as unknown[]).length], [false, 12]);
});

Deno.test('busca na web: mostra que está pesquisando, depois as páginas, e guarda as fontes', async () => {
  const anot = (url: string) => ({ url_citation: { title: 'Ministério', url } });
  const r = await rodar({ ia: [[
    ESPERA, // antes do primeiro pedaço ela só está pensando
    { model: MODELO, choices: [{ delta: { content: 'Vou pesquisar.' } }] },
    ESPERA, ESPERA,
    { choices: [{ delta: { annotations: [anot('https://gov.br/a'), anot('https://gov.br/a'), anot('javascript:alert(1)')] } }] },
    { choices: [{ delta: { content: 'Suspensa em 2026.' } }] },
    { usage: { cost: 0.0018, server_tool_use: { web_search_requests: 1 } } },
  ]] });
  assertEquals(r.tipos, ['texto', 'busca', 'acao', 'fontes', 'texto', 'fontes', 'fim']);
  assertEquals(r.fim!.p_conversa!.resposta, 'Suspensa em 2026.');
  assertEquals(r.fim!.p_conversa!.fontes, [{ titulo: 'Ministério', url: 'https://gov.br/a' }]);
  assertEquals(r.fim!.p_evento.buscas, 1);
});

Deno.test('busca na web com as fontes no fim: a resposta não se perde nem é refeita', async () => {
  const r = await rodar({ ia: [[
    { model: MODELO, choices: [{ delta: { content: 'Suspensa em 2026.' } }] },
    { choices: [{ delta: { annotations: [{ url_citation: { title: 'Ministério', url: 'https://gov.br/a' } }] } }] },
  ]] });
  assertEquals(r.tipos, ['texto', 'acao', 'fontes', 'texto', 'fontes', 'fim']);
  assertEquals(r.fim!.p_conversa!.resposta, 'Suspensa em 2026.');
});

Deno.test('demora no meio da resposta não perde texto, e resposta longa não vira pesquisa', async () => {
  const pedaco = (content: string) => ({ model: MODELO, choices: [{ delta: { content } }] });
  const curta = await rodar({ ia: [[pedaco('É a via '), ESPERA, pedaco('central.')]] });
  assertEquals([curta.tipos, curta.texto], [['texto', 'busca', 'texto', 'fim'], 'É a via central.']);
  const longa = await rodar({ ia: [[pedaco('a'.repeat(240)), ESPERA, pedaco('fim.')]] });
  assertEquals(longa.tipos, ['texto', 'texto', 'fim']);
});

Deno.test('busca na web: uma por pergunta, mesmo que a IA siga para outra ação', async () => {
  const buscou = { usage: { cost: 0.0018, server_tool_use: { web_search_requests: 1 } } };
  const r = await rodar({ ia: [[...usa('meus_simulados'), buscou], fala('Pronto.')], rpcs: { meus_simulados: [] } });
  assertEquals(r.pedidos.map((p) => (p.corpo.tools as { type: string }[]).some((t) => t.type === 'openrouter:web_search')), [true, false]);
});

Deno.test('IA fora do ar: avisa, cobra o que gastou, solta a vez e não salva', async () => {
  const r = await rodar({ ia: [usa('meus_simulados')] }); // a segunda chamada devolve 502
  assertEquals(r.tipos, ['acao', 'erro']);
  assertEquals([r.fim!.p_evento.tipo, r.fim!.p_evento.custo_usd, r.fim!.p_conversa], ['falha', 0.0001, null]);
});

Deno.test('aluno sai no meio: a resposta termina, é salva e cobrada', async () => {
  let solta!: () => void;
  const espera = new Promise<void>((ok) => (solta = ok)), concluidas: string[] = [];
  const db = {
    auth: { getUser: () => Promise.resolve({ data: { user: { id: 'u1' } } }) },
    rpc: (nome: string, a?: { p_evento?: { tipo: string } }) => {
      if (nome === 'aurora_concluir') concluidas.push(a!.p_evento!.tipo);
      return Promise.resolve({ data: nome === 'nivel_acesso' ? 'avancado' : { ok: true }, error: null });
    },
  };
  const deps = {
    env: (k: string) => k, admin: () => db, caller: () => db, now: () => new Date(), loadIaConfig: () => Promise.resolve(null),
    fetch: async () => { await espera; return sse(fala('Resposta.')); },
  } as unknown as Deps;
  const res = await handleAuroraChat(new Request('https://x', { method: 'POST', headers: { Authorization: 'x' }, body: '{"mensagem":"oi"}' }), deps);
  await res.body!.cancel();
  solta();
  await new Promise((ok) => setTimeout(ok, 20));
  assertEquals(concluidas, ['resposta']);
});

Deno.test('regras extras do admin entram depois das regras fixas', async () => {
  const r = await rodar({ regras: '- Fale do evento de janeiro.' });
  assert(r.pedidos[0].corpo.messages[0].content.endsWith('- Fale do evento de janeiro.'));
});

Deno.test('histórico gigante perde a metade antiga de uma vez e começa em mensagem do aluno', () => {
  const h = Array.from({ length: 200 }, (_, i) => ({ role: i % 2 ? 'assistant' as const : 'user' as const, content: 'x'.repeat(2000) }));
  const r = recente(h);
  assertEquals([r.length, r[0].role], [100, 'user']);
  assertEquals(recente(h.slice(0, 10)).length, 10);
});

Deno.test('notas: teoria e prática nunca se somam; temas: acha por radical', () => {
  const r = resumirNotas({
    periodo: 1, lancamentos: [{ item_id: 'a', nota: 30 }],
    regulamento: { nota_minima: 70, eixos: [{ sigla: 'SOI', dimensoes: [
      { tipo: 'cognitiva', nome: 'x', itens: [{ id: 'a', nome: 'N1', pontos: 40 }, { id: 'b', nome: 'N2', pontos: 60 }] },
      { tipo: 'habilidades', nome: 'y', itens: [{ id: 'c', nome: 'Prova prática', pontos: 100 }] },
    ] }] },
  }) as { partes: Record<string, unknown>[] };
  assertEquals(r.partes.map((p) => [p.parte, p.meta, p.faltam_pontos, p.precisa_de_percentual_do_que_falta]), [['Teoria', 70, 40, 67], ['Prática', 70, 70, 70]]);
  assertEquals(procurarTemas([{ id: '1', nome: 'Equilíbrio ácido-básico', qtd_questoes: 3 }, { id: '2', nome: 'Ácido úrico', qtd_questoes: 0 }], 'ácido-base').map((t) => t.tema_id), ['1']);
});
