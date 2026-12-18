import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { MaterialCategoria } from '../../../core/models/material';

export interface ContagemPeriodo {
  periodo: number;
  total: number;
}

/** Cartão de categoria no padrão 2027.1: total em número grande, períodos em pílulas e "Abrir". */
@Component({
  selector: 'app-material-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-w-0' },
  template: `
    <button
      type="button"
      class="mc bm-press [--press-scale:0.985]"
      [class.mc--largo]="largo()"
      [style.background]="categoria().gradiente"
      (click)="abrir.emit(categoria())"
    >
      <span class="mc-num">{{ total() }}</span>
      <span class="mc-corpo">
        <span class="mc-titulo">{{ categoria().titulo }}</span>
        @if (categoria().descricao) {
          <span class="mc-desc">{{ categoria().descricao }}</span>
        }
        @if (porPeriodo().length) {
          <span class="mc-pills">
            @for (p of porPeriodo(); track p.periodo) {
              <span>{{ p.periodo }}º período · {{ p.total }}</span>
            }
          </span>
        }
      </span>
      <span class="mc-bt">Abrir →</span>
    </button>
  `,
  styles: `
    .mc {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 0.25rem;
      width: 100%;
      height: 100%;
      padding: 1.25rem 1.375rem;
      border-radius: 1.5rem;
      color: #fff;
      text-align: left;
      box-shadow: 0 18px 32px -24px rgb(10 16 51 / 0.45);
    }
    .mc:focus-visible { outline: 3px solid var(--color-primary); outline-offset: 3px; }
    .mc-num { font-family: Gabarito, 'Hanken Grotesk', sans-serif; font-size: 2.75rem; font-weight: 800; line-height: 1; margin-bottom: 0.375rem; font-variant-numeric: tabular-nums; }
    .mc-corpo { display: flex; flex-direction: column; gap: 0.125rem; min-width: 0; }
    .mc-titulo { font-family: Gabarito, 'Hanken Grotesk', sans-serif; font-size: 1.125rem; font-weight: 700; }
    .mc-desc { font-size: 0.8125rem; opacity: 0.9; }
    .mc-pills { display: flex; flex-wrap: wrap; gap: 0.375rem; margin-top: 0.5rem; }
    .mc-pills > span { font-size: 0.75rem; font-weight: 700; padding: 0.3rem 0.7rem; border-radius: 999px; background: rgb(255 255 255 / 0.18); white-space: nowrap; }
    .mc-bt { margin-top: 0.875rem; padding: 0.55rem 1rem; border-radius: 999px; background: #fff; color: #1e3a9f; font-size: 0.8125rem; font-weight: 700; white-space: nowrap; }
    /* Uma categoria só: faixa larga, número à esquerda e botão à direita. */
    @media (min-width: 768px) {
      .mc--largo { flex-direction: row; align-items: center; gap: 1.5rem; padding: 1.5rem 1.625rem; }
      .mc--largo .mc-num { font-size: 4rem; margin: 0; }
      .mc--largo .mc-corpo { flex: 1; }
      .mc--largo .mc-titulo { font-size: 1.375rem; }
      .mc--largo .mc-desc { font-size: 0.875rem; }
      .mc--largo .mc-bt { margin: 0; padding: 0.7rem 1.25rem; font-size: 0.875rem; }
    }
  `,
})
export class MaterialCardComponent {
  readonly categoria = input.required<MaterialCategoria>();
  readonly total = input(0);
  readonly porPeriodo = input<ContagemPeriodo[]>([]);
  /** true quando é a única categoria: ocupa a linha toda. */
  readonly largo = input(false);
  readonly abrir = output<MaterialCategoria>();
}
