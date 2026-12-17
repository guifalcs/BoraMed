import { Directive, ElementRef, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

/** Partes que animam por dentro do painel (o card do modal/sheet). */
const PARTES = '.bm-sheet-card, .bm-modal-card';
const PROPS = ['opacity', 'scale', 'translate'] as const;

/**
 * Reabrir no meio do fechamento continua de onde o painel está.
 *
 * `@if` + `animate.leave` destrói e recria: o painel novo nasceria do
 * `@starting-style` (invisível, fora da tela) enquanto o velho ainda sai, e o
 * olho vê um piscar ou um recomeço da borda. O novo é construído antes de o
 * velho sair do DOM; aqui ele copia os valores em voo do velho (fundo e
 * card), o velho some, e a transição normal leva o novo até o fim.
 *
 * Pega pela classe: basta importar no componente que usa `.bm-popover`,
 * `.bm-modal` ou `.bm-gaveta` com `animate.leave`.
 */
@Directive({ selector: '.bm-popover, .bm-modal, .bm-gaveta' })
export class RetomaSaidaDirective implements OnInit {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private velho: HTMLElement | null = null;
  /** Valores em voo do velho: [0] o painel, depois as partes, na ordem. */
  private valores: CSSStyleDeclaration[] = [];

  constructor() {
    // No construtor o novo ainda não está no DOM, mas o velho ainda está: num
    // `@if` de um elemento só, o Angular remove o velho ao inserir o novo.
    if (!this.isBrowser) return;
    const tipo = ['bm-popover', 'bm-modal', 'bm-gaveta'].find((c) => this.el.classList.contains(c));
    // Aqui só há as classes estáticas: o velho é o que está saindo e tem todas.
    const classes = [...this.el.classList];
    this.velho =
      [...document.querySelectorAll<HTMLElement>(`.${tipo}-sai`)].find((e) =>
        e !== this.el && classes.every((c) => e.classList.contains(c)),
      ) ?? null;
    if (!this.velho) return;
    this.valores = [this.velho, ...this.velho.querySelectorAll<HTMLElement>(PARTES)].map((e) => {
      const cs = getComputedStyle(e);
      const copia = document.createElement('i').style;
      for (const prop of PROPS) copia.setProperty(prop, cs.getPropertyValue(prop));
      return copia;
    });
  }

  ngOnInit(): void {
    if (!this.velho) return;
    const novos = [this.el, ...this.el.querySelectorAll<HTMLElement>(PARTES)].slice(0, this.valores.length);
    novos.forEach((e, i) => {
      e.style.transition = 'none';
      for (const prop of PROPS) e.style.setProperty(prop, this.valores[i].getPropertyValue(prop));
    });
    this.velho.style.visibility = 'hidden';

    // Já no DOM: calcula um estilo com os valores copiados e solta, para a
    // transição do CSS partir deles até o estado aberto.
    requestAnimationFrame(() => {
      for (const e of novos) {
        getComputedStyle(e).opacity;
        e.style.removeProperty('transition');
        for (const prop of PROPS) e.style.removeProperty(prop);
      }
    });
  }
}
