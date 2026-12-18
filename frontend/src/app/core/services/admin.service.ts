import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { compressImage } from '../utils/image-compress.util';
import {
  listarImagensDeckFlashcards,
  removerImagensFlashcards,
} from '../utils/storage-imagens.util';
import type { PapelUsuario, Profile } from '../models/auth.types';
import type { AssinaturaStatus, SegmentoAcesso } from '../models/subscription.types';
import type { FaculdadeUnidade } from '../models/faculdade-unidade';
import type {
  AdminPesquisa,
  AdminPesquisaDetalhe,
  PesquisaResultados,
  PesquisaSalvarInput,
} from '../models/pesquisa.types';

export interface AdminDisciplina {
  id: string;
  sigla: string;
  nome: string | null;
  periodo: number;
  ativa: boolean;
  criado_em: string;
}

export interface AdminStats {
  total_usuarios: number;
  usuarios_hoje: number;
  total_questoes: number;
  questoes_ativas: number;
  questoes_rascunho: number;
  total_provas: number;
  total_tentativas: number;
  tentativas_hoje: number;
  total_temas: number;
}

export interface AdminDistribuicaoUnidade {
  faculdade_unidade: FaculdadeUnidade | null;
  total: number;
  /** Quantos desses usuários são assinantes pagantes (cortesia não conta). */
  assinantes: number;
}

export interface AdminDistribuicaoPeriodoUnidade {
  /** Unidade Afya do usuário; null = sem cidade cadastrada. */
  faculdade_unidade: FaculdadeUnidade | null;
  /** Período do curso (1–12); null = usuário sem período cadastrado. */
  periodo: number | null;
  total: number;
  /** Quantos desses usuários são assinantes pagantes (cortesia não conta). */
  assinantes: number;
}

export interface AdminUsoPonto {
  /** Para a série diária: data ISO 'YYYY-MM-DD'. */
  dia?: string;
  /** Para a série por hora do dia: 0–23. */
  hora?: number;
  usuarios_ativos: number;
  interacoes: number;
}

export interface AdminUsoPlataforma {
  por_dia: (AdminUsoPonto & { dia: string })[];
  por_hora: (AdminUsoPonto & { hora: number })[];
  usuarios_ativos_14d: number;
  interacoes_14d: number;
}

export interface AdminUsoUsuarioDia {
  user_id: string;
  nome: string;
  email: string | null;
  avatar_url: string | null;
  interacoes: number;
  tentativas: number;
  respostas: number;
  primeira_em: string;
  ultima_em: string;
}

export interface AdminUsoUsuariosDia {
  dia: string;
  total_usuarios: number;
  total_interacoes: number;
  usuarios: AdminUsoUsuarioDia[];
}

// ---- Monitoramento de acessos (contas compartilhadas) ----

export interface AdminAcessoUsuario {
  user_id: string;
  nome: string;
  email: string | null;
  avatar_url: string | null;
  papel: string | null;
  banido: boolean;
  plano: string | null;
  assinatura_ativa: boolean;
  /** Janelas de presença consolidadas no período. */
  janelas: number;
  eventos: number;
  ips: number;
  /** IPs agrupados por /24 (v4) ou /48 (v6). */
  redes: number;
  dispositivos: number;
  navegadores: number;
  paises: number;
  sessoes: number;
  /** Pares de acessos simultâneos em redes diferentes — o sinal mais forte. */
  sobreposicoes: number;
  score: number;
  nivel: 'alto' | 'medio' | 'baixo';
  primeiro_em: string;
  ultimo_em: string;
}

export interface AdminAcessosResumo {
  dias: number;
  gerado_em: string;
  total_usuarios: number;
  total_janelas: number;
  com_sobreposicao: number;
  usuarios: AdminAcessoUsuario[];
}

export interface AdminAcessoRegistro {
  id: number;
  ip: string | null;
  rede: string | null;
  pais: string | null;
  origem: string;
  dispositivo: string | null;
  device_id: string | null;
  session_id: string | null;
  impersonado: boolean;
  admin_id: string | null;
  eventos: number;
  primeiro_em: string;
  ultimo_em: string;
}

export interface AdminAcessoPorIp {
  ip: string | null;
  rede: string | null;
  pais: string | null;
  janelas: number;
  eventos: number;
  dispositivos: number;
  rotulos: string[] | null;
  primeiro_em: string;
  ultimo_em: string;
}

export interface AdminAcessoSobreposicao {
  a_ip: string | null;
  a_disp: string | null;
  a_inicio: string;
  a_fim: string;
  b_ip: string | null;
  b_disp: string | null;
  b_inicio: string;
  b_fim: string;
}

export interface AdminAcessosUsuarioDetalhe {
  dias: number;
  usuario: {
    user_id: string;
    nome: string;
    email: string | null;
    avatar_url: string | null;
    papel: string | null;
    banido: boolean;
    criado_em: string;
    ultimo_login: string | null;
  } | null;
  totais: {
    janelas: number;
    eventos: number;
    ips: number;
    redes: number;
    dispositivos: number;
    navegadores: number;
    paises: number;
    sessoes: number;
    /** Janelas de impersonação de admin, excluídas de todos os números acima. */
    impersonados: number;
  };
  sobreposicoes: AdminAcessoSobreposicao[];
  por_ip: AdminAcessoPorIp[];
  acessos: AdminAcessoRegistro[];
}

export interface AdminRedeMulticonta {
  rede: string;
  contas: number;
  ips: number;
  dispositivos: number;
  ultimo_em: string;
  usuarios: { user_id: string; nome: string; email: string | null }[];
}

export interface AdminRedesMulticonta {
  dias: number;
  total_redes: number;
  redes: AdminRedeMulticonta[];
}

export interface AdminFinanceiroPlano {
  slug: string;
  nome: string;
  ativas: number;
}

// ---- Cupons e comissões ----

export type CupomTipo = 'percentual' | 'fixo';

/** Destinatário de cupom restrito: um usuário da plataforma OU só um e-mail. */
export interface AdminCupomDestinatario {
  id: string;
  /** Preenchido quando o destinatário é um usuário; null quando é só e-mail. */
  user_id: string | null;
  email: string;
  nome: string | null;
}

/** Item enviado ao salvar: exatamente um dos dois campos. */
export type AdminCupomDestinatarioInput = { user_id: string } | { email: string };

export interface AdminCupom {
  id: string;
  codigo: string;
  descricao: string | null;
  tipo: CupomTipo;
  /** Percentual (1–100) quando tipo = 'percentual'; centavos quando 'fixo'. */
  valor: number;
  plano_id: string | null;
  plano_nome: string | null;
  plano_slug: string | null;
  ativo: boolean;
  expira_em: string | null;
  max_usos: number | null;
  max_por_usuario: number | null;
  /** Assinatura mensal no cartão: quantas cobranças saem com desconto. */
  meses_desconto: number;
  /** Responsável com conta na plataforma (opcional). */
  responsavel_user_id: string | null;
  responsavel_user_nome: string | null;
  responsavel_user_email: string | null;
  /** Responsável sem conta, só o nome (opcional). */
  responsavel_nome: string | null;
  comissao_ativa: boolean;
  comissao_pct_ipatinga: number;
  comissao_pct_fora: number;
  comissao_planos_avancado: boolean;
  comissao_planos_essencial: boolean;
  criado_em: string;
  /** Pagamentos aprovados com este cupom (histórico completo). */
  usos: number;
  receita_centavos: number;
  expirado: boolean;
  /** true = só os destinatários podem usar o cupom. */
  restrito: boolean;
  destinatarios: AdminCupomDestinatario[];
}

export interface AdminCupomInput {
  id: string | null;
  codigo: string;
  descricao: string | null;
  tipo: CupomTipo;
  valor: number;
  plano_id: string | null;
  ativo: boolean;
  expira_em: string | null;
  max_usos: number | null;
  max_por_usuario: number | null;
  /** Omitido = mantém o valor atual. */
  meses_desconto?: number;
  responsavel_user_id: string | null;
  responsavel_nome: string | null;
  comissao_ativa: boolean;
  comissao_pct_ipatinga: number;
  comissao_pct_fora: number;
  comissao_planos_avancado: boolean;
  comissao_planos_essencial: boolean;
  /** Omitido = mantém o valor atual (ex.: alternar "ativo" não mexe na restrição). */
  restrito?: boolean;
  /** Omitido = mantém a lista; array = SUBSTITUI a lista inteira. */
  destinatarios?: AdminCupomDestinatarioInput[];
}

export interface AdminCupomExclusao {
  excluido: boolean;
  /** Cupom já usado em checkout não é apagado: vira inativo. */
  desativado: boolean;
  usos: number;
}

export interface AdminUsuarioBusca {
  id: string;
  nome_completo: string | null;
  email: string;
  faculdade_unidade: FaculdadeUnidade | null;
}

export interface AdminPlanoOpcao {
  id: string;
  slug: string;
  nome: string;
  tier: string;
  ativo: boolean;
}

export type ComissaoStatus = 'aberta' | 'fechada' | 'paga';

export interface AdminComissaoVenda {
  pagamento_id: string;
  data: string;
  aluno_nome: string | null;
  aluno_email: string | null;
  unidade: string | null;
  unidade_label: string | null;
  /** Perfil sem unidade: entra como "fora de Ipatinga" e pede conferência. */
  unidade_indefinida: boolean;
  e_ipatinga: boolean;
  plano_nome: string | null;
  tier: string | null;
  bruto_centavos: number;
  liquido_centavos: number;
  desconto_centavos: number;
  pct: number;
  comissao_centavos: number;
  elegivel: boolean;
  motivo: string | null;
}

export interface AdminComissaoCompetencia {
  cupom_id: string;
  codigo: string;
  responsavel: string | null;
  responsavel_email: string | null;
  /** Primeiro dia do mês de competência (ISO). */
  competencia: string;
  /** Mês corrente: a apuração ainda vai mudar. */
  em_andamento: boolean;
  status: ComissaoStatus;
  // Apurado ao vivo, sempre recalculado a partir das vendas.
  vendas: number;
  bruto_centavos: number;
  liquido_centavos: number;
  desconto_centavos: number;
  comissao_centavos: number;
  vendas_ipatinga: number;
  vendas_fora: number;
  unidades_indefinidas: number;
  // Snapshot congelado no fechamento (null enquanto aberta).
  fechado_vendas: number | null;
  fechado_bruto_centavos: number | null;
  fechado_comissao_centavos: number | null;
  fechada_em: string | null;
  paga_em: string | null;
  observacao: string | null;
  /** Venda ou estorno entrou depois do fechamento. */
  divergente: boolean;
  comissao_ativa: boolean;
  comissao_pct_ipatinga: number;
  comissao_pct_fora: number;
}

export interface AdminComissaoDetalhe {
  cupom_id: string;
  codigo: string;
  descricao: string | null;
  cupom_tipo: CupomTipo;
  cupom_valor: number;
  responsavel: string | null;
  responsavel_email: string | null;
  comissao_ativa: boolean;
  comissao_pct_ipatinga: number;
  comissao_pct_fora: number;
  comissao_planos_avancado: boolean;
  comissao_planos_essencial: boolean;
  competencia: string;
  status: ComissaoStatus;
  em_andamento: boolean;
  fechada_em: string | null;
  paga_em: string | null;
  observacao: string | null;
  /** Snapshot do fechamento: é o valor que vale no documento de repasse. */
  fechado_vendas: number | null;
  fechado_bruto_centavos: number | null;
  fechado_comissao_centavos: number | null;
  totais: {
    vendas: number;
    bruto_centavos: number;
    liquido_centavos: number;
    desconto_centavos: number;
    comissao_centavos: number;
    unidades_indefinidas: number;
  };
  vendas: AdminComissaoVenda[];
}

export interface AdminFinanceiro {
  assinaturas_ativas: number;
  cortesias_ativas: number;
  assinaturas_canceladas: number;
  novas_no_mes: number;
  cancelamentos_no_mes: number;
  /** Acesso pago terminou no mês sem outro acesso pago (inclui Pix e semestral que não renovam). */
  saidas_no_mes: number;
  mrr_centavos: number;
  previsao_30d_centavos: number;
  receita_total_centavos: number;
  receita_mes_centavos: number;
  receita_liquida_total_centavos: number;
  receita_liquida_mes_centavos: number;
  pagamentos_aprovados: number;
  pagamentos_aprovados_mes: number;
  pagamentos_recusados: number;
  por_plano: AdminFinanceiroPlano[];
}

/** Categorias de despesa aceitas pelo CHECK da tabela `despesa`. */
export const DESPESA_CATEGORIAS = [
  { valor: 'infraestrutura', label: 'Infraestrutura' },
  { valor: 'ia', label: 'IA / LLM' },
  { valor: 'marketing', label: 'Marketing' },
  { valor: 'comissao', label: 'Comissão / afiliados' },
  { valor: 'ferramentas', label: 'Ferramentas e assinaturas' },
  { valor: 'conteudo', label: 'Conteúdo' },
  { valor: 'juridico_contabil', label: 'Jurídico e contábil' },
  { valor: 'impostos', label: 'Impostos e taxas' },
  { valor: 'equipamentos', label: 'Equipamentos' },
  { valor: 'outros', label: 'Outros' },
] as const;

export type DespesaCategoria = (typeof DESPESA_CATEGORIAS)[number]['valor'];

export const DESPESA_RECORRENCIAS = [
  { valor: 'unica', label: 'Única' },
  { valor: 'mensal', label: 'Mensal' },
  { valor: 'anual', label: 'Anual' },
] as const;

export type DespesaRecorrencia = (typeof DESPESA_RECORRENCIAS)[number]['valor'];

export interface AdminDespesa {
  id: string;
  descricao: string;
  categoria: DespesaCategoria;
  fornecedor: string | null;
  valor_centavos: number;
  /** Data (YYYY-MM-DD) a que o gasto pertence — não o instante do lançamento. */
  competencia: string;
  recorrencia: DespesaRecorrencia;
  observacao: string | null;
  criado_em: string;
}

/** Payload de criação/edição: o banco preenche id, criado_em e criado_por. */
export type AdminDespesaInput = Omit<AdminDespesa, 'id' | 'criado_em'>;

export interface AdminDespesaCategoriaTotal {
  categoria: DespesaCategoria;
  total_centavos: number;
  mes_centavos: number;
}

export interface AdminResultadoMes {
  /** 'YYYY-MM'. */
  mes: string;
  receita_liquida_centavos: number;
  despesas_centavos: number;
  lucro_centavos: number;
}

/** Receita líquida × despesa lançada. Fonte: `admin_get_resultado_financeiro`. */
export interface AdminResultadoFinanceiro {
  despesas_mes_centavos: number;
  despesas_total_centavos: number;
  fixo_mensal_centavos: number;
  receita_liquida_mes_centavos: number;
  receita_liquida_total_centavos: number;
  lucro_mes_centavos: number;
  lucro_total_centavos: number;
  lancamentos: number;
  por_categoria: AdminDespesaCategoriaTotal[];
  por_mes: AdminResultadoMes[];
}

export interface AdminIaJanela {
  correcoes: number;
  tokens_prompt: number;
  tokens_resposta: number;
  tokens_total: number;
  custo_usd: number;
}

export interface AdminIaSerieDia {
  dia: string;
  correcoes: number;
  tokens_total: number;
  custo_usd: number;
}

export interface AdminIaModelo {
  modelo: string;
  correcoes: number;
  tokens_total: number;
  custo_usd: number;
}

export interface AdminMetricasIa {
  janelas: { hoje: AdminIaJanela; d7: AdminIaJanela; d30: AdminIaJanela; total: AdminIaJanela };
  serie_diaria: AdminIaSerieDia[];
  por_modelo: AdminIaModelo[];
  falhas: { erro: number; sem_ia: number };
}

/** Uma linha do ranking de consumo de IA por aluno (`admin_get_ranking_ia_usuarios`). */
export interface AdminIaRankingUsuario {
  user_id: string;
  nome: string;
  email: string | null;
  avatar_url: string | null;
  tipo_usuario: string | null;
  correcoes: number;
  erros: number;
  sem_ia: number;
  tokens_prompt: number;
  tokens_resposta: number;
  tokens_total: number;
  custo_usd: number;
  correcoes_hoje: number;
  primeira_em: string | null;
  ultima_em: string | null;
}

/** Quem mais consome IA numa janela de dias (0 = total histórico). */
export interface AdminIaRanking {
  dias: number;
  total_usuarios: number;
  total_correcoes: number;
  total_tokens: number;
  total_custo_usd: number;
  usuarios: AdminIaRankingUsuario[];
}

/**
 * Comportamento NÃO-SECRETO de um agente de IA (tabela `ia_agente`), gerenciável
 * no painel /admin/ia. Modelo/conexão/chave NÃO vivem aqui — ficam em env/secrets
 * (controlados pelo dev + painel do OpenRouter).
 */
export interface AdminIaAgente {
  id: string;
  slug: string;
  nome: string;
  ativo: boolean;
  temperatura: number;
  limite_diario: number;
  max_resposta_chars: number;
  persona: string | null;
  tom: string | null;
  tamanho_feedback: string | null;
  regras_correcao: string | null;
  regras_extras: string | null;
  atualizado_em: string;
}

/** Campos editáveis no painel (id identifica a linha; o resto é opcional). */
export type AdminIaAgentePatch = Partial<Omit<AdminIaAgente, 'id' | 'atualizado_em'>>;

export interface AdminPagamento {
  id: string;
  criado_em: string;
  processado_em: string | null;
  user_email: string | null;
  plano_slug: string | null;
  plano_nome: string | null;
  valor_centavos: number | null;
  liquido_centavos: number | null;
  moeda: string;
  status: string;
  metodo_pagamento: string | null;
  /** Código do cupom aplicado na intenção que originou o pagamento (null se não houve). */
  cupom_codigo: string | null;
  /** Desconto do cupom em centavos; 0 quando não houve cupom. */
  desconto_centavos: number;
}

export interface AdminQuestao {
  id: string;
  enunciado: string;
  formato: string;
  tipo_questao: 'nacional' | 'processual' | 'laboratorio';
  formato_prova: string | null;
  status: string;
  disciplina_id: string | null;
  taxa_acerto: number | null;
  vezes_respondida: number;
  criado_em: string;
  autor_id: string | null;
  grupo_equivalencia_id: string | null;
  revisao_conversao: string | null;
  /** Anulação global (admin). */
  anulada?: boolean;
  /** Texto de recurso cadastrado (presença indica o badge na lista). */
  recurso_texto?: string | null;
  prova?: { nome: string } | null;
}

export interface AdminAlternativa {
  id?: string;
  questao_id?: string;
  letra: string;
  texto: string;
  correta: boolean;
  ordem: number;
  imagem_url?: string | null;
}

export interface AdminQuestaoCompleta {
  id: string;
  codigo_externo: string | null;
  enunciado: string;
  enunciado_apoio: string | null;
  imagem_url: string | null;
  imagem_legenda: string | null;
  formato: string;
  tipo_questao: 'nacional' | 'processual' | 'laboratorio';
  formato_prova: string | null;
  status: string;
  disciplina_id: string | null;
  prova_id: string | null;
  ordem_na_prova: number | null;
  explicacao: string | null;
  explicacao_alternativas: Record<string, string> | null;
  referencia: string | null;
  fonte: string | null;
  resposta_correta_texto: string | null;
  respostas_aceitas: string[] | null;
  resposta_modelo: string | null;
  pontos_chave: string[];
  criterios_correcao: string | null;
  recurso_texto: string | null;
  anulada: boolean;
  revisado: boolean;
  apto_desafio_diario: boolean;
  vezes_respondida: number;
  vezes_acertada: number;
  taxa_acerto: number | null;
  autor_id: string | null;
  revisor_id: string | null;
  aprovada_em: string | null;
  publicada_em: string | null;
  origem_geracao: 'manual' | 'ia_assistida';
  nivel_bloom: number | null;
  grupo_equivalencia_id: string | null;
  revisao_conversao: string | null;
  criado_em: string;
  atualizado_em: string;
  alternativas: AdminAlternativa[];
  temas: string[];
  prova?: { nome: string } | null;
}

export interface QuestaoPayload {
  enunciado: string;
  enunciado_apoio?: string | null;
  imagem_url?: string | null;
  imagem_legenda?: string | null;
  formato: string;
  tipo_questao?: 'nacional' | 'processual' | 'laboratorio';
  status: string;
  disciplina_id?: string | null;
  prova_id?: string | null;
  ordem_na_prova?: number | null;
  explicacao?: string | null;
  referencia?: string | null;
  fonte?: string | null;
  resposta_correta_texto?: string | null;
  resposta_modelo?: string | null;
  pontos_chave?: string[];
  criterios_correcao?: string | null;
  recurso_texto?: string | null;
  anulada?: boolean;
  revisado?: boolean;
  apto_desafio_diario?: boolean;
  formato_prova?: string | null;
  autor_id?: string | null;
  origem_geracao?: 'manual' | 'ia_assistida';
  grupo_equivalencia_id?: string | null;
  revisao_conversao?: string | null;
}

export type AlternativaPayload = Omit<AdminAlternativa, 'id' | 'questao_id'>;

/** Questão ainda não persistida, mantida no rascunho de criação da prova. */
export interface NovaQuestaoDaProva {
  questao: QuestaoPayload;
  alternativas: AlternativaPayload[];
  tema_ids: string[];
}

export interface DeletarProvaResultado {
  tentativas_preservadas: number;
}

export interface DeletarQuestaoResultado {
  modo: 'soft' | 'hard';
  respostas_preservadas: number;
  provas_afetadas: number;
}

export interface DeletarDisciplinaResultado {
  questoes_desvinculadas: number;
  temas_desvinculados: number;
}

export interface DeletarTemaResultado {
  questoes_desvinculadas: number;
  subtemas_realocados: number;
}

export interface AdminProva {
  id: string;
  nome: string;
  tipo: string;
  origem: string;
  formato: string | null;
  rede: string | null;
  subtipo: string | null;
  publicada: boolean;
  arquivada: boolean;
  /** Nulo em provas sem período específico — hoje, apenas as TPI. */
  periodo: number | null;
  qtd_questoes: number;
  criado_em: string;
  disciplina_id: string | null;
  faculdade?: { nome: string; sigla: string } | null;
  disciplina?: { sigla: string; nome: string | null } | null;
}

export interface AdminProvaDetalhe extends AdminProva {
  faculdade_id: string | null;
  subtipo_nacional: string | null;
}

export interface AdminFaculdade {
  id: string;
  nome: string;
  sigla: string;
  rede: string;
  ativa: boolean;
}

export interface ProvaInput {
  nome: string;
  tipo: string;
  origem?: string;
  formato?: string | null;
  rede?: string | null;
  subtipo?: string | null;
  publicada?: boolean;
  arquivada?: boolean;
  faculdade_id: string;
  /** `null` para TPI, que não tem período específico. */
  periodo: number | null;
  subtipo_nacional?: string | null;
  disciplina_id?: string | null;
}

export interface AdminQuestaoSimples {
  id: string;
  enunciado: string;
  formato: string;
  tipo_questao: 'nacional' | 'processual' | 'laboratorio';
  status: string;
  disciplina_id: string | null;
  criado_em: string;
}

export interface AdminTema {
  id: string;
  nome: string;
  disciplina_id: string | null;
  parent_id: string | null;
  /** Tipos de prova aos quais o tema se aplica. null = todas as provas. */
  tipos_prova: string[] | null;
  criado_em: string;
}

export interface AdminAviso {
  id: string;
  titulo: string | null;
  mensagem: string | null;
  imagem_url: string;
  ativo: boolean;
  criado_em: string;
  /** Público-alvo por nível de acesso. Default no banco: 'todos'. */
  segmento: SegmentoAcesso;
}

export interface AdminNotificacao {
  id: string;
  user_id: string;
  user_email: string;
  tipo: string;
  titulo: string;
  mensagem: string | null;
  lida: boolean;
  criado_em: string;
}

/**
 * Segmentos de campanha de e-mail. Espelha o CHECK de `email_campanha.segmento`
 * e o CASE de `public.email_publico_alvo` — mudar aqui exige migration.
 */
export type SegmentoCampanha =
  | 'sem_assinatura_ativa'
  | 'nunca_assinou'
  | 'ex_assinantes'
  | 'todos'
  /** Não é um recorte da base: a lista de e-mails vem do admin. */
  | 'lista_manual';

export interface AdminCampanhaEmail {
  id: string;
  criado_em: string;
  nome: string;
  assunto: string;
  /** 'gabarito' = aviso automático de gabarito publicado (não selecionável na tela). */
  segmento: SegmentoCampanha | 'gabarito';
  /** Filtros adicionais usados no disparo. null/vazio = sem filtro. */
  cidades: string[] | null;
  periodos: number[] | null;
  status: 'enviando' | 'enviada' | 'parcial' | 'falhou';
  total_destinatarios: number;
  total_enviados: number;
  total_falhas: number;
  total_cancelados: number;
  erro: string | null;
  criado_por_email: string | null;
}

/**
 * E-mail renderizado pela edge function no modo `previa` — os tokens já
 * substituídos, o rodapé de descadastro já anexado. É a MESMA saída de
 * `montarEmail()` que iria para o MillionSend, por isso o preview não divirge do
 * envio real.
 */
export interface PreviaCampanhaEmail {
  remetente: string;
  destino: string;
  assunto: string;
  html: string;
}

export type StatusDestinatarioCampanha = 'pendente' | 'enviado' | 'falhou' | 'cancelado';

export interface AdminDestinatarioCampanha {
  email: string;
  nome_completo: string | null;
  status: StatusDestinatarioCampanha;
  resend_id: string | null;
  erro: string | null;
  enviado_em: string | null;
}

/** Página de destinatários + o total que casa com o filtro (não da página). */
export interface PaginaDestinatarios {
  itens: AdminDestinatarioCampanha[];
  total: number;
}

export interface ResultadoDisparoCampanha {
  campanha_id?: string;
  status?: 'enviada' | 'parcial' | 'falhou';
  enviados: number;
  falhas?: number;
  cancelados?: number;
  pendentes?: number;
  destino?: string;
}

const DESPESA_COLS =
  'id, descricao, categoria, fornecedor, valor_centavos, competencia, recorrencia, observacao, criado_em';

export type ServiceResult<T> = { ok: true; data: T } | { ok: false; error: string };

/** Erros do construtor de pesquisas (ver migration 20260915120000). */
function traduzErroPesquisa(codigo: string, mensagem: string): string {
  const mapa: Record<string, string> = {
    P0026: 'Esta pesquisa já tem respostas: a estrutura está congelada. Duplique-a para mudar as perguntas.',
    P0027: 'Perguntas de escolha precisam de ao menos 2 alternativas.',
    P0028: 'Uma das perguntas não pertence a esta pesquisa.',
  };
  return mapa[codigo] ?? mensagem;
}

/** Os `raise exception` das RPCs de cupom viram mensagem de UI aqui. */
function traduzErroCupom(mensagem: string): string {
  const mapa: Record<string, string> = {
    codigo_obrigatorio: 'Informe o código do cupom.',
    codigo_duplicado: 'Já existe um cupom com esse código.',
    tipo_invalido: 'Tipo de desconto inválido.',
    valor_invalido: 'O valor do desconto precisa ser maior que zero.',
    percentual_acima_de_100: 'Desconto percentual não pode passar de 100%.',
    cupom_nao_encontrado: 'Cupom não encontrado.',
    meses_invalidos: 'O período do desconto deve ficar entre 1 e 12 meses.',
    restrito_sem_destinatarios:
      'Cupom restrito precisa de ao menos um destinatário (e-mail ou usuário).',
    email_invalido: 'Há um e-mail inválido na lista de destinatários.',
    usuario_nao_encontrado: 'Um dos usuários da lista de destinatários não existe mais.',
    destinatario_invalido: 'Destinatário inválido.',
    destinatarios_invalidos: 'Lista de destinatários inválida.',
    destinatarios_demais: 'Limite de 1000 destinatários por cupom.',
    permission_denied: 'Sem permissão para essa ação.',
  };
  const chave = Object.keys(mapa).find((k) => mensagem.includes(k));
  return chave ? mapa[chave] : mensagem;
}

/**
 * Extrai a mensagem de `{ error: "..." }` devolvida por uma edge function.
 * O `FunctionsHttpError` do supabase-js só expõe "Edge Function returned a
 * non-2xx status code" em `.message` e guarda a Response original em `.context`
 * — sem isto, o admin veria sempre o mesmo texto genérico no lugar de
 * "remetente inválido" ou "nenhum destinatário nesse segmento".
 */
export async function lerErroFunction(error: unknown): Promise<string | null> {
  const contexto = (error as { context?: unknown }).context;
  if (!(contexto instanceof Response)) return null;
  try {
    const corpo: unknown = await contexto.clone().json();
    const mensagem = (corpo as { error?: unknown }).error;
    return typeof mensagem === 'string' ? mensagem : null;
  } catch {
    return null;
  }
}

export interface MetricasPerfilUsuario {
  id: string;
  nome_completo: string | null;
  email: string;
  papel: PapelUsuario;
  tipo_usuario: string | null;
  criado_em: string;
  ultimo_login: string | null;
  banido: boolean;
}

export interface MetricasTentativasUsuario {
  total: number;
  finalizadas: number;
  em_andamento: number;
  acertos: number;
  nota_media: number | null;
  tempo_total_segundos: number;
  por_modo: Record<string, number>;
  por_formato: Record<string, number>;
}

export interface MetricasGamificacaoUsuario {
  xp_total: number;
  xp_semana_atual: number;
  nivel: number;
  streak_atual: number;
  streak_recorde: number;
  freezes_disponiveis: number;
  xp_no_periodo: number;
}

export interface MetricasAssinaturaUsuario {
  id: string;
  status: AssinaturaStatus;
  plano_nome: string | null;
  plano_slug: string | null;
  preco_centavos: number | null;
  frequency: number | null;
  frequency_type: 'days' | 'months' | null;
  data_inicio: string | null;
  proxima_cobranca: string | null;
  cancelada_em: string | null;
  cortesia: boolean;
  /** true quando a assinatura dá acesso ativo no momento. */
  ativa: boolean;
  /** true = cancelou a renovação mas ainda está no período de carência. */
  renovacao_cancelada: boolean;
}

export interface MetricasAssinaturaHistoricoItem {
  id: string;
  status: AssinaturaStatus;
  plano_nome: string | null;
  plano_slug: string | null;
  data_inicio: string | null;
  proxima_cobranca: string | null;
  cancelada_em: string | null;
  cortesia: boolean;
  criado_em: string;
}

export interface MetricasPagamentoUsuario {
  id: string;
  criado_em: string;
  processado_em: string | null;
  valor_centavos: number | null;
  moeda: string;
  status: string;
  metodo_pagamento: string | null;
}

export interface SerieTentativasPonto {
  dia: string;
  quantidade: number;
}

export interface SerieXpPonto {
  dia: string;
  xp: number;
}

export interface AdminMetricasUsuario {
  periodo: { desde: string; ate: string };
  perfil: MetricasPerfilUsuario;
  tentativas: MetricasTentativasUsuario;
  serie_tentativas_por_dia: SerieTentativasPonto[] | null;
  gamificacao: MetricasGamificacaoUsuario;
  serie_xp_por_dia: SerieXpPonto[] | null;
  assinatura_atual: MetricasAssinaturaUsuario | null;
  assinaturas_historico: MetricasAssinaturaHistoricoItem[];
  pagamentos: MetricasPagamentoUsuario[];
}

export interface AdminMaterialCategoria {
  id: string;
  slug: string;
  titulo: string;
  descricao: string | null;
  icone: string;
  gradiente: string;
  ordem: number;
  ativo: boolean;
  criado_em: string;
}

export interface AdminMaterialArquivo {
  id: string;
  categoria_id: string;
  topico_id: string | null;
  titulo: string;
  descricao: string | null;
  storage_path: string;
  mime_type: string;
  tamanho_bytes: number | null;
  periodo: number | null;
  ordem: number;
  ativo: boolean;
  criado_em: string;
}

export interface AdminFlashcardDeck {
  id: string;
  titulo: string;
  descricao: string | null;
  publico: boolean;
  likes_count: number;
  cards_count: number;
  criado_em: string;
  atualizado_em: string;
}

export interface AdminFlashcardCard {
  id: string;
  posicao: number;
  frente: string;
  verso: string;
  frente_imagem_url: string | null;
  verso_imagem_url: string | null;
}

export interface AdminFlashcardDeckCompleto extends AdminFlashcardDeck {
  cards: AdminFlashcardCard[];
}

export interface AdminFlashcardCardPayload {
  frente: string;
  verso: string;
  frente_imagem_url: string | null;
  verso_imagem_url: string | null;
}

export interface AdminFlashcardDeckPayload {
  titulo: string;
  descricao: string | null;
  publico: boolean;
  cards: AdminFlashcardCardPayload[];
}

export interface AdminFlashcardsStats {
  total_decks_oficiais: number;
  total_decks_usuarios: number;
  total_decks_publicos: number;
  total_cards: number;
  total_likes: number;
  total_criadores: number;
  serie_decks_por_dia: { dia: string; total: number }[];
  top_publicos_por_likes: { id: string; titulo: string; likes_count: number; cards_count: number }[];
}

export interface ImpersonacaoResult {
  token_hash: string;
  target_user_id: string;
  target_email: string;
  target_name: string | null;
}

export interface UsuarioAdminAssinatura {
  status: AssinaturaStatus;
  proxima_cobranca: string | null;
  /** Data em que a assinatura foi criada (usada como "assinou em" no admin). */
  criado_em: string;
  plano_nome: string | null;
  plano_slug: string | null;
  /** true quando a assinatura dá acesso ativo no momento (espelha tem_assinatura_ativa). */
  ativa: boolean;
  /** true = acesso de cortesia (liberado de graça, fora das métricas financeiras). */
  cortesia: boolean;
}

export interface UsuarioAdmin extends Profile {
  assinatura: UsuarioAdminAssinatura | null;
}

export interface ListarUsuariosResult {
  usuarios: UsuarioAdmin[];
  total: number;
}

interface AssinaturaEmbed {
  status: AssinaturaStatus;
  proxima_cobranca: string | null;
  criado_em: string;
  cortesia: boolean;
  plano: { nome: string | null; slug: string | null } | null;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly supabase = inject(SupabaseService).client;

  async getStats(): Promise<ServiceResult<AdminStats>> {
    const { data, error } = await this.supabase.rpc('admin_get_stats');
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminStats };
  }

  /** Distribuição de usuários por unidade/cidade (para o gráfico do dashboard). */
  async getDistribuicaoUnidades(): Promise<ServiceResult<AdminDistribuicaoUnidade[]>> {
    const { data, error } = await this.supabase.rpc('admin_get_distribuicao_unidades');
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as AdminDistribuicaoUnidade[] };
  }

  /**
   * Grade período x cidade (para o gráfico de períodos do dashboard, que pode
   * ser filtrado por cidade). Agregar todas as cidades dá o total por período.
   */
  async getDistribuicaoPeriodoUnidade(): Promise<ServiceResult<AdminDistribuicaoPeriodoUnidade[]>> {
    const { data, error } = await this.supabase.rpc('admin_get_distribuicao_periodo_unidade');
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as AdminDistribuicaoPeriodoUnidade[] };
  }

  async getUsoPlataforma(): Promise<ServiceResult<AdminUsoPlataforma>> {
    const { data, error } = await this.supabase.rpc('admin_get_uso_plataforma');
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminUsoPlataforma };
  }

  /** Usuários que interagiram em um dia específico (drill-down do gráfico de pico de uso). */
  async getUsoUsuariosDia(dia: string, limit = 50): Promise<ServiceResult<AdminUsoUsuariosDia>> {
    const { data, error } = await this.supabase.rpc('admin_get_uso_usuarios_dia', {
      p_dia: dia,
      p_limit: limit,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminUsoUsuariosDia };
  }

  // ---- Monitoramento de acessos ----

  /** Ranking de contas com indício de compartilhamento no período. */
  async getAcessosResumo(dias = 30, limit = 50): Promise<ServiceResult<AdminAcessosResumo>> {
    const { data, error } = await this.supabase.rpc('admin_get_acessos_resumo', {
      p_dias: dias,
      p_limit: limit,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminAcessosResumo };
  }

  async getAcessosUsuario(userId: string, dias = 90): Promise<ServiceResult<AdminAcessosUsuarioDetalhe>> {
    const { data, error } = await this.supabase.rpc('admin_get_acessos_usuario', {
      p_user_id: userId,
      p_dias: dias,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminAcessosUsuarioDetalhe };
  }

  /** Redes (/24) usadas por mais de uma conta no período. */
  async getRedesMulticonta(dias = 30, minContas = 2): Promise<ServiceResult<AdminRedesMulticonta>> {
    const { data, error } = await this.supabase.rpc('admin_get_redes_multiconta', {
      p_dias: dias,
      p_min: minContas,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminRedesMulticonta };
  }

  // ---- Financeiro ----

  async getFinanceiro(): Promise<ServiceResult<AdminFinanceiro>> {
    const { data, error } = await this.supabase.rpc('admin_get_financeiro');
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminFinanceiro };
  }

  async listarPagamentos(limit = 100): Promise<ServiceResult<AdminPagamento[]>> {
    const { data, error } = await this.supabase.rpc('admin_listar_pagamentos', { p_limit: limit });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as AdminPagamento[] };
  }

  // ---- Despesas ----
  // Escrita direta na tabela: RLS admin-only (is_admin) faz o gate no banco.

  async getResultadoFinanceiro(meses = 12): Promise<ServiceResult<AdminResultadoFinanceiro>> {
    const { data, error } = await this.supabase.rpc('admin_get_resultado_financeiro', {
      p_meses: meses,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as unknown as AdminResultadoFinanceiro };
  }

  async listarDespesas(limit = 500): Promise<ServiceResult<AdminDespesa[]>> {
    const { data, error } = await this.supabase
      .from('despesa')
      .select(DESPESA_COLS)
      .order('competencia', { ascending: false })
      .order('criado_em', { ascending: false })
      .limit(limit);
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as AdminDespesa[] };
  }

  async criarDespesa(input: AdminDespesaInput): Promise<ServiceResult<AdminDespesa>> {
    const { data, error } = await this.supabase
      .from('despesa')
      .insert(input)
      .select(DESPESA_COLS)
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminDespesa };
  }

  async atualizarDespesa(
    id: string,
    input: AdminDespesaInput,
  ): Promise<ServiceResult<AdminDespesa>> {
    const { data, error } = await this.supabase
      .from('despesa')
      .update(input)
      .eq('id', id)
      .select(DESPESA_COLS)
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminDespesa };
  }

  async deletarDespesa(id: string): Promise<ServiceResult<void>> {
    const { error } = await this.supabase.from('despesa').delete().eq('id', id);
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: undefined };
  }

  // ---- Cupons e comissões ----

  async listarCupons(): Promise<ServiceResult<AdminCupom[]>> {
    const { data, error } = await this.supabase.rpc('admin_listar_cupons');
    if (error) return { ok: false, error: error.message };
    // O período do desconto vive só na tabela (a RPC de listagem não o traz).
    const { data: meses } = await this.supabase.from('cupom').select('id, meses_desconto');
    const porId = new Map((meses ?? []).map((m) => [m.id, m.meses_desconto]));
    const cupons = (data ?? []) as unknown as AdminCupom[];
    return { ok: true, data: cupons.map((c) => ({ ...c, meses_desconto: porId.get(c.id) ?? 1 })) };
  }

  async salvarCupom(input: AdminCupomInput): Promise<ServiceResult<string>> {
    const { data, error } = await this.supabase.rpc('admin_salvar_cupom', {
      p_id: input.id,
      p_codigo: input.codigo,
      p_descricao: input.descricao,
      p_tipo: input.tipo,
      p_valor: input.valor,
      p_plano_id: input.plano_id,
      p_ativo: input.ativo,
      p_expira_em: input.expira_em,
      p_max_usos: input.max_usos,
      p_max_por_usuario: input.max_por_usuario,
      p_responsavel_user_id: input.responsavel_user_id,
      p_responsavel_nome: input.responsavel_nome,
      p_comissao_ativa: input.comissao_ativa,
      p_comissao_pct_ipatinga: input.comissao_pct_ipatinga,
      p_comissao_pct_fora: input.comissao_pct_fora,
      p_comissao_planos_avancado: input.comissao_planos_avancado,
      p_comissao_planos_essencial: input.comissao_planos_essencial,
      // undefined é omitido pelo supabase-js → a RPC mantém o valor atual.
      p_restrito: input.restrito,
      p_destinatarios: input.destinatarios,
    });
    if (error) return { ok: false, error: traduzErroCupom(error.message) };
    const id = data as unknown as string;
    if (input.meses_desconto != null) {
      const { error: erroMeses } = await this.supabase.rpc('admin_definir_meses_cupom', {
        p_id: id,
        p_meses: input.meses_desconto,
      });
      if (erroMeses) return { ok: false, error: traduzErroCupom(erroMeses.message) };
    }
    return { ok: true, data: id };
  }

  async excluirCupom(id: string): Promise<ServiceResult<AdminCupomExclusao>> {
    const { data, error } = await this.supabase.rpc('admin_excluir_cupom', { p_id: id });
    if (error) return { ok: false, error: traduzErroCupom(error.message) };
    return { ok: true, data: data as unknown as AdminCupomExclusao };
  }

  async buscarUsuariosCupom(busca: string): Promise<ServiceResult<AdminUsuarioBusca[]>> {
    const { data, error } = await this.supabase.rpc('admin_buscar_usuarios_cupom', {
      p_busca: busca,
      p_limit: 10,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as unknown as AdminUsuarioBusca[] };
  }

  async listarPlanosOpcoes(): Promise<ServiceResult<AdminPlanoOpcao[]>> {
    const { data, error } = await this.supabase
      .from('plano')
      .select('id, slug, nome, tier, ativo')
      .order('ordem');
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as AdminPlanoOpcao[] };
  }

  /**
   * Competências mensais de comissão. Meses com venda aparecem sozinhos, sem
   * precisar gerar relatório; o mês só ganha registro no banco ao ser fechado.
   */
  async listarComissoesCompetencias(
    cupomId: string | null = null,
    status: ComissaoStatus | null = null,
    ano: number | null = null,
  ): Promise<ServiceResult<AdminComissaoCompetencia[]>> {
    const { data, error } = await this.supabase.rpc('admin_comissoes_competencias', {
      p_cupom_id: cupomId,
      p_status: status,
      p_ano: ano,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as unknown as AdminComissaoCompetencia[] };
  }

  /** Vendas e totais de um mês: alimenta o detalhe na tela e o PDF de repasse. */
  async getComissaoDetalhe(
    cupomId: string,
    competencia: string,
  ): Promise<ServiceResult<AdminComissaoDetalhe>> {
    const { data, error } = await this.supabase.rpc('admin_comissao_detalhe', {
      p_cupom_id: cupomId,
      p_competencia: competencia,
    });
    if (error) return { ok: false, error: traduzErroCupom(error.message) };
    return { ok: true, data: data as unknown as AdminComissaoDetalhe };
  }

  /** Congela o valor do mês para acerto com o responsável. */
  async fecharComissao(
    cupomId: string,
    competencia: string,
    observacao: string | null = null,
  ): Promise<ServiceResult<void>> {
    const { error } = await this.supabase.rpc('admin_fechar_comissao', {
      p_cupom_id: cupomId,
      p_competencia: competencia,
      p_observacao: observacao,
    });
    if (error) return { ok: false, error: traduzErroCupom(error.message) };
    return { ok: true, data: undefined };
  }

  async marcarComissaoPaga(
    cupomId: string,
    competencia: string,
    observacao: string | null = null,
  ): Promise<ServiceResult<void>> {
    const { error } = await this.supabase.rpc('admin_marcar_comissao_paga', {
      p_cupom_id: cupomId,
      p_competencia: competencia,
      p_observacao: observacao,
    });
    if (error) return { ok: false, error: traduzErroCupom(error.message) };
    return { ok: true, data: undefined };
  }

  /** Descarta o fechamento: o mês volta a ser recalculado ao vivo. */
  async reabrirComissao(cupomId: string, competencia: string): Promise<ServiceResult<void>> {
    const { error } = await this.supabase.rpc('admin_reabrir_comissao', {
      p_cupom_id: cupomId,
      p_competencia: competencia,
    });
    if (error) return { ok: false, error: traduzErroCupom(error.message) };
    return { ok: true, data: undefined };
  }

  async getMetricasIa(): Promise<ServiceResult<AdminMetricasIa>> {
    const { data, error } = await this.supabase.rpc('admin_get_metricas_ia');
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminMetricasIa };
  }

  /** Ranking de consumo de IA por aluno. `dias = 0` → total histórico. */
  async getRankingIaUsuarios(dias = 30, limit = 50): Promise<ServiceResult<AdminIaRanking>> {
    const { data, error } = await this.supabase.rpc('admin_get_ranking_ia_usuarios', {
      p_dias: dias,
      p_limit: limit,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminIaRanking };
  }

  // ---- Agentes de IA (Aurora) ----
  // Leitura/escrita direta na tabela: RLS admin-only (is_admin) gate no banco.

  async listarIaAgentes(): Promise<ServiceResult<AdminIaAgente[]>> {
    const { data, error } = await this.supabase
      .from('ia_agente')
      .select(
        'id, slug, nome, ativo, temperatura, ' +
        'limite_diario, max_resposta_chars, persona, tom, tamanho_feedback, regras_correcao, regras_extras, atualizado_em',
      )
      .order('nome', { ascending: true });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as unknown as AdminIaAgente[] };
  }

  async salvarIaAgente(
    id: string,
    patch: AdminIaAgentePatch,
  ): Promise<ServiceResult<AdminIaAgente>> {
    const { data: userData } = await this.supabase.auth.getUser();
    const { data, error } = await this.supabase
      .from('ia_agente')
      .update({ ...patch, atualizado_por: userData.user?.id ?? null })
      .eq('id', id)
      .select(
        'id, slug, nome, ativo, temperatura, ' +
        'limite_diario, max_resposta_chars, persona, tom, tamanho_feedback, regras_correcao, regras_extras, atualizado_em',
      )
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as unknown as AdminIaAgente };
  }

  // ---- Usuários ----

  async listarUsuarios(
    busca = '',
    pagina = 0,
    porPagina = 50,
  ): Promise<ServiceResult<ListarUsuariosResult>> {
    let query = this.supabase
      .from('profiles')
      .select(
        '*, assinaturas:assinatura(status,proxima_cobranca,criado_em,cortesia,plano:plano_id(nome,slug))',
        { count: 'exact' },
      )
      .order('criado_em', { ascending: false })
      .range(pagina * porPagina, (pagina + 1) * porPagina - 1);

    const termoBusca = this.normalizarBuscaPostgrest(busca);
    if (termoBusca) {
      query = query.or(`nome_completo.ilike.%${termoBusca}%,email.ilike.%${termoBusca}%`);
    }

    const { data, error, count } = await query;
    if (error) return { ok: false, error: error.message };

    const usuarios = (data ?? []).map((row) => {
      const { assinaturas, ...profile } = row as Profile & { assinaturas: AssinaturaEmbed[] | null };
      return {
        ...profile,
        assinatura: this.resumirAssinatura(assinaturas ?? []),
      } as UsuarioAdmin;
    });

    return {
      ok: true,
      data: {
        usuarios,
        total: count ?? 0,
      },
    };
  }

  /**
   * Escolhe, entre as assinaturas do usuário, a mais relevante para exibir no admin:
   * prioriza a que dá acesso ativo (authorized com próxima cobrança futura/nula ou
   * cancelled ainda em carência), espelhando `tem_assinatura_ativa`. Sem nenhuma
   * ativa, cai na mais recente por criado_em.
   */
  private resumirAssinatura(rows: AssinaturaEmbed[]): UsuarioAdminAssinatura | null {
    if (rows.length === 0) return null;
    const now = Date.now();
    const estaAtiva = (a: AssinaturaEmbed): boolean => {
      const prox = a.proxima_cobranca ? new Date(a.proxima_cobranca).getTime() : null;
      if (a.status === 'authorized') return prox === null || prox > now;
      if (a.status === 'cancelled') return prox !== null && prox > now;
      return false;
    };
    const ordenadas = [...rows].sort(
      (a, b) => new Date(b.criado_em).getTime() - new Date(a.criado_em).getTime(),
    );
    const escolhida = ordenadas.find(estaAtiva) ?? ordenadas[0];
    return {
      status: escolhida.status,
      proxima_cobranca: escolhida.proxima_cobranca,
      criado_em: escolhida.criado_em,
      plano_nome: escolhida.plano?.nome ?? null,
      plano_slug: escolhida.plano?.slug ?? null,
      ativa: estaAtiva(escolhida),
      cortesia: escolhida.cortesia ?? false,
    };
  }

  private normalizarBuscaPostgrest(busca: string): string {
    return busca
      .trim()
      .replace(/[%(),]/g, ' ')
      .replace(/\s+/g, ' ');
  }

  /** Métricas individuais de um usuário (tentativas, XP, assinatura) por período. */
  async getMetricasUsuario(
    userId: string,
    desde: string | null = null,
    ate: string | null = null,
  ): Promise<ServiceResult<AdminMetricasUsuario>> {
    const { data, error } = await this.supabase.rpc('admin_get_metricas_usuario', {
      p_user_id: userId,
      p_desde: desde,
      p_ate: ate,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminMetricasUsuario };
  }

  async alterarPapelUsuario(
    userId: string,
    papel: 'aluno' | 'admin',
  ): Promise<ServiceResult<Profile>> {
    const { data, error } = await this.supabase.rpc('alterar_papel_usuario', {
      p_user_id: userId,
      p_papel: papel,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as Profile };
  }

  async banirUsuario(userId: string, motivo: string): Promise<ServiceResult<Profile>> {
    const { data, error } = await this.supabase.rpc('admin_banir_usuario', {
      p_user_id: userId,
      p_motivo: motivo.trim() || null,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as Profile };
  }

  async desbanirUsuario(userId: string): Promise<ServiceResult<Profile>> {
    const { data, error } = await this.supabase.rpc('admin_desbanir_usuario', {
      p_user_id: userId,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as Profile };
  }

  /** Libera acesso de cortesia (grátis) por N meses, sem cobrança. */
  async liberarAcessoGratuito(
    userId: string,
    meses: number,
  ): Promise<ServiceResult<{ assinatura_id: string; proxima_cobranca: string }>> {
    const { data, error } = await this.supabase.rpc('admin_liberar_acesso_gratuito', {
      p_user_id: userId,
      p_meses: meses,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as { assinatura_id: string; proxima_cobranca: string } };
  }

  /** Revoga o acesso de cortesia ativo do usuário (não afeta assinaturas pagas). */
  async revogarAcessoGratuito(userId: string): Promise<ServiceResult<{ canceladas: number }>> {
    const { data, error } = await this.supabase.rpc('admin_revogar_acesso_gratuito', {
      p_user_id: userId,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as { canceladas: number } };
  }

  async gerarTokenImpersonacao(targetUserId: string): Promise<ServiceResult<ImpersonacaoResult>> {
    const { data, error } = await this.supabase.functions.invoke('admin-impersonate', {
      body: { target_user_id: targetUserId },
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as ImpersonacaoResult };
  }

  // ---- Questões ----

  async listarQuestoes(
    pagina = 0,
    porPagina = 50,
    filtros: {
      status?: string;
      busca?: string;
      tipoQuestao?: string;
      formato?: string;
      // 'abertas' | 'fechadas' — agrupa por discursiva × múltipla escolha/V-F.
      grupoFormato?: string;
      disciplinaId?: string;
      autorId?: string;
      dataDe?: string;
      dataAte?: string;
      // 'pendente' | 'revisada' — filtro da fila de revisão de conversão.
      revisaoConversao?: string;
      // true — apenas questões com imagem (no enunciado ou em alguma alternativa).
      comImagem?: boolean;
    } = {},
  ): Promise<ServiceResult<{ questoes: AdminQuestao[]; total: number }>> {
    let query = this.supabase
      .from('questao')
      .select('id,enunciado,formato,tipo_questao,status,disciplina_id,taxa_acerto,vezes_respondida,criado_em,autor_id,grupo_equivalencia_id,revisao_conversao,anulada,recurso_texto,prova!questao_prova_id_fkey(nome)', {
        count: 'exact',
      })
      .neq('status', 'deletada')
      .order('criado_em', { ascending: false })
      .range(pagina * porPagina, (pagina + 1) * porPagina - 1);

    if (filtros.status) query = query.eq('status', filtros.status);
    if (filtros.busca?.trim()) {
      // Busca no enunciado, no enunciado de apoio E no texto das alternativas,
      // com espaços/quebras de linha normalizados (não influenciam o match).
      // O PostgREST não normaliza nem faz OR entre tabela pai e relacionada,
      // então a comparação roda no banco via RPC, que devolve os ids batidos.
      const { data: ids, error: buscaErr } = await this.supabase.rpc(
        'admin_buscar_questao_ids_por_texto',
        { p_termo: filtros.busca },
      );
      if (buscaErr) return { ok: false, error: buscaErr.message };
      const idsBusca = (ids ?? []).map((r: { questao_id: string }) => r.questao_id);
      if (idsBusca.length === 0) {
        return { ok: true, data: { questoes: [], total: 0 } };
      }
      query = query.in('id', idsBusca);
    }
    if (filtros.tipoQuestao) query = query.eq('tipo_questao', filtros.tipoQuestao);
    if (filtros.formato) query = query.eq('formato', filtros.formato);
    if (filtros.grupoFormato === 'abertas') query = query.eq('formato', 'resposta_aberta_curta');
    if (filtros.grupoFormato === 'fechadas') query = query.neq('formato', 'resposta_aberta_curta');
    if (filtros.disciplinaId) query = query.eq('disciplina_id', filtros.disciplinaId);
    if (filtros.autorId) query = query.eq('autor_id', filtros.autorId);
    if (filtros.revisaoConversao) query = query.eq('revisao_conversao', filtros.revisaoConversao);
    // Imagem no enunciado OU em alguma alternativa. PostgREST não faz OR entre
    // pai e tabela relacionada, então os ids vêm de uma consulta prévia (uma
    // coluna computada exigiria SELECT na linha inteira de questao, e as
    // colunas de gabarito são revogadas de authenticated).
    if (filtros.comImagem) {
      const { data: alts, error: altErr } = await this.supabase
        .from('alternativa')
        .select('questao_id')
        .not('imagem_url', 'is', null);
      if (altErr) return { ok: false, error: altErr.message };
      const ids = [...new Set((alts ?? []).map((a) => (a as { questao_id: string }).questao_id))];
      query = ids.length > 0
        ? query.or(`imagem_url.not.is.null,id.in.(${ids.join(',')})`)
        : query.not('imagem_url', 'is', null);
    }
    if (filtros.dataDe) query = query.gte('criado_em', filtros.dataDe);
    // criado_em é timestamp; comparar com a data pura excluiria o próprio dia final.
    if (filtros.dataAte) query = query.lte('criado_em', `${filtros.dataAte}T23:59:59.999`);

    const { data, error, count } = await query;
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: { questoes: (data ?? []) as unknown as AdminQuestao[], total: count ?? 0 } };
  }

  /** Contadores da aba de questões: total, fechadas, abertas e pendentes de revisão de conversão. */
  async contarQuestoesPorFormato(): Promise<
    ServiceResult<{ total: number; fechadas: number; abertas: number; pendentesRevisao: number }>
  > {
    const base = () => this.supabase.from('questao').select('id', { count: 'exact', head: true }).neq('status', 'deletada');
    const [total, abertas, pendentes] = await Promise.all([
      base(),
      base().eq('formato', 'resposta_aberta_curta'),
      base().eq('revisao_conversao', 'pendente'),
    ]);
    const err = total.error || abertas.error || pendentes.error;
    if (err) return { ok: false, error: err.message };
    const totalN = total.count ?? 0;
    const abertasN = abertas.count ?? 0;
    return {
      ok: true,
      data: {
        total: totalN,
        abertas: abertasN,
        fechadas: totalN - abertasN,
        pendentesRevisao: pendentes.count ?? 0,
      },
    };
  }

  /** Marca/limpa a flag discreta de revisão de conversão de uma questão. */
  async marcarRevisaoConversao(
    id: string,
    valor: 'pendente' | 'revisada' | null,
  ): Promise<ServiceResult<null>> {
    const { error } = await this.supabase
      .from('questao')
      .update({ revisao_conversao: valor })
      .eq('id', id);
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: null };
  }

  /** Autores possíveis de questões: admins e super admins (usado no filtro). */
  async listarAutores(): Promise<ServiceResult<{ id: string; nome_completo: string | null; email: string | null }[]>> {
    const { data, error } = await this.supabase
      .from('profiles')
      .select('id,nome_completo,email')
      .in('papel', ['admin', 'super_admin'])
      .order('nome_completo', { ascending: true });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as { id: string; nome_completo: string | null; email: string | null }[] };
  }

  async buscarQuestaoCompleta(id: string): Promise<ServiceResult<AdminQuestaoCompleta>> {
    // As colunas de resposta foram revogadas das tabelas; o editor lê a questão
    // completa (com gabarito) via RPC SECURITY DEFINER que valida is_admin().
    const { data, error } = await this.supabase.rpc('admin_get_questao', { p_id: id });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as unknown as AdminQuestaoCompleta };
  }

  async criarQuestaoCompleta(
    questao: QuestaoPayload,
    alternativas: AlternativaPayload[],
    temaIds: string[],
  ): Promise<ServiceResult<string>> {
    const { data, error } = await this.supabase
      .from('questao')
      .insert(questao)
      .select('id')
      .single();
    if (error) return { ok: false, error: error.message };
    const id = (data as { id: string }).id;

    if (alternativas.length > 0) {
      const { error: ae } = await this.supabase
        .from('alternativa')
        .insert(alternativas.map((a, i) => ({ ...a, questao_id: id, ordem: i + 1 })));
      if (ae) {
        await this.supabase.from('questao').delete().eq('id', id);
        return { ok: false, error: ae.message };
      }
    }

    if (temaIds.length > 0) {
      const { error: te } = await this.supabase
        .from('questao_tema')
        .insert(temaIds.map((tema_id) => ({ questao_id: id, tema_id })));
      if (te) return { ok: false, error: te.message };
    }

    return { ok: true, data: id };
  }

  async atualizarQuestaoCompleta(
    id: string,
    questao: Partial<QuestaoPayload>,
    alternativas: AlternativaPayload[],
    temaIds: string[],
  ): Promise<ServiceResult<void>> {
    const { error } = await this.supabase.from('questao').update(questao).eq('id', id);
    if (error) return { ok: false, error: error.message };

    // Discursiva não usa alternativas, mas as existentes são preservadas no
    // banco (conversão fechada→aberta reversível) — só não mexemos nelas.
    if (questao.formato !== 'resposta_aberta_curta') {
      await this.supabase.from('alternativa').delete().eq('questao_id', id);
      if (alternativas.length > 0) {
        const { error: ae } = await this.supabase
          .from('alternativa')
          .insert(alternativas.map((a, i) => ({ ...a, questao_id: id, ordem: i + 1 })));
        if (ae) return { ok: false, error: ae.message };
      }
    }

    await this.supabase.from('questao_tema').delete().eq('questao_id', id);
    if (temaIds.length > 0) {
      const { error: te } = await this.supabase
        .from('questao_tema')
        .insert(temaIds.map((tema_id) => ({ questao_id: id, tema_id })));
      if (te) return { ok: false, error: te.message };
    }

    return { ok: true, data: undefined };
  }

  async criarQuestao(input: Partial<AdminQuestao>): Promise<ServiceResult<AdminQuestao>> {
    const { data, error } = await this.supabase
      .from('questao')
      .insert(input)
      .select('id,enunciado,formato,tipo_questao,formato_prova,status,disciplina_id,taxa_acerto,vezes_respondida,criado_em')
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminQuestao };
  }

  async atualizarQuestao(
    id: string,
    input: Partial<AdminQuestao>,
  ): Promise<ServiceResult<AdminQuestao>> {
    const { data, error } = await this.supabase
      .from('questao')
      .update(input)
      .eq('id', id)
      .select('id,enunciado,formato,tipo_questao,formato_prova,status,disciplina_id,taxa_acerto,vezes_respondida,criado_em')
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminQuestao };
  }

  async deletarQuestao(id: string): Promise<ServiceResult<DeletarQuestaoResultado>> {
    const { data, error } = await this.supabase.rpc('admin_deletar_questao', { p_questao_id: id });
    if (error) return { ok: false, error: 'Não foi possível deletar a questão. Tente novamente.' };
    return { ok: true, data: data as DeletarQuestaoResultado };
  }

  // ---- Provas ----

  async listarProvas(
    pagina = 0,
    porPagina = 50,
    filtros: { formato?: string; periodo?: number; subtipo_nacional?: string; busca?: string } = {},
  ): Promise<ServiceResult<{ provas: AdminProva[]; total: number }>> {
    let query = this.supabase
      .from('prova')
      .select('id,nome,tipo,origem,formato,rede,subtipo,subtipo_nacional,publicada,arquivada,periodo,qtd_questoes,criado_em,disciplina_id,faculdade(nome,sigla),disciplina(sigla,nome)', {
        count: 'exact',
      })
      // Exclui os simulados gerados pelos alunos (origem 'personalizado', periodo 0).
      // Filtrar por `periodo > 0` também descartaria as TPI, que ficam sem período.
      .neq('origem', 'personalizado')
      .order('criado_em', { ascending: false })
      .range(pagina * porPagina, (pagina + 1) * porPagina - 1);

    if (filtros.formato) query = query.eq('formato', filtros.formato);
    if (filtros.periodo) query = query.eq('periodo', filtros.periodo);
    if (filtros.subtipo_nacional) query = query.eq('subtipo_nacional', filtros.subtipo_nacional);
    if (filtros.busca?.trim()) query = query.ilike('nome', `%${filtros.busca}%`);

    const { data, error, count } = await query;
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: { provas: (data ?? []) as unknown as AdminProva[], total: count ?? 0 } };
  }

  async listarProvasSimples(): Promise<ServiceResult<{ id: string; nome: string }[]>> {
    const { data, error } = await this.supabase
      .from('prova')
      .select('id,nome')
      .neq('origem', 'personalizado')
      .order('nome', { ascending: true });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as { id: string; nome: string }[] };
  }

  async deletarProva(id: string): Promise<ServiceResult<DeletarProvaResultado>> {
    const { data, error } = await this.supabase.rpc('admin_deletar_prova', { p_prova_id: id });
    if (error) return { ok: false, error: 'Não foi possível deletar a prova. Tente novamente.' };
    return { ok: true, data: data as DeletarProvaResultado };
  }

  async listarFaculdades(): Promise<ServiceResult<AdminFaculdade[]>> {
    const { data, error } = await this.supabase
      .from('faculdade')
      .select('id,nome,sigla,rede,ativa')
      .eq('ativa', true)
      .order('nome');
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as AdminFaculdade[] };
  }

  async criarProva(input: ProvaInput): Promise<ServiceResult<AdminProva>> {
    const payload: Record<string, unknown> = { qtd_questoes: 0 };
    for (const [k, v] of Object.entries(input)) {
      if (v !== null && v !== undefined) payload[k] = v;
    }
    const { data, error } = await this.supabase
      .from('prova')
      .insert(payload)
      .select('id,nome,tipo,origem,formato,rede,subtipo,publicada,arquivada,periodo,qtd_questoes,criado_em,disciplina_id,faculdade(nome,sigla),disciplina(sigla,nome)')
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as unknown as AdminProva };
  }

  async criarProvaComQuestoes(
    prova: ProvaInput,
    questoesNovas: NovaQuestaoDaProva[],
    questoesExistentes: string[],
  ): Promise<ServiceResult<AdminProva>> {
    const { data, error } = await this.supabase.rpc('admin_criar_prova_com_questoes', {
      p_prova: prova,
      p_questoes_novas: questoesNovas.map(({ questao, alternativas, tema_ids }) => ({
        ...questao,
        alternativas,
        tema_ids,
      })),
      p_questoes_existentes: questoesExistentes,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as unknown as AdminProva };
  }

  async buscarProvaParaEdicao(id: string): Promise<ServiceResult<AdminProvaDetalhe>> {
    const { data, error } = await this.supabase
      .from('prova')
      .select('id,nome,tipo,origem,formato,rede,subtipo,subtipo_nacional,publicada,arquivada,periodo,qtd_questoes,faculdade_id,criado_em,disciplina_id,faculdade(nome,sigla),disciplina(sigla,nome)')
      .eq('id', id)
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as unknown as AdminProvaDetalhe };
  }

  async atualizarProva(id: string, input: Partial<ProvaInput>): Promise<ServiceResult<AdminProva>> {
    const payload: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input)) {
      if (v !== undefined) payload[k] = v;
    }
    const { data, error } = await this.supabase
      .from('prova')
      .update(payload)
      .eq('id', id)
      .select('id,nome,tipo,origem,formato,rede,subtipo,publicada,arquivada,periodo,qtd_questoes,criado_em,disciplina_id,faculdade(nome,sigla),disciplina(sigla,nome)')
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as unknown as AdminProva };
  }

  async vincularQuestoesAProva(
    prova_id: string,
    questoes: { questao_id: string; ordem: number }[],
  ): Promise<ServiceResult<void>> {
    if (questoes.length === 0) return { ok: true, data: undefined };
    const { error } = await this.supabase
      .from('prova_questao')
      .insert(questoes.map((q) => ({ prova_id, questao_id: q.questao_id, ordem: q.ordem })));
    if (error) return { ok: false, error: error.message };
    const { count } = await this.supabase
      .from('prova_questao')
      .select('questao_id', { count: 'exact', head: true })
      .eq('prova_id', prova_id);
    await this.supabase
      .from('prova')
      .update({ qtd_questoes: count ?? questoes.length })
      .eq('id', prova_id);
    return { ok: true, data: undefined };
  }

  async listarIdsQuestoesVinculadas(prova_id: string): Promise<ServiceResult<string[]>> {
    const { data, error } = await this.supabase
      .from('prova_questao')
      .select('questao_id')
      .eq('prova_id', prova_id)
      .order('ordem');
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []).map((r: { questao_id: string }) => r.questao_id) };
  }

  async sincronizarQuestoesProva(
    prova_id: string,
    questoes: { questao_id: string; ordem: number }[],
  ): Promise<ServiceResult<void>> {
    const { error: de } = await this.supabase.from('prova_questao').delete().eq('prova_id', prova_id);
    if (de) return { ok: false, error: de.message };
    if (questoes.length > 0) {
      const { error } = await this.supabase
        .from('prova_questao')
        .insert(questoes.map((q) => ({ prova_id, questao_id: q.questao_id, ordem: q.ordem })));
      if (error) return { ok: false, error: error.message };
    }
    await this.supabase.from('prova').update({ qtd_questoes: questoes.length }).eq('id', prova_id);
    return { ok: true, data: undefined };
  }

  async listarQuestoesParaVincular(
    pagina = 0,
    porPagina = 30,
    filtros: { busca?: string; status?: string; tipo_questao?: 'nacional' | 'processual' | 'laboratorio' } = {},
  ): Promise<ServiceResult<{ questoes: AdminQuestaoSimples[]; total: number }>> {
    let query = this.supabase
      .from('questao')
      .select('id,enunciado,formato,tipo_questao,status,disciplina_id,criado_em', { count: 'exact' })
      .neq('status', 'deletada')
      .order('criado_em', { ascending: false })
      .range(pagina * porPagina, (pagina + 1) * porPagina - 1);
    if (filtros.status) query = query.eq('status', filtros.status);
    if (filtros.tipo_questao) query = query.eq('tipo_questao', filtros.tipo_questao);
    if (filtros.busca?.trim()) {
      // Mesma busca normalizada (enunciado + enunciado de apoio + alternativas,
      // ignorando espaços/quebras de linha) usada em listarQuestoes.
      const { data: ids, error: buscaErr } = await this.supabase.rpc(
        'admin_buscar_questao_ids_por_texto',
        { p_termo: filtros.busca },
      );
      if (buscaErr) return { ok: false, error: buscaErr.message };
      const idsBusca = (ids ?? []).map((r: { questao_id: string }) => r.questao_id);
      if (idsBusca.length === 0) {
        return { ok: true, data: { questoes: [], total: 0 } };
      }
      query = query.in('id', idsBusca);
    }
    const { data, error, count } = await query;
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: { questoes: (data ?? []) as AdminQuestaoSimples[], total: count ?? 0 } };
  }

  // ---- Temas ----

  async listarTemas(): Promise<ServiceResult<AdminTema[]>> {
    const { data, error } = await this.supabase
      .from('tema')
      .select('id,nome,disciplina_id,parent_id,tipos_prova,criado_em')
      .order('nome');
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as unknown as AdminTema[] };
  }

  async criarTema(
    input: Pick<AdminTema, 'nome' | 'disciplina_id' | 'parent_id' | 'tipos_prova'>,
  ): Promise<ServiceResult<AdminTema>> {
    const { data, error } = await this.supabase
      .from('tema')
      .insert({
        nome: input.nome,
        disciplina_id: input.disciplina_id,
        parent_id: input.parent_id,
        tipos_prova: input.tipos_prova,
      })
      .select('id,nome,disciplina_id,parent_id,tipos_prova,criado_em')
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as unknown as AdminTema };
  }

  async atualizarTema(
    id: string,
    input: Partial<Pick<AdminTema, 'nome' | 'disciplina_id' | 'tipos_prova'>>,
  ): Promise<ServiceResult<AdminTema>> {
    const { data, error } = await this.supabase
      .from('tema')
      .update(input)
      .eq('id', id)
      .select('id,nome,disciplina_id,parent_id,tipos_prova,criado_em')
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as unknown as AdminTema };
  }

  // ---- Disciplinas ----

  async listarDisciplinas(): Promise<ServiceResult<AdminDisciplina[]>> {
    const { data, error } = await this.supabase
      .from('disciplina')
      .select('id,sigla,nome,periodo,ativa,criado_em')
      .order('periodo')
      .order('sigla');
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as AdminDisciplina[] };
  }

  async criarDisciplina(
    input: Pick<AdminDisciplina, 'sigla' | 'nome' | 'periodo'>,
  ): Promise<ServiceResult<AdminDisciplina>> {
    const { data, error } = await this.supabase
      .from('disciplina')
      .insert(input)
      .select('id,sigla,nome,periodo,ativa,criado_em')
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminDisciplina };
  }

  async atualizarDisciplina(
    id: string,
    input: Partial<Pick<AdminDisciplina, 'sigla' | 'nome' | 'periodo' | 'ativa'>>,
  ): Promise<ServiceResult<AdminDisciplina>> {
    const { data, error } = await this.supabase
      .from('disciplina')
      .update(input)
      .eq('id', id)
      .select('id,sigla,nome,periodo,ativa,criado_em')
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminDisciplina };
  }

  async deletarDisciplina(id: string): Promise<ServiceResult<DeletarDisciplinaResultado>> {
    const { data, error } = await this.supabase.rpc('admin_deletar_disciplina', { p_disciplina_id: id });
    if (error) return { ok: false, error: 'Não foi possível deletar a disciplina. Tente novamente.' };
    return { ok: true, data: data as DeletarDisciplinaResultado };
  }

  async deletarTema(id: string): Promise<ServiceResult<DeletarTemaResultado>> {
    const { data, error } = await this.supabase.rpc('admin_deletar_tema', { p_tema_id: id });
    if (error) return { ok: false, error: 'Não foi possível deletar o tema. Tente novamente.' };
    return { ok: true, data: data as DeletarTemaResultado };
  }

  async deletarArquivoStorage(url: string, bucket = 'questao-imagens'): Promise<void> {
    const marker = `/object/public/${bucket}/`;
    const idx = url.indexOf(marker);
    if (idx === -1) return;

    // Gêmeas discursivas compartilham a mesma imagem_url da questão fechada de
    // origem. Apagar o arquivo aqui deixaria a outra questão sem imagem — e uma
    // questão de laboratório sem imagem some do sorteio. Só removemos o arquivo
    // quando nenhuma outra linha o referencia. Em caso de erro na checagem,
    // preservamos o arquivo (órfão no storage é barato; imagem quebrada não).
    if (await this.urlAindaReferenciada(url)) return;

    const path = url.substring(idx + marker.length);
    await this.supabase.storage.from(bucket).remove([path]);
  }

  /** true se alguma questão ou alternativa ainda aponta para esta URL (ou se a checagem falhou). */
  private async urlAindaReferenciada(url: string): Promise<boolean> {
    const [questoes, alternativas] = await Promise.all([
      this.supabase.from('questao').select('id', { count: 'exact', head: true }).eq('imagem_url', url),
      this.supabase.from('alternativa').select('id', { count: 'exact', head: true }).eq('imagem_url', url),
    ]);
    if (questoes.error || alternativas.error) return true;
    return (questoes.count ?? 0) + (alternativas.count ?? 0) > 0;
  }

  // ---- Avisos ----

  async listarAvisos(): Promise<ServiceResult<AdminAviso[]>> {
    const { data, error } = await this.supabase.rpc('admin_listar_avisos');
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as AdminAviso[] };
  }

  async criarAviso(
    input: Pick<AdminAviso, 'titulo' | 'mensagem' | 'imagem_url'> & { segmento?: SegmentoAcesso },
  ): Promise<ServiceResult<AdminAviso>> {
    const { data, error } = await this.supabase
      .from('avisos')
      .insert(input)
      .select('id,titulo,mensagem,imagem_url,ativo,criado_em,segmento')
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminAviso };
  }

  async toggleAtivoAviso(id: string, ativo: boolean): Promise<ServiceResult<AdminAviso>> {
    const { data, error } = await this.supabase
      .from('avisos')
      .update({ ativo })
      .eq('id', id)
      .select('id,titulo,mensagem,imagem_url,ativo,criado_em,segmento')
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminAviso };
  }

  async deletarAviso(id: string): Promise<ServiceResult<void>> {
    const { error } = await this.supabase.from('avisos').delete().eq('id', id);
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: undefined };
  }

  async uploadImagemAviso(file: File): Promise<ServiceResult<string>> {
    let processedFile: File;
    try {
      processedFile = await compressImage(file, { maxWidth: 1200, maxHeight: 1200, quality: 0.82 });
    } catch {
      processedFile = file;
    }

    const path = `${crypto.randomUUID()}.webp`;
    const { error } = await this.supabase.storage.from('avisos').upload(path, processedFile, {
      contentType: processedFile.type,
      upsert: false,
    });
    if (error) return { ok: false, error: error.message };
    const { data } = this.supabase.storage.from('avisos').getPublicUrl(path);
    return { ok: true, data: data.publicUrl };
  }

  // ---- Pesquisas ----

  async listarPesquisas(): Promise<ServiceResult<AdminPesquisa[]>> {
    const { data, error } = await this.supabase.rpc('admin_listar_pesquisas');
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as AdminPesquisa[] };
  }

  async obterPesquisa(id: string): Promise<ServiceResult<AdminPesquisaDetalhe>> {
    const { data, error } = await this.supabase.rpc('admin_obter_pesquisa', { p_id: id });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminPesquisaDetalhe };
  }

  /**
   * Omitir `perguntas` salva só o cabeçalho — é o que o editor faz quando a
   * pesquisa já tem respostas e a estrutura está congelada (erro P0026).
   */
  async salvarPesquisa(input: PesquisaSalvarInput): Promise<ServiceResult<string>> {
    const { data, error } = await this.supabase.rpc('admin_salvar_pesquisa', { p_payload: input });
    if (error) return { ok: false, error: traduzErroPesquisa(error.code ?? '', error.message) };
    return { ok: true, data: data as string };
  }

  async duplicarPesquisa(id: string): Promise<ServiceResult<string>> {
    const { data, error } = await this.supabase.rpc('admin_duplicar_pesquisa', { p_id: id });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as string };
  }

  async toggleAtivaPesquisa(id: string, ativa: boolean): Promise<ServiceResult<void>> {
    const { error } = await this.supabase
      .from('pesquisa')
      .update({ ativa, atualizado_em: new Date().toISOString() })
      .eq('id', id);
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: undefined };
  }

  async deletarPesquisa(id: string): Promise<ServiceResult<void>> {
    const { error } = await this.supabase.from('pesquisa').delete().eq('id', id);
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: undefined };
  }

  async resultadosPesquisa(id: string): Promise<ServiceResult<PesquisaResultados>> {
    const { data, error } = await this.supabase.rpc('admin_resultados_pesquisa', { p_id: id });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as PesquisaResultados };
  }

  // ---- Notificações in-app ----

  /**
   * `segmento` só vale no broadcast (userId nulo); no envio individual o
   * servidor o ignora. Ver migration 20260801115817.
   */
  async enviarNotificacao(
    tipo: string,
    titulo: string,
    mensagem: string | null,
    userId: string | null,
    segmento: SegmentoAcesso = 'todos',
  ): Promise<ServiceResult<number>> {
    const { data, error } = await this.supabase.rpc('admin_enviar_notificacao', {
      p_tipo: tipo,
      p_titulo: titulo,
      p_mensagem: mensagem,
      p_user_id: userId,
      p_segmento: segmento,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as number };
  }

  async listarNotificacoesEnviadas(limit = 100): Promise<ServiceResult<AdminNotificacao[]>> {
    const { data, error } = await this.supabase.rpc('admin_listar_notificacoes', {
      p_limit: limit,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as AdminNotificacao[] };
  }

  // ---- Campanhas de e-mail (MillionSend) ----

  /**
   * Prévia do público. Usa a MESMA função SQL que a edge function usa para
   * montar a lista real, então a contagem da tela é a contagem do disparo.
   */
  async contarPublicoCampanha(
    segmento: SegmentoCampanha,
    emailsManuais?: string[],
    cidades?: string[],
    periodos?: number[],
  ): Promise<ServiceResult<number>> {
    const { data, error } = await this.supabase.rpc('admin_contar_publico_email', {
      p_segmento: segmento,
      p_emails: segmento === 'lista_manual' ? emailsManuais ?? [] : null,
      p_cidades: cidades?.length ? cidades : null,
      p_periodos: periodos?.length ? periodos : null,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? 0) as number };
  }

  async listarCampanhasEmail(limit = 50): Promise<ServiceResult<AdminCampanhaEmail[]>> {
    const { data, error } = await this.supabase.rpc('admin_listar_campanhas_email', {
      p_limit: limit,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as AdminCampanhaEmail[] };
  }

  /**
   * Destinatários de uma campanha, para o modal do histórico. A tabela não tem
   * grant para `authenticated`, então a leitura passa pela RPC `SECURITY
   * DEFINER` — mesma via do histórico.
   *
   * A RPC repete o `total` (linhas que casam com o filtro) em cada linha; aqui
   * ele é extraído uma vez e sai do payload dos itens.
   */
  async listarDestinatariosCampanha(
    campanhaId: string,
    status: StatusDestinatarioCampanha | null = null,
    limit = 200,
    offset = 0,
  ): Promise<ServiceResult<PaginaDestinatarios>> {
    const { data, error } = await this.supabase.rpc('admin_listar_destinatarios_campanha', {
      p_campanha_id: campanhaId,
      p_status: status,
      p_limit: limit,
      p_offset: offset,
    });
    if (error) return { ok: false, error: error.message };

    const linhas = (data ?? []) as (AdminDestinatarioCampanha & { total: number })[];
    return {
      ok: true,
      data: {
        // Sem linhas não há `total` para ler: filtro sem resultado = zero.
        total: linhas.length > 0 ? Number(linhas[0].total) : 0,
        itens: linhas.map(({ total: _total, ...linha }) => linha),
      },
    };
  }

  /**
   * Renderiza o e-mail sem enviar nada. Roda na edge function (e não no
   * frontend) de propósito: o preview sai do mesmo `montarEmail()` do disparo,
   * então o que o admin vê na tela é byte a byte o que o MillionSend receberia.
   */
  async previaCampanhaEmail(
    assunto: string,
    html: string,
    remetente?: string,
  ): Promise<ServiceResult<PreviaCampanhaEmail>> {
    return this.invocarCampanha<PreviaCampanhaEmail>({
      modo: 'previa',
      assunto,
      html,
      remetente,
    });
  }

  /** Envia uma cópia única para conferência, sem registrar campanha. */
  async enviarCampanhaTeste(
    assunto: string,
    html: string,
    emailTeste: string | null,
    remetente?: string,
  ): Promise<ServiceResult<ResultadoDisparoCampanha>> {
    return this.invocarCampanha({
      modo: 'teste',
      assunto,
      html,
      email_teste: emailTeste,
      remetente,
    });
  }

  async dispararCampanhaEmail(
    nome: string,
    assunto: string,
    html: string,
    segmento: SegmentoCampanha,
    remetente?: string,
    destinatariosManual?: string[],
    cidades?: string[],
    periodos?: number[],
  ): Promise<ServiceResult<ResultadoDisparoCampanha>> {
    return this.invocarCampanha({
      modo: 'enviar',
      nome,
      assunto,
      html,
      segmento,
      remetente,
      destinatarios_manual: segmento === 'lista_manual' ? destinatariosManual : undefined,
      cidades: cidades?.length ? cidades : undefined,
      periodos: periodos?.length ? periodos : undefined,
    });
  }

  /** Reenvia apenas o que ficou pendente numa campanha interrompida. */
  async retomarCampanhaEmail(
    campanhaId: string,
  ): Promise<ServiceResult<ResultadoDisparoCampanha>> {
    return this.invocarCampanha({ modo: 'retomar', campanha_id: campanhaId });
  }

  private async invocarCampanha<T = ResultadoDisparoCampanha>(
    body: Record<string, unknown>,
  ): Promise<ServiceResult<T>> {
    const { data, error } = await this.supabase.functions.invoke('enviar-campanha-email', {
      body,
    });
    if (error) {
      // A function devolve o motivo em `{ error }` com status 4xx/5xx; o
      // FunctionsHttpError esconde isso na mensagem genérica, então lemos o corpo.
      const detalhe = await lerErroFunction(error);
      return { ok: false, error: detalhe ?? error.message };
    }
    return { ok: true, data: data as T };
  }

  // ---- Materiais de Estudo ----

  async listarMateriaisCategorias(): Promise<ServiceResult<AdminMaterialCategoria[]>> {
    const { data, error } = await this.supabase
      .from('material_categoria')
      .select('id,slug,titulo,descricao,icone,gradiente,ordem,ativo,criado_em')
      .order('ordem')
      .order('criado_em');
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as AdminMaterialCategoria[] };
  }

  async criarMaterialCategoria(
    input: Pick<AdminMaterialCategoria, 'slug' | 'titulo' | 'descricao' | 'ordem'>,
  ): Promise<ServiceResult<AdminMaterialCategoria>> {
    const { data, error } = await this.supabase
      .from('material_categoria')
      .insert(input)
      .select('id,slug,titulo,descricao,icone,gradiente,ordem,ativo,criado_em')
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminMaterialCategoria };
  }

  async atualizarMaterialCategoria(
    id: string,
    input: Partial<AdminMaterialCategoria>,
  ): Promise<ServiceResult<AdminMaterialCategoria>> {
    const { data, error } = await this.supabase
      .from('material_categoria')
      .update(input)
      .eq('id', id)
      .select('id,slug,titulo,descricao,icone,gradiente,ordem,ativo,criado_em')
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminMaterialCategoria };
  }

  async deletarMaterialCategoria(id: string): Promise<ServiceResult<void>> {
    const { error } = await this.supabase.from('material_categoria').delete().eq('id', id);
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: undefined };
  }

  async listarMateriaisArquivos(categoriaId: string): Promise<ServiceResult<AdminMaterialArquivo[]>> {
    const { data, error } = await this.supabase
      .from('material_arquivo')
      .select('id,categoria_id,topico_id,titulo,descricao,storage_path,mime_type,tamanho_bytes,periodo,ordem,ativo,criado_em')
      .eq('categoria_id', categoriaId)
      .order('ordem')
      .order('criado_em');
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as AdminMaterialArquivo[] };
  }

  async criarMaterialArquivo(
    input: Pick<AdminMaterialArquivo, 'categoria_id' | 'titulo' | 'descricao' | 'storage_path' | 'mime_type' | 'tamanho_bytes' | 'periodo'>,
  ): Promise<ServiceResult<AdminMaterialArquivo>> {
    const { data, error } = await this.supabase
      .from('material_arquivo')
      .insert(input)
      .select('id,categoria_id,topico_id,titulo,descricao,storage_path,mime_type,tamanho_bytes,periodo,ordem,ativo,criado_em')
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminMaterialArquivo };
  }

  async atualizarMaterialArquivo(
    id: string,
    input: Partial<Pick<AdminMaterialArquivo, 'titulo' | 'descricao' | 'periodo' | 'ordem' | 'ativo'>>,
  ): Promise<ServiceResult<AdminMaterialArquivo>> {
    const { data, error } = await this.supabase
      .from('material_arquivo')
      .update(input)
      .eq('id', id)
      .select('id,categoria_id,topico_id,titulo,descricao,storage_path,mime_type,tamanho_bytes,periodo,ordem,ativo,criado_em')
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as AdminMaterialArquivo };
  }

  async deletarMaterialArquivo(id: string, storagePath: string): Promise<ServiceResult<void>> {
    await this.supabase.storage.from('materiais').remove([storagePath]);
    const { error } = await this.supabase.from('material_arquivo').delete().eq('id', id);
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: undefined };
  }

  // ---- Flashcards (decks oficiais) ----

  async listarFlashcardDecksOficiais(): Promise<ServiceResult<AdminFlashcardDeck[]>> {
    const { data, error } = await this.supabase
      .from('flashcard_decks')
      .select('id,titulo,descricao,publico,likes_count,cards_count,criado_em,atualizado_em')
      .eq('oficial', true)
      .order('atualizado_em', { ascending: false });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []) as AdminFlashcardDeck[] };
  }

  async obterFlashcardDeckOficial(id: string): Promise<ServiceResult<AdminFlashcardDeckCompleto>> {
    // Deck e cards são independentes (ambos filtram só por id/deck_id): buscar em paralelo.
    const [
      { data: deck, error },
      { data: cards, error: cardsError },
    ] = await Promise.all([
      this.supabase
        .from('flashcard_decks')
        .select('id,titulo,descricao,publico,likes_count,cards_count,criado_em,atualizado_em')
        .eq('id', id)
        .eq('oficial', true)
        .single(),
      this.supabase
        .from('flashcard_cards')
        .select('id,posicao,frente,verso,frente_imagem_url,verso_imagem_url')
        .eq('deck_id', id)
        .order('posicao', { ascending: true }),
    ]);
    if (error) return { ok: false, error: error.message };
    if (cardsError) return { ok: false, error: cardsError.message };

    return {
      ok: true,
      data: { ...(deck as AdminFlashcardDeck), cards: (cards ?? []) as AdminFlashcardCard[] },
    };
  }

  async criarFlashcardDeckOficial(
    input: AdminFlashcardDeckPayload,
  ): Promise<ServiceResult<string>> {
    const { data, error } = await this.supabase.rpc('flashcards_admin_salvar_deck_oficial', {
      p_deck_id: null,
      p_titulo: input.titulo,
      p_descricao: input.descricao,
      p_publico: input.publico,
      p_cards: input.cards,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as string };
  }

  async atualizarFlashcardDeckOficial(
    id: string,
    input: AdminFlashcardDeckPayload,
  ): Promise<ServiceResult<void>> {
    // Snapshot das imagens atuais para limpar as que saírem do deck.
    const imagensAntes = await listarImagensDeckFlashcards(this.supabase, id);

    const { error } = await this.supabase.rpc('flashcards_admin_salvar_deck_oficial', {
      p_deck_id: id,
      p_titulo: input.titulo,
      p_descricao: input.descricao,
      p_publico: input.publico,
      p_cards: input.cards,
    });
    if (error) return { ok: false, error: error.message };

    const mantidas = new Set(
      input.cards.flatMap((c) => [c.frente_imagem_url, c.verso_imagem_url]),
    );
    await removerImagensFlashcards(
      this.supabase,
      imagensAntes.filter((u) => !mantidas.has(u)),
    );

    return { ok: true, data: undefined };
  }

  async excluirFlashcardDeckOficial(id: string): Promise<ServiceResult<void>> {
    // Snapshot antes do delete: depois do cascade os cards já não existem.
    const imagens = await listarImagensDeckFlashcards(this.supabase, id);

    // Via RPC: authenticated não tem privilégio de escrita direta nas tabelas
    // de flashcards (padrão do módulo), e o RPC já autoriza admin.
    const { error } = await this.supabase.rpc('flashcards_excluir_deck', {
      p_deck_id: id,
    });
    if (error) return { ok: false, error: error.message };

    await removerImagensFlashcards(this.supabase, imagens);
    return { ok: true, data: undefined };
  }

  async getFlashcardsStats(): Promise<ServiceResult<AdminFlashcardsStats>> {
    const { data, error } = await this.supabase.rpc('admin_get_flashcards_stats');
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as unknown as AdminFlashcardsStats };
  }
}
