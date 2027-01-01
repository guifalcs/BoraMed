import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SeoService } from '../../core/seo/seo.service';
import { MedicinaAfyaShellComponent } from './medicina-afya-shell.component';
import {
  DESCRICAO_HUB,
  PERIODOS,
  TITULO_HUB,
  caminhoDisciplina,
  caminhoPeriodo,
  disciplinasDoPeriodo,
  formatarNumero,
  totalQuestoes,
} from './medicina-afya.data';

/** /medicina-afya: porta de entrada que liga todos os períodos e disciplinas. */
@Component({
  selector: 'app-medicina-afya-hub',
  standalone: true,
  imports: [RouterLink, MedicinaAfyaShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-medicina-afya-shell [trilha]="trilha">
      <h1 class="mb-4 text-3xl font-bold text-gray-900 md:text-4xl">Medicina Afya: questões e simulados por período</h1>
      <p class="mb-10 text-lg leading-relaxed text-gray-600">
        {{ total }} questões autorais no modelo das provas da Afya, organizadas por período, disciplina e tema. Escolha o
        seu período para ver as disciplinas e os temas com questões.
      </p>

      <div class="space-y-6">
        @for (p of periodos; track p.numero) {
          <section class="rounded-2xl border border-gray-100 p-6">
            <h2 class="mb-1 text-xl font-semibold text-gray-900">
              <a [routerLink]="p.caminho" class="hover:text-indigo-700">{{ p.numero }}º período</a>
            </h2>
            <p class="mb-3 text-sm text-gray-500">{{ p.questoes }} questões</p>
            <ul class="flex flex-wrap gap-2">
              @for (d of p.disciplinas; track d.caminho) {
                <li>
                  <a
                    [routerLink]="d.caminho"
                    class="inline-block rounded-lg bg-gray-50 px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    {{ d.sigla }}
                  </a>
                </li>
              }
            </ul>
          </section>
        }
      </div>

      <section class="mt-12 space-y-3 leading-relaxed text-gray-700">
        <h2 class="text-xl font-semibold text-gray-900">Outros materiais</h2>
        <p>
          <a routerLink="/gabaritos" class="font-semibold text-indigo-600 hover:text-indigo-700">Gabaritos extraoficiais</a>
          das provas, para conferir as respostas assim que são publicados.
        </p>
        <p>
          <a routerLink="/guias/provas-antigas-afya" class="font-semibold text-indigo-600 hover:text-indigo-700">Provas antigas da Afya</a>: o que aproveitar delas e como treinar no
          modelo das provas com questões autorais.
        </p>
        <p>
          <a routerLink="/guias" class="font-semibold text-indigo-600 hover:text-indigo-700">Guias de estudo</a>
          sobre como funcionam as avaliações e como montar a rotina de treino.
        </p>
      </section>
    </app-medicina-afya-shell>
  `,
})
export class MedicinaAfyaHubComponent {
  private readonly seo = inject(SeoService);

  protected readonly trilha = [{ nome: 'Início', caminho: '/' }, { nome: 'Medicina Afya' }];
  protected readonly total = formatarNumero(totalQuestoes());
  protected readonly periodos = PERIODOS.map((numero) => {
    const lista = disciplinasDoPeriodo(numero);
    return {
      numero,
      caminho: caminhoPeriodo(numero),
      questoes: formatarNumero(totalQuestoes(lista)),
      disciplinas: lista.map((d) => ({ sigla: d.sigla, caminho: caminhoDisciplina(d) })),
    };
  });

  constructor() {
    this.seo.update({ title: TITULO_HUB, description: DESCRICAO_HUB, path: '/medicina-afya' });
    this.seo.setBreadcrumbs([
      { name: 'Início', path: '/' },
      { name: 'Medicina Afya', path: '/medicina-afya' },
    ]);
  }
}
