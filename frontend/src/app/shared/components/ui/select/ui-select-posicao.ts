/** Coordenadas do dropdown (position: fixed) logo abaixo do gatilho. */
export function posicaoDropdown(rect: DOMRect, pilula: boolean): Record<string, string> {
  // A pílula é estreita: a lista tem largura mínima e não passa da borda da tela.
  const largura = pilula ? Math.max(rect.width, 208) : rect.width;
  const left = pilula
    ? Math.max(12, Math.min(rect.left, document.documentElement.clientWidth - largura - 12))
    : rect.left;
  return {
    position: 'fixed',
    top: `${rect.bottom + 6}px`,
    left: `${left}px`,
    width: `${largura}px`,
    right: 'auto',
  };
}
