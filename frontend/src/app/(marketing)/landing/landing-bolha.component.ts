import { ChangeDetectionStrategy, Component, ViewEncapsulation, input } from '@angular/core';

export type EstadoBolha = 'parada' | 'lendo' | 'nota';

/**
 * A marca da Aurora na landing: a bolha preenchida do cartão-resposta, com
 * olhos. Tamanho em `--s`, cor em `--m`, cor dos olhos em `--o` (herdados de
 * quem a usa); os olhos seguem o ponteiro por `--ex`/`--ey` (LandingVida).
 * O estilo fica em landing-hero.css, junto do resto da página.
 */
@Component({
  selector: 'app-landing-bolha',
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
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingBolhaComponent {
  readonly estado = input<EstadoBolha>('parada');
}
