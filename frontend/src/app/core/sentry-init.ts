import { browserTracingIntegration, init } from '@sentry/angular';
import { environment } from '../../environments/environment';

init({
  dsn: environment.sentryDsn,
  environment: environment.production ? 'production' : 'development',
  integrations: [browserTracingIntegration()],
  tracesSampleRate: 0.1,
});

export { createErrorHandler } from '@sentry/angular';
