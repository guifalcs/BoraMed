import type { NivelAcesso } from './subscription.types';

export interface JanelaAurora {
  /** 0 a 1. O aluno nunca vê dinheiro nem tokens. */
  usado: number;
  /** Quando renova; `null` = a sessão começa na próxima mensagem. */
  volta: string | null;
}

export interface UsoAurora {
  nivel: NivelAcesso;
  ativo: boolean;
  sessao: JanelaAurora;
  semana: JanelaAurora;
  /** Pausa por mensagens fora do assunto. */
  pausa: string | null;
}

export type CartaoAurora =
  | { tipo: 'simulado'; titulo: string; quantidade: number; prova_id: string; tentativa_id: string }
  | { tipo: 'flashcards'; titulo: string; deck_id: string; cards: { frente: string; verso: string }[] }
  | { tipo: 'avancado' };

export interface FonteAurora {
  titulo: string;
  url: string;
}

export interface MensagemAurora {
  papel: 'user' | 'assistant';
  texto: string;
  cartoes: CartaoAurora[];
  fontes: FonteAurora[];
}

export interface ConversaAurora {
  id: string;
  titulo: string;
  tentativa_resposta_id: string | null;
  atualizado_em: string;
}

/** O que a tela usa de `aurora_contexto_questao` (a IA recebe o resto). */
export interface QuestaoAurora {
  formato: 'discursiva' | 'objetiva';
  enunciado: string;
  nota?: number;
}

export type EventoAurora =
  | { tipo: 'acao' | 'texto'; dado: string }
  /** Começou a pesquisar na web. As páginas chegam em `fontes`. */
  | { tipo: 'busca'; dado: null }
  | { tipo: 'cartao'; dado: CartaoAurora }
  | { tipo: 'fontes'; dado: FonteAurora[] }
  | { tipo: 'fim'; dado: FimAurora | null }
  | { tipo: 'erro'; dado: null };

export interface FimAurora {
  /** `null` = a conversa foi apagada enquanto ela respondia. */
  conversa_id: string | null;
  uso: UsoAurora;
}

export type TipoAvaliacaoAurora = 'geral' | 'correcao';

export interface AvaliacaoAurora {
  estrelas: number;
  relato: string | null;
}
