import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { NgStyle } from '@angular/common';
import { LucideIconData } from 'lucide-angular';
import { Check, ChevronDown } from '../../../icons/bm-icons';
import { UiIconComponent } from '../icon/ui-icon.component';
import type { SelectOption } from '../select/ui-select.component';
import { posicaoDropdown } from '../select/ui-select-posicao';
import { RetomaSaidaDirective } from '../../../directives/retoma-saida.directive';

@Component({
  selector: 'app-ui-multiselect',
  standalone: true,
  imports: [RetomaSaidaDirective, UiIconComponent, NgStyle],
  templateUrl: './ui-multiselect.component.html',
  styleUrls: ['./ui-multiselect.component.css', '../select/ui-select-pilula.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UiMultiselectComponent {
  label = input.required<string>();
  name = input.required<string>();
  options = input.required<SelectOption[]>();
  values = input<(string | number)[]>([]);
  placeholder = input('Todos');
  error = input<string | null>(null);
  disabled = input(false);
  /** Filtro de lista: pílula compacta; vazia mostra o próprio rótulo ("Subtipo"). */
  pilula = input(false);

  valuesChange = output<(string | number)[]>();

  protected readonly chevronDownIcon: LucideIconData = ChevronDown;
  protected readonly checkIcon: LucideIconData = Check;
  protected readonly isOpen = signal(false);
  protected readonly dropdownStyles = signal<Record<string, string>>({});

  protected readonly triggerLabel = computed(() => {
    const selected = this.values();
    if (selected.length === 0) return null;
    if (selected.length === 1) {
      const opcao = this.options().find((o) => o.value === selected[0]);
      if (!opcao) return null;
      // Com grupo (ex: matéria por período), mantém o grupo visível no gatilho
      // fechado — senão "SOI" do 1º e do 4º período ficam indistinguíveis.
      return opcao.group ? `${opcao.label} · ${opcao.group}` : opcao.label;
    }
    return `${selected.length} selecionados`;
  });

  protected readonly textoPilula = computed(() =>
    this.values().length > 1
      ? `${this.label()} · ${this.values().length}`
      : (this.triggerLabel() ?? this.label()),
  );

  /** Agrupa opções consecutivas com o mesmo `group` sob um cabeçalho comum no dropdown. */
  protected readonly groupedOptions = computed(() => {
    const grupos: { group: string | null; options: SelectOption[] }[] = [];
    for (const opcao of this.options()) {
      const group = opcao.group ?? null;
      const ultimo = grupos[grupos.length - 1];
      if (ultimo && ultimo.group === group) {
        ultimo.options.push(opcao);
      } else {
        grupos.push({ group, options: [opcao] });
      }
    }
    return grupos;
  });

  constructor(private readonly el: ElementRef) {}

  @HostListener('window:scroll')
  @HostListener('window:resize')
  protected onViewportChange(): void {
    this.isOpen.set(false);
  }

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    if (!this.el.nativeElement.contains(event.target)) {
      this.isOpen.set(false);
    }
  }

  protected toggle(): void {
    if (this.disabled()) return;
    if (!this.isOpen()) {
      const trigger = (this.el.nativeElement as HTMLElement).querySelector(
        '.ui-select__trigger',
      ) as HTMLElement;
      this.dropdownStyles.set(posicaoDropdown(trigger.getBoundingClientRect(), this.pilula()));
    }
    this.isOpen.update((v) => !v);
  }

  protected isSelected(value: string | number): boolean {
    return this.values().includes(value);
  }

  protected toggleOption(value: string | number): void {
    const current = this.values();
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    this.valuesChange.emit(next);
  }

  protected handleKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.isOpen.update((v) => !v);
        break;
      case 'Escape':
        event.preventDefault();
        this.isOpen.set(false);
        break;
    }
  }
}
