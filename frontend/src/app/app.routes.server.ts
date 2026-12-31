import { RenderMode, ServerRoute } from '@angular/ssr';

import { getGuiaSlugs } from './(marketing)/guias/guias.data';
import { DISCIPLINAS, PERIODOS, slugPeriodo } from './(marketing)/medicina-afya/medicina-afya.data';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'guias', renderMode: RenderMode.Prerender },
  {
    path: 'guias/:slug',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => getGuiaSlugs().map((slug) => ({ slug })),
  },
  { path: 'medicina-afya', renderMode: RenderMode.Prerender },
  {
    path: 'medicina-afya/:periodo',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => PERIODOS.map((p) => ({ periodo: slugPeriodo(p) })),
  },
  {
    path: 'medicina-afya/:periodo/:disciplina',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => DISCIPLINAS.map((d) => ({ periodo: slugPeriodo(d.periodo), disciplina: d.slug })),
  },
  // Gabaritos: SSR por requisição (não prerender) — um gabarito publicado agora
  // precisa aparecer sem novo build, e o HTML do servidor já sai com título/OG
  // da prova para o preview do link no WhatsApp.
  { path: 'gabaritos', renderMode: RenderMode.Server },
  { path: 'gabaritos/:slug', renderMode: RenderMode.Server },
  { path: 'login', renderMode: RenderMode.Prerender },
  { path: 'cadastro', renderMode: RenderMode.Prerender },
  { path: 'recuperar-senha', renderMode: RenderMode.Prerender },
  { path: 'auth/callback', renderMode: RenderMode.Client },
  { path: 'redefinir-senha', renderMode: RenderMode.Client },
  // Depende do ?token= da query string e do Supabase no browser.
  { path: 'descadastrar', renderMode: RenderMode.Client },
  { path: 'sem-permissao', renderMode: RenderMode.Prerender },
  { path: 'erro', renderMode: RenderMode.Prerender },
  { path: 'admin/**', renderMode: RenderMode.Client },
  { path: 'admin', renderMode: RenderMode.Client },
  // SSR por requisição (como o dashboard): o servidor tem a sessão pelo cookie
  // e devolve a tela já com os preços. Era Client e ficava ~8s em branco no 4G.
  // Nunca Prerender: o HTML de build não tem usuário, e o carregamento frio
  // (link direto, F5, e-mail) caía no /login e terminava no /dashboard.
  { path: 'planos', renderMode: RenderMode.Server },
  // Checkout embutido: 100% client-side (Bricks do MP + sessão do usuário).
  { path: 'checkout/status/:intencaoId', renderMode: RenderMode.Client },
  { path: 'checkout/:plano', renderMode: RenderMode.Client },
  { path: 'imprimir/comissao/:cupomId/:competencia', renderMode: RenderMode.Client },
  { path: 'imprimir/simulado/montado', renderMode: RenderMode.Client },
  { path: 'imprimir/simulado/:provaId', renderMode: RenderMode.Client },
  // Client: em produção o painel sempre foi entregue como CSR (o fallback de
  // proxy acima mascarava o Server). Ligar o SSR do painel é um passo próprio,
  // com custo de função e de consultas ao Supabase por abertura.
  { path: 'dashboard/**', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Prerender },
];
