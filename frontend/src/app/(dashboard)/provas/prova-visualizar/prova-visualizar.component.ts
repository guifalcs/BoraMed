import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Printer } from 'lucide-angular';
import { ChevronLeft } from '../../../shared/icons/bm-icons';
import { TentativaService } from '../../../core/services/tentativa.service';
import { AnotacaoQuestaoService } from '../../../core/services/anotacao-questao.service';
import { GrifoService } from '../../../core/services/grifo.service';
import { ProvaService } from '../../../core/services/prova.service';
import { NavigationProgressService } from '../../../core/services/navigation-progress.service';
import { SubscriptionService } from '../../../core/services/subscription.service';
import { PaywallService } from '../../../core/services/paywall.service';
import type { QuestaoComAlternativas } from '../../../core/models/questao';
import type { TentativaResposta } from '../../../core/models/tentativa';
import type { RespostaCorrecao } from '../../../core/models/correcao';
import { QuestaoCardComponent } from '../../../shared/components/questao-card/questao-card.component';
import { QuestaoAnotacaoComponent } from '../../../shared/components/questao-anotacao/questao-anotacao.component';
import { UiIconComponent } from '../../../shared/components/ui/icon/ui-icon.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { UpgradeBadgeComponent } from '../../../shared/components/upgrade-badge/upgrade-badge.component';
import { GrifoToolbarComponent } from '../../../shared/components/grifo-toolbar/grifo-toolbar.component';
import { UiConfirmDialogComponent } from '../../../shared/components/ui/confirm-dialog/ui-confirm-dialog.component';
@Component({
  selector: 'app-prova-visualizar',
  standalone: true,
  imports: [RouterLink, QuestaoCardComponent, QuestaoAnotacaoComponent, UiIconComponent, EmptyStateComponent, UpgradeBadgeComponent, GrifoToolbarComponent, UiConfirmDialogComponent],
  templateUrl: './prova-visualizar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProvaVisualizarComponent implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly tentativaService = inject(TentativaService);
  private readonly anotacaoService = inject(AnotacaoQuestaoService);
  private readonly provaService = inject(ProvaService);
  private readonly nav = inject(NavigationProgressService);
  private readonly subscription = inject(SubscriptionService);
  private readonly paywall = inject(PaywallService);
  private readonly grifos = inject(GrifoService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  /**
   * Impressão é benefício de assinante. `false` enquanto o nível é desconhecido
   * — nada de cadeado piscando na tela de quem paga.
   */
  protected readonly gratuito = this.subscription.isGratuito;

  protected readonly chevronLeftIcon = ChevronLeft;
  protected readonly printerIcon = Printer;

  protected readonly provaId = signal('');
  protected readonly tentativaId = signal('');
  protected readonly provaNome = signal('');
  protected readonly questoes = signal<QuestaoComAlternativas[]>([]);
  protected readonly respostasMap = signal<Map<string, string>>(new Map());
  /** Id da resposta de cada questão, para abrir o chat da Aurora por ela. */
  protected readonly respostaIds = signal<Map<string, string>>(new Map());
  protected readonly respostasCorretasMap = signal<Map<string, boolean>>(new Map());
  // ---- Discursivas ----
  protected readonly respostasTextoMap = signal<Map<string, string>>(new Map());
  protected readonly enviadas = signal<Set<string>>(new Set());
  protected readonly correcoesMap = signal<Map<string, RespostaCorrecao>>(new Map());
  /** Questões anuladas pelo aluno nesta tentativa (só leitura na revisão). */
  protected readonly anuladasSet = signal<Set<string>>(new Set());
  protected readonly isLoading = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly filtro = signal<'todas' | 'erros'>('todas');
  protected readonly anotacoesErro = signal<string | null>(null);

  protected readonly backRoute = computed(() =>
    this.tentativaId()
      ? ['/dashboard/simulados', this.provaId(), 'tentativa', this.tentativaId(), 'resultado']
      : ['/dashboard/simulados', this.provaId()],
  );

  protected readonly mostrarAnotacoes = computed(() => !!this.tentativaId());

  // ---- Grifos da prova ----
  /**
   * O que o aluno grifou durante o simulado continua à vista aqui. O estojo só
   * oferece borracha: grifar na revisão misturaria o que foi marcado sob o
   * relógio com o que foi marcado depois, já lendo o gabarito.
   */
  protected readonly mostrarGrifos = computed(
    () => !!this.tentativaId() && this.grifos.totalGrifos() > 0,
  );

  /**
   * Limpar na revisão vale para a prova inteira, que é o que está na página —
   * "esta questão" seria uma ação destrutiva com alvo invisível, já que o
   * estojo flutua sobre uma lista com todas elas.
   */
  protected readonly mostrarConfirmacaoLimpar = signal(false);

  protected readonly questoesFiltradas = computed(() => {
    if (this.filtro() !== 'erros') {
      return this.questoes();
    }

    return this.questoes().filter((questao) => this.respostasCorretasMap().get(questao.id) === false);
  });

  protected readonly tituloPagina = computed(() =>
    this.provaNome()
      ? this.filtro() === 'erros'
        ? `${this.provaNome()} · revisão dos erros`
        : this.provaNome()
      : '',
  );

  protected readonly descricaoFiltro = computed(() => {
    if (this.filtro() !== 'erros') return null;
    return `Mostrando ${this.questoesFiltradas().length} questão${this.questoesFiltradas().length === 1 ? '' : 'ões'} com erro nesta tentativa.`;
  });

  constructor() {
    const id = this.route.snapshot.paramMap.get('provaId') ?? '';
    const routeTentativaId = this.route.snapshot.paramMap.get('tentativaId') ?? '';
    const filtroParam = this.route.snapshot.queryParamMap.get('filtro');
    this.provaId.set(id);
    if (filtroParam === 'erros') {
      this.filtro.set('erros');
    }

    // Vindo do mapa do resultado (?questao=<id>): rola até a questão assim que a lista aparece.
    const alvo = this.route.snapshot.queryParamMap.get('questao');
    if (alvo) {
      const rolar = effect(() => {
        if (!this.questoesFiltradas().some((q) => q.id === alvo)) return;
        rolar.destroy();
        setTimeout(() => document.getElementById('questao-' + alvo)?.scrollIntoView({ block: 'start' }));
      });
    }

    // Navega instantaneamente; prova + questões são buscadas aqui, sem bloquear
    // a rota (skeleton enquanto carrega).
    // A tentativa vem da rota, não do estado da navegação: um F5 na revisão
    // precisa continuar sabendo qual tentativa está sendo revisada.
    this.tentativaId.set(routeTentativaId);

    if (this.isBrowser) {
      if (routeTentativaId) this.grifos.iniciar(routeTentativaId, 'revisao');
      void this.nav.track(this.carregar(id, routeTentativaId || null));
      this.hidratarRespostas(id);
      // Fora do caminho crítico: só decide se o botão de imprimir aparece
      // bloqueado (RPC cacheada em SubscriptionService).
      void this.subscription.statusAcessoServidor();
    }
  }

  ngOnDestroy(): void {
    this.grifos.encerrar();
  }

  protected pedirLimpezaDosGrifos(): void {
    this.mostrarConfirmacaoLimpar.set(true);
  }

  protected confirmarLimpezaDosGrifos(): void {
    this.mostrarConfirmacaoLimpar.set(false);
    this.grifos.limparTudo();
  }

  protected cancelarLimpezaDosGrifos(): void {
    this.mostrarConfirmacaoLimpar.set(false);
  }

  protected abrirPaywallImpressao(): void {
    this.paywall.abrir('impressao');
  }

  private async carregar(provaId: string, tentativaId: string | null): Promise<void> {
    this.isLoading.set(true);
    this.erro.set(null);
    const [provaResult, questoesResult] = await Promise.all([
      this.provaService.buscarProva(provaId),
      this.provaService.getQuestoesRevisao(provaId, tentativaId),
    ]);

    if (provaResult.ok) {
      this.provaNome.set(provaResult.data.nome);
    }
    if (questoesResult.ok) {
      this.questoes.set(questoesResult.data.questoes);
      this.aplicarRespostas(questoesResult.data.respostas);
    } else {
      this.erro.set(questoesResult.error);
    }
    this.isLoading.set(false);
  }

  /** Hidrata respostas (objetivas e discursivas) vindas da RPC de revisão. */
  private aplicarRespostas(respostas: TentativaResposta[]): void {
    if (respostas.length === 0) return;
    const map = new Map<string, string>();
    const corretas = new Map<string, boolean>();
    const textos = new Map<string, string>();
    const enviadas = new Set<string>();
    const correcoes = new Map<string, RespostaCorrecao>();
    const anuladas = new Set<string>();

    for (const r of respostas) {
      if (r.alternativa_id) map.set(r.questao_id, r.alternativa_id);
      if (r.correta !== null) {
        corretas.set(r.questao_id, r.correta);
      } else if (r.pontos != null) {
        // Discursiva corrigida: "errada" abaixo do threshold 70 (filtro de erros)
        corretas.set(r.questao_id, r.pontos >= 70);
      }
      if (r.resposta_texto) textos.set(r.questao_id, r.resposta_texto);
      if (r.enviada_em) enviadas.add(r.questao_id);
      if (r.correcao) correcoes.set(r.questao_id, r.correcao);
      if (r.anulada_usuario) anuladas.add(r.questao_id);
    }

    this.respostaIds.set(new Map(respostas.map((r) => [r.questao_id, r.id])));
    this.respostasMap.set(map);
    this.respostasCorretasMap.set(corretas);
    this.respostasTextoMap.set(textos);
    this.enviadas.set(enviadas);
    this.correcoesMap.set(correcoes);
    this.anuladasSet.set(anuladas);
  }

  /**
   * Quando a navegação vem da tela de resultado, hidrata as respostas e
   * anotações a partir do último resultado em memória (sem novo round-trip).
   */
  private hidratarRespostas(provaId: string): void {
    const lastResultado = this.tentativaService.lastResultado();
    const navState = history.state as { fromResultado?: boolean } | null;

    if (lastResultado?.tentativa.prova_id === provaId && navState?.fromResultado) {
      this.tentativaId.set(lastResultado.tentativa.id);
      const map = new Map<string, string>();
      const corretas = new Map<string, boolean>();
      const anuladas = new Set<string>();
      for (const r of lastResultado.respostas) {
        if (r.alternativa_id) {
          map.set(r.questao_id, r.alternativa_id);
        }
        if (r.correta !== null) {
          corretas.set(r.questao_id, r.correta);
        }
        if (r.anulada_usuario) {
          anuladas.add(r.questao_id);
        }
      }
      this.respostaIds.set(new Map(lastResultado.respostas.map((r) => [r.questao_id, r.id])));
      this.respostasMap.set(map);
      this.respostasCorretasMap.set(corretas);
      this.anuladasSet.set(anuladas);

      void this.anotacaoService.carregarPorTentativa(lastResultado.tentativa.id).then((result) => {
        if (!result.ok) {
          this.anotacoesErro.set(result.error);
        }
      });
    }
  }

  protected anotacaoConteudo(questaoId: string): string | null {
    return this.anotacaoService.anotacoes().get(questaoId)?.conteudo ?? null;
  }

  protected salvandoAnotacao(questaoId: string): boolean {
    return this.anotacaoService.salvandoQuestoes().has(questaoId);
  }

  protected erroAnotacao(questaoId: string): string | null {
    return this.anotacaoService.errosQuestoes().get(questaoId) ?? null;
  }

  protected async onSalvarAnotacao(questaoId: string, conteudo: string): Promise<void> {
    const tentativaId = this.tentativaId();
    if (!tentativaId) return;
    await this.anotacaoService.salvar(tentativaId, questaoId, conteudo);
  }

  protected async onExcluirAnotacao(questaoId: string): Promise<void> {
    const tentativaId = this.tentativaId();
    if (!tentativaId) return;
    await this.anotacaoService.excluir(tentativaId, questaoId);
  }
}
