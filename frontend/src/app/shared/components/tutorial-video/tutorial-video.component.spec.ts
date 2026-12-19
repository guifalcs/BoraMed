import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TutorialVideoComponent } from './tutorial-video.component';

describe('TutorialVideoComponent', () => {
  let fixture: ComponentFixture<TutorialVideoComponent>;
  let el: HTMLElement;
  let play: ReturnType<typeof vi.fn>;
  let pause: ReturnType<typeof vi.fn>;
  // Os specs rodam no mesmo ambiente: devolver os protótipos originais, senão o mock vaza para outros arquivos
  // (o vi.spyOn(video, 'play') do vídeo da landing reaproveitava este vi.fn e somava chamadas).
  const originais = {
    showModal: HTMLDialogElement.prototype.showModal,
    close: HTMLDialogElement.prototype.close,
    play: HTMLMediaElement.prototype.play,
    pause: HTMLMediaElement.prototype.pause,
  };

  afterEach(() => {
    Object.assign(HTMLDialogElement.prototype, { showModal: originais.showModal, close: originais.close });
    Object.assign(HTMLMediaElement.prototype, { play: originais.play, pause: originais.pause });
  });

  beforeEach(async () => {
    // JSDOM não implementa o diálogo modal nem a reprodução de mídia.
    HTMLDialogElement.prototype.showModal = function (): void {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function (): void {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    };
    play = vi.fn().mockResolvedValue(undefined);
    pause = vi.fn();
    HTMLMediaElement.prototype.play = play as unknown as HTMLMediaElement['play'];
    HTMLMediaElement.prototype.pause = pause as unknown as HTMLMediaElement['pause'];

    await TestBed.configureTestingModule({ imports: [TutorialVideoComponent] }).compileComponents();
    fixture = TestBed.createComponent(TutorialVideoComponent);
    fixture.componentRef.setInput('tutorial', 'simulados');
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  const dialogo = (): HTMLDialogElement => el.querySelector('dialog')!;
  const video = (): HTMLVideoElement => el.querySelector('video')!;

  it('não baixa nada antes do clique: sem capa e preload none', () => {
    expect(video().getAttribute('preload')).toBe('none');
    expect(video().getAttribute('poster')).toBeNull();
    expect(dialogo().hasAttribute('open')).toBe(false);
    const fontes = [...el.querySelectorAll('source')].map((s) => s.getAttribute('src'));
    expect(fontes).toEqual(['/video/tutorial-simulados-v1-1080.mp4', '/video/tutorial-simulados-v1-1080.webm']);
  });

  it('abre o diálogo, põe a capa e toca no próprio clique', () => {
    el.querySelector<HTMLButtonElement>('.tv-link')!.click();
    expect(dialogo().hasAttribute('open')).toBe(true);
    expect(video().getAttribute('poster')).toBe('/video/tutorial-simulados-v1-capa.webp');
    // Sem isso o Safari fica em "tocando" em 00:00 sem baixar nada.
    expect(video().getAttribute('preload')).toBe('auto');
    expect(play).toHaveBeenCalledTimes(1);
    expect(el.querySelector('#tv-titulo')!.textContent).toContain('Como usar Simulados');
  });

  it('pausa ao fechar pelo X e ao clicar no fundo', () => {
    el.querySelector<HTMLButtonElement>('.tv-link')!.click();
    el.querySelector<HTMLButtonElement>('.tv-fechar')!.click();
    expect(dialogo().hasAttribute('open')).toBe(false);
    expect(pause).toHaveBeenCalledTimes(1);

    el.querySelector<HTMLButtonElement>('.tv-link')!.click();
    dialogo().dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(dialogo().hasAttribute('open')).toBe(false);
    expect(pause).toHaveBeenCalledTimes(2);
  });

  it('clique dentro do card não fecha', () => {
    el.querySelector<HTMLButtonElement>('.tv-link')!.click();
    video().dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(dialogo().hasAttribute('open')).toBe(true);
  });
});
