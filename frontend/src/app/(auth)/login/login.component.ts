import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { UiButtonComponent } from '../../shared/components/ui/button/ui-button.component';
import { UiInputComponent } from '../../shared/components/ui/input/ui-input.component';
import { BrandPanelComponent } from '../../shared/components/brand-panel/brand-panel.component';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { PrefetchService } from '../../core/services/prefetch.service';
import { ProfileService } from '../../core/services/profile.service';
import { SubscriptionService } from '../../core/services/subscription.service';
import { loginSchema } from '../../core/models/auth.schemas';
import type { AuthErrorCode } from '../../core/models/auth.types';
import { SeoService } from '../../core/seo/seo.service';
import { descreverDesvio } from '../../core/utils/relogio-dispositivo.util';
import { destinoPermitido } from '../../core/utils/destino-pos-login.util';
import { tremer } from '../../core/utils/movimento.util';
import { centralizarCampoAoAbrirTeclado } from '../../core/utils/teclado-mobile.util';

type LoginState = 'idle' | 'error' | 'loading';
type ResendState = 'idle' | 'loading' | 'sent' | 'error';

const RESEND_COOLDOWN_SECONDS = 60;

@Component({
  selector: 'app-login',
  imports: [RouterLink, UiButtonComponent, UiInputComponent, BrandPanelComponent],
  templateUrl: './login.component.html',
  styleUrls: ['../auth-layout.css', './login-splash.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent implements OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(NotificationService);
  private readonly prefetch = inject(PrefetchService);
  private readonly profileService = inject(ProfileService);
  private readonly subscription = inject(SubscriptionService);
  private readonly seo = inject(SeoService);

  private cooldownTimer: ReturnType<typeof setInterval> | null = null;
  private readonly formulario = viewChild<ElementRef<HTMLFormElement>>('formulario');

  /**
   * Splash só na entrada fria do /login (primeira navegação do app, inclusive
   * no HTML pré-renderizado). Vindo do cadastro, do logout ou de outra tela
   * dentro do app, não aparece. É puro CSS e não segura o formulário.
   */
  protected readonly mostrarSplash = signal(!this.router.navigated);

  /** Veio da vitrine de um gabarito: o login já devolve para ele via `?next`. */
  protected readonly vindoDeGabarito = computed(() =>
    destinoPermitido(this.route.snapshot.queryParamMap.get('next')),
  );

  constructor() {
    this.seo.update({
      title: 'Entrar',
      description:
        'Entre no BoraMed e continue treinando: mais de 7.000 questões autorais em simulados de medicina no modelo das provas da Afya.',
      path: '/login',
    });
  }

  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly state = signal<LoginState>('idle');
  protected readonly errorCode = signal<AuthErrorCode | null>(null);
  protected readonly resendState = signal<ResendState>('idle');
  protected readonly resendCooldown = signal(0);

  /**
   * Relógio do aparelho tão fora de hora que a sessão não se sustenta. Vem do
   * AuthService, então aparece também quando a sessão cai dentro do dashboard.
   */
  protected readonly avisoRelogio = computed<string | null>(() => {
    const relogio = this.auth.relogioDesajustado();
    if (!relogio?.critico) return null;
    return descreverDesvio(relogio.desvioMs);
  });

  protected readonly showResend = computed(
    () => this.state() === 'error' && this.errorCode() === 'EMAIL_NOT_CONFIRMED',
  );

  protected readonly emailError = computed<string | null>(() => {
    if (this.state() !== 'error') return null;
    const code = this.errorCode();
    if (code === 'EMAIL_NOT_CONFIRMED') return 'Confirme seu e-mail antes de entrar.';
    return null;
  });

  protected readonly centralizarCampo = centralizarCampoAoAbrirTeclado;

  protected encerrarSplash(evento: AnimationEvent): void {
    // A animação do fundo é a última a terminar; a da logo também borbulha.
    if ((evento.target as Element | null)?.classList.contains('auth-splash__fundo')) {
      this.mostrarSplash.set(false);
    }
  }

  protected readonly passwordError = computed<string | null>(() => {
    if (this.state() !== 'error') return null;
    const code = this.errorCode();
    // E-mail não confirmado já é sinalizado no campo de e-mail; não duplicar
    // com um erro genérico (e enganoso) no campo de senha.
    if (code === 'EMAIL_NOT_CONFIRMED') return null;
    // Explicado no alerta de relógio acima do formulário.
    if (code === 'CLOCK_SKEW') return null;
    if (code === 'INVALID_CREDENTIALS') return 'E-mail ou senha incorretos.';
    if (code === 'RATE_LIMITED') return 'Muitas tentativas. Aguarde alguns minutos.';
    if (code === 'NETWORK_ERROR') return 'Erro de conexão. Tente novamente.';
    return 'Erro inesperado. Tente novamente.';
  });

  protected async handleSubmit(event: SubmitEvent): Promise<void> {
    event.preventDefault();

    const parsed = loginSchema.safeParse({ email: this.email(), password: this.password() });
    if (!parsed.success) {
      this.errorCode.set('INVALID_CREDENTIALS');
      this.state.set('error');
      tremer(this.formulario()?.nativeElement);
      return;
    }

    this.state.set('loading');
    const result = await this.auth.login(parsed.data);

    if (result.ok) {
      this.toast.success('Bem-vindo de volta!');
      const relogio = this.auth.relogioDesajustado();
      if (relogio) {
        this.toast.warning(
          `O relógio do seu aparelho está ${descreverDesvio(relogio.desvioMs)}. Ative data e hora automáticas para não perder a sessão.`,
        );
      }
      this.prefetch.prefetchDashboardRoutes();
      // Aquece em paralelo o que os guards do /dashboard vão exigir; os
      // serviços dedupam, então os guards reaproveitam estas requisições em
      // voo em vez de refazê-las em série durante a navegação.
      void this.profileService.loadProfile();
      void this.subscription.temAssinaturaAtivaServidor();
      void this.router.navigateByUrl(this.returnPath());
    } else {
      this.errorCode.set(result.error);
      this.state.set('error');
      tremer(this.formulario()?.nativeElement);
    }
  }

  protected async handleResend(): Promise<void> {
    if (this.resendState() === 'loading' || this.resendCooldown() > 0) return;

    this.resendState.set('loading');
    const result = await this.auth.resendConfirmation(this.email());

    if (result.ok) {
      this.resendState.set('sent');
      this.toast.success('E-mail de confirmação reenviado.');
      this.startCooldown();
    } else {
      this.resendState.set('error');
      if (result.error === 'RATE_LIMITED') {
        this.toast.error('Muitas tentativas. Aguarde alguns minutos.');
        this.startCooldown();
      } else {
        this.toast.error('Não foi possível reenviar. Tente novamente.');
      }
    }
  }

  private startCooldown(): void {
    this.resendCooldown.set(RESEND_COOLDOWN_SECONDS);
    this.clearCooldownTimer();
    this.cooldownTimer = setInterval(() => {
      const next = this.resendCooldown() - 1;
      this.resendCooldown.set(next);
      if (next <= 0) this.clearCooldownTimer();
    }, 1000);
  }

  private clearCooldownTimer(): void {
    if (this.cooldownTimer !== null) {
      clearInterval(this.cooldownTimer);
      this.cooldownTimer = null;
    }
  }

  ngOnDestroy(): void {
    this.clearCooldownTimer();
  }

  protected async handleGoogleSignIn(): Promise<void> {
    this.state.set('loading');
    const result = await this.auth.signInWithGoogle(this.returnPath());
    if (!result.ok) {
      this.errorCode.set(result.error);
      this.state.set('error');
    }
  }

  private returnPath(): string {
    const next = this.route.snapshot.queryParamMap.get('next');
    return next?.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';
  }
}
