import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, input, signal } from '@angular/core';
import {
  Brush,
  Circle,
  Eraser,
  Minus,
  Move,
  MoveUpRight,
  Redo2,
  Square,
  Type,
  type LucideIconData,
} from 'lucide-angular';
import { DesenhoService, type FerramentaDesenho } from '../../../core/services/desenho.service';
import { GrifoService } from '../../../core/services/grifo.service';
import { ModalService } from '../../../core/services/modal.service';
import { RetomaSaidaDirective } from '../../directives/retoma-saida.directive';
import { Pencil, Trash2, Undo2, X } from '../../icons/bm-icons';
import { CORES_DESENHO, ESPESSURAS, ehForma, type Forma } from '../../utils/traco';
import {
  classesAmostraEstojo,
  classesBarraEstojo,
  classesFerramentaEstojo,
} from '../grifo-toolbar/estojo';
import { UiIconComponent } from '../ui/icon/ui-icon.component';
import { DesenhoCoresComponent } from './desenho-cores.component';

type Painel = 'formas' | 'espessura' | 'cores';

interface Ferramenta {
  readonly id: FerramentaDesenho | 'formas';
  readonly nome: string;
  readonly icone: LucideIconData;
  readonly atalho: string;
}

/** Lápis do estojo da prova. Mora no dock do marca-texto (`<app-grifo-toolbar>`). */
@Component({
  selector: 'app-desenho-toolbar',
  standalone: true,
  imports: [RetomaSaidaDirective, UiIconComponent, DesenhoCoresComponent],
  templateUrl: './desenho-toolbar.component.html',
  styleUrl: './desenho-toolbar.component.css',
  // Aberta, respira longe da borda, como o marca-texto (que faz isso no próprio dock).
  host: {
    class: 'flex flex-col items-end gap-2',
    '[class.pr-3]': 'ativo()',
    '(document:keydown)': 'aoTeclar($event)',
    '(document:pointerdown)': 'fecharPainelSeFora($event.target)',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DesenhoToolbarComponent {
  protected readonly desenho = inject(DesenhoService);
  private readonly grifo = inject(GrifoService);
  private readonly modal = inject(ModalService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  questaoId = input.required<string>();

  protected readonly ferramentas: readonly Ferramenta[] = [
    { id: 'lapis', nome: 'Lápis', icone: Pencil, atalho: 'L' },
    { id: 'pincel', nome: 'Pincel transparente', icone: Brush, atalho: 'P' },
    { id: 'formas', nome: 'Formas', icone: Square, atalho: 'F' },
    { id: 'texto', nome: 'Texto', icone: Type, atalho: 'T' },
    { id: 'mover', nome: 'Mover', icone: Move, atalho: 'V' },
    { id: 'borracha', nome: 'Borracha', icone: Eraser, atalho: 'Shift + L' },
  ];
  protected readonly formas: readonly { id: Forma; nome: string; icone: LucideIconData }[] = [
    { id: 'retangulo', nome: 'Retângulo', icone: Square },
    { id: 'elipse', nome: 'Círculo', icone: Circle },
    { id: 'seta', nome: 'Seta', icone: MoveUpRight },
    { id: 'linha', nome: 'Linha', icone: Minus },
  ];
  protected readonly cores = [
    { cor: CORES_DESENHO[0], nome: 'preta' },
    { cor: CORES_DESENHO[1], nome: 'azul' },
    { cor: CORES_DESENHO[2], nome: 'vermelha' },
  ];
  protected readonly espessuras = ESPESSURAS;
  protected readonly iconLapis = Pencil;
  protected readonly iconFechar = X;

  protected readonly ativo = this.desenho.modoAtivo;
  protected readonly painel = signal<Painel | null>(null);

  private readonly ultimaForma = signal<Forma>('retangulo');
  protected readonly usandoForma = computed(() => ehForma(this.desenho.ferramenta()));
  protected readonly iconeDaForma = computed(
    () => this.formas.find((f) => f.id === this.ultimaForma())?.icone ?? Square,
  );

  protected readonly acoes = computed(() => {
    const id = this.questaoId();
    return [
      {
        nome: 'Desfazer',
        titulo: 'Desfazer (Ctrl + Z)',
        icone: Undo2,
        pode: this.desenho.podeDesfazer(id),
        fazer: () => this.desenho.desfazer(id),
      },
      {
        nome: 'Refazer',
        titulo: 'Refazer (Ctrl + Shift + Z)',
        icone: Redo2,
        pode: this.desenho.podeRefazer(id),
        fazer: () => this.desenho.refazer(id),
      },
      {
        nome: 'Limpar o desenho desta questão',
        titulo: 'Limpar o desenho desta questão',
        icone: Trash2,
        pode: this.desenho.tracos(id).length > 0,
        fazer: () => this.desenho.alterar(id, []),
      },
    ];
  });

  protected readonly classesBarra = computed(
    () => classesBarraEstojo(this.ativo()) + (this.ativo() ? ' aberta' : ''),
  );
  protected readonly classesFerramenta = classesFerramentaEstojo;
  protected readonly classesAmostra = classesAmostraEstojo;

  constructor() {
    // Uma ferramenta por vez na mão: pegar o marca-texto (também pelo `G`) guarda o lápis.
    effect(() => {
      if (this.grifo.modoAtivo()) this.desenho.modoAtivo.set(false);
    });
    effect(() => {
      if (!this.ativo()) this.painel.set(null);
    });
  }

  /** Pega a ferramenta ou, se ela já está na mão, guarda (mesma regra do `G`). */
  protected alternar(ferramenta: FerramentaDesenho): void {
    const naMao = this.ativo() && this.desenho.ferramenta() === ferramenta;
    this.grifo.modoAtivo.set(false);
    this.desenho.ferramenta.set(ferramenta);
    this.desenho.modoAtivo.set(!naMao);
  }

  /** Já entrega a última forma usada; o painel é para trocar. */
  protected abrirFormas(): void {
    this.desenho.ferramenta.set(this.ultimaForma());
    this.alternarPainel('formas');
  }

  protected escolherForma(forma: Forma): void {
    this.ultimaForma.set(forma);
    this.desenho.ferramenta.set(forma);
    this.painel.set(null);
  }

  protected alternarPainel(painel: Painel): void {
    this.painel.update((atual) => (atual === painel ? null : painel));
  }

  /** Começar a desenhar já dispensa o painel. */
  protected fecharPainelSeFora(alvo: EventTarget | null): void {
    if (!this.host.contains(alvo as Node | null)) this.painel.set(null);
  }

  /** Escolher cor na barra não tira o cursor do texto que está sendo escrito. */
  protected manterFoco(e: MouseEvent): void {
    if ((e.target as Element).closest('button')) e.preventDefault();
  }

  /**
   * `L` lápis e `Shift + L` borracha valem sempre; as outras letras, só com o lápis na mão.
   * `Ctrl + Z` desfaz, com Shift refaz, e `Esc` guarda.
   */
  protected aoTeclar(e: KeyboardEvent): void {
    // Diálogo aberto tem a palavra: o Esc fecha ele, e não a ferramenta por baixo.
    if (e.defaultPrevented || this.modal.aberto) return;
    if (e.key === 'Escape') {
      this.desenho.modoAtivo.set(false);
      return;
    }
    if ((e.target as Element | null)?.closest?.('input, textarea, select, [contenteditable]')) return;

    const tecla = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (tecla !== 'z' || !this.ativo()) return;
      if (e.shiftKey) this.desenho.refazer(this.questaoId());
      else this.desenho.desfazer(this.questaoId());
    } else if (tecla === 'l' && !e.altKey) {
      this.alternar(e.shiftKey ? 'borracha' : 'lapis');
    } else {
      const ferramenta = this.ferramentas.find((f) => f.atalho.toLowerCase() === tecla);
      if (!ferramenta || !this.ativo() || e.altKey || e.shiftKey) return;
      if (ferramenta.id === 'formas') this.abrirFormas();
      else this.desenho.ferramenta.set(ferramenta.id);
    }
    e.preventDefault();
  }
}
