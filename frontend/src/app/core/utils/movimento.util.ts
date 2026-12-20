/**
 * Preferência de "reduzir movimento" do sistema. No servidor (SSR/prerender)
 * não há `matchMedia`: responde `false`, e quem anima só roda no browser.
 */
export function prefereMenosMovimento(): boolean {
  return (
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Tremida curta na horizontal (só `transform`) para sinalizar erro, como um
 * "não" com a cabeça. Usa Web Animations para poder repetir a cada erro sem
 * ficar trocando classe. Sem animação quando o usuário pede menos movimento.
 */
export function tremer(elemento: HTMLElement | undefined | null): void {
  if (!elemento || typeof elemento.animate !== 'function' || prefereMenosMovimento()) return;
  elemento.animate(
    [
      { transform: 'translateX(0)' },
      { transform: 'translateX(-6px)' },
      { transform: 'translateX(5px)' },
      { transform: 'translateX(-3px)' },
      { transform: 'translateX(2px)' },
      { transform: 'translateX(0)' },
    ],
    { duration: 320, easing: 'cubic-bezier(0.36, 0.07, 0.19, 0.97)' },
  );
}
