import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { SelectivePreloadingStrategy } from './selective-preloading.strategy';

describe('SelectivePreloadingStrategy', () => {
  function carregou(
    pathname: string,
    cookie: string,
    marcada = true,
    preloadFrom?: string,
  ): boolean {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: DOCUMENT, useValue: { cookie, location: { pathname } } }],
    });
    const load = vi.fn(() => of('chunk'));
    const rota = marcada ? { data: { preload: true, preloadFrom } } : {};
    TestBed.inject(SelectivePreloadingStrategy).preload(rota, load).subscribe();
    return load.mock.calls.length === 1;
  }

  it('visitante sem sessão não baixa o painel nas páginas públicas', () => {
    expect(carregou('/', '')).toBe(false);
    expect(carregou('/gabaritos', '_ga=1')).toBe(false);
    expect(carregou('/login-social', '')).toBe(false);
  });

  it('pré-carrega para quem tem sessão ou está no login ou no cadastro', () => {
    expect(carregou('/', 'sb-127-auth-token=base64-abc')).toBe(true);
    expect(carregou('/login', '')).toBe(true);
    expect(carregou('/cadastro', '')).toBe(true);
  });

  it('só adianta a execução de prova dentro da área de simulados', () => {
    const sessao = 'sb-127-auth-token=base64-abc';
    const area = '/dashboard/simulados';
    expect(carregou('/login', '', true, area)).toBe(false);
    expect(carregou('/dashboard', sessao, true, area)).toBe(false);
    expect(carregou('/dashboard/simulados-extra', sessao, true, area)).toBe(false);
    expect(carregou(area, sessao, true, area)).toBe(true);
    expect(carregou(area + '/rede-afya', sessao, true, area)).toBe(true);
  });

  it('nunca pré-carrega rota sem a marca', () => {
    expect(carregou('/login', 'sb-127-auth-token=base64-abc', false)).toBe(false);
  });
});
