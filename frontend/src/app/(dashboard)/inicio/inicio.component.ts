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
import { CircleCheckBig } from '../../shared/icons/bm-icons';
import { TentativaService } from '../../core/services/tentativa.service';
import type { GamificacaoStats, MinhaPosicaoRanking, StreakEstudoV2, DesafioDiario } from '../../core/models/gamificacao';
import type { DesempenhoTema, TentativaHistoricoItem, HistoricoKpis } from '../../core/models/historico';
import { semanaDeEstudo, tendenciaNotas } from './inicio-insights';
import { corDaNota } from '../../shared/components/evolucao-nota-chart/grafico-notas';
import { EvolucaoNotaChartComponent } from '../../shared/components/evolucao-nota-chart/evolucao-nota-chart.component';
import { AnelNotaComponent } from '../../shared/components/anel-nota/anel-nota.component';
import { GreetingHeroComponent } from '../../shared/components/greeting-hero/greeting-hero.component';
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

type SectionResult<T> = { ok: true; data: T } | { ok: false; error: string };

interface InicioData {
  kpisResult: SectionResult<HistoricoKpis>;
  tentativasResult: SectionResult<TentativaHistoricoItem[]>;
  streakResult: SectionResult<StreakEstudoV2>;
  gamificacaoResult: SectionResult<GamificacaoStats>;
  rankingPosicaoResult: SectionResult<MinhaPosicaoRanking>;
  desafioResult: SectionResult<DesafioDiario>;
  /** Opcional: caches gravados antes do Início novo não têm este campo. */
  temasResult?: SectionResult<DesempenhoTema[]>;
}

const INICIO_CACHE_KEY = CACHE_KEYS.inicio;

// O início é a tela mais aberta do app: a entrada em cascata roda só na
// primeira visita da sessão (navegação no cliente). No servidor não marca.
let entradaJaRodou = false;

import { progressoNivel } from '../../core/utils/nivel.util';
@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [
    EvolucaoNotaChartComponent,
    AnelNotaComponent,
    RouterLink,
    GreetingHeroComponent,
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
  protected readonly temas = signal<DesempenhoTema[]>([]);

  // ── Ícones ────────────────────────────────────────────
  protected readonly desafioFeitoIcon = CircleCheckBig;

  // ── Derivados ─────────────────────────────────────────
  protected readonly nivelInfo = computed(() => {
    const g = this.gamificacao();
    return progressoNivel(g?.xp_total ?? 0, g?.nivel);
  });

  /** Últimos 8 simulados com nota, do mais antigo para o mais recente. */
  private readonly comNota = computed(() =>
    this.historicoTentativas()
      .filter((t) => t.nota !== null)
      .slice(0, 8)
      .reverse(),
  );

  protected readonly tendencia = computed(() => tendenciaNotas(this.comNota().map((t) => t.nota as number)));
  protected readonly pontosNotas = computed(() =>
    this.comNota().map((t) => ({ data: t.finalizada_em ?? '', nota: t.nota as number })),
  );
  protected readonly corDaNota = corDaNota;
  protected readonly inteiro = Math.round;

  // shortcut: conta só questões de simulados finalizados entre as 30 últimas tentativas
  // (sem desafio diário nem flashcards); trocar por uma RPC de atividade diária se a semana virar meta.
  protected readonly semana = computed(() => semanaDeEstudo(this.historicoTentativas()));
  protected readonly maiorDia = computed(() => Math.max(1, ...this.semana().dias.map((d) => d.questoes)));

  /** Os cinco temas com pior aproveitamento (a tela mostra quantos couberem na altura), do mais fraco ao mais forte. */
  protected readonly temasFoco = computed(() => [...this.temas()].sort((a, b) => a.taxa - b.taxa).slice(0, 5));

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

  protected readonly tentativaAtiva = this.tentativaService.tentativaAtiva;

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
      temasResult,
    ] = await Promise.all([
      this.historicoService.getKpis(),
      this.historicoService.listarTentativas(30),
      this.historicoService.getStreakV2(),
      this.gamificacaoService.getMeuXp(),
      this.rankingService.carregarMinhaPosicao(),
      this.desafioService.carregarDesafio(),
      this.historicoService.getDesempenhoTemas(),
    ]);
    return {
      kpisResult,
      tentativasResult,
      streakResult,
      gamificacaoResult,
      rankingPosicaoResult,
      desafioResult,
      temasResult,
    };
  }

  private aplicar(resolved: InicioData): void {
    if (resolved.tentativasResult.ok) {
      this.historicoTentativas.set(resolved.tentativasResult.data);
    }
    if (resolved.kpisResult.ok) {
      this.kpisData.set(resolved.kpisResult.data);
    }
    if (resolved.temasResult?.ok) {
      this.temas.set(resolved.temasResult.data);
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

  protected onComecarSimulado(): void {
    void this.router.navigateByUrl('/dashboard/simulados');
  }

  protected readonly formatNumber = (value: number): string => NUMBER_FMT.format(value);
}

const NUMBER_FMT = new Intl.NumberFormat('pt-BR');
