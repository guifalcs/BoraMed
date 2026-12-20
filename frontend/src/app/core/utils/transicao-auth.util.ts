import type { ActivatedRouteSnapshot, ViewTransitionInfo } from '@angular/router';
import { prefereMenosMovimento } from './movimento.util';

/**
 * Transição entre /login e /cadastro: os elementos em comum (abas, título,
 * e-mail, senha, botão, Google) deslizam da posição antiga para a nova, e os
 * campos que só existem no cadastro entram com fade + deslize. Usa a View
 * Transitions API nativa que o router já liga (`withViewTransitions`): zero
 * biblioteca. Navegador sem suporte troca de tela direto, como antes.
 *
 * Os nomes (`view-transition-name`) ficam no `styles.css`, presos à classe
 * `vt-auth` no <html>: só valem nesta troca, e as outras navegações do app
 * seguem com o fade padrão.
 */

const ROTAS_AUTH = new Set(['login', 'cadastro']);

/** Classe no <html> durante a troca login ⇄ cadastro (ativa os nomes). */
export const CLASSE_TROCA_AUTH = 'vt-auth';
/** Classe no <html> na saída do login para a área logada. */
export const CLASSE_SAIDA_LOGIN = 'vt-auth-entrar';

/**
 * Grupos cuja caixa muda de tamanho e que podem esticar (a pílula da aba
 * ativa: um retângulo liso). Nos demais a escala distorceria texto, então só
 * deslizam e o conteúdo antigo/novo se funde no tamanho natural.
 */
const GRUPOS_COM_ESCALA = new Set(['auth-pilula']);

function caminhoFolha(snapshot: ActivatedRouteSnapshot | null | undefined): string | undefined {
  let atual = snapshot;
  while (atual?.firstChild) atual = atual.firstChild;
  return atual?.routeConfig?.path;
}

function marcarDocumento(transition: ViewTransition, classe: string): void {
  const raiz = document.documentElement;
  raiz.classList.add(classe);
  void transition.finished.finally(() => raiz.classList.remove(classe));
}

/**
 * A animação padrão de cada grupo mexe em `width`/`height` (layout a cada
 * quadro). Troca por uma que mexe só em `transform`, mantendo a mesma duração
 * e curva definidas no CSS: o grupo já nasce no tamanho final e parte da
 * posição antiga (com escala, nos grupos que podem esticar).
 */
function animarGruposSoComTransform(): void {
  const raiz = document.documentElement;
  for (const animacao of document.getAnimations()) {
    const efeito = animacao.effect;
    if (!(efeito instanceof KeyframeEffect)) continue;
    const pseudo = efeito.pseudoElement;
    const nome = pseudo?.match(/^::view-transition-group\((auth-[a-z-]+|root)\)$/)?.[1];
    if (!pseudo || !nome) continue;

    const [inicio] = efeito.getKeyframes();
    const transformInicial = inicio?.['transform'];
    if (typeof transformInicial !== 'string') continue;
    const { duration, easing, delay } = efeito.getTiming();

    animacao.cancel();
    const final = getComputedStyle(raiz, pseudo);
    let de = transformInicial;
    if (GRUPOS_COM_ESCALA.has(nome)) {
      const sx = parseFloat(String(inicio['width'])) / parseFloat(final.width);
      const sy = parseFloat(String(inicio['height'])) / parseFloat(final.height);
      if (Number.isFinite(sx) && Number.isFinite(sy) && sx > 0 && sy > 0) {
        de = `${transformInicial} scale(${sx}, ${sy})`;
      }
    }
    raiz.animate([{ transform: de }, { transform: final.transform }], {
      pseudoElement: pseudo,
      duration,
      easing,
      delay,
      fill: 'both',
    });
  }
}

/** `onViewTransitionCreated` do router (app.config.ts). */
export function aoCriarTransicaoDeRota({ transition, from, to }: ViewTransitionInfo): void {
  const de = caminhoFolha(from);
  const para = caminhoFolha(to);
  // Rota filha vazia (`''`) é válida: o índice do /dashboard, por exemplo.
  if (de === undefined || para === undefined || !ROTAS_AUTH.has(de)) return;

  const trocaLoginCadastro = ROTAS_AUTH.has(para) && para !== de;
  const saidaDoLogin = de === 'login' && !ROTAS_AUTH.has(para) && para !== 'recuperar-senha';
  if (!trocaLoginCadastro && !saidaDoLogin) return;

  if (prefereMenosMovimento()) {
    transition.skipTransition();
    return;
  }

  if (saidaDoLogin) {
    marcarDocumento(transition, CLASSE_SAIDA_LOGIN);
    return;
  }

  marcarDocumento(transition, CLASSE_TROCA_AUTH);
  transition.ready.then(animarGruposSoComTransform).catch(() => undefined);
}
