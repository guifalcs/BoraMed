import { assert, assertEquals, assertStringIncludes } from '@std/assert';
import { HEROS, layoutEmail, lerMarcadores } from './email-layout.ts';

const APP = 'https://www.boramedoficial.com.br';

Deno.test('lerMarcadores: escolhe a gravura e a prévia e tira os comentários do corpo', () => {
  assertEquals(lerMarcadores('<!-- hero: pix -->\n<!-- preheader: Oi, tudo certo -->\n<p>x</p>'), {
    hero: 'pix', preheader: 'Oi, tudo certo', corpo: '<p>x</p>',
  });
});

Deno.test('lerMarcadores: gravura desconhecida cai na padrão; outros comentários ficam', () => {
  const r = lerMarcadores('<!-- hero: nada --><!--[if mso]>x<![endif]-->');
  assertEquals(r.hero, 'cerebro');
  assertEquals(r.corpo, '<!--[if mso]>x<![endif]-->');
});

Deno.test('toda gravura tem arquivo publicado', () => {
  for (const h of [...HEROS.map((x) => `hero-${x}.jpg`), 'logo-cor.png', 'ico-pix.png', 'ico-cartao.png', 'ico-whatsapp.png']) {
    assert(Deno.statSync(new URL(`../../../frontend/public/brand/email/${h}`, import.meta.url)).isFile, h);
  }
});

Deno.test('e-mail de conta não leva descadastro', () => {
  assert(!layoutEmail('<p>x</p>', { appUrl: APP, marketing: false }).includes('link_descadastro'));
});

Deno.test('templates de auth: links do GoTrue intactos e sem token das campanhas', () => {
  for (const [nome, tipo] of [['confirm-signup', 'type=email&next=/dashboard'], ['reset-password', 'type=recovery&next=/redefinir-senha']]) {
    const html = Deno.readTextFileSync(new URL(`../../email-templates/${nome}.html`, import.meta.url));
    assertStringIncludes(html, `href="{{ .SiteURL }}/auth/confirmar?token_hash={{ .TokenHash }}&${tipo}"`);
    assertEquals([...html.matchAll(/\{\{\s*([^}]+?)\s*\}\}/g)].filter((m) => !m[1].startsWith('.')), []);
  }
});
