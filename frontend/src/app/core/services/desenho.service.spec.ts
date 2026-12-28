import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { criarTraco } from '../../shared/utils/traco';
import { DesenhoService } from './desenho.service';

const a = criarTraco({ cor: '#2563eb', pontos: [[0, 0, 0.5], [10, 10, 0.7]] });
const b = criarTraco({ tipo: 'texto', cor: '#16a34a', espessura: 5, texto: 'IAM', pontos: [[5, 5]] });

describe('DesenhoService', () => {
  let service: DesenhoService;

  beforeEach(() => {
    sessionStorage.clear();
    service = TestBed.inject(DesenhoService);
    service.iniciar('t1');
  });

  it('guarda cada questão separada e restaura ao recarregar', () => {
    service.alterar('q1', [a]);
    service.alterar('q2', [b]);
    service.encerrar();
    expect(service.tracos('q1')).toEqual([]);

    service.iniciar('t1');
    expect(service.tracos('q1')).toEqual([a]);
    expect(service.tracos('q2')).toEqual([b]);
  });

  it('não mistura tentativas', () => {
    service.alterar('q1', [a]);
    service.iniciar('t2');
    expect(service.tracos('q1')).toEqual([]);
  });

  it('desfaz passo a passo, inclusive o limpar', () => {
    service.alterar('q1', [a]);
    service.alterar('q1', [a, b]);
    service.alterar('q1', []);
    service.desfazer('q1');
    expect(service.tracos('q1')).toEqual([a, b]);
    service.desfazer('q1');
    service.desfazer('q1');
    expect(service.tracos('q1')).toEqual([]);
    expect(service.podeDesfazer('q1')).toBe(false);
  });

  it('refaz o que desfez, até a próxima mudança', () => {
    service.alterar('q1', [a]);
    service.alterar('q1', [a, b]);
    service.desfazer('q1');
    service.desfazer('q1');
    service.refazer('q1');
    expect(service.tracos('q1')).toEqual([a]);
    service.refazer('q1');
    expect(service.tracos('q1')).toEqual([a, b]);

    service.desfazer('q1');
    service.alterar('q1', []);
    expect(service.podeRefazer('q1')).toBe(false);
  });

  it('o pincel tem cor própria, e mexer na cor com a borracha devolve o lápis', () => {
    service.mudarEstilo({ cor: '#123456' });
    service.ferramenta.set('pincel');
    expect(service.cor()).not.toBe('#123456');
    service.ferramenta.set('borracha');
    service.mudarEstilo({ cor: '#654321' });
    expect([service.ferramenta(), service.cor()]).toEqual(['lapis', '#654321']);
  });

  it('lista as cores livres usadas, sem as três da barra', () => {
    service.alterar('q1', [a, b]);
    expect(service.coresUsadas()).toEqual(['#16a34a']);
  });

  it('um arrastar da borracha é um passo só', () => {
    service.alterar('q1', [a, b]);
    service.alterar('q1', [b]);
    service.alterar('q1', [], false);
    service.desfazer('q1');
    expect(service.tracos('q1')).toEqual([a, b]);
  });

  it('finalizar apaga o que estava salvo desta tentativa', () => {
    service.alterar('q1', [a]);
    sessionStorage.setItem('bm_eliminadas_t1', '[]');
    service.apagarTudo();
    expect(Object.keys(sessionStorage)).toEqual(['bm_eliminadas_t1']);
  });

  it('abre a prova mesmo com o rascunho corrompido', () => {
    sessionStorage.setItem('bm_desenho_t1_q1', '{quebrado');
    service.iniciar('t1');
    expect(service.tracos('q1')).toEqual([]);
  });
});
