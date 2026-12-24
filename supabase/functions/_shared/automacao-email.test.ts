import { assert, assertEquals, assertStringIncludes } from '@std/assert';
import { conteudoAutomacao, dataExtenso, ETAPAS, faturaSegura, type Fluxo } from './automacao-email.ts';

const CTX = { appUrl: 'https://app.test/', temNome: true, agora: new Date('2027-03-10T13:00:00Z') };

Deno.test('data de vencimento sai no fuso de Brasília', () => {
  assertEquals(dataExtenso('2027-03-11T02:59:59Z'), '10 de março');
});

Deno.test('fatura: só https do Asaas; o resto cai na tela da assinatura', () => {
  assertEquals(faturaSegura('https://www.asaas.com/i/abc'), 'https://www.asaas.com/i/abc');
  for (const ruim of ['http://www.asaas.com/i/1', 'https://asaas.com.golpe.io/x', 'https://golpe.io/asaas.com/', '', null]) {
    assertEquals(faturaSegura(ruim), null);
    const { html } = conteudoAutomacao('renovacao_recusada', 1, { fatura_url: ruim }, CTX);
    assertStringIncludes(html, 'https://app.test/dashboard/assinatura?');
  }
});

Deno.test('renovação recusada: diz se o acesso ainda vale ou já terminou', () => {
  const t = (vence_em: string) => conteudoAutomacao('renovacao_recusada', 1, { vence_em }, CTX).html;
  assertStringIncludes(t('2027-03-12T02:59:59Z'), 'continua até');
  assertStringIncludes(t('2027-03-09T02:59:59Z'), 'terminou em');
});

Deno.test('pagamento aprovado: compra avulsa, 1ª assinatura e renovação têm textos próprios', () => {
  const t = (recorrente: boolean, primeiro: boolean) =>
    conteudoAutomacao('pagamento_aprovado', 1, { plano: 'Essencial <b>', valor_centavos: 2390, metodo: 'master', vence_em: '2027-04-10T12:00:00Z', recorrente, primeiro }, CTX);
  assertStringIncludes(t(false, false).html, 'Acesso até');
  assertStringIncludes(t(false, true).html, 'não renova sozinho');
  assertStringIncludes(t(true, true).html, 'Próxima cobrança');
  assertStringIncludes(t(true, false).assunto, 'renovado');
  assertStringIncludes(t(true, false).html, 'R$ 23,90');
  assert(!t(true, false).html.includes('<b>'));
});

Deno.test('ativação: quem já tem plano não lê oferta de simulado grátis', () => {
  assert(!/gr[aá]tis/.test(JSON.stringify(conteudoAutomacao('ativacao', 1, { tem_plano: true }, CTX))));
});

Deno.test('sem nome no cadastro, nenhum e-mail sai com o token do nome', () => {
  for (const [f, n] of Object.entries(ETAPAS)) {
    for (let e = 1; e <= n; e++) {
      const c = conteudoAutomacao(f as Fluxo, e, {}, { ...CTX, temNome: false });
      assert(!(c.assunto + c.html).includes('primeiro_nome'), `${f} ${e}`);
      assertEquals(c.assunto[0], c.assunto[0].toUpperCase());
    }
  }
});
