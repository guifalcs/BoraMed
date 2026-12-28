import type { LucideIconData } from 'lucide-angular';

/**
 * Biblioteca de ícones do BoraMed: só contorno, traço fino (1,6). Os `Bm*` são os da
 * navegação; os demais usam o nome do ícone Lucide que substituem, para a troca ser
 * só no import. Ícone que não está aqui continua vindo do Lucide.
 * Mesmo formato dos ícones Lucide, então entram direto no `app-ui-icon`.
 */
const fino = (...ds: string[]): LucideIconData => ds.map((d) => ['path', { d, 'stroke-width': '1.6' }] as const);

export const BmInicio = fino(
  'M3.5 10.4 12 3.4l8.5 7V19a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z',
  'M9.5 21v-5.2a2.5 2.5 0 0 1 5 0V21',
);
export const BmSimulados = fino(
  'M6 2.8h12a2 2 0 0 1 2 2v14.4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4.8a2 2 0 0 1 2-2z',
  'M8.2 8h.01',
  'M11.2 8h4.8',
  'M8.2 12h.01',
  'M11.2 12h4.8',
  'M8.2 16h.01',
  'M11.2 16h4.8',
);
// A bolha da Aurora em contorno, para o menu; nas telas ela é o `app-aurora-bolha`.
export const BmAurora = fino(
  'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z',
  'M9.4 10.4v3.2',
  'M14.6 10.4v3.2',
);
export const BmMateriais = fino(
  'M4 3.5h2.6a.8.8 0 0 1 .8.8v15.4a.8.8 0 0 1-.8.8H4a.8.8 0 0 1-.8-.8V4.3a.8.8 0 0 1 .8-.8z',
  'M9.4 6.5h2.6a.8.8 0 0 1 .8.8v12.4a.8.8 0 0 1-.8.8H9.4a.8.8 0 0 1-.8-.8V7.3a.8.8 0 0 1 .8-.8z',
  'M15.2 6.1l2.5-.7a.8.8 0 0 1 1 .6l3.3 12.5a.8.8 0 0 1-.6 1l-2.5.7a.8.8 0 0 1-1-.6L14.6 7.1a.8.8 0 0 1 .6-1z',
);
export const BmFlashcards = fino(
  'M8 4.2l10.4 1.8a2 2 0 0 1 1.6 2.3l-1.7 9.9',
  'M4.5 8.2h9.8a2 2 0 0 1 2 2v8.6a2 2 0 0 1-2 2H4.5a2 2 0 0 1-2-2v-8.6a2 2 0 0 1 2-2z',
);
export const BmCompetitivo = fino(
  'M7 5.5H4.6a1 1 0 0 0-1 1V7a3.6 3.6 0 0 0 3.7 3.6',
  'M17 5.5h2.4a1 1 0 0 1 1 1V7a3.6 3.6 0 0 1-3.7 3.6',
  'M7 3.5h10v5.5a5 5 0 0 1-10 0z',
  'M12 14v4',
  'M8 20.5h8',
  'M9.8 18h4.4',
);
export const BmNotas = fino(
  'M7 2.8h10a2 2 0 0 1 2 2v14.4a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4.8a2 2 0 0 1 2-2z',
  'M8.6 7.6h6.8',
  'M8.7 12.4h.01',
  'M12 12.4h.01',
  'M15.3 12.4h.01',
  'M8.7 16.4h.01',
  'M12 16.4h.01',
  'M15.3 16.4h.01',
);
export const BmGabaritos = fino(
  'M7 2.8h7.2L19 7.6v11.6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4.8a2 2 0 0 1 2-2z',
  'M14 3v3.8a1 1 0 0 0 1 1h3.8',
  'M9 14.8l2 2 4-4.4',
);
export const BmHistorico = fino(
  'M3 4v4.5h4.5',
  'M3.5 8.4A9 9 0 1 1 3 12',
  'M12 7.2V12l3.2 2',
);
export const BmCadernoErros = fino(
  'M7 2.8h10a2 2 0 0 1 2 2v14.4a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4.8a2 2 0 0 1 2-2z',
  'M10 2.8v6.4l2.2-1.7 2.2 1.7V2.8',
);
export const BmConectarIa = fino(
  'M9 2.5v5',
  'M15 2.5v5',
  'M6.5 7.5h11v3.5a5.5 5.5 0 0 1-11 0z',
  'M12 16.5v4',
);

export const Acerto = fino(
  'M18.5 5.5l-13 13',
  'M7.5 5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z',
  'M16.5 14a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z',
);
export const ArrowLeft = fino(
  'M19.5 12h-15',
  'M10.5 6l-6 6 6 6',
);
export const ArrowRight = fino(
  'M4.5 12h15',
  'M13.5 6l6 6-6 6',
);
export const ArrowUpRight = fino(
  'M7 17 17 7',
  'M8.5 7H17v8.5',
);
export const Award = fino(
  'M12 3.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11z',
  'M8.6 13.6 7.5 20.5 12 18l4.5 2.5-1.1-6.9',
);
export const Ban = fino(
  'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z',
  'M5.7 5.7l12.6 12.6',
);
export const Bell = fino(
  'M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 2h-14z',
  'M10.2 21h3.6',
);
export const Bookmark = fino(
  'M7 3.5h10a1 1 0 0 1 1 1v16l-6-4-6 4v-16a1 1 0 0 1 1-1z',
);
export const CalendarCheck2 = fino(
  'M5.5 5h13a2 2 0 0 1 2 2v11.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',
  'M8 3v4',
  'M16 3v4',
  'M3.5 10h17',
);
export const Check = fino(
  'M5 12.5l4.5 4.5L19 7.5',
);
export const CheckCheck = fino(
  'M2.5 12.5l4 4L15 8',
  'M11.5 16l.5.5L21 8',
);
export const ChevronDown = fino(
  'M6 9.5l6 6 6-6',
);
export const ChevronLeft = fino(
  'M14.5 6l-6 6 6 6',
);
export const ChevronRight = fino(
  'M9.5 6l6 6-6 6',
);
export const CircleAlert = fino(
  'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z',
  'M12 7.5v5.5',
  'M12 16.5h.01',
);
export const CircleCheck = fino(
  'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z',
  'M8 12.3l2.8 2.8L16 9.5',
);
export const CircleX = fino(
  'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z',
  'M9 9l6 6',
  'M15 9l-6 6',
);
export const Clock = fino(
  'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z',
  'M12 7.2V12l3.2 2',
);
export const Copy = fino(
  'M9.5 8.5h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z',
  'M4.5 15.5a1.8 1.8 0 0 1-1-1.6V5.5a2 2 0 0 1 2-2h8.4a1.8 1.8 0 0 1 1.6 1',
);
export const CreditCard = fino(
  'M4.5 5h15a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',
  'M2.5 10h19',
);
export const Dumbbell = fino(
  'M7 7.5v9',
  'M17 7.5v9',
  'M4 10v4',
  'M20 10v4',
  'M7 12h10',
);
export const ExternalLink = fino(
  'M13.5 4.5h6v6',
  'M19.5 4.5 11 13',
  'M18 14v4.5a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2H10',
);
export const Eye = fino(
  'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z',
  'M12 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z',
);
export const EyeOff = fino(
  'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z',
  'M12 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z',
  'M4 4l16 16',
);
export const FileText = fino(
  'M7 2.8h7.2L19 7.6v11.6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4.8a2 2 0 0 1 2-2z',
  'M14 3v3.8a1 1 0 0 0 1 1h3.8',
  'M9 13h6',
  'M9 16.5h4',
);
export const FileX = fino(
  'M7 2.8h7.2L19 7.6v11.6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4.8a2 2 0 0 1 2-2z',
  'M14 3v3.8a1 1 0 0 0 1 1h3.8',
  'M9.5 12.5l5 5',
  'M14.5 12.5l-5 5',
);
export const Filter = fino(
  'M3.5 5h17l-6.5 8v6l-4 1.5V13z',
);
export const Flag = fino(
  'M5.5 21V4',
  'M5.5 4.5h11l-2 4 2 4h-11',
);
export const Flame = fino(
  'M12 3c.5 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2 .8-3.4 2-4.5.3 1.5 1 2.3 2 2.5C10 9 10.5 5.5 12 3z',
);
export const FlaskConical = fino(
  'M9.5 3.5h5',
  'M10.5 3.5v6L5.2 18a1.7 1.7 0 0 0 1.5 2.5h10.6a1.7 1.7 0 0 0 1.5-2.5L13.5 9.5v-6',
  'M8 15h8',
);
export const GraduationCap = fino(
  'M2.5 9.5 12 5l9.5 4.5L12 14z',
  'M6.5 11.8V16c1.5 1.5 3.5 2.2 5.5 2.2s4-.7 5.5-2.2v-4.2',
  'M21.5 9.5v5',
);
export const Heart = fino(
  'M12 20.5S3.5 15.5 3.5 9.3A4.8 4.8 0 0 1 12 6.4a4.8 4.8 0 0 1 8.5 2.9c0 6.2-8.5 11.2-8.5 11.2z',
);
export const HelpCircle = fino(
  'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z',
  'M9.6 9.3a2.5 2.5 0 1 1 3.6 2.4c-.8.5-1.2 1-1.2 1.9',
  'M12 16.8h.01',
);
export const Image = fino(
  'M5.5 3.5h13a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2z',
  'M3.5 16l4.5-4.5 4 4 3-3 5.5 5.5',
  'M15.5 8.5h.01',
);
export const Info = fino(
  'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z',
  'M12 11v5.5',
  'M12 7.5h.01',
);
export const ListChecks = fino(
  'M4 7l1.6 1.6L8.5 5.5',
  'M4 16l1.6 1.6 2.9-3.1',
  'M12 7h8',
  'M12 16h8',
);
export const LoaderCircle = fino(
  'M20.5 12A8.5 8.5 0 1 1 12 3.5',
);
export const Lock = fino(
  'M8 10.8V7.5a4 4 0 0 1 8 0v3.3',
  'M6 10.8h12a2 2 0 0 1 2 2v6.4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6.4a2 2 0 0 1 2-2z',
);
export const LockOpen = fino(
  'M8 10.8V7.4a4 4 0 0 1 7.7-1.6',
  'M6 10.8h12a2 2 0 0 1 2 2v6.4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6.4a2 2 0 0 1 2-2z',
);
export const LogOut = fino(
  'M10 20.5H5.5a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2H10',
  'M15.5 7.5 20 12l-4.5 4.5',
  'M20 12H9.5',
);
export const Maximize2 = fino(
  'M14 4.5h5.5V10',
  'M19.5 4.5 13.5 10.5',
  'M10 19.5H4.5V14',
  'M4.5 19.5l6-6',
);
export const MessageCircle = fino(
  'M12 3.5a8.5 8.5 0 0 1 0 17 8.6 8.6 0 0 1-4-1L3.5 20.5l1-4.5a8.5 8.5 0 0 1 7.5-12.5z',
);
export const MessageSquare = fino(
  'M5.5 4h13a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H12l-4.5 3.5V17h-2a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
);
export const MessageSquareText = fino(
  'M5.5 4h13a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H12l-4.5 3.5V17h-2a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  'M8 9h8',
  'M8 12.5h5',
);
export const Minimize2 = fino(
  'M19.5 9.5H14V4',
  'M14 9.5 20 3.5',
  'M4.5 14.5H10V20',
  'M10 14.5l-6 6',
);
export const Pause = fino(
  'M8.5 5v14',
  'M15.5 5v14',
);
export const Pencil = fino(
  'M15 4.5l4.5 4.5L8.5 20H4v-4.5z',
  'M12.5 7l4.5 4.5',
);
export const Mic = fino(
  'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z',
  'M5.5 11a6.5 6.5 0 0 0 13 0',
  'M12 17.5V21',
);
export const Play = fino(
  'M7.5 4.5v15l12-7.5z',
);
export const Plus = fino(
  'M12 5v14',
  'M5 12h14',
);
export const RotateCcw = fino(
  'M3 4v4.5h4.5',
  'M3.5 8.4A9 9 0 1 1 3 12',
);
export const Search = fino(
  'M10.5 3.5a7 7 0 1 1 0 14 7 7 0 0 1 0-14z',
  'M15.6 15.6 20.5 20.5',
);
export const Send = fino(
  'M20.5 3.5 10 14',
  'M20.5 3.5 14 20.5l-4-6.5-6.5-4z',
);
export const Shield = fino(
  'M12 3.5l7.5 2.5v5.5c0 4.5-3 7.7-7.5 9.5-4.5-1.8-7.5-5-7.5-9.5V6z',
);
export const ShieldAlert = fino(
  'M12 3.5l7.5 2.5v5.5c0 4.5-3 7.7-7.5 9.5-4.5-1.8-7.5-5-7.5-9.5V6z',
  'M12 8v4.5',
  'M12 15.5h.01',
);
export const ShieldCheck = fino(
  'M12 3.5l7.5 2.5v5.5c0 4.5-3 7.7-7.5 9.5-4.5-1.8-7.5-5-7.5-9.5V6z',
  'M8.8 12l2.3 2.3 4.2-4.5',
);
export const Shuffle = fino(
  'M3.5 7h3.2a4 4 0 0 1 3.3 1.8l4 6.4a4 4 0 0 0 3.3 1.8h3.2',
  'M3.5 17h3.2a4 4 0 0 0 3.3-1.8l.6-1',
  'M13.4 9.8l.6-1A4 4 0 0 1 17.3 7h3.2',
  'M18 4.5 20.5 7 18 9.5',
  'M18 14.5l2.5 2.5-2.5 2.5',
);
export const Star = fino(
  'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z',
);
export const StickyNote = fino(
  'M5.5 3.5h13a2 2 0 0 1 2 2v8.5l-6.5 6.5H5.5a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2z',
  'M20.5 14H16a2 2 0 0 0-2 2v4.5',
);
export const Tag = fino(
  'M3.5 5.5a2 2 0 0 1 2-2h6l9 9-8 8-9-9z',
  'M8 8h.01',
);
export const Trash2 = fino(
  'M4.5 6.5h15',
  'M9.5 6.5V4.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2',
  'M6.5 6.5l.8 12.2a2 2 0 0 0 2 1.8h5.4a2 2 0 0 0 2-1.8l.8-12.2',
  'M10 11v5.5',
  'M14 11v5.5',
);
export const TrendingDown = fino(
  'M4 4v16h16',
  'M8 9l3.5 4 3-2.5L19 16',
);
export const TrendingUp = fino(
  'M4 4v16h16',
  'M8 15l3.5-4 3 2.5L19 8',
);
export const TriangleAlert = fino(
  'M10.6 4.6a1.6 1.6 0 0 1 2.8 0l7.4 13a1.6 1.6 0 0 1-1.4 2.4H4.6a1.6 1.6 0 0 1-1.4-2.4z',
  'M12 9.5v4.5',
  'M12 17h.01',
);
export const Undo2 = fino(
  'M8.5 5 4 9.5 8.5 14',
  'M4 9.5h10.5a5 5 0 0 1 0 10H11',
);
export const User = fino(
  'M12 3.5a4 4 0 1 1 0 8 4 4 0 0 1 0-8z',
  'M4.5 20.5a7.5 7.5 0 0 1 15 0',
);
export const UserX = fino(
  'M10 3.5a4 4 0 1 1 0 8 4 4 0 0 1 0-8z',
  'M2.5 20.5a7.5 7.5 0 0 1 13.5-4.5',
  'M16.5 8l4 4',
  'M20.5 8l-4 4',
);
export const Users = fino(
  'M9 4.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z',
  'M2.5 20a6.5 6.5 0 0 1 13 0',
  'M16 4.8a3.5 3.5 0 0 1 0 6.4',
  'M18.5 14.6a6.5 6.5 0 0 1 3 5.4',
);
export const X = fino(
  'M6 6l12 12',
  'M18 6 6 18',
);
export const Zap = fino(
  'M13 3 5.5 13.5H12L11 21l7.5-10.5H12z',
);
export const ZoomIn = fino(
  'M10.5 3.5a7 7 0 1 1 0 14 7 7 0 0 1 0-14z',
  'M15.6 15.6 20.5 20.5',
  'M10.5 7.5v6',
  'M7.5 10.5h6',
);
export const ZoomOut = fino(
  'M10.5 3.5a7 7 0 1 1 0 14 7 7 0 0 1 0-14z',
  'M15.6 15.6 20.5 20.5',
  'M7.5 10.5h6',
);

// Variações que a plataforma usava para a mesma ideia: agora apontam para um desenho só.
export const CheckCircle2 = CircleCheck;
export const CheckCircle = CircleCheck;
export const CircleCheckBig = CircleCheck;
export const Loader = LoaderCircle;
export const Loader2 = LoaderCircle;
export const AlertTriangle = TriangleAlert;
export const XCircle = CircleX;
export const MoveLeft = ArrowLeft;
export const MoveRight = ArrowRight;
export const FileX2 = FileX;
export const PlayCircle = Play;
