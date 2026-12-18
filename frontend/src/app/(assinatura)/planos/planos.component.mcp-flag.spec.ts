import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { afterEach, describe, expect, it, vi } from 'vitest';

const ITEM = 'Conecte sua IA: use o BoraMed no ChatGPT e no Claude';

// A flag é lida na carga do módulo (as listas de benefícios são const): cada caso reimporta o componente.
async function criar(flag: boolean) {
  vi.resetModules();
  const { environment } = await import('../../../environments/environment');
  environment.mcpAluno = flag;
  const { PlanosComponent } = await import('./planos.component');
  const { AuthService } = await import('../../core/services/auth.service');
  const { ProfileService } = await import('../../core/services/profile.service');
  const { SubscriptionService } = await import('../../core/services/subscription.service');
  TestBed.configureTestingModule({
    imports: [PlanosComponent],
    providers: [
      provideRouter([]),
      { provide: AuthService, useValue: { user: signal({ id: 'u1', email: 'a@boramed.com' }), signOut: vi.fn() } },
      { provide: ProfileService, useValue: { profile: signal(null), loadProfile: vi.fn().mockResolvedValue(undefined) } },
      {
        provide: SubscriptionService,
        useValue: {
          assinatura: signal(null),
          carregarAssinatura: vi.fn().mockResolvedValue(undefined),
          listarPlanos: vi.fn().mockResolvedValue([]),
        },
      },
    ],
  });
  return TestBed.createComponent(PlanosComponent).componentInstance;
}

describe('PlanosComponent: item "Conecte sua IA"', () => {
  afterEach(() => vi.resetModules());

  it('com a flag ligada entra nos benefícios do Avançado e no "não incluso" do Essencial', async () => {
    const c = await criar(true);

    expect(c.avancadoBeneficios).toContain(ITEM);
    expect(c.essencialNaoIncluso).toContain(ITEM);
  });

  it('com a flag desligada não aparece em nenhuma lista', async () => {
    const c = await criar(false);

    expect(c.avancadoBeneficios).not.toContain(ITEM);
    expect(c.essencialNaoIncluso).not.toContain(ITEM);
    expect(c.avancadoBeneficios).toContain('Flashcards'); // as listas seguem preenchidas
  });
});
