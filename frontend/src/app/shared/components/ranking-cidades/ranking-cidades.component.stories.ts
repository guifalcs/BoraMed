import type { Meta, StoryObj } from '@storybook/angular';
import { applicationConfig } from '@storybook/angular';
import { provideRouter } from '@angular/router';
import { RankingCidadesComponent } from './ranking-cidades.component';
import type { RankingCidades } from '../../../core/models/gamificacao';

const ranking: RankingCidades['ranking'] = [
  ['abaetetuba_pa', 87.0],
  ['manacapuru_am', 56.2],
  ['ipatinga_mg', 52.2],
  ['maceio_al', 47.3],
  ['palmas_to', 46.1],
  ['porto_nacional_to', 41.1],
].map(([unidade, taxa_acerto]) => ({ unidade: String(unidade), taxa_acerto: Number(taxa_acerto) }));

const outras = [
  'jaboatao_pe', 'sao_joao_del_rei_mg', 'itabuna_ba', 'redencao_pa', 'teresina_pi', 'maraba_pa',
  'garanhuns_pe', 'salvador_ba', 'braganca_pa', 'cabedelo_pb', 'contagem_mg', 'guanambi_ba', 'parnaiba_pi',
];

const dados = (minha_unidade: string | null, r = ranking, o = outras): RankingCidades => ({
  total_cidades: r.length + o.length,
  minha_unidade,
  ranking: r,
  outras: o,
});

const meta: Meta<RankingCidadesComponent> = {
  title: 'Shared/RankingCidades',
  component: RankingCidadesComponent,
  tags: ['autodocs'],
  decorators: [applicationConfig({ providers: [provideRouter([])] })],
  args: { carregando: false, erro: null },
  render: (args) => ({
    props: args,
    template: `<div style="max-width:520px"><app-ranking-cidades [dados]="dados" [carregando]="carregando" [erro]="erro" /></div>`,
  }),
};

export default meta;
type Story = StoryObj<RankingCidadesComponent>;

export const Default: Story = { args: { dados: dados('palmas_to') } };
export const SuaCidadeForaDoRanking: Story = { args: { dados: dados('teresina_pi') } };
/** Sexta colocada: fora do top 5, aparece depois de "···" com a posição real. */
export const SuaCidadeFora6a: Story = { args: { dados: dados('porto_nacional_to') } };
export const SemCidadeNoPerfil: Story = { args: { dados: dados(null) } };
export const RankingVazio: Story = { args: { dados: dados('itabuna_ba', []) } };
export const Carregando: Story = { args: { dados: null, carregando: true } };
export const Erro: Story = { args: { dados: null, erro: 'Não foi possível carregar o ranking de cidades.' } };
