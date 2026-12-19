import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RankingService } from './ranking.service';
import { SupabaseService } from './supabase.service';

describe('RankingService.getRankingCidades', () => {
  const rpc = vi.fn();

  beforeEach(() => {
    rpc.mockReset();
    TestBed.configureTestingModule({
      providers: [RankingService, { provide: SupabaseService, useValue: { client: { rpc } } }],
    });
  });

  it('chama a RPC sem argumentos e normaliza o resultado', async () => {
    rpc.mockResolvedValue({
      data: {
        total_cidades: 2,
        minha_unidade: 'palmas_to',
        ranking: [
          { unidade: 'palmas_to', taxa_acerto: 46.1 },
          { unidade: 7 },
        ],
        outras: ['ipatinga_mg', 3, 'maceio_al'],
      },
      error: null,
    });

    const result = await TestBed.inject(RankingService).getRankingCidades();

    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith('get_ranking_cidades');
    expect(result).toEqual({
      ok: true,
      data: {
        total_cidades: 2,
        minha_unidade: 'palmas_to',
        ranking: [{ unidade: 'palmas_to', taxa_acerto: 46.1 }],
        outras: ['ipatinga_mg', 'maceio_al'],
      },
    });
  });

  it('devolve erro amigável quando a RPC falha', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'boom' } });
    expect(await TestBed.inject(RankingService).getRankingCidades()).toEqual({
      ok: false,
      error: 'Não foi possível carregar o ranking de cidades.',
    });
  });
});
