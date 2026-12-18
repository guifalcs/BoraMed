import type { Meta, StoryObj } from '@storybook/angular';
import { OnboardingTourComponent } from './onboarding-tour.component';
import type { IOnboardingFlow } from '../../../core/models/onboarding.types';

const flow: IOnboardingFlow = {
  key: 'dashboard_intro',
  version: 1,
  titulo: 'Boas-vindas ao BoraMed',
  steps: [{ id: 'welcome' }, { id: 'treinar' }, { id: 'estudar' }, { id: 'acompanhar' }],
};

const meta: Meta<OnboardingTourComponent> = {
  title: 'Shared/OnboardingTour',
  component: OnboardingTourComponent,
  tags: ['autodocs'],
  args: { flow, isVisible: true, nome: 'Marina', progressLabel: '1 de 4' },
};

export default meta;
type Story = StoryObj<OnboardingTourComponent>;

export const BoasVindas: Story = { args: { activeStep: flow.steps[0] } };
export const Treinar: Story = { args: { activeStep: flow.steps[1], canGoBack: true, progressLabel: '2 de 4' } };
export const Estudar: Story = { args: { activeStep: flow.steps[2], canGoBack: true, progressLabel: '3 de 4' } };
export const Acompanhar: Story = { args: { activeStep: flow.steps[3], canGoBack: true, progressLabel: '4 de 4' } };
