import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { LucideIconData } from 'lucide-angular';
import { BmFlashcards as Layers, Heart, Lock, Users } from '../../icons/bm-icons';
import type { FeedDeck, FlashcardDeck } from '../../../core/models/flashcard';
import { UiIconComponent } from '../ui/icon/ui-icon.component';
import { TimeAgoPipe } from '../../pipes/time-ago.pipe';

export type DeckCardItem = FlashcardDeck | FeedDeck;

/** Type guard: itens do feed da comunidade têm `autor_nome`/`curtido_por_mim`, decks "normais" não. */
export function isFeedDeck(deck: DeckCardItem): deck is FeedDeck {
  return 'autor_nome' in deck;
}

@Component({
  selector: 'app-deck-card',
  standalone: true,
  imports: [UiIconComponent, TimeAgoPipe],
  templateUrl: './deck-card.component.html',
  styleUrl: './deck-card.component.css',
  // Preenche a célula do grid para que todos os cards tenham a mesma altura.
  host: { class: 'block h-full' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeckCardComponent {
  deck = input.required<DeckCardItem>();
  mostrarAutor = input(false);
  mostrarAcoes = input(false);
  ocupado = input(false);

  estudar = output<string>();
  editar = output<string>();
  excluir = output<string>();
  toggleLike = output<string>();
  verCurtidas = output<string>();

  protected readonly layersIcon: LucideIconData = Layers;
  protected readonly heartIcon: LucideIconData = Heart;
  protected readonly lockIcon: LucideIconData = Lock;
  protected readonly usersIcon: LucideIconData = Users;

  protected readonly isFeed = computed(() => isFeedDeck(this.deck()));

  protected readonly isOficial = computed(() => {
    const d = this.deck();
    return !isFeedDeck(d) && d.oficial;
  });

  protected readonly isPublico = computed(() => {
    const d = this.deck();
    return !isFeedDeck(d) && d.publico;
  });

  // Curtidas são um recurso da Comunidade: decks oficiais (do admin) não entram
  // no sistema de likes (o RPC os rejeita), então não mostram botão de curtir.
  protected readonly podeCurtir = computed(() => {
    const d = this.deck();
    return !isFeedDeck(d) && d.publico && !d.oficial;
  });

  protected readonly curtidoPorMim = computed(() => this.deck().curtido_por_mim ?? false);

  protected readonly autorNome = computed(() => {
    const d = this.deck();
    return isFeedDeck(d) ? d.autor_nome : null;
  });

  protected readonly fmtNumero = (valor: number): string => valor.toLocaleString('pt-BR');

  protected handleToggleLike(event: Event): void {
    event.stopPropagation();
    this.toggleLike.emit(this.deck().id);
  }

  protected handleEditar(event: Event): void {
    event.stopPropagation();
    this.editar.emit(this.deck().id);
  }

  protected handleExcluir(event: Event): void {
    event.stopPropagation();
    this.excluir.emit(this.deck().id);
  }

  protected handleVerCurtidas(event: Event): void {
    event.stopPropagation();
    this.verCurtidas.emit(this.deck().id);
  }
}
