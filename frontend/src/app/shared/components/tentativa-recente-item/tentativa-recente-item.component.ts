import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ModoProva } from '../../../core/models/tentativa';

@Component({
  selector: 'app-tentativa-recente-item',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './tentativa-recente-item.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TentativaRecenteItemComponent {
  nomeProva = input.required<string>();
  dataIso = input.required<string>();
  nota = input<number | null>(null);
  tentativaId = input.required<string>();
  provaId = input.required<string>();
  modo = input<ModoProva | null>(null);
  linkState = input<Record<string, unknown> | undefined>(undefined);

  protected readonly dataRelativa = computed(() => {
    const d = new Date(this.dataIso());
    const diffDias = Math.floor((Date.now() - d.getTime()) / 86_400_000);
    if (diffDias === 0) return 'hoje';
    if (diffDias === 1) return 'ontem';
    if (diffDias < 7) return `há ${diffDias} dias`;
    const semanas = Math.floor(diffDias / 7);
    if (diffDias < 30) return `há ${semanas} semana${semanas > 1 ? 's' : ''}`;
    const meses = Math.floor(diffDias / 30);
    return `há ${meses} ${meses > 1 ? 'meses' : 'mês'}`;
  });

  // nota como número colorido, no mesmo código de cores dos cartões do Início
  protected readonly notaClass = computed(() => {
    const n = this.nota();
    if (n === null) return 'text-xs font-semibold text-[var(--color-text-muted)]';
    const cor = n >= 70 ? 'text-emerald-600' : n >= 50 ? 'text-amber-600' : 'text-red-600';
    return `font-display text-xl font-bold leading-none ${cor}`;
  });

  protected readonly notaLabel = computed(() => {
    const n = this.nota();
    return n === null ? 'Em andamento' : `${n}%`;
  });

  protected readonly modoLabel = computed(() => {
    switch (this.modo()) {
      case 'estudo':   return 'Estudo';
      case 'simulado': return 'Simulado';
      default:         return null;
    }
  });
}
