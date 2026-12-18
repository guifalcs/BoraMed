import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  ViewEncapsulation,
  afterNextRender,
  inject,
  signal,
  viewChildren,
} from '@angular/core';

import { AuroraBolhaComponent } from '../../shared/components/aurora-bolha/aurora-bolha.component';
import { DUVIDAS_VISIVEIS, LANDING_DUVIDAS } from './landing-dados';
import { LandingVida } from './landing-vida.service';

/**
 * Dúvidas frequentes: título fixo à esquerda com a Aurora, que "lê" quando uma
 * pergunta abre; à direita, a lista. Todas as respostas ficam no HTML (as
 * extras só escondidas), para busca e para o JSON-LD baterem com a página.
 */
@Component({
  selector: 'app-landing-duvidas',
  standalone: true,
  imports: [AuroraBolhaComponent],
  templateUrl: './landing-duvidas.component.html',
  host: { style: 'display: contents' },
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingDuvidasComponent {
  private readonly vida = inject(LandingVida);
  private readonly injector = inject(Injector);
  private readonly perguntas = viewChildren<ElementRef<HTMLButtonElement>>('pergunta');
  private volta = 0;

  protected readonly duvidas = LANDING_DUVIDAS;
  protected readonly visiveis = DUVIDAS_VISIVEIS;
  protected readonly extras = LANDING_DUVIDAS.length - DUVIDAS_VISIVEIS;
  protected readonly abertas = signal<ReadonlySet<number>>(new Set([0]));
  protected readonly todas = signal(false);
  protected readonly lendo = signal(false);

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.volta));
  }

  protected alterna(i: number): void {
    const abertas = new Set(this.abertas());
    const abriu = !abertas.delete(i);
    if (abriu) abertas.add(i);
    this.abertas.set(abertas);
    this.vida.toc();
    if (!abriu) return;
    this.lendo.set(true);
    clearTimeout(this.volta);
    this.volta = window.setTimeout(() => this.lendo.set(false), 1600);
  }

  protected mostraTodas(): void {
    this.todas.set(true);
    // o botão some: o foco vai para a primeira pergunta que apareceu
    afterNextRender(
      () => this.perguntas()[DUVIDAS_VISIVEIS]?.nativeElement.focus({ preventScroll: true }),
      { injector: this.injector },
    );
  }
}
