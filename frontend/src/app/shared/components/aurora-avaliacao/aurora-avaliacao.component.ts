import { ChangeDetectionStrategy, Component, ElementRef, OnInit, computed, inject, input, signal } from '@angular/core';
import type { AvaliacaoAurora, TipoAvaliacaoAurora } from '../../../core/models/aurora.types';
import { AuroraService } from '../../../core/services/aurora.service';
import { Star } from '../../icons/bm-icons';
import { UiIconComponent } from '../ui/icon/ui-icon.component';

let proximoId = 0;

/**
 * Estrelas da Aurora: a nota salva no toque; o relato vai depois, se a pessoa quiser.
 * `correcao` = daquela questão. `geral` = da Aurora, uma por semana, e pode ser mudada até a semana virar.
 */
@Component({
  selector: 'app-aurora-avaliacao',
  standalone: true,
  imports: [UiIconComponent],
  templateUrl: './aurora-avaliacao.component.html',
  styleUrl: './aurora-avaliacao.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuroraAvaliacaoComponent implements OnInit {
  readonly tipo = input.required<TipoAvaliacaoAurora>();
  readonly tentativaRespostaId = input<string | null>(null);
  /** Só na geral: começo da semana, para não mostrar a nota da semana passada. */
  readonly desde = input<string | null>(null);

  private readonly aurora = inject(AuroraService);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Em fila: quem muda de ideia rápido não tem a nota antiga gravada por cima da nova. */
  private fila: Promise<void> = Promise.resolve();

  protected readonly id = `aurora-av-${proximoId++}`;
  protected readonly notas = [1, 2, 3, 4, 5];
  protected readonly estrelaIcon = Star;
  protected readonly nota = signal<AvaliacaoAurora | null>(null);
  protected readonly relato = signal('');
  /** O campo de relato só abre depois de uma nota; na geral, também para quem volta na mesma semana. */
  protected readonly relatando = signal(false);
  protected readonly enviando = signal(false);
  protected readonly aviso = signal('');

  protected readonly pergunta = computed(() => {
    if (this.nota()) return 'Sua avaliação';
    return this.tipo() === 'geral' ? 'Como está sendo estudar com ela?' : 'Avalie esta correção';
  });

  async ngOnInit(): Promise<void> {
    // Sem a nota antiga dá para avaliar do mesmo jeito: a falha aqui não merece aviso.
    const nota = await this.aurora
      .minhaAvaliacao(this.tipo(), { tentativaRespostaId: this.tentativaRespostaId(), desde: this.desde() })
      .catch(() => null);
    if (!nota || this.nota()) return;
    this.nota.set(nota);
    this.relato.set(nota.relato ?? '');
    this.relatando.set(this.tipo() === 'geral');
  }

  protected avaliar(estrelas: number): void {
    const antes = this.nota();
    this.nota.set({ estrelas, relato: antes?.relato ?? null });
    this.aviso.set('');
    this.fila = this.fila.then(async () => {
      try {
        await this.aurora.avaliar(this.tipo(), estrelas, null, this.tentativaRespostaId());
        this.relatando.set(true);
        requestAnimationFrame(() => this.el.querySelector('.depois')?.scrollIntoView?.({ block: 'nearest' }));
      } catch {
        this.nota.set(antes);
        this.aviso.set('Não deu para salvar. Tente de novo.');
      }
    });
  }

  protected async enviarRelato(evento: Event): Promise<void> {
    evento.preventDefault();
    const texto = this.relato().trim();
    const nota = this.nota();
    if (!texto || !nota || this.enviando()) return;
    this.enviando.set(true);
    this.aviso.set('');
    await this.fila;
    try {
      await this.aurora.avaliar(this.tipo(), nota.estrelas, texto, this.tentativaRespostaId());
      this.nota.set({ estrelas: nota.estrelas, relato: texto });
      this.relatando.set(false);
      this.aviso.set('Relato enviado. Obrigado!');
    } catch {
      this.aviso.set('Não deu para enviar. Tente de novo.');
    } finally {
      this.enviando.set(false);
    }
  }
}
