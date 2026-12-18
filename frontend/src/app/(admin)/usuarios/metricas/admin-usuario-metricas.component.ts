import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe, Location } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ClipboardList } from 'lucide-angular';
import { Acerto as Target, BmCompetitivo as Trophy, Clock, Flame, Zap } from '../../../shared/icons/bm-icons';
import {
  AdminService,
  AdminMetricasUsuario,
} from '../../../core/services/admin.service';
import {
  AdminUserSearchComponent,
  UsuarioBusca,
} from '../../../shared/components/admin-user-search/admin-user-search.component';
import {
  PeriodoFilterComponent,
  PeriodoSelecionado,
} from '../../../shared/components/periodo-filter/periodo-filter.component';
import {
  SerieDiariaChartComponent,
  PontoSerieDiaria,
} from '../../../shared/components/serie-diaria-chart/serie-diaria-chart.component';
import { KpiCardComponent } from '../../../shared/components/kpi-card/kpi-card.component';
import { AdminPaginationComponent } from '../../../shared/components/admin-pagination/admin-pagination.component';
import {
  assinaturaStatusLabel,
  formatarCentavos,
  pagamentoStatusLabel,
  papelLabel,
  tipoUsuarioLabel,
} from '../../../shared/utils/admin-labels.util';

const MODO_LABELS: Record<string, string> = {
  simulado: 'Simulado',
  estudo: 'Estudo',
  visualizar: 'Visualização',
};
const PAGE_SIZE = 20;

@Component({
  selector: 'app-admin-usuario-metricas',
  standalone: true,
  imports: [
    DatePipe,
    AdminUserSearchComponent,
    PeriodoFilterComponent,
    SerieDiariaChartComponent,
    KpiCardComponent,
    AdminPaginationComponent,
  ],
  templateUrl: './admin-usuario-metricas.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminUsuarioMetricasComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);

  protected readonly isLoading = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly metricas = signal<AdminMetricasUsuario | null>(null);
  protected readonly usuarioSelecionado = signal<UsuarioBusca | null>(null);
  protected readonly periodo = signal<PeriodoSelecionado | null>(null);
  protected readonly paginaAssinaturas = signal(0);
  protected readonly paginaPagamentos = signal(0);
  protected readonly assinaturasPagina = computed(() => {
    const inicio = this.paginaAssinaturas() * PAGE_SIZE;
    return (this.metricas()?.assinaturas_historico ?? []).slice(inicio, inicio + PAGE_SIZE);
  });
  protected readonly pagamentosPagina = computed(() => {
    const inicio = this.paginaPagamentos() * PAGE_SIZE;
    return (this.metricas()?.pagamentos ?? []).slice(inicio, inicio + PAGE_SIZE);
  });

  protected readonly iconTentativas = ClipboardList;
  protected readonly iconTaxa = Target;
  protected readonly iconTempo = Clock;
  protected readonly iconXp = Zap;
  protected readonly iconNivel = Trophy;
  protected readonly iconStreak = Flame;

  protected readonly serieTentativas = computed<PontoSerieDiaria[]>(() =>
    (this.metricas()?.serie_tentativas_por_dia ?? []).map((p) => ({
      dia: p.dia,
      valor: p.quantidade,
    })),
  );

  protected readonly serieXp = computed<PontoSerieDiaria[]>(() =>
    (this.metricas()?.serie_xp_por_dia ?? []).map((p) => ({
      dia: p.dia,
      valor: p.xp,
    })),
  );

  protected readonly porModo = computed(() => {
    const modos = this.metricas()?.tentativas.por_modo ?? {};
    return Object.entries(modos).map(([modo, qtd]) => ({
      label: MODO_LABELS[modo] ?? modo,
      qtd,
    }));
  });

  protected readonly porFormato = computed(() => {
    const formatos = this.metricas()?.tentativas.por_formato ?? {};
    return Object.entries(formatos).map(([formato, qtd]) => ({
      label: formato === 'outro' ? 'Outro' : formato,
      qtd,
    }));
  });

  ngOnInit(): void {
    const userId = this.route.snapshot.paramMap.get('id');
    if (userId) {
      // Deep-link: o nome/email vem junto com as métricas (campo perfil).
      this.usuarioSelecionado.set({ id: userId, email: '', nome_completo: null });
      void this.carregar();
    }
  }

  protected onUsuarioSelecionado(usuario: UsuarioBusca | null): void {
    this.usuarioSelecionado.set(usuario);
    this.metricas.set(null);
    this.erro.set(null);
    // Mantém a URL compartilhável sem navegação de rota: trocar de config de
    // rota recriaria o componente e dispararia um segundo fetch no ngOnInit.
    this.location.replaceState(
      usuario ? `/admin/usuarios/${usuario.id}/metricas` : '/admin/usuarios/metricas',
    );
    if (usuario) void this.carregar();
  }

  protected onPeriodoChange(periodo: PeriodoSelecionado): void {
    this.periodo.set(periodo);
    if (this.usuarioSelecionado()) void this.carregar();
  }

  protected async carregar(): Promise<void> {
    const usuario = this.usuarioSelecionado();
    if (!usuario) return;

    this.isLoading.set(true);
    this.erro.set(null);

    const periodo = this.periodo();
    const result = await this.adminService.getMetricasUsuario(
      usuario.id,
      periodo?.desde ?? null,
      periodo?.ate ?? null,
    );

    // Descarta respostas obsoletas: o admin pode ter trocado de usuário
    // enquanto a requisição estava em voo.
    if (this.usuarioSelecionado()?.id !== usuario.id) return;

    if (result.ok) {
      this.metricas.set(result.data);
      this.paginaAssinaturas.set(0);
      this.paginaPagamentos.set(0);
      // Sincroniza o seletor com o perfil retornado (preenche nome/email no
      // deep-link; no fluxo de busca os valores já são iguais e nada muda).
      this.usuarioSelecionado.set({
        id: result.data.perfil.id,
        email: result.data.perfil.email,
        nome_completo: result.data.perfil.nome_completo,
      });
    } else {
      this.metricas.set(null);
      this.erro.set(
        result.error.includes('user_not_found')
          ? 'Usuário não encontrado.'
          : 'Não foi possível carregar as métricas. Tente novamente.',
      );
    }
    this.isLoading.set(false);
  }

  protected mudarPaginaAssinaturas(pagina: number): void {
    const total = this.metricas()?.assinaturas_historico.length ?? 0;
    this.paginaAssinaturas.set(Math.max(0, Math.min(pagina, Math.max(0, Math.ceil(total / PAGE_SIZE) - 1))));
  }

  protected mudarPaginaPagamentos(pagina: number): void {
    const total = this.metricas()?.pagamentos.length ?? 0;
    this.paginaPagamentos.set(Math.max(0, Math.min(pagina, Math.max(0, Math.ceil(total / PAGE_SIZE) - 1))));
  }

  // ---- Formatação ----

  protected formatarTempo(segundos: number): string {
    if (segundos < 60) return `${segundos}s`;
    const h = Math.floor(segundos / 3600);
    const m = Math.floor((segundos % 3600) / 60);
    if (h === 0) return `${m}min`;
    return `${h}h ${m}min`;
  }

  protected readonly formatarCentavos = formatarCentavos;
  protected readonly assinaturaStatusLabel = assinaturaStatusLabel;
  protected readonly pagamentoStatusLabel = pagamentoStatusLabel;
  protected readonly papelLabel = papelLabel;
  protected readonly tipoUsuarioLabel = tipoUsuarioLabel;

  protected periodicidadeLabel(
    frequency: number | null,
    frequencyType: 'days' | 'months' | null,
  ): string {
    if (!frequency || !frequencyType) return '—';
    if (frequencyType === 'months') {
      if (frequency === 1) return 'Mensal';
      if (frequency === 12) return 'Anual';
      return `A cada ${frequency} meses`;
    }
    return frequency === 1 ? 'Diária' : `A cada ${frequency} dias`;
  }
}
