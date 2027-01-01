import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { SeoService } from '../../core/seo/seo.service';
import { MedicinaAfyaShellComponent, TrilhaItem, marcarNaoEncontrado } from './medicina-afya-shell.component';
import {
  DisciplinaSeo,
  EixoSeo,
  FaqSeo,
  caminhoDisciplina,
  caminhoPeriodo,
  descricaoDisciplina,
  disciplinaPorSlug,
  disciplinasDoPeriodo,
  eixoDa,
  faqDisciplina,
  formatarNumero,
  periodoPorSlug,
  tituloDisciplina,
} from './medicina-afya.data';

interface PaginaDisciplina {
  readonly d: DisciplinaSeo;
  readonly eixo: EixoSeo;
  readonly questoes: string;
  readonly faq: readonly FaqSeo[];
  readonly irmas: readonly { readonly sigla: string; readonly caminho: string }[];
  readonly caminhoPeriodo: string;
}

/** /medicina-afya/3o-periodo/soi-3: o que é a disciplina, os temas com questões e como treinar. */
@Component({
  selector: 'app-medicina-afya-disciplina',
  standalone: true,
  imports: [RouterLink, MedicinaAfyaShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (pagina(); as p) {
      <app-medicina-afya-shell [trilha]="trilha()" [chamada]="'Treine ' + p.d.sigla + ' no modelo da prova'">
        <h1 class="mb-4 text-3xl font-bold text-gray-900 md:text-4xl">
          {{ p.d.sigla }} ({{ p.d.periodo }}º período): questões e simulados no modelo Afya
        </h1>
        <p class="mb-10 text-lg leading-relaxed text-gray-600">
          {{ p.questoes }} questões autorais de {{ p.d.nome }} em {{ p.d.temas.length }} temas, todas com comentário,
          para treinar para a N1, a N2 e a integradora do {{ p.d.periodo }}º período.
        </p>

        <div class="space-y-10 leading-relaxed text-gray-700">
          <section class="space-y-3">
            <h2 class="text-xl font-semibold text-gray-900">O que é {{ p.d.sigla }}</h2>
            @for (paragrafo of p.eixo.sobre; track paragrafo) {
              <p>{{ paragrafo }}</p>
            }
          </section>

          @if (p.d.temas.length > 0) {
            <section>
              <h2 class="mb-2 text-xl font-semibold text-gray-900">Temas de {{ p.d.sigla }} com questões</h2>
              <p class="mb-4 text-sm text-gray-500">Do tema com mais questões para o com menos.</p>
              <ul class="divide-y divide-gray-100 rounded-2xl border border-gray-100">
                @for (t of p.d.temas; track t.nome) {
                  <li class="flex items-start justify-between gap-4 px-5 py-3">
                    <span>{{ t.nome }}</span>
                    <span class="shrink-0 text-sm text-gray-500">{{ t.questoes }} questões</span>
                  </li>
                }
              </ul>
            </section>
          }

          <section class="space-y-3">
            <h2 class="text-xl font-semibold text-gray-900">Como treinar para a prova de {{ p.d.sigla }}</h2>
            @for (paragrafo of p.eixo.comoTreinar; track paragrafo) {
              <p>{{ paragrafo }}</p>
            }
          </section>

          <section>
            <h2 class="mb-6 text-xl font-semibold text-gray-900">Perguntas frequentes</h2>
            <div class="space-y-6">
              @for (item of p.faq; track item.pergunta) {
                <div>
                  <h3 class="mb-1 font-semibold text-gray-900">{{ item.pergunta }}</h3>
                  <p class="text-gray-600">{{ item.resposta }}</p>
                </div>
              }
            </div>
            <p class="mt-6 text-sm text-gray-600">
              Procurando provas antigas de {{ p.d.sigla }}? Veja
              <a routerLink="/guias/provas-antigas-afya" class="font-semibold text-indigo-600 hover:text-indigo-700">como treinar no modelo das provas da Afya</a>.
            </p>
          </section>

          @if (p.irmas.length > 0) {
            <nav aria-label="Outras disciplinas do período">
              <h2 class="mb-3 text-xl font-semibold text-gray-900">Outras disciplinas do {{ p.d.periodo }}º período</h2>
              <ul class="flex flex-wrap gap-2">
                @for (i of p.irmas; track i.caminho) {
                  <li>
                    <a
                      [routerLink]="i.caminho"
                      class="inline-block rounded-lg bg-gray-50 px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      {{ i.sigla }}
                    </a>
                  </li>
                }
              </ul>
              <p class="mt-4 text-sm">
                <a [routerLink]="p.caminhoPeriodo" class="font-semibold text-indigo-600 hover:text-indigo-700">
                  ← Ver todo o {{ p.d.periodo }}º período
                </a>
              </p>
            </nav>
          }
        </div>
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
export class MedicinaAfyaDisciplinaComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly seo = inject(SeoService);

  protected readonly pagina = signal<PaginaDisciplina | undefined>(undefined);
  protected readonly trilha = signal<readonly TrilhaItem[]>([]);

  constructor() {
    const params = this.route.snapshot.paramMap;
    const periodo = periodoPorSlug(params.get('periodo') ?? '');
    const d = periodo === undefined ? undefined : disciplinaPorSlug(periodo, params.get('disciplina') ?? '');
    if (!d) {
      marcarNaoEncontrado(`/medicina-afya/${params.get('periodo') ?? ''}/${params.get('disciplina') ?? ''}`);
      return;
    }

    const faq = faqDisciplina(d);
    const doPeriodo = caminhoPeriodo(d.periodo);
    this.pagina.set({
      d,
      eixo: eixoDa(d),
      questoes: formatarNumero(d.questoes),
      faq,
      irmas: disciplinasDoPeriodo(d.periodo)
        .filter((x) => x.slug !== d.slug)
        .map((x) => ({ sigla: x.sigla, caminho: caminhoDisciplina(x) })),
      caminhoPeriodo: doPeriodo,
    });
    this.trilha.set([
      { nome: 'Início', caminho: '/' },
      { nome: 'Medicina Afya', caminho: '/medicina-afya' },
      { nome: `${d.periodo}º período`, caminho: doPeriodo },
      { nome: d.sigla },
    ]);

    const path = caminhoDisciplina(d);
    this.seo.update({ title: tituloDisciplina(d), description: descricaoDisciplina(d), path });
    this.seo.setBreadcrumbs([
      { name: 'Início', path: '/' },
      { name: 'Medicina Afya', path: '/medicina-afya' },
      { name: `${d.periodo}º período`, path: doPeriodo },
      { name: d.sigla, path },
    ]);
    this.seo.setJsonLd('faq', {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faq.map((item) => ({
        '@type': 'Question',
        name: item.pergunta,
        acceptedAnswer: { '@type': 'Answer', text: item.resposta },
      })),
    });
  }
}
