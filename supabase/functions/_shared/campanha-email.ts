// Helpers PUROS da campanha de e-mail (personalização, rodapé de descadastro,
// lotes). Ficam fora do index.ts para serem testáveis sem rede nem Deno.serve.

import { layoutEmail } from './email-layout.ts';

export const SEGMENTOS = [
  'sem_assinatura_ativa',
  'nunca_assinou',
  'ex_assinantes',
  'todos',
  /** Lista de e-mails específicos escolhida pelo admin, não um recorte da base. */
  'lista_manual',
] as const;

export type Segmento = (typeof SEGMENTOS)[number];

export function isSegmento(valor: unknown): valor is Segmento {
  return typeof valor === 'string' && (SEGMENTOS as readonly string[]).includes(valor);
}

/** Mesma forma exigida pelo campo `to` do MillionSend — sem nome, só o endereço. */
const EMAIL_REGEX = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

export function emailValido(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

/**
 * Teto do segmento 'lista_manual'. Acima disso é caso de segmento de verdade,
 * não de "mandar para pessoas específicas" — e o MillionSend batch já limita 100
 * por lote de qualquer forma.
 */
export const MAX_LISTA_MANUAL = 200;

/**
 * Limpa a lista bruta vinda do admin: tira espaço, baixa a caixa (e-mail não
 * é case-sensitive na prática), descarta o que não parece e-mail e remove
 * repetição. O que sobrar aqui é o que vira `p_emails` da RPC — o admin nunca
 * vê "adicionei 5, chegou pra 3" sem entender que 2 eram lixo/duplicata.
 */
export function normalizarListaEmails(valores: readonly unknown[]): string[] {
  const vistos = new Set<string>();
  const validos: string[] = [];
  for (const valor of valores) {
    if (typeof valor !== 'string') continue;
    const limpo = valor.trim().toLowerCase();
    if (!limpo || !emailValido(limpo) || vistos.has(limpo)) continue;
    vistos.add(limpo);
    validos.push(limpo);
  }
  return validos;
}

/**
 * 32 unidades Afya com curso de Medicina — mesma lista do CHECK em
 * `profiles.faculdade_unidade` (migration 20260828200000) e de
 * `frontend/src/app/core/models/faculdade-unidade.ts`. Repetida aqui (Deno,
 * sem import cross-projeto) só para validar o filtro antes de ir ao banco;
 * nova unidade exige atualizar os três lugares.
 */
const CIDADES_VALIDAS = new Set([
  'abaetetuba_pa', 'araguaina_to', 'braganca_pa', 'cabedelo_pb', 'contagem_mg',
  'cruzeiro_do_sul_ac', 'duque_de_caxias_rj', 'garanhuns_pe', 'guanambi_ba', 'ipatinga_mg',
  'itabuna_ba', 'itacoatiara_am', 'itajuba_mg', 'itaperuna_rj', 'jaboatao_pe',
  'ji_parana_ro', 'maceio_al', 'manacapuru_am', 'maraba_pa', 'montes_claros_mg',
  'palmas_to', 'parnaiba_pi', 'pato_branco_pr', 'porto_nacional_to', 'porto_velho_ro',
  'redencao_pa', 'rio_de_janeiro_rj', 'salvador_ba', 'santa_ines_ma', 'sao_joao_del_rei_mg',
  'teresina_pi', 'vitoria_da_conquista_ba',
]);

/**
 * Filtro adicional de cidade (`profiles.faculdade_unidade`), combinável com
 * qualquer segmento. Descarta silenciosamente o que não é uma unidade
 * conhecida — mesmo tratamento da lista manual de e-mails: o admin não perde
 * o disparo por causa de um valor de UI fora de sincronia com o banco.
 */
export function normalizarCidades(valores: readonly unknown[]): string[] {
  const vistas = new Set<string>();
  const validas: string[] = [];
  for (const valor of valores) {
    if (typeof valor !== 'string') continue;
    const limpo = valor.trim().toLowerCase();
    if (!limpo || !CIDADES_VALIDAS.has(limpo) || vistas.has(limpo)) continue;
    vistas.add(limpo);
    validas.push(limpo);
  }
  return validas;
}

/**
 * Filtro adicional de período do curso (`profiles.periodo`, 1 a 12),
 * combinável com qualquer segmento — inclusive junto de `normalizarCidades`
 * ("1º período em Ipatinga").
 */
export function normalizarPeriodos(valores: readonly unknown[]): number[] {
  const vistos = new Set<number>();
  const validos: number[] = [];
  for (const valor of valores) {
    const n = typeof valor === 'number' ? valor : Number(valor);
    if (!Number.isInteger(n) || n < 1 || n > 12 || vistos.has(n)) continue;
    vistos.add(n);
    validos.push(n);
  }
  return validos;
}

export type Destinatario = {
  readonly user_id: string;
  readonly email: string;
  readonly nome_completo: string | null;
  readonly email_token: string;
};

/** Lote máximo aceito pelo endpoint `/emails/batch` do MillionSend. */
export const TAMANHO_LOTE = 100;

/**
 * Escapa o texto antes de interpolar no HTML. Nome de usuário é conteúdo
 * arbitrário: sem isso, um `<` no cadastro quebraria o layout do e-mail (e um
 * `<script>` viajaria para a caixa de entrada de quem abre o HTML fora do
 * cliente de e-mail).
 */
export function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Partículas que ficam minúsculas no meio do nome: "Maria da Silva", não
 * "Maria Da Silva". No começo do nome são capitalizadas normalmente.
 */
const PARTICULAS = new Set([
  'da', 'das', 'de', 'del', 'della', 'di', 'do', 'dos', 'du', 'e', 'la', 'van', 'von', 'y',
]);

/**
 * Corrige a caixa de UM token, e só quando ele vem inteiro minúsculo ou inteiro
 * maiúsculo: `barbara` → `Barbara`, `LAIZ` → `Laiz`.
 *
 * Caixa mista é devolvida intacta — é o que preserva `McCarthy`, `d'Ávila`,
 * `DiCaprio`. É por isso que a regra não é um title-case genérico: title-case
 * "conserta" esses nomes para uma grafia errada, e errar o nome de alguém num
 * e-mail é pior do que exibir a caixa como a pessoa digitou.
 *
 * O que NÃO dá para recuperar é acento perdido: `barbara` vira `Barbara`, nunca
 * `Bárbara`. Para isso, o conserto é no `nome_completo` do perfil.
 */
function normalizarCaixa(token: string, ehPrimeiro: boolean): string {
  if (!token) return token;

  const minusculo = token === token.toLocaleLowerCase('pt-BR');
  const maiusculo = token === token.toLocaleUpperCase('pt-BR');
  if (!minusculo && !maiusculo) return token;

  const baixo = token.toLocaleLowerCase('pt-BR');
  if (!ehPrimeiro && PARTICULAS.has(baixo)) return baixo;
  return baixo.charAt(0).toLocaleUpperCase('pt-BR') + baixo.slice(1);
}

/**
 * Normaliza a caixa do nome completo, token a token. Também colapsa espaço
 * repetido — "MARIA  DA SILVA" → "Maria da Silva".
 */
export function normalizarNome(nome: string): string {
  return nome
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token, i) => normalizarCaixa(token, i === 0))
    .join(' ');
}

/**
 * "Maria Clara de Souza" → "Maria". Vazio/nulo → fallback.
 * A caixa é normalizada: o primeiro nome é a primeira palavra do assunto, e
 * `barbara,` ou `LAIZ,` na caixa de entrada passa recado de descuido.
 */
export function primeiroNome(nomeCompleto: string | null, fallback = 'Tudo bem'): string {
  const limpo = (nomeCompleto ?? '').trim();
  if (!limpo) return fallback;
  return normalizarCaixa(limpo.split(/\s+/)[0], true);
}

export function linkDescadastro(appUrl: string, token: string): string {
  const base = appUrl.replace(/\/$/, '');
  return `${base}/descadastrar?token=${encodeURIComponent(token)}`;
}

/** URL do header List-Unsubscribe: a edge function de descadastro em um clique. */
export function linkDescadastroUmClique(functionsUrl: string, token: string): string {
  return `${functionsUrl.replace(/\/$/, '')}/descadastrar-email?token=${encodeURIComponent(token)}`;
}

export type DadosPersonalizacao = {
  readonly nomeCompleto: string | null;
  readonly email: string;
  readonly urlDescadastro: string;
};

/**
 * Substitui as variáveis de personalização. Tokens suportados:
 *   {{nome}}             nome completo (ou "Tudo bem" quando não informado)
 *   {{primeiro_nome}}    primeiro nome
 *   {{email}}            e-mail do destinatário
 *   {{link_descadastro}} URL de opt-out (nunca escapada: vai dentro de href)
 *
 * `escapar` controla o tratamento dos valores vindos do banco: true no corpo
 * HTML, false no assunto (que é texto puro — escapar ali faria o usuário ler
 * "João &amp; Maria" na caixa de entrada).
 */
export function personalizar(
  template: string,
  dados: DadosPersonalizacao,
  escapar = true,
): string {
  const trata = escapar ? escaparHtml : (t: string) => t;
  // Mesma normalização de caixa do {{primeiro_nome}}: senão "LAIZ SOUZA" sairia
  // gritando no corpo do e-mail enquanto o assunto já mostraria "Laiz".
  const nome = normalizarNome(dados.nomeCompleto ?? '') || 'Tudo bem';
  const substituicoes: Record<string, string> = {
    nome: trata(nome),
    primeiro_nome: trata(primeiroNome(dados.nomeCompleto)),
    email: trata(dados.email),
    link_descadastro: dados.urlDescadastro,
  };

  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (original, chave: string) => {
    const valor = substituicoes[chave];
    return valor === undefined ? original : valor;
  });
}

/**
 * Embrulha o conteúdo no padrão visual (`email-layout.ts`) e devolve o
 * documento completo. `conteudoHtml` entra literal: é HTML autoral do admin, e
 * os valores do banco só aparecem via `personalizar`, que escapa.
 */
export function envelopeCampanha(conteudoHtml: string, appUrl: string, assetsUrl?: string, marketing = true): string {
  return layoutEmail(conteudoHtml, { appUrl, assetsUrl, marketing });
}

export function dividirEmLotes<T>(itens: readonly T[], tamanho = TAMANHO_LOTE): T[][] {
  if (tamanho < 1) throw new Error('tamanho de lote inválido');
  const lotes: T[][] = [];
  for (let i = 0; i < itens.length; i += tamanho) {
    lotes.push(itens.slice(i, i + tamanho));
  }
  return lotes;
}

/**
 * Valida o formato "Nome <email@dominio>" ou "email@dominio" exigido pelo
 * campo `from` do MillionSend. Erro aqui é 400 na hora, não 100 e-mails perdidos.
 */
export function remetenteValido(remetente: string): boolean {
  const limpo = remetente.trim();
  const comNome = /^[^<>]+<[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+>$/;
  const simples = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
  return comNome.test(limpo) || simples.test(limpo);
}

export type EmailLote = {
  readonly from: string;
  readonly to: readonly string[];
  readonly subject: string;
  readonly html: string;
  readonly headers: Record<string, string>;
};

/**
 * Monta o payload de UM destinatário já personalizado.
 *
 * `htmlBase` é o CONTEÚDO do card, não o e-mail inteiro: o envelope da marca é
 * aplicado aqui.
 */
export function montarEmail(
  destinatario: Destinatario,
  opcoes: {
    remetente: string;
    assunto: string;
    htmlBase: string;
    appUrl: string;
    /** Host público dos assets do e-mail (logo). Default: `appUrl`. */
    assetsUrl?: string;
    /** Base das edge functions (`{SUPABASE_URL}/functions/v1`): hospeda o descadastro em um clique. */
    functionsUrl: string;
    /** false = aviso da conta (pagamento, renovação): sem descadastro no rodapé nem no header. */
    marketing?: boolean;
  },
): EmailLote {
  const marketing = opcoes.marketing ?? true;
  const urlDescadastro = linkDescadastro(opcoes.appUrl, destinatario.email_token);
  const dados = {
    nomeCompleto: destinatario.nome_completo,
    email: destinatario.email,
    urlDescadastro,
  };

  return {
    from: opcoes.remetente,
    to: [destinatario.email],
    subject: personalizar(opcoes.assunto, dados, false),
    html: personalizar(
      envelopeCampanha(opcoes.htmlBase, opcoes.appUrl, opcoes.assetsUrl, marketing),
      dados,
    ),
    headers: !marketing ? {} : {
      // Gmail/Outlook mostram "Cancelar inscrição" no topo da mensagem e, com o
      // `-Post` (RFC 8058), fazem um POST na URL sem abrir o browser. A URL é a
      // edge function `descadastrar-email`, que grava o opt-out no POST e só
      // redireciona para a página no GET. O MillionSend exige os dois juntos.
      'List-Unsubscribe': `<${linkDescadastroUmClique(opcoes.functionsUrl, destinatario.email_token)}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  };
}
