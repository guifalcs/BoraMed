import { Routes } from '@angular/router';
import { lazyMcpAlunoGuard, lazyNivelPagoGuard, lazyTierAvancadoGuard } from '../core/guards/lazy-route-guards';

export const dashboardRoutes: Routes = [
  {
    path: '',
    title: 'Início',
    data: { preload: true },
    loadComponent: () =>
      import('./inicio/inicio.component').then((m) => m.InicioComponent),
  },
  {
    path: 'perfil',
    title: 'Meu perfil',
    loadComponent: () =>
      import('./perfil/perfil.component').then((m) => m.PerfilComponent),
  },
  { path: 'perfil/competitivo', pathMatch: 'full', redirectTo: 'perfil' },
  {
    path: 'simulados',
    data: { preload: true },
    loadChildren: () =>
      import('./provas/provas.routes').then((m) => m.provasRoutes),
  },
  {
    path: 'aurora',
    title: 'Aurora',
    canActivate: [lazyNivelPagoGuard],
    loadComponent: () => import('./aurora/aurora.component').then((m) => m.AuroraComponent),
  },
  {
    path: 'competitivo',
    title: 'Competitivo',
    loadComponent: () =>
      import('./competir/competir-hub.component').then(
        (m) => m.CompetirHubComponent,
      ),
  },
  { path: 'competir', pathMatch: 'full', redirectTo: 'competitivo' },
  {
    // Gratuito para todo nível de acesso (sem guard de tier).
    path: 'gabaritos',
    title: 'Gabaritos',
    data: { embutido: true },
    loadComponent: () =>
      import('../(marketing)/gabaritos/gabaritos-lista.component').then((m) => m.GabaritosListaComponent),
  },
  {
    path: 'gabaritos/:slug',
    title: 'Gabarito',
    data: { embutido: true },
    loadComponent: () =>
      import('../(marketing)/gabaritos/gabarito-detalhe.component').then((m) => m.GabaritoDetalheComponent),
  },
  {
    // Gratuito para todo nível de acesso: o regulamento publicado do período
    // do aluno + os lançamentos dele (RPCs get_minhas_notas/salvar_nota_lancamento).
    path: 'notas',
    title: 'Minhas notas',
    loadComponent: () =>
      import('./notas/minhas-notas.component').then((m) => m.MinhasNotasComponent),
  },
  {
    path: 'historico',
    title: 'Histórico',
    loadComponent: () =>
      import('./historico/historico.component').then((m) => m.HistoricoComponent),
  },
  {
    path: 'caderno-de-erros',
    canActivate: [lazyNivelPagoGuard],
    canActivateChild: [lazyNivelPagoGuard],
    loadChildren: () =>
      import('./caderno-erros/caderno-erros.routes').then((m) => m.cadernoErrosRoutes),
  },
  {
    path: 'materiais',
    canActivate: [lazyTierAvancadoGuard],
    canActivateChild: [lazyTierAvancadoGuard],
    loadChildren: () =>
      import('./materiais/materiais.routes').then((m) => m.materiaisRoutes),
  },
  {
    path: 'flashcards',
    canActivate: [lazyTierAvancadoGuard],
    canActivateChild: [lazyTierAvancadoGuard],
    loadChildren: () =>
      import('./flashcards/flashcards.routes').then((m) => m.flashcardsRoutes),
  },
  {
    path: 'conectar-ia',
    title: 'Conecte sua IA',
    canActivate: [lazyMcpAlunoGuard, lazyTierAvancadoGuard],
    loadComponent: () =>
      import('./conectar-ia/conectar-ia.component').then((m) => m.ConectarIaComponent),
  },
  {
    path: 'assinatura',
    title: 'Minha assinatura',
    loadComponent: () =>
      import('./assinatura/minha-assinatura.component').then((m) => m.MinhaAssinaturaComponent),
  },
  {
    path: '**',
    title: 'Página não encontrada',
    loadComponent: () =>
      import('../(errors)/nao-encontrado/nao-encontrado.component').then(
        (m) => m.NaoEncontradoComponent,
      ),
  },
];
