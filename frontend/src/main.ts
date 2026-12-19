import { bootstrapApplication } from '@angular/platform-browser';
import { environment } from './environments/environment';
import { browserConfig } from './app/app.config.browser';
import { AppComponent } from './app/app.component';
import { temSessaoGuardada } from './app/core/utils/sessao-guardada.util';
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

// Em entrada direta no painel, baixa o guard e as rotas enquanto o Angular
// inicia. A navegação continua passando por todas as verificações do router.
if (/^\/dashboard(?:\/|$)/.test(location.pathname) && temSessaoGuardada(document.cookie)) {
  // Nenhuma consulta ou instanciação antes do guard. Os módulos importados
  // aqui são reutilizados pelo roteador. Em falha, ele trata a navegação.
  void Promise.allSettled([
    import('./app/core/guards/auth.guard'),
    import('./app/(dashboard)/dashboard.routes'),
    import('./app/(dashboard)/dashboard.component'),
    ...(/^\/dashboard\/?$/.test(location.pathname)
      ? [import('./app/(dashboard)/inicio/inicio.component')]
      : []),
  ]);
}

bootstrapApplication(AppComponent, browserConfig).catch((err) => console.error(err));
