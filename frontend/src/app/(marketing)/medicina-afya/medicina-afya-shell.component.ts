import { ChangeDetectionStrategy, Component, RESPONSE_INIT, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SeoService } from '../../core/seo/seo.service';

export interface TrilhaItem {
  readonly nome: string;
  /** Sem caminho, é a página atual (texto, sem link). */
  readonly caminho?: string;
}

/**
 * Período ou disciplina que não existe: 404 de verdade e noindex, como manda
 * docs/seo.md para página pública com dados. Chamar no construtor da rota.
 */
export function marcarNaoEncontrado(path: string): void {
  const resposta = inject(RESPONSE_INIT, { optional: true });
  if (resposta) resposta.status = 404;
  inject(SeoService).update({
    title: 'Página não encontrada',
    description: 'Esta página de medicina Afya não existe ou saiu do ar.',
    path,
    noIndex: true,
  });
}

/**
 * Moldura das páginas /medicina-afya: cabeçalho, trilha, chamada para o
 * cadastro e o aviso de independência, que toda página com a marca da Afya
 * precisa ter (docs/seo.md).
 */
@Component({
  selector: 'app-medicina-afya-shell',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="min-h-svh bg-white">
      <header class="sticky top-0 z-10 border-b border-gray-100 bg-white">
        <div class="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <a routerLink="/" aria-label="BoraMed - início">
            <img src="/brand/logo.webp" srcset="/brand/logo-200.webp 200w, /brand/logo.webp 400w" sizes="88px" alt="BoraMed" class="h-7 w-auto" width="400" height="128" />
          </a>
          <a routerLink="/cadastro" class="text-sm font-semibold text-indigo-600 transition-colors hover:text-indigo-700">
            Criar conta grátis →
          </a>
        </div>
      </header>

      <article class="mx-auto max-w-3xl px-6 py-12">
        <nav aria-label="Trilha de navegação" class="mb-6 text-sm text-gray-400">
          @for (item of trilha(); track item.nome; let ultimo = $last) {
            @if (item.caminho) {
              <a [routerLink]="item.caminho" class="hover:text-gray-700">{{ item.nome }}</a>
            } @else {
              <span class="text-gray-600">{{ item.nome }}</span>
            }
            @if (!ultimo) {
              <span class="mx-2">/</span>
            }
          }
        </nav>

        <ng-content />

        <section class="mt-14 rounded-2xl bg-indigo-50 p-8 text-center">
          <h2 class="mb-2 text-xl font-bold text-gray-900">{{ chamada() }}</h2>
          <p class="mx-auto mb-5 max-w-xl text-gray-600">
            Crie sua conta no BoraMed e faça simulados por tema com questões autorais, comentário em cada questão e
            acompanhamento do seu desempenho.
          </p>
          <a
            routerLink="/cadastro"
            class="inline-flex items-center rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-indigo-700"
          >
            Criar conta grátis
          </a>
        </section>

        <p class="mt-10 border-t border-gray-100 pt-6 text-xs leading-relaxed text-gray-400">
          O BoraMed é uma plataforma independente e não tem vínculo, parceria ou autorização da Afya. As questões são
          autorais, escritas no modelo das avaliações do curso. Afya é marca de seus respectivos titulares e aparece
          aqui só como referência.
        </p>
      </article>
    </main>
  `,
})
export class MedicinaAfyaShellComponent {
  readonly trilha = input.required<readonly TrilhaItem[]>();
  readonly chamada = input<string>('Treine no modelo das provas');
}
