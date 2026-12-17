import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppNotificacaoService } from './app-notification.service';
import { SupabaseService } from './supabase.service';

const notif = (id: string, lida: boolean) => ({ id, lida, lida_em: null, titulo: id });

describe('AppNotificacaoService', () => {
  let rpc: ReturnType<typeof vi.fn>;
  let select: ReturnType<typeof vi.fn>;
  let eq: ReturnType<typeof vi.fn>;
  let from: ReturnType<typeof vi.fn>;

  function criar(contagem: { count: number | null; error: unknown }): AppNotificacaoService {
    rpc = vi.fn().mockResolvedValue({ data: [notif('a', false), notif('b', true)], error: null });
    eq = vi.fn().mockResolvedValue(contagem);
    select = vi.fn(() => ({ eq }));
    from = vi.fn(() => ({ select }));
    TestBed.configureTestingModule({
      providers: [AppNotificacaoService, { provide: SupabaseService, useValue: { client: { rpc, from } } }],
    });
    return TestBed.inject(AppNotificacaoService);
  }

  afterEach(() => TestBed.resetTestingModule());

  it('conta as não lidas no banco, não só as 20 carregadas', async () => {
    const s = criar({ count: 128, error: null });
    await s.carregar();
    expect(rpc).toHaveBeenCalledWith('buscar_notificacoes', { p_limit: 20 });
    expect(from).toHaveBeenCalledWith('notificacoes');
    expect(select).toHaveBeenCalledWith('id', { count: 'exact', head: true });
    expect(eq).toHaveBeenCalledWith('lida', false);
    expect(s.naoLidas()).toBe(128);
  });

  it('marcar uma lida desconta do total; marcar todas zera', async () => {
    const s = criar({ count: 128, error: null });
    await s.carregar();
    await s.marcarLida('b'); // já estava lida: não desconta
    expect(s.naoLidas()).toBe(128);
    await s.marcarLida('a');
    expect(s.naoLidas()).toBe(127);
    await s.marcarTodasLidas();
    expect(s.naoLidas()).toBe(0);
  });

  it('sem a contagem, cai para as não lidas da lista', async () => {
    const s = criar({ count: null, error: { message: 'falhou' } });
    await s.carregar();
    expect(s.naoLidas()).toBe(1);
  });
});
