import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  EnvironmentInjector,
  ViewEncapsulation,
  afterNextRender,
  inject,
  viewChild,
} from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';

import { SeoService } from '../../core/seo/seo.service';
import { HOME_DESCRIPTION, HOME_TITLE, SITE_URL } from '../../core/seo/seo.config';
import { temSessaoGuardada } from '../../core/utils/sessao-guardada.util';
import { LandingAuroraComponent } from './landing-aurora.component';
import { LandingCicloComponent } from './landing-ciclo.component';
import { LANDING_DUVIDAS } from './landing-dados';
import { LandingDuvidasComponent } from './landing-duvidas.component';
import { LandingFinalComponent } from './landing-final.component';
import { LandingHeroComponent } from './landing-hero.component';
import { LandingParaQuemComponent } from './landing-para-quem.component';
import { LandingPlanosComponent } from './landing-planos.component';
import { LandingQuestoesComponent } from './landing-questoes.component';
import { LandingVideoComponent } from './landing-video.component';
import { LandingVida } from './landing-vida.service';

/**
 * Landing 2027.1. A página é um campo contínuo (do azul ao roxo) com as seções
 * na ordem do funil: hero, números, para quem é, dores, vídeo, questões, Aurora,
 * gabaritos, ciclo, relatos, planos, dúvidas e chamada final.
 *
 * O estilo é um só para a página e seus componentes filhos, sem encapsulamento
 * e todo sob `.lp`, repartido em arquivos que precisam ficar nesta ordem (as
 * regras de celular vêm por último). Ver docs/ui/landing.md.
 */
@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [
    NgTemplateOutlet,
    RouterLink,
    LandingHeroComponent,
    LandingParaQuemComponent,
    LandingVideoComponent,
    LandingQuestoesComponent,
    LandingAuroraComponent,
    LandingCicloComponent,
    LandingPlanosComponent,
    LandingDuvidasComponent,
    LandingFinalComponent,
  ],
  templateUrl: './landing.component.html',
  styleUrls: [
    './landing-hero.css',
    './landing-pagina.css',
    './landing-aurora-questoes.css',
    './landing-secoes.css',
    './landing-celular.css',
  ],
  providers: [LandingVida],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingComponent {
  private readonly pagina = viewChild.required<ElementRef<HTMLElement>>('pagina');
  private readonly vida = inject(LandingVida);
  private readonly seo = inject(SeoService);
  private readonly injector = inject(EnvironmentInjector);
  private readonly router = inject(Router);

  constructor() {
    this.configureSeo();
    // A barra do navegador no celular acompanha o topo da tela: azul aqui, branca no resto do app.
    const meta = inject(Meta);
    meta.updateTag({ name: 'theme-color', content: '#2b4be0' });
    // A fonte do body também muda só aqui (landing-hero.css): sem isso o navegador baixava a Inter à toa.
    const corpo = inject(DOCUMENT).body.classList;
    corpo.add('na-landing');
    inject(DestroyRef).onDestroy(() => {
      meta.updateTag({ name: 'theme-color', content: '#ffffff' });
      corpo.remove('na-landing');
    });
    afterNextRender(() => {
      void this.redirectAuthenticatedRoot();
      this.vida.liga(this.pagina().nativeElement);
    });
  }

  /**
   * Links de âncora rolam por aqui: com `<base href="/">`, um `href="#planos"`
   * seguido pelo navegador recarregaria a página e perderia a query (UTM).
   */
  protected rola(evento: Event): void {
    const link = evento.target instanceof Element ? evento.target.closest('a[href^="#"]') : null;
    const id = link?.getAttribute('href')?.slice(1);
    const destino = id ? this.pagina().nativeElement.querySelector(`#${CSS.escape(id)}`) : null;
    if (!id || !destino) return;
    evento.preventDefault();
    // monta as seções ainda adiadas: com as alturas de palpite a rolagem cairia fora do destino
    this.pagina().nativeElement.classList.add('inteira');
    destino.scrollIntoView({ behavior: this.vida.anima ? 'smooth' : 'auto' });
    history.replaceState(history.state, '', `${location.pathname}${location.search}#${id}`);
  }

  /**
   * Fallback para a hidratação SSR: em algumas entradas diretas o HTML
   * pré-renderizado da landing já foi montado antes de os guards rodarem.
   * Mantém a autenticação fora do bundle inicial e só age enquanto a URL é a
   * raiz, sem interferir em OAuth ou em navegações internas.
   */
  private async redirectAuthenticatedRoot(): Promise<void> {
    if (this.router.url !== '/' || window.location.search) return;
    if (!temSessaoGuardada(document.cookie)) return;

    const { AuthService } = await import('../../core/services/auth.service');
    const auth = this.injector.get(AuthService);
    await auth.initialize();

    if (this.router.url !== '/') return;
    if (auth.isRecoverySession()) {
      await this.router.navigateByUrl('/redefinir-senha', { replaceUrl: true });
      return;
    }
    if (auth.isAuthenticated()) {
      await this.router.navigateByUrl('/dashboard', { replaceUrl: true });
    }
  }

  private configureSeo(): void {
    this.seo.update({
      title: HOME_TITLE,
      description: HOME_DESCRIPTION,
      path: '/',
      titleHasBrand: true,
    });

    // Schemas globais da marca: nome do site no resultado e identidade no Knowledge Graph.
    this.seo.setWebSiteSchema();
    this.seo.setOrganizationSchema();

    this.seo.setJsonLd('software', {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'BoraMed',
      url: `${SITE_URL}/`,
      applicationCategory: 'EducationalApplication',
      applicationSubCategory: 'MedicalEducation',
      operatingSystem: 'Web',
      inLanguage: 'pt-BR',
      description:
        'Plataforma independente de simulados de medicina com mais de 7.000 questões autorais no modelo das provas da Afya: treinos nacionais, por tema e de laboratório, questões discursivas corrigidas por IA (Aurora), flashcards e gabaritos extraoficiais. Sem vínculo com a Afya.',
      audience: {
        '@type': 'Audience',
        audienceType: 'Estudantes de medicina',
      },
      offers: {
        '@type': 'AggregateOffer',
        // Valores cobrados de fato (PRECOS_LANDING): 23,90 e 69,90 no mês; 83,40 e 299,40 no semestre.
        lowPrice: '23.90',
        highPrice: '299.40',
        priceCurrency: 'BRL',
        offerCount: 4,
      },
    });

    this.seo.setJsonLd('faq', {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: LANDING_DUVIDAS.map((d) => ({
        '@type': 'Question',
        name: d.pergunta,
        acceptedAnswer: {
          '@type': 'Answer',
          text: d.resposta,
        },
      })),
    });
  }
}
