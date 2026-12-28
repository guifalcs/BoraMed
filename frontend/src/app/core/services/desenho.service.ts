import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CORES_DESENHO, criarTraco, type TipoTraco, type Traco } from '../../shared/utils/traco';

/** Uma chave por questão: cada traço regrava só a folha em que foi feito. */
const DESENHO_KEY_PREFIX = 'bm_desenho_';
const MAX_DESFAZER = 50;

export type FerramentaDesenho = TipoTraco | 'mover' | 'borracha';

interface Folha {
  readonly tracos: readonly Traco[];
  /** Estados anteriores, do mais antigo ao mais recente. */
  readonly anteriores: readonly (readonly Traco[])[];
  /** O que o desfazer tirou, na ordem em que o refazer devolve (o último primeiro). */
  readonly refazer: readonly (readonly Traco[])[];
}
const FOLHA_VAZIA: Folha = { tracos: [], anteriores: [], refazer: [] };

interface Estilo {
  readonly cor: string;
  readonly espessura: number;
}

/**
 * Lápis da prova: rascunho à mão por cima da questão.
 *
 * É provisório de propósito. Fica no `sessionStorage`, como as alternativas
 * riscadas: sobrevive ao recarregar (o iPad descarta a aba quando o aluno troca
 * de aplicativo) e some ao fechar a aba ou finalizar a prova. Nunca vai ao banco.
 */
@Injectable({ providedIn: 'root' })
export class DesenhoService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Lápis na mão: o toque desenha em vez de responder. */
  readonly modoAtivo = signal(false);
  readonly ferramenta = signal<FerramentaDesenho>('lapis');

  /** O pincel tem cor e espessura próprias: trocar para ele não pinta a questão de preto. */
  private readonly estilos = signal<{ caneta: Estilo; pincel: Estilo }>({
    caneta: { cor: CORES_DESENHO[0], espessura: 3 },
    pincel: { cor: '#facc15', espessura: 8 },
  });
  /** Estilo de tudo que não é pincel: lápis, formas e texto. */
  readonly caneta = computed(() => this.estilos().caneta);
  private readonly estilo = computed(() =>
    this.ferramenta() === 'pincel' ? this.estilos().pincel : this.caneta(),
  );
  readonly cor = computed(() => this.estilo().cor);
  readonly espessura = computed(() => this.estilo().espessura);

  /** A caneta já encostou na tela: daí em diante ela escreve e o dedo rola a página. */
  readonly usaCaneta = signal(false);

  private readonly folhas = signal<ReadonlyMap<string, Folha>>(new Map());
  private tentativaId: string | null = null;

  /** Cores livres já usadas nesta prova, da mais recente à mais antiga. */
  readonly coresUsadas = computed(() => {
    const todas = [...this.folhas().values()].flatMap((f) => f.tracos.map((t) => t.cor)).reverse();
    return [...new Set(todas)].filter((c) => !(CORES_DESENHO as readonly string[]).includes(c)).slice(0, 10);
  });

  tracos(questaoId: string): readonly Traco[] {
    return this.folha(questaoId).tracos;
  }

  podeDesfazer(questaoId: string): boolean {
    return this.folha(questaoId).anteriores.length > 0;
  }

  podeRefazer(questaoId: string): boolean {
    return this.folha(questaoId).refazer.length > 0;
  }

  /** Mexer na cor ou na espessura com a borracha ou o mover na mão devolve o lápis. */
  mudarEstilo(novo: Partial<Estilo>): void {
    if (this.ferramenta() === 'borracha' || this.ferramenta() === 'mover') this.ferramenta.set('lapis');
    const qual = this.ferramenta() === 'pincel' ? 'pincel' : 'caneta';
    this.estilos.update((e) => ({ ...e, [qual]: { ...e[qual], ...novo } }));
  }

  iniciar(tentativaId: string): void {
    this.tentativaId = tentativaId;
    this.modoAtivo.set(false);
    this.folhas.set(this.ler());
  }

  /** `novoPasso: false` junta a mudança ao passo anterior (borracha ainda arrastando). */
  alterar(questaoId: string, tracos: readonly Traco[], novoPasso = true): void {
    const { tracos: antes, anteriores } = this.folha(questaoId);
    this.gravar(questaoId, {
      tracos,
      anteriores: novoPasso ? [...anteriores, antes].slice(-MAX_DESFAZER) : anteriores,
      refazer: [],
    });
  }

  desfazer(questaoId: string): void {
    const { tracos: atual, anteriores, refazer } = this.folha(questaoId);
    const tracos = anteriores.at(-1);
    if (!tracos) return;
    this.gravar(questaoId, { tracos, anteriores: anteriores.slice(0, -1), refazer: [...refazer, atual] });
  }

  refazer(questaoId: string): void {
    const { tracos: atual, anteriores, refazer } = this.folha(questaoId);
    const tracos = refazer.at(-1);
    if (!tracos) return;
    this.gravar(questaoId, { tracos, anteriores: [...anteriores, atual], refazer: refazer.slice(0, -1) });
  }

  /** Sai da tela; o rascunho continua no `sessionStorage` para uma retomada. */
  encerrar(): void {
    this.modoAtivo.set(false);
    this.tentativaId = null;
    this.folhas.set(new Map());
  }

  /** Prova finalizada: o rascunho cumpriu o papel. */
  apagarTudo(): void {
    this.folhas.set(new Map());
    try {
      for (const chave of this.chavesSalvas()) sessionStorage.removeItem(chave);
    } catch {
      // Sem storage não há o que limpar.
    }
  }

  private folha(questaoId: string): Folha {
    return this.folhas().get(questaoId) ?? FOLHA_VAZIA;
  }

  private gravar(questaoId: string, folha: Folha): void {
    this.folhas.update((m) => new Map(m).set(questaoId, folha));
    if (!this.isBrowser || !this.tentativaId) return;
    try {
      sessionStorage.setItem(
        this.prefixo() + questaoId,
        JSON.stringify(folha.tracos.map(({ d: _, ...traco }) => traco)),
      );
    } catch {
      // Storage cheio ou bloqueado: o desenho continua valendo em memória.
    }
  }

  private ler(): Map<string, Folha> {
    const folhas = new Map<string, Folha>();
    if (!this.isBrowser) return folhas;
    try {
      for (const chave of this.chavesSalvas()) {
        const salvos = JSON.parse(sessionStorage.getItem(chave) ?? '[]') as Omit<Traco, 'd'>[];
        folhas.set(chave.slice(this.prefixo().length), { ...FOLHA_VAZIA, tracos: salvos.map(criarTraco) });
      }
    } catch {
      // Storage bloqueado ou corrompido: a prova abre sem o rascunho.
    }
    return folhas;
  }

  private prefixo(): string {
    return `${DESENHO_KEY_PREFIX}${this.tentativaId}_`;
  }

  private chavesSalvas(): string[] {
    return Object.keys(sessionStorage).filter((c) => c.startsWith(this.prefixo()));
  }
}
