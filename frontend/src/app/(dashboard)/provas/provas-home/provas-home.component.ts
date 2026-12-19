import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ClipboardList } from 'lucide-angular';
import { Acerto as Target, ArrowRight, BmSimulados as BookOpen, Lock, PlayCircle, Shuffle } from '../../../shared/icons/bm-icons';
import { TentativaService } from '../../../core/services/tentativa.service';
import { SubscriptionService } from '../../../core/services/subscription.service';
import { UiIconComponent } from '../../../shared/components/ui/icon/ui-icon.component';
import { PageHeaderComponent, type Breadcrumb } from '../../../shared/components/page-header/page-header.component';
import { TutorialVideoComponent } from '../../../shared/components/tutorial-video/tutorial-video.component';
import { LimiteTentativasBannerComponent } from '../../../shared/components/limite-tentativas-banner/limite-tentativas-banner.component';
import { HistoricoService } from '../../../core/services/historico.service';
import { AnelNotaComponent } from '../../../shared/components/anel-nota/anel-nota.component';
import type { TentativaHistoricoItem } from '../../../core/models/historico';
import type { NivelAcesso } from '../../../core/models/subscription.types';

@Component({
  selector: 'app-provas-home',
  standalone: true,
  imports: [RouterLink, UiIconComponent, PageHeaderComponent, TutorialVideoComponent, LimiteTentativasBannerComponent, AnelNotaComponent, DatePipe],
  templateUrl: './provas-home.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProvasHomeComponent implements OnInit {
  private readonly tentativaService = inject(TentativaService);
  private readonly subscription = inject(SubscriptionService);
  private readonly historico = inject(HistoricoService);

  /** Os três simulados mais recentes, para o espaço abaixo dos dois caminhos. */
  protected readonly ultimos = signal<TentativaHistoricoItem[]>([]);
  protected readonly tipoLabel: Partial<Record<string, string>> = { nacional: 'Nacional', processual: 'Processual', laboratorio: 'Laboratório' };

  protected readonly breadcrumbs: Breadcrumb[] = [
    { label: 'Início', route: '/dashboard' },
    { label: 'Simulados' },
  ];

  protected readonly bookOpenIcon = BookOpen;
  protected readonly shuffleIcon = Shuffle;
  protected readonly playCircleIcon = PlayCircle;
  protected readonly arrowRightIcon = ArrowRight;
  protected readonly clipboardListIcon = ClipboardList;
  protected readonly targetIcon = Target;
  protected readonly lockIcon = Lock;

  protected readonly tentativaAtiva = this.tentativaService.tentativaAtiva;

  // Sob demanda (RPC cacheada) — define se "Montar simulado" mostra o upsell e
  // se o contador de tentativas gratuitas aparece. null = ainda desconhecido,
  // e nesse estado nada é exibido como bloqueado (evita flash para assinante).
  private readonly nivel = signal<NivelAcesso | null>(null);
  private readonly restantes = signal<number | null>(null);
  private readonly montadoRestantes = signal<number | null>(null);
  private readonly nacRestantes = signal<number | null>(null);

  /**
   * Montar simulado agora é o único recurso que o gratuito tem e o Essencial
   * não: o grátis monta uma vez, o Essencial não monta nunca. Por isso o card
   * bloqueia SÓ o essencial, e não "todo mundo que não é avançado".
   */
  protected readonly bloqueado = computed(() => this.nivel() === 'essencial');

  protected readonly gratuito = computed(() => this.nivel() === 'gratuito');
  protected readonly tentativasRestantes = this.restantes.asReadonly();
  protected readonly nacionalRestantes = this.nacRestantes.asReadonly();

  /** Créditos de simulado montado do gratuito. null = sem teto (quem paga). */
  protected readonly montadoDisponivel = computed(() => this.montadoRestantes());

  /** Gratuito que já gastou a bala de prata: entra na tela, mas já sabe disso. */
  protected readonly montadoEsgotado = computed(
    () => this.gratuito() && this.montadoRestantes() === 0,
  );

  /** Selo do card para o gratuito, com o saldo do balde de montado. */
  protected readonly montadoSelo = computed(() => {
    if (!this.gratuito()) return null;
    const restantes = this.montadoRestantes();
    if (restantes === null) return null;
    return restantes > 0 ? `${restantes} grátis` : 'Sem saldo';
  });

  async ngOnInit(): Promise<void> {
    // Sem esperar: é um extra da tela; se falhar, a seção só não aparece.
    void this.historico.listarTentativas(3).then((r) => this.ultimos.set(r.ok ? r.data : []));
    const status = await this.subscription.statusAcessoServidor();
    this.nivel.set(status.nivel);
    this.restantes.set(status.tentativasRestantes);
    this.montadoRestantes.set(status.montadoRestantes);
    this.nacRestantes.set(status.nacionalRestantes);
  }

  protected readonly montarSimuladoCardClass = computed(() => {
    const base =
      'bm-cartao group flex flex-col items-start gap-4 p-6 bm-press [--press-scale:0.985] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 sm:flex-row sm:items-center sm:gap-6 sm:p-8';
    return this.bloqueado() || this.montadoEsgotado()
      ? `${base} opacity-70 focus-visible:ring-gray-400`
      : `${base} focus-visible:ring-emerald-500`;
  });

  protected readonly montarSimuladoIconWrapperClass = computed(() => {
    const base = 'flex shrink-0 items-center justify-center';
    return this.bloqueado() || this.montadoEsgotado() ? `${base} text-gray-500` : `${base} text-emerald-600`;
  });

  protected readonly rotaTentativaAtiva = computed(() => {
    const tentativa = this.tentativaAtiva();
    if (!tentativa || tentativa.status === 'finalizada' || tentativa.modo === 'visualizar') {
      return ['/dashboard/simulados'];
    }
    return ['/dashboard/simulados', tentativa.prova_id ?? 'removida', 'tentativa', tentativa.id];
  });

  protected readonly resumoTentativaAtiva = computed(() => {
    const tentativa = this.tentativaAtiva();
    if (!tentativa || tentativa.status === 'finalizada' || tentativa.modo === 'visualizar') {
      return null;
    }

    const respondidas = tentativa.total_respondidas;
    const total = tentativa.total_questoes;
    const status = tentativa.status === 'pausada' ? 'pausado' : 'em andamento';
    return `${respondidas} de ${total} questões respondidas · ${status}`;
  });
}
