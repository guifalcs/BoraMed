import { computed, signal, type WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../environments/environment';
import type { NivelAcesso } from '../core/models/subscription.types';
import { AcessoService } from '../core/services/acesso.service';
import { AppNotificacaoService } from '../core/services/app-notification.service';
import { AuthService } from '../core/services/auth.service';
import { AvisoService } from '../core/services/aviso.service';
import { FocoModoService } from '../core/services/foco-modo.service';
import { GabaritoProvaService } from '../core/services/gabarito-prova.service';
import { NotificationService } from '../core/services/notification.service';
import { OnboardingService } from '../core/services/onboarding.service';
import { PaywallService } from '../core/services/paywall.service';
import { PesquisaService } from '../core/services/pesquisa.service';
import { ProfileService } from '../core/services/profile.service';
import { SubscriptionService } from '../core/services/subscription.service';
import { TentativaService } from '../core/services/tentativa.service';
import { DashboardComponent } from './dashboard.component';

interface ItemMenu {
  route: string;
  bloqueado: boolean;
  cartaoNaSidebar?: boolean;
}
interface Internos {
  navItens: () => ItemMenu[];
  cartaoIa: () => ItemMenu | null;
  nivel: WritableSignal<NivelAcesso | null>;
  abrirPaywall: (item: ItemMenu) => void;
}

const ROTA_IA = '/dashboard/conectar-ia';

describe('DashboardComponent: item "Conecte sua IA" (flag mcpAluno)', () => {
  let papel: WritableSignal<string | null>;
  let paywallAbrir: ReturnType<typeof vi.fn>;

  // Só a lógica de menu (computed): sem detectChanges, o template e os filhos nem são renderizados.
  function criar(): Internos {
    return TestBed.createComponent(DashboardComponent).componentInstance as unknown as Internos;
  }

  beforeEach(async () => {
    environment.mcpAluno = false;
    papel = signal<string | null>('aluno');
    paywallAbrir = vi.fn();
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { user: signal(null), impersonando: signal(null) } },
        { provide: ProfileService, useValue: { profile: computed(() => (papel() ? { papel: papel() } : null)) } },
        { provide: SubscriptionService, useValue: { statusAcesso: signal(null) } },
        { provide: TentativaService, useValue: { tentativaAtiva: signal(null) } },
        { provide: PaywallService, useValue: { abrir: paywallAbrir } },
        { provide: NotificationService, useValue: {} },
        { provide: OnboardingService, useValue: {} },
        { provide: AvisoService, useValue: {} },
        { provide: PesquisaService, useValue: {} },
        { provide: AppNotificacaoService, useValue: {} },
        { provide: FocoModoService, useValue: {} },
        { provide: GabaritoProvaService, useValue: {} },
        { provide: AcessoService, useValue: {} },
      ],
    }).compileComponents();
  });

  it('com a flag desligada, aluno não vê o item', () => {
    const d = criar();

    expect(d.navItens().some((i) => i.route === ROTA_IA)).toBe(false);
    expect(d.cartaoIa()).toBeNull();
  });

  it('com a flag desligada, admin vê o item', () => {
    papel.set('admin');
    const d = criar();

    expect(d.cartaoIa()?.route).toBe(ROTA_IA);
  });

  it('com a flag desligada, super_admin vê o item', () => {
    papel.set('super_admin');

    expect(criar().cartaoIa()?.route).toBe(ROTA_IA);
  });

  it('com a flag ligada, aluno vê o item como cartão da sidebar', () => {
    environment.mcpAluno = true;
    const d = criar();

    expect(d.cartaoIa()).toMatchObject({ route: ROTA_IA, cartaoNaSidebar: true });
  });

  it('enquanto o nível é desconhecido, o cartão não aparece bloqueado (sem flash de cadeado)', () => {
    environment.mcpAluno = true;

    expect(criar().cartaoIa()?.bloqueado).toBe(false);
  });

  it.each<[NivelAcesso, boolean]>([
    ['gratuito', true],
    ['essencial', true],
    ['avancado', false],
  ])('nível %s: bloqueado = %s', (nivel, bloqueado) => {
    environment.mcpAluno = true;
    const d = criar();
    d.nivel.set(nivel);

    expect(d.cartaoIa()?.bloqueado).toBe(bloqueado);
  });

  it('clicar no cartão bloqueado abre o paywall do recurso', () => {
    environment.mcpAluno = true;
    const d = criar();
    d.nivel.set('essencial');

    d.abrirPaywall(d.cartaoIa()!);

    expect(paywallAbrir).toHaveBeenCalledTimes(1);
    expect(paywallAbrir).toHaveBeenCalledWith('conectar-ia');
  });
});
