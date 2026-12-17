import { environment } from '../../environments/environment';

let pronto: Promise<typeof import('@sentry/angular')> | undefined;

/** Baixa e liga o Sentry, uma vez só. Fica fora do bundle inicial (uns 130 kB). */
export function sentry(): Promise<typeof import('@sentry/angular')> {
  return (pronto ??= import('@sentry/angular').then((Sentry) => {
    Sentry.init({
      dsn: environment.sentryDsn,
      environment: environment.production ? 'production' : 'development',
      integrations: [Sentry.browserTracingIntegration()],
      tracesSampleRate: 0.1,
    });
    return Sentry;
  }));
}
