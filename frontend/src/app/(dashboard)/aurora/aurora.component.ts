import { DatePipe, NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  PLATFORM_ID,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ArrowUp, PanelLeft } from 'lucide-angular';
import type { CartaoAurora, ConversaAurora, EventoAurora, FonteAurora, MensagemAurora, QuestaoAurora, UsoAurora } from '../../core/models/aurora.types';
import { AuroraService, RecusaAurora } from '../../core/services/aurora.service';
import { PaywallService } from '../../core/services/paywall.service';
import { ProfileService } from '../../core/services/profile.service';
import { ditar, type Ditado } from '../../core/utils/ditado.util';
import { AuroraAvaliacaoComponent } from '../../shared/components/aurora-avaliacao/aurora-avaliacao.component';
import { AuroraBolhaComponent } from '../../shared/components/aurora-bolha/aurora-bolha.component';
import { UiConfirmDialogComponent } from '../../shared/components/ui/confirm-dialog/ui-confirm-dialog.component';
import { UiIconComponent } from '../../shared/components/ui/icon/ui-icon.component';
import { BmCadernoErros, BmFlashcards, BmHistorico, BmNotas, BmSimulados, ChevronDown, Lock, Mic, Plus, Search, Star, Trash2, X } from '../../shared/icons/bm-icons';
import { AuroraTextoComponent } from './aurora-texto.component';
import { grupoDaConversa } from './grupo-da-conversa.util';

const SEMANA_MS = 7 * 24 * 60 * 60 * 1000;

const ERROS: Record<string, string> = {
  rede: 'Sem conexão. Tente de novo.',
  teto: 'A Aurora está indisponível agora. Tente mais tarde.',
  desligada: 'A Aurora está indisponível agora. Tente mais tarde.',
  ocupada: 'A Aurora ainda está terminando a resposta anterior. Tente de novo.',
  conversa: 'Esta conversa não existe mais. Comece uma nova.',
  questao: 'Esta questão não está mais disponível.',
};

/** A resposta que está chegando. */
interface AoVivo {
  texto: string;
  status: string;
  /** Pesquisando na web: esconde o texto até as páginas chegarem ou a resposta seguir. */
  buscando: boolean;
  cartoes: CartaoAurora[];
  fontes: FonteAurora[];
}

/**
 * Chat da Aurora. A URL diz o que está aberto: `?conversa=` retoma, `?questao=` (tentativa_resposta) abre pela questão.
 * O que ela sabe, quanto pode gastar e o que é salvo fica na Edge Function `aurora-chat` (docs/aurora-chat.md).
 */
@Component({
  selector: 'app-aurora',
  standalone: true,
  imports: [DatePipe, NgTemplateOutlet, RouterLink, AuroraAvaliacaoComponent, AuroraBolhaComponent, AuroraTextoComponent, UiConfirmDialogComponent, UiIconComponent],
  templateUrl: './aurora.component.html',
  styleUrl: './aurora.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuroraComponent {
  private readonly aurora = inject(AuroraService);
  private readonly paywall = inject(PaywallService);
  private readonly profile = inject(ProfileService);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap);
  private readonly fluxo = viewChild<ElementRef<HTMLElement>>('fluxo');
  private readonly campo = viewChild<ElementRef<HTMLTextAreaElement>>('campo');
  private readonly painel = viewChild.required<ElementRef<HTMLElement>>('painel');

  protected readonly icones = { ArrowUp, BmFlashcards, BmSimulados, ChevronDown, Lock, Mic, PanelLeft, Plus, Search, Star, Trash2, X };

  protected readonly conversas = signal<ConversaAurora[]>([]);
  protected readonly conversaId = signal<string | null>(null);
  protected readonly questaoId = signal<string | null>(null);
  protected readonly questao = signal<QuestaoAurora | null>(null);
  protected readonly mensagens = signal<MensagemAurora[]>([]);
  protected readonly aoVivo = signal<AoVivo | null>(null);
  protected readonly uso = signal<UsoAurora | null>(null);
  protected readonly rascunho = signal('');
  protected readonly erro = signal('');
  protected readonly carregando = signal(false);
  protected readonly avaliando = signal(false);
  protected readonly apagando = signal(false);
  /** Voz desligada: a transcrição do navegador errava demais. Para religar: `this.isBrowser && podeDitar()`. */
  protected readonly temMicrofone: boolean = false;
  /** Ouvindo pelo microfone; `null` = desligado. */
  protected readonly ditado = signal<Ditado | null>(null);

  private parar: AbortController | null = null;
  /** Cada abertura invalida a anterior: quem clica rápido em duas conversas fica com a última. */
  private abertura = 0;

  protected readonly primeiroNome = computed(() => this.profile.profile()?.nome_completo?.trim().split(/\s+/)[0] ?? '');
  protected readonly essencial = computed(() => this.uso()?.nivel === 'essencial');
  protected readonly titulo = computed(() => {
    const q = this.questao();
    if (q) return q.formato === 'discursiva' ? 'Questão discursiva' : 'Questão de múltipla escolha';
    return this.conversas().find((c) => c.id === this.conversaId())?.titulo ?? 'Aurora';
  });
  /** Conversas com o rótulo do grupo só na primeira de cada um (Hoje, Ontem…). */
  protected readonly lista = computed(() => {
    let anterior = '';
    return this.conversas().map((c) => {
      const grupo = grupoDaConversa(new Date(c.atualizado_em), new Date());
      const rotulo = grupo === anterior ? '' : grupo;
      anterior = grupo;
      return { ...c, rotulo };
    });
  });
  protected readonly inicioDaSemana = computed(() => {
    const volta = this.uso()?.semana.volta;
    return volta ? new Date(Date.parse(volta) - SEMANA_MS).toISOString() : null;
  });

  protected readonly medidores = computed(() => {
    const uso = this.uso();
    if (!uso) return [];
    // Usou alguma coisa mostra pelo menos 1%; 100% só quando acabou de verdade.
    const pct = (n: number) => (n > 0 ? Math.max(1, Math.floor(n * 100)) : 0);
    return [
      { nome: 'Sessão de 5 horas', pct: pct(uso.sessao.usado), volta: uso.sessao.volta, semVolta: 'Começa na próxima mensagem' },
      { nome: 'Semana', pct: pct(uso.semana.usado), volta: null, semVolta: 'Renova na segunda' },
    ];
  });
  /** O que fecha o campo de mensagem, do mais demorado para o mais curto. */
  protected readonly bloqueio = computed<{ tipo: 'desligada' | 'semana' | 'sessao' | 'pausa'; volta: string | null } | null>(() => {
    const uso = this.uso();
    if (!uso) return null;
    if (!uso.ativo) return { tipo: 'desligada', volta: null };
    if (uso.semana.usado >= 1) return { tipo: 'semana', volta: uso.semana.volta };
    if (uso.sessao.usado >= 1) return { tipo: 'sessao', volta: uso.sessao.volta };
    return uso.pausa ? { tipo: 'pausa', volta: uso.pausa } : null;
  });
  protected readonly avisoDeUso = computed(() => {
    const maior = [...this.medidores()].sort((a, b) => b.pct - a.pct)[0];
    if (!maior || maior.pct < 80) return '';
    return `Você já usou ${maior.pct}% do limite ${maior.nome === 'Semana' ? 'da semana' : 'desta sessão'}`;
  });

  protected readonly ideias = computed(() => [
    { texto: 'Qual é o meu ponto mais fraco?', icone: BmHistorico },
    { texto: 'O que eu errei no último simulado?', icone: BmCadernoErros },
    { texto: 'Quanto falta para eu passar?', icone: BmNotas },
    { texto: this.essencial() ? 'O que eu reviso primeiro?' : 'Monta um treino do que eu mais erro', icone: BmSimulados },
  ]);
  protected readonly atalhos = computed(() => [
    ...(this.questao()?.formato === 'discursiva'
      ? ['O que faltou na minha resposta?', 'Me explica o mecanismo passo a passo']
      : ['Por que a que eu marquei está errada?', 'Como eu não erro mais isso?']),
    this.essencial() ? 'Me faz 3 perguntas sobre isso' : 'Transforma em flashcards',
  ]);

  constructor() {
    if (!this.isBrowser) return;
    void this.carregarUso();
    effect(() => {
      const p = this.params();
      untracked(() => void this.abrir(p?.get('conversa') ?? null, p?.get('questao') ?? null));
    });
    // O campo sumiu: sem ele não há botão para parar de ouvir.
    effect(() => {
      if (this.bloqueio()) untracked(() => this.ditado()?.cancelar());
    });
    // Sessão renovou ou a pausa acabou: o campo volta sozinho, sem recarregar.
    effect((limpar) => {
      const volta = this.bloqueio()?.volta;
      if (!volta) return;
      // Teto de um dia: setTimeout estoura com esperas de mais de 24 dias, e a aba reconsulta no caminho.
      const espera = Math.min(Math.max(Date.parse(volta) - Date.now(), 0) + 1000, 86_400_000);
      const t = setTimeout(() => void this.carregarUso(), espera);
      limpar(() => clearTimeout(t));
    });
    inject(DestroyRef).onDestroy(() => {
      this.parar?.abort();
      this.ditado()?.cancelar();
    });
  }

  private async carregarUso(): Promise<void> {
    // Sem o uso, o chat funciona: quem barra é o servidor.
    await this.aurora.uso().then((u) => this.uso.set(u), () => undefined);
  }

  private async carregarConversas(): Promise<void> {
    await this.aurora.conversas().then((c) => this.conversas.set(c), () => undefined);
  }

  private async abrir(conversaId: string | null, questaoId: string | null): Promise<void> {
    // A URL acabou de ganhar o id da conversa que já está na tela.
    if (conversaId && conversaId === this.conversaId()) return;
    const vez = ++this.abertura;
    this.parar?.abort(); // a resposta em curso termina e é salva no servidor
    this.ditado()?.cancelar();
    this.aoVivo.set(null);
    this.mensagens.set([]);
    this.questao.set(null);
    this.questaoId.set(questaoId);
    this.conversaId.set(conversaId);
    this.erro.set('');
    this.carregando.set(!!conversaId || !!questaoId);

    await this.carregarConversas();
    if (vez !== this.abertura) return;
    if (questaoId && !conversaId) {
      const ja = this.conversas().find((c) => c.tentativa_resposta_id === questaoId);
      if (ja) return void this.irPara(ja.id, true);
    }
    const daConversa = this.conversas().find((c) => c.id === conversaId)?.tentativa_resposta_id ?? questaoId;
    try {
      const [mensagens, questao] = await Promise.all([
        conversaId ? this.aurora.mensagens(conversaId) : [],
        // Prova apagada: a conversa abre sem o cartão da questão.
        daConversa ? this.aurora.questao(daConversa).catch((e) => (conversaId ? null : Promise.reject(e))) : null,
      ]);
      if (vez !== this.abertura) return;
      this.mensagens.set(mensagens);
      this.questao.set(questao);
      if (conversaId && !mensagens.length) this.erro.set(ERROS['conversa']);
    } catch {
      if (vez !== this.abertura) return;
      this.erro.set(questaoId ? ERROS['questao'] : ERROS['rede']);
      this.questaoId.set(null);
    }
    this.carregando.set(false);
    this.rolarParaOFim(true);
  }

  protected irPara(conversaId: string | null, replaceUrl = false): Promise<boolean> {
    this.fecharPainel();
    return this.router.navigate(['/dashboard/aurora'], { queryParams: conversaId ? { conversa: conversaId } : {}, replaceUrl });
  }

  protected async novaConversa(): Promise<void> {
    await this.irPara(null);
    this.focarCampo();
  }

  protected async apagarConversa(): Promise<void> {
    const id = this.conversaId();
    this.apagando.set(false);
    if (!id) return;
    try {
      await this.aurora.apagar(id);
      await this.irPara(null, true);
    } catch {
      this.erro.set('Não deu para apagar. Tente de novo.');
    }
  }

  protected async perguntar(texto: string): Promise<void> {
    const mensagem = texto.trim();
    if (!mensagem || this.aoVivo() || this.carregando() || this.bloqueio()) return;
    this.ditado()?.cancelar();
    const parar = (this.parar = new AbortController());
    const saiu = () => parar !== this.parar || parar.signal.aborted;
    this.rascunho.set('');
    this.erro.set('');
    this.mensagens.update((m) => [...m, { papel: 'user', texto: mensagem, cartoes: [], fontes: [] }]);
    this.aoVivo.set({ texto: '', status: 'Pensando', buscando: false, cartoes: [], fontes: [] });
    this.rolarParaOFim(true);
    try {
      const fim = await this.aurora.perguntar(
        { mensagem, conversa_id: this.conversaId(), tentativa_resposta_id: this.conversaId() ? null : this.questaoId() },
        (e) => !saiu() && this.receber(e),
        parar.signal,
      );
      if (saiu()) return;
      const { texto: resposta, cartoes, fontes } = this.aoVivo()!;
      const aoFim = this.estaNoFim();
      this.mensagens.update((m) => [...m, { papel: 'assistant', texto: resposta.trim(), cartoes, fontes }]);
      this.aoVivo.set(null);
      if (fim) this.uso.set(fim.uso);
      if (aoFim) this.rolarParaOFim(true); // o cartão de limite é mais alto que o campo
      if (fim?.conversa_id && fim.conversa_id !== this.conversaId()) {
        this.conversaId.set(fim.conversa_id);
        await this.irPara(fim.conversa_id, true);
      }
      await this.carregarConversas();
    } catch (e) {
      if (saiu()) return;
      const { motivo, uso } = e instanceof RecusaAurora ? e : new RecusaAurora('falha');
      this.aoVivo.set(null);
      this.mensagens.update((m) => m.slice(0, -1));
      this.ditado()?.cancelar();
      this.rascunho.set(mensagem); // ninguém perde o que escreveu
      if (uso) this.uso.set(uso);
      if (motivo === 'plano') this.paywall.abrir('aurora');
      else if (!this.bloqueio()) this.erro.set(ERROS[motivo] ?? 'A Aurora não conseguiu responder agora. Tente de novo.');
      afterNextRender(() => this.ajustarCampo(), { injector: this.injector });
    }
    this.focarCampo();
  }

  private receber(e: EventoAurora): void {
    const aoFim = this.estaNoFim();
    this.aoVivo.update((v) => {
      if (!v) return v;
      switch (e.tipo) {
        // Começou a consultar algo: o que ela tinha escrito até aqui era aviso, não resposta.
        case 'acao': return { ...v, status: e.dado, texto: '', buscando: false };
        case 'busca': return { ...v, buscando: true };
        case 'texto': return { ...v, texto: v.texto + e.dado, buscando: false };
        case 'cartao': return { ...v, cartoes: [...v.cartoes, e.dado] };
        case 'fontes': return { ...v, fontes: e.dado };
        default: return v;
      }
    });
    if (aoFim) this.rolarParaOFim();
  }

  /** Só acompanha a rolagem se a pessoa já estava no fim: quem subiu para reler não é puxado de volta. */
  private estaNoFim(): boolean {
    const el = this.fluxo()?.nativeElement;
    return !el || el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }

  private rolarParaOFim(sempre = false): void {
    afterNextRender(() => {
      const el = this.fluxo()?.nativeElement;
      if (el && (sempre || this.aoVivo())) el.scrollTop = el.scrollHeight;
    }, { injector: this.injector });
  }

  protected escrever(texto: string): void {
    this.ditado()?.cancelar(); // quem corrige à mão manda: a fala não pode sobrescrever
    this.rascunho.set(texto);
    this.ajustarCampo();
  }

  /** Liga ou desliga o microfone. A fala entra depois do que já estava escrito, e o aluno confere antes de enviar. */
  protected alternarDitado(): void {
    const ligado = this.ditado();
    if (ligado) return ligado.parar();
    const antes = this.rascunho().trimEnd();
    this.erro.set('');
    this.ditado.set(ditar(
      (fala) => {
        this.rascunho.set(`${antes} ${fala}`.trimStart().slice(0, 2000));
        afterNextRender(() => this.ajustarCampo(), { injector: this.injector });
      },
      (erro) => {
        this.ditado.set(null);
        if (erro) this.erro.set(erro);
      },
    ));
  }

  protected aoTeclar(evento: KeyboardEvent): void {
    // No celular o Enter quebra linha; no computador envia, e Shift+Enter quebra.
    if (evento.key !== 'Enter' || evento.shiftKey || evento.isComposing || !matchMedia('(pointer: fine)').matches) return;
    evento.preventDefault();
    void this.perguntar(this.rascunho());
  }

  private ajustarCampo(): void {
    const el = this.campo()?.nativeElement;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }

  private focarCampo(): void {
    if (!matchMedia('(pointer: fine)').matches) return; // no celular o teclado cobriria a resposta
    afterNextRender(() => {
      this.ajustarCampo();
      this.campo()?.nativeElement.focus();
    }, { injector: this.injector });
  }

  private fecharPainel(): void {
    const el = this.painel().nativeElement;
    if (el.matches(':popover-open')) el.hidePopover();
  }

  protected paginas(n: number): string {
    return n === 1 ? '1 página' : `${n} páginas`;
  }

  /** Sites da busca, sem repetir: "gov.br, paho.org e mais 2". */
  protected sites(fontes: FonteAurora[]): string {
    const todos = [...new Set(fontes.map((f) => this.site(f.url)))];
    return todos.slice(0, 3).join(', ') + (todos.length > 3 ? ` e mais ${todos.length - 3}` : '');
  }

  protected site(url: string): string {
    return new URL(url).hostname.replace(/^www\./, '');
  }
}
