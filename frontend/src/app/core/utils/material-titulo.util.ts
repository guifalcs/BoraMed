export interface TituloMaterial {
  /** "APG", "GUIA"… null quando o título não segue o padrão "SIGLA N · Título". */
  sigla: string | null;
  /** "5", "29-30"… */
  numero: string | null;
  titulo: string;
}

const PADRAO = /^\s*([A-Za-zÀ-ú]{2,12})\s+(\d+(?:\s*[-–]\s*\d+)?)\s*[·:—-]\s*(.+)$/;

/** Separa "APG 5 · Potencial de Ação" em sigla, número e título; fora do padrão, devolve o título inteiro. */
export function partesDoTitulo(titulo: string): TituloMaterial {
  const m = PADRAO.exec(titulo);
  if (!m) return { sigla: null, numero: null, titulo: titulo.trim() };
  return { sigla: m[1].toUpperCase(), numero: m[2].replace(/\s+/g, ''), titulo: m[3].trim() };
}
