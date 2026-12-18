import type { Meta, StoryObj } from '@storybook/angular';
import { MaterialCardComponent } from './material-card.component';
import type { MaterialCategoria } from '../../../core/models/material';

const categoriaBase: MaterialCategoria = {
  id: '1',
  slug: 'resumos-apg',
  titulo: 'Resumos APG',
  descricao: 'Materiais de estudo de temas tratados nas APGs.',
  icone: 'BookOpen',
  gradiente: 'linear-gradient(145deg, #1E40AF 0%, #2451D8 48%, #6427D9 100%)',
  ordem: 0,
  ativo: true,
  criado_em: '2026-06-27T00:00:00Z',
};

const meta: Meta<MaterialCardComponent> = {
  title: 'Materiais/MaterialCard',
  component: MaterialCardComponent,
  tags: ['autodocs'],
  args: {
    categoria: categoriaBase,
    total: 59,
    porPeriodo: [
      { periodo: 1, total: 31 },
      { periodo: 2, total: 28 },
    ],
    largo: false,
  },
};

export default meta;
type Story = StoryObj<MaterialCardComponent>;

export const Default: Story = {};

export const Largo: Story = { args: { largo: true } };

export const SemDescricao: Story = {
  args: { categoria: { ...categoriaBase, descricao: null } },
};

export const GradienteVerde: Story = {
  args: {
    categoria: {
      ...categoriaBase,
      titulo: 'Guias de laboratório',
      descricao: 'Roteiros de lâminas e peças.',
      gradiente: 'linear-gradient(145deg, #0f766e 0%, #0d9488 50%, #2563eb 100%)',
    },
    total: 12,
    porPeriodo: [{ periodo: 1, total: 12 }],
  },
};
