import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, computed, inject, input, signal, DestroyRef } from '@angular/core';
import { corDaNota, graficoNotas } from './grafico-notas';

export interface PontoEvolucao {
  data: string;
  nota: number;
}

const DIA_MES = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' });
let proximoId = 0;

/**
 * Linha das notas: degradê azul para roxo, ponto na cor da nota, eixo de 0 a 100%.
 * Desenha no tamanho real da caixa (quem usa define a altura por classe), então o
 * texto nunca encolhe nem estica: caixa menor = gráfico menor, mesma letra.
 */
@Component({
  selector: 'app-evolucao-nota-chart',
  standalone: true,
  templateUrl: './evolucao-nota-chart.component.html',
  styles: `
    :host { display: block; position: relative; }
    svg { position: absolute; inset: 0; }
    .linha { stroke-dasharray: 1; animation: linha-desenha 900ms var(--ease-out) both; }
    @keyframes linha-desenha { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @media (prefers-reduced-motion: reduce) { .linha { animation: none; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EvolucaoNotaChartComponent {
  pontos = input.required<PontoEvolucao[]>();

  protected readonly id = `nota-${proximoId++}`;
  protected readonly corDaNota = corDaNota;
  protected readonly inteiro = Math.round;
  /** Tamanho medido da caixa; `null` até a primeira medida (servidor e primeiro quadro). */
  protected readonly caixa = signal<{ largura: number; altura: number } | null>(null);

  private readonly itens = computed(() =>
    [...this.pontos()]
      .sort((a, b) => a.data.localeCompare(b.data))
      .map((p) => ({ nota: p.nota, rotulo: DIA_MES.format(new Date(p.data)) })),
  );
  protected readonly grafico = computed(() => {
    const c = this.caixa();
    return c ? graficoNotas(this.itens(), c.largura, c.altura) : null;
  });
  /** Com pontos demais para a largura, só um a cada `passo` leva rótulo. */
  protected readonly passo = computed(() => Math.ceil(this.itens().length / Math.max(2, Math.floor((this.caixa()?.largura ?? 760) / 56))));

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const medir = () => {
        const { width, height } = el.getBoundingClientRect();
        // Sem layout (testes) ou caixa ainda sem altura: usa um quadro padrão.
        this.caixa.set({ largura: Math.round(width) || 760, altura: Math.round(height) || 300 });
      };
      medir();
      if (typeof ResizeObserver === 'undefined') return;
      const obs = new ResizeObserver(medir);
      obs.observe(el);
      destroyRef.onDestroy(() => obs.disconnect());
    });
  }
}
