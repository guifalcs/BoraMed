/** Reconhecimento de voz do próprio navegador (Web Speech API): grátis, sem servidor nosso. O TypeScript ainda não traz esta classe. */
interface Reconhecedor {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

export interface Ditado {
  /** Para de ouvir; o último trecho ainda chega. */
  parar(): void;
  /** Descarta o que falta: nada mais chega. */
  cancelar(): void;
}

function classe(): (new () => Reconhecedor) | undefined {
  const w = globalThis as unknown as Record<string, (new () => Reconhecedor) | undefined>;
  return w['SpeechRecognition'] ?? w['webkitSpeechRecognition'];
}

export const podeDitar = (): boolean => !!classe();

const ERROS: Record<string, string> = {
  'not-allowed': 'O microfone está bloqueado. Libere nas permissões do navegador.',
  'audio-capture': 'Nenhum microfone encontrado.',
  'no-speech': 'Não ouvi nada. Tente de novo.',
};

/**
 * Começa a ouvir em português. `aoOuvir` recebe tudo o que foi dito até agora (e corrige o que já mandou);
 * `aoTerminar` vem uma vez, com a mensagem de erro ou vazio. Chamar dentro do toque: o navegador exige.
 */
export function ditar(aoOuvir: (texto: string) => void, aoTerminar: (erro: string) => void): Ditado {
  const r = new (classe()!)();
  let erro = '', acabou = false;
  const terminar = () => {
    if (acabou) return;
    acabou = true;
    aoTerminar(erro);
  };
  r.lang = 'pt-BR';
  r.interimResults = true;
  // No celular, ouvir sem parar repete trechos no Chrome do Android: lá termina na pausa, e um novo toque continua.
  r.continuous = matchMedia('(pointer: fine)').matches;
  r.onresult = (e) => {
    if (!acabou) aoOuvir(Array.from(e.results, (t) => t[0].transcript).join(' ').replace(/\s+/g, ' ').trim());
  };
  r.onerror = (e) => {
    if (e.error !== 'aborted') erro = ERROS[e.error] ?? 'Não deu para transcrever neste navegador. No celular, use o microfone do teclado.';
  };
  r.onend = terminar;
  r.start();
  return {
    parar: () => r.stop(),
    cancelar: () => {
      erro = '';
      terminar();
      r.abort();
    },
  };
}
