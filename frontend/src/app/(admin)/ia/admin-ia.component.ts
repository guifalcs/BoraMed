import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import type { AuroraDados, AuroraUsoDia } from '../../core/models/aurora-admin.types';
import { FACULDADE_UNIDADE_LABELS, type FaculdadeUnidade } from '../../core/models/faculdade-unidade';
import { AdminService } from '../../core/services/admin.service';
import { NotificationService } from '../../core/services/notification.service';
import { AuroraBolhaComponent } from '../../shared/components/aurora-bolha/aurora-bolha.component';
import { UiIconComponent } from '../../shared/components/ui/icon/ui-icon.component';
import { SelectOption, UiSelectComponent } from '../../shared/components/ui/select/ui-select.component';
import { Star } from '../../shared/icons/bm-icons';
import { AdminIaConfigComponent } from './admin-ia-config.component';
import { AuroraColunasComponent, type ColunaAurora } from './aurora-colunas.component';
import { SESSOES, agrupar, contarAtivos, escala, noRecorte, resumir, segunda, serie, simular, soma, tetoSemana, type Corte } from './aurora-metricas.util';

type Aba = 'uso' | 'avaliacoes' | 'limites' | 'alunos' | 'config';
type Fonte = 'tudo' | 'chat' | 'correcao';
type Medida = 'custo' | 'n' | 'alunos';
type Ordem = 'custo' | 'pico' | 'ultimo';

const PLANOS = { gratuito: 'Gratuito', essencial: 'Essencial', avancado: 'Avançado' } as const;
/** Validadas para daltonismo em fundo branco; a tabela cobre o contraste do verde. */
const COR = { chat: '#00b894', correcao: '#2554dc', acao: '#6d28d9', poucas: '#a78bfa', nada: '#e9edf5' };
/** Com menos que isto, média engana. */
const MINIMO = 5;

const n0 = (v: number) => Math.round(v).toLocaleString('pt-BR');
const n1 = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: v < 10 ? 1 : 0 });
const nota = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const usd = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const reais = (v: number) =>
  v > 0 && v < 0.01 ? '< R$ 0,01' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: v >= 100 ? 0 : 2 });
const data = (dia: string) => `${dia.slice(8)}/${dia.slice(5, 7)}`;
/** Com menos de 5 pessoas, porcentagem engana: mostra a contagem. */
const parteDe = (x: number, total: number) => (!total ? '–' : total < MINIMO ? `${x} de ${total}` : `${Math.round((x / total) * 100)}%`);
const media = (vs: readonly { estrelas: number }[]) => (vs.length ? soma(vs, (v) => v.estrelas) / vs.length : 0);
const plural = (n: number, um: string, varios: string) => `${n0(n)} ${n === 1 ? um : varios}`;

/** Painel da Aurora: uso, avaliações, limites, alunos e configuração do chat e da correção. */
@Component({
  selector: 'app-admin-ia',
  standalone: true,
  imports: [AdminIaConfigComponent, AuroraBolhaComponent, AuroraColunasComponent, NgTemplateOutlet, UiIconComponent, UiSelectComponent],
  templateUrl: './admin-ia.component.html',
  styleUrl: './admin-ia.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminIaComponent implements OnInit {
  private readonly admin = inject(AdminService);
  private readonly notify = inject(NotificationService);

  protected readonly estrelaIcon = Star;
  protected readonly cinco = [5, 4, 3, 2, 1];
  protected readonly n0 = n0;
  protected readonly n1 = n1;
  protected readonly nota = nota;
  protected readonly reais = reais;
  protected readonly usd = usd;
  protected readonly data = data;
  protected readonly parteDe = parteDe;
  protected readonly plural = plural;
  protected readonly abas: { id: Aba; nome: string }[] = [
    { id: 'uso', nome: 'Uso' },
    { id: 'avaliacoes', nome: 'Avaliações' },
    { id: 'limites', nome: 'Limites' },
    { id: 'alunos', nome: 'Alunos' },
    { id: 'config', nome: 'Configuração' },
  ];
  protected readonly tempos: SelectOption<number>[] = [
    { value: 7, label: 'Últimos 7 dias' },
    { value: 30, label: 'Últimos 30 dias' },
    { value: 90, label: 'Últimos 90 dias' },
    { value: 180, label: 'Últimos 6 meses' },
  ];
  protected readonly cortes: { id: Corte; nome: string }[] = [
    { id: 'plano', nome: 'Plano' },
    { id: 'cidade', nome: 'Cidade' },
    { id: 'periodo', nome: 'Período' },
  ];
  protected readonly medidas: { id: Medida; nome: string }[] = [
    { id: 'custo', nome: 'Gasto' },
    { id: 'n', nome: 'Interações' },
    { id: 'alunos', nome: 'Alunos' },
  ];

  protected readonly aba = signal<Aba>('uso');
  protected readonly dados = signal<AuroraDados | null>(null);
  protected readonly erro = signal('');
  protected readonly carregando = signal(true);

  protected readonly dias = signal(30);
  protected readonly fonte = signal<Fonte>('tudo');
  protected readonly plano = signal('');
  protected readonly periodo = signal('');
  protected readonly cidade = signal('');
  protected readonly comEquipe = signal(false);

  protected readonly medida = signal<Medida>('custo');
  protected readonly emTabela = signal(false);
  protected readonly dividir = signal<Corte>('plano');
  protected readonly ordem = signal<Ordem>('custo');
  protected readonly soBaixas = signal(false);
  protected readonly parte = signal(8);
  protected readonly teto = signal(30);
  protected readonly salvando = signal(false);

  // ── Recorte ───────────────────────────────────────────────

  private readonly recorte = computed(() => ({ plano: this.plano(), periodo: this.periodo(), cidade: this.cidade() }));
  protected readonly temFiltro = computed(() => !!(this.plano() || this.periodo() || this.cidade()));
  private readonly alunosTodos = computed(() => (this.dados()?.alunos ?? []).filter((a) => this.comEquipe() || !a.equipe));
  private readonly porId = computed(() => new Map(this.alunosTodos().map((a) => [a.id, a])));
  private readonly alunos = computed(() => this.alunosTodos().filter((a) => noRecorte(a, this.recorte())));
  /** Chat e correção, no recorte. */
  private readonly usoTodo = computed(() => (this.dados()?.uso ?? []).filter((u) => this.porId().has(u.user_id) && noRecorte(u, this.recorte())));
  private readonly uso = computed(() => (this.fonte() === 'tudo' ? this.usoTodo() : this.usoTodo().filter((u) => u.fonte === this.fonte())));
  private readonly usoChat = computed(() => this.usoTodo().filter((u) => u.fonte === 'chat'));
  private readonly dolar = computed(() => this.dados()?.limite.dolar ?? 0);

  protected readonly fontes = computed<SelectOption<string>[]>(() =>
    this.aba() === 'avaliacoes'
      ? [{ value: 'tudo', label: 'Aurora em geral' }, { value: 'correcao', label: 'Correções' }]
      : [{ value: 'tudo', label: 'Chat e correção' }, { value: 'chat', label: 'Só chat' }, { value: 'correcao', label: 'Só correção' }],
  );
  protected readonly planos: SelectOption<string>[] = [{ value: '', label: 'Todos os planos' }, ...Object.entries(PLANOS).map(([value, label]) => ({ value, label }))];
  protected readonly periodos = computed<SelectOption<string>[]>(() => [
    { value: '', label: 'Todos os períodos' },
    ...[...new Set(this.alunosTodos().map((a) => a.periodo))].filter((p) => p !== null).sort((a, b) => a - b).map((p) => ({ value: String(p), label: `${p}º período` })),
  ]);
  protected readonly cidades = computed<SelectOption<string>[]>(() => [
    { value: '', label: 'Todas as cidades' },
    ...[...new Set(this.alunosTodos().map((a) => a.cidade))].filter((c) => c !== null).map((c) => ({ value: c, label: this.rotulo('cidade', c) })).sort((a, b) => a.label.localeCompare(b.label)),
  ]);

  protected rotulo(corte: Corte, valor: string | number | null): string {
    if (valor === null) return corte === 'cidade' ? 'Sem cidade' : 'Sem período';
    if (corte === 'plano') return PLANOS[valor as keyof typeof PLANOS];
    return corte === 'periodo' ? `${valor}º período` : (FACULDADE_UNIDADE_LABELS[valor as FaculdadeUnidade] ?? String(valor));
  }

  // ── Uso ───────────────────────────────────────────────────

  protected readonly nomes = computed(() => ({ tudo: 'Interações', chat: 'Mensagens', correcao: 'Correções' })[this.fonte()]);
  protected readonly resumo = computed(() => {
    const r = resumir(this.uso()), ativos = contarAtivos(this.alunos(), this.uso());
    return { ...r, ativos, custo: r.custo * this.dolar(), correcao: soma(this.usoTodo().filter((u) => u.fonte === 'correcao'), (u) => u.custo) * this.dolar() };
  });

  protected readonly grafico = computed(() => {
    const dados = this.dados();
    if (!dados) return null;
    const medida = this.medida(), formato = medida === 'custo' ? reais : n0, porDia = this.dias() <= 30;
    const valor = (us: AuroraUsoDia[]) => soma(us, (u) => (medida === 'custo' ? u.custo * this.dolar() : u.n));
    const series = medida === 'alunos'
      ? [{ nome: 'Alunos únicos', cor: COR.acao }]
      : [{ nome: 'Chat', cor: COR.chat }, { nome: 'Correção', cor: COR.correcao }].filter((s) => this.fonte() === 'tudo' || (s.nome === 'Chat') === (this.fonte() === 'chat'));
    const colunas: ColunaAurora[] = serie(this.uso(), dados.hoje, this.dias()).map((p) => {
      const valores = series.map((s) => (medida === 'alunos' ? p.alunos : valor(s.nome === 'Chat' ? p.chat : p.correcao)));
      return {
        rotulo: data(p.dia),
        titulo: `${porDia ? '' : 'Semana de '}${data(p.dia)}`,
        partes: series.map((s, i) => ({ valor: valores[i], cor: s.cor })),
        linhas: series.map((s, i) => ({ cor: s.cor, valor: formato(valores[i]), nome: s.nome })),
      };
    });
    const max = Math.max(...colunas.map((c) => soma(c.partes, (p) => p.valor)));
    return { series, colunas, formato, porDia, vazio: !max, ...escala(max, medida !== 'custo') };
  });

  protected readonly grupos = computed(() => {
    const corte = this.dividir(), uso = agrupar(this.uso(), (u) => u[corte]), alunos = agrupar(this.alunos(), (a) => a[corte]);
    return [...new Set<string | number | null>([...uso.keys(), ...alunos.keys()])]
      .map((valor) => {
        const us = uso.get(valor as never) ?? [], r = resumir(us);
        return { valor, ...r, custo: r.custo * this.dolar(), ativos: contarAtivos(alunos.get(valor as never) ?? [], us) };
      })
      .sort((a, b) => this.compararGrupos(a.valor, b.valor, b.ativos - a.ativos));
  });

  private compararGrupos(a: string | number | null, b: string | number | null, porTamanho: number): number {
    if (this.dividir() === 'cidade') return porTamanho;
    if (this.dividir() === 'plano') return Object.keys(PLANOS).indexOf(String(b)) - Object.keys(PLANOS).indexOf(String(a));
    return Number(a ?? 99) - Number(b ?? 99);
  }

  protected readonly origens = computed(() => {
    const us = this.usoChat(), total = soma(us, (u) => u.n);
    return {
      total,
      linhas: [
        { nome: 'Discursiva corrigida', n: soma(us, (u) => u.discursiva) },
        { nome: 'Aba Aurora', n: soma(us, (u) => u.aba) },
        { nome: 'Objetiva errada', n: soma(us, (u) => u.objetiva) },
      ],
    };
  });

  protected readonly saude = computed(() => {
    const us = this.usoChat(), n = soma(us, (u) => u.n), falhas = soma(us, (u) => u.falhas), entrada = soma(us, (u) => u.entrada);
    return [
      { nome: 'Leitura aproveitada do cache', valor: entrada ? `${Math.round((soma(us, (u) => u.cache) / entrada) * 100)}%` : '–' },
      { nome: 'Buscas em fontes oficiais', valor: n0(soma(us, (u) => u.buscas)) },
      { nome: 'Convites para o Avançado', valor: n0(soma(us, (u) => u.cartoes)) },
      { nome: 'Fora do assunto', valor: parteDe(soma(us, (u) => u.fora), n) },
      { nome: 'Pausas de 10 minutos', valor: n0(soma(us, (u) => u.pausas)) },
      { nome: 'Respostas que falharam', valor: parteDe(falhas, n + falhas) },
    ];
  });

  // ── Avaliações ────────────────────────────────────────────

  // A nota geral e a de cada correção medem coisas diferentes: nunca entram na mesma média.
  private readonly tipoNota = computed(() => (this.fonte() === 'correcao' ? 'correcao' : 'geral'));
  protected readonly notas = computed(() =>
    (this.dados()?.avaliacoes ?? []).filter((v) => v.tipo === this.tipoNota() && (!v.user_id || this.porId().has(v.user_id)) && noRecorte(v, this.recorte())),
  );
  protected readonly resumoNotas = computed(() => {
    const vs = this.notas(), uso = this.usoTodo().filter((u) => u.n > 0 && u.fonte === (this.tipoNota() === 'geral' ? 'chat' : 'correcao'));
    const alunos = new Set(vs.map((v) => v.user_id ?? v.id)), usaram = new Set(uso.map((u) => u.user_id));
    return {
      media: media(vs), n: vs.length, alunos: alunos.size, usaram: usaram.size, correcoes: soma(uso, (u) => u.n),
      // Dá para avaliar sem ter usado no período: a taxa é só entre quem usou.
      avaliaram: [...usaram].filter((id) => alunos.has(id)).length, baixas: vs.filter((v) => v.estrelas <= 2).length, relatos: vs.filter((v) => v.relato).length,
      porEstrela: this.cinco.map((e) => vs.filter((v) => v.estrelas === e).length),
    };
  });
  protected readonly notasPorSemana = computed<ColunaAurora[]>(() => {
    const dados = this.dados();
    if (!dados) return [];
    const semanas = agrupar(this.notas(), (v) => segunda(v.dia));
    return serie([], dados.hoje, Math.max(this.dias(), 31)).map(({ dia }) => {
      const vs = semanas.get(dia) ?? [], cor = vs.length >= MINIMO ? COR.acao : COR.poucas;
      return {
        rotulo: data(dia),
        titulo: `Semana de ${data(dia)}`,
        partes: [{ valor: media(vs), cor }],
        linhas: vs.length
          ? [{ cor, valor: nota(media(vs)), nome: 'nota média' }, { cor: COR.nada, valor: n0(vs.length), nome: vs.length === 1 ? 'avaliação' : 'avaliações' }]
          : [{ cor: COR.nada, valor: 'Sem', nome: 'avaliações' }],
      };
    });
  });
  protected readonly notasPorGrupo = computed(() =>
    [...agrupar(this.notas(), (v): string | number | null => v[this.dividir()])]
      .map(([valor, vs]) => ({ valor, n: vs.length, media: vs.length < MINIMO ? null : media(vs), baixas: vs.filter((v) => v.estrelas <= 2).length, relatos: vs.filter((v) => v.relato).length }))
      .sort((a, b) => this.compararGrupos(a.valor, b.valor, b.n - a.n)),
  );
  protected readonly relatos = computed(() =>
    this.notas()
      .filter((v) => v.relato && (!this.soBaixas() || v.estrelas <= 2))
      .map((v) => ({
        ...v,
        quem: [v.user_id ? this.porId().get(v.user_id)?.nome : null, PLANOS[v.plano], v.cidade && this.rotulo('cidade', v.cidade), v.periodo && this.rotulo('periodo', v.periodo), data(v.dia)].filter(Boolean).join(' · '),
      })),
  );

  // ── Limites ───────────────────────────────────────────────

  protected readonly limites = computed(() => {
    const dados = this.dados();
    if (!dados) return null;
    const parte = this.parte() / 100, acima = parte >= dados.limite.parte - 1e-9, dolar = this.dolar();
    const planos = (['avancado', 'essencial'] as const).filter((p) => !this.plano() || this.plano() === p).map((plano) => {
      const uso = this.usoChat().filter((u) => u.plano === plano), teto = tetoSemana(dados.limite, plano, parte), r = simular(uso, teto, acima);
      const taxa = r.usaram ? r.semana / r.usaram : 0;
      const sinal = r.usaram < MINIMO ? { nome: 'Poucos alunos', cor: '#94a3b8' } : taxa > 0.1 ? { nome: 'Apertado', cor: '#f18a59' } : taxa > 0.02 ? { nome: 'No ponto', cor: '#0aac23' } : { nome: 'Folgado', cor: '#2554dc' };
      // Custo real por mensagem do recorte; sem uso ainda, a faixa medida nos testes.
      const n = soma(uso, (u) => u.n), porMsg = n >= 30 ? soma(uso, (u) => u.custo) / n : null;
      const mensagens = (v: number) => (porMsg ? `Cerca de ${n0(v / porMsg)} mensagens` : `${n0(v / 5e-4)} a ${n0(v / 1.5e-4)} mensagens`);
      return { plano: PLANOS[plano], ...r, sinal, sessaoMsgs: mensagens(teto / SESSOES), semanaMsgs: mensagens(teto), maior: Math.max(...r.faixas, 1),
        porMes: (this.alunos().filter((a) => a.plano === plano).length * teto * dolar * 52) / 12 };
    });
    return { planos, total: soma(planos, (p) => p.porMes), gasto: soma(this.usoChat(), (u) => u.custo) * dolar, mudou: Math.abs(parte - dados.limite.parte) > 1e-9 || this.teto() !== dados.limite.teto_mensal_usd,
      acima: parte > dados.limite.parte + 1e-9, mes: dados.gasto_mes_usd, tetoMes: dados.limite.teto_mensal_usd };
  });
  protected readonly tetoValido = computed(() => Number.isFinite(this.teto()) && this.teto() >= 0 && this.teto() <= 1000);
  protected readonly faixas = ['Até 25%', '50%', '75%', '99%', 'Chegou'];

  // ── Alunos ────────────────────────────────────────────────

  protected readonly linhasAlunos = computed(() => {
    const limite = this.dados()?.limite, ordem = this.ordem();
    return [...agrupar(this.uso(), (u) => u.user_id)]
      .map(([id, us]) => {
        const chat = us.filter((u) => u.fonte === 'chat'), aluno = this.porId().get(id)!;
        // Cada semana contra o limite do plano daquela semana: quem subiu de plano não aparece com 300%.
        const picos = limite ? [...agrupar(chat, (u) => segunda(u.dia)).values()].map((s) => (s[0].plano === 'gratuito' ? 0 : soma(s, (u) => u.custo) / tetoSemana(limite, s[0].plano))) : [];
        return {
          aluno, correcoes: soma(us.filter((u) => u.fonte === 'correcao'), (u) => u.n), mensagens: soma(chat, (u) => u.n), custo: soma(us, (u) => u.custo) * this.dolar(),
          pico: chat.length ? Math.min(1, Math.max(...picos)) : null, ultimo: us.reduce((m, u) => (u.dia > m ? u.dia : m), ''),
        };
      })
      .sort((a, b) => (ordem === 'ultimo' ? b.ultimo.localeCompare(a.ultimo) : (b[ordem] ?? -1) - (a[ordem] ?? -1)));
  });

  // ── Ações ─────────────────────────────────────────────────

  async ngOnInit(): Promise<void> {
    await this.carregar();
    const limite = this.dados()?.limite;
    if (limite) {
      this.parte.set(Math.round(limite.parte * 100));
      this.teto.set(limite.teto_mensal_usd);
    }
  }

  protected async carregar(): Promise<void> {
    const dias = this.dias();
    this.carregando.set(true);
    this.erro.set('');
    const r = await this.admin.getAuroraDados(dias);
    if (dias !== this.dias()) return; // trocou de novo enquanto carregava
    this.carregando.set(false);
    if (r.ok) this.dados.set(r.data);
    else this.erro.set('Não deu para carregar o uso da Aurora.');
  }

  protected mudarTempo(dias: unknown): void {
    this.dias.set(Number(dias));
    void this.carregar();
  }

  protected mudarAba(aba: Aba): void {
    this.aba.set(aba);
    // "Só chat" não existe nas avaliações, nem "Perto do limite" sem o chat.
    if (aba === 'avaliacoes' && this.fonte() === 'chat') this.fonte.set('tudo');
  }

  protected mudarFonte(fonte: unknown): void {
    this.fonte.set(fonte as Fonte);
    if (fonte === 'correcao' && this.ordem() === 'pico') this.ordem.set('custo');
  }

  protected filtrar(valor: string | number | null): void {
    const corte = this.dividir();
    this[corte].set(String(valor));
    this.dividir.set(corte === 'cidade' ? 'periodo' : corte === 'periodo' ? 'plano' : 'cidade');
  }

  protected limpar(): void {
    this.plano.set('');
    this.periodo.set('');
    this.cidade.set('');
  }

  protected async salvarLimite(): Promise<void> {
    this.salvando.set(true);
    const r = await this.admin.salvarAuroraLimite(this.parte() / 100, this.teto());
    this.salvando.set(false);
    if (!r.ok) return this.notify.error('Não deu para salvar o limite. Tente de novo.');
    this.notify.success('Limite salvo. Já vale na próxima mensagem.');
    await this.carregar();
  }
}
