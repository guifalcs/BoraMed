import { Directive, ElementRef, PLATFORM_ID, inject, input, output } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { projetar } from './puxador-sheet.directive';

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
  private id: number | null = null;
  private arrastando = false;
  private engolir = false;
  private amostras: { x: number; t: number }[] = [];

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
    this.amostras = [{ x: e.clientX, t: e.timeStamp }];
  }

  protected mover(e: PointerEvent): void {
    if (e.pointerId !== this.id) return;
    const dx = e.clientX - this.x0;
    if (!this.arrastando) {
      if (Math.abs(dx) < FOLGA || Math.abs(dx) < Math.abs(e.clientY - this.y0)) return;
      // Decidido: é arrasto lateral. A partir daqui o card é do dedo.
      this.arrastando = true;
      this.el.setPointerCapture(e.pointerId);
      this.el.style.transition = 'none';
      this.el.style.transformOrigin = '50% 100%';
    }
    this.dx = dx;
    const largura = this.el.offsetWidth || 1;
    this.el.style.transform = `translateX(${dx}px) rotate(${(dx / largura) * 8}deg)`;
    this.el.dataset['rumo'] = dx > 0 ? 'direita' : 'esquerda';
    this.el.style.setProperty('--forca', String(Math.min(1, Math.abs(dx) / (largura * 0.5))));
    this.amostras.push({ x: e.clientX, t: e.timeStamp });
    if (this.amostras.length > 6) this.amostras.shift();
  }

  protected soltar(e: PointerEvent): void {
    if (e.pointerId !== this.id) return;
    this.id = null;
    if (!this.arrastando) return;
    this.engolir = true; // o pointerup ainda vira "click", que viraria o card

    const recentes = this.amostras.filter((a) => e.timeStamp - a.t < 100);
    const a = recentes[0] ?? this.amostras[0];
    const dt = e.timeStamp - a.t;
    const velocidade = dt > 0 ? ((e.clientX - a.x) / dt) * 1000 : 0;
    const largura = this.el.offsetWidth || 1;
    const destino = this.dx + projetar(velocidade);

    if (Math.abs(destino) > largura / 2 && Math.sign(destino) === Math.sign(this.dx)) {
      const lado = this.dx > 0 ? 1 : -1;
      this.el.style.transition = 'transform 220ms var(--ease-out), opacity 220ms var(--ease-out)';
      this.el.style.transform = `translateX(${lado * (innerWidth + largura)}px) rotate(${lado * 16}deg)`;
      this.el.style.opacity = '0';
      // Timer, não `transitionend`: com movimento reduzido não há transição.
      setTimeout(() => {
        this.limpar();
        if (lado > 0) this.direita.emit();
        else this.esquerda.emit();
      }, 220);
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

  private limpar(): void {
    this.arrastando = false;
    this.el.style.transition = '';
    this.el.style.transform = '';
    this.el.style.opacity = '';
    this.el.style.removeProperty('--forca');
    delete this.el.dataset['rumo'];
  }
}
