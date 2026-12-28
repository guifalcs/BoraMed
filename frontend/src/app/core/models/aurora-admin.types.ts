import type { NivelAcesso } from './subscription.types';

/** Uso de um aluno em um dia. Plano, cidade e período são os do dia (na correção, cidade e período são os atuais). */
export interface AuroraUsoDia {
  user_id: string;
  dia: string;
  fonte: 'chat' | 'correcao';
  plano: NivelAcesso;
  cidade: string | null;
  periodo: number | null;
  n: number;
  custo: number;
  entrada: number;
  cache: number;
  buscas: number;
  fora: number;
  pausas: number;
  falhas: number;
  cartoes: number;
  aba: number;
  discursiva: number;
  objetiva: number;
  bateu_sessao: boolean;
  bateu_semana: boolean;
}

export interface AuroraAlunoAtivo {
  id: string;
  nome: string;
  email: string;
  equipe: boolean;
  plano: NivelAcesso;
  cidade: string | null;
  periodo: number | null;
}

export interface AuroraNotaRecebida {
  id: string;
  /** `null` = conta excluída: a nota fica, o relato não. */
  user_id: string | null;
  tipo: 'geral' | 'correcao';
  estrelas: number;
  relato: string | null;
  trecho: { resposta_do_aluno: string; nota: number; feedback: string } | null;
  plano: NivelAcesso;
  cidade: string | null;
  periodo: number | null;
  dia: string;
}

export interface AuroraLimite {
  parte: number;
  liquido_essencial: number;
  liquido_avancado: number;
  dolar: number;
  teto_mensal_usd: number;
}

/** Retorno de `admin_aurora_dados`. */
export interface AuroraDados {
  hoje: string;
  dias: number;
  limite: AuroraLimite;
  gasto_mes_usd: number;
  alunos: AuroraAlunoAtivo[];
  uso: AuroraUsoDia[];
  avaliacoes: AuroraNotaRecebida[];
}
