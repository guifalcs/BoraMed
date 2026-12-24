import { assert, assertEquals, assertMatch, assertStringIncludes } from '@std/assert';
import { handleEmailRecusa } from './handler.ts';

const ENV: Record<string, string> = {
  CRON_SECRET: 's', MILLIONSEND_API_KEY: 'k', MILLIONSEND_FROM: 'BoraMed <contato@exemplo.com>',
  APP_URL: 'https://app.test', SUPABASE_URL: 'https://ref.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'srv',
};
// deno-lint-ignore no-explicit-any
type Chamada = { url: string; headers: any; body: any };

function montar(env: Record<string, string> = {}, resposta: (c: Chamada) => Response | undefined = () => undefined) {
  const chamadas: Chamada[] = [];
  const fetchFake = ((url: string, init: RequestInit = {}) => {
    const c = { url: String(url), headers: init.headers, body: init.body ? JSON.parse(String(init.body)) : null };
    chamadas.push(c);
    const padrao = c.url.includes('/profiles?')
      ? Response.json([{ email: 'dono@exemplo.com', nome_completo: 'Dono Silva' }])
      : Response.json({ id: 'p1' });
    return Promise.resolve(resposta(c) ?? padrao);
  }) as unknown as typeof fetch;
  const e = { ...ENV, ...env };
  return { envios: () => chamadas.filter((c) => c.url.includes('millionsend')), chamadas, deps: { env: (k: string) => e[k], fetch: fetchFake } };
}
const pedido = (modo?: string, segredo = 's') =>
  new Request('https://f', { method: 'POST', headers: { 'x-cron-secret': segredo }, body: JSON.stringify({ modo }) });

Deno.test('email-recusa: sem o segredo, sem modo ou com o envio real travado, nada sai', async () => {
  for (const [req, status] of [[pedido('teste', 'x'), 401], [pedido(), 400], [pedido('real'), 423]] as const) {
    const m = montar();
    assertEquals((await handleEmailRecusa(req, m.deps)).status, status);
    assertEquals(m.chamadas.length, 0);
  }
});

Deno.test('email-recusa: teste manda os 3 só para o super_admin, no visual novo', async () => {
  const m = montar();
  assertEquals((await handleEmailRecusa(pedido('teste'), m.deps)).status, 200);
  assertEquals(m.envios().map((c) => c.body.to), [['dono@exemplo.com'], ['dono@exemplo.com'], ['dono@exemplo.com']]);
  assertEquals(m.envios().map((c) => c.body.html.match(/hero-(\w+)/)[1]), ['cartao', 'pix', 'conversa']);
  for (const c of m.envios()) assert(!/\{\{/.test(c.body.html + c.body.subject));
  const wa = m.envios()[2].body.html.match(/https:\/\/wa\.me[^"]+/)[0];
  assertMatch(new URL(wa).searchParams.get('text')!, /^Oi, Guilherme! Tentei pagar o BoraMed/);
});

Deno.test('email-recusa: teste com mais de um super_admin não envia', async () => {
  const m = montar({}, (c) => c.url.includes('/profiles?') ? Response.json([{ email: 'a@x.co' }, { email: 'b@x.co' }]) : undefined);
  assertEquals((await handleEmailRecusa(pedido('teste'), m.deps)).status, 500);
  assertEquals(m.envios().length, 0);
});

Deno.test('email-recusa: real envia a fila, usa o id como chave e registra sucesso e falha', async () => {
  const fila = [
    { id: 'a', etapa: 1, user_id: '1', email: 'a@x.co', nome_completo: 'ANA LIMA', email_token: 't' },
    { id: 'b', etapa: 3, user_id: '2', email: 'b@x.co', nome_completo: null, email_token: 't' },
  ];
  const m = montar({ EMAIL_RECUSA_ATIVO: 'true' }, (c) => {
    if (c.url.endsWith('inscrever')) return Response.json(2);
    if (c.url.endsWith('reservar')) return Response.json(fila);
    if (c.url.endsWith('concluir')) return Response.json('ok');
    return c.body.to[0] === 'b@x.co' ? new Response('x', { status: 500 }) : undefined;
  });
  assertEquals(await (await handleEmailRecusa(pedido('real'), m.deps)).json(), { modo: 'real', inscritos: 2, enviados: 1, falhas: 1 });
  assertEquals(m.envios()[0].headers['Idempotency-Key'], 'a');
  assertEquals(m.envios().map((c) => c.body.subject), ['Ana, seu pagamento não passou', 'Posso te ajudar com o pagamento?']);
  assertStringIncludes(m.envios()[1].body.html, 'Oi! Aqui é o Guilherme');
  assertEquals(m.chamadas.filter((c) => c.url.endsWith('concluir')).map((c) => c.body.p_ok), [true, false]);
});
