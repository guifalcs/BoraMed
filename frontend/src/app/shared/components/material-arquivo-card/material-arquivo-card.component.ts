import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { partesDoTitulo } from '../../../core/utils/material-titulo.util';
import type { MaterialArquivo } from '../../../core/models/material';

/** Um resumo na lista: número em destaque (quando o título segue "SIGLA N · …"), título inteiro, descrição e "Ler". */
@Component({
  selector: 'app-material-arquivo-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-w-0' },
  template: `
    <button type="button" class="ma bm-press [--press-scale:0.985]" (click)="abrir.emit(arquivo())">
      @if (partes().numero) {
        <span class="ma-num" aria-hidden="true"><small>{{ partes().sigla }}</small><b>{{ partes().numero }}</b></span>
      }
      <span class="ma-corpo">
        @if (categoria()) {
          <span class="ma-tag">{{ categoria() }}</span>
        }
        <span class="ma-titulo">
          @if (partes().numero) {
            <span class="sr-only">{{ partes().sigla }} {{ partes().numero }}: </span>
          }
          {{ partes().titulo }}
        </span>
        @if (arquivo().descricao) {
          <span class="ma-desc">{{ arquivo().descricao }}</span>
        }
      </span>
      <span class="ma-ler" aria-hidden="true">Ler →</span>
    </button>
  `,
  styles: `
    .ma {
      display: flex;
      align-items: flex-start;
      gap: 1rem;
      width: 100%;
      height: 100%;
      padding: 1.125rem 1.25rem;
      border-radius: 1.5rem;
      background: var(--color-surface);
      text-align: left;
      box-shadow: 0 0 0 1px rgb(10 16 51 / 0.05), 0 18px 32px -24px rgb(10 16 51 / 0.28);
    }
    .ma:focus-visible { outline: 3px solid var(--color-primary); outline-offset: 3px; }
    .ma-num { flex: none; width: 3.25rem; display: flex; flex-direction: column; align-items: center; }
    .ma-num small { font-size: 0.6875rem; font-weight: 700; color: var(--color-text-muted); letter-spacing: 0.02em; }
    .ma-num b {
      font-family: Gabarito, 'Hanken Grotesk', sans-serif; font-size: 1.875rem; font-weight: 800; line-height: 1; white-space: nowrap;
      background: linear-gradient(135deg, #2f6bff, #9b5cff); -webkit-background-clip: text; background-clip: text; color: transparent;
    }
    .ma-corpo { display: flex; flex-direction: column; flex: 1; min-width: 0; }
    .ma-tag { align-self: flex-start; margin-bottom: 0.3rem; padding: 0.1rem 0.55rem; border-radius: 999px; background: var(--color-surface-2); color: var(--color-text-muted); font-size: 0.6875rem; font-weight: 700; }
    .ma-titulo { font-family: Gabarito, 'Hanken Grotesk', sans-serif; font-size: 0.96875rem; font-weight: 700; line-height: 1.3; color: var(--color-text); }
    .ma-desc {
      margin-top: 0.3rem; font-size: 0.8125rem; line-height: 1.45; color: var(--color-text-muted);
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
    }
    .ma-ler { flex: none; align-self: center; padding-left: 0.375rem; font-size: 0.8125rem; font-weight: 700; color: var(--color-action); white-space: nowrap; }
    @media (max-width: 639px) {
      .ma { padding: 1rem; gap: 0.75rem; }
      .ma-num { width: 2.75rem; }
      .ma-ler { display: none; }
    }
  `,
})
export class MaterialArquivoCardComponent {
  readonly arquivo = input.required<MaterialArquivo>();
  /** Nome da categoria em selo; só quando a lista mistura categorias. */
  readonly categoria = input<string | null>(null);
  readonly abrir = output<MaterialArquivo>();

  protected readonly partes = computed(() => partesDoTitulo(this.arquivo().titulo));
}
