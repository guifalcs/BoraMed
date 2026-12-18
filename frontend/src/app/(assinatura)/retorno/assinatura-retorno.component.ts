import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { CheckoutService } from '../../core/services/checkout.service';
import { PENDING_PREAPPROVAL_KEY, SubscriptionService } from '../../core/services/subscription.service';

// Landing do back_url do Mercado Pago. A confirmação do pagamento chega pelo
// webhook (assíncrono): cartão em segundos; Pix em minutos; boleto pode levar
// dias. Fazemos polling curto e, se não confirmar a tempo, explicamos e
// oferecemos uma verificação manual — o acesso é liberado de qualquer forma
// quando o webhook aprovar.
@Component({
  selector: 'app-assinatura-retorno',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-svh items-center justify-center bg-gray-50 px-4">
      <div class="max-w-md text-center">
        @if (estado() === 'processando') {
          <div class="mx-auto mb-6 h-12 w-12 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600"></div>
          <h1 class="text-xl font-bold text-gray-900">Confirmando seu pagamento…</h1>
          <p class="mt-2 text-gray-600">Isso costuma levar só alguns segundos.</p>
        } @else if (estado() === 'ok') {
          <h1 class="text-xl font-bold text-green-700">Assinatura ativada!</h1>
          <p class="mt-2 text-gray-600">Redirecionando para o painel…</p>
        } @else if (estado() === 'rejeitado') {
          <h1 class="text-xl font-bold text-gray-900">Pagamento não aprovado</h1>
          <p class="mt-2 text-gray-600">
            O pagamento não foi concluído e <b>nada foi cobrado</b>. Isso costuma acontecer por
            dados do cartão, limite ou recusa do banco. Você pode tentar de novo com outro
            cartão ou método.
          </p>
          <div class="mt-6 flex flex-col items-center gap-3">
            <button
              type="button"
              (click)="irParaPlanos()"
              class="rounded-xl bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700"
            >
              Tentar novamente
            </button>
            <button
              type="button"
              (click)="irParaInicio()"
              class="text-sm font-medium text-gray-500 hover:text-gray-700"
            >
              Voltar ao início
            </button>
          </div>
        } @else {
          <h1 class="text-xl font-bold text-gray-900">Ainda não recebemos a confirmação</h1>
          <p class="mt-2 text-gray-600">
            No <b>cartão</b> a confirmação costuma levar segundos, mas às vezes o banco demora
            alguns minutos. O acesso é liberado <b>sozinho</b> assim que o pagamento for
            confirmado. Você não precisa pagar de novo.
          </p>
          @if (aindaNao()) {
            <p class="mt-3 text-sm font-medium text-amber-700" role="status">
              Ainda não confirmado. Tente de novo em 1 minuto.
            </p>
          }
          <div class="mt-6 flex flex-col items-center gap-3">
            <button
              type="button"
              (click)="verificarNovamente()"
              [disabled]="verificando()"
              class="rounded-xl bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {{ verificando() ? 'Verificando…' : 'Já paguei, verificar de novo' }}
            </button>
            <button
              type="button"
              (click)="irParaInicio()"
              class="text-sm font-medium text-gray-500 hover:text-gray-700"
            >
              Ir para o painel
            </button>
          </div>
        }
      </div>
    </div>
  `,
})
export class AssinaturaRetornoComponent implements OnInit, OnDestroy {
  private readonly subscription = inject(SubscriptionService);
  private readonly checkout = inject(CheckoutService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly estado = signal<'processando' | 'ok' | 'timeout' | 'rejeitado'>('processando');
  readonly verificando = signal(false);
  /** "Verificar de novo" rodou e nada mudou: sem isso o clique parecia não fazer nada. */
  readonly aindaNao = signal(false);
  private timer: ReturnType<typeof setTimeout> | null = null;
  private tentativas = 0;
  private readonly maxTentativas = 12;

  async ngOnInit(): Promise<void> {
    if (!this.isBrowser) return;

    // O Mercado Pago devolve o preapproval_id na back_url após a assinatura recorrente.
    const preapprovalId = this.route.snapshot.queryParamMap.get('preapproval_id');

    await this.auth.initialize();
    if (!this.auth.isAuthenticated()) {
      // Sessão ausente (ex.: voltou do MP em outra janela). Guarda o id e manda
      // logar; o subscription.guard retoma o vínculo após o login.
      if (preapprovalId) sessionStorage.setItem(PENDING_PREAPPROVAL_KEY, preapprovalId);
      this.router.navigate(['/login']);
      return;
    }

    if (preapprovalId) {
      await this.subscription.vincular(preapprovalId);
    }

    // O Mercado Pago sinaliza recusa/abandono na back_url (status / collection_status).
    // Antes de declarar recusa, confirma uma vez no servidor — o webhook pode ter
    // aprovado mesmo assim (corrida). Só então mostra o estado de recusa.
    const statusMp =
      this.route.snapshot.queryParamMap.get('status') ??
      this.route.snapshot.queryParamMap.get('collection_status');
    if (statusMp === 'rejected' || statusMp === 'failure' || statusMp === 'cancelled') {
      if (!(await this.confirmou())) this.estado.set('rejeitado');
      return;
    }

    this.poll();
  }

  ngOnDestroy(): void {
    if (this.timer) clearTimeout(this.timer);
  }

  private async poll(): Promise<void> {
    if (await this.confirmou()) return;
    if (await this.recusadoNoAsaas()) {
      this.estado.set('rejeitado');
      return;
    }
    this.tentativas++;
    if (this.tentativas >= this.maxTentativas) {
      this.estado.set('timeout');
      return;
    }
    this.timer = setTimeout(() => this.poll(), 2000);
  }

  /** Uma verificação; se confirmado, marca ok e redireciona. Retorna se confirmou. */
  private async confirmou(): Promise<boolean> {
    const ativa = await this.subscription.temAssinaturaAtivaServidor();
    if (ativa) {
      await this.subscription.carregarAssinatura();
      this.estado.set('ok');
      this.timer = setTimeout(() => this.router.navigate(['/dashboard']), 1500);
    }
    return ativa;
  }

  /**
   * O Asaas volta sem parâmetros: a recusa só aparece na intenção (gravada pelo
   * aviso dele). Só vale para a tentativa de agora, não para uma recusa antiga.
   */
  private async recusadoNoAsaas(): Promise<boolean> {
    const i = await this.checkout.ultimaIntencaoRecente();
    return (
      !!i?.asaas_checkout_id &&
      i.status === 'recusada' &&
      Date.now() - new Date(i.criado_em).getTime() < 2 * 60 * 60 * 1000
    );
  }

  async verificarNovamente(): Promise<void> {
    this.verificando.set(true);
    this.aindaNao.set(false);
    if (!(await this.confirmou())) {
      if (await this.recusadoNoAsaas()) this.estado.set('rejeitado');
      else this.aindaNao.set(true);
    }
    this.verificando.set(false);
  }

  irParaInicio(): void {
    this.router.navigate(['/dashboard']);
  }

  irParaPlanos(): void {
    this.router.navigate(['/planos']);
  }
}
