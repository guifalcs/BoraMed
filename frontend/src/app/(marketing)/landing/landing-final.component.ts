import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { EstadoBolha, AuroraBolhaComponent } from '../../shared/components/aurora-bolha/aurora-bolha.component';
import { LandingVida } from './landing-vida.service';

/** As Bolhas no horizonte: tamanho (px), cor e quanto cada uma afunda atrás do morro. */
const BOLHAS = [
  { tamanho: 66, cor: '#7C5CF0', afunda: 5 },
  { tamanho: 100, cor: '#6427D9', afunda: 2 },
  { tamanho: 150, cor: '#2554DC', afunda: 0 },
  { tamanho: 90, cor: '#4A35E0', afunda: 2 },
  { tamanho: 60, cor: '#3F6BF0', afunda: 6 },
] as const;

/**
 * Chamada final: amanhecer. O sol sobe com a rolagem e as Bolhas espiam por
 * trás do morro: fazem uma onda quando a cena aparece e pulam ao toque.
 */
@Component({
  selector: 'app-landing-final',
  standalone: true,
  imports: [RouterLink, AuroraBolhaComponent],
  templateUrl: './landing-final.component.html',
  host: { style: 'display: contents' },
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingFinalComponent {
  private readonly vida = inject(LandingVida);
  private readonly cena = viewChild.required<ElementRef<HTMLElement>>('cena');
  private readonly corpos = viewChildren<ElementRef<HTMLElement>>('bolha');
  private readonly voltas: number[] = [];

  protected readonly bolhas = BOLHAS;
  protected readonly estados = signal<readonly EstadoBolha[]>(BOLHAS.map(() => 'parada'));

  constructor() {
    afterNextRender(() => {
      if (!this.vida.anima) return;
      this.vida.aoVer(
        this.cena().nativeElement,
        () => BOLHAS.forEach((_, i) => window.setTimeout(() => this.pula(i), 1500 + i * 130)),
        0.35,
      );
    });
  }

  protected passa(evento: PointerEvent, i: number): void {
    if (evento.pointerType === 'mouse') this.pula(i);
  }

  protected clica(i: number): void {
    this.pula(i);
    this.vida.toc();
  }

  private pula(i: number): void {
    const muda = (estado: EstadoBolha) =>
      this.estados.update((e) => e.map((v, k) => (k === i ? estado : v)));
    muda('nota');
    if (this.vida.anima) {
      this.corpos()[i]?.nativeElement.animate(
        [
          { transform: 'translateY(0)', easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
          { transform: 'translateY(-46px)', easing: 'cubic-bezier(0.7, 0, 0.8, 0.3)' },
          { transform: 'translateY(0)' },
        ],
        560,
      );
    }
    clearTimeout(this.voltas[i]);
    this.voltas[i] = window.setTimeout(() => muda('parada'), 1300);
  }
}
