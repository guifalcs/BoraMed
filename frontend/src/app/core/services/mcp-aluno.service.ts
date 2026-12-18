import { Injectable, inject } from '@angular/core';
import type { OAuthGrant } from '@supabase/supabase-js';
import { SupabaseService } from './supabase.service';

export interface UsoMcpAluno {
  usado: number;
  limite: number;
}

/** "Conecte sua IA": uso diário da cota e conexões OAuth do aluno. Erros viram `throw` para a tela decidir a mensagem. */
@Injectable({ providedIn: 'root' })
export class McpAlunoService {
  private readonly supabase = inject(SupabaseService).client;

  async usoHoje(): Promise<UsoMcpAluno> {
    const { data, error } = await this.supabase.rpc('mcp_aluno_uso_hoje');
    if (error || !data) throw error ?? new Error('mcp_aluno_uso_hoje vazio');
    const r = data as Record<string, unknown>;
    return { usado: Number(r['usado']) || 0, limite: Number(r['limite']) || 0 };
  }

  async listarConexoes(): Promise<OAuthGrant[]> {
    const { data, error } = await this.supabase.auth.oauth.listGrants();
    if (error) throw error;
    return data;
  }

  async revogar(clientId: string): Promise<void> {
    const { error } = await this.supabase.auth.oauth.revokeGrant({ clientId });
    if (error) throw error;
  }
}
