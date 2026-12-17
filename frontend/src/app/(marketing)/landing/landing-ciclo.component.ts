import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChildren,
} from '@angular/core';

import { LandingVida } from './landing-vida.service';

/** Notas das oito tentativas do gráfico de evolução (a última é a do treino de exemplo: 70%). */
const NOTAS = [48, 52, 50, 57, 55, 62, 66, 70];
const PONTOS = NOTAS.map(
  (n, i) =>
    `${(10 + (i / (NOTAS.length - 1)) * 300).toFixed(1)},${(110 - ((n - 40) / 50) * 100).toFixed(1)}`,
);
const TEMPO_INICIAL = 765; // 12:45, o mesmo relógio da hero

/**
 * Ciclo de estudo em três cartões: treinar, revisar, acompanhar. Cada um mostra
 * a tela de verdade do produto (o mesmo treino da hero: 14 de 20). As telas são
 * ilustração: entram animadas ao aparecer e repetem ao passar o mouse.
 */
@Component({
  selector: 'app-landing-ciclo',
  standalone: true,
  templateUrl: './landing-ciclo.component.html',
  host: { style: 'display: contents' },
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingCicloComponent {
  private readonly vida = inject(LandingVida);
  private readonly telas = viewChildren<ElementRef<HTMLElement>>('tela');

  protected readonly letras = ['A', 'B', 'C', 'D', 'E'] as const;
  /**
   * Questão real do acervo (SOI I, tema Ciclo Cardíaco; id e3200e25), encurtada
   * para caber no cartão. A alternativa E foi escrita para a landing.
   */
  protected readonly alternativas = [
    'AV abertas e semilunares fechadas',
    'Todas abertas',
    'AV fechadas e semilunares abertas',
    'Todas fechadas',
    'Só a mitral aberta',
  ] as const;
  protected readonly questoes = Array.from({ length: 20 }, (_, i) => i);
  protected readonly semana = [true, false, true, true, true, true, true] as const;
  /** Temas reais de SOI I (1º período), com o nome encurtado. */
  protected readonly erros = [
    { tema: 'Eletrofisiologia cardíaca', onde: 'SOI I · questão 4' },
    { tema: 'Retorno venoso', onde: 'SOI I · questão 7' },
    { tema: 'Hemostasia e coagulação', onde: 'SOI I · questão 11' },
    { tema: 'Ciclo cardíaco', onde: 'SOI I · questão 15' },
  ] as const;
  protected readonly linha = PONTOS.join(' ');
  protected readonly area = `10,118 ${PONTOS.join(' ')} 310,118`;
  protected readonly ultimo = (PONTOS[PONTOS.length - 1] ?? '0,0').split(',');
  protected readonly marcada = signal<number | null>(null);
  private readonly segundos = signal(TEMPO_INICIAL);
  protected readonly relogio = computed(() => {
    const s = this.segundos();
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  });

  constructor() {
    let tique = 0;
    afterNextRender(() => {
      const telas = this.telas().map((t) => t.nativeElement);
      if (!this.vida.anima) {
        telas.forEach((t) => t.classList.add('on'));
        return;
      }
      telas.forEach((t) =>
        this.vida.aoVer(t, () => window.setTimeout(() => this.toca(t), 350), 0.5),
      );
      // o relógio corre de verdade
      tique = window.setInterval(
        () => this.segundos.update((s) => (s > 1 ? s - 1 : TEMPO_INICIAL)),
        1000,
      );
    });
    inject(DestroyRef).onDestroy(() => clearInterval(tique));
  }

  protected marca(i: number): void {
    this.marcada.set(i);
    this.vida.toc();
  }

  protected repete(evento: PointerEvent, tela: HTMLElement): void {
    if (evento.pointerType === 'mouse' && this.vida.anima) this.toca(tela);
  }

  /** Repete a entrada da tela: zera sem transição, força o layout e liga de novo. */
  private toca(tela: HTMLElement): void {
    tela.classList.add('zera');
    tela.classList.remove('on');
    void tela.offsetWidth;
    tela.classList.remove('zera');
    tela.classList.add('on');
  }
}
