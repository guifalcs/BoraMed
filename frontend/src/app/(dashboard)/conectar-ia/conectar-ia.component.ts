import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { BmConectarIa, Check, Copy, BmSimulados, GraduationCap, TrendingUp } from '../../shared/icons/bm-icons';
import { PageHeaderComponent, type Breadcrumb } from '../../shared/components/page-header/page-header.component';
import { UiConfirmDialogComponent } from '../../shared/components/ui/confirm-dialog/ui-confirm-dialog.component';
import { UiIconComponent } from '../../shared/components/ui/icon/ui-icon.component';
import { LOGOS_IA } from '../../shared/components/conectar-ia-card/conectar-ia-card.component';
import { McpAlunoService } from '../../core/services/mcp-aluno.service';
import { NotificationService } from '../../core/services/notification.service';
import { environment } from '../../../environments/environment';
import { TutorialVideoComponent } from '../../shared/components/tutorial-video/tutorial-video.component';

interface ConexaoIa {
  id: string;
  nome: string;
  /** Texto já formatado ("Hoje", "Há 2 dias"). */
  quando: string;
}

interface Beneficio {
  icone: typeof BmSimulados;
  titulo: string;
  texto: string;
}

/** "Hoje", "Ontem", "Há N dias" por dia de calendário (não por blocos de 24h). */
export function quandoRelativo(iso: string, agora = new Date()): string {
  const dia = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const dias = Math.max(0, Math.round((dia(agora) - dia(new Date(iso))) / 86_400_000));
  if (dias === 0) return 'Hoje';
  if (dias === 1) return 'Ontem';
  return `Há ${dias} dias`;
}

const BENEFICIOS: readonly Beneficio[] = [
  { icone: BmSimulados, titulo: 'Faça simulados pelo chat', texto: 'Peça o tema e a quantidade: o simulado fica pronto no BoraMed.' },
  { icone: GraduationCap, titulo: 'Estude a fundo', texto: 'A IA revisa com você cada questão que você errou.' },
  { icone: TrendingUp, titulo: 'Saiba onde focar', texto: 'Ela lê seu desempenho e suas notas e monta seu plano.' },
];

const URL_SERVIDOR = environment.mcpAlunoUrl;

/** A própria IA ensina o caminho: os menus dela mudam com frequência, então o pedido manda conferir a ajuda oficial. */
const PEDIDO_IA = `Quero conectar o BoraMed a você. Me ensine, passo a passo e de forma simples, a adicionar um conector personalizado (servidor MCP remoto) com este endereço:

${URL_SERVIDOR}

A autenticação é OAuth: no fim eu entro na minha conta do BoraMed e autorizo. Antes de responder, confira na sua central de ajuda oficial como é a tela atual, porque os menus mudam com frequência.`;

@Component({
  selector: 'app-conectar-ia',
  standalone: true,
  imports: [TutorialVideoComponent, PageHeaderComponent, UiConfirmDialogComponent, UiIconComponent],
  templateUrl: './conectar-ia.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConectarIaComponent implements OnInit {
  private readonly mcp = inject(McpAlunoService);
  private readonly toast = inject(NotificationService);

  protected readonly breadcrumbs: Breadcrumb[] = [
    { label: 'Início', route: '/dashboard' },
    { label: 'Conecte sua IA' },
  ];

  protected readonly urlServidor = URL_SERVIDOR;

  protected readonly iconeIa = BmConectarIa;

  /** Path da marca quando o nome do cliente OAuth contém uma IA conhecida; '' se não. */
  protected logo(nome: string): string {
    const n = nome.toLowerCase();
    return LOGOS_IA.find((l) => n.includes(l.nome.toLowerCase()))?.d ?? '';
  }
  protected readonly iconeCopiar = Copy;
  protected readonly iconeOk = Check;
  protected readonly logosHero = LOGOS_IA;

  protected readonly beneficios = BENEFICIOS;

  /** `null` enquanto carrega (a tela mostra esqueleto na altura final). */
  protected readonly usoHoje = signal<number | null>(null);
  protected readonly limiteDiario = signal(0);
  protected readonly conexoes = signal<ConexaoIa[] | null>(null);
  protected readonly erroUso = signal(false);
  protected readonly erroConexoes = signal(false);
  protected readonly revogando = signal(false);

  protected readonly percentualUso = computed(() => {
    const limite = this.limiteDiario();
    return limite > 0 ? Math.min(100, Math.round(((this.usoHoje() ?? 0) / limite) * 100)) : 0;
  });

  protected readonly pedidoIa = PEDIDO_IA;

  protected readonly copiado = signal<'url' | 'pedido' | null>(null);
  /** Texto da região de status (leitor de tela); vazio quando nada foi copiado. */
  protected readonly avisoCopia = computed(() => {
    const qual = this.copiado();
    return qual === 'pedido' ? 'Pedido copiado' : qual === 'url' ? 'Endereço copiado' : '';
  });
  protected readonly conexaoParaRevogar = signal<ConexaoIa | null>(null);

  private timerCopiado: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timerCopiado));
  }

  ngOnInit(): void {
    // Independentes: falha de uma metade não derruba a outra.
    void this.carregarUso();
    void this.carregarConexoes();
  }

  protected async carregarUso(): Promise<void> {
    this.erroUso.set(false);
    try {
      const uso = await this.mcp.usoHoje();
      this.limiteDiario.set(uso.limite);
      this.usoHoje.set(uso.usado);
    } catch {
      this.erroUso.set(true);
    }
  }

  protected async carregarConexoes(): Promise<void> {
    this.erroConexoes.set(false);
    try {
      const grants = await this.mcp.listarConexoes();
      this.conexoes.set(
        grants.map((g) => ({ id: g.client.id, nome: g.client.name, quando: quandoRelativo(g.granted_at) })),
      );
    } catch {
      this.erroConexoes.set(true);
    }
  }

  protected async copiar(qual: 'url' | 'pedido'): Promise<void> {
    try {
      await navigator.clipboard.writeText(qual === 'url' ? this.urlServidor : this.pedidoIa);
    } catch {
      // Sem API ou sem permissão da área de transferência: não finge que copiou.
      this.toast.error('Não deu para copiar. Selecione o texto e copie manualmente.');
      return;
    }
    this.copiado.set(qual);
    clearTimeout(this.timerCopiado);
    this.timerCopiado = setTimeout(() => this.copiado.set(null), 2000);
  }

  protected async confirmarRevogacao(): Promise<void> {
    const alvo = this.conexaoParaRevogar();
    this.conexaoParaRevogar.set(null);
    if (!alvo || this.revogando()) return;
    this.revogando.set(true);
    try {
      await this.mcp.revogar(alvo.id);
      this.conexoes.update((lista) => lista?.filter((c) => c.id !== alvo.id) ?? lista);
      this.toast.success(`Acesso do ${alvo.nome} revogado.`);
    } catch {
      this.toast.error('Não foi possível revogar o acesso. Tente novamente.');
    } finally {
      this.revogando.set(false);
    }
  }
}
