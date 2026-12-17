import { Directive, ElementRef, PLATFORM_ID, inject, input, output } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { projetar, velocidadeFinal } from './puxador-sheet.directive';

/** Movimento mínimo antes de decidir o eixo: abaixo disto ainda é toque. */
const FOLGA = 10;

/**
 * Card que sai para o lado com o dedo (estilo iOS): direita = `direita`,
 * esquerda = `esquerda`. Segue o dedo 1:1 com leve inclinação, mostra o
 * destino em `data-rumo` + `--forca` (0–1) e, ao soltar, projeta a inércia:
 * passou da metade da largura, voa para fora; senão volta com um leve
 * quique (o gesto trouxe impulso).
 *
 * `touch-action: pan-y` (em `styles.css`, via `data-arrastavel`) deixa a
 * rolagem vertical com o navegador. Vale também para os filhos: o
 * `touch-action` só conta até o contêiner de rolagem mais próximo, e o verso
 * do card rola sozinho (sem isso o primeiro movimento lateral cancelava o
 * toque). Só toque e
 * caneta: no mouse, arrastar seleciona texto e os botões já resolvem.
 */
@Directive({
  selector: '[appArrastarCard]',
  host: {
    '[attr.data-arrastavel]': "ativo() ? '' : null",
    '(pointerdown)': 'inicio($event)',
    '(pointermove)': 'mover($event)',
    '(pointerup)': 'soltar($event)',
    '(pointercancel)': 'voltar()',
  },
})
export class ArrastarCardDirective {
  readonly ativo = input(false, { alias: 'appArrastarCard' });
  readonly direita = output<void>();
  readonly esquerda = output<void>();

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private x0 = 0;
  private y0 = 0;
  private dx = 0;
  /** Onde o card estava quando o dedo assumiu (no meio de uma volta, ≠ 0). */
  private base = 0;
  private id: number | null = null;
  private arrastando = false;
  private engolir = false;
  private amostras: { pos: number; t: number }[] = [];

  constructor() {
    // Captura: o botão do flip (dentro do card) recebe o clique antes de quem
    // escuta na bolha, e viraria o card de volta ao fim de um arrasto.
    if (this.isBrowser) this.el.addEventListener('click', (e) => this.engolirClique(e), true);
  }

  protected inicio(e: PointerEvent): void {
    this.engolir = false;
    if (!this.isBrowser || !this.ativo() || e.pointerType === 'mouse' || this.id !== null) return;
    this.id = e.pointerId;
    this.x0 = e.clientX;
    this.y0 = e.clientY;
    this.dx = 0;
    this.arrastando = false;
    this.amostras = [{ pos: e.clientX, t: e.timeStamp }];
  }

  protected mover(e: PointerEvent): void {
    if (e.pointerId !== this.id) return;
    const dedo = e.clientX - this.x0;
    if (!this.arrastando) {
      if (Math.abs(dedo) < FOLGA || Math.abs(dedo) < Math.abs(e.clientY - this.y0)) return;
      // Decidido: é arrasto lateral. A partir daqui o card é do dedo, a partir
      // de onde ele está agora (pode estar no meio da volta).
      this.arrastando = true;
      this.el.setPointerCapture(e.pointerId);
      this.base = new DOMMatrixReadOnly(getComputedStyle(this.el).transform).m41;
      this.x0 = e.clientX;
      this.el.style.transition = 'none';
      this.el.style.transformOrigin = '50% 100%';
    }
    const dx = this.base + e.clientX - this.x0;
    this.dx = dx;
    const largura = this.el.offsetWidth || 1;
    this.el.style.transform = `translateX(${dx}px) rotate(${(dx / largura) * 8}deg)`;
    this.el.dataset['rumo'] = dx > 0 ? 'direita' : 'esquerda';
    this.el.style.setProperty('--forca', String(Math.min(1, Math.abs(dx) / (largura * 0.5))));
    this.amostras.push({ pos: e.clientX, t: e.timeStamp });
    if (this.amostras.length > 6) this.amostras.shift();
  }

  protected soltar(e: PointerEvent): void {
    if (e.pointerId !== this.id) return;
    this.id = null;
    if (!this.arrastando) return;
    this.engolir = true; // o pointerup ainda vira "click", que viraria o card

    const velocidade = velocidadeFinal(this.amostras, e.clientX, e.timeStamp);
    const largura = this.el.offsetWidth || 1;
    const destino = this.dx + projetar(velocidade);

    if (Math.abs(destino) > largura / 2 && Math.sign(destino) === Math.sign(this.dx)) {
      const lado = this.dx > 0 ? 1 : -1;
      this.voar(lado, largura);
      // A resposta vale agora, no soltar: o próximo card já aparece por baixo
      // da cópia que voa, e pode ser tocado sem esperar a animação.
      this.limpar();
      if (lado > 0) this.direita.emit();
      else this.esquerda.emit();
      return;
    }
    this.voltar();
  }

  protected voltar(): void {
    this.id = null;
    if (!this.arrastando) return;
    this.arrastando = false;
    this.el.style.transition = 'transform 420ms cubic-bezier(0.34, 1.3, 0.64, 1)';
    this.el.style.transform = '';
    this.el.style.removeProperty('--forca');
    delete this.el.dataset['rumo'];
    setTimeout(() => {
      if (!this.arrastando) this.el.style.transition = '';
    }, 420);
  }

  private engolirClique(e: MouseEvent): void {
    if (!this.engolir) return;
    this.engolir = false;
    e.stopPropagation();
    e.preventDefault();
  }

  /** Cópia estática do card na mesma posição, que sai voando e some. */
  private voar(lado: number, largura: number): void {
    const copia = this.el.cloneNode(true) as HTMLElement;
    copia.setAttribute('aria-hidden', 'true');
    copia.inert = true;
    Object.assign(copia.style, {
      position: 'absolute',
      left: `${this.el.offsetLeft}px`,
      top: `${this.el.offsetTop}px`,
      width: `${this.el.offsetWidth}px`,
      height: `${this.el.offsetHeight}px`,
      margin: '0',
      zIndex: '5',
      pointerEvents: 'none',
    });
    this.el.after(copia);
    copia.getBoundingClientRect(); // fixa o ponto de partida antes da transição
    copia.style.transition = 'transform 220ms var(--ease-out), opacity 220ms var(--ease-out)';
    copia.style.transform = `translateX(${lado * (innerWidth + largura)}px) rotate(${lado * 16}deg)`;
    copia.style.opacity = '0';
    // Timer, não `transitionend`: com movimento reduzido não há transição.
    setTimeout(() => copia.remove(), 240);
  }

  private limpar(): void {
    this.arrastando = false;
    this.el.style.transition = '';
    this.el.style.transform = '';
    this.el.style.opacity = '';
    this.el.style.removeProperty('--forca');
    delete this.el.dataset['rumo'];
  }
}
