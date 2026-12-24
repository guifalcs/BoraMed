// Textos dos e-mails automáticos. O layout e os tokens vêm do montarEmail().
// `dados` sai de email_automacao_dados(), lido na hora do envio.
import { escaparHtml } from './campanha-email.ts';
import { baseImagens, botao, forte, grifo, linhas, nota, p, tabela, titulo } from './email-layout.ts';
import { conteudoEmailRecusa, type Etapa } from './recusa-email.ts';

export type Fluxo =
  | 'pagamento_recusado' | 'plano_vencendo' | 'renovacao_recusada' | 'pagamento_aprovado' | 'ativacao' | 'inatividade';

export type Dados = {
  plano?: string | null;
  vence_em?: string | null;
  valor_centavos?: number | null;
  metodo?: string | null;
  fatura_url?: string | null;
  recorrente?: boolean;
  primeiro?: boolean;
  tem_plano?: boolean;
};
export type Contexto = { appUrl: string; assetsUrl?: string; temNome: boolean; agora: Date };
/** `marketing: false` = aviso da conta: sem descadastro. */
export type EmailPronto = { assunto: string; html: string; marketing: boolean };

/** Quantos e-mails cada fluxo tem. */
export const ETAPAS: Record<Fluxo, number> = {
  pagamento_recusado: 3, plano_vencendo: 3, renovacao_recusada: 2, pagamento_aprovado: 1, ativacao: 3, inatividade: 2,
};

export const dataExtenso = (iso: string) =>
  new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' }).format(new Date(iso));
const dataCompleta = (iso: string) =>
  new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' }).format(new Date(iso));
const reais = (centavos: number) => `R$ ${(centavos / 100).toFixed(2).replace('.', ',')}`;
/** Mesma regra da tela Minha assinatura: só link https do Asaas. */
export const faturaSegura = (url?: string | null) => url && /^https:\/\/([a-z0-9-]+\.)*asaas\.com\//.test(url) ? url : null;
const nomeMetodo = (m?: string | null) => !m ? null : m === 'pix' ? 'Pix' : m.startsWith('bol') || m === 'pec' ? 'Boleto' : 'Cartão';

export function conteudoAutomacao(fluxo: Fluxo, etapa: number, dados: Dados, ctx: Contexto): EmailPronto {
  if (fluxo === 'pagamento_recusado') {
    return { ...conteudoEmailRecusa(etapa as Etapa, ctx.appUrl, ctx.temNome, ctx.assetsUrl), marketing: true };
  }
  const c = conteudo(fluxo, etapa, dados, ctx);
  if (ctx.temNome) return c;
  const assunto = c.assunto.replace('{{primeiro_nome}}, ', '');
  return { ...c, assunto: assunto.charAt(0).toUpperCase() + assunto.slice(1), html: c.html.replace('Oi, {{primeiro_nome}}.', 'Oi!') };
}

function conteudo(fluxo: Exclude<Fluxo, 'pagamento_recusado'>, etapa: number, d: Dados, ctx: Contexto): EmailPronto {
  const app = ctx.appUrl.replace(/\/$/, '');
  const img = baseImagens(ctx.appUrl, ctx.assetsUrl);
  const url = (rota: string) => `${app}${rota}?utm_source=email&amp;utm_medium=automacao&amp;utm_campaign=${fluxo}-${etapa}`;
  const topo = (hero: string, preheader: string) => `<!-- hero: ${hero} -->\n<!-- preheader: ${preheader} -->`;
  const monta = (assunto: string, partes: string[], marketing = true): EmailPronto => ({ assunto, html: partes.filter(Boolean).join('\n'), marketing });
  const plano = d.plano ? `plano ${forte(escaparHtml(d.plano))}` : 'plano';
  const formas = linhas([
    { icone: `${img}/ico-pix.png`, titulo: 'Pix', texto: 'Aprova na hora e não renova sozinho.' },
    { icone: `${img}/ico-cartao.png`, titulo: 'Cartão', texto: 'No semestral, em até 3x sem juros.' },
  ]);

  switch (fluxo) {
    case 'plano_vencendo': {
      const quando = d.vence_em ? dataExtenso(d.vence_em) : 'breve';
      if (etapa === 1) {
        return monta(`{{primeiro_nome}}, seu plano vence em ${quando}`, [
          topo('calendario', 'Até lá, seu acesso continua normal.'),
          titulo(`Seu plano vence em ${quando.replace(/ /g, '&nbsp;')}`),
          p(`Oi, {{primeiro_nome}}. Seu ${plano} está chegando ao fim. Até lá, o acesso continua normal.`),
          p(`Ele ${grifo('não renova sozinho')}, então nada será cobrado. Assim que vencer, você pode escolher um plano de novo, e seu histórico continua salvo.`),
          botao('Aproveitar e treinar', url('/dashboard')),
          nota('A gente te avisa quando der para renovar.'),
        ]);
      }
      if (etapa === 2) {
        return monta('{{primeiro_nome}}, seu plano venceu', [
          topo('calendario', 'Renove e continue de onde parou.'),
          titulo('Seu plano venceu. Bora&nbsp;renovar?'),
          p(`Oi, {{primeiro_nome}}. Seu ${plano} terminou em ${quando}. ${grifo('Seu histórico continua salvo')}: é só renovar e seguir de onde parou.`),
          formas,
          botao('Renovar meu plano', url('/planos')),
          nota('Precisa de ajuda? É só responder este e-mail.'),
        ]);
      }
      return monta('{{primeiro_nome}}, quer continuar de onde parou?', [
        topo('cerebro', 'Seu histórico está te esperando.'),
        titulo('Continue de onde você&nbsp;parou'),
        p(`Oi, {{primeiro_nome}}. Faz uns dias que seu plano venceu, e tudo o que você já treinou continua salvo na sua conta.`),
        p('Com um plano ativo, os treinos nacionais voltam a ficar sem limite.'),
        botao('Ver os planos', url('/planos')),
        nota('Se decidiu parar por aqui, tudo bem. Este é o último lembrete sobre isso.'),
      ]);
    }

    case 'renovacao_recusada': {
      const fatura = faturaSegura(d.fatura_url);
      const ativo = !!d.vence_em && new Date(d.vence_em) > ctx.agora;
      const acesso = !d.vence_em ? '' : ativo
        ? ` Seu acesso continua até ${forte(dataExtenso(d.vence_em))}.`
        : ` Seu acesso terminou em ${forte(dataExtenso(d.vence_em))} e volta assim que o pagamento for aprovado.`;
      const acao = fatura
        ? botao('Pagar com outro cartão', escaparHtml(fatura))
        : botao('Ver minha assinatura', url('/dashboard/assinatura'));
      if (etapa === 1) {
        return monta('{{primeiro_nome}}, não conseguimos renovar seu plano', [
          topo('cartao', 'O cartão recusou a cobrança deste mês.'),
          titulo('Não conseguimos renovar seu&nbsp;plano'),
          p(`Oi, {{primeiro_nome}}. O cartão recusou a cobrança do seu ${plano}.${acesso}`),
          p('Pode ser limite, cartão vencido ou uma trava do banco. Pagar a fatura com outro cartão costuma resolver.'),
          acao,
          nota('Já pagou? Pode ignorar este e-mail.'),
        ], false);
      }
      return monta('{{primeiro_nome}}, sua fatura continua em aberto', [
        topo('cartao', 'Ainda dá para resolver com outro cartão.'),
        titulo('Sua fatura continua em&nbsp;aberto'),
        p(`Oi, {{primeiro_nome}}. A renovação do seu ${plano} ainda não passou.${acesso}`),
        acao,
        nota('Travou em alguma coisa? Responda este e-mail e a gente te ajuda.'),
      ], false);
    }

    case 'pagamento_aprovado': {
      const renovacao = !!d.recorrente && !d.primeiro;
      const metodo = nomeMetodo(d.metodo);
      const resumo = tabela([
        ['Plano', d.plano ? escaparHtml(d.plano) : ''],
        ['Valor', d.valor_centavos != null ? reais(d.valor_centavos) : ''],
        ['Pagamento', metodo ?? ''],
        [d.recorrente ? 'Próxima cobrança' : 'Acesso até', d.vence_em ? dataCompleta(d.vence_em) : ''],
      ]);
      return monta(renovacao ? '{{primeiro_nome}}, seu plano foi renovado' : '{{primeiro_nome}}, seu pagamento foi aprovado', [
        topo('aprovado', renovacao ? 'Tudo certo com a sua assinatura.' : 'Seu acesso já está liberado.'),
        titulo(renovacao ? 'Plano renovado' : 'Pagamento aprovado. Bora&nbsp;treinar!'),
        p(renovacao
          ? 'Oi, {{primeiro_nome}}. A cobrança passou e seu acesso continua normal.'
          : `Oi, {{primeiro_nome}}. Recebemos seu pagamento e ${grifo('seu acesso já está liberado')}.`),
        resumo,
        botao(renovacao ? 'Continuar treinando' : 'Fazer um simulado', url('/dashboard/simulados')),
        nota(d.recorrente
          ? 'A assinatura renova todo mês no cartão. Você cancela quando quiser em Minha assinatura.'
          : 'É um pagamento único: não renova sozinho. A gente te avisa antes de vencer.'),
      ], false);
    }

    case 'ativacao':
      if (etapa === 1) {
        return monta(d.tem_plano ? '{{primeiro_nome}}, bora pro primeiro simulado?' : '{{primeiro_nome}}, seu primeiro simulado é grátis', [
          topo('gabarito', 'Escolha um treino e veja onde você perde ponto.'),
          titulo('Bora pro primeiro&nbsp;simulado?'),
          p(`Oi, {{primeiro_nome}}. Sua conta está pronta, só falta estrear.${d.tem_plano ? '' : ' Os três primeiros simulados são grátis, sem cartão.'}`),
          linhas([
            { n: 1, titulo: 'Escolha um treino', texto: 'No modelo das provas que você faz.' },
            { n: 2, titulo: 'Responda no seu ritmo', texto: 'Cronometrado, ou no modo estudo, com gabarito a cada questão.' },
            { n: 3, titulo: 'Veja onde perdeu ponto', texto: 'O resultado mostra os temas para revisar.' },
          ]),
          botao('Fazer meu primeiro simulado', url('/dashboard/simulados')),
        ]);
      }
      if (etapa === 2) {
        return monta('{{primeiro_nome}}, você sabe onde perde ponto?', [
          topo('cerebro', 'Um simulado já mostra por onde começar a revisar.'),
          titulo('Você sabe onde perde&nbsp;ponto?'),
          p('Oi, {{primeiro_nome}}. Estudar tudo de novo cansa. Saber o que revisar primeiro ajuda bem mais.'),
          p(`Faça um simulado e ${grifo('veja os temas em que você mais erra')}. Nas discursivas, a Aurora corrige na hora e dá a nota de 0 a 100.`),
          botao('Descobrir agora', url('/dashboard/simulados')),
        ]);
      }
      return monta('{{primeiro_nome}}, ficou alguma dúvida?', [
        topo('conversa', 'Responda este e-mail e a gente te ajuda.'),
        titulo('Ficou alguma&nbsp;dúvida?'),
        p('Oi, {{primeiro_nome}}. Vi que você criou a conta e ainda não fez nenhum simulado.'),
        p('Se travou em alguma coisa ou não achou o que procurava, responda este e-mail e me conta. Eu leio.'),
        botao('Ver os treinos', url('/dashboard/simulados')),
        nota('Este é o último lembrete sobre isso.'),
      ]);

    case 'inatividade':
      if (etapa === 1) {
        return monta('{{primeiro_nome}}, tô com saudade de você', [
          topo('coracao', 'Vem treinar comigo, vai.'),
          titulo('Tô com saudade de&nbsp;você'),
          p('Oi, {{primeiro_nome}}. Faz um tempinho que você não aparece por aqui. As questões perguntaram por você, e eu não soube o que responder.'),
          p(`${grifo('Vem fazer um simulado?')} Pode ser curtinho. Prometo não perguntar por onde você andou.`),
          botao('Matar a saudade', url('/dashboard/simulados')),
          nota('Com carinho, BoraMed.'),
        ]);
      }
      return monta('{{primeiro_nome}}, eu ainda não superei', [
        topo('coracao', 'Última tentativa, juro.'),
        titulo('Eu ainda não&nbsp;superei'),
        p('Oi, {{primeiro_nome}}. Falei que estava com saudade e fiquei no vácuo. Tudo bem, eu entendo: aula, prova, vida.'),
        p(`Mas a próxima prova vem de qualquer jeito, e ${grifo('eu queria te ver chegar nela com o treino em dia')}.`),
        botao('Dar mais uma chance', url('/dashboard/simulados')),
        nota('Não vou insistir. Quando quiser voltar, estou aqui.'),
      ]);
  }
}
