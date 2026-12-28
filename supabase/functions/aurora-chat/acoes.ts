// O que a Aurora consegue fazer além de conversar. Tudo roda com o token do próprio aluno (RLS e travas das RPCs
// valem aqui), e as respostas são enxutas de propósito: o que a IA lê é o que a gente paga.

import type { SupabaseClient } from 'jsr:@supabase/supabase-js@2.108.2';
import { type Card, montarPayloadDeck, resumirSimulado } from '../boramed-mcp-aluno/cota.ts';

export type Plano = 'essencial' | 'avancado';
export type Cartao =
  | { tipo: 'simulado'; titulo: string; quantidade: number; prova_id: string; tentativa_id: string }
  | { tipo: 'flashcards'; titulo: string; deck_id: string; cards: Card[] }
  | { tipo: 'avancado' };
/** `saida` volta para a IA; `cartao` vai para a tela do aluno. */
type Resultado = { saida: unknown; cartao?: Cartao };
type Args = Record<string, unknown>;

interface Acao {
  so?: 'avancado';
  rotulo: string;
  descricao: string;
  args: Record<string, unknown>;
  roda(db: SupabaseClient, args: Args): Promise<Resultado>;
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const um = (n: number) => Math.round(n * 10) / 10;

async function rpc<T>(db: SupabaseClient, nome: string, args?: Args): Promise<T> {
  const { data, error } = await db.rpc(nome, args as never);
  if (error) throw new Error(`${nome}: ${error.code} ${error.message}`);
  return data as T;
}

interface ItemNota { id: string; nome: string; pontos: number | string; subitens?: ItemNota[] }
interface MinhasNotas {
  periodo?: number;
  lancamentos?: { item_id: string; nota: number | string }[];
  regulamento?: { nota_minima?: number | string; eixos?: { sigla: string; dimensoes: { tipo: string; nome: string; itens: ItemNota[] }[] }[] } | null;
}
const PARTE: Record<string, string> = { cognitiva: 'Teoria', habilidades: 'Prática', unica: 'Nota única' };

/** A conta sai pronta daqui: nos testes, todos os modelos somaram teoria com prática, que não se compensam. */
export function resumirNotas(r: MinhasNotas | null): unknown {
  if (!r?.regulamento?.eixos?.length) return { aviso: 'O regulamento do período deste aluno ainda não está em Minhas notas.' };
  const nota = new Map((r.lancamentos ?? []).map((l) => [l.item_id, Number(l.nota)]));
  const minimo = Number(r.regulamento.nota_minima ?? 70);
  const folhas = (i: ItemNota): ItemNota[] => i.subitens?.length ? i.subitens.flatMap(folhas) : [i];
  return {
    periodo: r.periodo,
    regra: `Precisa de ${minimo}% em CADA parte do eixo. Teoria e prática não se compensam. Use os números prontos, não refaça a conta.`,
    partes: r.regulamento.eixos.flatMap((e) =>
      e.dimensoes.map((d) => {
        const itens = d.itens.flatMap(folhas);
        const faltam = itens.filter((i) => !nota.has(i.id));
        const total = itens.reduce((a, i) => a + Number(i.pontos), 0);
        const obtido = itens.reduce((a, i) => a + (nota.get(i.id) ?? 0), 0);
        const emJogo = faltam.reduce((a, i) => a + Number(i.pontos), 0);
        const falta = Math.max(0, total * minimo / 100 - obtido);
        return {
          eixo: e.sigla, parte: PARTE[d.tipo] ?? d.nome, tem_nota: faltam.length < itens.length,
          pontos: um(obtido), meta: um(total * minimo / 100), faltam_pontos: um(falta), ainda_em_jogo: um(emJogo),
          precisa_de_percentual_do_que_falta: emJogo ? Math.ceil(falta / emJogo * 100) : null,
          pendentes: faltam.map((i) => `${i.nome} (${Number(i.pontos)})`),
        };
      })
    ),
  };
}

interface Tema { id: string; nome: string; qtd_questoes: number }
/** Radical por palavra: "ácido-base" precisa achar "ácido-básico". */
export function procurarTemas(temas: Tema[], termo: string) {
  const n = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const raizes = n(termo).split(/[^a-z0-9]+/).filter((p) => p.length > 2).map((p) => p.slice(0, Math.max(3, Math.min(p.length - 1, 6))));
  return temas.filter((t) => t.qtd_questoes > 0)
    .map((t) => ({ t, acertos: raizes.filter((r) => n(t.nome).includes(r)).length }))
    .filter((x) => x.acertos).sort((a, b) => b.acertos - a.acertos).slice(0, 12)
    .map(({ t }) => ({ tema_id: t.id, nome: t.nome, questoes: t.qtd_questoes }));
}

export const ACOES: Record<string, Acao> = {
  meu_desempenho: {
    rotulo: 'Olhando seu desempenho',
    descricao: 'Taxa de acerto geral, tema mais fraco, desempenho por tema (do pior para o melhor) e caderno de erros do aluno.',
    args: {},
    async roda(db) {
      const [resumo, temas, caderno] = await Promise.all([
        rpc(db, 'get_historico_kpis'),
        rpc<{ tema_nome: string; total: number; acertos: number; taxa: number }[] | null>(db, 'get_desempenho_por_tema'),
        rpc(db, 'get_caderno_erros_resumo'),
      ]);
      const piores = (temas ?? []).toSorted((a, b) => a.taxa - b.taxa).slice(0, 15);
      return { saida: { resumo, piores_temas: piores.map((t) => `${t.tema_nome}: ${t.acertos}/${t.total} (${t.taxa}%)`), caderno_de_erros: caderno } };
    },
  },
  meus_simulados: {
    rotulo: 'Buscando seus simulados',
    descricao: 'Últimos simulados finalizados do aluno, com nota e id. Use antes de ver_erros.',
    args: {},
    async roda(db) {
      const colunas: string = 'id, nota, acertos, total_questoes, finalizada_em, snapshot_nome:prova_snapshot->>nome, prova:prova_id(nome)';
      const { data, error } = await db.from('tentativa').select(colunas)
        .eq('status', 'finalizada').neq('modo', 'visualizar').order('finalizada_em', { ascending: false }).limit(8);
      if (error) throw new Error(error.message);
      const linhas = (data ?? []) as unknown as { id: string; nota: number | null; acertos: number; total_questoes: number; finalizada_em: string | null; snapshot_nome: string | null; prova: { nome?: string } | null }[];
      return { saida: linhas.map((t) => ({ id: t.id, nome: t.prova?.nome ?? t.snapshot_nome ?? 'Simulado', nota: t.nota, acertos: t.acertos, total: t.total_questoes, dia: t.finalizada_em?.slice(0, 10) })) };
    },
  },
  ver_erros: {
    rotulo: 'Lendo as questões que você errou',
    descricao: 'Questões que o aluno ERROU em um simulado finalizado (até 6), com gabarito e explicação.',
    args: { simulado_id: { type: 'string', description: 'id vindo de meus_simulados' } },
    async roda(db, { simulado_id }) {
      if (!UUID.test(texto(simulado_id))) return { saida: { erro: 'id inválido; use meus_simulados' } };
      return { saida: await rpc(db, 'aurora_erros_simulado', { p_tentativa_id: simulado_id }) };
    },
  },
  minhas_notas: {
    rotulo: 'Conferindo suas notas',
    descricao: 'Notas da faculdade lançadas pelo aluno, por eixo, com o valor máximo de cada avaliação. Use para "quanto falta para passar?".',
    args: {},
    roda: async (db) => ({ saida: resumirNotas(await rpc<MinhasNotas | null>(db, 'get_minhas_notas')) }),
  },
  buscar_temas: {
    so: 'avancado',
    rotulo: 'Procurando temas',
    descricao: 'Procura temas do acervo por palavra e devolve id e quantidade de questões. Use antes de criar_simulado.',
    args: { termo: { type: 'string', description: 'uma palavra, ex.: "digestão"' } },
    roda: async (db, { termo }) => ({
      saida: procurarTemas(await rpc<Tema[] | null>(db, 'listar_temas_com_contagem', { p_tipo_questao: null, p_formato_questao: 'fechadas' }) ?? [], texto(termo)),
    }),
  },
  criar_simulado: {
    so: 'avancado',
    rotulo: 'Montando seu simulado',
    descricao: 'Monta um simulado para o aluno resolver na plataforma (sorteio no servidor; você não vê as questões).',
    args: {
      tema_ids: { type: 'array', items: { type: 'string' } },
      quantidade: { type: 'integer', minimum: 5, maximum: 30 },
      titulo: { type: 'string', description: 'curto, para o cartão' },
    },
    async roda(db, { tema_ids, quantidade, titulo }) {
      const temas = Array.isArray(tema_ids) ? tema_ids.filter((t): t is string => UUID.test(texto(t))).slice(0, 30) : [];
      if (Array.isArray(tema_ids) && tema_ids.length && !temas.length) return { saida: { erro: 'tema_ids inválidos; use buscar_temas' } };
      const qtd = Math.min(30, Math.max(5, Math.round(Number(quantidade)) || 10));
      const s = resumirSimulado(await rpc(db, 'gerar_simulado_personalizado', {
        p_tema_ids: temas.length ? temas : null, p_qtd: qtd, p_modo: 'simulado', p_tipo_questao: null, p_formato: null, p_formato_questao: 'fechadas',
      }), qtd);
      const cartao: Cartao = { tipo: 'simulado', titulo: texto(titulo).slice(0, 80) || 'Simulado personalizado', quantidade: s.quantidade, prova_id: s.prova_id, tentativa_id: s.tentativa_id };
      return { cartao, saida: { criado: true, titulo: cartao.titulo, quantidade: s.quantidade, aviso: 'O app já mostra o cartão com o botão de abrir. Não escreva link.' } };
    },
  },
  criar_flashcards: {
    so: 'avancado',
    rotulo: 'Criando seus flashcards',
    descricao: 'Cria um deck privado de flashcards (3 a 12 cards curtos) na conta do aluno.',
    args: {
      titulo: { type: 'string' },
      cards: { type: 'array', items: { type: 'object', properties: { frente: { type: 'string' }, verso: { type: 'string' } }, required: ['frente', 'verso'] } },
    },
    async roda(db, { titulo, cards }) {
      const lista = (Array.isArray(cards) ? cards : []).slice(0, 12).map((c) => ({ frente: texto(c?.frente), verso: texto(c?.verso) }));
      const payload = montarPayloadDeck(texto(titulo).slice(0, 120), undefined, lista);
      const deck_id = await rpc<string>(db, 'flashcards_criar_deck', payload);
      return {
        cartao: { tipo: 'flashcards', titulo: String(payload['p_titulo']), deck_id, cards: lista },
        saida: { criado: true, titulo: payload['p_titulo'], cards: lista.length, aviso: 'O app já mostra o cartão do deck. Não repita os cards no texto.' },
      };
    },
  },
};

// O plano é barrado no servidor, não no prompt: nos testes, pedir para a IA "lembrar" do plano falhou em 17 de 18.
export const barrada = (acao: Acao | undefined, plano: Plano) => !!acao?.so && acao.so !== plano;

/** No Essencial, `criar_*` existe sem parâmetros: a IA chama, o servidor recusa e o app mostra o cartão do Avançado. */
export const ferramentas = (plano: Plano) =>
  Object.entries(ACOES).filter(([nome, a]) => !barrada(a, plano) || nome.startsWith('criar_')).map(([name, a]) => {
    const args = barrada(a, plano) ? {} : a.args;
    const description = barrada(a, plano) ? a.descricao.split(/[.(]/)[0].trim() : a.descricao;
    return { type: 'function', function: { name, description, parameters: { type: 'object', properties: args, required: Object.keys(args) } } };
  });
