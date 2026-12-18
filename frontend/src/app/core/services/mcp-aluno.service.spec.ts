import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { OAuthGrant } from '@supabase/supabase-js';
import { McpAlunoService } from './mcp-aluno.service';
import { SupabaseService } from './supabase.service';

describe('McpAlunoService', () => {
  let rpc: ReturnType<typeof vi.fn>;
  let listGrants: ReturnType<typeof vi.fn>;
  let revokeGrant: ReturnType<typeof vi.fn>;
  let service: McpAlunoService;

  beforeEach(() => {
    rpc = vi.fn();
    listGrants = vi.fn();
    revokeGrant = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        McpAlunoService,
        { provide: SupabaseService, useValue: { client: { rpc, auth: { oauth: { listGrants, revokeGrant } } } } },
      ],
    });
    service = TestBed.inject(McpAlunoService);
  });

  describe('usoHoje', () => {
    it('chama a RPC sem argumentos e devolve usado/limite numéricos', async () => {
      rpc.mockResolvedValue({ data: { usado: 36, limite: 200 }, error: null });

      const uso = await service.usoHoje();

      expect(rpc).toHaveBeenCalledTimes(1);
      expect(rpc).toHaveBeenCalledWith('mcp_aluno_uso_hoje');
      expect(uso).toEqual({ usado: 36, limite: 200 });
    });

    it('converte valores não numéricos em 0', async () => {
      rpc.mockResolvedValue({ data: { usado: null, limite: 'x' }, error: null });

      expect(await service.usoHoje()).toEqual({ usado: 0, limite: 0 });
    });

    it('lança o erro da RPC', async () => {
      const erro = { message: 'permission denied', code: '42501' };
      rpc.mockResolvedValue({ data: null, error: erro });

      await expect(service.usoHoje()).rejects.toBe(erro);
    });

    it('lança quando a RPC volta vazia sem erro', async () => {
      rpc.mockResolvedValue({ data: null, error: null });

      await expect(service.usoHoje()).rejects.toThrow('mcp_aluno_uso_hoje vazio');
    });
  });

  describe('listarConexoes', () => {
    it('devolve os grants OAuth do usuário', async () => {
      const grants = [{ client: { id: 'c1', name: 'Claude' }, scopes: [], granted_at: '2026-12-18T10:00:00Z' }] as unknown as OAuthGrant[];
      listGrants.mockResolvedValue({ data: grants, error: null });

      expect(await service.listarConexoes()).toBe(grants);
      expect(listGrants).toHaveBeenCalledTimes(1);
      expect(listGrants).toHaveBeenCalledWith();
    });

    it('lança o erro do Auth', async () => {
      const erro = new Error('falhou');
      listGrants.mockResolvedValue({ data: null, error: erro });

      await expect(service.listarConexoes()).rejects.toBe(erro);
    });
  });

  describe('revogar', () => {
    it('revoga o grant do client informado', async () => {
      revokeGrant.mockResolvedValue({ data: {}, error: null });

      await expect(service.revogar('client-abc')).resolves.toBeUndefined();

      expect(revokeGrant).toHaveBeenCalledTimes(1);
      expect(revokeGrant).toHaveBeenCalledWith({ clientId: 'client-abc' });
    });

    it('lança o erro do Auth', async () => {
      const erro = new Error('grant inexistente');
      revokeGrant.mockResolvedValue({ data: null, error: erro });

      await expect(service.revogar('client-abc')).rejects.toBe(erro);
    });
  });
});
