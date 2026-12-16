import {
  ChangeDetectionStrategy,
  Component,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Router } from '@angular/router';
import {
  TrendingUp,
  CheckCircle2,
  Award,
  Flame,
  Trophy,
  Swords,
  CircleCheckBig,
  Target,
  Sparkles,
  ChevronRight,
  Users,
} from 'lucide-angular';
import { TentativaService } from '../../core/services/tentativa.service';
import type { GamificacaoStats, MinhaPosicaoRanking, StreakEstudoV2, DesafioDiario } from '../../core/models/gamificacao';
import type { TentativaHistoricoItem, HistoricoKpis } from '../../core/models/historico';
import { GreetingHeroComponent } from '../../shared/components/greeting-hero/greeting-hero.component';
import { TentativaRecenteItemComponent } from '../../shared/components/tentativa-recente-item/tentativa-recente-item.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { UiIconComponent } from '../../shared/components/ui/icon/ui-icon.component';
import { ProfileService } from '../../core/services/profile.service';
import { HistoricoService } from '../../core/services/historico.service';
import { GamificacaoService } from '../../core/services/gamificacao.service';
import { RankingService } from '../../core/services/ranking.service';
import { DesafioService } from '../../core/services/desafio.service';
import { CacheService, CACHE_KEYS } from '../../core/services/cache.service';
import { NavigationProgressService } from '../../core/services/navigation-progress.service';
import { SubscriptionService } from '../../core/services/subscription.service';
import { LimiteTentativasBannerComponent } from '../../shared/components/limite-tentativas-banner/limite-tentativas-banner.component';

type Variante = 'success' | 'warning' | 'danger' | 'neutral';

type SectionResult<T> = { ok: true; data: T } | { ok: false; error: string };

interface InicioData {
  kpisResult: SectionResult<HistoricoKpis>;
  tentativasResult: SectionResult<TentativaHistoricoItem[]>;
  streakResult: SectionResult<StreakEstudoV2>;
  gamificacaoResult: SectionResult<GamificacaoStats>;
  rankingPosicaoResult: SectionResult<MinhaPosicaoRanking>;
  desafioResult: SectionResult<DesafioDiario>;
}

const INICIO_CACHE_KEY = CACHE_KEYS.inicio;

interface BarraEvolucao {
  nota: number;
  altura: number;
  variante: Variante;
}

// O início é a tela mais aberta do app: a entrada em cascata roda só na
// primeira visita da sessão (navegação no cliente). No servidor não marca.
let entradaJaRodou = false;

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [
    RouterLink,
    GreetingHeroComponent,
    TentativaRecenteItemComponent,
    EmptyStateComponent,
    UiIconComponent,
    LimiteTentativasBannerComponent,
  ],
  templateUrl: './inicio.component.html',
  styleUrl: './inicio.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.sem-entrada]': 'semEntrada' },
})
export class InicioComponent {
  private readonly tentativaService = inject(TentativaService);
  private readonly router = inject(Router);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly semEntrada = this.isBrowser && entradaJaRodou;
  private readonly historicoService = inject(HistoricoService);
  private readonly gamificacaoService = inject(GamificacaoService);
  private readonly rankingService = inject(RankingService);
  private readonly desafioService = inject(DesafioService);
  private readonly cache = inject(CacheService);
  private readonly nav = inject(NavigationProgressService);
  private readonly subscription = inject(SubscriptionService);

  protected readonly profile = inject(ProfileService).profile;

  // Contador do plano gratuito. Lê o signal do serviço (o shell do dashboard já
  // dispara a consulta no boot), então não há round-trip extra nesta tela.
  protected readonly gratuito = this.subscription.isGratuito;
  protected readonly tentativasRestantes = this.subscription.tentativasRestantes;
  protected readonly nacionalRestantes = this.subscription.nacionalRestantes;
  protected readonly montadoRestantes = this.subscription.montadoRestantes;

  // ── Dados crus do resolver ────────────────────────────
  protected readonly kpisData = signal<HistoricoKpis | null>(null);
  protected readonly gamificacao = signal<GamificacaoStats | null>(null);
  protected readonly streak = signal<StreakEstudoV2 | null>(null);
  protected readonly rankingPosicao = signal<MinhaPosicaoRanking | null>(null);
  protected readonly desafio = signal<DesafioDiario | null>(null);
  /** Primeira resposta (cache ou rede) aplicada; antes disso o desafio tem lugar reservado. */
  protected readonly carregado = signal(false);
  protected readonly historicoTentativas = signal<TentativaHistoricoItem[]>([]);
  protected readonly temaRecomendado = signal<{ nome: string; taxa: number | null } | null>(null);

  // ── Ícones ────────────────────────────────────────────
  protected readonly trendingIcon = TrendingUp;
  protected readonly concluidosIcon = CheckCircle2;
  protected readonly notaIcon = Award;
  protected readonly streakIcon = Flame;
  protected readonly trophyIcon = Trophy;
  protected readonly desafioPendenteIcon = Swords;
  protected readonly desafioFeitoIcon = CircleCheckBig;
  protected readonly temaIcon = Target;
  protected readonly xpIcon = Sparkles;
  protected readonly chevronIcon = ChevronRight;
  protected readonly communityIcon = Users;

  // ── Anel SVG (gauge) ──────────────────────────────────
  protected readonly GAUGE_CIRC = 2 * Math.PI * 40; // r = 40 no viewBox 0 0 100 100

  // ── Derivados ─────────────────────────────────────────
  protected readonly tentativasRecentes = computed(() =>
    this.historicoTentativas().slice(0, 4),
  );

  protected readonly nivelInfo = computed(() => {
    const g = this.gamificacao();
    const xp = g?.xp_total ?? 0;
    // nivel = floor(sqrt(xp / 100)); nível N abrange (2N+1)*100 de XP.
    const nivel = g?.nivel ?? Math.floor(Math.sqrt(xp / 100));
    const base = nivel * nivel * 100;
    const span = (2 * nivel + 1) * 100;
    const dentro = Math.max(0, xp - base);
    const pct = span > 0 ? Math.min(100, Math.round((dentro / span) * 100)) : 0;
    const faltam = Math.max(0, span - dentro);
    return { nivel, xp, pct, faltam };
  });

  protected readonly evolucao = computed(() => {
    const notas = this.historicoTentativas()
      .filter((t) => t.nota !== null)
      .slice(0, 8)
      .map((t) => t.nota as number)
      .reverse(); // ordem cronológica (mais antiga → mais recente)
    if (notas.length === 0) {
      return { bars: [] as BarraEvolucao[], media: null as number | null, count: 0 };
    }
    const media = Math.round(notas.reduce((a, b) => a + b, 0) / notas.length);
    const bars: BarraEvolucao[] = notas.map((nota) => ({
      nota,
      altura: Math.max(6, nota),
      variante: this.varianteNota(nota),
    }));
    return { bars, media, count: notas.length };
  });

  protected readonly provasRoute = computed<string[]>(() => {
    const t = this.tentativaService.tentativaAtiva();
    if (t && t.status !== 'finalizada' && t.modo !== 'visualizar') {
      return ['/dashboard/simulados', t.prova_id ?? 'removida', 'tentativa', t.id];
    }
    return ['/dashboard/simulados'];
  });

  protected readonly temTentativaAtiva = computed(() => {
    const t = this.tentativaService.tentativaAtiva();
    return !!(t && t.status !== 'finalizada' && t.modo !== 'visualizar');
  });

  protected readonly resumoTentativaAtiva = computed(() => {
    const tentativa = this.tentativaService.tentativaAtiva();
    if (!tentativa || tentativa.status === 'finalizada' || tentativa.modo === 'visualizar') {
      return null;
    }
    const status = tentativa.status === 'pausada' ? 'pausado' : 'em andamento';
    return `${tentativa.total_respondidas} de ${tentativa.total_questoes} questões respondidas · ${status}`;
  });

  constructor() {
    if (this.isBrowser) entradaJaRodou = true;
    // Navega instantaneamente; os dados são carregados aqui (sem bloquear a
    // rota). A barra de progresso global dá feedback enquanto chegam.
    if (this.isBrowser) {
      void this.carregar();
    }
  }

  /**
   * Stale-while-revalidate: aplica o cache na hora (render instantâneo em
   * revisitas) e revalida em background; sem cache, busca acendendo a barra.
   */
  private async carregar(): Promise<void> {
    const cached = this.cache.get<InicioData>(INICIO_CACHE_KEY);
    if (cached) {
      this.aplicar(cached);
      if (!this.cache.isStale(INICIO_CACHE_KEY)) return;
    }

    const data = await this.nav.track(this.buscar());
    this.cache.set(INICIO_CACHE_KEY, data);
    this.aplicar(data);
  }

  private async buscar(): Promise<InicioData> {
    const [
      kpisResult,
      tentativasResult,
      streakResult,
      gamificacaoResult,
      rankingPosicaoResult,
      desafioResult,
    ] = await Promise.all([
      this.historicoService.getKpis(),
      this.historicoService.listarTentativas(10),
      this.historicoService.getStreakV2(),
      this.gamificacaoService.getMeuXp(),
      this.rankingService.carregarMinhaPosicao(),
      this.desafioService.carregarDesafio(),
    ]);
    return {
      kpisResult,
      tentativasResult,
      streakResult,
      gamificacaoResult,
      rankingPosicaoResult,
      desafioResult,
    };
  }

  private aplicar(resolved: InicioData): void {
    if (resolved.tentativasResult.ok) {
      this.historicoTentativas.set(resolved.tentativasResult.data);
    }
    if (resolved.kpisResult.ok) {
      this.kpisData.set(resolved.kpisResult.data);
      if (resolved.kpisResult.data.tema_mais_fraco) {
        this.temaRecomendado.set({
          nome: resolved.kpisResult.data.tema_mais_fraco,
          taxa: resolved.kpisResult.data.taxa_tema_fraco,
        });
      }
    }
    if (resolved.gamificacaoResult.ok) {
      this.gamificacao.set(resolved.gamificacaoResult.data);
    }
    if (resolved.streakResult.ok) {
      this.streak.set(resolved.streakResult.data);
    }
    if (resolved.rankingPosicaoResult.ok) {
      this.rankingPosicao.set(resolved.rankingPosicaoResult.data);
    }
    if (resolved.desafioResult.ok) {
      this.desafio.set(resolved.desafioResult.data);
    }
    this.carregado.set(true);
  }

  // ── Helpers de cor (thresholds centralizados) ─────────
  protected varianteNota(valor: number | null): Variante {
    if (valor === null) return 'neutral';
    if (valor >= 70) return 'success';
    if (valor >= 50) return 'warning';
    return 'danger';
  }

  protected gaugeOffset(pct: number): number {
    return this.GAUGE_CIRC * (1 - Math.max(0, Math.min(100, pct)) / 100);
  }

  protected gradId(variante: Variante): string {
    switch (variante) {
      case 'success': return 'grad-success';
      case 'warning': return 'grad-warning';
      case 'danger':  return 'grad-danger';
      default:        return 'grad-brand';
    }
  }

  protected corVariante(variante: Variante): string {
    switch (variante) {
      case 'success': return 'text-emerald-600';
      case 'warning': return 'text-amber-600';
      case 'danger':  return 'text-red-600';
      default:        return 'text-[var(--color-primary)]';
    }
  }

  protected barBg(variante: Variante): string {
    switch (variante) {
      case 'success': return 'bg-gradient-to-t from-emerald-500 to-emerald-300';
      case 'warning': return 'bg-gradient-to-t from-amber-500 to-amber-300';
      case 'danger':  return 'bg-gradient-to-t from-red-500 to-red-300';
      default:        return 'bg-gradient-to-t from-blue-600 to-violet-400';
    }
  }

  protected onComecarSimulado(): void {
    void this.router.navigateByUrl('/dashboard/simulados');
  }

  protected readonly formatNumber = (value: number): string => NUMBER_FMT.format(value);
}

const NUMBER_FMT = new Intl.NumberFormat('pt-BR');
