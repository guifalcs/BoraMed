import { bootstrapApplication } from '@angular/platform-browser';
import { environment } from './environments/environment';
import { browserConfig } from './app/app.config.browser';
import { AppComponent } from './app/app.component';
import { sentry } from './app/core/sentry';

if (environment.sentryDsn) {
  // Só depois da carga, com o navegador ocioso: ligado junto, disputava rede e CPU
  // com a primeira tela. Um erro antes disso liga na hora (app.config.browser.ts).
  const liga = () =>
    'requestIdleCallback' in window
      ? requestIdleCallback(() => void sentry(), { timeout: 5000 })
      : setTimeout(() => void sentry(), 2000);
  if (document.readyState === 'complete') liga();
  else addEventListener('load', liga, { once: true });
}

bootstrapApplication(AppComponent, browserConfig)
  .then(() => {
    if (environment.production) {
      void import('@vercel/analytics').then(({ inject }) => inject());
    }
  })
  .catch((err) => console.error(err));
