/**
 * Tutoriais em vídeo por módulo, servidos como arquivo estático pela CDN da Vercel
 * (`public/video/tutorial-<id>-v<versao>-*`, cache imutável: vídeo novo = versão nova).
 * Módulo fora desta lista não mostra o link "Como usar".
 */
export const TUTORIAIS = {
  simulados: { titulo: 'Simulados', versao: 1, duracao: '1 min' },
  flashcards: { titulo: 'Flashcards', versao: 1, duracao: '50 s' },
  treinos: { titulo: 'Treinos nacionais', versao: 1, duracao: '40 s' },
  materiais: { titulo: 'Materiais', versao: 1, duracao: '40 s' },
  notas: { titulo: 'Minhas notas', versao: 1, duracao: '30 s' },
  historico: { titulo: 'Histórico', versao: 1, duracao: '35 s' },
  gabaritos: { titulo: 'Gabaritos', versao: 1, duracao: '40 s' },
  'caderno-erros': { titulo: 'Caderno de Erros', versao: 1, duracao: '40 s' },
  ia: { titulo: 'Conecte sua IA', versao: 1, duracao: '30 s' },
  competitivo: { titulo: 'Competitivo', versao: 1, duracao: '45 s' },
} as const satisfies Record<string, { titulo: string; versao: number; duracao: string }>;

export type TutorialId = keyof typeof TUTORIAIS;

export function arquivoTutorial(id: TutorialId, sufixo: '1080.webm' | '1080.mp4' | 'capa.webp'): string {
  return `/video/tutorial-${id}-v${TUTORIAIS[id].versao}-${sufixo}`;
}
