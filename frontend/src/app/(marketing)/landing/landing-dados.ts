import { environment } from '../../../environments/environment';

export interface LandingDuvida {
  readonly pergunta: string;
  readonly resposta: string;
}

/** Quantas dúvidas aparecem antes do "Ver mais". As primeiras são as que mais pesam na decisão. */
export const DUVIDAS_VISIVEIS = 7;

/** Dúvidas frequentes: alimentam a seção da landing e o JSON-LD de FAQ. */
export const LANDING_DUVIDAS: readonly LandingDuvida[] = [
  {
    pergunta: 'O BoraMed tem vínculo oficial com a Afya?',
    resposta:
      'Não. O BoraMed é uma plataforma independente, sem vínculo com a Afya ou qualquer instituição. Apenas seguimos o modelo das avaliações para deixar o seu treino o mais realista possível.',
  },
  {
    pergunta: 'O que torna as questões do BoraMed diferentes?',
    resposta:
      'São questões autorais, criadas no mesmo formato e nível de cobrança das avaliações que você faz, para treinar o raciocínio que a prova exige. Os treinos por tema e de laboratório cobrem, hoje, o primeiro e o segundo período; os demais estão em produção.',
  },
  {
    pergunta: 'Como funciona a correção das questões discursivas por IA?',
    resposta:
      'Você escreve a resposta e a Aurora, nossa IA corretora, avalia na hora: dá uma nota de 0 a 100, aponta os pontos que você acertou, os que faltaram e comenta os erros. Funciona no modo estudo e no simulado, em toda questão discursiva.',
  },
  {
    pergunta: 'Dá para conversar com a Aurora?',
    resposta:
      'Dá, nos planos Essencial e Avançado. Ela tira dúvidas da matéria, explica por que você errou uma questão e responde sobre o seu desempenho, seus simulados e suas notas. Cada plano tem um limite de uso por sessão e por semana, maior no Avançado, em que ela também monta simulados e flashcards.',
  },
  {
    pergunta: 'Os gabaritos das provas são grátis? São oficiais?',
    resposta:
      'São grátis: basta criar sua conta, sem cartão, e abrir a área de Gabaritos. Logo depois da prova, a equipe BoraMed resolve as questões e publica o gabarito extraoficial do período, e você marca suas respostas para ver a nota na hora. Não é o gabarito oficial e pode ter divergências; o que vale é sempre o divulgado pela sua instituição.',
  },
  {
    pergunta: 'Preciso cancelar para não ser cobrado de novo?',
    resposta:
      'Só no plano mensal pago com cartão: ele é uma assinatura que renova todo mês, e você cancela quando quiser em Minha assinatura, mantendo o acesso até o fim do período já pago. O mensal pago por Pix (1 mês) e o semestral (6 meses) são pagamentos únicos e não renovam sozinhos.',
  },
  {
    pergunta: 'Como funciona a garantia de 7 dias?',
    resposta:
      'Assinou e não gostou? Em até 7 dias após a compra você pede o reembolso e devolvemos 100% do valor, sem perguntas, conforme o Código de Defesa do Consumidor.',
  },
  {
    pergunta: 'Quais formas de pagamento posso usar?',
    resposta: environment.assinaturaCartaoAsaas
      ? 'No mensal, você assina no cartão pela página segura do Asaas ou paga 1 mês com Pix. No semestral, paga com cartão em até 3x sem juros, Pix ou boleto, em campos seguros do Mercado Pago.'
      : 'Tudo acontece sem sair da plataforma, em campos seguros do Mercado Pago. Você paga com cartão, Pix ou boleto. No semestral, pode parcelar no cartão em até 3x sem juros.',
  },
  {
    pergunta: 'A nota da Aurora é a correção oficial da prova?',
    resposta:
      'Não. A Aurora é um apoio ao seu estudo: mostra a direção da resposta e os pontos esperados para você treinar, mas não reproduz os critérios exatos dos professores nem substitui a correção oficial.',
  },
  {
    pergunta: 'Consigo estudar pelo celular?',
    resposta:
      'Sim. O BoraMed funciona direto no navegador do celular, tablet ou computador, sem precisar instalar nada e com seu progresso salvo em todos os dispositivos.',
  },
  {
    pergunta: 'Como revisar meus erros depois do simulado?',
    resposta:
      'Ao finalizar, você vê sua nota, os temas em que mais errou e a explicação de cada questão. Toda questão errada também vai para o seu Caderno de Erros, agrupada por tema, onde você pode refazer avulso ou montar um simulado só com o que ainda precisa dominar. Disponível para assinantes Essencial e Avançado.',
  },
  {
    pergunta: 'Existe simulado de laboratório?',
    resposta:
      'Sim. As questões de laboratório trazem imagens reais de lâminas e peças no enunciado, para treinar o reconhecimento visual que a prova prática cobra. Você pode experimentar no plano grátis, no simulado que monta escolhendo os temas; para montar sem limite, é o plano Avançado.',
  },
  {
    pergunta: 'Como funcionam os flashcards?',
    resposta:
      'Os flashcards fazem parte do plano Avançado. Você estuda com decks prontos do BoraMed ou cria os seus, com imagens na pergunta e na resposta. Se quiser, publique seus decks no feed da comunidade.',
  },
  {
    pergunta: 'A assinatura dá acesso à comunidade?',
    resposta:
      'Sim. Toda assinatura inclui acesso à comunidade do BoraMed no WhatsApp, onde estudantes trocam dúvidas, materiais e dicas de estudo.',
  },
];
