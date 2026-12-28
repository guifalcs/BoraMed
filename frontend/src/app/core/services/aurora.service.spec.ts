import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { EventoAurora } from '../models/aurora.types';
import { AuroraService } from './aurora.service';
import { SupabaseService } from './supabase.service';

const CORPO = { mensagem: 'oi', conversa_id: null, tentativa_resposta_id: null };
const FIM = { tipo: 'fim', dado: { conversa_id: 'c1', uso: null } };

/** Resposta em streaming com os bytes cortados onde o teste mandar. */
function corrente(pedacos: string[]): Response {
  const cod = new TextEncoder();
  return new Response(new ReadableStream({ start(c) { pedacos.forEach((p) => c.enqueue(cod.encode(p))); c.close(); } }));
}
const recusa = (status: number, corpo: unknown) => ({ data: null, error: { context: new Response(JSON.stringify(corpo), { status }) } });
const linha = (e: unknown) => `data: ${JSON.stringify(e)}\n\n`;

describe('AuroraService.perguntar', () => {
  let invoke: ReturnType<typeof vi.fn>;
  let service: AuroraService;
  const perguntar = async () => {
    const eventos: EventoAurora[] = [];
    const fim = await service.perguntar(CORPO, (e) => eventos.push(e), new AbortController().signal);
    return { eventos, fim };
  };

  beforeEach(() => {
    invoke = vi.fn();
    TestBed.configureTestingModule({ providers: [{ provide: SupabaseService, useValue: { client: { functions: { invoke } } } }] });
    service = TestBed.inject(AuroraService);
  });

  it('entrega os eventos mesmo com a rede cortando no meio de um deles', async () => {
    const tudo = linha({ tipo: 'acao', dado: 'Consultando' }) + linha({ tipo: 'texto', dado: 'É a via.' }) + linha(FIM);
    invoke.mockResolvedValue({ data: corrente([tudo.slice(0, 9), tudo.slice(9, 50), tudo.slice(50)]), error: null });

    const { eventos, fim } = await perguntar();

    expect(invoke).toHaveBeenCalledWith('aurora-chat', { body: CORPO, signal: expect.any(AbortSignal) });
    expect(eventos).toEqual([{ tipo: 'acao', dado: 'Consultando' }, { tipo: 'texto', dado: 'É a via.' }]);
    expect(fim).toEqual(FIM.dado);
  });

  it('limite chega com o motivo e o uso', async () => {
    invoke.mockResolvedValue(recusa(429, { erro: 'semana', uso: { nivel: 'essencial' } }));
    await expect(perguntar()).rejects.toMatchObject({ motivo: 'semana', uso: { nivel: 'essencial' } });
  });

  it('erro no meio, corrente cortada e sem rede viram recusa', async () => {
    invoke.mockResolvedValueOnce({ data: corrente([linha({ tipo: 'erro', dado: null })]), error: null });
    await expect(perguntar()).rejects.toMatchObject({ motivo: 'falha' });
    invoke.mockResolvedValueOnce({ data: corrente([linha({ tipo: 'texto', dado: 'É' })]), error: null });
    await expect(perguntar()).rejects.toMatchObject({ motivo: 'rede' });
    invoke.mockResolvedValueOnce({ data: null, error: { context: new TypeError('Failed to fetch') } });
    await expect(perguntar()).rejects.toMatchObject({ motivo: 'rede' });
  });

  it('espera a vez quando a resposta abandonada ainda está terminando', async () => {
    vi.useFakeTimers();
    invoke.mockResolvedValueOnce(recusa(409, { erro: 'ocupada' })).mockResolvedValueOnce({ data: corrente([linha(FIM)]), error: null });
    const p = perguntar();
    await vi.advanceTimersByTimeAsync(700);
    vi.useRealTimers();
    expect((await p).fim).toEqual(FIM.dado);
    expect(invoke).toHaveBeenCalledTimes(2);
  });
});
