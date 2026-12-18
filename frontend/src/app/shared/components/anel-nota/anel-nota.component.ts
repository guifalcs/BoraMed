import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { corDaNota } from '../evolucao-nota-chart/grafico-notas';

const RAIO = 41;
const CIRCUNFERENCIA = 2 * Math.PI * RAIO;
let proximoId = 0;

/**
 * Anel de porcentagem. Por padrão pinta na cor da nota (verde, laranja, vermelho);
 * com `marca` usa o degradê azul para roxo (progresso que não é nota, como o nível).
 */
@Component({
  selector: 'app-anel-nota',
  standalone: true,
  template: `
    <svg viewBox="0 0 100 100" class="absolute inset-0 -rotate-90" aria-hidden="true">
      <defs>
        <linearGradient [attr.id]="id" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f6bff" /><stop offset="1" stop-color="#9b5cff" /></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="41" fill="none" stroke="var(--color-surface-2)" stroke-width="10" />
      @if (valor() !== null) {
        <circle cx="50" cy="50" r="41" fill="none" [attr.stroke]="traco()" stroke-width="10" stroke-linecap="round" [attr.stroke-dasharray]="CIRCUNFERENCIA" [attr.stroke-dashoffset]="resto()" />
      }
    </svg>
    <span class="relative font-display font-bold leading-none text-[var(--color-text)]" style="font-variant-numeric: tabular-nums; font-size: calc(var(--anel) * 0.23)">{{ rotulo() }}</span>
  `,
  host: {
    class: 'relative grid shrink-0 place-items-center',
    '[style.--anel]': "tamanho() + 'px'",
    '[style.width.px]': 'tamanho()',
    '[style.height.px]': 'tamanho()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AnelNotaComponent {
  /** De 0 a 100; `null` mostra o anel vazio com um travessão. */
  valor = input.required<number | null>();
  /** Texto do centro; sem ele, mostra o valor inteiro com %. */
  texto = input<string | null>(null);
  tamanho = input(80);
  marca = input(false);
  /** Cor fixa do traço, para progresso que não é nota (situação de uma dimensão, por exemplo). */
  cor = input<string | null>(null);

  protected readonly id = `anel-${proximoId++}`;
  protected readonly CIRCUNFERENCIA = CIRCUNFERENCIA;
  protected readonly rotulo = computed(() => this.texto() ?? (this.valor() === null ? '—' : `${Math.round(this.valor() as number)}%`));
  protected readonly traco = computed(() => (this.marca() ? `url(#${this.id})` : (this.cor() ?? corDaNota(this.valor() ?? 0))));
  protected readonly resto = computed(() => CIRCUNFERENCIA * (1 - Math.min(100, Math.max(0, this.valor() ?? 0)) / 100));
}
