import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MarkdownComponent, provideMarkdown } from 'ngx-markdown';
import { ArrowUpRight, BmCompetitivo as Trophy, CalendarCheck2, CircleCheck, CircleX, EyeOff, ZoomIn } from '../../shared/icons/bm-icons';
import { UiIconComponent } from '../../shared/components/ui/icon/ui-icon.component';
import { UiCoroaPodioComponent } from '../../shared/components/ui/coroa-podio/ui-coroa-podio.component';
import { UiMantoReiComponent } from '../../shared/components/ui/coroa-podio/ui-manto-rei.component';
import { QuestaoExplicacaoComponent } from '../../shared/components/questao-explicacao/questao-explicacao.component';
import { FormatarEnunciadoPipe } from '../../shared/pipes/formatar-enunciado.pipe';
import { GamificacaoService } from '../../core/services/gamificacao.service';
import { RankingService } from '../../core/services/ranking.service';
import { DesafioService } from '../../core/services/desafio.service';
import { NotificationService } from '../../core/services/notification.service';
import { AppNotificacaoService } from '../../core/services/app-notification.service';
import { ImageViewerService } from '../../core/services/image-viewer.service';
import { ImagemProtegidaService } from '../../core/services/imagem-protegida.service';
import { ImagemProtegidaPipe } from '../../shared/pipes/imagem-protegida.pipe';
import { AsyncPipe } from '@angular/common';
import type {
  DesafioAlternativa,
  RankingCidades,
  RankingItem,
  ResponderDesafioResult,
} from '../../core/models/gamificacao';
import { currentWeekRange } from '../../shared/utils/current-week-range';
import { progressoNivel } from '../../core/utils/nivel.util';
import { RankingCidadesComponent } from '../../shared/components/ranking-cidades/ranking-cidades.component';
import { AnelNotaComponent } from '../../shared/components/anel-nota/anel-nota.component';
import { TutorialVideoComponent } from '../../shared/components/tutorial-video/tutorial-video.component';


type RankingTab = 'global' | 'semana';

@Component({
  selector: 'app-competir-hub',
  standalone: true,
  imports: [
    TutorialVideoComponent,
    RouterLink,
    AnelNotaComponent,
    RankingCidadesComponent,
    UiIconComponent,
    UiCoroaPodioComponent,
    UiMantoReiComponent,
    QuestaoExplicacaoComponent,
    MarkdownComponent,
    FormatarEnunciadoPipe,
    ImagemProtegidaPipe,
    AsyncPipe,
  ],
  templateUrl: './competir-hub.component.html',
  styleUrl: './competir-hub.component.css',
  providers: [provideMarkdown()],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CompetirHubComponent {
  private readonly gamificacaoService = inject(GamificacaoService);
  private readonly rankingService = inject(RankingService);
  private readonly desafioService = inject(DesafioService);
  private readonly toast = inject(NotificationService);
  private readonly sino = inject(AppNotificacaoService);
  private readonly imageViewer = inject(ImageViewerService);
  private readonly imagens = inject(ImagemProtegidaService);

  protected readonly trophyIcon = Trophy;
  protected readonly calendarIcon = CalendarCheck2;
  protected readonly checkCircleIcon = CircleCheck;
  protected readonly xCircleIcon = CircleX;
  protected readonly arrowIcon = ArrowUpRight;
  protected readonly privacyIcon = EyeOff;
  protected readonly zoomIcon = ZoomIn;

  protected readonly isLoadingStats = signal(true);
  protected readonly isLoadingRanking = signal(true);
  protected readonly isLoadingPosicao = signal(this.rankingService.minhaPosicao() === null);
  protected readonly isLoadingDesafio = signal(true);
  protected readonly isSubmittingDesafio = signal(false);
  protected readonly alternativaSelecionada = signal<string | null>(null);
  protected readonly rankingTab = signal<RankingTab>('global');
  protected readonly rankingTabs: readonly RankingTab[] = ['global', 'semana'];
  protected readonly statsError = signal<string | null>(null);
  protected readonly rankingErrors = signal<Record<RankingTab, string | null>>({
    global: null,
    semana: null,
  });
  protected readonly cidades = signal<RankingCidades | null>(null);
  protected readonly isLoadingCidades = signal(true);
  protected readonly cidadesError = signal<string | null>(null);
  protected readonly posicaoError = signal<string | null>(null);
  protected readonly desafioError = signal<string | null>(null);
  protected readonly respostaError = signal<string | null>(null);
  private readonly respostaRegistrada = signal<ResponderDesafioResult | null>(null);
  protected readonly avataresInvalidos = signal<Set<number>>(new Set());
  protected readonly semanaAtual = currentWeekRange();

  protected readonly stats = computed(
    () => this.respostaRegistrada()?.stats ?? this.gamificacaoService.stats(),
  );
  protected readonly minhaPosicao = this.rankingService.minhaPosicao;
  protected readonly desafio = this.desafioService.desafio;
  protected readonly rankingError = computed(() => this.rankingErrors()[this.rankingTab()]);
  protected readonly totalParticipantes = computed(() => {
    const posicao = this.minhaPosicao();
    return this.rankingTab() === 'global' ? posicao?.total_global : posicao?.total_semana;
  });
  protected readonly minhaResposta = computed(() => {
    const resposta = this.desafio()?.minha_resposta;
    if (resposta) return resposta;
    const registrada = this.respostaRegistrada();
    const alternativa = this.alternativaSelecionada();
    // Em outra aba, a resposta já registrada pode ter sido uma alternativa diferente.
    if (!registrada || registrada.ja_respondeu || !alternativa) return null;
    return {
      alternativa_id: alternativa,
      correta: registrada.correta,
      xp_ganho: registrada.xp_ganho,
    };
  });
  protected readonly correcaoPendente = computed(
    () => !!this.respostaRegistrada() && !this.desafio()?.minha_resposta,
  );

  protected readonly rankingAtual = computed<RankingItem[]>(() =>
    this.rankingTab() === 'global'
      ? this.rankingService.rankingGlobal()
      : this.rankingService.rankingSemana(),
  );

  protected readonly minhaPosicaoAtual = computed<number | null>(() => {
    const posicao = this.minhaPosicao();
    if (!posicao) return null;
    return this.rankingTab() === 'global' ? posicao.posicao_global : posicao.posicao_semana;
  });

  protected readonly rankingComGap = computed(() => {
    const items = this.rankingAtual();
    return items.map((item, i) => ({
      item,
      showGap: i > 0 && item.posicao > items[i - 1].posicao + 1,
    }));
  });

  protected readonly desafioEstado = computed<
    'loading' | 'error' | 'unavailable' | 'pending' | 'submitting' | 'answered'
  >(() => {
    if (this.respostaRegistrada()) return 'answered';
    if (this.isLoadingDesafio()) return 'loading';
    if (this.desafioError()) return 'error';
    const d = this.desafio();
    if (!d || !d.disponivel) return 'unavailable';
    if (d.minha_resposta) return 'answered';
    if (this.isSubmittingDesafio()) return 'submitting';
    return 'pending';
  });

  protected readonly nivel = computed(() => progressoNivel(this.stats().xp_total, this.stats().nivel));
  protected readonly semanaAtualRange = currentWeekRange();

  constructor() {
    void this.loadStats();
    void this.loadRanking();
    void this.loadPosicao();
    void this.loadCidades();
    void this.loadDesafio();
  }

  protected async loadStats(): Promise<void> {
    this.isLoadingStats.set(true);
    this.statsError.set(null);
    const result = await this.gamificacaoService.getMeuXp();
    if (!result.ok) this.statsError.set(result.error);
    this.isLoadingStats.set(false);
  }

  protected async loadRanking(): Promise<void> {
    this.isLoadingRanking.set(true);
    const [global, semana] = await Promise.all([
      this.rankingService.carregarRankingGlobal(10),
      this.rankingService.carregarRankingSemana(10),
    ]);
    this.rankingErrors.set({
      global: global.ok ? null : global.error,
      semana: semana.ok ? null : semana.error,
    });
    this.isLoadingRanking.set(false);
  }

  protected async loadCidades(): Promise<void> {
    this.isLoadingCidades.set(true);
    this.cidadesError.set(null);
    const result = await this.rankingService.getRankingCidades();
    if (result.ok) this.cidades.set(result.data);
    else this.cidadesError.set(result.error);
    this.isLoadingCidades.set(false);
  }

  protected async loadPosicao(): Promise<void> {
    this.posicaoError.set(null);
    const result = await this.rankingService.carregarMinhaPosicao();
    if (!result.ok) this.posicaoError.set(result.error);
    this.isLoadingPosicao.set(false);
  }

  protected async loadDesafio(): Promise<void> {
    this.isLoadingDesafio.set(true);
    this.desafioError.set(null);
    const result = await this.desafioService.carregarDesafio();
    if (!result.ok) this.desafioError.set(result.error);
    this.isLoadingDesafio.set(false);
  }

  protected setRankingTab(tab: RankingTab): void {
    this.rankingTab.set(tab);
  }

  protected rankingKeydown(event: KeyboardEvent): void {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const tab: RankingTab =
      event.key === 'Home'
        ? 'global'
        : event.key === 'End'
          ? 'semana'
          : this.rankingTab() === 'global'
            ? 'semana'
            : 'global';
    this.setRankingTab(tab);
    const list = (event.currentTarget as HTMLElement).closest('[role="tablist"]');
    list?.querySelector<HTMLButtonElement>(`#ranking-tab-${tab}`)?.focus();
  }

  protected formatNumber = formatNumber;

  protected avatarFalhou(posicao: number): void {
    this.avataresInvalidos.update((anteriores) => new Set([...anteriores, posicao]));
  }

  protected inicial(nome: string): string {
    return (
      [...new Intl.Segmenter('pt-BR', { granularity: 'grapheme' }).segment(nome.trim())][0]
        ?.segment ?? '?'
    );
  }

  protected rankingXp(item: RankingItem): string {
    const value = this.rankingTab() === 'global' ? item.xp_total : item.xp_semana_atual;
    return `${formatNumber(value)} XP`;
  }

  /** Os três primeiros ganham coroa, anel metálico e fundo próprio. */
  protected isPodio(posicao: number): boolean {
    return posicao >= 1 && posicao <= 3;
  }

  protected linhaClass(item: RankingItem): string {
    const eu = item.is_me ? ' border-l-2 border-[var(--color-primary)]' : '';
    switch (item.posicao) {
      case 1:
        return 'py-3 bg-amber-50/70' + eu;
      case 2:
        return 'py-3 bg-slate-50' + eu;
      case 3:
        return 'py-3 bg-orange-50/60' + eu;
      default:
        return item.is_me
          ? 'py-3 bg-blue-50 border-l-2 border-[var(--color-primary)]'
          : 'py-3 bg-white';
    }
  }

  protected posicaoClass(posicao: number): string {
    switch (posicao) {
      case 1:
        return 'text-amber-600';
      case 2:
        return 'text-slate-500';
      case 3:
        return 'text-orange-700';
      default:
        return 'text-[var(--color-text-muted)]';
    }
  }

  protected avatarRingClass(posicao: number): string {
    switch (posicao) {
      case 1:
        return 'ring-2 ring-amber-400';
      case 2:
        return 'ring-2 ring-slate-300';
      case 3:
        return 'ring-2 ring-orange-300';
      default:
        return '';
    }
  }

  protected avatarBgClass(nome: string): string {
    if (nome === 'Anônimo') return 'bg-[var(--color-surface-2)] text-[var(--color-text-muted)]';
    const palette = [
      'bg-blue-100 text-blue-700',
      'bg-emerald-100 text-emerald-700',
      'bg-amber-100 text-amber-700',
      'bg-purple-100 text-purple-700',
      'bg-rose-100 text-rose-700',
      'bg-cyan-100 text-cyan-700',
    ];
    return palette[nome.charCodeAt(0) % palette.length];
  }

  /** Clique na imagem só amplia (lightbox) — não seleciona a alternativa. */
  protected async ampliarImagemAlternativa(
    event: Event,
    url: string | null | undefined,
  ): Promise<void> {
    event.stopPropagation();
    if (!url) return;
    // Bucket privado: o viewer recebe a URL assinada, não a armazenada.
    const assinada = await this.imagens.resolver(url);
    if (assinada) this.imageViewer.abrir(assinada);
  }

  protected selecionarAlternativa(alternativaId: string): void {
    if (this.desafioEstado() !== 'pending') return;
    this.alternativaSelecionada.set(alternativaId);
    this.respostaError.set(null);
  }

  protected async handleResponder(): Promise<void> {
    const alternativaId = this.alternativaSelecionada();
    if (!alternativaId) return;
    if (this.desafioEstado() !== 'pending' || this.isSubmittingDesafio()) return;
    this.isSubmittingDesafio.set(true);
    this.respostaError.set(null);
    const result = await this.desafioService.responderDesafio(alternativaId);
    this.isSubmittingDesafio.set(false);
    if (result.ok) {
      this.respostaRegistrada.set(result.data);
      this.statsError.set(null);
      void this.loadRanking();
      void this.loadPosicao();
      const xp = result.data.xp_ganho;
      if (xp > 0) this.toast.success(`+${xp} XP pelo desafio diário!`);
      for (const c of result.data.novas_conquistas) {
        this.toast.success(`Conquista desbloqueada: ${c.nome}!`);
      }
      if (result.data.novas_conquistas.length > 0) void this.sino.carregar();
    } else {
      this.respostaError.set(result.error);
    }
  }

  /** Letras corretas do desafio, para o componente de explicação pintar o verde pelo gabarito. */
  protected letrasCorretas(alts: DesafioAlternativa[]): string[] {
    return alts.filter((a) => a.correta === true).map((a) => a.letra);
  }

  protected alternativaClass(alt: DesafioAlternativa): string {
    const estado = this.desafioEstado();
    const selecionada = this.alternativaSelecionada();
    const resposta = this.minhaResposta();

    if (estado === 'answered' && resposta) {
      if (alt.correta === true) {
        return 'border-emerald-400 bg-emerald-50 text-emerald-700';
      }
      if (alt.id === resposta.alternativa_id && !resposta.correta) {
        return 'border-red-400 bg-red-50 text-red-600';
      }
      return 'border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-text-muted)]';
    }

    if (estado === 'pending' || estado === 'submitting') {
      if (alt.id === selecionada) {
        return 'border-blue-400 bg-blue-50 text-blue-700';
      }
      return 'border-transparent bg-[var(--color-surface-2)] text-[var(--color-text)]';
    }

    return 'border-transparent bg-[var(--color-surface-2)] text-[var(--color-text)]';
  }
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat('pt-BR').format(value);
}
