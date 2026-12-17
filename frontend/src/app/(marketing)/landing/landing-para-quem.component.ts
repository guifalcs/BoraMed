import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { LandingVida } from './landing-vida.service';

interface Recurso {
  readonly nome: string;
  /** Último período em que o recurso já existe. */
  readonly ate: number;
  readonly faixa: string;
  /** O que dizer a quem está num período ainda sem o recurso. */
  readonly semIsso: string;
}

const CHAVE_PERIODO = 'bm-periodo';

/**
 * Faixa de períodos em que cada recurso já existe (docs/business-rules.md).
 * Ao mudar a cobertura de um recurso, é aqui que a landing fica sabendo.
 */
export const RECURSOS_POR_PERIODO: readonly Recurso[] = [
  { nome: 'Gabarito extraoficial no dia da prova', ate: 12, faixa: '1º ao 12º', semIsso: '' },
  {
    nome: 'Treinos no modelo das avaliações nacionais',
    ate: 8,
    faixa: '1º ao 8º',
    semIsso: 'Até o 8º',
  },
  { nome: 'Discursivas corrigidas pela Aurora', ate: 8, faixa: '1º ao 8º', semIsso: 'Até o 8º' },
  { nome: 'Simulados por tema e de laboratório', ate: 2, faixa: '1º e 2º', semIsso: 'Em produção' },
  {
    nome: 'Minhas notas: quanto falta em cada eixo',
    ate: 2,
    faixa: '1º e 2º',
    semIsso: 'Em breve',
  },
];

/** O que já está pronto para quem está no período `periodo`. */
export function recursosNoPeriodo(
  periodo: number,
): { nome: string; tem: boolean; rotulo: string }[] {
  return RECURSOS_POR_PERIODO.map((r) => {
    const tem = periodo <= r.ate;
    return { nome: r.nome, tem, rotulo: tem ? 'Pronto' : r.semIsso };
  });
}

/**
 * Para quem é: qualifica o visitante (aluno de medicina da rede Afya) e, ao
 * escolher o período, responde "o que tem para mim hoje". A escolha fica
 * guardada no navegador para a próxima visita.
 */
@Component({
  selector: 'app-landing-para-quem',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './landing-para-quem.component.html',
  host: { style: 'display: contents' },
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingParaQuemComponent {
  private readonly vida = inject(LandingVida);

  protected readonly periodos = Array.from({ length: 12 }, (_, i) => i + 1);
  protected readonly periodo = signal<number | null>(null);
  protected readonly linhas = computed(() => {
    const p = this.periodo();
    return p === null
      ? RECURSOS_POR_PERIODO.map((r) => ({ nome: r.nome, tem: null, rotulo: r.faixa }))
      : recursosNoPeriodo(p);
  });
  protected readonly prontos = computed(() => this.linhas().filter((l) => l.tem).length);

  constructor() {
    afterNextRender(() => {
      try {
        const salvo = Number(localStorage.getItem(CHAVE_PERIODO));
        if (Number.isInteger(salvo) && salvo >= 1 && salvo <= 12) this.periodo.set(salvo);
      } catch {
        // navegador sem armazenamento (modo privado restrito): segue sem lembrar
      }
    });
  }

  protected escolhe(p: number): void {
    this.periodo.set(p);
    this.vida.toc();
    try {
      localStorage.setItem(CHAVE_PERIODO, String(p));
    } catch {
      // idem: a escolha vale só para esta visita
    }
  }
}
