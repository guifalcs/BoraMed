// Gera os templates do Supabase Auth a partir do mesmo layout das campanhas.
// Uso: deno run --allow-write scripts/emails/templates-auth.ts
// Em produção eles são colados em Authentication > Emails no painel.
import { botao, forte, layoutEmail, nota, p, titulo } from '../../supabase/functions/_shared/email-layout.ts';

const link = (tipo: string, destino: string) =>
  `{{ .SiteURL }}/auth/confirmar?token_hash={{ .TokenHash }}&type=${tipo}&next=${destino}`;
const reserva = (url: string) =>
  `<p style="margin:16px 0 0;font:400 13px/1.5 'Helvetica Neue',Helvetica,Arial,sans-serif;color:#626a88;word-break:break-all;">O botão não abriu? Copie este link: <a href="${url}" style="color:#2554dc;">${url}</a></p>`;

const confirmar = link('email', '/dashboard');
const senha = link('recovery', '/redefinir-senha');

const templates: Record<string, string> = {
  'confirm-signup': [
    '<!-- hero: coracao -->\n<!-- preheader: Um clique e sua conta está ativa. -->',
    titulo('Falta só confirmar seu&nbsp;e-mail'),
    p('Sua conta no BoraMed está quase pronta. Confirme o e-mail e faça seu primeiro simulado: os três primeiros são grátis, sem cartão.'),
    botao('Confirmar e-mail', confirmar),
    nota('O link vale por 24 horas. Se você não criou esta conta, ignore este e-mail.'),
    reserva(confirmar),
  ].join('\n'),
  'reset-password': [
    '<!-- hero: senha -->\n<!-- preheader: O link vale por 1 hora. -->',
    titulo('Crie uma nova&nbsp;senha'),
    p(`Recebemos um pedido para trocar a senha da conta ${forte('{{ .Email }}')}.`),
    botao('Redefinir minha senha', senha),
    nota('O link vale por 1 hora e só funciona uma vez. Se não foi você, ignore este e-mail: sua senha continua a mesma.'),
    reserva(senha),
  ].join('\n'),
};

for (const [nome, conteudo] of Object.entries(templates)) {
  const html = layoutEmail(conteudo, { appUrl: '{{ .SiteURL }}', marketing: false, email: '{{ .Email }}' });
  Deno.writeTextFileSync(new URL(`../../supabase/email-templates/${nome}.html`, import.meta.url), html + '\n');
}
