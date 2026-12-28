import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  OnDestroy,
  OnInit,
  inject,
  signal,
  computed,
  PLATFORM_ID,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { Bookmark, ChevronDown, FileX } from '../../../shared/icons/bm-icons';
import { TentativaService } from '../../../core/services/tentativa.service';
import { ProvaService } from '../../../core/services/prova.service';
import { TimerService } from '../../../core/services/timer.service';
import { NotificationService } from '../../../core/services/notification.service';
import { FocoModoService } from '../../../core/services/foco-modo.service';
import { GrifoService } from '../../../core/services/grifo.service';
import { DesenhoService } from '../../../core/services/desenho.service';
import { CorrecaoIaService } from '../../../core/services/correcao-ia.service';
import type { GemeaDisponivel, QuestaoComAlternativas } from '../../../core/models/questao';
import type { Tentativa, ModoProva } from '../../../core/models/tentativa';
import type { RespostaCorrecao } from '../../../core/models/correcao';
import type { EstadoRespostaAberta } from '../../../shared/components/resposta-aberta-input/resposta-aberta-input.component';
import { UiIconComponent } from '../../../shared/components/ui/icon/ui-icon.component';
import { UiConfirmDialogComponent } from '../../../shared/components/ui/confirm-dialog/ui-confirm-dialog.component';
import { ProvaHeaderComponent } from '../../../shared/components/prova-header/prova-header.component';
import { QuestaoCardComponent } from '../../../shared/components/questao-card/questao-card.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { GradeItemComponent } from '../../../shared/components/grade-item/grade-item.component';
import { GrifoToolbarComponent } from '../../../shared/components/grifo-toolbar/grifo-toolbar.component';
import { DesenhoCamadaComponent } from '../../../shared/components/desenho-camada/desenho-camada.component';
import { DesenhoToolbarComponent } from '../../../shared/components/desenho-toolbar/desenho-toolbar.component';

/** Prefixo do rascunho local de alternativas riscadas (uma chave por tentativa). */
const ELIMINADAS_KEY_PREFIX = 'bm_eliminadas_';

/** Intervalo do poll da correção de IA de uma resposta aberta. */
const POLL_CORRECAO_MS = 3_000;
/**
 * Teto da espera pela correção. A edge function pode devolver 202 (outra
 * chamada já tem o claim) ou morrer no meio do processamento — sem este teto o
 * aluno ficaria com "Aurora está corrigindo…" para sempre. No fim, cai em
 * `erro`, que mostra o botão "tentar de novo".
 */
const TIMEOUT_CORRECAO_MS = 45_000;

@Component({
  selector: 'app-tentativa-exec',
  standalone: true,
  imports: [ProvaHeaderComponent, QuestaoCardComponent, UiIconComponent, UiConfirmDialogComponent, EmptyStateComponent, GradeItemComponent, GrifoToolbarComponent, DesenhoCamadaComponent, DesenhoToolbarComponent],
  providers: [TimerService],
  templateUrl: './tentativa-exec.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TentativaExecComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly tentativaService = inject(TentativaService);
  private readonly provaService = inject(ProvaService);
  private readonly timer = inject(TimerService);
  private readonly notifications = inject(NotificationService);
  private readonly correcaoIa = inject(CorrecaoIaService);
  protected readonly focoMode = inject(FocoModoService);
  protected readonly grifos = inject(GrifoService);
  private readonly desenho = inject(DesenhoService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  protected readonly tentativa = signal<Tentativa | null>(null);
  protected readonly questoes = signal<QuestaoComAlternativas[]>([]);
  protected readonly questaoAtualIdx = signal(0);
  protected readonly respostas = signal<Map<string, string>>(new Map());
  protected readonly respostasCorretas = signal<Map<string, string>>(new Map());
  // ---- Questões discursivas ----
  /** Rascunho/texto por questão aberta. */
  protected readonly respostasTexto = signal<Map<string, string>>(new Map());
  /** Questões abertas já enviadas definitivamente. */
  protected readonly enviadas = signal<Set<string>>(new Set());
  /** Envio em andamento (questão atual). */
  protected readonly enviandoAberta = signal<Set<string>>(new Set());
  /** Correção por IA por questão aberta enviada. */
  protected readonly correcoes = signal<Map<string, RespostaCorrecao>>(new Map());
  protected readonly isLoading = signal(true);
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly isPaused = signal(false);
  protected readonly mostrarGrade = signal(false);
  protected readonly mostrarConfirmacao = signal(false);
  protected readonly marcadas = signal<Set<string>>(new Set());
  /** Questões anuladas pelo aluno nesta tentativa (fora das métricas). */
  protected readonly anuladas = signal<Set<string>>(new Set());
  /** Anulação em andamento (por questão), para travar o botão. */
  protected readonly anulandoQuestao = signal<Set<string>>(new Set());
  // ---- Troca de formato (questão gêmea) ----
  /** Gêmea trocável por questao_id (só existe em acervo não-nacional). */
  protected readonly gemeas = signal<Map<string, GemeaDisponivel>>(new Map());
  /** Troca de formato em andamento (por questão), para travar o botão. */
  protected readonly trocandoFormato = signal<Set<string>>(new Set());
  /** Confirmação de descarte de rascunho antes de trocar o formato. */
  protected readonly mostrarConfirmacaoTroca = signal(false);
  /**
   * Alternativas riscadas pelo aluno, por id de alternativa (únicos no acervo,
   * então um conjunto só cobre a prova inteira). É apoio de raciocínio: fica no
   * navegador, nunca vai para o banco nem entra em métrica.
   */
  protected readonly eliminadas = signal<ReadonlySet<string>>(new Set<string>());

  protected readonly chevronDownIcon = ChevronDown;
  protected readonly bookmarkIcon = Bookmark;
  protected readonly fileXIcon = FileX;

  private _finalizado = false;
  private destruido = false;

  /** Questões com poll de correção em andamento (evita loops duplicados). */
  private readonly aguardandoCorrecao = new Set<string>();

  /** Debounce da persistência de rascunho no servidor, isolado por questão. */
  private readonly rascunhoTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly RASCUNHO_DEBOUNCE_MS = 1000;

  protected readonly timerSeconds = this.timer.seconds;
  protected readonly provaNome = this.tentativaService.provaNome;

  protected readonly questaoAtual = computed(() => {
    const q = this.questoes();
    const idx = this.questaoAtualIdx();
    return q[idx] ?? null;
  });

  protected readonly modo = computed<ModoProva>(() => this.tentativa()?.modo ?? 'simulado');

  /** Alvo do botão "limpar grifos" do estojo flutuante. */
  protected readonly questaoAtualId = computed(() => this.questaoAtual()?.id ?? null);

  /** Respondidas = alternativas selecionadas + abertas enviadas. */
  protected readonly totalRespondidas = computed(
    () => this.respostas().size + this.enviadas().size,
  );

  protected readonly questaoAtualDiscursiva = computed(
    () => this.questaoAtual()?.formato === 'resposta_aberta_curta',
  );

  protected readonly respostaTextoAtual = computed(() => {
    const q = this.questaoAtual();
    if (!q) return '';
    return this.respostasTexto().get(q.id) ?? '';
  });

  protected readonly estadoAbertaAtual = computed<EstadoRespostaAberta>(() => {
    const q = this.questaoAtual();
    if (!q) return 'rascunho';
    if (this.enviadas().has(q.id)) return 'enviada';
    if (this.enviandoAberta().has(q.id)) return 'enviando';
    return 'rascunho';
  });

  protected readonly correcaoAtual = computed(() => {
    const q = this.questaoAtual();
    if (!q) return null;
    return this.correcoes().get(q.id) ?? null;
  });

  protected readonly questaoAtualMarcada = computed(() => {
    const q = this.questaoAtual();
    return q ? this.marcadas().has(q.id) : false;
  });

  /** Questão atual anulada pelo aluno. */
  protected readonly anuladaAtual = computed(() => {
    const q = this.questaoAtual();
    return q ? this.anuladas().has(q.id) : false;
  });

  /** Anulação da questão atual em andamento. */
  protected readonly anulandoAtual = computed(() => {
    const q = this.questaoAtual();
    return q ? this.anulandoQuestao().has(q.id) : false;
  });

  /**
   * Só questões sem recurso cadastrado e não anuladas pelo admin podem ser
   * anuladas pelo aluno (o botão discreto aparece durante a tentativa ativa).
   */
  protected readonly podeAnularAtual = computed(() => {
    const q = this.questaoAtual();
    if (!q) return false;
    const temRecurso = (q.recurso_texto ?? '').trim().length > 0;
    return !temRecurso && !q.anulada;
  });

  /**
   * Formato da gêmea oferecida na questão atual, ou null (sem gêmea, questão
   * já tocada, anulada, ou modo sem resposta). A trava de "já respondida" é a
   * mesma do servidor — aqui só evita oferecer um botão que vai falhar.
   */
  protected readonly formatoGemeaAtual = computed<QuestaoComAlternativas['formato'] | null>(() => {
    const q = this.questaoAtual();
    if (!q || this.modo() === 'visualizar') return null;
    if (this.respostas().has(q.id) || this.enviadas().has(q.id)) return null;
    if (this.anuladas().has(q.id) || q.anulada) return null;
    return this.gemeas().get(q.id)?.formato_gemea ?? null;
  });

  /** Troca da questão atual em andamento. */
  protected readonly trocandoFormatoAtual = computed(() => {
    const q = this.questaoAtual();
    return q ? this.trocandoFormato().has(q.id) : false;
  });

  protected readonly totalMarcadas = computed(() => this.marcadas().size);

  protected readonly respostaSelecionadaAtual = computed(() => {
    const q = this.questaoAtual();
    if (!q) return null;
    return this.respostas().get(q.id) ?? null;
  });

  protected readonly alternativaCorretaAtual = computed(() => {
    const q = this.questaoAtual();
    if (!q) return null;
    return this.respostasCorretas().get(q.id) ?? null;
  });

  protected errou(questaoId: string): boolean {
    const correta = this.respostasCorretas().get(questaoId);
    if (!correta) return false;
    return this.respostas().get(questaoId) !== correta;
  }

  async ngOnInit(): Promise<void> {
    const tentativaId = this.route.snapshot.paramMap.get('tentativaId') ?? '';

    const tentativaAtiva = this.tentativaService.tentativaAtiva();
    const questoesAtivas = this.tentativaService.questoes();

    if (tentativaAtiva?.id === tentativaId && questoesAtivas.length > 0) {
      await this.carregarDeMemoria(tentativaAtiva.prova_id);
    } else {
      // Fallback: F5 ou navegação direta por URL — tenta retomar do servidor
      const result = await this.tentativaService.retomar(tentativaId);
      if (result.ok) {
        await this.carregarDeMemoria(result.data.tentativa.prova_id);
      } else {
        this.erro.set(result.error);
        this.isLoading.set(false);
      }
    }
  }

  private async carregarDeMemoria(provaId: string | null): Promise<void> {
    const tentativaAtiva = this.tentativaService.tentativaAtiva()!;
    this.tentativa.set(tentativaAtiva);
    this.questoes.set(this.tentativaService.questoes());

    const respostasMap = new Map<string, string>();
    const textosMap = new Map<string, string>();
    const enviadasSet = new Set<string>();
    const anuladasSet = new Set<string>();
    for (const r of this.tentativaService.respostas()) {
      if (r.alternativa_id) {
        respostasMap.set(r.questao_id, r.alternativa_id);
      }
      if (r.resposta_texto) {
        textosMap.set(r.questao_id, r.resposta_texto);
      }
      if (r.enviada_em) {
        enviadasSet.add(r.questao_id);
      }
      if (r.anulada_usuario) {
        anuladasSet.add(r.questao_id);
      }
    }
    this.respostas.set(respostasMap);
    this.respostasTexto.set(textosMap);
    this.enviadas.set(enviadasSet);
    this.anuladas.set(anuladasSet);
    this.eliminadas.set(this.lerEliminadasSalvas(tentativaAtiva.id));
    this.grifos.iniciar(tentativaAtiva.id);
    this.desenho.iniciar(tentativaAtiva.id);

    // Restaura correções das abertas já enviadas (pós-F5)
    if (enviadasSet.size > 0) {
      const respostasEnviadas = this.tentativaService
        .respostas()
        .filter((r) => r.enviada_em);
      const idPorResposta = new Map(respostasEnviadas.map((r) => [r.id, r.questao_id]));
      const correcoesResult = await this.tentativaService.listarCorrecoes(
        respostasEnviadas.map((r) => r.id),
      );
      if (correcoesResult.ok) {
        const correcoesMap = new Map<string, RespostaCorrecao>();
        const travadas: { questaoId: string; tentativaRespostaId: string }[] = [];
        for (const c of correcoesResult.data) {
          const questaoId = idPorResposta.get(c.tentativa_resposta_id);
          if (!questaoId) continue;
          correcoesMap.set(questaoId, c);
          if (c.status === 'pendente' || c.status === 'corrigindo') {
            travadas.push({ questaoId, tentativaRespostaId: c.tentativa_resposta_id });
          }
        }
        this.correcoes.set(correcoesMap);

        // Correção que ficou no meio (F5, aba fechada, claim órfão) não se
        // resolve sozinha: re-dispara e volta a acompanhar.
        const silencioso = tentativaAtiva.modo !== 'estudo';
        for (const t of travadas) {
          void this.corrigirQuestao(t.questaoId, t.tentativaRespostaId, { silencioso });
        }
      }
    }

    if (tentativaAtiva.modo === 'estudo') {
      const corretasMap = new Map<string, string>();
      for (const q of this.questoes()) {
        if (respostasMap.has(q.id)) {
          const altCorreta = q.alternativas.find((a) => a.correta)?.id;
          if (altCorreta) {
            corretasMap.set(q.id, altCorreta);
          }
        }
      }
      this.respostasCorretas.set(corretasMap);
    }

    // Gêmeas trocáveis: acessório. Se a chamada falhar a prova roda igual,
    // só sem o botão de trocar formato.
    const gemeasResult = await this.tentativaService.listarGemeas(tentativaAtiva.id);
    if (gemeasResult.ok) {
      this.gemeas.set(new Map(gemeasResult.data.map((g) => [g.questao_id, g])));
    }

    this.timer.start(tentativaAtiva.tempo_acumulado_segundos);

    if (!this.tentativaService.provaNome() && provaId) {
      const provaResult = await this.provaService.buscarProva(provaId);
      if (provaResult.ok) {
        this.tentativaService.setProvaNome(provaResult.data.nome);
      }
    }

    this.isLoading.set(false);
  }

  ngOnDestroy(): void {
    this.destruido = true;
    const segundos = this.timer.seconds();
    this.timer.stop();
    this.focoMode.desativar();
    this.grifos.encerrar();
    this.desenho.encerrar();
    const tentativa = this.tentativa();

    // Flush de rascunhos ainda em debounce, para não perder o que foi digitado.
    if (tentativa) {
      for (const [questaoId, timer] of this.rascunhoTimers) {
        clearTimeout(timer);
        if (this.enviadas().has(questaoId)) continue;
        const texto = this.respostasTexto().get(questaoId);
        if (texto !== undefined) {
          void this.tentativaService.salvarRespostaTexto(tentativa.id, questaoId, texto);
        }
      }
    }
    this.rascunhoTimers.clear();

    if (!this._finalizado && tentativa) {
      void this.tentativaService.pausar(tentativa.id, segundos);
    }
  }

  protected async onResponder(alternativaId: string): Promise<void> {
    const tentativa = this.tentativa();
    const questao = this.questaoAtual();
    if (!tentativa || !questao) return;

    if (this.modo() === 'estudo' && this.respostasCorretas().has(questao.id)) return;

    // Alternativa riscada está fora do jogo: nem clique nem atalho a seleciona.
    if (this.eliminadas().has(alternativaId)) return;

    const anteriorResposta = this.respostas().get(questao.id);
    if (anteriorResposta === alternativaId) return;

    this.respostas.update((m) => {
      const next = new Map(m);
      next.set(questao.id, alternativaId);
      return next;
    });

    const result = await this.tentativaService.salvarResposta(
      tentativa.id,
      questao.id,
      alternativaId,
    );

    if (!result.ok) {
      // Rollback da seleção otimista
      this.respostas.update((m) => {
        const next = new Map(m);
        if (anteriorResposta !== undefined) {
          next.set(questao.id, anteriorResposta);
        } else {
          next.delete(questao.id);
        }
        return next;
      });
      this.notifications.error('Não foi possível salvar a resposta. Tente novamente.');
      return;
    }

    if (this.modo() === 'estudo') {
      const altCorreta = questao.alternativas.find((a) => a.correta)?.id ?? null;
      if (altCorreta) {
        this.respostasCorretas.update((m) => {
          const next = new Map(m);
          next.set(questao.id, altCorreta);
          return next;
        });
      }
    }
  }

  // ---- Questões discursivas ----

  protected onSalvarRascunho(texto: string): void {
    const tentativa = this.tentativa();
    const questao = this.questaoAtual();
    if (!tentativa || !questao || this.enviadas().has(questao.id)) return;

    // Estado local imediato, sempre na questão correta.
    this.respostasTexto.update((m) => {
      const next = new Map(m);
      next.set(questao.id, texto);
      return next;
    });

    // Debounce da persistência, isolado por questão. O id é capturado agora —
    // navegar antes do disparo não muda o destino do rascunho. Autosave
    // silencioso: erro não interrompe a digitação.
    const tentativaId = tentativa.id;
    const questaoId = questao.id;
    const timerAtual = this.rascunhoTimers.get(questaoId);
    if (timerAtual) clearTimeout(timerAtual);
    this.rascunhoTimers.set(
      questaoId,
      setTimeout(() => {
        this.rascunhoTimers.delete(questaoId);
        void this.tentativaService.salvarRespostaTexto(tentativaId, questaoId, texto);
      }, this.RASCUNHO_DEBOUNCE_MS),
    );
  }

  protected async onEnviarTexto(texto: string): Promise<void> {
    const tentativa = this.tentativa();
    const questao = this.questaoAtual();
    if (!tentativa || !questao || this.enviadas().has(questao.id)) return;

    // Cancela autosave pendente: o envio já persiste o texto definitivo.
    const timerRascunho = this.rascunhoTimers.get(questao.id);
    if (timerRascunho) {
      clearTimeout(timerRascunho);
      this.rascunhoTimers.delete(questao.id);
    }

    this.enviandoAberta.update((s) => new Set(s).add(questao.id));
    this.respostasTexto.update((m) => {
      const next = new Map(m);
      next.set(questao.id, texto);
      return next;
    });

    const result = await this.tentativaService.enviarRespostaAberta(tentativa.id, questao.id, texto);

    if (!result.ok) {
      this.enviandoAberta.update((s) => {
        const next = new Set(s);
        next.delete(questao.id);
        return next;
      });
      this.notifications.error(result.error);
      return;
    }

    this.enviadas.update((s) => new Set(s).add(questao.id));
    this.setCorrecao(questao.id, result.data.correcao);

    // O envio já terminou: destravar aqui, porque a correção roda em segundo
    // plano com o próprio estado (spinner do feedback da Aurora).
    this.enviandoAberta.update((s) => {
      const next = new Set(s);
      next.delete(questao.id);
      return next;
    });

    // Estudo: o feedback inline aparece na tela, então o poll leva ao estado
    // `erro` (com "tentar de novo") se estourar. Simulado: silencioso, a tela
    // de resultado tem o próprio loop de espera e consolidação.
    void this.corrigirQuestao(questao.id, result.data.resposta.id, {
      silencioso: this.modo() !== 'estudo',
    });
  }

  protected async onTentarCorrecaoNovamente(): Promise<void> {
    const questao = this.questaoAtual();
    const tentativaRespostaId = this.correcaoAtual()?.tentativa_resposta_id;
    if (!questao || !tentativaRespostaId) return;
    this.correcoes.update((m) => {
      const atual = m.get(questao.id);
      if (!atual) return m;
      const next = new Map(m);
      next.set(questao.id, { ...atual, status: 'corrigindo' });
      return next;
    });
    await this.corrigirQuestao(questao.id, tentativaRespostaId);
  }

  private async corrigirQuestao(
    questaoId: string,
    tentativaRespostaId: string,
    opts: { silencioso?: boolean } = {},
  ): Promise<void> {
    if (this.aguardandoCorrecao.has(questaoId)) return;
    this.aguardandoCorrecao.add(questaoId);
    try {
      const result = await this.correcaoIa.corrigir(tentativaRespostaId);
      if (!result.ok) {
        if (!opts.silencioso) {
          this.marcarCorrecaoComErro(questaoId);
          this.notifications.error(result.error);
        }
        return;
      }

      this.setCorrecao(questaoId, result.data);

      // A função pode devolver um estado não-terminal (202 de claim
      // concorrente, ou a correção ainda pendente): daí em diante o cliente
      // faz poll até fechar, senão o spinner nunca sai da tela.
      if (result.data.status === 'pendente' || result.data.status === 'corrigindo') {
        await this.aguardarCorrecao(questaoId, tentativaRespostaId, opts);
      }
    } finally {
      this.aguardandoCorrecao.delete(questaoId);
    }
  }

  /**
   * Poll do status da correção até um estado terminal ou até o timeout. No
   * timeout marca `erro`, que é o único estado com saída para o aluno
   * ("tentar de novo"); no silencioso (simulado) deixa como está, porque a
   * tela de resultado tem o próprio loop de espera e consolidação.
   */
  private async aguardarCorrecao(
    questaoId: string,
    tentativaRespostaId: string,
    opts: { silencioso?: boolean } = {},
  ): Promise<void> {
    const inicio = Date.now();

    while (!this.destruido) {
      await new Promise((r) => setTimeout(r, POLL_CORRECAO_MS));
      if (this.destruido) return;

      const result = await this.tentativaService.listarCorrecoes([tentativaRespostaId]);
      const correcao = result.ok ? result.data[0] : null;
      if (correcao) {
        this.setCorrecao(questaoId, correcao);
        if (correcao.status !== 'pendente' && correcao.status !== 'corrigindo') return;
      }

      if (Date.now() - inicio > TIMEOUT_CORRECAO_MS) {
        if (!opts.silencioso) this.marcarCorrecaoComErro(questaoId);
        return;
      }
    }
  }

  private setCorrecao(questaoId: string, correcao: RespostaCorrecao): void {
    this.correcoes.update((m) => {
      const next = new Map(m);
      next.set(questaoId, correcao);
      return next;
    });
  }

  /** Estado `erro`: exibe o botão "tentar de novo" no feedback da Aurora. */
  private marcarCorrecaoComErro(questaoId: string): void {
    this.correcoes.update((m) => {
      const atual = m.get(questaoId);
      if (!atual) return m;
      const next = new Map(m);
      next.set(questaoId, { ...atual, status: 'erro' });
      return next;
    });
  }

  /** Anula/desanula a questão atual pelo aluno (otimista, com rollback). */
  protected async onToggleAnular(anular: boolean): Promise<void> {
    const tentativa = this.tentativa();
    const questao = this.questaoAtual();
    if (!tentativa || !questao) return;
    if (this.anulandoQuestao().has(questao.id)) return;

    this.anulandoQuestao.update((s) => new Set(s).add(questao.id));
    this.anuladas.update((s) => {
      const next = new Set(s);
      if (anular) next.add(questao.id);
      else next.delete(questao.id);
      return next;
    });

    const result = await this.tentativaService.anularQuestao(tentativa.id, questao.id, anular);

    this.anulandoQuestao.update((s) => {
      const next = new Set(s);
      next.delete(questao.id);
      return next;
    });

    if (!result.ok) {
      // Rollback da atualização otimista
      this.anuladas.update((s) => {
        const next = new Set(s);
        if (anular) next.delete(questao.id);
        else next.add(questao.id);
        return next;
      });
      this.notifications.error(result.error);
    }
  }

  // ---- Troca de formato (questão gêmea) ----

  /** Rascunho digitado na questão atual — perdido na troca, então confirma. */
  private temRascunhoAtual(): boolean {
    const q = this.questaoAtual();
    if (!q) return false;
    return (this.respostasTexto().get(q.id) ?? '').trim().length > 0;
  }

  protected onTrocarFormato(): void {
    if (this.temRascunhoAtual()) {
      this.mostrarConfirmacaoTroca.set(true);
      return;
    }
    void this.trocarFormato();
  }

  protected cancelarTroca(): void {
    this.mostrarConfirmacaoTroca.set(false);
  }

  protected confirmarTroca(): void {
    this.mostrarConfirmacaoTroca.set(false);
    void this.trocarFormato();
  }

  /**
   * Substitui a questão atual pela gêmea do outro formato. Todo o estado local
   * é indexado por `questao.id` e o id MUDA na troca, então cada mapa precisa
   * migrar de chave — senão o rascunho, a marcação e a gêmea ficam órfãos.
   */
  private async trocarFormato(): Promise<void> {
    const tentativa = this.tentativa();
    const questao = this.questaoAtual();
    if (!tentativa || !questao) return;
    if (this.trocandoFormato().has(questao.id)) return;

    const antigoId = questao.id;

    // Autosave em voo escreveria o rascunho na questão que está saindo.
    const timerRascunho = this.rascunhoTimers.get(antigoId);
    if (timerRascunho) {
      clearTimeout(timerRascunho);
      this.rascunhoTimers.delete(antigoId);
    }

    this.trocandoFormato.update((s) => new Set(s).add(antigoId));

    const result = await this.tentativaService.trocarFormatoQuestao(tentativa.id, antigoId);

    this.trocandoFormato.update((s) => {
      const next = new Set(s);
      next.delete(antigoId);
      return next;
    });

    if (!result.ok) {
      this.notifications.error(result.error);
      return;
    }

    const nova = result.data.questao;

    // Mesma posição: a numeração da prova não muda.
    this.questoes.update((qs) => qs.map((q) => (q.id === antigoId ? nova : q)));

    // O rascunho pertencia ao enunciado antigo — o servidor já o descartou.
    this.respostasTexto.update((m) => {
      const next = new Map(m);
      next.delete(antigoId);
      return next;
    });
    this.respostas.update((m) => {
      const next = new Map(m);
      next.delete(antigoId);
      return next;
    });

    // Marcação e anulação são do aluno sobre a questão LÓGICA: acompanham.
    this.marcadas.update((s) => this.migrarChave(s, antigoId, nova.id));
    this.anuladas.update((s) => this.migrarChave(s, antigoId, nova.id));

    // Mapa invertido: dá para voltar ao formato anterior.
    this.gemeas.update((m) => {
      const next = new Map(m);
      next.delete(antigoId);
      next.set(nova.id, result.data.gemea);
      return next;
    });
  }

  /** Move um item de Set de uma chave para outra, preservando a presença. */
  private migrarChave(set: Set<string>, de: string, para: string): Set<string> {
    if (!set.has(de)) return set;
    const next = new Set(set);
    next.delete(de);
    next.add(para);
    return next;
  }

  protected toggleMarcar(): void {
    const q = this.questaoAtual();
    if (!q) return;
    this.marcadas.update((s) => {
      const next = new Set(s);
      if (next.has(q.id)) {
        next.delete(q.id);
      } else {
        next.add(q.id);
      }
      return next;
    });
  }

  // ---- Eliminação de alternativas ----

  /**
   * Risca/restaura uma alternativa. Puro apoio visual: não altera resposta nem
   * chama o servidor, só persiste local para sobreviver a um F5 no meio da prova.
   */
  protected onToggleEliminarAlternativa(evento: {
    alternativaId: string;
    eliminar: boolean;
  }): void {
    this.eliminadas.update((s) => {
      const next = new Set(s);
      if (evento.eliminar) next.add(evento.alternativaId);
      else next.delete(evento.alternativaId);
      return next;
    });
    this.salvarEliminadas();
  }

  /** Atalho Shift + A–E / 1–5: risca a alternativa daquela posição. */
  private toggleEliminarPorIndice(idx: number): void {
    const alternativas = this.questaoAtual()?.alternativas;
    if (!alternativas?.length || idx < 0 || idx >= alternativas.length) return;
    const alt = [...alternativas].sort((a, b) => a.ordem - b.ordem)[idx];
    if (!alt) return;
    // A alternativa marcada não pode ser riscada — a risca contradiria a resposta.
    if (this.respostas().get(this.questaoAtual()!.id) === alt.id) return;
    // Com gabarito na tela (estudo já respondido) riscar não faz mais sentido.
    if (this.modo() === 'estudo' && this.respostasCorretas().has(this.questaoAtual()!.id)) return;
    this.onToggleEliminarAlternativa({
      alternativaId: alt.id,
      eliminar: !this.eliminadas().has(alt.id),
    });
  }

  private lerEliminadasSalvas(tentativaId: string): ReadonlySet<string> {
    if (!this.isBrowser) return new Set<string>();
    try {
      const raw = sessionStorage.getItem(ELIMINADAS_KEY_PREFIX + tentativaId);
      if (!raw) return new Set<string>();
      const ids: unknown = JSON.parse(raw);
      if (!Array.isArray(ids)) return new Set<string>();
      return new Set(ids.filter((id): id is string => typeof id === 'string'));
    } catch {
      return new Set<string>();
    }
  }

  private salvarEliminadas(): void {
    const tentativa = this.tentativa();
    if (!this.isBrowser || !tentativa) return;
    try {
      sessionStorage.setItem(
        ELIMINADAS_KEY_PREFIX + tentativa.id,
        JSON.stringify([...this.eliminadas()]),
      );
    } catch {
      // Storage cheio ou bloqueado: a risca continua valendo em memória.
    }
  }

  private limparEliminadasSalvas(): void {
    const tentativa = this.tentativa();
    if (!this.isBrowser || !tentativa) return;
    try {
      sessionStorage.removeItem(ELIMINADAS_KEY_PREFIX + tentativa.id);
    } catch {
      // Sem storage não há o que limpar.
    }
  }

  protected irParaQuestao(idx: number): void {
    this.questaoAtualIdx.set(idx);
  }

  protected proximaQuestao(): void {
    if (this.questaoAtualIdx() < this.questoes().length - 1) {
      this.questaoAtualIdx.update((i) => i + 1);
    }
  }

  protected questaoAnterior(): void {
    if (this.questaoAtualIdx() > 0) {
      this.questaoAtualIdx.update((i) => i - 1);
    }
  }

  protected voltarParaSimulados(): void {
    void this.router.navigate(['/dashboard/simulados']);
  }

  protected onSair(): void {
    const tentativa = this.tentativa();
    if (tentativa) {
      // Simulados personalizados não possuem página de detalhe útil
      void this.router.navigate(['/dashboard/simulados']);
    }
  }

  protected onTogglePausar(): void {
    if (this.isPaused()) {
      this.timer.resume();
      this.isPaused.set(false);
    } else {
      this.timer.pause();
      this.isPaused.set(true);
    }
  }

  protected readonly questoesNaoRespondidas = computed(() =>
    this.questoes().filter(
      (q) =>
        !this.respostas().has(q.id) &&
        !this.enviadas().has(q.id) &&
        !this.anuladas().has(q.id),
    ).length,
  );

  /** Abertas com rascunho digitado mas nunca enviadas — perdem o texto na finalização. */
  protected readonly abertasNaoEnviadas = computed(() =>
    this.questoes().filter(
      (q) =>
        q.formato === 'resposta_aberta_curta' &&
        !this.enviadas().has(q.id) &&
        !this.anuladas().has(q.id) &&
        (this.respostasTexto().get(q.id) ?? '').trim().length > 0,
    ).length,
  );

  protected readonly mensagemFinalizacao = computed(() => {
    const naoResp = this.questoesNaoRespondidas();
    const marc = this.totalMarcadas();
    const abertas = this.abertasNaoEnviadas();
    const parts: string[] = [];

    if (abertas > 0) {
      parts.push(
        `${abertas} ${abertas === 1 ? 'resposta discursiva escrita mas não enviada (não será corrigida)' : 'respostas discursivas escritas mas não enviadas (não serão corrigidas)'}`,
      );
    }
    if (naoResp > 0) {
      parts.push(`${naoResp} ${naoResp === 1 ? 'questão sem resposta' : 'questões sem resposta'}`);
    }
    if (marc > 0) {
      parts.push(`${marc} ${marc === 1 ? 'questão marcada para revisão' : 'questões marcadas para revisão'}`);
    }

    if (parts.length > 0) {
      return `Você ainda tem ${parts.join(' e ')}. Deseja finalizar mesmo assim?`;
    }
    return 'Todas as questões foram respondidas. Deseja finalizar a prova?';
  });

  protected onFinalizar(): void {
    this.mostrarConfirmacao.set(true);
  }

  protected cancelarFinalizacao(): void {
    this.mostrarConfirmacao.set(false);
  }

  protected async confirmarFinalizacao(): Promise<void> {
    this.mostrarConfirmacao.set(false);
    const tentativa = this.tentativa();
    // Duplo toque em "Finalizar" disparava duas finalizacoes concorrentes.
    if (!tentativa || this.salvando() || this._finalizado) return;

    this.salvando.set(true);
    this.timer.pause();

    const result = await this.tentativaService.finalizar(tentativa.id, this.timer.seconds());

    this.salvando.set(false);

    if (result.ok) {
      this._finalizado = true;
      this.limparEliminadasSalvas();
      this.desenho.apagarTudo();
      // Os grifos NÃO são apagados aqui: eles seguem para a revisão, onde o
      // aluno vê o que marcou durante a prova e pode apagar.
      this.tentativaService.setLastResultado(result.data);
      void this.router.navigate([
        '/dashboard/simulados',
        tentativa.prova_id ?? 'removida',
        'tentativa',
        tentativa.id,
        'resultado',
      ]);
    } else {
      this.timer.resume();
      this.notifications.error('Não foi possível finalizar a prova. Tente novamente.');
    }
  }

  @HostListener('document:keydown', ['$event'])
  protected onKeydown(event: KeyboardEvent): void {
    if (
      this.isLoading() ||
      this.isPaused() ||
      this.salvando() ||
      this._finalizado ||
      this.mostrarConfirmacao() ||
      this.mostrarConfirmacaoTroca()
    )
      return;

    const tag = (event.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    // Shift + A–E / 1–5 risca a alternativa. Vem antes do switch porque com
    // Shift o `key` das letras chega maiúsculo e o dos números vira símbolo.
    if (event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const letraIdx = { a: 0, b: 1, c: 2, d: 3, e: 4 }[event.key.toLowerCase()] ?? -1;
      const digitoIdx = /^Digit[1-5]$/.test(event.code) ? Number(event.code.slice(5)) - 1 : -1;
      const idx = letraIdx >= 0 ? letraIdx : digitoIdx;
      if (idx >= 0) {
        event.preventDefault();
        this.toggleEliminarPorIndice(idx);
        return;
      }
    }

    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        this.questaoAnterior();
        break;
      case 'ArrowRight':
        event.preventDefault();
        this.proximaQuestao();
        break;
      case 'm':
      case 'M':
        event.preventDefault();
        this.toggleMarcar();
        break;
      default: {
        const alternativas = this.questaoAtual()?.alternativas;
        if (!alternativas?.length) return;

        const letraMap: Record<string, number> = { a: 0, b: 1, c: 2, d: 3, e: 4 };
        const numMap: Record<string, number> = { '1': 0, '2': 1, '3': 2, '4': 3, '5': 4 };

        const idx = letraMap[event.key.toLowerCase()] ?? numMap[event.key] ?? -1;
        if (idx >= 0 && idx < alternativas.length) {
          event.preventDefault();
          const sorted = [...alternativas].sort((a, b) => a.ordem - b.ordem);
          const alt = sorted[idx];
          if (alt) {
            void this.onResponder(alt.id);
          }
        }
        break;
      }
    }
  }
}
