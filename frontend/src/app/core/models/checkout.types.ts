// Contratos do checkout embutido (Payment Brick + edges mp-processar-*).
// Os tipos do Brick cobrem apenas o que usamos — o SDK não publica tipos.

/** form_data entregue pelo Payment Brick no onSubmit (subset whitelisted). */
export interface BrickFormData {
  token?: string;
  payment_method_id?: string;
  issuer_id?: string | number;
  installments?: number;
  payer?: {
    email?: string;
    first_name?: string;
    last_name?: string;
    identification?: { type?: string; number?: string };
  };
}

export interface BrickSubmitData {
  selectedPaymentMethod: string;
  formData: BrickFormData;
}

/** Controller devolvido pelo bricks.create(); unmount() é obrigatório em SPA. */
export interface BrickController {
  unmount(): void;
}

export interface PixInfo {
  qr_code: string;
  qr_code_base64: string | null;
  ticket_url: string | null;
  expira_em: string | null;
}

export interface BoletoInfo {
  url: string;
  expira_em: string | null;
}

export interface ThreeDsInfo {
  external_resource_url: string;
  creq: string | null;
}

/** Resposta sanitizada da edge mp-processar-pagamento. */
export interface ProcessarPagamentoResponse {
  intencao_id: string;
  payment_id: string | null;
  status: string;
  status_detail: string | null;
  pix?: PixInfo;
  boleto?: BoletoInfo;
  three_ds?: ThreeDsInfo;
}

/** Resposta da edge mp-processar-assinatura. */
export interface ProcessarAssinaturaResponse {
  intencao_id: string;
  status: string;
  status_detail: string | null;
}

/** Resposta da edge mp-consultar-pagamento. */
export interface ConsultarPagamentoResponse {
  status: string;
  status_detail: string | null;
}

export type IntencaoStatus =
  | 'criada'
  | 'processando'
  | 'aprovada'
  | 'pendente'
  | 'recusada'
  | 'expirada'
  | 'cancelada';

/** Linha de pagamento_intencao lida via PostgREST (RLS: própria). */
export interface PagamentoIntencao {
  id: string;
  user_id: string;
  plano_id: string | null;
  tipo: 'acesso_unico' | 'assinatura';
  mp_payment_id: string | null;
  /** Página de pagamento do Asaas (assinatura mensal no cartão). */
  asaas_checkout_id: string | null;
  valor_centavos: number;
  desconto_centavos: number;
  cupom_id: string | null;
  metodo: string | null;
  parcelas: number | null;
  status: IntencaoStatus;
  status_detail: string | null;
  expira_em: string | null;
  criado_em: string;
}

/**
 * Retorno da RPC `validar_cupom` (usada só para exibir o preço com desconto; a
 * aplicação de verdade é reconferida na edge no momento do pagamento).
 */
export interface ValidarCupomResult {
  valido: boolean;
  motivo: string;
  cupom_id: string | null;
  valor_original_centavos: number | null;
  desconto_centavos: number | null;
  valor_final_centavos: number | null;
}

export type CheckoutErro =
  /** `status` = HTTP da edge (undefined em falha de rede) — a UI decide a saída (ex.: Pix após 429). */
  | { ok: false; error: string; status?: number };

export type ProcessarPagamentoResult =
  | ({ ok: true } & ProcessarPagamentoResponse)
  | CheckoutErro;

export type ProcessarAssinaturaResult =
  | ({ ok: true } & ProcessarAssinaturaResponse)
  | CheckoutErro;
