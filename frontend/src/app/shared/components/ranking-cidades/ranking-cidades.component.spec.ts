import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RankingCidadesComponent } from './ranking-cidades.component';
import type { CidadeRanking, RankingCidades } from '../../../core/models/gamificacao';

const cidade = (unidade: string, taxa_acerto: number): CidadeRanking => ({ unidade, taxa_acerto });

const ranking: CidadeRanking[] = [
  cidade('abaetetuba_pa', 87),
  cidade('manacapuru_am', 56.2),
  cidade('ipatinga_mg', 52.2),
  cidade('maceio_al', 47.3),
  cidade('palmas_to', 46.1),
  cidade('porto_nacional_to', 41.1),
];
const outras = ['itabuna_ba', 'redencao_pa', 'salvador_ba'];

describe('RankingCidadesComponent', () => {
  let fixture: ComponentFixture<RankingCidadesComponent>;

  function montar(dados: RankingCidades | null, extra: { carregando?: boolean; erro?: string | null } = {}): HTMLElement {
    fixture = TestBed.createComponent(RankingCidadesComponent);
    fixture.componentRef.setInput('dados', dados);
    fixture.componentRef.setInput('carregando', extra.carregando ?? false);
    fixture.componentRef.setInput('erro', extra.erro ?? null);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const dados = (minha: string | null, r = ranking, o = outras): RankingCidades => ({
    total_cidades: r.length + o.length,
    minha_unidade: minha,
    ranking: r,
    outras: o,
  });

  const texto = (n: Element | null | undefined) => n?.textContent?.replace(/\s+/g, ' ').trim();
  const nomes = (el: HTMLElement) => Array.from(el.querySelectorAll('.cidade-nome-txt')).map((n) => texto(n));
  const chips = (el: HTMLElement) => Array.from(el.querySelectorAll('.chip')).map((n) => texto(n));
  const rodape = (el: HTMLElement) => texto(el.querySelector('.cidades-aviso'));

  beforeEach(() => TestBed.configureTestingModule({ imports: [RankingCidadesComponent], providers: [provideRouter([])] }));

  it('mostra o total em número grande e o subtítulo de aproveitamento', () => {
    const el = montar(dados(null));
    expect(el.querySelector('h2')!.textContent).toBe('BoraMed pelo Brasil');
    expect(el.querySelector('.cidades-num')!.textContent).toBe('9');
    expect(el.querySelector('.cidades-total-rotulo')!.textContent).toBe('cidades');
    expect(texto(el.querySelector('.cidades-head-texto p'))).toBe('Aproveitamento dos estudantes de cada cidade nos simulados.');
  });

  it('trata o singular no total', () => {
    const el = montar({ total_cidades: 1, minha_unidade: null, ranking: [], outras: ['palmas_to'] });
    expect(el.querySelector('.cidades-total-rotulo')!.textContent).toBe('cidade');
  });

  it('lista o top 5 na ordem do servidor com posição, taxa arredondada e barra absoluta', () => {
    const el = montar(dados(null));
    expect(nomes(el)).toEqual(['Abaetetuba', 'Manacapuru', 'Ipatinga', 'Maceió', 'Palmas']);
    expect(Array.from(el.querySelectorAll('.cidade-pct')).map((n) => n.firstChild!.textContent)).toEqual([
      '87%', '56%', '52%', '47%', '46%',
    ]);
    expect(Array.from(el.querySelectorAll('.cidade-pos')).map((n) => texto(n))).toEqual([
      'Posição #1', 'Posição #2', 'Posição #3', 'Posição #4', 'Posição #5',
    ]);
    const larguras = Array.from(el.querySelectorAll<HTMLElement>('.cidade-barra span')).map((s) => s.style.width);
    expect(larguras).toEqual(['87%', '56%', '52%', '47%', '46%']);
    expect(el.querySelector('.cidade-gap')).toBeNull();
  });

  it('não mostra contagens de estudantes nem de questões', () => {
    const el = montar(dados('palmas_to'));
    expect(el.querySelector('.cidade-qtd')).toBeNull();
    expect(el.textContent).not.toMatch(/\d+ (estudantes?|questões)/);
  });

  it('marca a cidade do aluno no top com selo e fundo de minha linha', () => {
    const el = montar(dados('palmas_to'));
    const minha = el.querySelector('.minha-row')!;
    expect(minha.textContent).toContain('Palmas');
    expect(minha.textContent).toContain('Sua cidade');
    expect(el.querySelectorAll('.minha-row').length).toBe(1);
  });

  it('cidade do aluno fora do top 5 aparece depois de "···" com a posição real', () => {
    const el = montar(dados('porto_nacional_to'));
    expect(nomes(el)).toEqual(['Abaetetuba', 'Manacapuru', 'Ipatinga', 'Maceió', 'Palmas', 'Porto Nacional']);
    const itens = Array.from(el.querySelectorAll('.cidades-lista > li'));
    expect(texto(itens[5])).toBe('···');
    expect(texto(itens[6])).toContain('Posição #6');
    expect(itens[6].classList.contains('minha-row')).toBe(true);
    expect(texto(itens[6])).toContain('41%');
  });

  it('mostra as demais cidades em chips, sem reordenar', () => {
    const el = montar(dados(null));
    expect(chips(el)).toEqual(['Itabuna BA', 'Redenção PA', 'Salvador BA']);
    expect(el.querySelector('.cidades-mais-titulo')!.textContent).toBe('E também em');
  });

  it('destaca a cidade do aluno entre os chips', () => {
    const el = montar(dados('redencao_pa'));
    expect(el.querySelector('.minha-row')).toBeNull();
    expect(texto(el.querySelector('.chip--minha'))).toContain('Redenção');
    expect(texto(el.querySelector('.chip--minha'))).toContain('Sua cidade');
  });

  it('limita os chips e resume o resto em "Mais N cidades", sem esconder a cidade do aluno', () => {
    const extras = ['abaetetuba_pa', 'araguaina_to', 'braganca_pa', 'cabedelo_pb', 'contagem_mg', 'garanhuns_pe', 'guanambi_ba',
      'itabuna_ba', 'itajuba_mg', 'maraba_pa', 'parnaiba_pi', 'santa_ines_ma', 'salvador_ba', 'maceio_al', 'teresina_pi']; // 15
    let el = montar(dados(null, ranking, extras));
    expect(chips(el).length).toBe(13);
    expect(chips(el).at(-1)).toBe('Mais 3 cidades');

    el = montar(dados('teresina_pi', ranking, extras)); // 15ª: fora do corte, mas fica visível
    expect(texto(el.querySelector('.chip--minha'))).toContain('Teresina');
    expect(chips(el).at(-1)).toBe('Mais 2 cidades');

    el = montar(dados(null, ranking, extras.slice(0, 13)));
    expect(chips(el).at(-1)).toBe('Mais 1 cidade');
  });

  it('rodapé informa a taxa da cidade do aluno quando ela está no ranking', () => {
    expect(rodape(montar(dados('palmas_to')))).toBe('Palmas acerta 46% das questões. Cada simulado conta para a sua cidade.');
  });

  it('rodapé explica o requisito quando a cidade do aluno ainda não entrou', () => {
    expect(rodape(montar(dados('itabuna_ba')))).toBe(
      'Itabuna entra no ranking quando tiver 2 estudantes com simulados finalizados.',
    );
  });

  it('pede a cidade no perfil quando minha_unidade é nula', () => {
    const el = montar(dados(null));
    expect(rodape(el)).toContain('Informe a cidade da sua faculdade no perfil para representar sua cidade.');
    expect(el.querySelector('.cidades-aviso a')!.getAttribute('href')).toBe('/dashboard/perfil');
  });

  it('sem cidade qualificada mostra só os chips e a explicação do ranking', () => {
    const el = montar(dados(null, [], outras));
    expect(el.querySelector('.cidades-lista')).toBeNull();
    expect(texto(el.querySelector('.cidades-vazio'))).toBe('O ranking aparece quando as cidades tiverem simulados finalizados.');
    expect(chips(el)).toEqual(['Itabuna BA', 'Redenção PA', 'Salvador BA']);
  });

  it('mostra "Nenhuma cidade ainda" quando não há cidades', () => {
    const el = montar({ total_cidades: 0, minha_unidade: null, ranking: [], outras: [] });
    expect(el.textContent).toContain('Nenhuma cidade ainda');
    expect(el.querySelector('.cidade-row')).toBeNull();
  });

  it('mostra o esqueleto ao carregar e o erro com Tentar novamente', () => {
    let el = montar(null, { carregando: true });
    expect(el.querySelectorAll('.cidades-skel').length).toBe(5);
    expect(el.querySelector('section')!.getAttribute('aria-busy')).toBe('true');
    expect(el.querySelector('.cidades-num')).toBeNull();

    el = montar(null, { erro: 'Falhou' });
    const emitido = vi.fn();
    fixture.componentInstance.tentarDeNovo.subscribe(emitido);
    expect(el.querySelector('[role="alert"]')!.textContent).toContain('Falhou');
    el.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    expect(emitido).toHaveBeenCalledTimes(1);
  });
});
