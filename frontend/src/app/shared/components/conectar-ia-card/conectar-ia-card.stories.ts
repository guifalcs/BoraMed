import type { Meta, StoryObj } from '@storybook/angular';
import { applicationConfig } from '@storybook/angular';
import { provideRouter } from '@angular/router';
import { ConectarIaCardComponent } from './conectar-ia-card.component';

const meta: Meta<ConectarIaCardComponent> = {
  title: 'Shared/ConectarIaCard',
  component: ConectarIaCardComponent,
  decorators: [applicationConfig({ providers: [provideRouter([])] })],
  // O cartão é vidro: precisa do campo da logo atrás, como na sidebar.
  render: (args) => ({
    props: args,
    template: `<div class="bm-campo" style="width:260px;padding:16px;border-radius:0"><app-conectar-ia-card [bloqueado]="bloqueado" /></div>`,
  }),
};

export default meta;
type Story = StoryObj<ConectarIaCardComponent>;

export const Liberado: Story = { args: { bloqueado: false } };
export const Bloqueado: Story = { args: { bloqueado: true } };
