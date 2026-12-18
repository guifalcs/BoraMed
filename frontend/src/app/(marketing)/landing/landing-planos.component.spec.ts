import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';

// A flag é lida na carga do módulo (LINHAS é const): cada caso reimporta o componente com a flag desejada.
async function renderizar(flag: boolean): Promise<string> {
  vi.resetModules();
  const { environment } = await import('../../../environments/environment');
  environment.mcpAluno = flag;
  const { LandingPlanosComponent } = await import('./landing-planos.component');
  const { LandingVida } = await import('./landing-vida.service');
  TestBed.configureTestingModule({
    imports: [LandingPlanosComponent],
    providers: [provideRouter([]), { provide: LandingVida, useValue: { anima: false, toc: vi.fn() } }],
  });
  const fixture = TestBed.createComponent(LandingPlanosComponent);
  fixture.detectChanges();
  return (fixture.nativeElement as HTMLElement).textContent ?? '';
}

describe('LandingPlanosComponent: linha "Conecte sua IA"', () => {
  afterEach(() => vi.resetModules());

  it('aparece com a flag mcpAluno ligada', async () => {
    const texto = await renderizar(true);

    expect(texto).toContain('Conecte sua IA');
    expect(texto).toContain('use o BoraMed no ChatGPT e no Claude');
  });

  it('não aparece com a flag desligada', async () => {
    const texto = await renderizar(false);

    expect(texto).not.toContain('Conecte sua IA');
    expect(texto).toContain('Flashcards'); // a tabela segue renderizada
  });
});
