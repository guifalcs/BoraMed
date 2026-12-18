import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideIconData } from 'lucide-angular';
import { Shuffle } from '../../../shared/icons/bm-icons';
import { FlashcardService } from '../../../core/services/flashcard.service';
import { NotificationService } from '../../../core/services/notification.service';
import type { Flashcard } from '../../../core/models/flashcard';
import {
  DeckCardComponent,
  type DeckCardItem,
} from '../../../shared/components/deck-card/deck-card.component';
import { FlashcardFlipComponent } from '../../../shared/components/flashcard-flip/flashcard-flip.component';
import { AnelNotaComponent } from '../../../shared/components/anel-nota/anel-nota.component';
import { corDaNota } from '../../../shared/components/evolucao-nota-chart/grafico-notas';
import { UiButtonComponent } from '../../../shared/components/ui/button/ui-button.component';
import { UiIconComponent } from '../../../shared/components/ui/icon/ui-icon.component';
import { UiConfirmDialogComponent } from '../../../shared/components/ui/confirm-dialog/ui-confirm-dialog.component';
import { ArrastarCardDirective } from '../../../shared/directives/arrastar-card.directive';

type EstadoResposta = 'acertou' | 'errou';

const MAX_SUGESTOES = 3;

// Acima disso a tira de um pedaço por card fica fina demais; vira barra contínua.
const MAX_SEGMENTOS = 40;

export type Segmento = 'ok' | 'erro' | 'atual' | 'vazio';

// Quantos cards à frente têm as imagens pré-carregadas. Janela pequena de
// propósito: cobre a navegação imediata sem baixar o deck inteiro de uma vez.
const JANELA_PRELOAD = 3;

@Component({
  selector: 'app-deck-execucao',
  standalone: true,
  imports: [
    DeckCardComponent,
    FlashcardFlipComponent,
    ArrastarCardDirective,
    AnelNotaComponent,
    UiButtonComponent,
    UiIconComponent,
    UiConfirmDialogComponent,
  ],
  templateUrl: './deck-execucao.component.html',
  styleUrl: './deck-execucao.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'teclado($event)' },
})
export class DeckExecucaoComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly flashcardService = inject(FlashcardService);
  private readonly toast = inject(NotificationService);

  protected readonly shuffleIcon: LucideIconData = Shuffle;
  protected readonly corDaNota = corDaNota;

  protected readonly deckId = signal<string | null>(null);
  protected readonly deckTitulo = signal('');
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);

  protected readonly cards = signal<Flashcard[]>([]);
  protected readonly indiceAtual = signal(0);
  protected readonly virado = signal(false);
  protected readonly animarVirada = signal(true);
  protected readonly respostas = signal<Record<string, EstadoResposta>>({});
  protected readonly finalizado = signal(false);
  protected readonly confirmarEmbaralhar = signal(false);
  protected readonly reforco = signal(false);
  private cardsOriginais: Flashcard[] = [];

  // Card com imagem vertical (qualquer face): recebe mais altura para valorizar a
  // imagem. Emitido pelo flashcard-flip; é por-card, então não muda ao virar.
  protected readonly cardAlto = signal(false);

  // Sugestões de outros decks exibidas na tela de conclusão.
  protected readonly sugestoes = signal<DeckCardItem[]>([]);

  protected readonly cardAtual = computed<Flashcard | null>(
    () => this.cards()[this.indiceAtual()] ?? null,
  );

  protected readonly progresso = computed(
    () => `${this.indiceAtual() + 1} de ${this.cards().length}`,
  );

  protected readonly acertos = computed(
    () => Object.values(this.respostas()).filter((r) => r === 'acertou').length,
  );
  protected readonly erros = computed(
    () => Object.values(this.respostas()).filter((r) => r === 'errou').length,
  );
  protected readonly percentualAcerto = computed(() => {
    const total = this.acertos() + this.erros();
    return total === 0 ? 0 : Math.round((this.acertos() / total) * 100);
  });
  protected readonly cardsErrados = computed<Flashcard[]>(() =>
    this.cards().filter((c) => this.respostas()[c.id] === 'errou'),
  );
  /** Um pedaço por card (verde/vermelho/atual); `null` em deck grande demais para a tira. */
  protected readonly segmentos = computed<Segmento[] | null>(() => {
    const cards = this.cards();
    if (cards.length > MAX_SEGMENTOS) return null;
    const respostas = this.respostas();
    return cards.map((c, i) =>
      respostas[c.id] === 'acertou'
        ? 'ok'
        : respostas[c.id] === 'errou'
          ? 'erro'
          : i === this.indiceAtual()
            ? 'atual'
            : 'vazio',
    );
  });

  protected numeroDoCard(card: Flashcard): number {
    return this.cards().indexOf(card) + 1;
  }

  /** Espaço vira a carta; 1 = Errei, 2 = Acertei. Não intercepta campos nem botões focados (o Espaço deles já clica). */
  protected teclado(evento: KeyboardEvent): void {
    if (evento.ctrlKey || evento.metaKey || evento.altKey || evento.repeat) return;
    if (this.finalizado() || this.confirmarEmbaralhar() || !this.cardAtual()) return;
    const alvo = evento.target as HTMLElement | null;
    if (alvo?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return;
    if (evento.key === ' ') {
      if (alvo?.closest('button, a')) return;
      evento.preventDefault();
      this.flip(!this.virado());
    } else if (this.virado() && (evento.key === '1' || evento.key === '2')) {
      evento.preventDefault();
      this.responder(evento.key === '1' ? 'errou' : 'acertou');
    }
  }

  protected readonly progressoPct = computed(() => {
    const total = this.cards().length;
    return total === 0 ? 0 : Math.round((Object.keys(this.respostas()).length / total) * 100);
  });

  // URLs já pré-carregadas nesta sessão — evita refazer o request (mesmo que
  // saia do cache HTTP, criar Image por card repetidamente é trabalho à toa).
  private readonly imagensPrecarregadas = new Set<string>();

  constructor() {
    // Observa o paramMap (e não só o snapshot): navegar para outro deck a
    // partir das sugestões reutiliza este componente na mesma rota.
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const deckId = params.get('deckId');
      if (!deckId || deckId === this.deckId()) return;
      this.deckId.set(deckId);
      this.reiniciarSessao();
      this.sugestoes.set([]);
      void this.carregarDeck(deckId);
    });

    // Pré-carrega as imagens dos próximos cards: sem isso, o download só começa
    // quando o card entra na tela e o usuário fica olhando a imagem "pipocar".
    // O card atual já é coberto pelo flashcard-flip (medição de orientação).
    effect(() => this.precarregarImagensProximas(this.cards(), this.indiceAtual()));
  }

  private precarregarImagensProximas(cards: Flashcard[], indice: number): void {
    const alcance = Math.min(JANELA_PRELOAD, Math.max(cards.length - 1, 0));
    for (let passo = 1; passo <= alcance; passo++) {
      const card = cards[(indice + passo) % cards.length];
      for (const url of [card.frente_imagem_url, card.verso_imagem_url]) {
        if (!url || this.imagensPrecarregadas.has(url)) continue;
        this.imagensPrecarregadas.add(url);
        new Image().src = url;
      }
    }
  }

  protected async carregarDeck(deckId: string): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    const result = await this.flashcardService.obterDeckComCards(deckId);
    if (this.deckId() !== deckId) return;
    if (result.ok) {
      this.deckTitulo.set(result.data.titulo);
      this.cards.set(result.data.cards);
      this.cardsOriginais = result.data.cards;
      this.reforco.set(false);
    } else {
      this.erro.set(result.error);
    }
    this.carregando.set(false);
  }

  protected flip(virado: boolean): void {
    this.animarVirada.set(true);
    this.virado.set(virado);
  }

  protected mostrarResposta(evento: MouseEvent): void {
    this.animarVirada.set(evento.detail !== 0);
    this.virado.set(true);
  }

  protected responder(estado: EstadoResposta): void {
    const card = this.cardAtual();
    if (!card || !this.virado()) return;

    this.respostas.update((prev) => ({ ...prev, [card.id]: estado }));

    // A sessão só termina quando TODOS os cards foram respondidos — navegar
    // com "Próximo" pula cards sem respondê-los, então avança para o próximo
    // card sem resposta (com wrap) em vez de finalizar pelo índice.
    const cards = this.cards();
    const respostas = this.respostas();
    if (Object.keys(respostas).length >= cards.length) {
      this.finalizado.set(true);
      requestAnimationFrame(() => document.getElementById('flashcards-resultado')?.focus());
      void this.carregarSugestoes();
      return;
    }

    for (let passo = 1; passo <= cards.length; passo++) {
      const idx = (this.indiceAtual() + passo) % cards.length;
      if (!respostas[cards[idx].id]) {
        this.indiceAtual.set(idx);
        this.virado.set(false);
        requestAnimationFrame(() =>
          document
            .querySelector<HTMLButtonElement>('app-flashcard-flip button.flip-card')
            ?.focus({ preventScroll: true }),
        );
        return;
      }
    }
  }

  protected irParaCard(indice: number): void {
    if (indice < 0 || indice >= this.cards().length) return;
    this.indiceAtual.set(indice);
    this.virado.set(false);
  }

  protected embaralhar(): void {
    this.confirmarEmbaralhar.set(false);
    const copia = [...this.cards()];
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    this.cards.set(copia);
    this.reiniciarSessao();
  }

  protected refazer(): void {
    this.cards.set(this.cardsOriginais);
    this.reforco.set(false);
    this.reiniciarSessao();
  }

  private reiniciarSessao(): void {
    this.indiceAtual.set(0);
    this.virado.set(false);
    this.finalizado.set(false);
    this.respostas.set({});
    this.confirmarEmbaralhar.set(false);
  }

  /** Carrega até 3 outros decks (oficiais + comunidade) para sugerir na conclusão. */
  private async carregarSugestoes(): Promise<void> {
    if (this.sugestoes().length > 0) return;

    const deckId = this.deckId();
    const [oficiais, feed] = await Promise.all([
      this.flashcardService.listarDecksOficiais(),
      this.flashcardService.carregarFeed('recentes', 0),
    ]);
    if (this.deckId() !== deckId || !this.finalizado()) return;

    const candidatos: DeckCardItem[] = [
      ...(oficiais.ok ? oficiais.data : []),
      ...(feed.ok ? feed.data : []),
    ];

    const vistos = new Set<string>([this.deckId() ?? '']);
    const sugestoes: DeckCardItem[] = [];
    for (const deck of candidatos) {
      if (vistos.has(deck.id) || deck.cards_count === 0) continue;
      vistos.add(deck.id);
      sugestoes.push(deck);
      if (sugestoes.length >= MAX_SUGESTOES) break;
    }
    this.sugestoes.set(sugestoes);
  }

  protected irParaDeck(deckId: string): void {
    void this.router.navigate(['/dashboard/flashcards', deckId, 'estudar']);
  }

  protected async handleToggleLikeSugestao(deckId: string): Promise<void> {
    const result = await this.flashcardService.toggleLike(deckId);
    if (!result.ok) {
      this.toast.error(result.error);
      return;
    }
    this.sugestoes.update((prev) =>
      prev.map((d) =>
        d.id === deckId
          ? { ...d, curtido_por_mim: result.data.curtido, likes_count: result.data.likes_count }
          : d,
      ),
    );
  }

  protected refazerErrados(): void {
    const errados = this.cardsErrados();
    if (errados.length === 0) {
      this.toast.success('Nenhum card errado para refazer!');
      return;
    }
    this.cards.set(errados);
    this.reforco.set(true);
    this.reiniciarSessao();
  }

  protected voltar(): void {
    void this.router.navigate(['/dashboard/flashcards']);
  }

  protected pedirEmbaralhar(): void {
    if (Object.keys(this.respostas()).length) this.confirmarEmbaralhar.set(true);
    else this.embaralhar();
  }
}
