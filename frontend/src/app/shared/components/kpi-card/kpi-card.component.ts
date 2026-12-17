import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { LucideIconData } from 'lucide-angular';
import { UiIconComponent } from '../ui/icon/ui-icon.component';

export type KpiVariante = 'default' | 'success' | 'warning' | 'danger';

@Component({
  selector: 'app-kpi-card',
  standalone: true,
  imports: [UiIconComponent],
  templateUrl: './kpi-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KpiCardComponent {
  label = input.required<string>();
  valor = input.required<string>();
  sublabel = input<string | null>(null);
  icone = input.required<LucideIconData>();
  variante = input<KpiVariante>('default');
  sparkline = input<number[]>([]);

  protected readonly sparklinePath = computed(() => {
    const pts = this.sparkline()
      .filter((value) => Number.isFinite(value))
      .map((value) => Math.max(0, Math.min(100, value)));

    if (pts.length < 2) return null;

    const w = 80;
    const h = 24;
    const padding = 2;
    const innerW = w - padding * 2;
    const innerH = h - padding * 2;
    const step = innerW / (pts.length - 1);
    const coords = pts.map((v, i) => {
      const x = padding + i * step;
      const y = padding + ((100 - v) / 100) * innerH;
      return `${x},${y}`;
    });

    return { polyline: coords.join(' '), w, h };
  });

  protected readonly sparklineColor = computed(() => {
    const pts = this.sparkline();
    if (pts.length < 2) return '#6366f1';
    return pts[pts.length - 1] >= pts[0] ? '#10b981' : '#ef4444';
  });

  protected readonly acentoClass = computed(() => {
    switch (this.variante()) {
      case 'success': return 'bg-emerald-400';
      case 'warning': return 'bg-amber-400';
      case 'danger':  return 'bg-red-400';
      default:        return 'bg-[var(--color-primary-light)]';
    }
  });

  protected readonly iconeBgClass = computed(() => {
    switch (this.variante()) {
      case 'success': return 'bg-emerald-50 text-emerald-600';
      case 'warning': return 'bg-amber-50 text-amber-600';
      case 'danger':  return 'bg-red-50 text-red-600';
      default:        return 'bg-blue-50 text-blue-600';
    }
  });

  // Número cabe grande numa linha; texto (nome de tema) cortado em "Distúr…"
  // não dizia nada: vai menor, em até 2 linhas.
  protected readonly valorTamanhoClass = computed(() =>
    this.valor().length > 12
      ? 'line-clamp-2 break-words text-base leading-snug md:text-lg'
      : 'truncate text-2xl leading-none md:text-3xl',
  );

  protected readonly valorClass = computed(() => {
    switch (this.variante()) {
      case 'success': return 'text-emerald-600';
      case 'warning': return 'text-amber-600';
      case 'danger':  return 'text-red-600';
      default:        return 'text-[var(--color-primary)]';
    }
  });
}
