import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { PaywallService } from '../../../core/services/paywall.service';
import { SubscriptionService } from '../../../core/services/subscription.service';
import { AuroraConviteComponent } from './aurora-convite.component';

describe('AuroraConviteComponent', () => {
  function clicar(gratuito: boolean) {
    const abrir = vi.fn(), navigate = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: { navigate } },
        { provide: PaywallService, useValue: { abrir } },
        { provide: SubscriptionService, useValue: { isGratuito: signal(gratuito) } },
      ],
    });
    const fixture = TestBed.createComponent(AuroraConviteComponent);
    fixture.componentRef.setInput('texto', 'Ficou alguma dúvida?');
    fixture.componentRef.setInput('tentativaRespostaId', 'tr1');
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement).querySelector('button')!.click();
    return { abrir, navigate };
  }

  it('assinante vai para o chat com a questão', () => {
    const { abrir, navigate } = clicar(false);
    expect(navigate).toHaveBeenCalledWith(['/dashboard/aurora'], { queryParams: { questao: 'tr1' } });
    expect(abrir).not.toHaveBeenCalled();
  });

  it('gratuito vê o convite para assinar', () => {
    const { abrir, navigate } = clicar(true);
    expect(abrir).toHaveBeenCalledWith('aurora');
    expect(navigate).not.toHaveBeenCalled();
  });
});
