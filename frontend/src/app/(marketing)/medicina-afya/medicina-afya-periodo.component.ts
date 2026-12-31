import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { SeoService } from '../../core/seo/seo.service';
import { MedicinaAfyaShellComponent, TrilhaItem, marcarNaoEncontrado } from './medicina-afya-shell.component';
import {
  PERIODOS,
  caminhoDisciplina,
  caminhoPeriodo,
  descricaoPeriodo,
  disciplinasDoPeriodo,
  eixoDa,
  formatarNumero,
  periodoPorSlug,
  totalQuestoes,
  tituloPeriodo,
} from './medicina-afya.data';

interface PaginaPeriodo {
  readonly numero: number;
  readonly questoes: string;
  readonly disciplinas: readonly {
    readonly sigla: string;
    readonly nome: string;
    readonly resumo: string;
    readonly questoes: string;
    readonly temas: number;
    readonly caminho: string;
  }[];
  readonly vizinhos: readonly { readonly nome: string; readonly caminho: string }[];
}

/** /medicina-afya/3o-periodo: as disciplinas do período e as provas dele. */
@Component({
  selector: 'app-medicina-afya-periodo',
  standalone: true,
  imports: [RouterLink, MedicinaAfyaShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (pagina(); as p) {
      <app-medicina-afya-shell [trilha]="trilha()">
        <h1 class="mb-4 text-3xl font-bold text-gray-900 md:text-4xl">
          {{ p.numero }}º período de medicina Afya: questões e simulados
        </h1>
        <p class="mb-10 text-lg leading-relaxed text-gray-600">
          {{ p.questoes }} questões autorais do {{ p.numero }}º período no modelo das provas da Afya, em
          {{ p.disciplinas.length }} disciplinas. Cada disciplina tem os temas separados para você treinar o que vai
          cair na próxima prova.
        </p>

        <section>
          <h2 class="mb-4 text-xl font-semibold text-gray-900">Disciplinas do {{ p.numero }}º período</h2>
          <div class="space-y-4">
            @for (d of p.disciplinas; track d.caminho) {
              <a
                [routerLink]="d.caminho"
                class="block rounded-2xl border border-gray-100 p-5 transition-colors hover:border-indigo-200 hover:bg-indigo-50/40"
              >
                <h3 class="font-semibold text-gray-900">{{ d.sigla }} · {{ d.nome }}</h3>
                <p class="mt-1 text-sm text-gray-600">{{ d.resumo }}</p>
                <p class="mt-2 text-sm text-gray-500">{{ d.questoes }} questões em {{ d.temas }} temas</p>
              </a>
            }
          </div>
        </section>

        <section class="mt-12 space-y-4 leading-relaxed text-gray-700">
          <h2 class="text-xl font-semibold text-gray-900">Provas do {{ p.numero }}º período</h2>
          <p>
            Ao longo do semestre o aluno passa por avaliações parciais de cada disciplina, as N1 e N2, e pela prova
            integradora, que mistura o conteúdo das disciplinas do período. Treinar por tema durante o semestre e
            fechar com simulados misturados antes da prova é o caminho que mais rende para as duas.
          </p>
          <p>
            Quando sai o gabarito extraoficial de uma prova, ele fica na página de
            <a routerLink="/gabaritos" class="font-semibold text-indigo-600 hover:text-indigo-700">gabaritos</a>
            para você conferir as respostas.
          </p>
          <p>
            Procurando provas antigas do {{ p.numero }}º período? Veja
            <a routerLink="/guias/provas-antigas-afya" class="font-semibold text-indigo-600 hover:text-indigo-700">como treinar no modelo das provas da Afya</a>.
          </p>
        </section>

        <nav aria-label="Outros períodos" class="mt-12">
          <h2 class="mb-3 text-xl font-semibold text-gray-900">Outros períodos</h2>
          <ul class="flex flex-wrap gap-2">
            @for (v of p.vizinhos; track v.caminho) {
              <li>
                <a
                  [routerLink]="v.caminho"
                  class="inline-block rounded-lg bg-gray-50 px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-indigo-50 hover:text-indigo-700"
                >
                  {{ v.nome }}
                </a>
              </li>
            }
          </ul>
        </nav>
      </app-medicina-afya-shell>
    } @else {
      <app-medicina-afya-shell [trilha]="[{ nome: 'Início', caminho: '/' }, { nome: 'Medicina Afya', caminho: '/medicina-afya' }]">
        <h1 class="mb-4 text-3xl font-bold text-gray-900">Página não encontrada</h1>
        <p class="text-lg text-gray-600">
          Esta página não existe ou saiu do ar.
          <a routerLink="/medicina-afya" class="font-semibold text-indigo-600 hover:text-indigo-700">Ver todos os períodos</a>
        </p>
      </app-medicina-afya-shell>
    }
  `,
})
export class MedicinaAfyaPeriodoComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly seo = inject(SeoService);

  protected readonly pagina = signal<PaginaPeriodo | undefined>(undefined);
  protected readonly trilha = signal<readonly TrilhaItem[]>([]);

  constructor() {
    const numero = periodoPorSlug(this.route.snapshot.paramMap.get('periodo') ?? '');
    if (numero === undefined) {
      marcarNaoEncontrado(`/medicina-afya/${this.route.snapshot.paramMap.get('periodo') ?? ''}`);
      return;
    }

    const lista = disciplinasDoPeriodo(numero);
    this.pagina.set({
      numero,
      questoes: formatarNumero(totalQuestoes(lista)),
      disciplinas: lista.map((d) => ({
        sigla: d.sigla,
        nome: d.nome,
        resumo: `${d.sigla} é ${eixoDa(d).resumo}.`,
        questoes: formatarNumero(d.questoes),
        temas: d.temas.length,
        caminho: caminhoDisciplina(d),
      })),
      vizinhos: PERIODOS.filter((p) => p !== numero).map((p) => ({ nome: `${p}º período`, caminho: caminhoPeriodo(p) })),
    });
    this.trilha.set([
      { nome: 'Início', caminho: '/' },
      { nome: 'Medicina Afya', caminho: '/medicina-afya' },
      { nome: `${numero}º período` },
    ]);

    const path = caminhoPeriodo(numero);
    this.seo.update({ title: tituloPeriodo(numero), description: descricaoPeriodo(numero), path });
    this.seo.setBreadcrumbs([
      { name: 'Início', path: '/' },
      { name: 'Medicina Afya', path: '/medicina-afya' },
      { name: `${numero}º período`, path },
    ]);
  }
}
