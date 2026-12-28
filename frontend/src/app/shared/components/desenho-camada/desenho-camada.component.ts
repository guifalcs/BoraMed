import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { DesenhoService, type FerramentaDesenho } from '../../../core/services/desenho.service';
import { reconhecerForma } from '../../utils/forma-automatica';
import {
  alinhar,
  apagarNoCaminho,
  arredondar,
  criarTraco,
  deslocar,
  ehForma,
  fonteDoTexto,
  tamanhoDoTexto,
  tracoEm,
  type PontoTraco,
  type Traco,
} from '../../utils/traco';

/** Pontos mais próximos que isto não mudam o desenho e só engordam o que é salvo. */
const DISTANCIA_MINIMA = 1.5;
/** Forma menor que isto foi um toque sem arrastar. */
const FORMA_MINIMA = 4;
/** Segurar parado no fim do traço este tempo vira forma. A mão parada ainda treme uns pixels. */
const ESPERA_FORMA_MS = 500;
const TREMOR_PARADO = 4;

/** Texto aberto. A cor e a espessura são as que estiverem escolhidas na hora de concluir. */
interface Escrita {
  readonly questaoId: string;
  readonly ponto: PontoTraco;
  readonly texto: string;
  /** Texto que já existia e está sendo corrigido. */
  readonly original?: Traco;
}

/**
 * Folha transparente da prova: aceita traço no cartão e na área cinza em volta.
 * O toque é captado na tela inteira (cabeçalho, menu e botões ficam por cima, no
 * z-index), mas o desenho é preso ao cartão, para rolar junto com o texto e não
 * sair do lugar quando o modo foco esconde o menu lateral.
 *
 * shortcut: a posição é em px do cartão; se a largura mudar (girar o celular), o
 * texto quebra em outro lugar e o desenho não acompanha. Ancorar no texto se incomodar.
 */
@Component({
  selector: 'app-desenho-camada',
  standalone: true,
  template: `
    @if (desenho.modoAtivo()) {
      <div
        class="pointer-events-auto fixed inset-0 select-none [-webkit-touch-callout:none]"
        [style.cursor]="cursor()"
        [style.touch-action]="toque()"
        (mousedown)="$event.preventDefault()"
      ></div>
    }

    <svg class="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <!-- Duas listas para o traço em andamento não refazer a comparação dos que já estão prontos. -->
      @for (lista of [tracos(), emAndamento()]; track $index) {
        @for (t of lista; track t) {
          @if (t.d) {
            <path
              [attr.d]="t.d"
              [attr.fill]="ehForma(t.tipo) ? 'none' : t.cor"
              [attr.stroke]="ehForma(t.tipo) ? t.cor : null"
              [attr.stroke-width]="t.espessura"
              [attr.opacity]="t.tipo === 'pincel' ? 0.4 : null"
              [style.transform]="arrasto(t)"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          }
        }
      }
    </svg>

    @for (t of tracos(); track t) {
      @if (t.tipo === 'texto' && t !== escrita()?.original) {
        <div
          class="absolute whitespace-pre font-medium leading-tight"
          aria-hidden="true"
          [style.left.px]="t.pontos[0][0]"
          [style.top.px]="t.pontos[0][1]"
          [style.font-size.px]="fonteDoTexto(t.espessura)"
          [style.color]="t.cor"
          [style.transform]="arrasto(t)"
          >{{ t.texto }}</div
        >
      }
    }

    <!-- Fica no DOM desde que a ferramenta é escolhida: o iPad só abre o teclado se o
         foco acontecer dentro do próprio toque, antes de o Angular redesenhar. -->
    @if (desenho.modoAtivo() && desenho.ferramenta() === 'texto') {
      <textarea
        #campo
        class="absolute resize-none overflow-hidden whitespace-pre rounded-sm bg-transparent p-0 font-medium leading-tight outline-dashed outline-1 outline-offset-4 outline-[var(--color-primary)]"
        [class]="escrita() ? 'pointer-events-auto' : 'opacity-0'"
        aria-label="Texto na prova"
        wrap="off"
        autocapitalize="sentences"
        [tabindex]="escrita() ? 0 : -1"
        [rows]="linhas()"
        [value]="escrita()?.texto ?? ''"
        [style.left.px]="escrita()?.ponto?.[0] ?? 0"
        [style.top.px]="escrita()?.ponto?.[1] ?? 0"
        [style.width.px]="larguraDoCampo()"
        [style.font-size.px]="fonteDoTexto(desenho.caneta().espessura)"
        [style.color]="desenho.caneta().cor"
        (input)="digitar(campo.value)"
        (blur)="concluirTexto()"
        (keydown.escape)="$event.stopPropagation(); concluirTexto()"
      ></textarea>
    }
  `,
  host: {
    class: 'pointer-events-none absolute inset-0 z-[1]',
    '(pointerenter)': 'aproximar($event, true)',
    '(pointerleave)': 'aproximar($event, false)',
    '(pointerdown)': 'comecar($event)',
    '(pointermove)': 'mover($event)',
    '(pointerup)': 'terminar($event)',
    '(pointercancel)': 'cancelar($event)',
    '(touchstart)': 'segurarCaneta($event)',
    '(touchmove)': 'segurarCaneta($event)',
    '(document:pointerup)': 'guardarSeFora($event.target)',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DesenhoCamadaComponent {
  protected readonly desenho = inject(DesenhoService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly campo = viewChild<ElementRef<HTMLTextAreaElement>>('campo');

  questaoId = input.required<string>();

  protected readonly tracos = computed(() => this.desenho.tracos(this.questaoId()));
  private readonly tracoVivo = signal<Traco | null>(null);
  protected readonly emAndamento = computed(() => {
    const traco = this.tracoVivo();
    return traco ? [traco] : [];
  });
  private readonly movendo = signal<{ traco: Traco; dx: number; dy: number } | null>(null);
  protected readonly escrita = signal<Escrita | null>(null);

  protected readonly linhas = computed(() => (this.escrita()?.texto ?? '').split('\n').length);
  protected readonly larguraDoCampo = computed(() => {
    const escrita = this.escrita();
    return escrita ? Math.max(120, tamanhoDoTexto(escrita.texto, this.desenho.caneta().espessura)[0] * 1.2 + 40) : 1;
  });

  /** Ponteiro que está desenhando; os outros (palma, segundo dedo) são ignorados. */
  private ponteiro: number | null = null;
  /** Questão e ferramenta do início do gesto: o teclado pode trocar as duas no meio dele. */
  private questaoDoGesto = '';
  private ferramentaDoGesto: FerramentaDesenho = 'lapis';
  private pontos: PontoTraco[] = [];
  private apagouNesteGesto = false;
  /** Forma automática: onde a mão parou, o relógio e o traço original, já trocado pela forma. */
  private paradaEm: PontoTraco | null = null;
  private esperaForma: ReturnType<typeof setTimeout> | undefined;
  private tracoOriginal: Traco | null = null;
  private fechouTexto = false;

  protected readonly ehForma = ehForma;
  protected readonly fonteDoTexto = fonteDoTexto;

  protected readonly cursor = computed(() => {
    const cursores: Partial<Record<FerramentaDesenho, string>> = { borracha: 'cell', mover: 'move', texto: 'text' };
    return cursores[this.desenho.ferramenta()] ?? 'crosshair';
  });

  /**
   * Um dedo desenha e dois rolam ou dão zoom; depois que a caneta aparece, um dedo
   * já rola. Com ela pairando a rolagem trava, senão no Windows e no Android a
   * própria caneta rolaria a página.
   */
  private readonly canetaPerto = signal(false);
  protected readonly toque = computed(() =>
    this.desenho.usaCaneta() && !this.canetaPerto() ? 'pan-y pinch-zoom' : 'pinch-zoom',
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.esperaForma));
    // Trocar de questão, de ferramenta ou guardar o lápis fecha o texto aberto sem perdê-lo:
    // no iPad tocar num botão não tira o foco do campo.
    effect(() => {
      this.questaoId();
      this.desenho.ferramenta();
      this.desenho.modoAtivo();
      untracked(() => this.concluirTexto());
    });
    // Tocar na folha logo depois de pegar a ferramenta: o campo ainda não existia no toque.
    effect(() => {
      const campo = this.campo()?.nativeElement;
      if (campo && this.escrita() && document.activeElement !== campo) campo.focus({ preventScroll: true });
    });
  }

  protected arrasto(traco: Traco): string | null {
    const m = this.movendo();
    return m?.traco === traco ? `translate(${m.dx}px, ${m.dy}px)` : null;
  }

  protected aproximar(e: PointerEvent, perto: boolean): void {
    if (e.pointerType === 'pen') this.canetaPerto.set(perto);
  }

  protected comecar(e: PointerEvent): void {
    if (e.button !== 0 || this.noCampo(e)) return;
    if (e.pointerType === 'pen') {
      this.desenho.usaCaneta.set(true);
    } else if (e.pointerType === 'touch') {
      // Abrir texto é um toque só, sem palma apoiada: o dedo continua valendo.
      if (this.desenho.usaCaneta() && this.desenho.ferramenta() !== 'texto') return;
      if (this.ponteiro !== null) {
        this.soltar();
        return;
      }
    }
    this.soltar();
    this.fechouTexto = this.concluirTexto();
    this.ponteiro = e.pointerId;
    this.questaoDoGesto = this.questaoId();
    this.ferramentaDoGesto = this.desenho.ferramenta();
    this.host.setPointerCapture(e.pointerId);
    if (this.ferramentaDoGesto === 'mover') {
      const traco = tracoEm(this.tracos(), this.pontoDe(e));
      if (traco) this.movendo.set({ traco, dx: 0, dy: 0 });
    }
    this.mover(e);
  }

  protected mover(e: PointerEvent): void {
    // Depois de virar forma ela fica parada: soltar a caneta sempre treme um pouco.
    if (e.pointerId !== this.ponteiro || this.tracoOriginal) return;
    const ferramenta = this.ferramentaDoGesto;
    const juntos = e.getCoalescedEvents?.() ?? [];
    for (const ev of juntos.length ? juntos : [e]) {
      const ponto = this.pontoDe(ev);
      const ultimo = this.pontos.at(-1);
      if (ultimo && distancia(ponto, ultimo) < DISTANCIA_MINIMA) continue;
      if (ferramenta === 'borracha') this.apagar(ultimo ?? ponto, ponto);
      this.pontos.push(
        ferramenta === 'lapis' && e.pointerType === 'pen'
          ? [...ponto, Math.round(ev.pressure * 100) / 100]
          : ponto,
      );
    }

    const [primeiro, ultimo] = [this.pontos[0], this.pontos[this.pontos.length - 1]];
    if (ferramenta === 'mover') {
      this.movendo.update((m) => m && { ...m, dx: ultimo[0] - primeiro[0], dy: ultimo[1] - primeiro[1] });
    } else if (ferramenta === 'lapis' || ferramenta === 'pincel' || ehForma(ferramenta)) {
      this.tracoVivo.set(
        criarTraco({
          tipo: ferramenta,
          cor: this.desenho.cor(),
          espessura: this.desenho.espessura(),
          pontos: ehForma(ferramenta)
            ? [primeiro, e.shiftKey ? alinhar(ferramenta, primeiro, ultimo) : ultimo]
            : this.pontos,
        }),
      );
      if (!ehForma(ferramenta)) this.esperarForma(ultimo);
    }
  }

  /** Recomeça a contagem sempre que a mão anda de verdade. */
  private esperarForma(ponto: PontoTraco): void {
    if (this.paradaEm && distancia(ponto, this.paradaEm) < TREMOR_PARADO) return;
    this.paradaEm = ponto;
    clearTimeout(this.esperaForma);
    this.esperaForma = setTimeout(() => {
      const traco = this.tracoVivo();
      const forma = traco && reconhecerForma(traco.pontos);
      // O pincel serve para grifar: dele só interessa a linha reta, e ela continua transparente.
      if (!forma || (traco.tipo === 'pincel' && forma.tipo !== 'linha')) return;
      this.tracoOriginal = traco;
      this.tracoVivo.set(
        criarTraco(
          traco.tipo === 'pincel'
            ? { ...traco, pontos: dividir(forma.pontos[0], forma.pontos[1]) }
            : { ...forma, cor: traco.cor, espessura: traco.espessura },
        ),
      );
    }, ESPERA_FORMA_MS);
  }

  protected terminar(e: PointerEvent): void {
    if (e.pointerId !== this.ponteiro) return;
    const tracos = this.desenho.tracos(this.questaoDoGesto);
    const [vivo, movido] = [this.tracoVivo(), this.movendo()];
    if (vivo && !(ehForma(vivo.tipo) && distancia(vivo.pontos[0], vivo.pontos[1]) < FORMA_MINIMA)) {
      // Virou forma: o traço original entra antes, para o desfazer voltar a ele.
      if (this.tracoOriginal) this.desenho.alterar(this.questaoDoGesto, [...tracos, this.tracoOriginal]);
      this.desenho.alterar(this.questaoDoGesto, [...tracos, vivo]);
    } else if (movido && (movido.dx || movido.dy)) {
      this.desenho.alterar(
        this.questaoDoGesto,
        tracos.map((t) => (t === movido.traco ? deslocar(t, movido.dx, movido.dy) : t)),
      );
    } else if (this.ferramentaDoGesto === 'texto' && !this.fechouTexto) {
      this.abrirTexto(this.pontoDe(e));
    }
    this.soltar();
  }

  /** Dedo cancelado virou rolagem ou zoom; caneta cancelada é o sistema cortando a escrita. */
  protected cancelar(e: PointerEvent): void {
    if (e.pointerType === 'pen') this.terminar(e);
    else if (e.pointerId === this.ponteiro) this.soltar();
  }

  /**
   * No iPad o Rabisco e a rolagem tomam a caneta e engolem traços rápidos, a menos
   * que o evento de toque dela seja cancelado. `touchType` só existe no Safari.
   */
  protected segurarCaneta(e: TouchEvent): void {
    if (this.noCampo(e)) return;
    const toque = e.changedTouches[0] as (Touch & { touchType?: string }) | undefined;
    if (e.cancelable && (toque?.touchType === 'stylus' || this.canetaPerto())) e.preventDefault();
  }

  /**
   * Tocar fora da folha (cabeçalho, menu) guarda o lápis. `pointerup`, e não `click`:
   * o Safari do iPad não gera `click` em área vazia. Rolagem vira `pointercancel`.
   */
  protected guardarSeFora(alvo: EventTarget | null): void {
    if (alvo instanceof Element && !alvo.closest('[data-folha]')) this.desenho.modoAtivo.set(false);
  }

  protected digitar(texto: string): void {
    this.escrita.update((e) => e && { ...e, texto });
  }

  /** Grava o texto aberto (vazio apaga). Devolve se havia um. */
  protected concluirTexto(): boolean {
    const escrita = this.escrita();
    if (!escrita) return false;
    this.escrita.set(null);
    // Sem foco no campo, as setas e as letras voltam a valer para a prova.
    this.campo()?.nativeElement.blur();
    const { questaoId, original, ponto } = escrita;
    const { cor, espessura } = this.desenho.caneta();
    const texto = escrita.texto.trimEnd();
    if (original?.texto === texto && original.cor === cor && original.espessura === espessura) return true;
    const novo = texto ? [criarTraco({ tipo: 'texto', cor, espessura, pontos: [ponto], texto })] : [];
    const antes = this.desenho.tracos(questaoId);
    if (original) this.desenho.alterar(questaoId, antes.flatMap((t) => (t === original ? novo : [t])));
    else if (texto) this.desenho.alterar(questaoId, [...antes, ...novo]);
    return true;
  }

  private abrirTexto([x, y]: PontoTraco): void {
    const tocado = tracoEm(this.tracos(), [x, y]);
    const original = tocado?.tipo === 'texto' ? tocado : undefined;
    if (original) this.desenho.mudarEstilo({ cor: original.cor, espessura: original.espessura });
    this.escrita.set({
      questaoId: this.questaoId(),
      original,
      texto: original?.texto ?? '',
      // O toque marca o meio da primeira linha, não o topo dela.
      ponto: original?.pontos[0] ?? [x, arredondar(y - fonteDoTexto(this.desenho.caneta().espessura) * 0.6)],
    });
    this.campo()?.nativeElement.focus({ preventScroll: true });
  }

  private noCampo(e: Event): boolean {
    return e.target === this.campo()?.nativeElement;
  }

  private pontoDe(e: PointerEvent): PontoTraco {
    const { left, top } = this.host.getBoundingClientRect();
    return [arredondar(e.clientX - left), arredondar(e.clientY - top)];
  }

  private apagar(de: PontoTraco, ate: PontoTraco): void {
    const antes = this.desenho.tracos(this.questaoDoGesto);
    const depois = apagarNoCaminho(antes, de, ate);
    if (depois === antes) return;
    this.desenho.alterar(this.questaoDoGesto, depois, !this.apagouNesteGesto);
    this.apagouNesteGesto = true;
  }

  private soltar(): void {
    this.ponteiro = null;
    this.pontos = [];
    this.apagouNesteGesto = false;
    clearTimeout(this.esperaForma);
    this.paradaEm = null;
    this.tracoOriginal = null;
    this.tracoVivo.set(null);
    this.movendo.set(null);
  }
}

/** A reta em pedaços: com dois pontos só, o traço à mão suavizado encurta a ponta. */
function dividir([ax, ay]: PontoTraco, [bx, by]: PontoTraco): PontoTraco[] {
  return Array.from({ length: 21 }, (_, i) => [ax + ((bx - ax) * i) / 20, ay + ((by - ay) * i) / 20].map(arredondar));
}

function distancia([ax, ay]: PontoTraco, [bx, by]: PontoTraco): number {
  return Math.hypot(ax - bx, ay - by);
}
