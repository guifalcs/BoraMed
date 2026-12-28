import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { PaywallService } from '../../../core/services/paywall.service';
import { SubscriptionService } from '../../../core/services/subscription.service';
import { AuroraBolhaComponent } from '../aurora-bolha/aurora-bolha.component';

/** Da questão respondida para o chat, já com ela aberta. No gratuito, abre o convite para assinar. */
@Component({
  selector: 'app-aurora-convite',
  standalone: true,
  imports: [AuroraBolhaComponent],
  template: `
    <div class="mt-4 flex flex-wrap items-center gap-3 border-t border-[var(--color-border)] pt-4">
      <p class="min-w-48 flex-1 text-sm text-[var(--color-text-muted)]">{{ texto() }}</p>
      <button
        type="button"
        class="bm-press inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--color-action)] px-5 text-sm font-semibold text-white sm:w-auto"
        (click)="conversar()"
      >
        <app-aurora-bolha aria-hidden="true" style="--s: 1.375rem; --m: #fff; --o: var(--color-action)" />
        Conversar com a Aurora
      </button>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuroraConviteComponent {
  readonly texto = input.required<string>();
  readonly tentativaRespostaId = input.required<string>();

  private readonly router = inject(Router);
  private readonly paywall = inject(PaywallService);
  private readonly assinatura = inject(SubscriptionService);

  protected conversar(): void {
    if (this.assinatura.isGratuito()) this.paywall.abrir('aurora');
    else void this.router.navigate(['/dashboard/aurora'], { queryParams: { questao: this.tentativaRespostaId() } });
  }
}
