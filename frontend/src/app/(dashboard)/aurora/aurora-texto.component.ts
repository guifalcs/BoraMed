import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { blocosDaAurora } from '../../core/utils/aurora-texto.util';

/** Texto da Aurora com parágrafos, listas e negrito. */
@Component({
  selector: 'app-aurora-texto',
  standalone: true,
  imports: [NgTemplateOutlet],
  template: `
    <ng-template #linha let-trechos>
      @for (t of trechos; track $index) {@if (t.forte) {<b>{{ t.texto }}</b>} @else {{{ t.texto }}}}
    </ng-template>
    @for (b of blocos(); track $index) {
      @switch (b.tipo) {
        @case ('p') { <p><ng-container [ngTemplateOutlet]="linha" [ngTemplateOutletContext]="{ $implicit: b.linhas[0] }" /></p> }
        @case ('ul') { <ul>@for (l of b.linhas; track $index) { <li><ng-container [ngTemplateOutlet]="linha" [ngTemplateOutletContext]="{ $implicit: l }" /></li> }</ul> }
        @case ('ol') { <ol [attr.start]="b.inicio">@for (l of b.linhas; track $index) { <li><ng-container [ngTemplateOutlet]="linha" [ngTemplateOutletContext]="{ $implicit: l }" /></li> }</ol> }
      }
    }
  `,
  styles: `
    :host { display: block; }
    p, ul, ol { margin-bottom: 0.75rem; }
    :host > :last-child { margin-bottom: 0; }
    ul, ol { padding-left: 1.25rem; }
    ul { list-style: disc; }
    ol { list-style: decimal; }
    li { margin: 0.25rem 0; }
    b { font-weight: 600; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuroraTextoComponent {
  readonly texto = input.required<string>();
  protected readonly blocos = computed(() => blocosDaAurora(this.texto()));
}
