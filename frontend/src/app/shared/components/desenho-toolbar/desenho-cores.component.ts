import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DesenhoService } from '../../../core/services/desenho.service';
import { normalizarCor } from '../../utils/grifo';
import { gerarEspectroGrifo } from '../../utils/grifo-cor';

/** Painel de cor livre do lápis: grade pronta, vermelho/verde/azul e código hex. */
@Component({
  selector: 'app-desenho-cores',
  standalone: true,
  template: `
    <div class="grid grid-cols-10 gap-1.5">
      @for (c of grade; track c) {
        <button
          type="button"
          [class]="classesCor(c)"
          [style.background-color]="c"
          [attr.aria-label]="'Cor ' + c"
          [attr.aria-pressed]="desenho.cor() === c"
          [title]="c"
          (click)="desenho.mudarEstilo({ cor: c })"
        ></button>
      }
    </div>

    @if (desenho.coresUsadas().length) {
      <p class="mb-1.5 mt-3 text-xs font-medium text-[var(--color-text-muted)]">Usadas nesta prova</p>
      <div class="grid grid-cols-10 gap-1.5">
        @for (c of desenho.coresUsadas(); track c) {
          <button
            type="button"
            [class]="classesCor(c)"
            [style.background-color]="c"
            [attr.aria-label]="'Cor usada ' + c"
            [title]="c"
            (click)="desenho.mudarEstilo({ cor: c })"
          ></button>
        }
      </div>
    }

    <div class="mt-3 space-y-1">
      @for (canal of canais(); track canal.nome) {
        <label class="flex items-center gap-2.5 text-xs font-medium text-[var(--color-text-muted)]">
          <span class="w-14">{{ canal.nome }}</span>
          <input
            type="range"
            min="0"
            max="255"
            class="min-w-0 flex-1"
            [value]="canal.valor"
            [style.--trilho]="canal.trilho"
            (input)="mudarCanal($index, $any($event.target).value)"
          />
          <span class="w-7 text-right tabular-nums text-[var(--color-text)]">{{ canal.valor }}</span>
        </label>
      }
    </div>

    <label class="mt-2 flex items-center gap-2.5 text-xs font-medium text-[var(--color-text-muted)]">
      <span class="w-14">Hex</span>
      <!-- 16px: abaixo disso o iPhone dá zoom na página ao focar o campo. -->
      <input
        class="bm-input min-w-0 flex-1 !text-base uppercase tabular-nums"
        maxlength="7"
        autocomplete="off"
        spellcheck="false"
        [value]="desenho.cor()"
        (change)="digitarHex($any($event.target))"
      />
      <span
        class="h-9 w-9 shrink-0 rounded-full ring-1 ring-black/10"
        aria-hidden="true"
        [style.background-color]="desenho.cor()"
      ></span>
    </label>
  `,
  styles: `
    input[type='range'] {
      appearance: none;
      height: 1.75rem;
      background: transparent;
      cursor: pointer;
    }
    input[type='range']::-webkit-slider-runnable-track {
      height: 0.625rem;
      border-radius: 999px;
      background: var(--trilho);
      box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.1);
    }
    input[type='range']::-moz-range-track {
      height: 0.625rem;
      border-radius: 999px;
      background: var(--trilho);
      box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.1);
    }
    input[type='range']::-webkit-slider-thumb {
      appearance: none;
      width: 1.375rem;
      height: 1.375rem;
      margin-top: -0.375rem;
      border-radius: 999px;
      background: #fff;
      box-shadow: 0 0 0 1px rgb(0 0 0 / 0.12), 0 2px 5px rgb(0 0 0 / 0.25);
    }
    input[type='range']::-moz-range-thumb {
      width: 1.375rem;
      height: 1.375rem;
      border: 0;
      border-radius: 999px;
      background: #fff;
      box-shadow: 0 0 0 1px rgb(0 0 0 / 0.12), 0 2px 5px rgb(0 0 0 / 0.25);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DesenhoCoresComponent {
  protected readonly desenho = inject(DesenhoService);

  protected readonly grade = [...gerarEspectroGrifo(), '#000000', '#ffffff'];

  private readonly rgb = computed(() => [1, 3, 5].map((i) => parseInt(this.desenho.cor().slice(i, i + 2), 16)));

  /** O trilho mostra a cor que sai em cada ponta, com os outros dois canais parados. */
  protected readonly canais = computed(() =>
    ['Vermelho', 'Verde', 'Azul'].map((nome, i) => ({
      nome,
      valor: this.rgb()[i],
      trilho: `linear-gradient(to right, ${this.comCanal(i, 0)}, ${this.comCanal(i, 255)})`,
    })),
  );

  protected mudarCanal(canal: number, valor: string): void {
    this.desenho.mudarEstilo({ cor: this.comCanal(canal, Number(valor)) });
  }

  /** Aceita com ou sem `#`; o que não é cor volta para a atual. */
  protected digitarHex(campo: HTMLInputElement): void {
    const cor = normalizarCor(`#${campo.value.trim().replace(/^#/, '')}`);
    if (cor) this.desenho.mudarEstilo({ cor });
    campo.value = this.desenho.cor();
  }

  protected classesCor(cor: string): string {
    const base = 'h-6 w-full rounded-md transition-transform';
    return this.desenho.cor() === cor
      ? `${base} scale-110 ring-2 ring-[var(--color-text)]`
      : `${base} ring-1 ring-black/10 hover:scale-110`;
  }

  private comCanal(canal: number, valor: number): string {
    return `#${this.rgb()
      .map((v, i) => (i === canal ? valor : v).toString(16).padStart(2, '0'))
      .join('')}`;
  }
}
