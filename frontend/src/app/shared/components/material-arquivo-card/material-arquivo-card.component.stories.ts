import { componentWrapperDecorator, type Meta, type StoryObj } from '@storybook/angular';
import { MaterialArquivoCardComponent } from './material-arquivo-card.component';
import type { MaterialArquivo } from '../../../core/models/material';

const arquivoBase: MaterialArquivo = {
  id: '1',
  categoria_id: 'c1',
  topico_id: null,
  titulo: 'APG 5 · Potencial de Ação, Condução Elétrica e Contração Cardíaca',
  descricao:
    'Das especializações do músculo cardíaco ao potencial de marca-passo, ao caminho do impulso e ao acoplamento excitação-contração',
  storage_path: 'resumos/apg-5.pdf',
  mime_type: 'application/pdf',
  tamanho_bytes: 828299,
  periodo: 1,
  ordem: 5,
  ativo: true,
  criado_em: '2026-12-16T00:00:00Z',
};

const meta: Meta<MaterialArquivoCardComponent> = {
  title: 'Materiais/MaterialArquivoCard',
  component: MaterialArquivoCardComponent,
  tags: ['autodocs'],
  args: { arquivo: arquivoBase },
  decorators: [componentWrapperDecorator((story) => `<div style="max-width:34rem">${story}</div>`)],
};

export default meta;
type Story = StoryObj<MaterialArquivoCardComponent>;

export const Default: Story = {};

export const ComCategoria: Story = { args: { categoria: 'Resumos APG' } };

export const SemNumero: Story = {
  args: { arquivo: { ...arquivoBase, titulo: 'Guia de lâminas do coração', descricao: null } },
};

export const NumeroDuplo: Story = {
  args: { arquivo: { ...arquivoBase, titulo: 'APG 29-30 · Anabolismo, Catabolismo e Metabolismo dos Carboidratos e das Proteínas' } },
};
