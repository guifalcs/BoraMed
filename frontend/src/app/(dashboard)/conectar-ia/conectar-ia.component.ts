import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, PLATFORM_ID, computed, inject, signal, viewChild } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { BmConectarIa, Check, ChevronLeft, ChevronRight, Copy, EyeOff } from '../../shared/icons/bm-icons';
import { PageHeaderComponent, type Breadcrumb } from '../../shared/components/page-header/page-header.component';
import { UiConfirmDialogComponent } from '../../shared/components/ui/confirm-dialog/ui-confirm-dialog.component';
import { UiIconComponent } from '../../shared/components/ui/icon/ui-icon.component';
import { UiSegmentedToggleComponent, type SegmentedToggleOption } from '../../shared/components/ui/segmented-toggle/ui-segmented-toggle.component';
import { LOGOS_IA } from '../../shared/components/conectar-ia-card/conectar-ia-card.component';

interface ConexaoIa {
  id: string;
  nome: string;
  /** Texto já formatado ("Hoje", "Há 2 dias"). */
  quando: string;
}

type Ia = 'claude' | 'chatgpt';
type Aparelho = 'computador' | 'celular';

interface PassoTutorial {
  /** Relativo à raiz do site; o arquivo vive em `public/tutorial-ia/`. Sem arquivo, o slide mostra um quadro neutro. */
  imagem: string;
  legenda: string;
  alt: string;
}

/** Monta os passos de um tutorial; a imagem segue o padrão `{ia}-{aparelho}-{N}.webp`. */
function passos(ia: Ia, aparelho: Aparelho, itens: readonly { legenda: string; alt: string }[]): PassoTutorial[] {
  return itens.map((p, i) => ({ imagem: `tutorial-ia/${ia}-${aparelho}-${i + 1}.webp`, ...p }));
}

// Legendas iniciais, a refinar quando as capturas de tela reais entrarem.
const PASSOS_TUTORIAL: Record<`${Ia}-${Aparelho}`, PassoTutorial[]> = {
  'claude-computador': passos('claude', 'computador', [
    { legenda: 'Abra o claude.ai e entre na sua conta.', alt: 'Página inicial do claude.ai' },
    { legenda: 'Vá em Configurações e depois em Conectores.', alt: 'Configurações do Claude com a opção Conectores' },
    { legenda: 'Clique em Adicionar conector personalizado.', alt: 'Botão Adicionar conector personalizado' },
    { legenda: 'Cole o endereço do servidor que você copiou acima.', alt: 'Campo de endereço do conector preenchido' },
    { legenda: 'Clique em Conectar.', alt: 'Botão Conectar do conector' },
    { legenda: 'Entre no BoraMed e autorize o acesso.', alt: 'Tela de autorização do BoraMed' },
  ]),
  'claude-celular': passos('claude', 'celular', [
    { legenda: 'Abra o claude.ai no navegador do celular e entre na sua conta.', alt: 'Página inicial do claude.ai no celular' },
    { legenda: 'Vá em Configurações e depois em Conectores.', alt: 'Configurações do Claude com a opção Conectores' },
    { legenda: 'Toque em Adicionar conector personalizado.', alt: 'Botão Adicionar conector personalizado' },
    { legenda: 'Cole o endereço do servidor que você copiou acima.', alt: 'Campo de endereço do conector preenchido' },
    { legenda: 'Toque em Conectar.', alt: 'Botão Conectar do conector' },
    { legenda: 'Entre no BoraMed e autorize o acesso.', alt: 'Tela de autorização do BoraMed' },
  ]),
  'chatgpt-computador': passos('chatgpt', 'computador', [
    { legenda: 'Abra o chatgpt.com e clique em Plugins, no menu da esquerda.', alt: 'Menu lateral do ChatGPT com Plugins destacado' },
    { legenda: 'Clique em Adicionar e depois em Adicionar servidor MCP personalizado.', alt: 'Menu Adicionar aberto com a opção Adicionar servidor MCP personalizado' },
    { legenda: 'Dê o nome BoraMed e cole o endereço do servidor. A autenticação fica em OAuth.', alt: 'Formulário preenchido com o nome BoraMed e o endereço do servidor' },
    { legenda: 'Marque Entendo e quero continuar e clique em Criar como plugin.', alt: 'Caixa Entendo e quero continuar e botão Criar como plugin' },
    { legenda: 'Entre no BoraMed e autorize o acesso.', alt: 'Tela de autorização do BoraMed' },
    { legenda: 'Pronto: num chat novo, pergunte "Onde estou mais fraco?".', alt: 'Chat do ChatGPT usando o BoraMed' },
  ]),
  'chatgpt-celular': passos('chatgpt', 'celular', [
    { legenda: 'Abra o ChatGPT e vá em Configurações.', alt: 'Menu de configurações do ChatGPT no celular' },
    { legenda: 'Entre em Aplicativos e conectores.', alt: 'Opção Aplicativos e conectores' },
    { legenda: 'Abra Configurações avançadas e ative o Modo desenvolvedor.', alt: 'Chave do Modo desenvolvedor ligada' },
    { legenda: 'Toque em Criar conector.', alt: 'Botão Criar conector' },
    { legenda: 'Cole o endereço do servidor e escolha a autenticação OAuth.', alt: 'Formulário do conector com autenticação OAuth' },
    { legenda: 'Entre no BoraMed e autorize o acesso.', alt: 'Tela de autorização do BoraMed' },
  ]),
};

interface Beneficio {
  titulo: string;
  /** O que a pessoa digita no chat (aparece entre aspas). */
  exemplo: string;
  resultado: string;
}

const BENEFICIOS: readonly Beneficio[] = [
  { titulo: 'Descubra seus pontos fracos', exemplo: 'Onde estou mais fraco?', resultado: 'A IA lê seu desempenho por tema e monta um plano de estudo.' },
  { titulo: 'Simulado sob medida', exemplo: 'Monta um simulado de 20 questões de cardiologia', resultado: 'O simulado aparece pronto aqui no BoraMed.' },
  { titulo: 'Revisão com quem explica', exemplo: 'Revisa comigo o simulado de ontem', resultado: 'Explica cada questão que você errou.' },
  { titulo: 'Flashcards em segundos', exemplo: 'Transforma esse resumo em flashcards', resultado: 'O deck aparece nos seus Flashcards.' },
  { titulo: 'Conta de notas sem planilha', exemplo: 'Quanto eu preciso tirar na N2?', resultado: 'Consulta suas notas e os gabaritos publicados.' },
];


const URL_SERVIDOR = 'https://gakvktwtdunljojghpff.supabase.co/functions/v1/boramed-mcp-aluno';

@Component({
  selector: 'app-conectar-ia',
  standalone: true,
  imports: [PageHeaderComponent, UiConfirmDialogComponent, UiIconComponent, UiSegmentedToggleComponent],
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
  protected readonly iconeAnterior = ChevronLeft;
  protected readonly iconeProximo = ChevronRight;
  protected readonly logosHero = LOGOS_IA;
  protected readonly iconeNaoVe = EyeOff;

  protected readonly beneficios = BENEFICIOS;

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

  protected readonly opcoesIa: SegmentedToggleOption[] = [
    { value: 'claude', label: 'Claude' },
    { value: 'chatgpt', label: 'ChatGPT' },
  ];
  protected readonly opcoesAparelho: SegmentedToggleOption[] = [
    { value: 'computador', label: 'Computador' },
    { value: 'celular', label: 'Celular' },
  ];

  protected readonly ia = signal<Ia>('claude');
  protected readonly aparelho = signal<Aparelho>('computador');
  protected readonly passos = computed(() => PASSOS_TUTORIAL[`${this.ia()}-${this.aparelho()}`]);
  protected readonly passoAtual = signal(0);
  /** Imagens que não carregaram (ainda não existem): o slide vira um quadro neutro. */
  protected readonly imagensAusentes = signal<ReadonlySet<string>>(new Set());

  private readonly trilho = viewChild<ElementRef<HTMLElement>>('trilho');
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  protected readonly copiado = signal(false);
  protected readonly conexaoParaRevogar = signal<ConexaoIa | null>(null);

  private timerCopiado: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timerCopiado));
  }

  protected async copiarUrl(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.urlServidor);
    } catch {
      return; // Sem permissão da área de transferência: não finge que copiou.
    }
    this.copiado.set(true);
    clearTimeout(this.timerCopiado);
    this.timerCopiado = setTimeout(() => this.copiado.set(false), 2000);
  }

  protected escolherIa(valor: string): void {
    this.ia.set(valor as Ia);
    this.voltarAoInicio();
  }

  protected escolherAparelho(valor: string): void {
    this.aparelho.set(valor as Aparelho);
    this.voltarAoInicio();
  }

  private voltarAoInicio(): void {
    this.passoAtual.set(0);
    this.trilho()?.nativeElement.scrollTo({ left: 0, behavior: 'auto' });
  }

  /** Posição do trilho em passos: o snap alinha cada slide à borda, então round() basta. */
  protected aoRolar(): void {
    const el = this.trilho()?.nativeElement;
    if (!el || el.clientWidth === 0) return;
    const ultimo = this.passos().length - 1;
    this.passoAtual.set(Math.max(0, Math.min(ultimo, Math.round(el.scrollLeft / el.clientWidth))));
  }

  protected irPara(indice: number): void {
    const el = this.trilho()?.nativeElement;
    if (!el || !this.isBrowser) return;
    const alvo = Math.max(0, Math.min(this.passos().length - 1, indice));
    const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: alvo * el.clientWidth, behavior: reduzido ? 'auto' : 'smooth' });
  }

  protected marcarImagemAusente(src: string): void {
    this.imagensAusentes.update((atual) => new Set(atual).add(src));
  }

  protected confirmarRevogacao(): void {
    const alvo = this.conexaoParaRevogar();
    if (alvo) this.conexoes.update((lista) => lista.filter((c) => c.id !== alvo.id));
    this.conexaoParaRevogar.set(null);
  }
}
