import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideIconData } from 'lucide-angular';
import { ChevronLeft, ChevronRight, MoveLeft, MoveRight, Plus, Trash2 } from '../../../shared/icons/bm-icons';
import { FlashcardService } from '../../../core/services/flashcard.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import type { FlashcardCardPayload } from '../../../core/models/flashcard';
import { PERIODO_OPTIONS_COM_TODOS } from '../../../core/models/periodo';
import { ImageUploadComponent } from '../../../shared/components/image-upload/image-upload.component';
import {
  PageHeaderComponent,
  type Breadcrumb,
} from '../../../shared/components/page-header/page-header.component';
import { UiButtonComponent } from '../../../shared/components/ui/button/ui-button.component';
import { UiCheckboxComponent } from '../../../shared/components/ui/checkbox/ui-checkbox.component';
import { UiIconComponent } from '../../../shared/components/ui/icon/ui-icon.component';
import { UiSelectComponent } from '../../../shared/components/ui/select/ui-select.component';
import { UiConfirmDialogComponent } from '../../../shared/components/ui/confirm-dialog/ui-confirm-dialog.component';

const MAX_CARDS = 200;
const MIN_CARDS = 1;
const BUCKET = 'flashcard-imagens';

interface CardForm {
  frente: string;
  verso: string;
  frenteImagemUrl: string | null;
  versoImagemUrl: string | null;
}

function cardVazio(): CardForm {
  return { frente: '', verso: '', frenteImagemUrl: null, versoImagemUrl: null };
}

// Cada lado pode ser preenchido com texto OU imagem OU ambos — nunca vazio.
function frentePreenchida(c: CardForm): boolean {
  return !!(c.frente.trim() || c.frenteImagemUrl);
}

function versoPreenchido(c: CardForm): boolean {
  return !!(c.verso.trim() || c.versoImagemUrl);
}

function cardTemConteudo(c: CardForm): boolean {
  return frentePreenchida(c) || versoPreenchido(c);
}

function cardValido(c: CardForm): boolean {
  return frentePreenchida(c) && versoPreenchido(c);
}

@Component({
  selector: 'app-deck-editor',
  standalone: true,
  imports: [
    ImageUploadComponent,
    PageHeaderComponent,
    UiButtonComponent,
    UiCheckboxComponent,
    UiIconComponent,
    UiSelectComponent,
    UiConfirmDialogComponent,
  ],
  templateUrl: './deck-editor.component.html',
  styleUrl: './deck-editor.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeckEditorComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly flashcardService = inject(FlashcardService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(NotificationService);

  protected readonly bucket = BUCKET;
  protected readonly periodoOptions = PERIODO_OPTIONS_COM_TODOS;
  protected readonly plusIcon: LucideIconData = Plus;
  protected readonly trashIcon: LucideIconData = Trash2;
  protected readonly navAnteriorIcon: LucideIconData = ChevronLeft;
  protected readonly navProximoIcon: LucideIconData = ChevronRight;
  protected readonly moverTrasIcon: LucideIconData = MoveLeft;
  protected readonly moverFrenteIcon: LucideIconData = MoveRight;

  protected readonly deckId = signal<string | null>(null);
  protected readonly modoEdicao = signal(false);
  protected readonly carregando = signal(false);
  protected readonly salvando = signal(false);

  protected readonly titulo = signal('');
  protected readonly descricao = signal('');
  protected readonly publico = signal(false);
  /** 0 = todos os períodos. */
  protected readonly periodo = signal(0);
  protected readonly cards = signal<CardForm[]>([cardVazio()]);
  protected readonly erro = signal<string | null>(null);
  protected readonly erroCarga = signal<string | null>(null);
  protected readonly erroCampo = signal<'titulo' | 'frente' | 'verso' | null>(null);
  protected readonly uploads = signal<ReadonlySet<string>>(new Set());
  protected readonly maxImagemBytes = 2 * 1024 * 1024;
  protected readonly confirmarRemover = signal<number | null>(null);
  protected readonly confirmarSaida = signal(false);
  private resolverSaida: ((valor: boolean) => void) | null = null;
  private readonly estadoInicial = signal('');
  protected readonly completos = computed(() => this.cards().filter(cardValido).length);
  protected readonly sujo = computed(() => this.estadoAtual() !== this.estadoInicial());

  // Carrossel: apenas um card é editado por vez.
  protected readonly indiceCardAtivo = signal(0);
  protected readonly cardAtivo = computed<CardForm | null>(
    () => this.cards()[this.indiceCardAtivo()] ?? null,
  );

  protected readonly breadcrumbs: Breadcrumb[] = [
    { label: 'Início', route: '/dashboard' },
    { label: 'Flashcards', route: '/dashboard/flashcards' },
    { label: 'Editor' },
  ];

  protected get pathPrefix(): string {
    const userId = this.auth.user()?.id ?? 'anonimo';
    return `user/${userId}`;
  }

  constructor() {
    this.estadoInicial.set(this.estadoAtual());
    const deckId = this.route.snapshot.paramMap.get('deckId');
    if (deckId) {
      this.deckId.set(deckId);
      this.modoEdicao.set(true);
      void this.carregarDeck(deckId);
    }
  }

  protected async carregarDeck(deckId: string): Promise<void> {
    this.carregando.set(true);
    this.erroCarga.set(null);
    const result = await this.flashcardService.obterDeckComCards(deckId);
    if (result.ok) {
      this.titulo.set(result.data.titulo);
      this.descricao.set(result.data.descricao ?? '');
      this.publico.set(result.data.publico);
      this.periodo.set(result.data.periodo ?? 0);
      this.cards.set(
        result.data.cards.length > 0
          ? result.data.cards.map((c) => ({
              frente: c.frente,
              verso: c.verso,
              frenteImagemUrl: c.frente_imagem_url,
              versoImagemUrl: c.verso_imagem_url,
            }))
          : [cardVazio()],
      );
      this.indiceCardAtivo.set(0);
      this.estadoInicial.set(this.estadoAtual());
    } else {
      this.erroCarga.set(result.error);
    }
    this.carregando.set(false);
  }

  protected adicionarCard(): void {
    if (this.cards().length >= MAX_CARDS) {
      this.toast.error(`Máximo de ${MAX_CARDS} cards por deck.`);
      return;
    }
    const posicao = this.indiceCardAtivo() + 1;
    this.cards.update((prev) => [...prev.slice(0, posicao), cardVazio(), ...prev.slice(posicao)]);
    this.indiceCardAtivo.set(posicao);
  }

  protected removerCard(index: number): void {
    if (this.cards().length <= MIN_CARDS) {
      this.toast.error('O deck precisa ter ao menos 1 card.');
      return;
    }
    this.cards.update((prev) => prev.filter((_, i) => i !== index));
    this.indiceCardAtivo.update((atual) => {
      const novo = index < atual ? atual - 1 : atual;
      return Math.max(0, Math.min(novo, this.cards().length - 1));
    });
  }

  protected moverCard(index: number, direcao: -1 | 1): void {
    const destino = index + direcao;
    const atual = this.cards();
    if (destino < 0 || destino >= atual.length) return;
    const copia = [...atual];
    [copia[index], copia[destino]] = [copia[destino], copia[index]];
    this.cards.set(copia);
    // O carrossel acompanha o card movido.
    if (this.indiceCardAtivo() === index) this.indiceCardAtivo.set(destino);
    else if (this.indiceCardAtivo() === destino) this.indiceCardAtivo.set(index);
  }

  protected irParaCard(indice: number): void {
    if (indice < 0 || indice >= this.cards().length) return;
    this.indiceCardAtivo.set(indice);
  }

  protected atualizarCard(index: number, campo: keyof CardForm, valor: string | null): void {
    this.cards.update((prev) => prev.map((c, i) => (i === index ? { ...c, [campo]: valor } : c)));
  }

  protected async salvar(): Promise<void> {
    if (this.salvando() || this.uploads().size) return;
    this.erro.set(null);
    this.erroCampo.set(null);

    const titulo = this.titulo().trim();
    if (titulo.length < 3 || titulo.length > 120) {
      this.erro.set('O título deve ter entre 3 e 120 caracteres.');
      this.focarErro('titulo');
      return;
    }

    // Card com algum conteúdo (texto ou imagem) mas sem os dois lados preenchidos
    // não pode ser descartado em silêncio — o usuário perderia conteúdo sem aviso.
    const cards = this.cards();
    const incompleto = cards.findIndex((c) => cardTemConteudo(c) && !cardValido(c));
    if (incompleto !== -1) {
      this.erro.set(
        `O card ${incompleto + 1} está incompleto: preencha frente e verso com texto ou imagem.`,
      );
      this.irParaCard(incompleto);
      this.focarErro(frentePreenchida(cards[incompleto]) ? 'verso' : 'frente');
      return;
    }

    const cardsValidos = cards.filter(cardValido);
    if (cardsValidos.length < MIN_CARDS) {
      this.erro.set('Adicione ao menos 1 card com frente e verso preenchidos (texto ou imagem).');
      this.irParaCard(0);
      this.focarErro('frente');
      return;
    }
    if (cardsValidos.length > MAX_CARDS) {
      this.erro.set(`O deck pode ter no máximo ${MAX_CARDS} cards.`);
      return;
    }

    const cardsPayload: FlashcardCardPayload[] = cardsValidos.map((c) => ({
      frente: c.frente.trim(),
      verso: c.verso.trim(),
      frente_imagem_url: c.frenteImagemUrl,
      verso_imagem_url: c.versoImagemUrl,
    }));

    this.salvando.set(true);

    const payload = {
      titulo,
      descricao: this.descricao().trim() || null,
      publico: this.publico(),
      periodo: this.periodo() || null,
      cards: cardsPayload,
    };

    const result = this.modoEdicao()
      ? await this.flashcardService.atualizarDeck({ ...payload, deckId: this.deckId()! })
      : await this.flashcardService.criarDeck(payload);

    this.salvando.set(false);

    if (result.ok) {
      this.estadoInicial.set(this.estadoAtual());
      this.toast.success(this.modoEdicao() ? 'Deck atualizado.' : 'Deck criado.');
      void this.router.navigate(['/dashboard/flashcards'], { queryParams: { aba: 'meus' } });
    } else {
      this.erro.set(result.error);
      this.toast.error(result.error);
    }
  }

  protected mudarPeriodo(valor: string | number | null): void {
    this.periodo.set(Number(valor));
  }

  protected cancelar(): void {
    void this.router.navigate(['/dashboard/flashcards'], { queryParams: { aba: 'meus' } });
  }

  private estadoAtual(): string {
    return JSON.stringify({
      titulo: this.titulo(),
      descricao: this.descricao(),
      publico: this.publico(),
      periodo: this.periodo(),
      cards: this.cards(),
    });
  }

  private focarErro(campo: 'titulo' | 'frente' | 'verso'): void {
    this.erroCampo.set(campo);
    requestAnimationFrame(() => document.getElementById(`deck-${campo}`)?.focus());
  }

  protected atualizarUpload(lado: string, ativo: boolean): void {
    this.uploads.update((antes) => {
      const atual = new Set(antes);
      if (ativo) atual.add(lado);
      else atual.delete(lado);
      return atual;
    });
  }

  protected pedirRemocao(): void {
    if (cardTemConteudo(this.cards()[this.indiceCardAtivo()]))
      this.confirmarRemover.set(this.indiceCardAtivo());
    else this.removerCard(this.indiceCardAtivo());
  }

  protected removerConfirmado(): void {
    const indice = this.confirmarRemover();
    if (indice !== null) this.removerCard(indice);
    this.confirmarRemover.set(null);
  }

  podeSair(): boolean | Promise<boolean> {
    if (this.salvando() || this.uploads().size) {
      this.toast.error('Aguarde o envio ou salvamento terminar para sair.');
      return false;
    }
    if (!this.sujo()) return true;
    this.confirmarSaida.set(true);
    return new Promise<boolean>((resolve) => {
      this.resolverSaida = resolve;
    });
  }

  protected responderSaida(sair: boolean): void {
    this.confirmarSaida.set(false);
    this.resolverSaida?.(sair);
    this.resolverSaida = null;
  }

  @HostListener('window:beforeunload', ['$event'])
  protected aoFecharPagina(evento: BeforeUnloadEvent): void {
    if (!this.sujo() && !this.salvando() && !this.uploads().size) return;
    evento.preventDefault();
    evento.returnValue = '';
  }
}
