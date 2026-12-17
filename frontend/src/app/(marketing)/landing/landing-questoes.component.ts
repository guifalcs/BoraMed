import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';

import { LandingVida } from './landing-vida.service';

type TipoId = 'nacional' | 'lab' | 'tema' | 'disc';

interface Tipo {
  readonly id: TipoId;
  readonly numero: string;
  readonly nome: string;
  readonly gravura: string;
  /** Posição do medalhão no palco, em %: desktop e celular. */
  readonly x: number;
  readonly y: number;
  readonly xm: number;
  readonly ym: number;
  readonly titulo: string;
  readonly texto: string;
  readonly chips: readonly { readonly texto: string; readonly x: number; readonly y: number }[];
}

interface Linha {
  readonly tipo: TipoId;
  readonly d: string;
  /** A linha que liga o medalhão à marca do centro (as outras vão até os chips). */
  readonly raio: boolean;
}

/**
 * Questões ativas em produção em 16/12/2026: nacional 4.126, por tema 1.784,
 * laboratório 1.131 (649 com imagem); discursivas 1.274, contadas dentro dos
 * três tipos. Total 7.041. Arredondar para baixo ao atualizar.
 */
const TIPOS: readonly Tipo[] = [
  {
    id: 'nacional',
    numero: '4.100+',
    nome: 'Nacionais',
    gravura: 'folha',
    x: 17,
    y: 21,
    xm: 25,
    ym: 14,
    titulo: 'No modelo das avaliações nacionais',
    texto: 'Do 1º ao 8º período, com cronômetro e cartão-resposta, como no dia da prova.',
    chips: [
      { texto: '1º ao 8º período', x: 8, y: 3 },
      { texto: 'Cronometrado', x: 31, y: 5 },
      { texto: 'Impressão em PDF', x: 6, y: 43 },
    ],
  },
  {
    id: 'lab',
    numero: '1.100+',
    nome: 'Laboratório',
    gravura: 'microscopio',
    x: 83,
    y: 23,
    xm: 75,
    ym: 14,
    titulo: 'Laboratório, com lâminas e peças',
    texto: 'Mais de 600 questões com imagem, para treinar o olhar da prova prática.',
    chips: [
      { texto: 'Lâminas', x: 69, y: 5 },
      { texto: 'Peças', x: 92, y: 3 },
      { texto: '600+ com imagem', x: 94, y: 44 },
    ],
  },
  {
    id: 'tema',
    numero: '1.700+',
    nome: 'Por tema',
    gravura: 'temas',
    x: 15,
    y: 74,
    xm: 25,
    ym: 86,
    titulo: 'Por tema, para a N1 e a N2',
    texto:
      'Você escolhe os temas e a quantidade. Um simulado novo a cada tentativa, até o 2º período.',
    chips: [
      { texto: 'Ciclo Cardíaco', x: 7, y: 56 },
      { texto: 'Genética', x: 31, y: 87 },
      { texto: 'Hemostasia', x: 27, y: 99 },
    ],
  },
  {
    id: 'disc',
    numero: '1.200+',
    nome: 'Discursivas',
    gravura: 'caderno',
    x: 85,
    y: 76,
    xm: 75,
    ym: 86,
    titulo: 'Discursivas, corrigidas na hora',
    texto: 'A Aurora grifa o que valeu ponto, mostra o que faltou e dá a nota de 0 a 100.',
    chips: [
      { texto: 'Corrigidas pela Aurora', x: 93, y: 57 },
      { texto: 'Nota de 0 a 100', x: 69, y: 88 },
      { texto: 'Em todos os tipos', x: 73, y: 99 },
    ],
  },
];

const SUAVE = 'cubic-bezier(0.23, 1, 0.32, 1)';

/**
 * O acervo de questões como constelação: cada medalhão é um tipo, com a
 * quantidade em destaque. O tipo ativo acende sua linha, solta um pulso até a
 * marca do centro e troca o texto. Passa sozinho até alguém mexer.
 */
@Component({
  selector: 'app-landing-questoes',
  standalone: true,
  templateUrl: './landing-questoes.component.html',
  host: { style: 'display: contents' },
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingQuestoesComponent {
  private readonly vida = inject(LandingVida);
  private readonly palco = viewChild.required<ElementRef<HTMLElement>>('palco');
  private readonly centro = viewChild.required<ElementRef<HTMLElement>>('centro');
  private readonly pulso = viewChild.required<ElementRef<HTMLElement>>('pulso');
  private readonly legenda = viewChild.required<ElementRef<HTMLElement>>('legenda');
  private rodizio = 0;
  private parado = false;

  protected readonly tipos = TIPOS;
  protected readonly ativo = signal<TipoId>('nacional');
  protected readonly atual = computed(() => TIPOS.find((t) => t.id === this.ativo()) ?? TIPOS[0]);
  protected readonly linhas = signal<readonly Linha[]>([]);

  constructor() {
    afterNextRender(() => {
      // Mede só com a seção perto da tela: longe ela nem está montada (`content-visibility`),
      // e medir obrigaria o navegador a montá-la. Ao chegar perto, mede de novo.
      let perto = false;
      const mede = () => {
        if (perto) this.mede();
      };
      this.vida.enquantoVisivel(
        this.palco().nativeElement,
        (visivel) => {
          perto = visivel;
          mede();
        },
        0,
        '600px 0px',
      );
      this.vida.ouve('resize', () => requestAnimationFrame(mede));
      void document.fonts.ready.then(mede);
      if (!this.vida.anima) return;
      this.vida.enquantoVisivel(
        this.palco().nativeElement,
        (visivel) => {
          if (this.parado) return;
          clearInterval(this.rodizio);
          this.rodizio = visivel ? window.setInterval(() => this.proximo(), 3800) : 0;
        },
        0.3,
      );
    });
    inject(DestroyRef).onDestroy(() => clearInterval(this.rodizio));
  }

  protected clica(id: TipoId): void {
    this.para();
    this.escolhe(id);
    this.vida.toc();
  }

  protected passa(evento: PointerEvent, id: TipoId): void {
    if (evento.pointerType !== 'mouse' || id === this.ativo()) return;
    this.para();
    this.escolhe(id);
  }

  protected foca(evento: FocusEvent, id: TipoId): void {
    // só foco de teclado: o do clique já é tratado em `clica`
    if (!(evento.target instanceof Element) || !evento.target.matches(':focus-visible')) return;
    this.para();
    this.escolhe(id);
  }

  /** Quem mexeu passa a mandar: o rodízio não volta. */
  private para(): void {
    clearInterval(this.rodizio);
    this.parado = true;
  }

  private proximo(): void {
    const i = TIPOS.findIndex((t) => t.id === this.ativo());
    this.escolhe(TIPOS[(i + 1) % TIPOS.length]?.id ?? 'nacional');
  }

  private escolhe(id: TipoId): void {
    if (id === this.ativo()) return;
    this.ativo.set(id);
    if (!this.vida.anima) return;
    this.legenda().nativeElement.animate(
      { opacity: [0, 1], translate: ['0 10px', '0 0'] },
      { duration: 420, easing: SUAVE },
    );
    const raio = this.linhas().find((l) => l.raio && l.tipo === id);
    if (raio) {
      const pulso = this.pulso().nativeElement;
      pulso.style.offsetPath = `path("${raio.d}")`;
      pulso.animate(
        { offsetDistance: ['0%', '100%'], opacity: [0, 1, 1, 0] },
        { duration: 900, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' },
      );
    }
    this.centro().nativeElement.animate(
      { scale: [1, 1.13, 1] },
      { duration: 480, delay: 760, easing: 'ease-out' },
    );
  }

  /** As linhas saem das posições reais dos medalhões, então servem ao desktop e ao celular. */
  private mede(): void {
    const palco = this.palco().nativeElement;
    const centro = this.centro().nativeElement;
    const cx = centro.offsetLeft;
    const cy = centro.offsetTop;
    const linhas: Linha[] = [];
    for (const tipo of TIPOS) {
      const no = palco.querySelector<HTMLElement>(`.cz-n[data-m="${tipo.id}"]`);
      if (!no) continue;
      const x = no.offsetLeft;
      const medalhao = no.querySelector<HTMLElement>('.d')?.offsetHeight ?? 0;
      const y = Math.round(no.offsetTop - no.offsetHeight / 2 + medalhao / 2);
      const mx = (x + cx) / 2;
      const my = (y + cy) / 2;
      const nx = y - cy;
      const ny = cx - x;
      const k = 34 / (Math.hypot(nx, ny) || 1);
      // a curva abre para longe do texto que fica abaixo do centro
      const longe = (s: number) => Math.hypot(mx + nx * s - cx, my + ny * s - cy - 190);
      const s = longe(k) > longe(-k) ? k : -k;
      linhas.push({
        tipo: tipo.id,
        raio: true,
        d: `M${x} ${y}Q${(mx + nx * s).toFixed(0)} ${(my + ny * s).toFixed(0)} ${cx} ${cy}`,
      });
      palco.querySelectorAll<HTMLElement>(`.cz-s[data-m="${tipo.id}"]`).forEach((chip) => {
        // chip escondido (telas estreitas) não ganha linha
        if (chip.offsetParent) {
          linhas.push({
            tipo: tipo.id,
            raio: false,
            d: `M${x} ${y}L${chip.offsetLeft} ${chip.offsetTop}`,
          });
        }
      });
    }
    this.linhas.set(linhas);
  }
}
