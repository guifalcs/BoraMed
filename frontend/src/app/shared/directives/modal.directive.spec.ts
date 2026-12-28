import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ModalDirective } from './modal.directive';

@Component({
  imports: [ModalDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (folha()) {
      <div id="folha" appModal (modalEsc)="folha.set(false)"><input id="campo" /></div>
    }
    @if (aviso()) {
      <div id="aviso" appModal modalAutomatico (modalEsc)="aviso.set(false)"></div>
    }
    @if (alerta()) {
      <dialog id="alerta" appModal></dialog>
    }
  `,
})
class HostComponent {
  readonly folha = signal(false);
  readonly aviso = signal(false);
  readonly alerta = signal(false);
}

describe('ModalDirective', () => {
  let f: ComponentFixture<HostComponent>;
  const { showModal, close } = HTMLDialogElement.prototype;

  const el = (id: string): HTMLElement => f.nativeElement.querySelector(`#${id}`);
  const naTela = (): string[] =>
    [...f.nativeElement.querySelectorAll('[appModal]')]
      .filter((e: HTMLElement) => !e.classList.contains('bm-modal-coberto'))
      .map((e: HTMLElement) => e.id);
  const abrir = (...nomes: ('folha' | 'aviso' | 'alerta')[]): void => {
    for (const nome of nomes) {
      f.componentInstance[nome].set(true);
      f.detectChanges();
    }
  };
  const esc = (): void => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    f.detectChanges();
  };

  beforeEach(() => {
    // JSDOM não implementa o diálogo modal.
    HTMLDialogElement.prototype.showModal = function (): void {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function (): void {
      this.removeAttribute('open');
    };
    f = TestBed.createComponent(HostComponent);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
  });

  afterEach(() => {
    f.destroy();
    Object.assign(HTMLDialogElement.prototype, { showModal, close });
  });

  it('o segundo modal cobre o primeiro, que volta com o conteúdo e o foco', () => {
    abrir('folha');
    const campo = el('campo') as HTMLInputElement;
    campo.value = 'rascunho';
    campo.focus();

    abrir('alerta');
    expect(naTela()).toEqual(['alerta']);
    expect(el('folha').inert).toBe(true);
    campo.blur(); // o navegador tira o foco de elemento inerte

    f.componentInstance.alerta.set(false);
    f.detectChanges();
    expect(naTela()).toEqual(['folha']);
    expect(el('folha').inert).toBe(false);
    expect(campo.value).toBe('rascunho');
    expect(document.activeElement).toBe(campo);
  });

  it('modal automático espera atrás do que a pessoa abriu', () => {
    abrir('folha', 'aviso');
    expect(naTela()).toEqual(['folha']);

    f.componentInstance.folha.set(false);
    f.detectChanges();
    expect(naTela()).toEqual(['aviso']);
  });

  it('um Esc fecha só o modal do topo', () => {
    abrir('aviso', 'folha');
    esc();
    expect(naTela()).toEqual(['aviso']);
    esc();
    expect(naTela()).toEqual([]);
  });

  it('<dialog> coberto fecha (senão deixa o de cima inerte) e reabre depois', () => {
    abrir('alerta', 'folha');
    expect(el('alerta').hasAttribute('open')).toBe(false);
    expect(naTela()).toEqual(['folha']);
    esc();
    expect(el('alerta').hasAttribute('open')).toBe(true);
    expect(naTela()).toEqual(['alerta']);
  });
});
