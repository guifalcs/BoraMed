import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { LifeBuoy } from 'lucide-angular';
import { X } from '../../icons/bm-icons';
import { UiIconComponent } from '../ui/icon/ui-icon.component';
import { SuportePainelComponent } from './suporte-painel.component';

@Component({
  selector: 'app-suporte-widget',
  standalone: true,
  imports: [UiIconComponent, SuportePainelComponent],
  templateUrl: './suporte-widget.component.html',
  styleUrl: './suporte-widget.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'aberto.set(false)' },
})
export class SuporteWidgetComponent {
  protected readonly aberto = signal(false);
  protected readonly iconLifeBuoy = LifeBuoy;
  protected readonly iconX = X;
}
