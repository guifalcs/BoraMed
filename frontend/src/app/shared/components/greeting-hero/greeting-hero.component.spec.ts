import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { GreetingHeroComponent } from './greeting-hero.component';

describe('GreetingHeroComponent', () => {
  function criar(inputs: Record<string, unknown>): HTMLElement {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(GreetingHeroComponent);
    for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('mostra a ficha do simulado em andamento com o progresso, limitando os traços a 24', () => {
    const el = criar({ temTentativaAtiva: true, respondidas: 15, totalQuestoes: 60 });
    const tracos = el.querySelector<HTMLElement>('.hero-tracos')!;
    expect(el.querySelector('.hero-ficha')?.textContent).toContain('15 de 60 questões');
    expect(tracos.style.getPropertyValue('--n')).toBe('24');
    expect(tracos.style.getPropertyValue('--feito')).toBe('25%');
  });

  it('sem simulado em andamento, sobra só o botão de novo simulado', () => {
    const el = criar({ temTentativaAtiva: false, respondidas: 3, totalQuestoes: 20 });
    expect(el.querySelector('.hero-ficha')).toBeNull();
    expect(el.querySelector('.hero-botao--solto')?.textContent).toContain('Novo simulado');
  });
});
