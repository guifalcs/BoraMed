// Textos do fluxo de pagamento recusado (1h, 24h, 3 dias). O layout, os tokens
// e o List-Unsubscribe vêm do montarEmail() das campanhas.
import { baseImagens, botao, grifo, linhas, nota, p, titulo, VERDE } from './email-layout.ts';

export type Etapa = 1 | 2 | 3;
type Conteudo = { assunto: string; html: string };

const WHATSAPP = 'https://wa.me/5531994422569?text=' + encodeURIComponent(
  'Oi, Guilherme! Tentei pagar o BoraMed e não passou. Pode me ajudar? Meu e-mail de cadastro é: ',
);

/** Sem nome no cadastro, o fallback "Tudo bem" viraria "Oi, Tudo bem." */
export function conteudoEmailRecusa(etapa: Etapa, appUrl: string, temNome = true, assetsUrl?: string): Conteudo {
  const c = conteudo(etapa, appUrl, baseImagens(appUrl, assetsUrl));
  if (temNome) return c;
  const assunto = c.assunto.replace('{{primeiro_nome}}, ', '');
  return {
    assunto: assunto.charAt(0).toUpperCase() + assunto.slice(1),
    html: c.html.replace('Oi, {{primeiro_nome}}.', 'Oi!'),
  };
}

function conteudo(etapa: Etapa, appUrl: string, img: string): Conteudo {
  const planos = `${appUrl.replace(/\/$/, '')}/planos?utm_source=email&amp;utm_medium=automacao&amp;utm_campaign=recusa-${etapa}`;
  if (etapa === 1) {
    return {
      assunto: '{{primeiro_nome}}, seu pagamento não passou',
      html: [
        '<!-- hero: cartao -->\n<!-- preheader: Dá para resolver com Pix ou outro cartão. -->',
        titulo('Seu pagamento não&nbsp;passou'),
        p('Oi, {{primeiro_nome}}. O cartão não foi aprovado, então seu acesso ainda não foi liberado. Isso acontece até com limite e dados certos.'),
        p(`Tentar o mesmo cartão costuma dar no mesmo. ${grifo('Estes dois caminhos resolvem mais rápido:')}`),
        linhas([
          { icone: `${img}/ico-pix.png`, titulo: 'Pix', texto: 'Aprova na hora e não renova sozinho.' },
          { icone: `${img}/ico-cartao.png`, titulo: 'Outro cartão', texto: 'No semestral, em até 3x sem juros.' },
        ]),
        botao('Concluir meu pagamento', planos),
        nota('Travou de novo? Responda este e-mail e a gente te ajuda.'),
      ].join('\n'),
    };
  }
  if (etapa === 2) {
    return {
      assunto: '{{primeiro_nome}}, dá pra concluir com Pix',
      html: [
        '<!-- hero: pix -->\n<!-- preheader: Pagamento único, com aprovação na hora. -->',
        titulo('Conclua com Pix em&nbsp;um&nbsp;minuto'),
        p('Oi, {{primeiro_nome}}. Seu acesso ainda está pendente. No Pix você não depende da aprovação do cartão.'),
        linhas([
          { n: 1, titulo: 'Escolha seu plano', texto: 'Mensal ou semestral, os dois aceitam Pix.' },
          { n: 2, titulo: 'Pague o código', texto: 'Ele vale por 30 minutos.' },
          { n: 3, titulo: 'Comece a treinar', texto: 'O acesso é liberado assim que o Pix cai.' },
        ]),
        botao('Pagar com Pix', planos),
        nota('É um pagamento único: não renova sozinho. E você tem 7 dias de garantia.'),
      ].join('\n'),
    };
  }
  return {
    assunto: '{{primeiro_nome}}, posso te ajudar com o pagamento?',
    html: [
      '<!-- hero: conversa -->\n<!-- preheader: Me chama no WhatsApp que a gente resolve junto. -->',
      titulo('Vamos resolver isso&nbsp;juntos?'),
      p('Oi, {{primeiro_nome}}. Aqui é o Guilherme, do BoraMed.'),
      p('Vi que seu pagamento não passou e que você ainda está sem acesso. Se ainda quiser entrar, me chama no WhatsApp. A mensagem já vai pronta, é só completar com seu e-mail.'),
      botao('Chamar no WhatsApp', WHATSAPP, { cor: VERDE, icone: `${img}/ico-whatsapp.png` }),
      nota('Se decidiu não seguir agora, tudo bem. Este é o último e-mail sobre isso.'),
    ].join('\n'),
  };
}
