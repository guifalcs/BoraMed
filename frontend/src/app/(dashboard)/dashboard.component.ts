import { ChangeDetectionStrategy, Component, PLATFORM_ID, computed, effect, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { BookOpen, BookX, Calculator, CreditCard, FileCheck2, History, Sparkles, Home, Layers, Library, LogOut, LucideIconData, MessageCircle, Settings, Trophy, User } from 'lucide-angular';
import { UiIconComponent } from '../shared/components/ui/icon/ui-icon.component';
import { UiAvatarComponent } from '../shared/components/ui/avatar/ui-avatar.component';
import { OnboardingTourComponent } from '../shared/components/onboarding-tour/onboarding-tour.component';
import { ImpersonationBannerComponent } from '../shared/components/impersonation-banner/impersonation-banner.component';
import { AuthService } from '../core/services/auth.service';
import { NotificationService } from '../core/services/notification.service';
import { ProfileService } from '../core/services/profile.service';
import { SubscriptionService } from '../core/services/subscription.service';
import { TentativaService } from '../core/services/tentativa.service';
import { OnboardingService } from '../core/services/onboarding.service';
import { AvisoService } from '../core/services/aviso.service';
import { PesquisaService } from '../core/services/pesquisa.service';
import { AppNotificacaoService } from '../core/services/app-notification.service';
import { AvisoModalComponent } from '../shared/components/aviso-modal/aviso-modal.component';
import { PesquisaModalComponent } from '../shared/components/pesquisa-modal/pesquisa-modal.component';
import { NotificacoesSinoComponent } from '../shared/components/notificacoes-sino/notificacoes-sino.component';
import { SuporteWidgetComponent } from '../shared/components/suporte-widget/suporte-widget.component';
import { ImageViewerComponent } from '../shared/components/image-viewer/image-viewer.component';
import { FocoModoService } from '../core/services/foco-modo.service';
import { PaywallService } from '../core/services/paywall.service';
import { GabaritoProvaService } from '../core/services/gabarito-prova.service';
import { consumirDestinoPosLogin } from '../core/utils/destino-pos-login.util';

/** Gabarito publicado há menos disso acende a bolinha de novidade no menu. */
const JANELA_NOVIDADE_GABARITO_MS = 24 * 60 * 60 * 1000;
import { AcessoService } from '../core/services/acesso.service';
import { PaywallModalComponent } from '../shared/components/paywall-modal/paywall-modal.component';
import { DadosObrigatoriosModalComponent } from '../shared/components/dados-obrigatorios-modal/dados-obrigatorios-modal.component';
import { UpgradeBadgeComponent } from '../shared/components/upgrade-badge/upgrade-badge.component';
import { UpgradeCardComponent } from '../shared/components/upgrade-card/upgrade-card.component';
import type { PaywallContexto } from '../core/models/paywall.types';
import type { NivelAcesso } from '../core/models/subscription.types';
import { RetomaSaidaDirective } from '../shared/directives/retoma-saida.directive';

interface NavItem {
  label: string;
  icon: LucideIconData;
  route: string;
  exact?: boolean;
  onboardingTarget?: string;
  /** Exclusivo do plano Avançado: nos demais níveis aparece bloqueado. */
  requerAvancado?: boolean;
  /** Exclusivo de contas pagas (Essencial ou Avançado): só o gratuito fica bloqueado. */
  requerPago?: boolean;
  /** Contexto usado pelo paywall quando o item está bloqueado. */
  paywall?: PaywallContexto;
  /**
   * Módulo que não cabe na barra inferior do mobile (ela já é cheia hoje) —
   * some da barra e passa a aparecer na seção "Módulos" do menu do perfil.
   * Novo módulo entra aqui em vez de virar mais uma exceção hardcoded no
   * template do menu mobile.
   */
  ocultoNaBarraMobile?: boolean;
  /**
   * Módulo com selo "Novo" ao lado do rótulo. Hoje só Gabaritos: aparece
   * quando há gabarito publicado nas últimas 24h.
   */
  novidade?: 'gabaritos';
}

/** NavItem já resolvido contra o nível de acesso do usuário. */
interface NavItemEstado extends NavItem {
  bloqueado: boolean;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  host: { '(document:keydown.escape)': 'fecharMenu()' },
  imports: [RetomaSaidaDirective, RouterOutlet, RouterLink, RouterLinkActive, UiIconComponent, UiAvatarComponent, OnboardingTourComponent, ImpersonationBannerComponent, AvisoModalComponent, PesquisaModalComponent, NotificacoesSinoComponent, SuporteWidgetComponent, ImageViewerComponent, PaywallModalComponent, DadosObrigatoriosModalComponent, UpgradeBadgeComponent, UpgradeCardComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(NotificationService);
  protected readonly profileService = inject(ProfileService);
  private readonly subscriptionService = inject(SubscriptionService);
  private readonly tentativaService = inject(TentativaService);
  private readonly router = inject(Router);
  protected readonly onboarding = inject(OnboardingService);
  private readonly avisoService = inject(AvisoService);
  private readonly pesquisaService = inject(PesquisaService);
  private readonly notifService = inject(AppNotificacaoService);
  protected readonly focoMode = inject(FocoModoService);
  private readonly paywall = inject(PaywallService);
  private readonly gabaritoService = inject(GabaritoProvaService);

  /** Publicação mais recente de gabarito (selo de novidade no menu). */
  private readonly ultimoGabaritoEm = signal<string | null>(null);
  private readonly gabaritoNovo = computed(() => {
    const iso = this.ultimoGabaritoEm();
    return !!iso && Date.now() - new Date(iso).getTime() < JANELA_NOVIDADE_GABARITO_MS;
  });

  /** Só quando o item de Gabaritos está no menu do perfil (fora da barra inferior). */
  protected readonly gabaritoNovoMobile = computed(
    () => this.gabaritoNovo() && this.navItems.some((i) => i.novidade === 'gabaritos' && i.ocultoNaBarraMobile),
  );

  protected readonly iconNovo = Sparkles;

  protected temNovidade(item: NavItem): boolean {
    return item.novidade === 'gabaritos' && this.gabaritoNovo();
  }
  private readonly acesso = inject(AcessoService);

  protected readonly logOutIcon = LogOut;
  protected readonly userIcon = User;
  protected readonly settingsIcon = Settings;
  protected readonly creditCardIcon = CreditCard;
  protected readonly communityIcon = MessageCircle;
  protected readonly WHATSAPP_COMMUNITY_URL = 'https://chat.whatsapp.com/JriNxPNzlmp3JJLTrL9rFi';
  protected readonly isAdmin = computed(() => {
    const papel = this.profileService.profile()?.papel;
    return papel === 'admin' || papel === 'super_admin';
  });
  protected readonly roleLabel = computed(() => {
    const papel = this.profileService.profile()?.papel;
    if (papel === 'super_admin') return 'Super Admin';
    if (papel === 'admin') return 'Admin';
    return 'Aluno';
  });
  protected readonly profile = this.profileService.profile;
  protected readonly primeiroNome = computed(() => {
    const nome = this.profileService.profile()?.nome_completo?.trim();
    if (nome) return nome.split(/\s+/)[0];
    return this.auth.user()?.email ?? '';
  });
  protected readonly user = this.auth.user;
  protected readonly menuAberto = signal(false);
  protected readonly impersonando = this.auth.impersonando;

  // Nível buscado sob demanda (RPC cacheada em SubscriptionService), nunca no
  // boot bloqueante — enquanto desconhecido (null), nada aparece bloqueado,
  // para o assinante não ver um flash de cadeado. O acesso real continua
  // protegido pelo tierAvancadoGuard nas rotas e pelos gates das RPCs.
  private readonly nivel = signal<NivelAcesso | null>(null);

  protected readonly statusAcesso = this.subscriptionService.statusAcesso;

  /**
   * Itens de menu já resolvidos contra o nível. Recursos do plano Avançado
   * passam a aparecer BLOQUEADOS em vez de sumirem: esconder o recurso esconde
   * junto o motivo para assinar.
   */
  protected readonly navItens = computed<NavItemEstado[]>(() => {
    const nivel = this.nivel();
    const bloqueiaAvancado = nivel !== null && nivel !== 'avancado';
    const bloqueiaPago = nivel === 'gratuito';
    return this.navItems.map((item) => ({
      ...item,
      bloqueado:
        (item.requerAvancado === true && bloqueiaAvancado) ||
        (item.requerPago === true && bloqueiaPago),
    }));
  });

  /** Só o plano gratuito tem contador de tentativas para exibir. */
  protected readonly mostrarUpgradeCard = computed(() => {
    const nivel = this.nivel();
    return nivel === 'gratuito' || nivel === 'essencial';
  });

  protected readonly upgradeCardTexto = computed(() =>
    this.nivel() === 'gratuito'
      ? { titulo: 'Desbloqueie tudo', descricao: 'Simulados sem limite, materiais e flashcards.' }
      : { titulo: 'Vá para o Avançado', descricao: 'Materiais, flashcards e simulados por tema.' },
  );

  protected readonly provasRoute = computed<string[]>(() => {
    const t = this.tentativaService.tentativaAtiva();
    if (t && t.status !== 'finalizada' && t.modo !== 'visualizar') {
      return ['/dashboard/simulados', t.prova_id ?? 'removida', 'tentativa', t.id];
    }
    return ['/dashboard/simulados'];
  });

  constructor() {
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      effect(() => {
        if (this.auth.user() && !this.auth.impersonando()) {
          // Só fora de impersonação: durante o suporte o IP é o do admin e
          // poluiria o monitoramento de contas compartilhadas.
          this.acesso.iniciar();
          void this.profileService.loadProfile();
          void this.onboarding.load();
          void this.tentativaService.hidratarTentativaAtiva();
          // Encadeado de propósito: a pesquisa só é buscada se não houver
          // aviso na fila (ver PesquisaService.verificar).
          void this.avisoService
            .verificarAvisos()
            .then(() => this.pesquisaService.verificar());
          void this.notifService.carregar();
          void this.gabaritoService.ultimoPublicadoEm().then((iso) => this.ultimoGabaritoEm.set(iso));
          // Veio da vitrine de um gabarito (cadastro + confirmação de e-mail
          // sempre caem em /dashboard): abre o gabarito que a pessoa foi buscar.
          const destino = consumirDestinoPosLogin();
          if (destino && this.router.url.split('?')[0] !== destino) {
            void this.router.navigateByUrl(destino, { replaceUrl: true });
          }
          void this.subscriptionService.statusAcessoServidor().then((s) => this.nivel.set(s.nivel));
        } else if (this.auth.user() && this.auth.impersonando()) {
          void this.profileService.loadProfile();
          void this.tentativaService.hidratarTentativaAtiva();
          void this.subscriptionService.statusAcessoServidor().then((s) => this.nivel.set(s.nivel));
        }
      });
    }
  }

  protected toggleMenu(): void {
    this.menuAberto.update(v => !v);
  }

  protected fecharMenu(): void {
    this.menuAberto.set(false);
  }

  protected async handleVoltarParaAdmin(): Promise<void> {
    await this.auth.voltarParaAdmin();
  }

  protected async handleSignOut(): Promise<void> {
    this.fecharMenu();
    this.toast.success('Sessão encerrada. Até logo!');
    await this.auth.signOut();
  }

  protected async handleOnboardingNext(): Promise<void> {
    await this.onboarding.next();
  }

  protected async handleOnboardingBack(): Promise<void> {
    await this.onboarding.previous();
  }

  protected async handleOnboardingSkip(): Promise<void> {
    await this.onboarding.skip();
  }

  protected async handleOnboardingComplete(): Promise<void> {
    const route = this.onboarding.activeStep()?.route;
    await this.onboarding.complete();
    if (route) {
      await this.router.navigateByUrl(route);
    }
  }

  protected readonly navItems: NavItem[] = [
    { label: 'Início', icon: Home, route: '/dashboard', exact: true },
    { label: 'Simulados', icon: BookOpen, route: '/dashboard/simulados', onboardingTarget: 'nav-simulados' },
    { label: 'Materiais', icon: Library, route: '/dashboard/materiais', requerAvancado: true, paywall: 'materiais' },
    { label: 'Flashcards', icon: Layers, route: '/dashboard/flashcards', requerAvancado: true, paywall: 'flashcards' },
    { label: 'Competitivo', icon: Trophy, route: '/dashboard/competitivo', onboardingTarget: 'nav-competitivo' },
    { label: 'Minhas notas', icon: Calculator, route: '/dashboard/notas', ocultoNaBarraMobile: true },
    { label: 'Gabaritos', icon: FileCheck2, route: '/dashboard/gabaritos', ocultoNaBarraMobile: true, novidade: 'gabaritos' },
    { label: 'Histórico', icon: History, route: '/dashboard/historico', onboardingTarget: 'nav-historico', ocultoNaBarraMobile: true },
    { label: 'Caderno de Erros', icon: BookX, route: '/dashboard/caderno-de-erros', ocultoNaBarraMobile: true, requerPago: true, paywall: 'recurso-pago' },
  ];

  // No mobile, módulos com `ocultoNaBarraMobile` saem da barra inferior — ela
  // não comporta todos os módulos em telas estreitas (ex.: iPhone 15) — e
  // passam a aparecer na seção "Módulos" do menu do perfil (ver
  // `perfilMenuModulos` e a seção "Módulos" do `.mobile-menu`). Início troca
  // de posição com Materiais para ficar no centro da barra.
  //
  // Derivado de `navItens` (e não do array cru) porque antes era uma lista
  // estática: o filtro de tier valia só para a sidebar e a barra inferior
  // seguia mostrando os itens pagos como se estivessem liberados.
  protected readonly bottomNavItens = computed<NavItemEstado[]>(() => {
    const itens = this.navItens().filter((item) => !item.ocultoNaBarraMobile);
    const inicio = itens.findIndex((item) => item.route === '/dashboard');
    const materiais = itens.findIndex((item) => item.route === '/dashboard/materiais');
    if (inicio !== -1 && materiais !== -1) {
      [itens[inicio], itens[materiais]] = [itens[materiais], itens[inicio]];
    }
    return itens;
  });

  /** Mesmos módulos escondidos da barra inferior, para a seção "Módulos" do menu do perfil no mobile. */
  protected readonly perfilMenuModulos = computed<NavItemEstado[]>(() =>
    this.navItens().filter((item) => item.ocultoNaBarraMobile),
  );

  /** Abre o upsell no contexto do item bloqueado que o usuário tocou. */
  protected abrirPaywall(item: NavItemEstado): void {
    this.fecharMenu();
    this.paywall.abrir(item.paywall ?? 'recurso-pago');
  }
}
