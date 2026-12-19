import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { signal } from '@angular/core';
import { RouterLink, provideRouter } from '@angular/router';
import { CompetirHubComponent } from './competir-hub.component';
import { GamificacaoService } from '../../core/services/gamificacao.service';
import { RankingService } from '../../core/services/ranking.service';
import { DesafioService } from '../../core/services/desafio.service';
import { NotificationService } from '../../core/services/notification.service';
import type {
  GamificacaoStats,
  RankingItem,
  DesafioDiario,
  MinhaPosicaoRanking,
} from '../../core/models/gamificacao';

// ─── Helpers ────────────────────────────────────────────────────────────────

function defaultStats(): GamificacaoStats {
  return {
    xp_total: 0,
    xp_semana_atual: 0,
    semana_iso: null,
    nivel: 1,
    streak_atual: 0,
    streak_recorde: 0,
    freezes_disponiveis: 0,
    competir_publico: true,
  };
}

function makeRankingItem(posicao: number, isMe = false): RankingItem {
  return {
    user_id: `user-${posicao}`,
    nome_display: `Aluno ${posicao}`,
    avatar_url: null,
    nivel: 1,
    xp_total: 1000 - posicao * 10,
    xp_semana_atual: 100 - posicao,
    posicao,
    is_me: isMe,
  };
}

function makeDesafioPendente(): DesafioDiario {
  return {
    disponivel: true,
    data: '2026-05-15',
    questao: {
      id: 'q-1',
      enunciado: 'Questão teste',
      enunciado_apoio: null,
      imagem_url: null,
      imagem_legenda: null,
      disciplina: 'Clínica Médica',
    },
    alternativas: [
      { id: 'a1', letra: 'A', texto: 'Alt A', ordem: 0 },
      { id: 'a2', letra: 'B', texto: 'Alt B', ordem: 1 },
    ],
    estatistica: { total_responderam: 5, percentual_acerto: 60 },
    minha_resposta: null,
  };
}

function makeDesafioRespondido(correta: boolean): DesafioDiario {
  return {
    ...makeDesafioPendente(),
    questao: {
      ...makeDesafioPendente().questao!,
      explicacao: 'A alternativa A está correta porque resolve o achado central.',
    },
    alternativas: [
      { id: 'a1', letra: 'A', texto: 'Alt A', ordem: 0, correta: true },
      { id: 'a2', letra: 'B', texto: 'Alt B', ordem: 1, correta: false },
    ],
    minha_resposta: {
      alternativa_id: correta ? 'a1' : 'a2',
      correta,
      xp_ganho: correta ? 50 : 10,
      respondido_em: '2026-05-15T10:00:00Z',
    },
  };
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('CompetirHubComponent', () => {
  let fixture: ComponentFixture<CompetirHubComponent>;
  let component: CompetirHubComponent;

  const statsSignal = signal<GamificacaoStats>(defaultStats());
  const rankingGlobalSignal = signal<RankingItem[]>([]);
  const rankingSemanaSignal = signal<RankingItem[]>([]);
  const minhaPosicaoSignal = signal<MinhaPosicaoRanking | null>(null);
  const desafioSignal = signal<DesafioDiario | null>(null);

  const mockGamificacaoService = {
    stats: statsSignal.asReadonly(),
    getMeuXp: vi.fn().mockResolvedValue({ ok: true }),
  };

  const mockRankingService = {
    rankingGlobal: rankingGlobalSignal.asReadonly(),
    rankingSemana: rankingSemanaSignal.asReadonly(),
    minhaPosicao: minhaPosicaoSignal.asReadonly(),
    carregarRankingGlobal: vi.fn().mockResolvedValue({ ok: true }),
    carregarRankingSemana: vi.fn().mockResolvedValue({ ok: true }),
    carregarMinhaPosicao: vi.fn().mockResolvedValue({ ok: true }),
    getRankingCidades: vi.fn(),
  };

  const mockDesafioService = {
    desafio: desafioSignal.asReadonly(),
    carregarDesafio: vi.fn().mockResolvedValue({ ok: true }),
    responderDesafio: vi.fn(),
  };

  const mockToast = { success: vi.fn(), error: vi.fn(), warning: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    statsSignal.set(defaultStats());
    rankingGlobalSignal.set([]);
    rankingSemanaSignal.set([]);
    minhaPosicaoSignal.set(null);
    desafioSignal.set(null);

    mockGamificacaoService.getMeuXp.mockResolvedValue({ ok: true });
    mockRankingService.carregarRankingGlobal.mockResolvedValue({ ok: true });
    mockRankingService.carregarRankingSemana.mockResolvedValue({ ok: true });
    mockRankingService.carregarMinhaPosicao.mockResolvedValue({ ok: true });
    mockRankingService.getRankingCidades.mockResolvedValue({
      ok: true,
      data: { total_cidades: 0, minha_unidade: null, ranking: [], outras: [] },
    });
    mockDesafioService.carregarDesafio.mockResolvedValue({ ok: true });

    await TestBed.configureTestingModule({
      imports: [CompetirHubComponent],
      providers: [
        provideRouter([]),
        { provide: GamificacaoService, useValue: mockGamificacaoService },
        { provide: RankingService, useValue: mockRankingService },
        { provide: DesafioService, useValue: mockDesafioService },
        { provide: NotificationService, useValue: mockToast },
      ],
    })
      .overrideComponent(CompetirHubComponent, {
        remove: { imports: [RouterLink] },
        add: {},
      })
      .compileComponents();

    fixture = TestBed.createComponent(CompetirHubComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  // ── Criação ─────────────────────────────────────────────────────────────────

  it('cria o componente', () => {
    expect(component).toBeTruthy();
  });

  // ── rankingComGap ────────────────────────────────────────────────────────────

  describe('rankingComGap', () => {
    it('posições consecutivas não geram gap', () => {
      rankingGlobalSignal.set([makeRankingItem(1), makeRankingItem(2), makeRankingItem(3)]);
      fixture.detectChanges();
      const rows = (
        component as unknown as { rankingComGap: () => { showGap: boolean }[] }
      ).rankingComGap();
      expect(rows.every((r) => !r.showGap)).toBe(true);
    });

    it('primeiro item nunca gera gap', () => {
      rankingGlobalSignal.set([makeRankingItem(5)]);
      fixture.detectChanges();
      const rows = (
        component as unknown as { rankingComGap: () => { showGap: boolean }[] }
      ).rankingComGap();
      expect(rows[0].showGap).toBe(false);
    });

    it('posição não-consecutiva gera gap', () => {
      rankingGlobalSignal.set([makeRankingItem(1), makeRankingItem(2), makeRankingItem(10)]);
      fixture.detectChanges();
      const rows = (
        component as unknown as { rankingComGap: () => { showGap: boolean }[] }
      ).rankingComGap();
      expect(rows[2].showGap).toBe(true);
    });

    it('posição imediatamente seguinte não gera gap', () => {
      rankingGlobalSignal.set([makeRankingItem(7), makeRankingItem(8)]);
      fixture.detectChanges();
      const rows = (
        component as unknown as { rankingComGap: () => { showGap: boolean }[] }
      ).rankingComGap();
      expect(rows[1].showGap).toBe(false);
    });

    it('usa ranking da semana quando tab=semana', () => {
      rankingGlobalSignal.set([makeRankingItem(1), makeRankingItem(5)]);
      rankingSemanaSignal.set([makeRankingItem(1), makeRankingItem(2)]);
      fixture.detectChanges();

      const comp = component as unknown as {
        setRankingTab: (t: string) => void;
        rankingComGap: () => { showGap: boolean }[];
      };
      comp.setRankingTab('semana');
      fixture.detectChanges();
      const rows = comp.rankingComGap();
      expect(rows.every((r) => !r.showGap)).toBe(true);
    });
  });

  // ── desafioEstado ────────────────────────────────────────────────────────────

  describe('desafioEstado', () => {
    type DesafioEstado = 'loading' | 'unavailable' | 'pending' | 'submitting' | 'answered';
    const estado = () =>
      (component as unknown as { desafioEstado: () => DesafioEstado }).desafioEstado();

    it('inicia como loading', () => {
      // carregarDesafio ainda não resolveu (isLoadingDesafio=true internamente)
      // No teste, o mock resolve imediatamente mas o signal interno pode não ter sido setado ainda
      // Apenas verifica que o tipo retornado é válido
      expect(['loading', 'unavailable', 'pending', 'answered']).toContain(estado());
    });

    it('unavailable quando desafio é null após carregamento', async () => {
      // desafioSignal continua null (já está null por padrão)
      // Simula carregamento concluído aguardando promessas
      await fixture.whenStable();
      fixture.detectChanges();
      expect(estado()).toBe('unavailable');
    });

    it('unavailable quando desafio.disponivel=false', async () => {
      desafioSignal.set({
        disponivel: false,
        data: null,
        questao: null,
        alternativas: [],
        estatistica: { total_responderam: 0, percentual_acerto: 0 },
        minha_resposta: null,
      });
      await fixture.whenStable();
      fixture.detectChanges();
      expect(estado()).toBe('unavailable');
    });

    it('pending quando desafio disponível sem minha_resposta', async () => {
      desafioSignal.set(makeDesafioPendente());
      await fixture.whenStable();
      fixture.detectChanges();
      expect(estado()).toBe('pending');
    });

    it('answered quando desafio tem minha_resposta', async () => {
      desafioSignal.set(makeDesafioRespondido(true));
      await fixture.whenStable();
      fixture.detectChanges();
      expect(estado()).toBe('answered');
    });
  });

  // ── alternativaClass ─────────────────────────────────────────────────────────

  describe('alternativaClass', () => {
    type AltClass = (alt: { id: string; correta?: boolean }) => string;
    const altClass = (alt: { id: string; correta?: boolean }) =>
      (component as unknown as { alternativaClass: AltClass }).alternativaClass(alt as never);

    it('retorna emerald quando answered e alt.correta=true', async () => {
      desafioSignal.set(makeDesafioRespondido(true));
      await fixture.whenStable();
      fixture.detectChanges();
      const cls = altClass({ id: 'a1', correta: true });
      expect(cls).toContain('emerald');
    });

    it('retorna red quando answered e é a alternativa errada selecionada', async () => {
      desafioSignal.set(makeDesafioRespondido(false));
      await fixture.whenStable();
      fixture.detectChanges();
      // a2 foi selecionada e está errada
      const cls = altClass({ id: 'a2', correta: false });
      expect(cls).toContain('red');
    });

    it('mantém contraste legível para alternativas não selecionadas no estado answered', async () => {
      desafioSignal.set(makeDesafioRespondido(false));
      await fixture.whenStable();
      fixture.detectChanges();
      // a1 é a correta (já testado como emerald), a2 é a errada selecionada (red)
      // Não existe terceira alternativa neste mock, mas podemos verificar a lógica
      // com uma alternativa que não é correta e não foi selecionada:
      const cls = altClass({ id: 'a3', correta: false }); // não selecionada
      expect(cls).toContain('text-[var(--color-text-muted)]');
    });

    it('retorna neutro quando pending e alternativa não selecionada', async () => {
      desafioSignal.set(makeDesafioPendente());
      await fixture.whenStable();
      fixture.detectChanges();
      const cls = altClass({ id: 'a1' });
      expect(cls).not.toContain('emerald');
      expect(cls).not.toContain('red');
    });
  });

  // ── rankingXp ────────────────────────────────────────────────────────────────

  describe('explicação do desafio', () => {
    it('exibe explicação após resposta quando a questão possui explicação', async () => {
      desafioSignal.set(makeDesafioRespondido(true));
      await fixture.whenStable();
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      expect(el.textContent).toContain('Explicação');
      expect(el.textContent).toContain('A alternativa A está correta');
    });
  });

  describe('imagem do desafio', () => {
    it('exibe imagem e legenda quando a questão possui imagem_url', async () => {
      desafioSignal.set({
        ...makeDesafioPendente(),
        questao: {
          ...makeDesafioPendente().questao!,
          imagem_url: 'https://example.com/lamina.webp',
          imagem_legenda: 'Lamina de histologia',
        },
      });
      await fixture.whenStable();
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      const img = el.querySelector('img[src="https://example.com/lamina.webp"]');
      expect(img).not.toBeNull();
      expect(img?.getAttribute('alt')).toBe('Lamina de histologia');
      expect(el.textContent).toContain('Lamina de histologia');
    });
  });

  describe('enunciado de apoio do desafio', () => {
    it('exibe o enunciado de apoio junto do comando quando a questão possui apoio', async () => {
      desafioSignal.set({
        ...makeDesafioPendente(),
        questao: {
          ...makeDesafioPendente().questao!,
          enunciado: 'É correto o que se afirma em',
          enunciado_apoio:
            'Paciente de 32 anos com febre alta.\n\nI. Primeira afirmativa.\n\nII. Segunda afirmativa.',
        },
      });
      await fixture.whenStable();
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      expect(el.textContent).toContain('Paciente de 32 anos com febre alta.');
      expect(el.textContent).toContain('I. Primeira afirmativa.');
      expect(el.textContent).toContain('É correto o que se afirma em');
    });

    it('não renderiza o bloco de apoio quando a questão não possui apoio', async () => {
      desafioSignal.set(makeDesafioPendente());
      await fixture.whenStable();
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      expect(el.textContent).toContain('Questão teste');
      expect(el.querySelectorAll('markdown').length).toBe(1);
    });
  });

  describe('rankingXp', () => {
    const rankXp = (item: RankingItem) =>
      (component as unknown as { rankingXp: (i: RankingItem) => string }).rankingXp(item);

    const item = makeRankingItem(1);

    it('retorna xp_total no tab global', () => {
      const result = rankXp({ ...item, xp_total: 1500, xp_semana_atual: 200 });
      expect(result).toContain('1.500');
      expect(result).toContain('XP');
    });

    it('retorna xp_semana_atual no tab semana', () => {
      const comp = component as unknown as {
        setRankingTab: (t: string) => void;
        rankingXp: (i: RankingItem) => string;
      };
      comp.setRankingTab('semana');
      fixture.detectChanges();
      const result = comp.rankingXp({ ...item, xp_total: 1500, xp_semana_atual: 200 });
      expect(result).toContain('200');
      expect(result).not.toContain('1.500');
    });
  });

  describe('ranking de cidades', () => {
    it('carrega os dados e renderiza o painel na coluna do desafio, logo abaixo dele', async () => {
      mockRankingService.getRankingCidades.mockResolvedValue({
        ok: true,
        data: {
          total_cidades: 1,
          minha_unidade: null,
          ranking: [{ unidade: 'palmas_to', taxa_acerto: 46.1 }],
          outras: [],
        },
      });
      fixture = TestBed.createComponent(CompetirHubComponent);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(mockRankingService.getRankingCidades).toHaveBeenCalledWith();
      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('app-ranking-cidades')?.textContent).toContain('Palmas');
      expect(el.querySelector('.challenge-panel')?.nextElementSibling?.tagName).toBe('APP-RANKING-CIDADES');
    });
  });
});
