import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import type { Questao, QuestaoComAlternativas } from '../../../core/models/questao';
import type { ModoProva } from '../../../core/models/tentativa';
import type { RespostaCorrecao } from '../../../core/models/correcao';
import type { EstadoAlternativa } from '../alternativa-item/alternativa-item.component';
import { MarkdownComponent, provideMarkdown } from 'ngx-markdown';
import { AlternativaItemComponent } from '../alternativa-item/alternativa-item.component';
import { QuestaoExplicacaoComponent } from '../questao-explicacao/questao-explicacao.component';
import {
  RespostaAbertaInputComponent,
  type EstadoRespostaAberta,
} from '../resposta-aberta-input/resposta-aberta-input.component';
import { AuroraConviteComponent } from '../aurora-convite/aurora-convite.component';
import { CorrecaoFeedbackComponent } from '../correcao-feedback/correcao-feedback.component';
import { RespostaPadraoComponent } from '../resposta-padrao/resposta-padrao.component';
import { QuestaoRecursoComponent } from '../questao-recurso/questao-recurso.component';
import { UiIconComponent } from '../ui/icon/ui-icon.component';
import { ArrowLeftRight } from 'lucide-angular';
import { Ban } from '../../icons/bm-icons';
import { GrifavelDirective } from '../../directives/grifavel.directive';
import { FormatarEnunciadoPipe } from '../../pipes/formatar-enunciado.pipe';
import { ImagemProtegidaPipe } from '../../pipes/imagem-protegida.pipe';
import { AsyncPipe } from '@angular/common';

@Component({
  selector: 'app-questao-card',
  standalone: true,
  imports: [
    MarkdownComponent,
    FormatarEnunciadoPipe,
    AlternativaItemComponent,
    AuroraConviteComponent,
    QuestaoExplicacaoComponent,
    RespostaAbertaInputComponent,
    CorrecaoFeedbackComponent,
    RespostaPadraoComponent,
    QuestaoRecursoComponent,
    UiIconComponent,
    ImagemProtegidaPipe,
    AsyncPipe,
    GrifavelDirective,
  ],
  templateUrl: './questao-card.component.html',
  providers: [provideMarkdown()],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuestaoCardComponent {
  questao = input.required<QuestaoComAlternativas>();
  numero = input.required<number>();
  modo = input.required<ModoProva>();
  respostaSelecionada = input<string | null>(null);
  alternativaCorreta = input<string | null>(null);
  gabaritioVisivel = input<boolean>(false);

  // ---- Questão discursiva ----
  /** Rascunho/texto da resposta aberta (restaurado do servidor). */
  respostaTexto = input<string>('');
  estadoRespostaAberta = input<EstadoRespostaAberta>('rascunho');
  correcao = input<RespostaCorrecao | null>(null);

  /**
   * Resposta desta questão numa prova já finalizada: libera "Conversar com a Aurora".
   * Quem está no meio da prova não passa, e o banco também recusa.
   */
  tentativaRespostaId = input<string | null>(null);

  // ---- Recurso e anulação ----
  /** Aluno anulou esta questão na tentativa (fora das métricas). */
  anuladaUsuario = input<boolean>(false);
  /** Exibe o botão discreto de anular/desanular (tentativa ativa, sem recurso). */
  podeAnular = input<boolean>(false);
  /** Requisição de anulação em andamento (trava o botão). */
  anulandoQuestao = input<boolean>(false);

  // ---- Troca de formato (questão gêmea) ----
  /**
   * Formato da gêmea disponível para esta questão (mesma questão lógica no
   * outro formato). `null` = sem gêmea trocável, o botão não aparece.
   */
  formatoGemea = input<Questao['formato'] | null>(null);
  /** Troca em andamento (trava o botão). */
  trocandoFormato = input<boolean>(false);

  // ---- Modo foco ----
  /**
   * Modo foco ativo: esconde a troca de formato do cabeçalho para deixar só
   * enunciado e resposta na tela. Anular/desanular continua disponível — é
   * uma decisão sobre a própria questão, e escondê-la obrigaria o aluno a sair
   * do foco só para descartar uma questão ruim.
   */
  focoAtivo = input<boolean>(false);

  // ---- Eliminação de alternativas ----
  /**
   * Ids das alternativas riscadas pelo aluno. Chega o conjunto inteiro da
   * tentativa: os ids são únicos, então cada card só enxerga os seus.
   */
  alternativasEliminadas = input<ReadonlySet<string>>(new Set<string>());
  /** Libera o botão de riscar (só faz sentido com a tentativa em andamento). */
  permitirEliminar = input<boolean>(false);

  responder = output<string>();
  salvarRascunho = output<string>();
  enviarTexto = output<string>();
  tentarCorrecaoNovamente = output<void>();
  /** Emite o novo estado de anulação: true = anular, false = desanular. */
  toggleAnular = output<boolean>();
  /** Pede a troca desta questão pela gêmea do outro formato. */
  trocarFormato = output<void>();
  /** Risca/restaura uma alternativa como apoio de raciocínio. */
  toggleEliminarAlternativa = output<{ alternativaId: string; eliminar: boolean }>();

  protected readonly iconAnular = Ban;
  protected readonly iconTrocarFormato = ArrowLeftRight;

  /** Rótulo do botão descreve o DESTINO da troca, não o estado atual. */
  protected readonly rotuloTrocaFormato = computed(() =>
    this.formatoGemea() === 'resposta_aberta_curta'
      ? 'Responder por escrito'
      : 'Responder por alternativas',
  );
  protected readonly imgCarregada = signal(false);
  protected readonly imgErro = signal(false);

  constructor() {
    // O card é reutilizado entre questões (input muda no mesmo componente).
    // Sem reset, o estado de imagem de uma questão vaza para a próxima.
    effect(
      () => {
        this.questao().imagem_url;
        this.imgCarregada.set(false);
        this.imgErro.set(false);
      },
      { allowSignalWrites: true },
    );
  }

  protected readonly ehDiscursiva = computed(
    () => this.questao().formato === 'resposta_aberta_curta',
  );

  /** Resposta padrão/correção aparecem quando a resposta foi enviada (estudo)
   * ou o gabarito está liberado (visualizar/revisão). Em simulado o gabarito
   * chega mascarado do servidor, então nada vaza mesmo se renderizar. */
  protected readonly exibirGabaritoAberto = computed(() => {
    if (!this.ehDiscursiva()) return false;
    const modo = this.modo();
    if (modo === 'visualizar' || this.gabaritioVisivel()) return true;
    return modo === 'estudo' && this.estadoRespostaAberta() === 'enviada';
  });

  protected readonly exibirExplicacao = computed(() => {
    if (this.ehDiscursiva()) {
      return !!this.questao().explicacao && this.exibirGabaritoAberto();
    }
    return this.exibirExplicacaoMc();
  });

  private readonly exibirExplicacaoMc = computed(() => {
    if (!this.questao().explicacao) return false;
    const modo = this.modo();
    if (modo === 'visualizar') return true;
    if (modo === 'estudo') {
      return this.respostaSelecionada() !== null && this.alternativaCorreta() !== null;
    }
    return false;
  });

  protected readonly naoRespondida = computed(() => {
    if (!this.gabaritioVisivel()) return false;
    if (this.ehDiscursiva()) return this.estadoRespostaAberta() !== 'enviada';
    return this.respostaSelecionada() === null;
  });

  /** Objetiva errada ou em branco, na revisão. */
  protected readonly errouObjetiva = computed(() => {
    if (this.ehDiscursiva() || !this.gabaritioVisivel()) return false;
    const marcada = this.respostaSelecionada();
    return !marcada || !this.alternativasMap().get(marcada)?.correta;
  });

  protected readonly alternativasMap = computed(
    () => new Map(this.questao().alternativas.map((a) => [a.id, a])),
  );

  /** Letras das alternativas corretas, para o componente de explicação pintar o verde pelo gabarito. */
  protected readonly letrasCorretas = computed(() =>
    this.questao().alternativas.filter((a) => a.correta).map((a) => a.letra),
  );

  protected estadoAlternativa(altId: string): EstadoAlternativa {
    const selecionada = this.respostaSelecionada();
    const corretaId = this.alternativaCorreta();
    const gabarito = this.gabaritioVisivel();
    const modo = this.modo();

    if (modo === 'visualizar' || gabarito) {
      const alt = this.alternativasMap().get(altId);
      if (alt?.correta) return 'correta';
      if (altId === selecionada) return 'errada';
      return 'desabilitada';
    }

    if (modo === 'estudo' && corretaId !== null) {
      const alt = this.alternativasMap().get(altId);
      if (alt?.correta) return 'correta';
      if (altId === selecionada) return 'errada';
      return 'desabilitada';
    }

    if (altId === selecionada) return 'selecionada';
    return 'idle';
  }

  /**
   * Riscar só vale para a alternativa que ainda está em jogo: nunca a que o
   * aluno marcou (a risca contradiria a resposta) e nunca com gabarito na tela.
   */
  protected podeEliminar(altId: string): boolean {
    if (!this.permitirEliminar() || this.ehDiscursiva()) return false;
    if (this.respostaSelecionada() === altId) return false;
    const estado = this.estadoAlternativa(altId);
    return estado === 'idle' || estado === 'selecionada';
  }

  protected estaEliminada(altId: string): boolean {
    return this.alternativasEliminadas().has(altId);
  }

  protected onImgLoad(): void {
    this.imgCarregada.set(true);
    this.imgErro.set(false);
  }

  protected onImgError(): void {
    this.imgErro.set(true);
    this.imgCarregada.set(false);
  }
}
