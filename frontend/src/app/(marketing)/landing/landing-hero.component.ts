import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuroraBolhaComponent } from '../../shared/components/aurora-bolha/aurora-bolha.component';
import { LandingVida } from './landing-vida.service';

/** Largura em que a janela do app foi desenhada; ela é escalada por `zoom` para caber no palco. */
const LARGURA_JANELA = 1120;

/**
 * Hero: título, chamadas e o palco com o produto (janela do app, celular,
 * diagnóstico e nota da Aurora). O palco é ilustração: fica fora da leitura de
 * tela, e a questão só responde ao clique para mostrar a bolha enchendo.
 */
@Component({
  selector: 'app-landing-hero',
  standalone: true,
  imports: [RouterLink, AuroraBolhaComponent],
  templateUrl: './landing-hero.component.html',
  host: { style: 'display: contents' },
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingHeroComponent {
  private readonly vida = inject(LandingVida);
  private readonly moldura = viewChild.required<ElementRef<HTMLElement>>('moldura');

  protected readonly letras = ['A', 'B', 'C', 'D', 'E'] as const;
  /**
   * Questão real do acervo (treino nacional, SOI I, tema Hemostasia e Coagulação
   * Sanguínea; id 0c2d069b), com o enunciado e as alternativas A–D como estão no
   * app. A alternativa E foi escrita para a landing: no acervo ela tem quatro.
   */
  protected readonly alternativas = [
    'Vasodilatação mediada por histamina.',
    'Ativação da cascata de coagulação.',
    'Aumento do fluxo sanguíneo para a área lesionada.',
    'Espasmo vascular.',
    'Fibrinólise mediada pela plasmina.',
  ] as const;
  /** Treino de exemplo: 20 questões, 7 respondidas, a 8ª aberta. */
  protected readonly questoes = Array.from({ length: 20 }, (_, i) => i);
  protected readonly marcadaJanela = signal(3);
  protected readonly marcadaCelular = signal(3);
  protected readonly zoom = signal<number | null>(null);

  constructor() {
    afterNextRender(() => {
      const ajusta = () => {
        const largura = this.moldura().nativeElement.clientWidth;
        if (largura) this.zoom.set(largura / LARGURA_JANELA);
      };
      this.vida.ouve('resize', ajusta);
      ajusta();
    });
  }

  protected marca(onde: 'janela' | 'celular', i: number): void {
    (onde === 'janela' ? this.marcadaJanela : this.marcadaCelular).set(i);
    this.vida.toc();
  }
}
