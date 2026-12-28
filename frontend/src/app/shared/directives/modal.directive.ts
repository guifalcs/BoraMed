import {
  Directive,
  ElementRef,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  booleanAttribute,
  inject,
  input,
  output,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ModalService } from '../../core/services/modal.service';

/**
 * Obrigatória em todo modal, sheet e gaveta: põe o elemento do `@if` na pilha
 * do `ModalService`, que garante um modal na tela por vez.
 *
 * Fechar com Esc é pelo `(modalEsc)`, nunca com listener próprio no document
 * (que fecharia também o modal coberto).
 */
@Directive({ selector: '[appModal]' })
export class ModalDirective implements OnInit, OnDestroy {
  /** Modal que se abre sozinho (aviso, pesquisa, tour). */
  readonly modalAutomatico = input(false, { transform: booleanAttribute });
  readonly modalEsc = output<void>();

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly modais = inject(ModalService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  ngOnInit(): void {
    if (!this.isBrowser) return;
    this.modais.abrir(this.el, {
      automatico: this.modalAutomatico(),
      // `<dialog>` nativo recebe o Esc do navegador, pelo evento `cancel`.
      aoEsc: this.el instanceof HTMLDialogElement ? undefined : () => this.modalEsc.emit(),
    });
  }

  ngOnDestroy(): void {
    if (this.isBrowser) this.modais.fechar(this.el);
  }
}
