import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuroraService } from '../../../core/services/aurora.service';
import { AuroraAvaliacaoComponent } from './aurora-avaliacao.component';

describe('AuroraAvaliacaoComponent', () => {
  let avaliar: ReturnType<typeof vi.fn>;
  let minhaAvaliacao: ReturnType<typeof vi.fn>;
  let fixture: ComponentFixture<AuroraAvaliacaoComponent>;
  const el = () => fixture.nativeElement as HTMLElement;
  const acesas = () => el().querySelectorAll('.acesa').length;
  const tocar = (n: number) => el().querySelectorAll('input')[n - 1].dispatchEvent(new Event('change'));

  /** Deixa as promessas do serviço resolverem e a tela redesenhar. */
  const assentar = async () => {
    await new Promise((ok) => setTimeout(ok));
    await fixture.whenStable();
  };

  async function montar(tipo: 'geral' | 'correcao' = 'correcao') {
    fixture = TestBed.createComponent(AuroraAvaliacaoComponent);
    fixture.componentRef.setInput('tipo', tipo);
    fixture.componentRef.setInput(tipo === 'geral' ? 'desde' : 'tentativaRespostaId', tipo === 'geral' ? '2026-12-28' : 'tr1');
    await assentar();
  }

  beforeEach(() => {
    avaliar = vi.fn().mockResolvedValue(undefined);
    minhaAvaliacao = vi.fn().mockResolvedValue(null);
    TestBed.configureTestingModule({ providers: [{ provide: AuroraService, useValue: { avaliar, minhaAvaliacao } }] });
  });

  it('a nota salva no toque e só depois aparece o campo do relato', async () => {
    await montar();
    expect(minhaAvaliacao).toHaveBeenCalledWith('correcao', { tentativaRespostaId: 'tr1', desde: null });
    expect(el().querySelector('textarea')).toBeNull();
    tocar(4);
    await assentar();
    expect(avaliar).toHaveBeenCalledWith('correcao', 4, null, 'tr1');
    expect(acesas()).toBe(4);
    expect(el().querySelector('form')?.textContent).toContain('a equipe do BoraMed vê também esta correção');
  });

  it('relato vai com a nota e fecha o campo', async () => {
    await montar();
    tocar(2);
    await assentar();
    const campo = el().querySelector('textarea')!;
    campo.value = '  Faltou o mecanismo.  ';
    campo.dispatchEvent(new Event('input'));
    el().querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await assentar();
    expect(avaliar).toHaveBeenLastCalledWith('correcao', 2, 'Faltou o mecanismo.', 'tr1');
    expect(el().querySelector('textarea')).toBeNull();
    expect(el().textContent).toContain('Relato enviado. Obrigado!');
  });

  it('mudou de ideia rápido: grava em ordem, a última por último', async () => {
    let soltar!: () => void;
    avaliar.mockReturnValueOnce(new Promise<void>((ok) => (soltar = ok)));
    await montar();
    tocar(1);
    tocar(5);
    await Promise.resolve();
    expect(avaliar).toHaveBeenCalledTimes(1);
    soltar();
    await assentar();
    expect(avaliar.mock.calls.map((c) => c[1])).toEqual([1, 5]);
    expect(acesas()).toBe(5);
  });

  it('não salvou: volta para a nota anterior e avisa', async () => {
    minhaAvaliacao.mockResolvedValue({ estrelas: 3, relato: null });
    avaliar.mockRejectedValue(new Error('rede'));
    await montar();
    expect(acesas()).toBe(3);
    tocar(5);
    await assentar();
    expect(acesas()).toBe(3);
    expect(el().textContent).toContain('Não deu para salvar. Tente de novo.');
  });

  it('geral: quem volta na mesma semana vê a nota e pode completar o relato', async () => {
    minhaAvaliacao.mockResolvedValue({ estrelas: 5, relato: 'Gostei' });
    await montar('geral');
    expect(minhaAvaliacao).toHaveBeenCalledWith('geral', { tentativaRespostaId: null, desde: '2026-12-28' });
    expect(el().textContent).toContain('Sua avaliação');
    expect(el().querySelector('textarea')!.value).toBe('Gostei');
    expect(el().textContent).toContain('Suas conversas não vão junto.');
  });
});
