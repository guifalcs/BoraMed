// ============================================================
// descadastrar-email — opt-out em um clique (RFC 8058)
//
// É a URL do header `List-Unsubscribe` das campanhas. Pública (sem JWT): quem
// chama é o Gmail/Outlook, não o aluno logado.
//
//   POST ?token=<email_token>  → grava o opt-out (mesma RPC da página
//                                /descadastrar). Responde 200 sempre, para não
//                                servir de oráculo de tokens.
//   GET  ?token=<email_token>  → só redireciona para a página /descadastrar.
//                                GET não descadastra: scanners de link e
//                                pré-visualização fazem GET sozinhos.
//
// Secrets: APP_URL (destino do redirect). SUPABASE_URL/ANON_KEY vêm do runtime.
// ============================================================
import { createClient } from '@supabase/supabase-js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  const token = new URL(req.url).searchParams.get('token') ?? '';
  const appUrl = (Deno.env.get('APP_URL') ?? '').replace(/\/$/, '');

  if (req.method === 'GET') {
    return Response.redirect(`${appUrl}/descadastrar?token=${encodeURIComponent(token)}`, 302);
  }
  if (req.method !== 'POST') return new Response(null, { status: 405 });

  if (UUID.test(token)) {
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error } = await supabase.rpc('descadastrar_email_marketing', { p_token: token });
    // Erro de banco é o único caso em que vale o provedor tentar de novo.
    if (error) {
      console.error('descadastrar-email: rpc falhou', error.message);
      return new Response(null, { status: 500 });
    }
  }
  return new Response(null, { status: 200 });
});
