import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { EnvironmentInjector, PLATFORM_ID, inject, runInInjectionContext } from '@angular/core';
import type { CanActivateFn, GuardResult } from '@angular/router';
import { temSessaoGuardada } from '../utils/sessao-guardada.util';

export const lazyAuthGuard: CanActivateFn = (route, state) => {
  const injector = inject(EnvironmentInjector);
  return import('./auth.guard').then((m) =>
    runInInjectionContext(injector, () => m.authGuard(route, state)),
  ) as Promise<GuardResult>;
};

export const lazyGuestGuard: CanActivateFn = (route, state) => {
  const injector = inject(EnvironmentInjector);
  return import('./guest.guard').then((m) =>
    runInInjectionContext(injector, () => m.guestGuard(route, state)),
  ) as Promise<GuardResult>;
};

export const lazyRootRedirectGuard: CanActivateFn = (route, state) => {
  // Visitante sem sessão (quase todo mundo na landing) não espera o cliente do Supabase baixar.
  if (isPlatformBrowser(inject(PLATFORM_ID)) && !temSessaoGuardada(inject(DOCUMENT).cookie)) {
    return true;
  }
  const injector = inject(EnvironmentInjector);
  return import('./root-redirect.guard').then((m) =>
    runInInjectionContext(injector, () => m.rootRedirectGuard(route, state)),
  ) as Promise<GuardResult>;
};

export const lazyPlanosPublicoGuard: CanActivateFn = (route, state) => {
  const injector = inject(EnvironmentInjector);
  return import('./planos-publico.guard').then((m) =>
    runInInjectionContext(injector, () => m.planosPublicoGuard(route, state)),
  ) as Promise<GuardResult>;
};

export const lazyAdminGuard: CanActivateFn = (route, state) => {
  const injector = inject(EnvironmentInjector);
  return import('./admin.guard').then((m) =>
    runInInjectionContext(injector, () => m.adminGuard(route, state)),
  ) as Promise<GuardResult>;
};

export const lazyBannedAccountGuard: CanActivateFn = (route, state) => {
  const injector = inject(EnvironmentInjector);
  return import('./banned-account.guard').then((m) =>
    runInInjectionContext(injector, () => m.bannedAccountGuard(route, state)),
  ) as Promise<GuardResult>;
};

export const lazyNivelPagoGuard: CanActivateFn = (route, state) => {
  const injector = inject(EnvironmentInjector);
  return import('./nivel-pago.guard').then((m) =>
    runInInjectionContext(injector, () => m.nivelPagoGuard(route, state)),
  ) as Promise<GuardResult>;
};

export const lazyTierAvancadoGuard: CanActivateFn = (route, state) => {
  const injector = inject(EnvironmentInjector);
  return import('./tier.guard').then((m) =>
    runInInjectionContext(injector, () => m.tierAvancadoGuard(route, state)),
  ) as Promise<GuardResult>;
};

export const lazyMontarSimuladoGuard: CanActivateFn = (route, state) => {
  const injector = inject(EnvironmentInjector);
  return import('./montar-simulado.guard').then((m) =>
    runInInjectionContext(injector, () => m.montarSimuladoGuard(route, state)),
  ) as Promise<GuardResult>;
};

export const lazyMcpAlunoGuard: CanActivateFn = (route, state) => {
  const injector = inject(EnvironmentInjector);
  return import('./mcp-aluno.guard').then((m) =>
    runInInjectionContext(injector, () => m.mcpAlunoGuard(route, state)),
  ) as Promise<GuardResult>;
};
