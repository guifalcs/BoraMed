import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ditar, podeDitar } from './ditado.util';

class Falso {
  static atual: Falso;
  lang = '';
  continuous = false;
  onresult?: (e: unknown) => void;
  onerror?: (e: unknown) => void;
  onend?: () => void;
  start = vi.fn();
  stop = vi.fn(() => this.onend?.());
  abort = vi.fn(() => this.onend?.());
  constructor() {
    Falso.atual = this;
  }
  ouve(...trechos: string[]) {
    this.onresult?.({ results: trechos.map((transcript) => [{ transcript }]) });
  }
}

describe('ditado', () => {
  const ouvido = vi.fn(), fim = vi.fn();
  beforeEach(() => {
    ouvido.mockClear();
    fim.mockClear();
    vi.stubGlobal('webkitSpeechRecognition', Falso);
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('só existe onde o navegador tem reconhecimento de voz', () => {
    expect(podeDitar()).toBe(true);
    vi.stubGlobal('webkitSpeechRecognition', undefined);
    expect(podeDitar()).toBe(false);
  });

  it('entrega tudo o que foi dito, em português, com um espaço entre os trechos', () => {
    ditar(ouvido, fim);
    Falso.atual.ouve('por que a insulina', ' abaixa o potássio');
    expect(ouvido).toHaveBeenLastCalledWith('por que a insulina abaixa o potássio');
    expect([Falso.atual.lang, Falso.atual.continuous]).toEqual(['pt-BR', false]);
  });

  it('avisa por que parou, uma vez só', () => {
    ditar(ouvido, fim);
    Falso.atual.onerror?.({ error: 'not-allowed' });
    Falso.atual.onend?.();
    Falso.atual.onend?.();
    expect(fim.mock.calls).toEqual([['O microfone está bloqueado. Libere nas permissões do navegador.']]);
  });

  it('cancelar termina sem erro e ignora o que chegar depois', () => {
    const d = ditar(ouvido, fim);
    d.cancelar();
    Falso.atual.ouve('atrasado');
    expect(fim.mock.calls).toEqual([['']]);
    expect(ouvido).not.toHaveBeenCalled();
  });
});
