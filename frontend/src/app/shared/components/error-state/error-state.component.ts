import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideIconData } from 'lucide-angular';
import { UiIconComponent } from '../ui/icon/ui-icon.component';
import { UiButtonComponent } from '../ui/button/ui-button.component';

export interface ErrorStateAcao {
  label: string;
  variant: 'primary' | 'secondary';
  tipo: string;
}

@Component({
  selector: 'app-error-state',
  standalone: true,
  imports: [UiIconComponent, UiButtonComponent],
  templateUrl: './error-state.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorStateComponent {
  codigo = input<string | null>(null);
  titulo = input.required<string>();
  mensagem = input.required<string>();
  detalhe = input<string | null>(null);
  icone = input<LucideIconData | null>(null);
  acoes = input<ErrorStateAcao[]>([]);

  acaoClick = output<string>();
}
