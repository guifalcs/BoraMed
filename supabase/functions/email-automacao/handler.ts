// email-automacao: envia os e-mails automáticos (fila email_automacao_envio).
//   {"modo":"teste","fluxos":["ativacao"]} manda os e-mails com dados de exemplo SÓ
//       para o super_admin; não toca na fila. Sem `fluxos`, manda todos.
//   {"modo":"real"} processa a fila. Travas (secrets):
//       EMAIL_AUTOMACAO_ATIVO=true → todos os fluxos ativos em email_automacao_fluxo;
//       EMAIL_RECUSA_ATIVO=true    → só pagamento recusado;
//       nenhum dos dois            → 423, nada sai.
// Auth: header x-cron-secret == CRON_SECRET (verify_jwt=false; quem chama é o pg_net).
import { conteudoAutomacao, type Dados, ETAPAS, type Fluxo } from '../_shared/automacao-email.ts';
import { type Destinatario, montarEmail } from '../_shared/campanha-email.ts';

const TOKEN_NULO = '00000000-0000-0000-0000-000000000000';
const API = 'https://api.millionsend.com/emails';

export interface Deps {
  env(k: string): string | undefined;
  fetch: typeof fetch;
  agora(): Date;
}
type Envio = { ok: true; id: string | null } | { ok: false; erro: string };
type Linha = Destinatario & { id: string; fluxo: Fluxo; etapa: number; dados: Dados | null };

const json = (d: unknown, status = 200) =>
  new Response(JSON.stringify(d), { status, headers: { 'Content-Type': 'application/json' } });

export async function handleEmailAutomacao(req: Request, deps: Deps): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);
  const segredo = deps.env('CRON_SECRET');
  if (!segredo) return json({ error: 'config error' }, 500);
  if (req.headers.get('x-cron-secret') !== segredo) return json({ error: 'unauthorized' }, 401);

  const body = (await req.json().catch(() => null)) as { modo?: string; fluxos?: unknown } | null;
  const modo = body?.modo;
  if (modo !== 'teste' && modo !== 'real') return json({ error: 'modo inválido' }, 400);
  const tudo = deps.env('EMAIL_AUTOMACAO_ATIVO') === 'true';
  if (modo === 'real' && !tudo && deps.env('EMAIL_RECUSA_ATIVO') !== 'true') {
    return json({ error: 'envio real travado' }, 423);
  }

  const apiKey = deps.env('MILLIONSEND_API_KEY')?.trim();
  const remetente = deps.env('MILLIONSEND_FROM')?.trim();
  const appUrl = deps.env('APP_URL')?.replace(/\/$/, '');
  const base = deps.env('SUPABASE_URL')?.replace(/\/$/, '');
  if (!apiKey || !remetente || !appUrl || !base) return json({ error: 'config error' }, 500);

  const enviar = async (d: Destinatario, fluxo: Fluxo, etapa: number, dados: Dados, chave: string): Promise<Envio> => {
    const c = conteudoAutomacao(fluxo, etapa, dados, {
      appUrl,
      assetsUrl: deps.env('EMAIL_ASSETS_URL'),
      temNome: !!d.nome_completo?.trim(),
      agora: deps.agora(),
    });
    const email = montarEmail(d, {
      remetente,
      assunto: c.assunto,
      htmlBase: c.html,
      marketing: c.marketing,
      appUrl,
      assetsUrl: deps.env('EMAIL_ASSETS_URL'),
      functionsUrl: `${base}/functions/v1`,
    });
    try {
      const r = await deps.fetch(API, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': chave,
        },
        body: JSON.stringify(email),
        signal: AbortSignal.timeout(15000),
      });
      const texto = await r.text();
      if (!r.ok) return { ok: false, erro: `${r.status} ${texto.slice(0, 300)}` };
      let id: string | null = null;
      try {
        id = (JSON.parse(texto) as { id?: string }).id ?? null;
      } catch { /* aceito sem id */ }
      return { ok: true, id };
    } catch (e) {
      return { ok: false, erro: (e as Error).message };
    }
  };

  const chave = deps.env('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const auth = { apikey: chave, Authorization: `Bearer ${chave}` };

  if (modo === 'teste') {
    const r = await deps.fetch(
      `${base}/rest/v1/profiles?papel=eq.super_admin&banido=eq.false&select=email,nome_completo&limit=2`,
      { headers: auth },
    );
    const admins = r.ok ? (await r.json()) as { email: string; nome_completo: string | null }[] : [];
    // Mais de um super_admin = destino ambíguo: melhor não enviar.
    if (admins.length !== 1) return json({ error: 'super_admin único não encontrado' }, 500);
    const d: Destinatario = { user_id: '', ...admins[0], email_token: TOKEN_NULO };
    const rodada = crypto.randomUUID();
    const pedidos = Array.isArray(body?.fluxos) ? body.fluxos : Object.keys(ETAPAS);
    const exemplo: Dados = {
      plano: 'Avançado Semestral', valor_centavos: 29940, metodo: 'pix', recorrente: false, primeiro: true,
      vence_em: new Date(deps.agora().getTime() + 7 * 864e5).toISOString(),
    };
    const resultados: Array<Envio & { fluxo: Fluxo; etapa: number }> = [];
    for (const fluxo of (Object.keys(ETAPAS) as Fluxo[]).filter((f) => pedidos.includes(f))) {
      for (let etapa = 1; etapa <= ETAPAS[fluxo]; etapa++) {
        // Depois de vencer, o exemplo precisa ter vencido.
        const dados = fluxo === 'plano_vencendo' && etapa > 1
          ? { ...exemplo, vence_em: new Date(deps.agora().getTime() - 36e5).toISOString() }
          : fluxo === 'renovacao_recusada' ? { ...exemplo, plano: 'Avançado Mensal', recorrente: true, primeiro: false } : exemplo;
        resultados.push({ fluxo, etapa, ...(await enviar(d, fluxo, etapa, dados, `teste-${rodada}-${fluxo}-${etapa}`)) });
      }
    }
    return json({ modo, resultados }, resultados.length && resultados.every((r) => r.ok) ? 200 : 502);
  }

  const rpc = async (nome: string, args: Record<string, unknown>) => {
    const r = await deps.fetch(`${base}/rest/v1/rpc/${nome}`, {
      method: 'POST',
      headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    });
    if (!r.ok) throw new Error(`${nome}: ${r.status}`);
    return await r.json();
  };
  const fluxos = tudo ? null : ['pagamento_recusado'];
  try {
    const inscritos = await rpc('email_automacao_inscrever', { p_fluxos: fluxos });
    const fila = (await rpc('email_automacao_reservar', { p_limite: 20, p_fluxos: fluxos })) as Linha[];
    let enviados = 0;
    let falhas = 0;
    for (const l of fila) {
      const r = await enviar(l, l.fluxo, l.etapa, l.dados ?? {}, l.id);
      await rpc('email_automacao_concluir', {
        p_id: l.id, p_ok: r.ok, p_provider_id: r.ok ? r.id : null, p_erro: r.ok ? null : r.erro,
      });
      if (r.ok) enviados++;
      else falhas++;
    }
    return json({ modo, inscritos, enviados, falhas });
  } catch (e) {
    console.error('email-automacao:', (e as Error).message);
    return json({ error: 'falha ao processar a fila' }, 500);
  }
}
