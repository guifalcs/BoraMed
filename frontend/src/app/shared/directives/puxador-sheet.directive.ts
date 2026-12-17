import { Directive, ElementRef, PLATFORM_ID, inject, output } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

/** Abaixo disto o card é sheet (sobe de baixo); acima, modal centrado. */
const MQ_SHEET = '(max-width: 639px)';

/**
 * Onde o card pararia se o dedo soltasse e o movimento seguisse por inércia
 * (função de projeção do iOS, WWDC 2018 "Designing Fluid Interfaces").
 * `velocidade` em px/s; 0,998 = a desaceleração da rolagem normal do iOS. Com
 * 0,99 um peteleco de ~1.200 px/s não fechava o sheet.
 */
export function projetar(velocidade: number, desaceleracao = 0.998): number {
  return ((velocidade / 1000) * desaceleracao) / (1 - desaceleracao);
}

/** Fecha se o ponto projetado passar da metade da altura do card. */
export function deveFechar(deslocamento: number, velocidade: number, altura: number): boolean {
  return deslocamento + projetar(velocidade) > altura / 2;
}

/** Resistência ao puxar para cima, além do topo: segue cada vez menos o dedo. */
function elastico(excesso: number, dimensao: number, k = 0.55): number {
  return (excesso * dimensao * k) / (dimensao + k * Math.abs(excesso));
}

/**
 * Alça de arrastar de um sheet (`.bm-sheet-card`) no celular: o card segue o
 * dedo 1:1, o fundo clareia junto e, ao soltar, ou fecha (emite `puxou`, e o
 * `animate.leave` do modal continua a descida de onde o card está) ou volta.
 *
 * ```html
 * <div class="bm-puxador" appPuxadorSheet (puxou)="fechar()"></div>
 * ```
 *
 * A alça é a única área com `touch-action: none`: o conteúdo do sheet continua
 * rolando normalmente.
 */
@Directive({
  selector: '[appPuxadorSheet]',
  host: {
    'aria-hidden': 'true',
    '(pointerdown)': 'inicio($event)',
    '(pointermove)': 'mover($event)',
    '(pointerup)': 'soltar($event)',
    '(pointercancel)': 'voltar()',
  },
})
export class PuxadorSheetDirective {
  readonly puxou = output<void>();

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private card: HTMLElement | null = null;
  private fundo: HTMLElement | null = null;
  private y0 = 0;
  private dy = 0;
  private amostras: { y: number; t: number }[] = [];

  protected inicio(e: PointerEvent): void {
    if (!this.isBrowser || !matchMedia(MQ_SHEET).matches) return;
    this.card = this.el.closest<HTMLElement>('.bm-sheet-card');
    if (!this.card) return;
    this.fundo = this.card.closest<HTMLElement>('.bm-modal');
    this.el.setPointerCapture(e.pointerId);
    this.y0 = e.clientY;
    this.dy = 0;
    this.amostras = [{ y: e.clientY, t: e.timeStamp }];
    this.card.style.transition = 'none';
    if (this.fundo) this.fundo.style.transition = 'none';
  }

  protected mover(e: PointerEvent): void {
    if (!this.card) return;
    const bruto = e.clientY - this.y0;
    this.dy = bruto >= 0 ? bruto : elastico(bruto, this.card.offsetHeight);
    this.card.style.translate = `0 ${this.dy}px`;
    if (this.fundo) {
      this.fundo.style.opacity = String(1 - Math.min(1, Math.max(0, this.dy) / this.card.offsetHeight) * 0.6);
    }
    this.amostras.push({ y: e.clientY, t: e.timeStamp });
    if (this.amostras.length > 6) this.amostras.shift();
  }

  protected soltar(e: PointerEvent): void {
    if (!this.card) return;
    // Velocidade dos últimos ~100ms, não do gesto inteiro: o que vale é o fim.
    const recentes = this.amostras.filter((a) => e.timeStamp - a.t < 100);
    const a = recentes[0] ?? this.amostras[0];
    const dt = e.timeStamp - a.t;
    const velocidade = dt > 0 ? ((e.clientY - a.y) / dt) * 1000 : 0;

    if (this.dy > 0 && deveFechar(this.dy, velocidade, this.card.offsetHeight)) {
      // Limpa o inline: a transição de saída do modal parte da posição atual.
      this.limpar();
      this.puxou.emit();
      return;
    }
    this.voltar();
  }

  protected voltar(): void {
    if (!this.card) return;
    this.card.style.transition = 'translate 320ms var(--ease-drawer)';
    if (this.fundo) this.fundo.style.transition = 'opacity 320ms var(--ease-drawer)';
    this.card.style.translate = '';
    if (this.fundo) this.fundo.style.opacity = '';
    const card = this.card;
    const fundo = this.fundo;
    card.addEventListener(
      'transitionend',
      () => {
        card.style.transition = '';
        if (fundo) fundo.style.transition = '';
      },
      { once: true },
    );
    this.card = null;
    this.fundo = null;
  }

  private limpar(): void {
    if (!this.card) return;
    this.card.style.transition = '';
    this.card.style.translate = '';
    if (this.fundo) {
      this.fundo.style.transition = '';
      this.fundo.style.opacity = '';
    }
    this.card = null;
    this.fundo = null;
  }
}
