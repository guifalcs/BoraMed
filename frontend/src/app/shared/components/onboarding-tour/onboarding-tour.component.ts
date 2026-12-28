import { ChangeDetectionStrategy, Component, HostListener, computed, input, output } from '@angular/core';
import { type LucideIconData } from 'lucide-angular';
import { BmSimulados as Target, ArrowLeft, ArrowRight, Shuffle, TrendingUp } from '../../icons/bm-icons';
import { BmAurora, BmCadernoErros, BmCompetitivo, BmFlashcards, BmGabaritos, BmHistorico, BmInicio, BmMateriais, BmNotas, BmSimulados } from '../../icons/bm-icons';
import { UiIconComponent } from '../ui/icon/ui-icon.component';
import { ModalDirective } from '../../directives/modal.directive';
import type { IOnboardingFlow, IOnboardingStep } from '../../../core/models/onboarding.types';
import type { NivelAcesso } from '../../../core/models/subscription.types';

interface IPasso {
  id: string;
  rotulo?: string;
  titulo: string;
  descricao: string;
  cta: string;
  /** requer: 'avancado' = só o Avançado tem; 'pago' = qualquer plano pago; 'montar' = grátis monta 1, Essencial não monta. */
  itens: readonly { icon: LucideIconData; titulo: string; descricao: string; requer?: 'avancado' | 'pago' | 'montar' }[];
}

// Os itens usam o nome e o ícone do menu, para a pessoa reconhecer depois onde fica cada coisa.
const PASSOS: readonly IPasso[] = [
  {
    id: 'welcome',
    titulo: 'Boas-vindas',
    descricao: 'Em um minuto você conhece tudo o que tem aqui.',
    cta: 'Conhecer o BoraMed',
    itens: [
      { icon: Target, titulo: 'Treine', descricao: 'Simulados no modelo da prova.' },
      { icon: BmMateriais, titulo: 'Estude', descricao: 'Materiais, flashcards e seus erros.' },
      { icon: TrendingUp, titulo: 'Acompanhe', descricao: 'Suas notas e sua evolução.' },
    ],
  },
  {
    id: 'treinar',
    rotulo: 'Treine',
    titulo: 'Simulados no modelo da prova',
    descricao: 'Questões autorais, com correção comentada.',
    cta: 'Avançar',
    itens: [
      { icon: BmSimulados, titulo: 'Simulados', descricao: 'Treinos nacionais no modelo das avaliações: N1, N2 e TPI.' },
      { icon: Shuffle, titulo: 'Montar simulado', descricao: 'Você escolhe os temas e a quantidade de questões.', requer: 'montar' },
      { icon: BmCompetitivo, titulo: 'Competitivo', descricao: 'Desafio do dia, XP e ranking.' },
    ],
  },
  {
    id: 'estudar',
    rotulo: 'Estude',
    titulo: 'Material para revisar',
    descricao: 'O conteúdo do seu período, pronto para estudar.',
    cta: 'Avançar',
    itens: [
      { icon: BmAurora, titulo: 'Aurora', descricao: 'Converse e tire dúvidas da matéria e dos seus erros.', requer: 'pago' },
      { icon: BmMateriais, titulo: 'Materiais', descricao: 'Resumos ilustrados, organizados por período.', requer: 'avancado' },
      { icon: BmFlashcards, titulo: 'Flashcards', descricao: 'Decks prontos e os que você criar.', requer: 'avancado' },
      { icon: BmCadernoErros, titulo: 'Caderno de Erros', descricao: 'As questões que você errou, para refazer.', requer: 'pago' },
    ],
  },
  {
    id: 'acompanhar',
    rotulo: 'Acompanhe',
    titulo: 'Saiba onde você está',
    descricao: 'Seu desempenho e suas notas em um só lugar.',
    cta: 'Começar pelos simulados',
    itens: [
      { icon: BmHistorico, titulo: 'Histórico', descricao: 'Notas, tentativas e temas mais fracos.' },
      { icon: BmNotas, titulo: 'Minhas notas', descricao: 'Lance suas notas e veja quanto falta para os 70.' },
      { icon: BmGabaritos, titulo: 'Gabaritos', descricao: 'Gabaritos extraoficiais logo depois das provas.' },
    ],
  },
];

/** Apresentação da plataforma em 4 telas curtas: o que tem e onde fica. Sem mascote e sem tour pelos menus. */
@Component({
  selector: 'app-onboarding-tour',
  standalone: true,
  imports: [ModalDirective, UiIconComponent],
  templateUrl: './onboarding-tour.component.html',
  styleUrl: './onboarding-tour.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OnboardingTourComponent {
  flow = input.required<IOnboardingFlow>();
  activeStep = input<IOnboardingStep | null>(null);
  progressLabel = input('');
  canGoBack = input(false);
  isVisible = input(false);
  nome = input('');
  /** null = ainda desconhecido: nada aparece como pago (evita selo piscando para assinante). */
  nivel = input<NivelAcesso | null>(null);

  avancar = output<void>();
  voltar = output<void>();
  pular = output<void>();
  finalizar = output<void>();

  protected readonly backIcon = ArrowLeft;
  protected readonly nextIcon = ArrowRight;

  protected readonly conteudo = computed(() => {
    const passo = PASSOS.find((p) => p.id === this.activeStep()?.id);
    if (!passo) return null;
    const nivel = this.nivel();
    const selo = (requer?: 'avancado' | 'pago' | 'montar'): string | null => {
      if (!requer || nivel === null || nivel === 'avancado') return null;
      if (requer === 'avancado') return 'PRO';
      if (requer === 'pago') return nivel === 'gratuito' ? 'PRO' : null;
      return nivel === 'gratuito' ? '1 grátis' : 'PRO';
    };
    return { ...passo, itens: passo.itens.map((item) => ({ ...item, selo: selo(item.requer) })) };
  });
  protected readonly gratuito = computed(() => this.nivel() === 'gratuito');
  protected readonly indice = computed(() => this.flow().steps.findIndex((s) => s.id === this.activeStep()?.id));
  protected readonly ultimo = computed(() => this.indice() === this.flow().steps.length - 1);

  @HostListener('document:keydown.arrowright')
  protected onSetaDireita(): void {
    if (this.isVisible()) this.acaoPrincipal();
  }

  @HostListener('document:keydown.arrowleft')
  protected onSetaEsquerda(): void {
    if (this.isVisible() && this.canGoBack()) this.voltar.emit();
  }

  protected acaoPrincipal(): void {
    if (this.ultimo()) this.finalizar.emit();
    else this.avancar.emit();
  }
}
