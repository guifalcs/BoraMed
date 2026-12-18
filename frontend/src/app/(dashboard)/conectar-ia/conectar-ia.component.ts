import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { BmConectarIa, Check, CircleCheck, Copy, EyeOff } from '../../shared/icons/bm-icons';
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

type Copiavel = 'url' | 'comando';

const URL_SERVIDOR = 'https://gakvktwtdunljojghpff.supabase.co/functions/v1/boramed-mcp-aluno';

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
  protected readonly comandoClaudeCode = `claude mcp add --transport http boramed ${URL_SERVIDOR}`;

  protected readonly iconeIa = BmConectarIa;

  /** Path da marca quando o nome do cliente OAuth contém uma IA conhecida; '' se não. */
  protected logo(nome: string): string {
    const n = nome.toLowerCase();
    return LOGOS_IA.find((l) => n.includes(l.nome.toLowerCase()))?.d ?? '';
  }
  protected readonly iconeCopiar = Copy;
  protected readonly iconeOk = Check;
  protected readonly iconePode = CircleCheck;
  protected readonly iconeNaoVe = EyeOff;

  protected readonly podeFazer: readonly string[] = [
    'Ver seu desempenho por tema',
    'Gerar simulados (você faz a prova aqui no BoraMed)',
    'Revisar com você os simulados que você já finalizou',
    'Criar decks de flashcards na sua conta',
    'Consultar suas notas e os gabaritos publicados',
  ];

  protected readonly naoVe: readonly string[] = [
    'O banco de questões e os gabaritos de questões que você ainda não respondeu',
    'Dados de outros alunos',
  ];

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

  protected readonly copiado = signal<Copiavel | null>(null);
  protected readonly conexaoParaRevogar = signal<ConexaoIa | null>(null);

  private timerCopiado: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timerCopiado));
  }

  protected async copiar(chave: Copiavel, texto: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      return; // Sem permissão da área de transferência: não finge que copiou.
    }
    this.copiado.set(chave);
    clearTimeout(this.timerCopiado);
    this.timerCopiado = setTimeout(() => this.copiado.set(null), 2000);
  }

  protected confirmarRevogacao(): void {
    const alvo = this.conexaoParaRevogar();
    if (alvo) this.conexoes.update((lista) => lista.filter((c) => c.id !== alvo.id));
    this.conexaoParaRevogar.set(null);
  }
}
