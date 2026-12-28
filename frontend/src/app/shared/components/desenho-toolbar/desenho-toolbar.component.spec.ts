import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DesenhoService } from '../../../core/services/desenho.service';
import { GrifoRenderService } from '../../../core/services/grifo-render.service';
import { GrifoService } from '../../../core/services/grifo.service';
import { ModalService } from '../../../core/services/modal.service';
import { criarTraco } from '../../utils/traco';
import { DesenhoCamadaComponent } from '../desenho-camada/desenho-camada.component';
import { DesenhoToolbarComponent } from './desenho-toolbar.component';

@Component({
  standalone: true,
  imports: [DesenhoCamadaComponent, DesenhoToolbarComponent],
  template: `
    <header>Cabeçalho</header>
    <main data-folha>
      <app-desenho-camada questaoId="q1" />
      <button>Próxima</button>
      <textarea></textarea>
    </main>
    <app-desenho-toolbar data-folha questaoId="q1" />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class ProvaComponent {}

describe('Lápis: atalhos e saídas', () => {
  let fixture: ComponentFixture<ProvaComponent>;
  let el: HTMLElement;
  let desenho: DesenhoService;
  let grifo: GrifoService;

  beforeEach(async () => {
    sessionStorage.clear();
    fixture = TestBed.createComponent(ProvaComponent);
    el = fixture.nativeElement as HTMLElement;
    document.body.replaceChildren(el);
    desenho = TestBed.inject(DesenhoService);
    grifo = TestBed.inject(GrifoService);
    desenho.iniciar('t1');
    await fixture.whenStable();
  });

  const teclar = (key: string, extras: KeyboardEventInit = {}, alvo: EventTarget = document.body) => {
    const evento = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extras });
    alvo.dispatchEvent(evento);
    return evento;
  };
  const tocar = (seletor: string) =>
    el.querySelector(seletor)!.dispatchEvent(new Event('pointerup', { bubbles: true }));

  it('L pega o lápis, Shift + L a borracha, e repetir a tecla guarda', () => {
    teclar('l');
    expect([desenho.modoAtivo(), desenho.ferramenta()]).toEqual([true, 'lapis']);
    teclar('L', { shiftKey: true });
    expect([desenho.modoAtivo(), desenho.ferramenta()]).toEqual([true, 'borracha']);
    teclar('l');
    expect([desenho.modoAtivo(), desenho.ferramenta()]).toEqual([true, 'lapis']);
    teclar('l');
    expect(desenho.modoAtivo()).toBe(false);
  });

  it('não toma o Ctrl + L do navegador nem a letra digitada na resposta', () => {
    expect(teclar('l', { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(teclar('l', {}, el.querySelector('textarea')!).defaultPrevented).toBe(false);
    expect(desenho.modoAtivo()).toBe(false);
  });

  it('Ctrl + Z desfaz só com o lápis na mão', () => {
    desenho.alterar('q1', [criarTraco({ cor: '#0a1033', pontos: [[0, 0]] })]);
    teclar('z', { ctrlKey: true });
    expect(desenho.tracos('q1')).toHaveLength(1);
    teclar('l');
    teclar('z', { ctrlKey: true });
    expect(desenho.tracos('q1')).toHaveLength(0);
  });

  it('Esc guarda o lápis e o marca-texto; com diálogo aberto, é do diálogo', () => {
    TestBed.inject(GrifoRenderService).registrar(el, 'q1', 'enunciado');
    const modal = TestBed.inject(ModalService);
    const dialogo = document.createElement('div');
    desenho.modoAtivo.set(true);
    grifo.modoAtivo.set(true);

    modal.abrir(dialogo);
    teclar('Escape');
    expect([desenho.modoAtivo(), grifo.modoAtivo()]).toEqual([true, true]);

    modal.fechar(dialogo);
    teclar('Escape');
    expect([desenho.modoAtivo(), grifo.modoAtivo()]).toEqual([false, false]);
  });

  it('tocar fora da folha guarda o lápis; na folha, na navegação e no estojo, não', () => {
    desenho.modoAtivo.set(true);
    tocar('app-desenho-camada');
    tocar('main button');
    tocar('app-desenho-toolbar button');
    expect(desenho.modoAtivo()).toBe(true);
    tocar('header');
    expect(desenho.modoAtivo()).toBe(false);
  });

  it('as letras das ferramentas só valem com o lápis na mão', () => {
    expect(teclar('t').defaultPrevented).toBe(false);
    teclar('l');
    teclar('p');
    expect(desenho.ferramenta()).toBe('pincel');
    teclar('f');
    expect(desenho.ferramenta()).toBe('retangulo');
    teclar('v');
    expect(desenho.ferramenta()).toBe('mover');
  });

  describe('na folha', () => {
    // jsdom não tem PointerEvent nem captura; o cartão fica em (0, 0).
    const ponteiro = (tipo: string, x: number, y: number, extras: MouseEventInit = {}) => {
      const e = new MouseEvent(tipo, { clientX: x, clientY: y, bubbles: true, ...extras });
      Object.assign(e, { pointerId: 1, pointerType: 'mouse' });
      el.querySelector('app-desenho-camada')!.dispatchEvent(e);
    };
    const arrastar = (x1: number, y1: number, x2: number, y2: number, extras: MouseEventInit = {}) => {
      ponteiro('pointerdown', x1, y1, extras);
      ponteiro('pointermove', x2, y2, extras);
      ponteiro('pointerup', x2, y2, extras);
    };
    const escrever = async (texto: string) => {
      const campo = el.querySelector<HTMLTextAreaElement>('app-desenho-camada textarea')!;
      campo.value = texto;
      campo.dispatchEvent(new Event('input'));
      campo.dispatchEvent(new Event('blur'));
      await fixture.whenStable();
    };

    beforeEach(() => {
      (el.querySelector('app-desenho-camada') as HTMLElement).setPointerCapture = () => undefined;
      desenho.modoAtivo.set(true);
    });

    it('forma guarda os dois cantos, Shift faz quadrado e toque sem arrastar não cria nada', () => {
      desenho.ferramenta.set('retangulo');
      arrastar(10, 10, 60, 30);
      arrastar(10, 10, 60, 30, { shiftKey: true });
      arrastar(80, 80, 81, 81);
      expect(desenho.tracos('q1').map((t) => t.pontos)).toEqual([
        [[10, 10], [60, 30]],
        [[10, 10], [60, 60]],
      ]);
    });

    describe('forma automática', () => {
      beforeEach(() => vi.useFakeTimers());
      afterEach(() => vi.useRealTimers());

      const circular = () => {
        ponteiro('pointerdown', 180, 100);
        for (let i = 1; i <= 40; i++) {
          const a = (i / 40) * 2 * Math.PI;
          ponteiro('pointermove', 100 + 80 * Math.cos(a), 100 + 77 * Math.sin(a));
        }
      };

      it('segurar no fim troca o traço; o primeiro desfazer devolve o original', () => {
        circular();
        vi.advanceTimersByTime(300);
        ponteiro('pointermove', 181, 101); // tremor de mão parada não recomeça a contagem
        vi.advanceTimersByTime(250);
        ponteiro('pointermove', 190, 120); // soltar treme: a forma não anda
        ponteiro('pointerup', 190, 120);
        expect(desenho.tracos('q1').map((t) => t.tipo)).toEqual(['elipse']);
        desenho.desfazer('q1');
        expect(desenho.tracos('q1').map((t) => t.tipo)).toEqual(['lapis']);
        desenho.desfazer('q1');
        expect(desenho.tracos('q1')).toEqual([]);
      });

      it('com o pincel, só a linha reta, e ela continua transparente', () => {
        desenho.ferramenta.set('pincel');
        circular();
        vi.advanceTimersByTime(600);
        ponteiro('pointerup', 180, 100);
        ponteiro('pointerdown', 0, 50);
        for (let x = 5; x <= 200; x += 5) ponteiro('pointermove', x, 50 + 3 * Math.sin(x / 9));
        vi.advanceTimersByTime(600);
        ponteiro('pointerup', 200, 50);
        const [circulo, reta] = desenho.tracos('q1');
        expect([circulo.tipo, reta.tipo]).toEqual(['pincel', 'pincel']);
        expect(circulo.pontos.length).toBeGreaterThan(30);
        expect(new Set(reta.pontos.map((p) => p[1])).size).toBe(1);
      });

      it('soltar sem segurar mantém o traço à mão', () => {
        circular();
        ponteiro('pointerup', 180, 100);
        vi.advanceTimersByTime(2000);
        expect(desenho.tracos('q1').map((t) => t.tipo)).toEqual(['lapis']);
      });
    });

    it('mover leva o traço tocado e é um passo só do desfazer', () => {
      const parado = criarTraco({ cor: '#000000', pontos: [[0, 200], [50, 200]] });
      const levado = criarTraco({ tipo: 'linha', cor: '#000000', pontos: [[0, 0], [50, 0]] });
      desenho.alterar('q1', [parado, levado]);
      desenho.ferramenta.set('mover');
      arrastar(25, 2, 35, 42);
      expect(desenho.tracos('q1').map((t) => t.pontos)).toEqual([parado.pontos, [[10, 40], [60, 40]]]);
      desenho.desfazer('q1');
      expect(desenho.tracos('q1')).toEqual([parado, levado]);
    });

    it('texto: cria, corrige ao tocar nele e some se ficar vazio', async () => {
      desenho.ferramenta.set('texto');
      await fixture.whenStable();
      arrastar(100, 100, 100, 100);
      await escrever('IAM');
      expect(desenho.tracos('q1').map((t) => t.texto)).toEqual(['IAM']);

      arrastar(110, 100, 110, 100);
      await escrever('IAM com supra');
      expect(desenho.tracos('q1').map((t) => t.texto)).toEqual(['IAM com supra']);

      arrastar(110, 100, 110, 100);
      await escrever('  ');
      expect(desenho.tracos('q1')).toEqual([]);
    });

    it('depois da caneta o dedo não risca, mas ainda abre texto', async () => {
      const dedo = (tipo: string) => {
        const e = new MouseEvent(tipo, { clientX: 50, clientY: 50, bubbles: true });
        Object.assign(e, { pointerId: 2, pointerType: 'touch' });
        el.querySelector('app-desenho-camada')!.dispatchEvent(e);
      };
      desenho.usaCaneta.set(true);
      desenho.ferramenta.set('lapis');
      dedo('pointerdown');
      dedo('pointerup');
      expect(desenho.tracos('q1')).toEqual([]);

      desenho.ferramenta.set('texto');
      await fixture.whenStable();
      dedo('pointerdown');
      dedo('pointerup');
      await escrever('ECG');
      expect(desenho.tracos('q1').map((t) => t.texto)).toEqual(['ECG']);
    });

    it('trocar de ferramenta com o texto aberto não perde o que foi escrito', async () => {
      desenho.ferramenta.set('texto');
      await fixture.whenStable();
      arrastar(100, 100, 100, 100);
      const campo = el.querySelector<HTMLTextAreaElement>('app-desenho-camada textarea')!;
      campo.value = 'Troponina';
      campo.dispatchEvent(new Event('input'));
      desenho.ferramenta.set('lapis');
      await fixture.whenStable();
      expect(desenho.tracos('q1').map((t) => t.texto)).toEqual(['Troponina']);
    });
  });
});
