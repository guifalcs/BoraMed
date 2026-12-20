import { prefereMenosMovimento } from './movimento.util';

const ESPERA_TECLADO_MS = 1200;
const FIM_DO_REDIMENSIONAMENTO_MS = 120;

/**
 * Para `(focusin)` de um formulário: quando o foco abre o teclado virtual
 * (a área visível encolhe), rola com suavidade até deixar o campo no centro do
 * que sobrou da tela, em vez de deixá-lo colado no teclado escondendo o botão.
 * Só em tela de toque; com o teclado já aberto o navegador cuida sozinho.
 */
export function centralizarCampoAoAbrirTeclado(evento: FocusEvent): void {
  const campo = evento.target;
  if (!(campo instanceof HTMLElement) || !campo.matches('input, select, textarea')) return;
  const area = typeof window === 'undefined' ? null : window.visualViewport;
  if (!area || !matchMedia('(pointer: coarse)').matches) return;

  const alturaAntes = area.height;
  let assentar: ReturnType<typeof setTimeout> | undefined;

  const parar = (): void => {
    area.removeEventListener('resize', aoRedimensionar);
    clearTimeout(desistir);
    clearTimeout(assentar);
  };
  const rolar = (): void => {
    parar();
    if (document.activeElement !== campo || area.height >= alturaAntes) return;
    const bloco = campo.closest('app-ui-input, app-ui-select') ?? campo;
    bloco.scrollIntoView({
      block: 'center',
      behavior: prefereMenosMovimento() ? 'auto' : 'smooth',
    });
  };
  // O teclado sobe em vários quadros: espera a área visível parar de mudar.
  function aoRedimensionar(): void {
    clearTimeout(assentar);
    assentar = setTimeout(rolar, FIM_DO_REDIMENSIONAMENTO_MS);
  }

  area.addEventListener('resize', aoRedimensionar);
  const desistir = setTimeout(parar, ESPERA_TECLADO_MS);
}
