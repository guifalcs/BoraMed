import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MercadoPagoSdkService } from '../../core/services/mercado-pago-sdk.service';
import type { BrickController, ThreeDsInfo } from '../../core/models/checkout.types';

// Challenge 3DS via Status Screen Brick: o brick renderiza o iframe do banco
// emissor (externalResourceURL + creq) e acompanha a conclusão. O polling do
// resultado é do componente pai (tela de status).

const CONTAINER_ID = 'status-screen-brick-container';

@Component({
  selector: 'app-tres-ds-challenge',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (carregando()) {
      <div class="space-y-3 p-4" data-testid="tres-ds-skeleton">
        <div class="h-10 animate-pulse rounded-lg bg-gray-100"></div>
        <div class="h-64 animate-pulse rounded-lg bg-gray-100"></div>
      </div>
    }
    <!-- Em falha o Brick desenha um erro genérico próprio: some com ele e o
         pai mostra as saídas (Pix / tentar de novo). -->
    <div [id]="containerId" [hidden]="falha()"></div>
  `,
})
export class TresDsChallengeComponent implements OnInit, OnDestroy {
  paymentId = input.required<string>();
  threeDs = input.required<ThreeDsInfo>();

  private readonly sdk = inject(MercadoPagoSdkService);
  readonly containerId = CONTAINER_ID;
  readonly carregando = signal(true);
  /** O challenge não abriu: o pai oferece Pix / nova tentativa. */
  readonly falhou = output<void>();
  readonly falha = signal(false);

  private brick: BrickController | null = null;

  async ngOnInit(): Promise<void> {
    try {
      this.brick = await this.sdk.createStatusScreenBrick(this.containerId, {
        initialization: {
          paymentId: this.paymentId(),
          additionalInfo: {
            externalResourceURL: this.threeDs().external_resource_url,
            creq: this.threeDs().creq,
          },
        },
        callbacks: {
          onReady: () => this.carregando.set(false),
          onError: (err: { message?: string }) => {
            console.error('Status Screen Brick error:', err?.message);
            this.aoFalhar();
          },
        },
      });
    } catch {
      this.aoFalhar();
    }
  }

  private aoFalhar(): void {
    this.carregando.set(false);
    this.falha.set(true);
    this.falhou.emit();
  }

  ngOnDestroy(): void {
    this.brick?.unmount();
    this.brick = null;
  }
}
