import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  HostListener,
  inject,
  input,
  PLATFORM_ID,
  signal,
  viewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { DomSanitizer } from '@angular/platform-browser';
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { ExternalLink, FileX2, Maximize2, Minimize2, ZoomIn, ZoomOut } from '../../icons/bm-icons';
import { UiIconComponent } from '../ui/icon/ui-icon.component';

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 3;
const ZOOM_STEP = 0.25;
// Teto de densidade do canvas: acima de 2x o ganho visual é pequeno e a memória do iOS estoura.
const DPR_MAX = 2;

@Component({
  selector: 'app-pdf-viewer',
  standalone: true,
  imports: [UiIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pdf-viewer" #viewer [class.pdf-viewer--fullscreen]="isFullscreen()">
      @if (signedUrl()) {
        @if (isMobile() && !erroMobile()) {
          <!--
            iOS/Android só renderizam a 1ª página de um PDF em <iframe> (e o Chrome
            Android nem isso). No mobile as páginas são desenhadas em <canvas> pelo pdf.js.
          -->
          @if (loading()) {
            <div class="pdf-skeleton">
              <div class="pdf-skeleton__bar"></div>
              <div class="pdf-skeleton__bar pdf-skeleton__bar--short"></div>
              <div class="pdf-skeleton__bar"></div>
            </div>
          }
          <div class="pdf-scroll pdf-pages" #pages [class.pdf-scroll--hidden]="loading()"></div>
        } @else if (isMobile()) {
          <!-- Fallback: pdf.js falhou, abre no visualizador nativo. -->
          <div class="pdf-mobile">
            <app-ui-icon [icon]="fileErrorIcon" [size]="40" class="pdf-mobile__icon" />
            <p class="pdf-mobile__text">
              Para ler o documento completo no celular, abra em tela cheia.
            </p>
            <a
              class="pdf-open-btn"
              [href]="signedUrl()"
              target="_blank"
              rel="noopener noreferrer"
            >
              <app-ui-icon [icon]="externalLinkIcon" [size]="16" />
              Abrir documento
            </a>
          </div>
        } @else {
        <div class="pdf-toolbar">
          <button
            type="button"
            class="pdf-tool-btn"
            [disabled]="zoom() <= zoomMin"
            title="Diminuir zoom"
            aria-label="Diminuir zoom"
            (click)="zoomOut()"
          >
            <app-ui-icon [icon]="zoomOutIcon" [size]="16" />
          </button>
          <button
            type="button"
            class="pdf-tool-btn pdf-tool-btn--text"
            title="Restaurar zoom (100%)"
            aria-label="Restaurar zoom"
            (click)="zoomReset()"
          >
            {{ zoomPercent() }}%
          </button>
          <button
            type="button"
            class="pdf-tool-btn"
            [disabled]="zoom() >= zoomMax"
            title="Aumentar zoom"
            aria-label="Aumentar zoom"
            (click)="zoomIn()"
          >
            <app-ui-icon [icon]="zoomInIcon" [size]="16" />
          </button>

          <span class="pdf-toolbar__sep"></span>

          <button
            type="button"
            class="pdf-tool-btn"
            [title]="isFullscreen() ? 'Sair da tela cheia' : 'Ver em tela cheia'"
            [attr.aria-label]="isFullscreen() ? 'Sair da tela cheia' : 'Ver em tela cheia'"
            (click)="toggleFullscreen()"
          >
            <app-ui-icon [icon]="isFullscreen() ? minimizeIcon : maximizeIcon" [size]="16" />
          </button>
        </div>

        @if (loading()) {
          <div class="pdf-skeleton">
            <div class="pdf-skeleton__bar"></div>
            <div class="pdf-skeleton__bar pdf-skeleton__bar--short"></div>
            <div class="pdf-skeleton__bar"></div>
          </div>
        }
        <div class="pdf-scroll" #scroll [class.pdf-scroll--hidden]="loading()">
          <iframe
            [src]="safeUrl()"
            [style.width.%]="zoom() * 100"
            class="pdf-frame"
            title="Visualizador de PDF"
            (load)="onLoad()"
          ></iframe>
        </div>
        }
      } @else {
        <div class="pdf-empty">
          <app-ui-icon [icon]="fileErrorIcon" [size]="40" class="pdf-empty__icon" />
          <p class="pdf-empty__text">Nenhum arquivo selecionado.</p>
        </div>
      }
    </div>

    <style>
      .pdf-viewer {
        position: relative;
        width: 100%;
        height: 100%;
        min-height: 500px;
        background: var(--color-surface-2);
        border-radius: 12px;
        overflow: hidden;
      }

      .pdf-viewer--fullscreen {
        border-radius: 0;
        min-height: 100svh;
      }

      .pdf-toolbar {
        position: absolute;
        top: 0.75rem;
        right: 0.75rem;
        z-index: 10;
        display: flex;
        align-items: center;
        gap: 0.125rem;
        padding: 0.25rem;
        border-radius: 10px;
        border: 1px solid var(--color-border);
        background: color-mix(in srgb, var(--color-surface) 88%, transparent);
        backdrop-filter: blur(6px);
        box-shadow: 0 1px 6px rgba(0, 0, 0, 0.14);
      }

      .pdf-toolbar__sep {
        width: 1px;
        height: 1.25rem;
        margin: 0 0.125rem;
        background: var(--color-border);
      }

      .pdf-tool-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        min-width: 2rem;
        height: 2rem;
        padding: 0 0.375rem;
        border: none;
        border-radius: 7px;
        background: transparent;
        color: var(--color-text);
        cursor: pointer;
        font-family: inherit;
        transition: background 0.15s, color 0.15s;
      }

      .pdf-tool-btn--text {
        font-size: 0.8125rem;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        min-width: 3rem;
      }

      .pdf-tool-btn:hover:not(:disabled) {
        background: var(--color-surface-2);
        color: var(--color-primary);
      }

      .pdf-tool-btn:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      .pdf-scroll {
        position: absolute;
        inset: 0;
        overflow: auto;
      }

      .pdf-scroll--hidden {
        opacity: 0;
        pointer-events: none;
      }

      .pdf-pages {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        padding: 0.5rem;
        -webkit-overflow-scrolling: touch;
      }

      .pdf-frame {
        display: block;
        height: 100%;
        border: none;
      }

      .pdf-skeleton {
        padding: 1.5rem;
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
      }

      .pdf-skeleton__bar {
        height: 1rem;
        border-radius: 6px;
        background: linear-gradient(90deg, var(--color-border) 25%, var(--color-surface) 50%, var(--color-border) 75%);
        background-size: 200% 100%;
        animation: shimmer 1.4s infinite;
      }

      .pdf-skeleton__bar--short {
        width: 60%;
      }

      @keyframes shimmer {
        0%   { background-position: 200% 0; }
        100% { background-position: -200% 0; }
      }

      .pdf-empty {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        height: 100%;
        min-height: 300px;
        gap: 0.75rem;
        color: var(--color-text-muted);
      }

      .pdf-empty__text {
        font-size: 0.875rem;
      }

      .pdf-mobile {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        height: 100%;
        min-height: 300px;
        gap: 1rem;
        padding: 1.5rem;
        text-align: center;
      }

      .pdf-mobile__icon {
        color: var(--color-text-muted);
      }

      .pdf-mobile__text {
        font-size: 0.875rem;
        color: var(--color-text-muted);
        max-width: 18rem;
      }

      .pdf-open-btn {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.625rem 1.25rem;
        border-radius: 10px;
        background: var(--color-primary);
        color: #fff;
        font-size: 0.875rem;
        font-weight: 600;
        text-decoration: none;
        transition: opacity 0.15s;
      }

      .pdf-open-btn:hover {
        opacity: 0.9;
      }
    </style>
  `,
})
export class PdfViewerComponent {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly viewer = viewChild.required<ElementRef<HTMLDivElement>>('viewer');
  private readonly scrollEl = viewChild<ElementRef<HTMLDivElement>>('scroll');
  private readonly pagesEl = viewChild<ElementRef<HTMLDivElement>>('pages');

  signedUrl = input<string | null>(null);

  protected readonly loading = signal(false);
  protected readonly isFullscreen = signal(false);
  protected readonly zoom = signal(1);
  /** pdf.js falhou no mobile: cai no botão de abrir no visualizador nativo. */
  protected readonly erroMobile = signal(false);

  private loadingTask: PDFDocumentLoadingTask | null = null;
  private observer: IntersectionObserver | null = null;
  private readonly renderTasks = new Map<HTMLElement, RenderTask>();
  /** Páginas dentro da faixa de renderização; a que sai no meio do getPage não é desenhada. */
  private readonly visiveis = new Set<HTMLElement>();

  /**
   * iOS e Android renderizam apenas a primeira página de PDFs embutidos em
   * <iframe> e não permitem rolagem do conteúdo. Nesses casos as páginas são
   * desenhadas com pdf.js (ver carregarPdf).
   */
  protected readonly isMobile = signal(this.detectMobile());

  protected readonly zoomMin = ZOOM_MIN;
  protected readonly zoomMax = ZOOM_MAX;

  protected readonly fileErrorIcon = FileX2;
  protected readonly externalLinkIcon = ExternalLink;
  protected readonly maximizeIcon = Maximize2;
  protected readonly minimizeIcon = Minimize2;
  protected readonly zoomInIcon = ZoomIn;
  protected readonly zoomOutIcon = ZoomOut;

  protected readonly zoomPercent = computed(() => Math.round(this.zoom() * 100));

  protected readonly safeUrl = computed(() => {
    const url = this.signedUrl();
    if (!url) return null;
    return this.sanitizer.bypassSecurityTrustResourceUrl(url + '#toolbar=0&navpanes=0&view=FitH');
  });

  constructor() {
    effect(() => {
      // Reseta loading e zoom sempre que troca de arquivo.
      const url = this.signedUrl();
      this.loading.set(!!url);
      this.zoom.set(1);
      this.erroMobile.set(false);
    }, { allowSignalWrites: true });

    // Mobile: carrega o PDF com pdf.js quando o container de páginas existir.
    effect((onCleanup) => {
      const url = this.signedUrl();
      const container = this.pagesEl()?.nativeElement;
      if (!url || !container) return;
      let cancelado = false;
      onCleanup(() => {
        cancelado = true;
        this.limparPdf();
      });
      this.carregarPdf(url, container, () => cancelado).catch(() => {
        if (cancelado) return;
        this.loading.set(false);
        this.erroMobile.set(true);
      });
    }, { allowSignalWrites: true });

    inject(DestroyRef).onDestroy(() => this.limparPdf());
  }

  private async carregarPdf(url: string, container: HTMLDivElement, cancelado: () => boolean): Promise<void> {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs';
    if (cancelado()) return;

    this.loadingTask = pdfjs.getDocument({ url });
    const doc = await this.loadingTask.promise;
    if (cancelado()) return;

    // Placeholders com a proporção da 1ª página; cada página corrige a sua ao renderizar.
    const primeira = (await doc.getPage(1)).getViewport({ scale: 1 });
    if (cancelado()) return;
    const placeholders = Array.from({ length: doc.numPages }, (_, i) => {
      const div = document.createElement('div');
      // Estilo inline: elementos criados via JS não recebem o CSS encapsulado do componente.
      div.className = 'pdf-page';
      div.dataset['page'] = String(i + 1);
      div.style.cssText = `width:100%;flex-shrink:0;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.12);aspect-ratio:${primeira.width} / ${primeira.height}`;
      return div;
    });
    container.replaceChildren(...placeholders);

    // Renderiza só o que está a até 1 tela de distância e libera o resto (memória do iOS).
    this.observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const div = e.target as HTMLDivElement;
          if (e.isIntersecting) {
            this.visiveis.add(div);
            void this.renderizarPagina(doc, div);
          } else {
            this.visiveis.delete(div);
            this.liberarPagina(div);
          }
        }
      },
      { root: container, rootMargin: '100% 0px' },
    );
    placeholders.forEach((div) => this.observer!.observe(div));
    this.loading.set(false);
  }

  private async renderizarPagina(doc: PDFDocumentProxy, div: HTMLDivElement): Promise<void> {
    if (this.renderTasks.has(div) || div.firstChild) return;
    const page = await doc.getPage(Number(div.dataset['page']));
    if (!this.visiveis.has(div) || this.renderTasks.has(div)) return;
    const base = page.getViewport({ scale: 1 });
    div.style.aspectRatio = `${base.width} / ${base.height}`;
    const dpr = Math.min(window.devicePixelRatio || 1, DPR_MAX);
    const viewport = page.getViewport({ scale: (div.clientWidth / base.width) * dpr });

    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    canvas.style.cssText = 'display:block;width:100%;height:100%';
    const task = page.render({ canvas, viewport });
    this.renderTasks.set(div, task);
    try {
      await task.promise;
      if (this.visiveis.has(div)) div.replaceChildren(canvas);
    } catch {
      // Cancelado por liberarPagina (saiu da tela) — nada a fazer.
    } finally {
      this.renderTasks.delete(div);
    }
  }

  private liberarPagina(div: HTMLDivElement): void {
    this.renderTasks.get(div)?.cancel();
    const canvas = div.querySelector('canvas');
    if (canvas) {
      // Zerar o tamanho devolve a memória do canvas na hora (o iOS demora a coletar).
      canvas.width = 0;
      canvas.height = 0;
    }
    div.replaceChildren();
  }

  private limparPdf(): void {
    this.observer?.disconnect();
    this.observer = null;
    this.renderTasks.forEach((t) => t.cancel());
    this.renderTasks.clear();
    this.visiveis.clear();
    void this.loadingTask?.destroy();
    this.loadingTask = null;
  }

  /**
   * Detecta dispositivos móveis (iOS/Android), incluindo iPadOS 13+, que se
   * identifica como "MacIntel" mas possui múltiplos pontos de toque.
   */
  private detectMobile(): boolean {
    if (!isPlatformBrowser(this.platformId)) return false;
    const ua = navigator.userAgent ?? '';
    const isIOS = /iP(hone|ad|od)/.test(ua);
    const isIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    const isAndroid = /Android/.test(ua);
    return isIOS || isIPadOS || isAndroid;
  }

  protected onLoad(): void {
    this.loading.set(false);
    this.centerScroll();
  }

  protected zoomIn(): void {
    this.zoom.update((z) => Math.min(ZOOM_MAX, +(z + ZOOM_STEP).toFixed(2)));
    this.centerScroll();
  }

  protected zoomOut(): void {
    this.zoom.update((z) => Math.max(ZOOM_MIN, +(z - ZOOM_STEP).toFixed(2)));
    this.centerScroll();
  }

  protected zoomReset(): void {
    this.zoom.set(1);
    this.centerScroll();
  }

  /**
   * Centraliza a posição do scroll horizontal. Com `justify-content: safe center`
   * o conteúdo que transborda é alinhado à esquerda (para não cortar nada); aqui
   * reposicionamos o scroll no centro para a visão inicial ficar no meio da página.
   * Aguarda dois frames para o reflow do iframe (mudança de largura) concluir.
   */
  private centerScroll(): void {
    const el = this.scrollEl()?.nativeElement;
    if (!el) return;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) / 2);
      });
    });
  }

  protected async toggleFullscreen(): Promise<void> {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await this.viewer().nativeElement.requestFullscreen();
    }
  }

  @HostListener('document:fullscreenchange')
  protected onFullscreenChange(): void {
    this.isFullscreen.set(!!document.fullscreenElement);
  }

  @HostListener('document:keydown.escape')
  protected async onEscape(): Promise<void> {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    }
  }
}
