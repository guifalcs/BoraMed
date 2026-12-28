import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, computed, inject, input, viewChild } from '@angular/core';
import { Play, X } from '../../icons/bm-icons';
import { ModalService } from '../../../core/services/modal.service';
import { UiIconComponent } from '../ui/icon/ui-icon.component';
import { TUTORIAIS, TutorialId, arquivoTutorial } from './tutoriais';

/**
 * Link discreto "Como usar" no topo de um módulo; abre o tutorial em vídeo num `<dialog>` nativo
 * (camada de cima da página, Esc e foco de graça). O vídeo não baixa nada antes do clique
 * (`preload="none"`, capa só ao abrir) e começa com som no próprio clique: o Safari só libera
 * áudio se o `play()` sair do gesto, por isso o diálogo e o vídeo já estão no DOM, fechados.
 */
@Component({
  selector: 'app-tutorial-video',
  standalone: true,
  imports: [UiIconComponent],
  templateUrl: './tutorial-video.component.html',
  styleUrl: './tutorial-video.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TutorialVideoComponent implements OnDestroy {
  private readonly modais = inject(ModalService);

  readonly tutorial = input.required<TutorialId>();

  protected readonly info = computed(() => TUTORIAIS[this.tutorial()]);
  protected readonly webm = computed(() => arquivoTutorial(this.tutorial(), '1080.webm'));
  protected readonly mp4 = computed(() => arquivoTutorial(this.tutorial(), '1080.mp4'));

  protected readonly playIcon = Play;
  protected readonly xIcon = X;

  private readonly caixa = viewChild.required<ElementRef<HTMLDialogElement>>('caixa');
  private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>('video');

  protected abrir(): void {
    const video = this.video().nativeElement;
    if (!video.poster) video.poster = arquivoTutorial(this.tutorial(), 'capa.webp');
    // Safari/WebKit: vídeo criado por JS com preload="none" escolhe a fonte só no play(), suspende
    // pelo "none" e esquece o pedido de tocar (fica em "tocando" em 00:00). Liberar o carregamento
    // aqui, no clique, mantém o "nada baixa antes do clique".
    video.preload = 'auto';
    // Sem `appModal`: este diálogo vive no DOM e abre por método, não por `@if`.
    this.modais.abrir(this.caixa().nativeElement);
    this.caixa().nativeElement.showModal();
    // Sem permissão para tocar com som, o vídeo fica parado na capa com os controles à mostra.
    video.play()?.catch(() => undefined);
  }

  protected fechar(): void {
    this.caixa().nativeElement.close();
  }

  /** Fechou por qualquer caminho (X, Esc, fundo): o vídeo para onde estava. */
  protected aoFechar(): void {
    this.modais.fechar(this.caixa().nativeElement);
    this.video().nativeElement.pause();
  }

  ngOnDestroy(): void {
    this.modais.fechar(this.caixa().nativeElement);
  }

  protected clicarFundo(evento: MouseEvent): void {
    if (evento.target === this.caixa().nativeElement) this.fechar();
  }
}
