import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { PreloadingStrategy, Route } from '@angular/router';
import { temSessaoGuardada } from './utils/sessao-guardada.util';

/**
 * Só pré-carrega chunks lazy marcados explicitamente com `data: { preload: true }`
 * na definição da rota. Evita baixar em background rotas pesadas (ex.: telas
 * admin, telas com chart.js) que a maioria dos alunos nunca acessa.
 *
 * E só para quem pode chegar lá em seguida: quem já tem sessão, ou está no login
 * ou no cadastro. Na landing e nas outras páginas públicas, o painel (uns 160 kB)
 * baixava para todo visitante e disputava rede e CPU com a página, no celular.
 */
@Injectable({ providedIn: 'root' })
export class SelectivePreloadingStrategy implements PreloadingStrategy {
  private readonly doc = inject(DOCUMENT);
  private readonly navegador = isPlatformBrowser(inject(PLATFORM_ID));

  preload(route: Route, load: () => Observable<unknown>): Observable<unknown> {
    if (route.data?.['preload'] !== true || !this.navegador) return of(null);
    const perto =
      temSessaoGuardada(this.doc.cookie) ||
      /^\/(login|cadastro)(\/|$)/.test(this.doc.location.pathname);
    return perto ? load() : of(null);
  }
}
