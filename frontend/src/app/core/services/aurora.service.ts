import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';
import type {
  AvaliacaoAurora,
  ConversaAurora,
  EventoAurora,
  FimAurora,
  MensagemAurora,
  QuestaoAurora,
  TipoAvaliacaoAurora,
  UsoAurora,
} from '../models/aurora.types';

/** A Aurora não respondeu. `motivo` vem da Edge Function (plano, sessao, semana, pausa, ocupada…) ou é `rede`/`falha`. */
export class RecusaAurora extends Error {
  constructor(readonly motivo: string, readonly uso: UsoAurora | null = null) {
    super(motivo);
  }
}

export interface PerguntaAurora {
  mensagem: string;
  conversa_id: string | null;
  tentativa_resposta_id: string | null;
}

/** Chat da Aurora. Leituras com RLS; quem escreve é a Edge Function `aurora-chat`. Erros viram `throw`. */
@Injectable({ providedIn: 'root' })
export class AuroraService {
  private readonly supabase = inject(SupabaseService).client;

  async uso(): Promise<UsoAurora> {
    const { data, error } = await this.supabase.rpc('aurora_uso_atual');
    if (error || !data) throw error ?? new Error('aurora_uso_atual vazio');
    return data as UsoAurora;
  }

  /** shortcut: só as 100 mais recentes; paginar se alguém passar disso. */
  async conversas(): Promise<ConversaAurora[]> {
    const { data, error } = await this.supabase
      .from('aurora_conversa')
      .select('id, titulo, tentativa_resposta_id, atualizado_em')
      .order('atualizado_em', { ascending: false })
      .limit(100);
    if (error) throw error;
    return data as ConversaAurora[];
  }

  async mensagens(conversaId: string): Promise<MensagemAurora[]> {
    const { data, error } = await this.supabase
      .from('aurora_mensagem')
      .select('papel, texto, cartoes, fontes')
      .eq('conversa_id', conversaId)
      .order('ordem', { ascending: false })
      .limit(1000);
    if (error) throw error;
    return (data as MensagemAurora[]).reverse();
  }

  async questao(tentativaRespostaId: string): Promise<QuestaoAurora> {
    const { data, error } = await this.supabase.rpc('aurora_contexto_questao', { p_tentativa_resposta_id: tentativaRespostaId });
    if (error) throw error;
    return data as QuestaoAurora;
  }

  async apagar(conversaId: string): Promise<void> {
    const { error } = await this.supabase.from('aurora_conversa').delete().eq('id', conversaId);
    if (error) throw error;
  }

  /** Envia a mensagem e entrega cada evento conforme chega. */
  async perguntar(corpo: PerguntaAurora, aoReceber: (e: EventoAurora) => void, signal: AbortSignal): Promise<FimAurora | null> {
    const resposta = await this.abrir(corpo, signal);
    const leitor = resposta.body!.pipeThrough(new TextDecoderStream()).getReader();
    let resto = '';
    for (;;) {
      const { done, value } = await leitor.read().catch(() => {
        throw new RecusaAurora('rede');
      });
      if (done) throw new RecusaAurora('rede'); // acabou sem `fim`
      const partes = (resto + value).split('\n\n');
      resto = partes.pop() ?? '';
      for (const parte of partes) {
        const evento = JSON.parse(parte.slice('data: '.length)) as EventoAurora;
        if (evento.tipo === 'fim') return evento.dado;
        if (evento.tipo === 'erro') throw new RecusaAurora('falha');
        aoReceber(evento);
      }
    }
  }

  private async abrir(corpo: PerguntaAurora, signal: AbortSignal): Promise<Response> {
    // 409: a resposta que a pessoa abandonou ainda está terminando no servidor. Espera a vez.
    for (let tentativa = 0; ; tentativa++) {
      const { data, error } = await this.supabase.functions.invoke<Response>('aurora-chat', { body: corpo, signal });
      if (!error && data) return data;
      const contexto = (error as { context?: unknown } | null)?.context;
      if (!(contexto instanceof Response)) throw new RecusaAurora('rede');
      const { erro, uso } = (await contexto.json().catch(() => ({}))) as { erro?: string; uso?: UsoAurora };
      if (contexto.status !== 409 || tentativa >= 20 || signal.aborted) throw new RecusaAurora(erro ?? 'falha', uso ?? null);
      await new Promise((ok) => setTimeout(ok, 700));
    }
  }

  async avaliar(tipo: TipoAvaliacaoAurora, estrelas: number, relato: string | null, tentativaRespostaId: string | null): Promise<void> {
    const { error } = await this.supabase.rpc('aurora_avaliar', {
      p_tipo: tipo,
      p_estrelas: estrelas,
      p_relato: relato,
      p_tentativa_resposta_id: tentativaRespostaId,
    });
    if (error) throw error;
  }

  /** A nota já dada: a daquela correção, ou a geral desde `desde` (começo da semana). */
  async minhaAvaliacao(tipo: TipoAvaliacaoAurora, filtro: { tentativaRespostaId?: string | null; desde?: string | null }): Promise<AvaliacaoAurora | null> {
    let consulta = this.supabase.from('aurora_avaliacao').select('estrelas, relato').eq('tipo', tipo);
    if (filtro.tentativaRespostaId) consulta = consulta.eq('tentativa_resposta_id', filtro.tentativaRespostaId);
    if (filtro.desde) consulta = consulta.gte('atualizado_em', filtro.desde);
    const { data, error } = await consulta.order('atualizado_em', { ascending: false }).limit(1).maybeSingle();
    if (error) throw error;
    return data as AvaliacaoAurora | null;
  }
}
