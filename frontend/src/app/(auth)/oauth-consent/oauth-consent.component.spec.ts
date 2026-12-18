import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import { SubscriptionService } from '../../core/services/subscription.service';
import { SupabaseService } from '../../core/services/supabase.service';
import type { NivelAcesso } from '../../core/models/subscription.types';
import { OauthConsentComponent, decidirConsentimento } from './oauth-consent.component';

const base = { email: 'aluno@x.com', papel: 'aluno', banido: false, nivel: 'avancado' as NivelAcesso, flagAluno: true };

describe('decidirConsentimento', () => {
  it('admin do MCP editorial mantém o fluxo antigo, mesmo sem plano ou com flag desligada', () => {
    const admin = { ...base, email: 'ArthurCoelho3524@gmail.com', papel: 'admin', nivel: 'gratuito' as NivelAcesso, flagAluno: false };
    expect(decidirConsentimento(admin)).toEqual({ modo: 'admin' });
  });
  it('aluno Avançado com a flag ligada autoriza', () => {
    expect(decidirConsentimento(base)).toEqual({ modo: 'aluno' });
  });
  it('Essencial e gratuito vão para o plano', () => {
    expect(decidirConsentimento({ ...base, nivel: 'essencial' })).toEqual({ bloqueio: 'plano' });
    expect(decidirConsentimento({ ...base, nivel: 'gratuito' })).toEqual({ bloqueio: 'plano' });
  });
  it('flag desligada: "em breve" para aluno, mas admin (outra conta) passa', () => {
    expect(decidirConsentimento({ ...base, flagAluno: false })).toEqual({ bloqueio: 'breve' });
    expect(decidirConsentimento({ ...base, flagAluno: false, papel: 'admin' })).toEqual({ modo: 'aluno' });
  });
  it('banido nunca autoriza, nem o admin do MCP', () => {
    expect(decidirConsentimento({ ...base, banido: true })).toEqual({ bloqueio: 'banido' });
    expect(decidirConsentimento({ ...base, banido: true, papel: 'admin', email: 'arthurcoelho3524@gmail.com' })).toEqual({ bloqueio: 'banido' });
  });
});

describe('OauthConsentComponent', () => {
  const detalhes = {
    authorization_id: 'a1',
    redirect_uri: 'https://ia.example/cb',
    scope: 'openid',
    client: { name: 'Claude' },
    user: { id: 'u1', email: 'aluno@x.com' },
  };

  async function render(opts: { nivel: NivelAcesso; flag: boolean }): Promise<HTMLElement> {
    environment.mcpAluno = opts.flag;
    const supabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'u1', email: 'aluno@x.com' } }, error: null }),
        oauth: { getAuthorizationDetails: vi.fn().mockResolvedValue({ data: detalhes, error: null }) },
      },
      from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { papel: 'aluno', banido: false } }) }) }) }),
    };
    TestBed.configureTestingModule({
      imports: [OauthConsentComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: () => 'a1' } } } },
        { provide: AuthService, useValue: { initialize: vi.fn().mockResolvedValue(undefined), isAuthenticated: signal(true) } },
        { provide: SupabaseService, useValue: { client: supabase } },
        { provide: SubscriptionService, useValue: { nivelAcessoServidor: vi.fn().mockResolvedValue(opts.nivel) } },
      ],
    });
    const fixture = TestBed.createComponent(OauthConsentComponent);
    fixture.detectChanges();
    // ngOnInit é uma cadeia de awaits fora do controle do whenStable: deixa a fila esvaziar.
    await new Promise((r) => setTimeout(r, 20));
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    environment.mcpAluno = true;
  });

  it('aluno Avançado vê o texto de aluno, sem falar de MCP', async () => {
    const el = await render({ nivel: 'avancado', flag: true });
    expect(el.textContent).toContain('gerar simulados');
    expect(el.textContent).toContain('Esses dados vão para a IA que você escolheu');
    expect(el.textContent).not.toMatch(/MCP/);
    expect(el.textContent).toContain('Autorizar conexão');
  });

  it('Essencial vê a mensagem com link para /planos', async () => {
    const el = await render({ nivel: 'essencial', flag: true });
    expect(el.textContent).toContain('plano Avançado');
    expect(el.querySelector('a')?.getAttribute('href')).toContain('/planos');
    expect(el.textContent).not.toContain('Autorizar conexão');
  });

  it('flag desligada mostra "Em breve"', async () => {
    const el = await render({ nivel: 'avancado', flag: false });
    expect(el.textContent).toContain('Em breve');
    expect(el.textContent).not.toContain('Autorizar conexão');
  });
});
