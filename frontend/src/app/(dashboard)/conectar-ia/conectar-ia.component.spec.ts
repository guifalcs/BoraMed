import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { OAuthGrant } from '@supabase/supabase-js';
import { ConectarIaComponent, quandoRelativo } from './conectar-ia.component';
import { McpAlunoService } from '../../core/services/mcp-aluno.service';
import { NotificationService } from '../../core/services/notification.service';

const grant = (id: string, name: string, grantedAt: string) =>
  ({ client: { id, name }, scopes: [], granted_at: grantedAt }) as unknown as OAuthGrant;

describe('quandoRelativo', () => {
  const agora = new Date(2026, 11, 18, 10, 0, 0);
  it('usa dia de calendário, não blocos de 24h', () => {
    expect(quandoRelativo(new Date(2026, 11, 18, 0, 5).toISOString(), agora)).toBe('Hoje');
    expect(quandoRelativo(new Date(2026, 11, 17, 23, 55).toISOString(), agora)).toBe('Ontem');
    expect(quandoRelativo(new Date(2026, 11, 15, 12).toISOString(), agora)).toBe('Há 3 dias');
  });
});

describe('ConectarIaComponent', () => {
  let fixture: ComponentFixture<ConectarIaComponent>;
  let el: HTMLElement;
  let mcp: { usoHoje: ReturnType<typeof vi.fn>; listarConexoes: ReturnType<typeof vi.fn>; revogar: ReturnType<typeof vi.fn> };
  let toast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
  let clipboard: ReturnType<typeof vi.fn>;

  async function setup(): Promise<void> {
    HTMLDialogElement.prototype.showModal = function (): void {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function (): void {
      this.removeAttribute('open');
    };
    await TestBed.configureTestingModule({
      imports: [ConectarIaComponent],
      providers: [provideRouter([]), { provide: McpAlunoService, useValue: mcp }, { provide: NotificationService, useValue: toast }],
    }).compileComponents();
    fixture = TestBed.createComponent(ConectarIaComponent);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const botao = (texto: string): HTMLButtonElement =>
    Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes(texto)) as HTMLButtonElement;

  beforeEach(() => {
    mcp = {
      usoHoje: vi.fn().mockResolvedValue({ usado: 36, limite: 200 }),
      listarConexoes: vi.fn().mockResolvedValue([grant('c1', 'Claude', new Date().toISOString())]),
      revogar: vi.fn().mockResolvedValue(undefined),
    };
    toast = { success: vi.fn(), error: vi.fn() };
    clipboard = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: clipboard }, configurable: true });
  });

  it('mostra o uso e as conexões reais', async () => {
    await setup();
    expect(el.textContent).toContain('36');
    expect(el.textContent).toContain('de 200');
    expect(el.textContent).toContain('Claude');
    expect(el.textContent).toContain('Autorizado: hoje');
  });

  it('sem conexões mostra o estado vazio', async () => {
    mcp.listarConexoes.mockResolvedValue([]);
    await setup();
    expect(el.textContent).toContain('Nenhuma IA conectada ainda');
  });

  it('falha ao listar mostra mensagem amigável com nova tentativa', async () => {
    mcp.listarConexoes.mockRejectedValue(new Error('x'));
    await setup();
    expect(el.textContent).toContain('Não deu para carregar suas conexões');
    mcp.listarConexoes.mockResolvedValue([]);
    botao('Tentar de novo').click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.textContent).toContain('Nenhuma IA conectada ainda');
  });

  it('revoga depois de confirmar e tira a conexão da lista', async () => {
    await setup();
    botao('Revogar acesso').click();
    fixture.detectChanges();
    const confirmar = Array.from(el.querySelectorAll('dialog button')).find((b) => b.textContent?.includes('Revogar acesso')) as HTMLButtonElement;
    confirmar.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(mcp.revogar).toHaveBeenCalledWith('c1');
    expect(toast.success).toHaveBeenCalled();
    expect(el.textContent).toContain('Nenhuma IA conectada ainda');
  });

  it('erro ao revogar mantém a conexão e avisa', async () => {
    mcp.revogar.mockRejectedValue(new Error('x'));
    await setup();
    botao('Revogar acesso').click();
    fixture.detectChanges();
    (Array.from(el.querySelectorAll('dialog button')).find((b) => b.textContent?.includes('Revogar acesso')) as HTMLButtonElement).click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(toast.error).toHaveBeenCalled();
    expect(el.textContent).toContain('Claude');
  });

  it('copia o pedido (com o endereço) e só o endereço', async () => {
    await setup();
    botao('Copiar pedido').click();
    await fixture.whenStable();
    expect(clipboard).toHaveBeenLastCalledWith(expect.stringContaining('boramed-mcp-aluno'));
    expect(clipboard.mock.calls[0][0]).toContain('servidor MCP remoto');
    botao('Copiar só o endereço').click();
    await fixture.whenStable();
    expect(clipboard).toHaveBeenLastCalledWith('https://gakvktwtdunljojghpff.supabase.co/functions/v1/boramed-mcp-aluno');
  });

  it('não diz "MCP" em texto visível fora do pedido copiável', async () => {
    await setup();
    const clone = el.cloneNode(true) as HTMLElement;
    clone.querySelector('pre')?.remove();
    expect(clone.textContent).not.toMatch(/MCP/);
  });
});
