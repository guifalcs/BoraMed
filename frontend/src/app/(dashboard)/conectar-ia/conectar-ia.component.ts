import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { BmConectarIa, Check, Copy, BmSimulados, GraduationCap, TrendingUp } from '../../shared/icons/bm-icons';
import { PageHeaderComponent, type Breadcrumb } from '../../shared/components/page-header/page-header.component';
import { UiConfirmDialogComponent } from '../../shared/components/ui/confirm-dialog/ui-confirm-dialog.component';
import { UiIconComponent } from '../../shared/components/ui/icon/ui-icon.component';
import { LOGOS_IA } from '../../shared/components/conectar-ia-card/conectar-ia-card.component';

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

const BENEFICIOS: readonly Beneficio[] = [
  { icone: BmSimulados, titulo: 'Faça simulados pelo chat', texto: 'Peça o tema e a quantidade: o simulado fica pronto no BoraMed.' },
  { icone: GraduationCap, titulo: 'Estude a fundo', texto: 'A IA revisa com você cada questão que você errou.' },
  { icone: TrendingUp, titulo: 'Saiba onde focar', texto: 'Ela lê seu desempenho e suas notas e monta seu plano.' },
];


const URL_SERVIDOR = 'https://gakvktwtdunljojghpff.supabase.co/functions/v1/boramed-mcp-aluno';

/** A própria IA ensina o caminho: os menus dela mudam com frequência, então o pedido manda conferir a ajuda oficial. */
const PEDIDO_IA = `Quero conectar o BoraMed a você. Me ensine, passo a passo e de forma simples, a adicionar um conector personalizado (servidor MCP remoto) com este endereço:

${URL_SERVIDOR}

A autenticação é OAuth: no fim eu entro na minha conta do BoraMed e autorizo. Antes de responder, confira na sua central de ajuda oficial como é a tela atual, porque os menus mudam com frequência.`;

@Component({
  selector: 'app-conectar-ia',
  standalone: true,
  imports: [PageHeaderComponent, UiConfirmDialogComponent, UiIconComponent],
  templateUrl: './conectar-ia.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConectarIaComponent {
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

  // mock: trocar na integração (Etapa 4)
  protected readonly usoHoje = signal(36);
  // mock: trocar na integração (Etapa 4)
  protected readonly limiteDiario = 200;
  // mock: trocar na integração (Etapa 4)
  protected readonly conexoes = signal<ConexaoIa[]>([
    { id: 'mock-claude', nome: 'Claude', quando: 'Há 2 dias' },
    { id: 'mock-chatgpt', nome: 'ChatGPT', quando: 'Hoje' },
  ]);

  protected readonly percentualUso = computed(() =>
    Math.min(100, Math.round((this.usoHoje() / this.limiteDiario) * 100)),
  );

  protected readonly pedidoIa = PEDIDO_IA;

  protected readonly copiado = signal<'url' | 'pedido' | null>(null);
  protected readonly conexaoParaRevogar = signal<ConexaoIa | null>(null);

  private timerCopiado: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timerCopiado));
  }

  protected async copiar(qual: 'url' | 'pedido'): Promise<void> {
    try {
      await navigator.clipboard.writeText(qual === 'url' ? this.urlServidor : this.pedidoIa);
    } catch {
      return; // Sem permissão da área de transferência: não finge que copiou.
    }
    this.copiado.set(qual);
    clearTimeout(this.timerCopiado);
    this.timerCopiado = setTimeout(() => this.copiado.set(null), 2000);
  }

  protected confirmarRevogacao(): void {
    const alvo = this.conexaoParaRevogar();
    if (alvo) this.conexoes.update((lista) => lista.filter((c) => c.id !== alvo.id));
    this.conexaoParaRevogar.set(null);
  }
}
