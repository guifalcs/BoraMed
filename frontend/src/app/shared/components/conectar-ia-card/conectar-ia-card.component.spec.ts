import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { ConectarIaCardComponent, LOGOS_IA } from './conectar-ia-card.component';

describe('ConectarIaCardComponent', () => {
  let fixture: ComponentFixture<ConectarIaCardComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConectarIaCardComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(ConectarIaCardComponent);
    el = fixture.nativeElement as HTMLElement;
  });

  describe('liberado (plano Avançado)', () => {
    beforeEach(() => fixture.detectChanges());

    it('renderiza um link para a página, sem botão nem selo do plano', () => {
      const link = el.querySelector('a');

      expect(link?.getAttribute('href')).toBe('/dashboard/conectar-ia');
      expect(link?.getAttribute('aria-label')).toBe('Conecte sua IA com ChatGPT, Claude ou Gemini');
      expect(el.querySelector('button')).toBeNull();
      expect(el.querySelector('app-upgrade-badge')).toBeNull();
    });

    it('mostra título, texto de apoio e uma marca por IA', () => {
      expect(el.textContent).toContain('Conecte sua IA');
      expect(el.textContent).toContain('Use o BoraMed no seu chat');
      expect(el.querySelectorAll('svg')).toHaveLength(LOGOS_IA.length);
    });
  });

  describe('bloqueado (Essencial/gratuito)', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('bloqueado', true);
      fixture.detectChanges();
    });

    it('renderiza um botão com selo do plano, sem link navegável', () => {
      const botao = el.querySelector('button');

      expect(botao?.getAttribute('aria-label')).toBe('Conecte sua IA (recurso do plano Avançado)');
      expect(el.querySelector('a')).toBeNull();
      expect(el.querySelector('app-upgrade-badge')?.textContent).toContain('Avançado');
    });

    it('emite bloqueadoClick uma vez ao clicar', () => {
      let emitidos = 0;
      fixture.componentInstance.bloqueadoClick.subscribe(() => emitidos++);

      el.querySelector('button')?.click();

      expect(emitidos).toBe(1);
    });
  });
});
