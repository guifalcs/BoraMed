let pronto: Promise<typeof import('./sentry-init')> | undefined;

/** Inicializa uma única vez. O módulo importa só as integrações que usamos. */
export function sentry(): Promise<typeof import('./sentry-init')> {
  return (pronto ??= import('./sentry-init'));
}
