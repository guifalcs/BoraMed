import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';

export interface ColunaAurora {
  rotulo: string;
  /** De cima para baixo. */
  partes: { valor: number; cor: string }[];
  titulo: string;
  linhas: { cor: string; valor: string; nome: string }[];
}

/** Colunas empilhadas do painel da Aurora, com o detalhe ao passar o mouse ou focar. */
@Component({
  selector: 'app-aurora-colunas',
  standalone: true,
  template: `
    <div class="eixo" aria-hidden="true">
      @for (m of marcas(); track m) { <span [style.bottom.%]="(m / topo()) * 100">{{ formato()(m) }}</span> }
    </div>
    <div class="area">
      @for (m of marcas(); track m) { <hr [style.bottom.%]="(m / topo()) * 100" /> }
      <div class="cols">
        @for (c of colunas(); track c.rotulo + $index) {
          <button type="button" [attr.aria-label]="descricao(c)" (pointerenter)="mostrar($event, c)" (focus)="mostrar($event, c)" (pointerleave)="dica.set(null)" (blur)="dica.set(null)">
            @for (p of c.partes; track $index) {
              @if (p.valor) { <i [style.height.%]="max(0.8, (p.valor / topo()) * 100)" [style.background]="p.cor"></i> }
            }
          </button>
        }
      </div>
    </div>
    <div class="datas" aria-hidden="true">
      @for (c of colunas(); track c.rotulo + $index) { <span>{{ $index % cada() ? '' : c.rotulo }}</span> }
    </div>
    @if (dica(); as d) {
      <div class="dica" [style.left.px]="d.x" [style.top.px]="d.y">
        {{ d.coluna.titulo }}
        @for (l of d.coluna.linhas; track l.nome) {
          <p><i [style.background]="l.cor"></i><b>{{ l.valor }}</b> {{ l.nome }}</p>
        }
      </div>
    }
  `,
  styles: `
    :host { display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 0.625rem; font-size: 0.75rem; color: #64748b; }
    .eixo, .area { position: relative; height: 220px; }
    .eixo { min-width: 3.25rem; }
    .eixo span { position: absolute; right: 0; transform: translateY(50%); font-variant-numeric: tabular-nums; white-space: nowrap; }
    hr { position: absolute; inset-inline: 0; margin: 0; border: 0; border-top: 1px solid #eef1f6; }
    .cols { position: absolute; inset: 0; display: flex; }
    button { flex: 1 1 0; min-width: 0; height: 100%; padding: 0; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 2px; border-radius: 4px; cursor: default; }
    button:hover, button:focus-visible { background: rgb(100 116 139 / 0.09); }
    button i { display: block; flex: none; width: min(24px, 72%); }
    button i:first-child { border-radius: 4px 4px 0 0; }
    .datas { grid-column: 2; display: flex; margin-top: 0.375rem; }
    .datas span { flex: 1 1 0; min-width: 0; display: flex; justify-content: center; white-space: nowrap; }
    .dica { position: fixed; z-index: 60; width: max-content; max-width: 16rem; padding: 0.5rem 0.75rem; border-radius: 8px; background: #0f172a; color: #cbd5e1; line-height: 1.6; pointer-events: none; }
    .dica i { display: inline-block; width: 12px; height: 3px; margin-right: 0.375rem; vertical-align: middle; border-radius: 3px; }
    .dica b { font-weight: 600; color: #fff; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuroraColunasComponent {
  readonly colunas = input.required<ColunaAurora[]>();
  readonly topo = input.required<number>();
  readonly passo = input.required<number>();
  readonly formato = input.required<(v: number) => string>();
  /** Datas que cabem embaixo no computador; no celular são 5. */
  readonly rotulos = input(11);

  protected readonly max = Math.max;
  protected readonly dica = signal<{ x: number; y: number; coluna: ColunaAurora } | null>(null);
  protected readonly marcas = computed(() => Array.from({ length: Math.round(this.topo() / this.passo()) + 1 }, (_, k) => k * this.passo()));
  protected readonly cada = computed(() => Math.ceil(this.colunas().length / (innerWidth < 600 ? 5 : this.rotulos())));

  protected descricao(c: ColunaAurora): string {
    return `${c.titulo}: ${c.linhas.map((l) => `${l.nome} ${l.valor}`).join(', ')}`;
  }

  protected mostrar(evento: Event, coluna: ColunaAurora): void {
    const q = (evento.currentTarget as HTMLElement).getBoundingClientRect();
    this.dica.set({ x: Math.max(8, Math.min(innerWidth - 200, q.left + q.width / 2 - 90)), y: Math.max(8, q.top - 8), coluna });
  }
}
