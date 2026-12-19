import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { UiCoroaPodioComponent } from '../ui/coroa-podio/ui-coroa-podio.component';
import { UiMantoReiComponent } from '../ui/coroa-podio/ui-manto-rei.component';
import { FACULDADE_UNIDADE_LABELS, type FaculdadeUnidade } from '../../../core/models/faculdade-unidade';
import type { RankingCidades } from '../../../core/models/gamificacao';

interface LinhaCidade {
  unidade: string;
  nome: string;
  uf: string;
  posicao: number;
  /** Taxa de acerto arredondada para exibir ("87%") e largura da barra (0-100, absoluta). */
  pct: number;
  minha: boolean;
}

interface Chip {
  unidade: string;
  nome: string;
  uf: string;
  minha: boolean;
}

const TOP = 5;
const MAX_CHIPS = 12;
const fmt = new Intl.NumberFormat('pt-BR');

/** "Ipatinga (MG)" -> { nome: 'Ipatinga', uf: 'MG' }; sem parênteses, uf vazia. */
function separarNome(unidade: string): { nome: string; uf: string } {
  const label = FACULDADE_UNIDADE_LABELS[unidade as FaculdadeUnidade] ?? unidade;
  const m = /^(.*?)\s*\(([A-Z]{2})\)$/.exec(label);
  return m ? { nome: m[1], uf: m[2] } : { nome: label, uf: '' };
}

@Component({
  selector: 'app-ranking-cidades',
  standalone: true,
  imports: [RouterLink, NgTemplateOutlet, UiCoroaPodioComponent, UiMantoReiComponent],
  templateUrl: './ranking-cidades.component.html',
  styleUrl: './ranking-cidades.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RankingCidadesComponent {
  readonly dados = input<RankingCidades | null>(null);
  readonly carregando = input(false);
  readonly erro = input<string | null>(null);
  readonly tentarDeNovo = output<void>();

  protected readonly esqueleto = [1, 2, 3, 4, 5];

  protected readonly total = computed(() => this.dados()?.total_cidades ?? 0);
  protected readonly rotuloTotal = computed(() => (this.total() === 1 ? 'cidade' : 'cidades'));

  /** Cidades qualificadas, na ordem do servidor (maior taxa primeiro), com a posição real. */
  private readonly classificacao = computed<LinhaCidade[]>(() => {
    const dados = this.dados();
    if (!dados) return [];
    return dados.ranking.map((c, i) => ({
      unidade: c.unidade,
      ...separarNome(c.unidade),
      posicao: i + 1,
      pct: Math.min(100, Math.max(0, Math.round(c.taxa_acerto))),
      minha: c.unidade === dados.minha_unidade,
    }));
  });

  protected readonly temRanking = computed(() => this.classificacao().length > 0);
  protected readonly top = computed(() => this.classificacao().slice(0, TOP));
  /** Cidade do aluno quando ela está no ranking mas fora do top: aparece depois de "···". */
  protected readonly minhaFora = computed(() => this.classificacao().slice(TOP).find((c) => c.minha) ?? null);

  private readonly todasOutras = computed<Chip[]>(() => {
    const dados = this.dados();
    return (dados?.outras ?? []).map((unidade) => ({
      unidade,
      ...separarNome(unidade),
      minha: unidade === dados?.minha_unidade,
    }));
  });
  /** A cidade do aluno nunca fica escondida atrás do "Mais N". */
  protected readonly chips = computed(() => this.todasOutras().filter((c, i) => i < MAX_CHIPS || c.minha));
  protected readonly maisChips = computed(() => this.todasOutras().length - this.chips().length);

  protected readonly rodape = computed(() => {
    const dados = this.dados();
    if (!dados) return null;
    if (!dados.minha_unidade) return { tipo: 'sem-cidade' as const, nome: '', pct: 0 };
    const minha = this.classificacao().find((c) => c.minha);
    return {
      tipo: minha ? ('qualificada' as const) : ('nao-qualificada' as const),
      nome: minha?.nome ?? separarNome(dados.minha_unidade).nome,
      pct: minha?.pct ?? 0,
    };
  });

  protected readonly formatar = (n: number): string => fmt.format(n);

  /** Mesmo anel metálico do pódio do ranking de pessoas. */
  protected anelClass(posicao: number): string {
    return ['', 'ring-2 ring-amber-400', 'ring-2 ring-slate-300', 'ring-2 ring-orange-300'][posicao] ?? '';
  }
}
