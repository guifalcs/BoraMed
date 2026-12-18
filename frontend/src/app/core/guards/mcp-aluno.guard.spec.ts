import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { mcpAlunoGuard } from './mcp-aluno.guard';
import { AuthService } from '../services/auth.service';
import { ProfileService } from '../services/profile.service';

function setup(papel: string | null, autenticado = true) {
  const router = { createUrlTree: vi.fn().mockImplementation((cmds: string[]) => cmds.join('/')) };
  TestBed.configureTestingModule({
    providers: [
      {
        provide: AuthService,
        useValue: { initialize: vi.fn().mockResolvedValue(undefined), isAuthenticated: () => autenticado },
      },
      {
        provide: ProfileService,
        useValue: { profile: () => (papel ? { papel } : null), loadProfile: vi.fn().mockResolvedValue(undefined) },
      },
      { provide: Router, useValue: router },
    ],
  });
  return router;
}

const rodar = () => TestBed.runInInjectionContext(() => mcpAlunoGuard({} as never, {} as never));

describe('mcpAlunoGuard', () => {
  // O ambiente do `ng test` pode ser o local (flag ligada): fixa o valor em cada teste.
  beforeEach(() => {
    environment.mcpAluno = false;
  });

  it('libera qualquer um com a flag ligada', async () => {
    environment.mcpAluno = true;
    setup('aluno');
    expect(await rodar()).toBe(true);
  });

  it('libera admin', async () => {
    setup('admin');
    expect(await rodar()).toBe(true);
  });

  it('manda aluno para o início', async () => {
    const router = setup('aluno');
    expect(await rodar()).toBe('/dashboard');
    expect(router.createUrlTree).toHaveBeenCalledWith(['/dashboard']);
  });

  it('manda visitante para o login', async () => {
    setup(null, false);
    expect(await rodar()).toBe('/login');
  });
});
