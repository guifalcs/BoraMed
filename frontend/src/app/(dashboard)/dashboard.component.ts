import { ChangeDetectionStrategy, Component, PLATFORM_ID, computed, effect, inject, signal, untracked } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { LucideIconData, Settings } from 'lucide-angular';
import { CreditCard, LogOut, User } from '../shared/icons/bm-icons';
import { BmAurora, BmCadernoErros, BmCompetitivo, BmConectarIa, BmFlashcards, BmGabaritos, BmHistorico, BmInicio, BmMateriais, BmNotas, BmSimulados } from '../shared/icons/bm-icons';
import { UiIconComponent } from '../shared/components/ui/icon/ui-icon.component';
import { UiAvatarComponent } from '../shared/components/ui/avatar/ui-avatar.component';
import { AuroraBolhaComponent } from '../shared/components/aurora-bolha/aurora-bolha.component';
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
import { environment } from '../../environments/environment';
import { consumirDestinoPosLogin } from '../core/utils/destino-pos-login.util';

/** Gabarito publicado há menos disso acende a bolinha de novidade no menu. */
const JANELA_NOVIDADE_GABARITO_MS = 24 * 60 * 60 * 1000;
import { AcessoService } from '../core/services/acesso.service';
import { PaywallModalComponent } from '../shared/components/paywall-modal/paywall-modal.component';
import { DadosObrigatoriosModalComponent } from '../shared/components/dados-obrigatorios-modal/dados-obrigatorios-modal.component';
import { ConectarIaCardComponent, LOGOS_IA } from '../shared/components/conectar-ia-card/conectar-ia-card.component';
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
  /** Atrás da flag `environment.mcpAluno`: com ela desligada, só admin vê o item. */
  atrasDaFlagMcp?: boolean;
  /** Na sidebar do desktop aparece como cartão de vidro (fora da lista); no mobile segue como item do menu do perfil. */
  cartaoNaSidebar?: boolean;
  /** Na sidebar do desktop troca o ícone pela bolha da Aurora, com o nome em branco cheio. */
  bolhaNaSidebar?: boolean;
}

/** NavItem já resolvido contra o nível de acesso do usuário. */
interface NavItemEstado extends NavItem {
  bloqueado: boolean;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  host: { '(document:keydown.escape)': 'fecharMenu()' },
  imports: [RetomaSaidaDirective, RouterOutlet, RouterLink, RouterLinkActive, UiIconComponent, UiAvatarComponent, AuroraBolhaComponent, OnboardingTourComponent, ImpersonationBannerComponent, AvisoModalComponent, PesquisaModalComponent, NotificacoesSinoComponent, SuporteWidgetComponent, ImageViewerComponent, PaywallModalComponent, DadosObrigatoriosModalComponent, UpgradeBadgeComponent, UpgradeCardComponent, ConectarIaCardComponent],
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
  protected readonly avisoService = inject(AvisoService);
  protected readonly pesquisaService = inject(PesquisaService);
  private readonly notifService = inject(AppNotificacaoService);
  protected readonly focoMode = inject(FocoModoService);
  protected readonly paywall = inject(PaywallService);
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

  protected temNovidade(item: NavItem): boolean {
    return item.novidade === 'gabaritos' && this.gabaritoNovo();
  }
  private readonly acesso = inject(AcessoService);

  protected readonly logOutIcon = LogOut;
  protected readonly userIcon = User;
  protected readonly settingsIcon = Settings;
  protected readonly creditCardIcon = CreditCard;
  // Glifo oficial do WhatsApp (Simple Icons, CC0): marca preenchida, por isso não passa pelo app-ui-icon (só contorno).
  // Logos oficiais (os mesmos da página Conecte sua IA) no item do menu do avatar.
  protected readonly ROTA_CONECTAR_IA = '/dashboard/conectar-ia';
  protected readonly LOGO_CHATGPT = LOGOS_IA.find((l) => l.nome === 'ChatGPT')?.d ?? '';
  protected readonly LOGO_CLAUDE = LOGOS_IA.find((l) => l.nome === 'Claude')?.d ?? '';
  protected readonly WHATSAPP_PATH =
    'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z';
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
  protected readonly nivelAcesso = this.nivel.asReadonly();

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
    const mostraMcp = environment.mcpAluno || this.isAdmin();
    return this.navItems.filter((item) => !item.atrasDaFlagMcp || mostraMcp).map((item) => ({
      ...item,
      bloqueado:
        (item.requerAvancado === true && bloqueiaAvancado) ||
        (item.requerPago === true && bloqueiaPago),
    }));
  });

  /** Item que vira cartão na sidebar do desktop (Conecte sua IA), já resolvido contra nível e flag. */
  protected readonly cartaoIa = computed(() => this.navItens().find((i) => i.cartaoNaSidebar) ?? null);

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
      // O boot depende apenas da identidade. Leituras internas dos serviços
      // (como a tentativa ativa) não devem repetir todas as consultas.
      const identidade = computed(() => this.auth.user()?.id);
      effect(() => {
        const id = identidade();
        const impersonando = !!this.auth.impersonando();
        if (!id) return;
        untracked(() => {
          // O authGuard já aguardou o perfil na entrada normal.
          if (this.profile()?.id !== id) void this.profileService.loadProfile();
          void this.tentativaService.hidratarTentativaAtiva();
          void this.subscriptionService.statusAcessoServidor().then((s) => this.nivel.set(s.nivel));
          // O sino desktop e o mobile compartilham a mesma lista e contagem.
          void this.notifService.carregar();
          if (impersonando) return;
          // Só fora de impersonação: durante o suporte o IP é o do admin e
          // poluiria o monitoramento de contas compartilhadas.
          this.acesso.iniciar();
          void this.carregarModaisDeEntrada();
          void this.gabaritoService.ultimoPublicadoEm().then((iso) => this.ultimoGabaritoEm.set(iso));
          // Veio da vitrine de um gabarito (cadastro + confirmação de e-mail
          // sempre caem em /dashboard): abre o gabarito que a pessoa foi buscar.
          const destino = consumirDestinoPosLogin();
          if (destino && this.router.url.split('?')[0] !== destino) {
            void this.router.navigateByUrl(destino, { replaceUrl: true });
          }
        });
      });
    }
  }

  /**
   * No máximo um modal automático por entrada, nesta ordem: dados obrigatórios,
   * tour, aviso, pesquisa. O que ficou para trás nem é buscado e aparece na
   * próxima entrada: fechar um e dar de cara com outro cansa tanto quanto dois
   * empilhados.
   */
  private async carregarModaisDeEntrada(): Promise<void> {
    const pediuDados = this.profileService.precisaDadosObrigatorios();
    await this.onboarding.load();
    if (pediuDados || this.onboarding.isVisible()) return;
    await this.avisoService.verificarAvisos();
    // Só busca se não houver aviso na fila (ver PesquisaService.verificar).
    await this.pesquisaService.verificar();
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
    await this.onboarding.complete();
    await this.router.navigateByUrl('/dashboard/simulados');
  }

  protected readonly navItems: NavItem[] = [
    { label: 'Início', icon: BmInicio, route: '/dashboard', exact: true },
    { label: 'Simulados', icon: BmSimulados, route: '/dashboard/simulados' },
    { label: 'Aurora', icon: BmAurora, route: '/dashboard/aurora', ocultoNaBarraMobile: true, requerPago: true, paywall: 'aurora', bolhaNaSidebar: true },
    { label: 'Materiais', icon: BmMateriais, route: '/dashboard/materiais', requerAvancado: true, paywall: 'materiais' },
    { label: 'Flashcards', icon: BmFlashcards, route: '/dashboard/flashcards', requerAvancado: true, paywall: 'flashcards' },
    { label: 'Competitivo', icon: BmCompetitivo, route: '/dashboard/competitivo' },
    { label: 'Minhas notas', icon: BmNotas, route: '/dashboard/notas', ocultoNaBarraMobile: true },
    { label: 'Gabaritos', icon: BmGabaritos, route: '/dashboard/gabaritos', ocultoNaBarraMobile: true, novidade: 'gabaritos' },
    { label: 'Histórico', icon: BmHistorico, route: '/dashboard/historico', ocultoNaBarraMobile: true },
    { label: 'Caderno de Erros', icon: BmCadernoErros, route: '/dashboard/caderno-de-erros', ocultoNaBarraMobile: true, requerPago: true, paywall: 'recurso-pago' },
    { label: 'Conecte sua IA', icon: BmConectarIa, route: '/dashboard/conectar-ia', ocultoNaBarraMobile: true, requerAvancado: true, paywall: 'conectar-ia', atrasDaFlagMcp: true, cartaoNaSidebar: true },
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

  /** Plano em que o recurso bloqueado começa: é o que o selo e o leitor de tela dizem. */
  protected planoDoItem(item: NavItem): string {
    return item.requerPago ? 'Essencial' : 'Avançado';
  }

  /** Abre o upsell no contexto do item bloqueado que o usuário tocou. */
  protected abrirPaywall(item: NavItemEstado): void {
    this.fecharMenu();
    this.paywall.abrir(item.paywall ?? 'recurso-pago');
  }
}
