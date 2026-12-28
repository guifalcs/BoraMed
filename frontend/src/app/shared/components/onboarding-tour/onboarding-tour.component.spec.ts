import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OnboardingTourComponent } from './onboarding-tour.component';
import type { IOnboardingFlow } from '../../../core/models/onboarding.types';

const flow: IOnboardingFlow = {
  key: 'dashboard_intro',
  version: 1,
  titulo: 'Boas-vindas ao BoraMed',
  steps: [{ id: 'welcome' }, { id: 'treinar' }, { id: 'estudar' }, { id: 'acompanhar' }],
};

describe('OnboardingTourComponent', () => {
  let fixture: ComponentFixture<OnboardingTourComponent>;
  let el: HTMLElement;

  const mostrar = (id: string, extra: Record<string, unknown> = {}) => {
    fixture.componentRef.setInput('activeStep', flow.steps.find((s) => s.id === id));
    for (const [k, v] of Object.entries(extra)) fixture.componentRef.setInput(k, v);
    fixture.detectChanges();
  };
  const botao = (texto: string) =>
    Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes(texto)) as HTMLButtonElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [OnboardingTourComponent] }).compileComponents();
    fixture = TestBed.createComponent(OnboardingTourComponent);
    el = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('flow', flow);
    fixture.componentRef.setInput('isVisible', true);
  });

  it('nao renderiza quando invisivel', () => {
    mostrar('welcome', { isVisible: false });
    expect(el.querySelector('[role="dialog"]')).toBeNull();
  });

  it('cumprimenta pelo nome e avanca', () => {
    const avancar = vi.fn();
    fixture.componentInstance.avancar.subscribe(avancar);
    mostrar('welcome', { nome: 'Marina' });
    expect(el.textContent).toContain('Oi, Marina.');
    botao('Conhecer o BoraMed').click();
    expect(avancar).toHaveBeenCalledOnce();
  });

  it('apresenta as areas de cada passo pelo nome do menu', () => {
    mostrar('estudar');
    for (const nome of ['Materiais', 'Flashcards', 'Caderno de Erros']) expect(el.textContent).toContain(nome);
  });

  it('marca o que e pago conforme o plano', () => {
    const selos = () => Array.from(el.querySelectorAll('.ob-selo')).map((e) => e.textContent?.trim());
    mostrar('estudar', { nivel: 'gratuito' });
    expect(selos()).toEqual(['PRO', 'PRO', 'PRO', 'PRO']);
    mostrar('estudar', { nivel: 'essencial' });
    expect(selos()).toEqual(['PRO', 'PRO']);
    mostrar('treinar', { nivel: 'gratuito' });
    expect(selos()).toEqual(['1 grátis']);
    mostrar('estudar', { nivel: 'avancado' });
    expect(selos()).toEqual([]);
  });

  it('no ultimo passo finaliza em vez de avancar', () => {
    const finalizar = vi.fn();
    fixture.componentInstance.finalizar.subscribe(finalizar);
    mostrar('acompanhar');
    botao('Começar pelos simulados').click();
    expect(finalizar).toHaveBeenCalledOnce();
  });

  it('setas do teclado avancam e voltam', () => {
    const avancar = vi.fn();
    const voltar = vi.fn();
    fixture.componentInstance.avancar.subscribe(avancar);
    fixture.componentInstance.voltar.subscribe(voltar);
    mostrar('treinar', { canGoBack: true });
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    expect(avancar).toHaveBeenCalledOnce();
    expect(voltar).toHaveBeenCalledOnce();
  });

  it('pular emite pular', () => {
    const pular = vi.fn();
    fixture.componentInstance.pular.subscribe(pular);
    mostrar('welcome');
    botao('Pular').click();
    expect(pular).toHaveBeenCalledOnce();
  });
});
