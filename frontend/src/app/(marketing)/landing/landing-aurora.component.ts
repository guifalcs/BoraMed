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
import { RouterLink } from '@angular/router';

import { EstadoBolha, AuroraBolhaComponent } from '../../shared/components/aurora-bolha/aurora-bolha.component';
import { LandingVida } from './landing-vida.service';

/**
 * Questão discursiva real do acervo (treino nacional, SOI I; id d2f2dcfa). A
 * resposta digitada é a de um aluno que acerta quatro dos cinco pontos-chave do
 * gabarito. Trecho com `pontos` é o que a Aurora grifa.
 */
const RESPOSTA: readonly { readonly texto: string; readonly pontos?: number }[] = [
  { texto: 'A ansiedade causa ' },
  { texto: 'alcalose respiratória', pontos: 25 },
  { texto: ': a hiperventilação ' },
  { texto: 'elimina CO2 demais e o pH sobe', pontos: 20 },
  { texto: '. No saco, a pessoa ' },
  { texto: 'reinala o CO2 que soltou', pontos: 25 },
  { texto: ' e a ' },
  { texto: 'PaCO2 volta a subir', pontos: 20 },
  { texto: '.' },
];
const GRIFOS = RESPOSTA.filter((r) => r.pontos);
const TOTAL_LETRAS = RESPOSTA.reduce((n, r) => n + r.texto.length, 0);
/** Os cinco pontos-chave do gabarito, encurtados; o último é o que faltou na resposta. */
const CRITERIOS: readonly { readonly nome: string; readonly valor: string }[] = [
  { nome: 'Alcalose respiratória', valor: '+25' },
  { nome: 'CO2 baixo eleva o pH', valor: '+20' },
  { nome: 'Reinalação do CO2', valor: '+25' },
  { nome: 'PaCO2 volta a subir', valor: '+20' },
  { nome: 'pH volta ao normal', valor: '−10' },
];
const FALA_FINAL = 'Nota 90. Faltou dizer que o pH volta ao normal.';

type Fase = 'digita' | 'envia' | 'le' | 'nota';

/**
 * Aurora: uma demo que roda sozinha, como um vídeo. A resposta é digitada,
 * enviada, e a Aurora grifa o que valeu ponto e dá a nota. Os pontos por
 * critério são ilustrativos. Sob "reduzir movimento" a demo já nasce no
 * resultado final.
 */
@Component({
  selector: 'app-landing-aurora',
  standalone: true,
  imports: [RouterLink, AuroraBolhaComponent],
  templateUrl: './landing-aurora.component.html',
  host: { style: 'display: contents' },
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingAuroraComponent {
  private readonly vida = inject(LandingVida);
  private readonly demo = viewChild.required<ElementRef<HTMLElement>>('demo');
  private readonly janela = viewChild.required<ElementRef<HTMLElement>>('janela');
  private readonly enviar = viewChild.required<ElementRef<HTMLElement>>('enviar');
  private readonly cursor = viewChild.required<ElementRef<HTMLElement>>('cursor');
  private readonly placar = viewChild.required<ElementRef<HTMLElement>>('placar');
  /** Cada rodada invalida a anterior: "Ver de novo" recomeça limpo. */
  private vez = 0;

  protected readonly criterios = CRITERIOS;
  protected readonly fase = signal<Fase>('digita');
  protected readonly letras = signal(0);
  protected readonly grifados = signal(0);
  protected readonly faltou = signal(false);
  protected readonly fala = signal('');
  protected readonly estado = signal<EstadoBolha>('parada');
  protected readonly apertando = signal(false);
  /** Só existe "Ver de novo" quando a demo de fato roda. */
  protected readonly roda = signal(false);

  protected readonly trechos = computed(() => {
    let resto = this.letras();
    return RESPOSTA.map((r) => {
      const texto = r.texto.slice(0, Math.max(0, resto));
      resto -= r.texto.length;
      return { texto, grifo: !!r.pontos };
    });
  });
  protected readonly palavras = computed(() => {
    const texto = this.trechos()
      .map((t) => t.texto)
      .join('')
      .trim();
    return texto ? texto.split(/\s+/).length : 0;
  });
  protected readonly nota = computed(() =>
    GRIFOS.slice(0, this.grifados()).reduce((n, g) => n + (g.pontos ?? 0), 0),
  );

  constructor() {
    afterNextRender(() => {
      if (!this.vida.anima) {
        this.resultado();
        return;
      }
      this.roda.set(true);
      this.vida.aoVer(this.demo().nativeElement, () =>
        window.setTimeout(() => void this.toca(), 500),
      );
    });
    inject(DestroyRef).onDestroy(() => this.vez++);
  }

  protected denovo(): void {
    void this.toca();
    this.demo().nativeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  private resultado(): void {
    this.letras.set(TOTAL_LETRAS);
    this.grifados.set(GRIFOS.length);
    this.faltou.set(true);
    this.fase.set('nota');
    this.estado.set('nota');
    this.fala.set(FALA_FINAL);
  }

  private async toca(): Promise<void> {
    const vez = ++this.vez;
    const vivo = () => vez === this.vez;
    const dorme = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
    const cursor = this.cursor().nativeElement;

    this.letras.set(0);
    this.grifados.set(0);
    this.faltou.set(false);
    this.fase.set('digita');
    this.estado.set('parada');
    this.fala.set('Pode escrever, estou aqui.');
    cursor.style.opacity = '0';
    await dorme(900);

    for (let n = 1; n <= TOTAL_LETRAS; n++) {
      if (!vivo()) return;
      this.letras.set(n);
      await dorme(n % 11 ? 24 : 90); // a cada tanto, uma pausa de quem pensa
    }
    await dorme(500);
    if (!vivo()) return;

    this.fase.set('envia');
    this.fala.set('');
    const j = this.janela().nativeElement.getBoundingClientRect();
    const b = this.enviar().nativeElement.getBoundingClientRect();
    const vai = (x: number, y: number) =>
      (cursor.style.translate = `${x.toFixed(0)}px ${y.toFixed(0)}px`);
    cursor.style.transition = 'none';
    vai(b.left - j.left - 210, b.top - j.top - 110);
    void cursor.offsetWidth; // fixa o ponto de partida antes de ligar a transição
    cursor.style.transition = '';
    cursor.style.opacity = '1';
    vai(b.left - j.left + b.width / 2, b.top - j.top + b.height / 2);
    await dorme(1000);
    if (!vivo()) return;

    this.apertando.set(true);
    await dorme(170);
    this.apertando.set(false);
    this.fase.set('le');
    this.estado.set('lendo');
    this.fala.set('Lendo sua resposta…');
    await dorme(450);
    cursor.style.opacity = '0';

    for (let n = 1; n <= GRIFOS.length; n++) {
      await dorme(900);
      if (!vivo()) return;
      this.grifados.set(n);
      this.placar().nativeElement.animate({ scale: [1, 1.1, 1] }, 320);
    }
    await dorme(900);
    if (!vivo()) return;
    this.resultado();
    await dorme(7000);
    if (vivo()) void this.toca();
  }
}
