import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';

interface ModalAberto {
  el: HTMLElement;
  aoEsc?: () => void;
  /** Onde estava o foco quando outro modal entrou na frente. */
  foco?: HTMLElement;
}

const COBERTO = 'bm-modal-coberto';

/**
 * Pilha única de modais: só o do topo aparece. Quem é coberto sai de cena
 * inteiro (card e fundo escuro), sem perder o que foi digitado, e volta quando
 * o de cima fecha. É a regra da Apple para sheets: fechar a primeira antes de
 * mostrar a segunda e, se preciso, trazer a primeira de volta.
 *
 * Também é o único dono do Esc: um toque fecha só o modal do topo.
 */
@Injectable({ providedIn: 'root' })
export class ModalService {
  private readonly doc = inject(DOCUMENT);
  private readonly pilha: ModalAberto[] = [];

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    this.doc.addEventListener('keydown', (evento) => {
      // `defaultPrevented`: um select aberto dentro do modal já usou o Esc.
      if (evento.key !== 'Escape' || evento.defaultPrevented) return;
      const aoEsc = this.pilha.at(-1)?.aoEsc;
      if (!aoEsc) return;
      evento.preventDefault();
      aoEsc();
    });
  }

  get aberto(): boolean {
    return this.pilha.length > 0;
  }

  /** `automatico`: aberto pelo sistema, não por um toque. Espera atrás do que a pessoa já abriu. */
  abrir(el: HTMLElement, opcoes: { aoEsc?: () => void; automatico?: boolean } = {}): void {
    const novo: ModalAberto = { el, aoEsc: opcoes.aoEsc };
    const topo = this.pilha.at(-1);
    if (topo && opcoes.automatico) {
      this.pilha.unshift(novo);
      this.cobrir(novo);
      return;
    }
    if (topo) this.cobrir(topo);
    this.pilha.push(novo);
  }

  fechar(el: HTMLElement): void {
    const i = this.pilha.findIndex((m) => m.el === el);
    if (i < 0) return;
    const eraTopo = i === this.pilha.length - 1;
    this.pilha.splice(i, 1);
    // Diálogo que vive sempre no DOM (tutorial) pode ter sido fechado já coberto.
    this.revelar(el);
    const topo = this.pilha.at(-1);
    if (eraTopo && topo) this.descobrir(topo);
  }

  private cobrir(modal: ModalAberto): void {
    const ativo = this.doc.activeElement as HTMLElement | null;
    modal.foco = ativo && modal.el.contains(ativo) ? ativo : undefined;
    modal.el.classList.add(COBERTO);
    modal.el.inert = true;
    // `<dialog>` aberto com showModal() deixa o resto da página inerte,
    // inclusive o modal que está entrando.
    if (modal.el instanceof HTMLDialogElement) modal.el.close();
  }

  private descobrir(modal: ModalAberto): void {
    this.revelar(modal.el);
    if (modal.el instanceof HTMLDialogElement) modal.el.showModal();
    modal.foco?.focus();
  }

  private revelar(el: HTMLElement): void {
    el.classList.remove(COBERTO);
    el.inert = false;
  }
}
