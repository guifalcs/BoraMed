import type { Meta, StoryObj } from '@storybook/angular';
import { provideRouter } from '@angular/router';
import { applicationConfig } from '@storybook/angular';
import { ConectarIaComponent } from './conectar-ia.component';

const meta: Meta<ConectarIaComponent> = {
  title: 'Dashboard/ConectarIa',
  component: ConectarIaComponent,
  decorators: [applicationConfig({ providers: [provideRouter([])] })],
  parameters: { layout: 'fullscreen' },
};

export default meta;
type Story = StoryObj<ConectarIaComponent>;

/** Dados mockados no próprio componente (Etapa 2): duas conexões e 36 de 200 usos. */
export const Default: Story = {};
