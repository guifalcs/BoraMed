import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppNotificacaoService } from './app-notification.service';
import { AuthService } from './auth.service';
import { SupabaseService } from './supabase.service';

const notif = (id: string, lida: boolean) => ({ id, lida, lida_em: null, titulo: id });

describe('AppNotificacaoService', () => {
  let rpc: ReturnType<typeof vi.fn>;
  let select: ReturnType<typeof vi.fn>;
  let eq: ReturnType<typeof vi.fn>;
  let from: ReturnType<typeof vi.fn>;

  function criar(contagem: { count: number | null; error: unknown }, impersonando = false): AppNotificacaoService {
    rpc = vi.fn().mockResolvedValue({ data: [notif('a', false), notif('b', true)], error: null });
    eq = vi.fn().mockResolvedValue(contagem);
    select = vi.fn(() => ({ eq }));
    from = vi.fn(() => ({ select }));
    TestBed.configureTestingModule({
      providers: [
        AppNotificacaoService,
        { provide: SupabaseService, useValue: { client: { rpc, from } } },
        { provide: AuthService, useValue: { impersonando: () => (impersonando ? { adminName: 'A', targetName: 'B' } : null) } },
      ],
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

  it('marcar todas zera o total e a lista', async () => {
    const s = criar({ count: 128, error: null });
    await s.carregar();
    await s.marcarTodasLidas();
    expect(rpc).toHaveBeenLastCalledWith('marcar_todas_notificacoes_lidas');
    expect(s.naoLidas()).toBe(0);
    expect(s.notificacoes().every((n) => n.lida)).toBe(true);
  });

  it('se o banco falhar, as não lidas continuam', async () => {
    const s = criar({ count: 128, error: null });
    await s.carregar();
    rpc.mockResolvedValue({ data: null, error: { message: 'falhou' } });
    await s.marcarTodasLidas();
    expect(s.naoLidas()).toBe(128);
  });

  it('não marca como lida quando nada está pendente ou o suporte está na conta do aluno', async () => {
    const semNada = criar({ count: 0, error: null });
    await semNada.carregar();
    await semNada.marcarTodasLidas();
    expect(rpc).not.toHaveBeenCalledWith('marcar_todas_notificacoes_lidas');

    TestBed.resetTestingModule();
    const suporte = criar({ count: 3, error: null }, true);
    await suporte.carregar();
    await suporte.marcarTodasLidas();
    expect(rpc).not.toHaveBeenCalledWith('marcar_todas_notificacoes_lidas');
    expect(suporte.naoLidas()).toBe(3);
  });

  it('registra o clique, menos quando é o suporte na conta do aluno', async () => {
    await criar({ count: 0, error: null }).registrarClique('a');
    expect(rpc).toHaveBeenCalledWith('registrar_clique_notificacao', { p_id: 'a' });
    TestBed.resetTestingModule();
    await criar({ count: 0, error: null }, true).registrarClique('a');
    expect(rpc).not.toHaveBeenCalled();
  });

  it('sem a contagem, cai para as não lidas da lista', async () => {
    const s = criar({ count: null, error: { message: 'falhou' } });
    await s.carregar();
    expect(s.naoLidas()).toBe(1);
  });
});
