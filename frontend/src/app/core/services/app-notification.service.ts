import { Injectable, computed, inject, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';
import type { AppNotificacao } from '../models/app-notification.types';

@Injectable({ providedIn: 'root' })
export class AppNotificacaoService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly _notificacoes = signal<AppNotificacao[]>([]);

  readonly notificacoes = this._notificacoes.asReadonly();
  // A lista vem limitada (20); o total de não lidas vem do banco, senão quem
  // tem 128 avisos via "20" no sino. Sem a contagem, cai para a lista.
  private readonly _totalNaoLidas = signal<number | null>(null);
  readonly naoLidas = computed(
    () => this._totalNaoLidas() ?? this._notificacoes().filter(n => !n.lida).length,
  );

  async carregar(limit = 20): Promise<void> {
    const [lista, contagem] = await Promise.all([
      this.supabase.rpc('buscar_notificacoes', { p_limit: limit }),
      this.supabase.from('notificacoes').select('id', { count: 'exact', head: true }).eq('lida', false),
    ]);
    if (!lista.error && lista.data) {
      this._notificacoes.set(lista.data as AppNotificacao[]);
    }
    this._totalNaoLidas.set(contagem.error ? null : contagem.count);
  }

  async marcarLida(id: string): Promise<void> {
    await this.supabase.rpc('marcar_notificacao_lida', { p_id: id });
    if (this._notificacoes().some(n => n.id === id && !n.lida)) {
      this._totalNaoLidas.update(t => (t === null ? null : Math.max(0, t - 1)));
    }
    this._notificacoes.update(lista =>
      lista.map(n => n.id === id ? { ...n, lida: true, lida_em: n.lida_em ?? new Date().toISOString() } : n)
    );
  }

  async marcarTodasLidas(): Promise<void> {
    await this.supabase.rpc('marcar_todas_notificacoes_lidas');
    this._totalNaoLidas.set(0);
    this._notificacoes.update(lista => lista.map(n => ({ ...n, lida: true, lida_em: n.lida_em ?? new Date().toISOString() })));
  }
}
