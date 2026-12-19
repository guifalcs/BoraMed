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

import { LandingVida } from './landing-vida.service';

/**
 * Vídeo de apresentação (1 min, sem som), servido como arquivo estático pela CDN da Vercel.
 * Nada baixa antes da hora: a capa só entra perto da tela e o vídeo (`preload="none"`) só
 * quando começa a tocar. Toca sozinho, mudo, enquanto está na tela; sob "reduzir movimento"
 * ou economia de dados espera o clique. O botão de pausa cumpre o WCAG 2.2.2.
 */
@Component({
  selector: 'app-landing-video',
  standalone: true,
  templateUrl: './landing-video.component.html',
  host: { style: 'display: contents' },
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingVideoComponent {
  private readonly vida = inject(LandingVida);
  private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>('video');
  /** Quem pausou foi a pessoa: não volta a tocar sozinho. */
  private pausouNaMao = false;
  private sozinho = false;

  protected readonly capa = signal<string | null>(null);
  protected readonly tocando = signal(false);
  protected readonly comecou = signal(false);

  constructor() {
    afterNextRender(() => {
      const video = this.video().nativeElement;
      video.muted = true;
      const economia = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
        ?.saveData;
      this.sozinho = this.vida.anima && !economia;
      this.vida.enquantoVisivel(
        video,
        (perto) => {
          if (perto) this.capa.set('/video/landing-v1-capa.webp');
        },
        0,
        '100% 0px',
      );
      this.vida.enquantoVisivel(
        video,
        (visivel) => {
          if (!visivel) video.pause();
          else if (this.sozinho && !this.pausouNaMao) this.toca();
        },
        0.4,
      );
    });
  }

  protected alterna(): void {
    if (this.tocando()) {
      this.pausouNaMao = true;
      this.video().nativeElement.pause();
      return;
    }
    this.pausouNaMao = false;
    this.toca();
  }

  protected mudou(tocando: boolean): void {
    this.tocando.set(tocando);
    if (tocando) this.comecou.set(true);
  }

  private toca(): void {
    // navegador que barra o autoplay mesmo mudo: fica a capa com o botão de play
    this.video()
      .nativeElement.play()
      .catch(() => undefined);
  }
}
