import type { Meta, StoryObj } from '@storybook/angular';
import { AnelNotaComponent } from './anel-nota.component';

const meta: Meta<AnelNotaComponent> = {
  title: 'Shared/AnelNota',
  component: AnelNotaComponent,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<AnelNotaComponent>;

export const NotaAlta: Story = { args: { valor: 84 } };
export const NotaMedia: Story = { args: { valor: 62 } };
export const NotaBaixa: Story = { args: { valor: 38 } };
export const SemNota: Story = { args: { valor: null } };
export const Nivel: Story = { args: { valor: 62, texto: 'Nv 4', marca: true } };
export const Grande: Story = { args: { valor: 68, tamanho: 168 } };
export const Pequeno: Story = { args: { valor: 45, tamanho: 52 } };
