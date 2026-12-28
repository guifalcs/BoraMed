import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppNotificacaoService } from '../../../core/services/app-notification.service';
import type { AppNotificacao } from '../../../core/models/app-notification.types';
import { NotificacoesSinoComponent } from './notificacoes-sino.component';

const notif = (id: string, lida: boolean, dados: AppNotificacao['dados'] = null): AppNotificacao => ({
  id, lida, dados, user_id: 'u', tipo: 'info', titulo: id, mensagem: null, lida_em: null, criado_em: '2026-12-27T12:00:00Z',
});

// Host com a tag real: o "clicou fora" do sino procura por ela no DOM.
@Component({
  imports: [NotificacoesSinoComponent],
  template: '<app-notificacoes-sino />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class HostComponent {}

describe('NotificacoesSinoComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let el: HTMLElement;
  const lista = signal<AppNotificacao[]>([]);
  const naoLidas = signal(0);
  const chamadas: string[] = [];
  const registrarClique = vi.fn().mockResolvedValue(undefined);
  const navigateByUrl = vi.fn().mockResolvedValue(true);

  beforeEach(() => {
    chamadas.length = 0;
    navigateByUrl.mockClear();
    registrarClique.mockClear();
    lista.set([]);
    naoLidas.set(1);
    const servico = {
      registrarClique,
      notificacoes: lista,
      naoLidas,
      carregar: vi.fn(async () => {
        chamadas.push('carregar');
        lista.set([
          notif('nova', false, { link: '/dashboard/materiais', link_label: 'Ver agora' }),
          notif('antiga', true, { link: 'https://chat.whatsapp.com/x' }),
          notif('estranha', true, { link: '//evil.com' }),
        ]);
      }),
      marcarTodasLidas: vi.fn(async () => {
        chamadas.push('marcar');
        lista.update((l) => l.map((n) => ({ ...n, lida: true })));
        naoLidas.set(0);
      }),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: AppNotificacaoService, useValue: servico },
        { provide: Router, useValue: { navigateByUrl } },
      ],
    });
    fixture = TestBed.createComponent(HostComponent);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  afterEach(() => vi.restoreAllMocks());

  const clicarSino = async (): Promise<void> => {
    el.querySelector<HTMLButtonElement>('.sino-btn')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const item = (i: number): HTMLElement => el.querySelectorAll<HTMLElement>('.item')[i];

  it('abrir recarrega e marca como lidas, sem clicar em nenhuma', async () => {
    expect(el.querySelector('.badge')?.textContent).toBe('1');
    await clicarSino();
    expect(chamadas).toEqual(['carregar', 'marcar']);
    expect(el.querySelector('.badge')).toBeNull();
  });

  it('a nova mantém o ponto enquanto o painel está aberto', async () => {
    await clicarSino();
    expect(item(0).querySelector('.dot')).not.toBeNull();
    expect(item(1).querySelector('.dot')).toBeNull();
  });

  it('abre rota interna no app e site https em outra aba; ignora o resto', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    await clicarSino();
    expect(item(0).querySelector('.item-link')?.textContent).toContain('Ver agora');
    expect(item(2).querySelector('.item-link')).toBeNull();
    item(2).click();
    expect(navigateByUrl).not.toHaveBeenCalled();
    expect(registrarClique).not.toHaveBeenCalled();
    item(1).click();
    expect(open).toHaveBeenCalledWith('https://chat.whatsapp.com/x', '_blank', 'noopener');
    expect(registrarClique).toHaveBeenLastCalledWith('antiga');
    await clicarSino();
    item(0).click();
    expect(navigateByUrl).toHaveBeenCalledWith('/dashboard/materiais');
  });
});
