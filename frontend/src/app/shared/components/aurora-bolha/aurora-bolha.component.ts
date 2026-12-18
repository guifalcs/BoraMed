import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  inject,
  input,
} from '@angular/core';

export type EstadoBolha = 'parada' | 'lendo' | 'nota';

/** Quanto os olhos se deslocam (-1 a 1 em cada eixo) para olhar um ponto a partir do centro da bolha. */
export function olharPara(dx: number, dy: number): { ex: number; ey: number } {
  const d = Math.hypot(dx, dy) || 1;
  const f = Math.min(1, d / 160);
  return { ex: (dx / d) * f, ey: (dy / d) * f };
}

/**
 * A marca da Aurora em todo o produto: a bolha preenchida do cartão-resposta,
 * com olhos. Tamanho em `--s`, cor em `--m`, cor dos olhos em `--o` (herdados
 * de quem a usa). Os olhos seguem o ponteiro por `--ex`/`--ey`: na landing quem
 * escreve é o LandingVida; fora dela, ligue `segue`.
 */
@Component({
  selector: 'app-aurora-bolha',
  standalone: true,
  host: { class: 'au', role: 'img', 'aria-label': 'Aurora', '[attr.data-e]': 'estado()' },
  template: `<svg viewBox="0 0 48 48">
    <circle
      class="anel"
      cx="24"
      cy="24"
      r="22"
      pathLength="96"
      fill="none"
      stroke="currentColor"
      stroke-width="2.6"
    />
    <g class="corpo">
      <circle cx="24" cy="24" r="17.4" fill="currentColor" />
      <g class="olhar">
        <g class="olhos" fill="var(--o, #fff)">
          <rect class="olho" x="16" y="17.5" width="5" height="11" rx="2.5" />
          <rect class="olho" x="27" y="17.5" width="5" height="11" rx="2.5" />
        </g>
        <g
          class="feliz"
          fill="none"
          stroke="var(--o, #fff)"
          stroke-width="3.2"
          stroke-linecap="round"
        >
          <path d="M15 26.4q3.4-8 6.8 0" />
          <path d="M26.2 26.4q3.4-8 6.8 0" />
        </g>
      </g>
    </g>
  </svg>`,
  styleUrl: './aurora-bolha.component.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuroraBolhaComponent {
  readonly estado = input<EstadoBolha>('parada');
  /** Os olhos acompanham o ponteiro (para usos fora da landing). */
  readonly segue = input(false);

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const doc = inject(DOCUMENT);
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      if (!this.segue()) return;
      const win = doc.defaultView;
      if (!win) return;
      let quadro = 0;
      // Ouvinte direto (fora do Angular): mexer o ponteiro não agenda detecção de mudanças.
      const mover = (e: PointerEvent) => {
        quadro ||= win.requestAnimationFrame(() => {
          quadro = 0;
          const r = el.getBoundingClientRect();
          if (!r.width || r.bottom < 0 || r.top > win.innerHeight) return;
          const { ex, ey } = olharPara(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
          el.style.setProperty('--ex', ex.toFixed(2));
          el.style.setProperty('--ey', ey.toFixed(2));
        });
      };
      doc.addEventListener('pointermove', mover, { passive: true });
      destroy.onDestroy(() => {
        doc.removeEventListener('pointermove', mover);
        win.cancelAnimationFrame(quadro);
      });
    });
  }
}
