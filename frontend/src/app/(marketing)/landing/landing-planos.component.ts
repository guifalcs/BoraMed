import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  ViewEncapsulation,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChildren,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { environment } from '../../../environments/environment';
import { LandingVida } from './landing-vida.service';

export type PlanoLanding = 'gratis' | 'essencial' | 'avancado';
export type CicloLanding = 'mensal' | 'semestral';

interface Preco {
  /** Valor por mês, já formatado. */
  readonly valor: string;
  readonly obs: string;
  /** Preço mensal cheio, riscado, quando o ciclo dá desconto. */
  readonly de?: string;
}

const MENSAL = 'Assinatura no cartão: cancele quando quiser. No Pix, 1 mês avulso.';
const GRATIS: Preco = { valor: '0', obs: 'Sem cartão. Sem prazo para usar.' };

/**
 * Preços da vitrine (docs/business-rules.md). A cobrança de verdade vem do
 * backend no checkout; aqui é só o anúncio, e precisa acompanhar o que está lá.
 */
export const PRECOS_LANDING: Record<CicloLanding, Record<PlanoLanding, Preco>> = {
  mensal: {
    gratis: GRATIS,
    essencial: { valor: '23,90', obs: MENSAL },
    avancado: { valor: '69,90', obs: MENSAL },
  },
  semestral: {
    gratis: GRATIS,
    essencial: { valor: '13,90', obs: 'R$ 83,40 no semestre, em até 3x sem juros.', de: '23,90' },
    avancado: { valor: '49,90', obs: 'R$ 299,40 no semestre, em até 3x sem juros.', de: '69,90' },
  },
};

/** `true` = incluído, `false` = não incluído, texto = incluído com limite. */
type Celula = boolean | string;

interface Linha extends Record<PlanoLanding, Celula> {
  readonly nome: string;
  readonly detalhe?: string;
}

/** A regra de acesso de cada plano, como em docs/business-rules.md. */
const LINHAS: readonly Linha[] = [
  {
    nome: 'Treinos nacionais',
    detalhe: '1º ao 8º período',
    gratis: '2 treinos',
    essencial: 'Sem limite',
    avancado: 'Sem limite',
  },
  { nome: 'Gabaritos extraoficiais', gratis: true, essencial: true, avancado: true },
  {
    nome: 'Aurora corrige suas discursivas',
    gratis: 'Em 3 simulados',
    essencial: true,
    avancado: true,
  },
  {
    nome: 'Conversa com a Aurora',
    detalhe: 'Dúvidas da matéria, dos seus erros e das suas notas',
    gratis: false,
    essencial: true,
    avancado: 'Limite 3 vezes maior',
  },
  {
    nome: 'Histórico, competitivo e desafio diário',
    gratis: true,
    essencial: true,
    avancado: true,
  },
  { nome: 'Caderno de Erros', gratis: false, essencial: 'Dos treinos nacionais', avancado: true },
  { nome: 'Impressão em PDF', gratis: false, essencial: true, avancado: true },
  {
    nome: 'Montar simulados',
    detalhe: 'Por tema e de laboratório, até o 2º período',
    gratis: '1 simulado',
    essencial: false,
    avancado: 'Sem limite',
  },
  { nome: 'Materiais de estudo', gratis: false, essencial: false, avancado: true },
  {
    nome: 'Flashcards',
    detalhe: 'Decks do BoraMed, seus e da comunidade',
    gratis: false,
    essencial: false,
    avancado: true,
  },
  // Atrás da flag `environment.mcpAluno` até a abertura do recurso.
  ...(environment.mcpAluno
    ? [
        {
          nome: 'Conecte sua IA',
          detalhe: 'use o BoraMed no ChatGPT e no Claude',
          gratis: false,
          essencial: false,
          avancado: true,
        },
      ]
    : []),
];

const COLUNAS: readonly {
  readonly id: PlanoLanding;
  readonly nome: string;
  readonly sub: string;
  readonly cta: string;
}[] = [
  { id: 'gratis', nome: 'Grátis', sub: 'Para conhecer a plataforma', cta: 'Começar grátis' },
  {
    id: 'essencial',
    nome: 'Essencial',
    sub: 'Provas nacionais até o 8º período',
    cta: 'Assinar o Essencial',
  },
  { id: 'avancado', nome: 'Avançado', sub: 'Acesso completo', cta: 'Assinar o Avançado' },
];

/**
 * Planos: uma tabela só, com a regra de acesso real. O ciclo troca preço e
 * observação; no celular, as abas escolhem qual coluna aparece.
 */
@Component({
  selector: 'app-landing-planos',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './landing-planos.component.html',
  host: { style: 'display: contents' },
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingPlanosComponent {
  readonly cartaoViaAsaas = environment.assinaturaCartaoAsaas;
  private readonly vida = inject(LandingVida);
  private readonly injector = inject(Injector);
  private readonly valores = viewChildren<ElementRef<HTMLElement>>('valor');

  protected readonly colunas = COLUNAS;
  protected readonly linhas = LINHAS;
  protected readonly ciclo = signal<CicloLanding>('semestral');
  /** Coluna visível no celular. */
  protected readonly plano = signal<PlanoLanding>('avancado');
  protected readonly precos = computed(() => PRECOS_LANDING[this.ciclo()]);
  protected readonly indicePlano = computed(() => COLUNAS.findIndex((c) => c.id === this.plano()));

  protected mudaCiclo(ciclo: CicloLanding): void {
    if (ciclo === this.ciclo()) return;
    this.ciclo.set(ciclo);
    this.vida.toc();
    if (!this.vida.anima) return;
    // os preços novos sobem depois de o Angular trocar o texto
    afterNextRender(
      () =>
        this.valores().forEach((v) =>
          v.nativeElement.animate(
            { opacity: [0, 1], translate: ['0 10px', '0 0'] },
            { duration: 380, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
          ),
        ),
      { injector: this.injector },
    );
  }

  protected mudaPlano(plano: PlanoLanding): void {
    if (plano === this.plano()) return;
    this.plano.set(plano);
    this.vida.toc();
  }
}
