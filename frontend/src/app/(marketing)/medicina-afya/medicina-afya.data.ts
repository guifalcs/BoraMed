/**
 * Páginas públicas /medicina-afya: hub, uma página por período e uma por
 * disciplina, para o aluno da Afya que procura no Google por disciplina,
 * período ou prova (N1, N2, integradora).
 *
 * Os números e os temas vêm de `acervo-seo.json`, um retrato do acervo gerado
 * por `scripts/seo/montar-acervo-seo.mjs` (ver docs/seo.md). Os textos de cada
 * eixo ficam aqui.
 *
 * Posicionamento (AGENTS.md): o BoraMed é independente. As páginas falam em
 * questões autorais "no modelo das provas da Afya" e nunca sugerem vínculo,
 * parceria ou acervo de provas da Afya.
 */
import acervo from './acervo-seo.json';

export interface TemaSeo {
  readonly nome: string;
  readonly questoes: number;
}

export interface DisciplinaSeo {
  readonly slug: string;
  readonly sigla: string;
  readonly nome: string;
  readonly periodo: number;
  readonly questoes: number;
  readonly discursivas: number;
  readonly laboratorio: number;
  readonly temas: readonly TemaSeo[];
}

export interface FaqSeo {
  readonly pergunta: string;
  readonly resposta: string;
}

export interface EixoSeo {
  /** Prefixo da sigla: SOI, HAM, IESC, MCM, CC ou CI. */
  readonly prefixo: string;
  /** O que o eixo cobre, em uma frase que completa "X é …". */
  readonly resumo: string;
  /** Parágrafos de "O que é". */
  readonly sobre: readonly string[];
  /** Parágrafos de "Como treinar". */
  readonly comoTreinar: readonly string[];
}

const EIXOS: readonly EixoSeo[] = [
  {
    prefixo: 'SOI',
    resumo: 'o eixo teórico que integra anatomia, fisiologia, histologia, patologia e farmacologia por sistema do corpo',
    sobre: [
      'Sistemas Orgânicos Integrados (SOI) é onde fica o grosso do conteúdo teórico do ciclo. Em vez de estudar anatomia, fisiologia e histologia em disciplinas separadas, cada módulo junta tudo em torno de um sistema ou de um problema clínico, discutido nas sessões de tutoria e nas APGs.',
      'Por isso a prova de SOI cobra integração: uma mesma questão pode partir de um caso clínico e pedir o mecanismo fisiológico, a estrutura histológica envolvida ou o fármaco de escolha.',
    ],
    comoTreinar: [
      'Treine por tema, na ordem em que os módulos aparecem no semestre. Fechar um tema com 20 a 30 questões mostra rápido onde está a lacuna, antes de ela virar erro na N1 ou na N2.',
      'Leia o comentário de toda questão, inclusive das que você acertou: em SOI o raciocínio vale mais que a resposta, e a próxima questão sobre o tema costuma mudar só o caso clínico.',
      'Perto da prova, monte simulados misturando os temas do módulo para treinar a troca de assunto, que é o que mais derruba o tempo de prova.',
    ],
  },
  {
    prefixo: 'HAM',
    resumo: 'o eixo prático de semiologia, exame físico, comunicação e procedimentos',
    sobre: [
      'Habilidades e Atitudes Médicas (HAM) é o eixo prático: anamnese, exame físico, comunicação com o paciente e, nos períodos mais avançados, suporte de vida e procedimentos.',
      'A avaliação costuma juntar prova escrita e prática. Na escrita, as questões trazem situações de atendimento e pedem a técnica correta, o achado esperado ou a conduta, então decorar a sequência do exame não basta: é preciso saber interpretar o que se encontra.',
    ],
    comoTreinar: [
      'Treine com questões de caso: elas mostram se você reconhece o achado semiológico e sabe o que ele significa, que é o que a prova cobra.',
      'Revise as técnicas na mesma ordem em que você as executaria no paciente. Errar a sequência é um dos erros mais comuns nas questões de HAM.',
      'Use as discursivas para treinar a descrição do exame com as próprias palavras, como na prova prática.',
    ],
  },
  {
    prefixo: 'IESC',
    resumo: 'o eixo de saúde coletiva, atenção primária e SUS, com atividades na comunidade',
    sobre: [
      'Integração Ensino-Serviço-Comunidade (IESC) leva o aluno para a atenção primária desde o primeiro período: SUS, determinantes sociais, abordagem familiar, programas de saúde e, mais adiante, manejo das doenças mais comuns na APS.',
      'As questões de IESC costumam cobrar política de saúde, conceitos de vigilância e a conduta na unidade básica, muitas vezes a partir de uma situação vivida no território.',
    ],
    comoTreinar: [
      'Separe o que é conceito (princípios do SUS, PNAB, vigilância) do que é conduta clínica na APS. Os dois caem, e misturar os dois confunde na hora da prova.',
      'Treine com questões que trazem casos do território: é o formato mais frequente e o que mais exige leitura atenta do enunciado.',
      'Revise os temas de política de saúde em blocos curtos, porque são os mais fáceis de esquecer entre um período e outro.',
    ],
  },
  {
    prefixo: 'MCM',
    resumo: 'o eixo de metodologia científica, epidemiologia, bioestatística e medicina baseada em evidências',
    sobre: [
      'Métodos Científicos em Medicina (MCM) ensina a ler e produzir ciência: tipos de estudo, epidemiologia, bioestatística, busca de evidências, ética em pesquisa e redação científica.',
      'Na prova, as questões pedem para reconhecer o delineamento de um estudo, interpretar uma medida (incidência, prevalência, risco) ou apontar o viés de uma pesquisa descrita no enunciado.',
    ],
    comoTreinar: [
      'Treine a identificação do tipo de estudo até virar automática: é a base de quase todas as questões de MCM.',
      'Faça as contas das medidas epidemiológicas à mão algumas vezes. Entender de onde sai o número evita a pegadinha de troca de numerador e denominador.',
      'Revise os vieses com exemplos concretos, que é como eles aparecem na prova.',
    ],
  },
  {
    prefixo: 'CC',
    resumo: 'o eixo de clínica cirúrgica, do pré-operatório às principais síndromes cirúrgicas',
    sobre: [
      'Clínica Cirúrgica (CC) cobre os princípios da cirurgia e as síndromes cirúrgicas mais frequentes: avaliação pré-operatória, cicatrização, anestesia, abdome agudo, vias biliares e as afecções de cada especialidade cirúrgica.',
      'As questões trazem casos e pedem diagnóstico, exame complementar ou conduta, com peso grande para saber quando o caso é cirúrgico.',
    ],
    comoTreinar: [
      'Organize o estudo por síndrome (abdome agudo, hemorragia digestiva, icterícia obstrutiva) e treine as questões do tema logo depois de revisar.',
      'Preste atenção nos critérios de indicação cirúrgica: eles separam as alternativas parecidas.',
      'Refaça as questões que errou depois de alguns dias para fixar a conduta.',
    ],
  },
  {
    prefixo: 'CI',
    resumo: 'o eixo de clínica integrada, que reúne clínica médica, pediatria, ginecologia e obstetrícia e saúde mental',
    sobre: [
      'Clínica Integrada (CI) junta as grandes áreas clínicas em torno dos problemas mais comuns: clínica médica, pediatria, ginecologia e obstetrícia e saúde mental, já no formato de caso clínico que aparece nas provas de residência.',
      'As questões pedem raciocínio diagnóstico e conduta, e é comum o mesmo tema aparecer em idades diferentes (na criança, no adulto, na gestante).',
    ],
    comoTreinar: [
      'Treine por tema, mas misture as áreas nos simulados: a prova de CI salta de pediatria para obstetrícia de uma questão para outra.',
      'Anote as condutas que você errou. Em CI o erro costuma ser de conduta, não de diagnóstico.',
      'Use os comentários para revisar os critérios diagnósticos, que aparecem de novo em vários temas.',
    ],
  },
];

const EIXO_PADRAO: EixoSeo = {
  prefixo: '',
  resumo: 'uma das disciplinas do curso',
  sobre: ['Esta disciplina faz parte do ciclo do curso de medicina e tem questões autorais no BoraMed, organizadas por tema.'],
  comoTreinar: ['Treine por tema e leia o comentário de cada questão para entender o raciocínio por trás da resposta.'],
};

export const DISCIPLINAS: readonly DisciplinaSeo[] = acervo.disciplinas;
export const ACERVO_GERADO_EM: string = acervo.geradoEm;

export const PERIODOS: readonly number[] = [...new Set(DISCIPLINAS.map((d) => d.periodo))].sort((a, b) => a - b);

/** "3o-periodo": o slug do período na URL. */
export function slugPeriodo(periodo: number): string {
  return `${periodo}o-periodo`;
}

export function periodoPorSlug(slug: string): number | undefined {
  const m = /^(\d{1,2})o-periodo$/.exec(slug);
  const periodo = m ? Number(m[1]) : NaN;
  return PERIODOS.includes(periodo) ? periodo : undefined;
}

export function disciplinasDoPeriodo(periodo: number): readonly DisciplinaSeo[] {
  return DISCIPLINAS.filter((d) => d.periodo === periodo);
}

export function disciplinaPorSlug(periodo: number, slug: string): DisciplinaSeo | undefined {
  return DISCIPLINAS.find((d) => d.periodo === periodo && d.slug === slug);
}

export function eixoDa(disciplina: Pick<DisciplinaSeo, 'sigla'>): EixoSeo {
  const prefixo = disciplina.sigla.split(/\s+/)[0]?.toUpperCase() ?? '';
  return EIXOS.find((e) => e.prefixo === prefixo) ?? EIXO_PADRAO;
}

export function caminhoPeriodo(periodo: number): string {
  return `/medicina-afya/${slugPeriodo(periodo)}`;
}

export function caminhoDisciplina(d: Pick<DisciplinaSeo, 'periodo' | 'slug'>): string {
  return `${caminhoPeriodo(d.periodo)}/${d.slug}`;
}

/** "7.041" — número com separador de milhar. */
export function formatarNumero(n: number): string {
  return n.toLocaleString('pt-BR');
}

export function totalQuestoes(lista: readonly DisciplinaSeo[] = DISCIPLINAS): number {
  return lista.reduce((s, d) => s + d.questoes, 0);
}

// ---- Textos de SEO (título até 60, descrição até 155 caracteres) ----

export function tituloDisciplina(d: DisciplinaSeo): string {
  const longo = `${d.sigla} Afya ${d.periodo}º período: questões e simulados`;
  return longo.length <= 60 ? longo : `${d.sigla} Afya: questões e simulados`;
}

export function descricaoDisciplina(d: DisciplinaSeo): string {
  const longa = `${formatarNumero(d.questoes)} questões autorais de ${d.sigla} (${d.periodo}º período) no modelo das provas da Afya, em ${d.temas.length} temas, com comentário. Treine para a N1 e a N2.`;
  if (longa.length <= 155) return longa;
  return `${formatarNumero(d.questoes)} questões autorais de ${d.sigla} no modelo das provas da Afya, por tema e com comentário. Treine para a N1 e a N2.`;
}

export function tituloPeriodo(periodo: number): string {
  return `${periodo}º período de medicina Afya: questões e simulados`;
}

export function descricaoPeriodo(periodo: number): string {
  const lista = disciplinasDoPeriodo(periodo);
  const siglas = lista.map((d) => d.sigla).join(', ');
  const longa = `Questões autorais do ${periodo}º período no modelo das provas da Afya: ${siglas}. Simulados por tema para a N1, a N2 e a integradora.`;
  if (longa.length <= 155) return longa;
  return `${formatarNumero(totalQuestoes(lista))} questões autorais do ${periodo}º período no modelo das provas da Afya, por disciplina e tema. Treine para a N1 e a N2.`;
}

export const TITULO_HUB = 'Medicina Afya: questões e simulados por período';
export const DESCRICAO_HUB =
  'Questões autorais de medicina no modelo das provas da Afya, organizadas por período, disciplina e tema: SOI, HAM, IESC, MCM, Clínica Cirúrgica e Integrada.';

/** Perguntas frequentes da página de disciplina, montadas com os dados dela. */
export function faqDisciplina(d: DisciplinaSeo): readonly FaqSeo[] {
  const principais = d.temas.slice(0, 5).map((t) => t.nome);
  const faq: FaqSeo[] = [
    {
      pergunta: `Quais temas de ${d.sigla} têm questões no BoraMed?`,
      resposta:
        principais.length > 0
          ? `O BoraMed tem questões de ${d.sigla} em ${d.temas.length} temas. Os que têm mais questões são: ${principais.join('; ')}.`
          : `O BoraMed tem ${formatarNumero(d.questoes)} questões de ${d.sigla}, organizadas por tema.`,
    },
    {
      pergunta: `O BoraMed tem provas antigas de ${d.sigla} da Afya?`,
      resposta:
        'Não. O BoraMed é uma plataforma independente, sem vínculo com a Afya. As questões são autorais, escritas no modelo das avaliações, para você treinar o formato e o conteúdo da prova.',
    },
  ];
  if (d.discursivas > 0) {
    faq.push({
      pergunta: `Tem questão discursiva de ${d.sigla}?`,
      resposta: `Sim. São ${formatarNumero(d.discursivas)} questões discursivas de ${d.sigla}, com resposta corrigida por IA e comparada com uma resposta modelo.`,
    });
  }
  if (d.laboratorio > 0) {
    faq.push({
      pergunta: `Tem questão de laboratório de ${d.sigla}?`,
      resposta: `Sim. São ${formatarNumero(d.laboratorio)} questões de laboratório, muitas com imagem de lâmina ou peça, para treinar a prova prática.`,
    });
  }
  faq.push({
    pergunta: 'Dá para treinar de graça?',
    resposta: 'Dá. Você cria a conta grátis e já pode fazer simulados para conhecer a plataforma antes de assinar.',
  });
  return faq;
}
