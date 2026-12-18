import type { Meta, StoryObj } from '@storybook/angular';
import { provideRouter } from '@angular/router';
import { applicationConfig } from '@storybook/angular';
import type { OAuthGrant } from '@supabase/supabase-js';
import { ConectarIaComponent } from './conectar-ia.component';
import { McpAlunoService } from '../../core/services/mcp-aluno.service';

const grant = (id: string, name: string, diasAtras: number) =>
  ({
    client: { id, name },
    scopes: [],
    granted_at: new Date(Date.now() - diasAtras * 86_400_000).toISOString(),
  }) as unknown as OAuthGrant;

const servico = (impl: Partial<McpAlunoService>) => ({ provide: McpAlunoService, useValue: impl });
const nunca = () => new Promise<never>(() => undefined);

const meta: Meta<ConectarIaComponent> = {
  title: 'Dashboard/ConectarIa',
  component: ConectarIaComponent,
  parameters: { layout: 'fullscreen' },
};

export default meta;
type Story = StoryObj<ConectarIaComponent>;

export const Default: Story = {
  decorators: [
    applicationConfig({
      providers: [
        provideRouter([]),
        servico({
          usoHoje: async () => ({ usado: 36, limite: 200 }),
          listarConexoes: async () => [grant('1', 'Claude', 2), grant('2', 'ChatGPT', 0)],
        }),
      ],
    }),
  ],
};

export const SemConexoes: Story = {
  decorators: [
    applicationConfig({
      providers: [
        provideRouter([]),
        servico({ usoHoje: async () => ({ usado: 0, limite: 200 }), listarConexoes: async () => [] }),
      ],
    }),
  ],
};

export const Carregando: Story = {
  decorators: [
    applicationConfig({ providers: [provideRouter([]), servico({ usoHoje: nunca, listarConexoes: nunca })] }),
  ],
};

export const Erro: Story = {
  decorators: [
    applicationConfig({
      providers: [
        provideRouter([]),
        servico({
          usoHoje: async () => {
            throw new Error('falha');
          },
          listarConexoes: async () => {
            throw new Error('falha');
          },
        }),
      ],
    }),
  ],
};
