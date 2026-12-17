import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { RetomaSaidaDirective } from './retoma-saida.directive';

@Component({
  imports: [RetomaSaidaDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div>
    <div class="bm-modal bm-modal-sai" style="opacity: 0.4"><div class="bm-sheet-card" style="translate: 0px 120px"></div></div>
    @if (aberto()) {
      <div class="bm-modal"><div class="bm-sheet-card"></div></div>
    }
  </div>`,
})
class HostComponent {
  readonly aberto = signal(false);
}

describe('RetomaSaidaDirective', () => {
  it('o painel novo nasce com os valores do que está saindo, e o velho some', () => {
    const f = TestBed.createComponent(HostComponent);
    f.detectChanges();
    const velho = f.nativeElement.querySelector('.bm-modal-sai') as HTMLElement;
    expect(velho.style.visibility).toBe('');

    f.componentInstance.aberto.set(true);
    f.detectChanges();
    const novo = f.nativeElement.querySelector('.bm-modal:not(.bm-modal-sai)') as HTMLElement;
    expect(novo.style.opacity).toBe('0.4');
    expect((novo.querySelector('.bm-sheet-card') as HTMLElement).style.translate).toBe('0px 120px');
    expect(velho.style.visibility).toBe('hidden');
  });
});
