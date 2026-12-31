import { Routes } from '@angular/router';
import {
  lazyAdminGuard,
  lazyAuthGuard,
  lazyBannedAccountGuard,
  lazyGuestGuard,
  lazyRootRedirectGuard,
  lazyNivelPagoGuard,
  lazyPlanosPublicoGuard,
  lazyTierAvancadoGuard,
} from './core/guards/lazy-route-guards';
import { oauthRedirectGuard } from './core/guards/oauth-redirect.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    data: { seoTitle: true },
    // OAuth tem prioridade para que um `?code=` nunca seja interpretado como
    // uma sessão comum e a landing não apareça durante o callback.
    canActivate: [oauthRedirectGuard, lazyRootRedirectGuard],
    loadComponent: () =>
      import('./(marketing)/landing/landing.component').then((m) => m.LandingComponent),
  },
  {
    path: 'login',
    data: { seoTitle: true },
    canActivate: [lazyGuestGuard],
    loadComponent: () =>
      import('./(auth)/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'cadastro',
    data: { seoTitle: true },
    canActivate: [lazyGuestGuard],
    loadComponent: () =>
      import('./(auth)/cadastro/cadastro.component').then((m) => m.CadastroComponent),
  },
  {
    path: 'recuperar-senha',
    title: 'Recuperar senha',
    canActivate: [lazyGuestGuard],
    loadComponent: () =>
      import('./(auth)/recuperar-senha/recuperar-senha.component').then(
        (m) => m.RecuperarSenhaComponent,
      ),
  },
  {
    path: 'redefinir-senha',
    title: 'Redefinir senha',
    loadComponent: () =>
      import('./(auth)/redefinir-senha/redefinir-senha.component').then(
        (m) => m.RedefinirSenhaComponent,
      ),
  },
  {
    path: 'conta-suspensa',
    title: 'Conta suspensa',
    canActivate: [lazyBannedAccountGuard],
    loadComponent: () =>
      import('./(auth)/conta-suspensa/conta-suspensa.component').then(
        (m) => m.ContaSuspensaComponent,
      ),
  },
  {
    // Sem paywall na raiz do dashboard: desde o plano gratuito, qualquer
    // autenticado entra no app. O gating desceu para as RPCs
    // (`iniciar_tentativa` com P0015/P0016, RLS de questao/materiais/flashcards)
    // e para o `tierAvancadoGuard` nas rotas de materiais, flashcards e montar
    // simulado — ver dashboard.routes.ts.
    path: 'dashboard',
    title: 'Painel',
    canActivate: [lazyAuthGuard],
    data: { preload: true },
    loadComponent: () =>
      import('./(dashboard)/dashboard.component').then((m) => m.DashboardComponent),
    loadChildren: () =>
      import('./(dashboard)/dashboard.routes').then((m) => m.dashboardRoutes),
  },
  {
    // `planosPublicoGuard` ANTES do `authGuard`: um link só (`/planos`) atende
    // aos dois estados de sessão. Logado, cai na tela de planos do app; sem
    // sessão, vai para a seção de planos da landing, que é pública, em vez de
    // parar no /login e terminar no /dashboard sem ver a oferta.
    path: 'planos',
    title: 'Planos',
    canActivate: [lazyPlanosPublicoGuard, lazyAuthGuard],
    loadComponent: () =>
      import('./(assinatura)/planos/planos.component').then((m) => m.PlanosComponent),
  },
  {
    path: 'checkout/status/:intencaoId',
    title: 'Status do pagamento',
    canActivate: [lazyAuthGuard],
    loadComponent: () =>
      import('./(assinatura)/checkout/pagamento-status.component').then(
        (m) => m.PagamentoStatusComponent,
      ),
  },
  {
    path: 'checkout/:plano',
    title: 'Finalizar assinatura',
    canActivate: [lazyAuthGuard],
    loadComponent: () =>
      import('./(assinatura)/checkout/checkout.component').then((m) => m.CheckoutComponent),
  },
  {
    // Rota LEGADA (redirect do Checkout Pro): permanece durante a janela de
    // observação para checkouts em voo. Remoção prevista na F8.
    path: 'assinatura/retorno',
    title: 'Retorno do pagamento',
    loadComponent: () =>
      import('./(assinatura)/retorno/assinatura-retorno.component').then(
        (m) => m.AssinaturaRetornoComponent,
      ),
  },
  {
    path: 'auth/callback',
    title: 'Entrando',
    loadComponent: () =>
      import('./(auth)/auth-callback/auth-callback.component').then((m) => m.AuthCallbackComponent),
  },
  {
    path: 'oauth/consent',
    title: 'Autorizar conexão MCP',
    loadComponent: () =>
      import('./(auth)/oauth-consent/oauth-consent.component').then((m) => m.OauthConsentComponent),
  },
  {
    path: 'auth/confirmar',
    title: 'Confirmar e-mail',
    loadComponent: () =>
      import('./(auth)/confirmar/confirmar-email.component').then((m) => m.ConfirmarEmailComponent),
  },
  {
    // Impressão do simulado MONTADO (personalizado, gerado em /dashboard/simulados/montar)
    // — sempre exclusiva do plano Avançado (gerar_simulado_impressao bloqueia
    // essencial incondicionalmente), daí o guard de tier aqui.
    path: 'imprimir/simulado/montado',
    title: 'Imprimir simulado',
    canActivate: [lazyAuthGuard, lazyTierAvancadoGuard],
    data: { modo: 'efemero' },
    loadComponent: () =>
      import('./(impressao)/simulado-impressao.component').then((m) => m.SimuladoImpressaoComponent),
  },
  {
    // Impressão de prova PRONTA por id: pode ser um treino nacional (liberado
    // para o essencial) ou processual/laboratório (só avançado) — a checagem
    // de tier é condicional ao formato da prova, então acontece dentro da RPC
    // `get_simulado_impressao` (P0015), não neste guard estático de rota.
    path: 'imprimir/simulado/:provaId',
    title: 'Imprimir simulado',
    canActivate: [lazyAuthGuard, lazyNivelPagoGuard],
    loadComponent: () =>
      import('./(impressao)/simulado-impressao.component').then((m) => m.SimuladoImpressaoComponent),
  },
  {
    // Prestação de contas de comissão em A4 (vira PDF pelo "Salvar como PDF").
    // Fora do shell do /admin de propósito: o documento tem que sair limpo,
    // sem sidebar nem topbar. O guard de admin continua valendo.
    path: 'imprimir/comissao/:cupomId/:competencia',
    title: 'Prestação de contas',
    canActivate: [lazyAdminGuard],
    loadComponent: () =>
      import('./(impressao)/comissao-impressao.component').then(
        (m) => m.ComissaoImpressaoComponent,
      ),
  },
  {
    path: 'admin',
    title: 'Admin',
    canActivate: [lazyAdminGuard],
    loadComponent: () =>
      import('./(admin)/admin.component').then((m) => m.AdminComponent),
    loadChildren: () =>
      import('./(admin)/admin.routes').then((m) => m.adminRoutes),
  },
  {
    path: 'guias',
    data: { seoTitle: true },
    loadComponent: () =>
      import('./(marketing)/guias/guias-list.component').then((m) => m.GuiasListComponent),
  },
  {
    path: 'guias/:slug',
    data: { seoTitle: true },
    loadComponent: () =>
      import('./(marketing)/guias/guia-detail.component').then((m) => m.GuiaDetailComponent),
  },
  {
    // SEO programático para o aluno da Afya: hub, período e disciplina.
    // Dados em (marketing)/medicina-afya/acervo-seo.json (docs/seo.md).
    path: 'medicina-afya',
    data: { seoTitle: true },
    loadComponent: () =>
      import('./(marketing)/medicina-afya/medicina-afya-hub.component').then((m) => m.MedicinaAfyaHubComponent),
  },
  {
    path: 'medicina-afya/:periodo',
    data: { seoTitle: true },
    loadComponent: () =>
      import('./(marketing)/medicina-afya/medicina-afya-periodo.component').then((m) => m.MedicinaAfyaPeriodoComponent),
  },
  {
    path: 'medicina-afya/:periodo/:disciplina',
    data: { seoTitle: true },
    loadComponent: () =>
      import('./(marketing)/medicina-afya/medicina-afya-disciplina.component').then(
        (m) => m.MedicinaAfyaDisciplinaComponent,
      ),
  },
  {
    // Gabaritos extraoficiais: a lista é pública; ver as respostas exige conta.
    // Dentro do app as telas vivem em /dashboard/gabaritos (`data.embutido`).
    path: 'gabaritos',
    data: { seoTitle: true },
    loadComponent: () =>
      import('./(marketing)/gabaritos/gabaritos-lista.component').then((m) => m.GabaritosListaComponent),
  },
  {
    // Link que circula nos grupos. Sem conta, é a vitrine com convite ao
    // cadastro (as respostas exigem login); logado, leva ao gabarito no app.
    path: 'gabaritos/:slug',
    data: { seoTitle: true },
    loadComponent: () =>
      import('./(marketing)/gabaritos/gabarito-vitrine.component').then((m) => m.GabaritoVitrineComponent),
  },
  {
    path: 'politica-de-privacidade',
    data: { seoTitle: true },
    loadComponent: () =>
      import('./(legal)/politica-de-privacidade/politica-de-privacidade.component').then(
        (m) => m.PoliticaDePrivacidadeComponent,
      ),
  },
  {
    // Opt-out das campanhas de e-mail — público, sem sessão (link do rodapé).
    path: 'descadastrar',
    title: 'Descadastrar e-mails',
    loadComponent: () =>
      import('./(legal)/descadastrar/descadastrar.component').then(
        (m) => m.DescadastrarComponent,
      ),
  },
  {
    path: 'termos-de-uso',
    data: { seoTitle: true },
    loadComponent: () =>
      import('./(legal)/termos-de-uso/termos-de-uso.component').then((m) => m.TermosDeUsoComponent),
  },
  { path: 'sem-permissao', title: 'Sem permissão', loadComponent: () => import('./(errors)/sem-permissao/sem-permissao.component').then(m => m.SemPermissaoComponent) },
  { path: 'erro', title: 'Erro inesperado', loadComponent: () => import('./(errors)/erro-servidor/erro-servidor.component').then(m => m.ErroServidorComponent) },
  { path: '**', title: 'Página não encontrada', loadComponent: () => import('./(errors)/nao-encontrado/nao-encontrado.component').then(m => m.NaoEncontradoComponent) },
];
