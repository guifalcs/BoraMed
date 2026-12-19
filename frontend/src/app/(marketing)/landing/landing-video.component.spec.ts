import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';

import { LandingVida } from './landing-vida.service';
import { LandingVideoComponent } from './landing-video.component';

/** Guarda os avisos de visibilidade: [0] = perto da tela (capa), [1] = 40% visível (toca/pausa). */
class VidaFalsa {
  constructor(readonly anima: boolean) {}
  readonly avisos: ((visivel: boolean) => void)[] = [];
  enquantoVisivel(_el: Element, fn: (visivel: boolean) => void): void {
    this.avisos.push(fn);
  }
}

function monta(anima = true) {
  const vida = new VidaFalsa(anima);
  TestBed.configureTestingModule({
    imports: [LandingVideoComponent],
    providers: [{ provide: LandingVida, useValue: vida }],
  });
  const fixture = TestBed.createComponent(LandingVideoComponent);
  const el = fixture.nativeElement as HTMLElement;
  const video = el.querySelector('video') as HTMLVideoElement;
  // jsdom não toca mídia: o falso dispara os mesmos eventos que o navegador
  const play = vi.spyOn(video, 'play').mockImplementation(() => {
    video.dispatchEvent(new Event('play'));
    return Promise.resolve();
  });
  vi.spyOn(video, 'pause').mockImplementation(() => void video.dispatchEvent(new Event('pause')));
  fixture.detectChanges();
  const ve = (visivel: boolean) => {
    vida.avisos[1]?.(visivel);
    fixture.detectChanges();
  };
  const botao = () => el.querySelector('.vd-bt') as HTMLButtonElement;
  const clica = () => {
    botao().click();
    fixture.detectChanges();
  };
  return { vida, fixture, video, play, ve, botao, clica };
}

describe('LandingVideoComponent', () => {
  it('a capa só entra quando a seção chega perto', () => {
    const { vida, fixture, video } = monta();
    expect(video.getAttribute('poster')).toBeNull();
    vida.avisos[0]?.(true);
    fixture.detectChanges();
    expect(video.getAttribute('poster')).toBe('/video/landing-v1-capa.webp');
  });

  it('toca sozinho na tela e pausa fora dela', () => {
    const { video, play, ve, botao } = monta();
    ve(true);
    expect(play).toHaveBeenCalledTimes(1);
    expect(botao().getAttribute('aria-label')).toBe('Pausar vídeo');
    ve(false);
    expect(video.pause).toHaveBeenCalled();
    expect(botao().getAttribute('aria-label')).toBe('Assistir vídeo');
  });

  it('quem pausou no botão não vê o vídeo voltar sozinho', () => {
    const { play, ve, clica } = monta();
    ve(true);
    clica();
    ve(false);
    ve(true);
    expect(play).toHaveBeenCalledTimes(1);
    clica();
    expect(play).toHaveBeenCalledTimes(2);
  });

  it('com movimento reduzido espera o clique, com o play grande', () => {
    const { play, ve, botao, clica } = monta(false);
    ve(true);
    expect(play).not.toHaveBeenCalled();
    expect(botao().classList.contains('grande')).toBe(true);
    clica();
    expect(play).toHaveBeenCalledTimes(1);
    expect(botao().classList.contains('grande')).toBe(false);
  });
});
