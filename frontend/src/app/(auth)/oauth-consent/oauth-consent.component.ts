import { ChangeDetectionStrategy, Component, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import { SubscriptionService } from '../../core/services/subscription.service';
import { SupabaseService } from '../../core/services/supabase.service';
import type { NivelAcesso } from '../../core/models/subscription.types';

const EMAIL_ADMIN_MCP = 'arthurcoelho3524@gmail.com';

export type DecisaoConsentimento =
  | { modo: 'admin' | 'aluno' }
  | { bloqueio: 'banido' | 'plano' | 'breve' };

/**
 * Quem pode autorizar uma IA. A conta admin do MCP editorial mantém o fluxo
 * antigo; os demais entram como aluno: ativo, plano Avançado e flag ligada
 * (admin passa pela flag). A página não sabe qual recurso está sendo
 * autorizado: o admin do conteúdo recusa não-admin do lado do servidor.
 */
export function decidirConsentimento(c: {
  email: string | undefined;
  papel: string | undefined;
  banido: boolean;
  nivel: NivelAcesso;
  flagAluno: boolean;
}): DecisaoConsentimento {
  const admin = c.papel === 'admin' || c.papel === 'super_admin';
  if (c.banido) return { bloqueio: 'banido' };
  if (admin && c.email?.toLowerCase() === EMAIL_ADMIN_MCP) return { modo: 'admin' };
  if (!c.flagAluno && !admin) return { bloqueio: 'breve' };
  if (c.nivel !== 'avancado') return { bloqueio: 'plano' };
  return { modo: 'aluno' };
}

type ConsentDetails = {
  authorization_id: string;
  redirect_uri: string;
  scope: string;
  client: { name: string; description?: string; uri?: string };
};

const MENSAGEM_BLOQUEIO = {
  banido: 'Esta conta está suspensa e não pode conectar uma IA.',
  plano: 'Conectar sua IA ao BoraMed é um recurso do plano Avançado.',
  breve: 'Conectar sua IA ao BoraMed ainda não está disponível. Em breve.',
} as const;

@Component({
  selector: 'app-oauth-consent',
  standalone: true,
  imports: [RouterLink],
  template: `
    <main class="flex min-h-svh items-center justify-center bg-slate-50 px-4 py-10">
      <section class="bm-cartao animate-rise-in w-full max-w-lg p-7 sm:p-9">
        <img src="brand/logo.webp" alt="BoraMed" class="mb-8 h-8 w-auto" width="400" height="128" />
        @if (loading()) {
          <p class="text-sm text-slate-600">Verificando solicitação de acesso…</p>
        } @else if (error()) {
          <h1 class="text-2xl font-extrabold text-slate-900">{{ bloqueio() === 'breve' ? 'Em breve' : 'Não foi possível autorizar' }}</h1>
          <p class="mt-3 text-sm text-slate-600">{{ error() }}</p>
          @if (bloqueio() === 'plano') {
            <a routerLink="/planos" [queryParams]="{ origem: 'conectar-ia' }" class="mt-5 inline-flex min-h-11 items-center rounded-full bg-[var(--color-action)] px-5 text-sm font-semibold text-white transition-transform active:scale-95">Conhecer o plano Avançado</a>
          } @else if (estaLogado() && !bloqueio()) {
            <button class="mt-5 min-h-11 rounded-full bg-[var(--color-surface-2)] px-5 text-sm font-semibold text-slate-900 transition-transform active:scale-95" (click)="trocarConta()">Sair e entrar com a conta autorizada</button>
          }
        } @else if (details()) {
          <p class="text-sm font-semibold text-[var(--color-text-muted)]">Conexão segura</p>
          <h1 class="mt-1 text-3xl font-extrabold leading-tight text-slate-900">Conectar {{ details()!.client.name }} ao BoraMed</h1>
          @if (modo() === 'admin') {
            <p class="mt-3 text-sm leading-6 text-slate-600">
              O aplicativo poderá consultar o acervo editorial e criar conteúdo. Alterações e exclusões ficam limitadas ao conteúdo criado por você por meio do BoraMed MCP.
            </p>
          } @else {
            <p class="mt-3 text-sm leading-6 text-slate-600">
              A IA poderá consultar seu desempenho e suas notas, gerar simulados, revisar os simulados que você finalizou e criar flashcards na sua conta. Esses dados vão para a IA que você escolheu.
            </p>
          }
          <dl class="mt-6 space-y-4 rounded-2xl bg-[var(--color-surface-2)] p-4 text-sm">
            <div><dt class="font-semibold text-[var(--color-text-muted)]">Conta</dt><dd class="mt-1 text-slate-900">{{ email() }}</dd></div>
            <div><dt class="font-semibold text-[var(--color-text-muted)]">Aplicativo</dt><dd class="mt-1 text-slate-900">{{ details()!.client.name }}</dd></div>
            <div><dt class="font-semibold text-[var(--color-text-muted)]">Permissões solicitadas</dt><dd class="mt-1 text-slate-900">{{ scopes() }}</dd></div>
            <div><dt class="font-semibold text-[var(--color-text-muted)]">Retorno</dt><dd class="mt-1 break-all text-slate-900">{{ details()!.redirect_uri }}</dd></div>
          </dl>
          <p class="mt-5 text-xs leading-5 text-slate-500">{{ modo() === 'admin' ? 'Você pode revogar essa conexão depois nas configurações de segurança da sua conta.' : 'Você pode revogar essa conexão quando quiser, na página Conecte sua IA do BoraMed.' }}</p>
          <div class="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button class="min-h-12 rounded-full bg-[var(--color-surface-2)] px-6 text-sm font-semibold text-slate-900 transition-transform active:scale-95 disabled:opacity-50" [disabled]="busy()" (click)="decide(false)">Recusar</button>
            <button class="min-h-12 rounded-full bg-[var(--color-action)] px-6 text-sm font-semibold text-white shadow-[0_8px_16px_-8px_rgba(37,84,220,0.7)] transition-transform active:scale-95 disabled:opacity-50" [disabled]="busy()" (click)="decide(true)">{{ busy() ? 'Processando…' : 'Autorizar conexão' }}</button>
          </div>
        }
      </section>
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OauthConsentComponent implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly supabase = inject(SupabaseService).client;
  private readonly subscription = inject(SubscriptionService);
  readonly modo = signal<'admin' | 'aluno'>('aluno');
  /** Por que a conta não pode autorizar (muda o botão e o título); `null` em erro genérico. */
  readonly bloqueio = signal<'banido' | 'plano' | 'breve' | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly email = signal('');
  readonly details = signal<ConsentDetails | null>(null);
  readonly scopes = () => this.details()?.scope.split(' ').filter(Boolean).join(', ') || (this.modo() === 'admin' ? 'Acesso MCP ao conteúdo editorial' : 'Acesso aos seus dados do BoraMed');
  readonly estaLogado = this.auth.isAuthenticated;

  async ngOnInit(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) return;
    const authorizationId = this.route.snapshot.queryParamMap.get('authorization_id');
    if (!authorizationId || authorizationId.length > 200) {
      this.loading.set(false);
      this.error.set('O identificador de autorização está ausente ou inválido. Inicie a conexão novamente pelo aplicativo de IA.');
      return;
    }
    await this.auth.initialize();
    if (!this.auth.isAuthenticated()) {
      const next = `/oauth/consent?authorization_id=${encodeURIComponent(authorizationId)}`;
      await this.router.navigate(['/login'], { queryParams: { next } });
      return;
    }
    const { data: userData, error: userError } = await this.supabase.auth.getUser();
    const user = userData.user;
    if (userError || !user) {
      this.loading.set(false);
      this.error.set('Não foi possível confirmar sua sessão. Entre novamente e tente conectar.');
      return;
    }
    const { data: profile } = await this.supabase.from('profiles').select('papel,banido').eq('id', user.id).maybeSingle();
    if (!profile) {
      this.loading.set(false);
      this.error.set('Não foi possível confirmar sua conta. Tente novamente.');
      return;
    }
    const decisao = decidirConsentimento({
      email: user.email,
      papel: profile.papel,
      banido: !!profile.banido,
      nivel: await this.subscription.nivelAcessoServidor(),
      flagAluno: environment.mcpAluno,
    });
    if ('bloqueio' in decisao) {
      this.loading.set(false);
      this.bloqueio.set(decisao.bloqueio);
      this.error.set(MENSAGEM_BLOQUEIO[decisao.bloqueio]);
      return;
    }
    this.modo.set(decisao.modo);
    this.email.set(user.email ?? '');
    const { data, error } = await this.supabase.auth.oauth.getAuthorizationDetails(authorizationId);
    if (error) {
      this.loading.set(false);
      this.error.set('A solicitação expirou ou não é mais válida. Feche esta página e inicie a conexão novamente.');
      return;
    }
    if (!('authorization_id' in data)) {
      window.location.replace(data.redirect_url);
      return;
    }
    if (data.user.id !== user.id || data.user.email.toLowerCase() !== user.email?.toLowerCase()) {
      this.loading.set(false);
      this.error.set('A solicitação de autorização não corresponde à sessão ativa. Entre novamente e tente conectar.');
      return;
    }
    this.details.set(data);
    this.loading.set(false);
  }

  async decide(approve: boolean): Promise<void> {
    const details = this.details();
    if (!details || this.busy()) return;
    this.busy.set(true);
    const decision = approve
      ? await this.supabase.auth.oauth.approveAuthorization(details.authorization_id, { skipBrowserRedirect: true })
      : await this.supabase.auth.oauth.denyAuthorization(details.authorization_id, { skipBrowserRedirect: true });
    if (decision.error) {
      this.busy.set(false);
      this.error.set('Não foi possível registrar sua decisão. Atualize a página e tente novamente.');
      this.details.set(null);
      return;
    }
    window.location.replace(decision.data.redirect_url);
  }

  async trocarConta(): Promise<void> {
    const authorizationId = this.route.snapshot.queryParamMap.get('authorization_id');
    await this.supabase.auth.signOut();
    const next = authorizationId
      ? `/oauth/consent?authorization_id=${encodeURIComponent(authorizationId)}`
      : '/oauth/consent';
    await this.router.navigate(['/login'], { queryParams: { next }, replaceUrl: true });
  }
}
