import type { Meta, StoryObj } from '@storybook/angular';
import { AuroraBolhaComponent } from './aurora-bolha.component';

const meta: Meta<AuroraBolhaComponent> = {
  title: 'Shared/AuroraBolha',
  component: AuroraBolhaComponent,
  argTypes: { estado: { control: 'inline-radio', options: ['parada', 'lendo', 'nota'] } },
  render: (args) => ({ props: args, template: `<app-aurora-bolha [estado]="estado" [segue]="segue" style="--s: 64px" />` }),
};
export default meta;

type Story = StoryObj<AuroraBolhaComponent>;

export const Parada: Story = { args: { estado: 'parada', segue: true } };
export const Lendo: Story = { args: { estado: 'lendo', segue: false } };
export const Nota: Story = { args: { estado: 'nota', segue: false } };
