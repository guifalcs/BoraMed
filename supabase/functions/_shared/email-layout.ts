// Padrão visual de TODOS os e-mails do BoraMed: gravura no topo, título grande,
// um botão. Tabelas e estilo inline porque Gmail e Outlook descartam o resto.
// Módulo puro (sem imports): usado pelas edge functions e pelo gerador dos
// templates de auth (scripts/emails/templates-auth.ts).
//
// O conteúdo escolhe a gravura e a linha de prévia com comentários no começo:
//   <!-- hero: gabarito -->
//   <!-- preheader: Confira e calcule sua nota. -->

/** Uma gravura por assunto: frontend/public/brand/email/hero-*.jpg */
export const HEROS = ['cartao', 'pix', 'conversa', 'gabarito', 'senha', 'coracao', 'cerebro', 'calendario', 'aprovado'] as const;
export type Hero = (typeof HEROS)[number];
const HERO_PADRAO: Hero = 'cerebro';

const F = "'Hanken Grotesk','Helvetica Neue',Helvetica,Arial,sans-serif";
const TINTA = '#0a1033', TEXTO = '#3f4766', FRACO = '#626a88', LINHA = '#e4e7f2';
export const AZUL = '#2554dc', VERDE = '#0b7a4b';

/** Base pública das imagens. `assetsUrl` existe para o dev em localhost, que o proxy do Gmail não alcança. */
export const baseImagens = (appUrl: string, assetsUrl?: string) =>
  `${(assetsUrl?.trim() || appUrl).replace(/\/$/, '')}/brand/email`;

export const titulo = (t: string) =>
  `<h1 class="h" style="margin:0 0 18px;font:800 38px/1.08 ${F};letter-spacing:-1.1px;color:${TINTA};">${t}</h1>`;
export const p = (t: string) => `<p style="margin:0 0 18px;font:400 17px/1.55 ${F};color:${TEXTO};">${t}</p>`;
export const forte = (t: string) => `<strong style="color:${TINTA};font-weight:700;">${t}</strong>`;
/** Marca-texto da prova: no máximo um trecho por e-mail. */
export const grifo = (t: string) => `<span style="background-color:#ffe27a;color:${TINTA};padding:1px 3px;">${t}</span>`;
export const nota = (t: string) => `<p style="margin:0;font:400 14px/1.55 ${F};color:${FRACO};">${t}</p>`;

/** `op.icone` é a URL completa de um PNG (SVG não abre no Gmail). */
export const botao = (texto: string, url: string, op: { cor?: string; icone?: string } = {}) => {
  const cor = op.cor ?? AZUL;
  const ico = op.icone
    ? `<img src="${op.icone}" width="22" height="22" alt="" style="width:22px;height:22px;vertical-align:-5px;margin-right:10px;border:0;">`
    : '';
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding:10px 0 28px;">
<table role="presentation" class="b" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="${cor}" style="border-radius:999px;background-color:${cor};">
<a href="${url}" style="display:block;padding:18px 36px;font:700 17px/1.2 ${F};color:#ffffff;text-decoration:none;border-radius:999px;">${ico}${texto}</a></td></tr></table></td></tr></table>`;
};

/** Linhas com ícone ou número: para opções e passos, não para enfeite. */
export const linhas = (itens: { icone?: string; n?: number; titulo: string; texto: string }[]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 22px;">${itens.map((i) => `<tr>
<td width="48" valign="top" style="border-top:1px solid ${LINHA};padding:17px 0;">${i.icone
    ? `<img src="${i.icone}" width="28" height="28" alt="" style="display:block;width:28px;height:28px;border:0;">`
    : `<span style="font:800 26px/28px ${F};color:${AZUL};">${i.n}</span>`}</td>
<td valign="top" style="border-top:1px solid ${LINHA};padding:15px 0 17px;font:400 15px/1.5 ${F};color:${TEXTO};"><span style="display:block;font:700 17px/1.4 ${F};color:${TINTA};">${i.titulo}</span>${i.texto}</td></tr>`).join('')}</table>`;

/** Resumo de rótulo e valor (comprovante). Linha sem valor não aparece. */
export const tabela = (itens: [string, string][]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 22px;">${itens.filter(([, v]) => v).map(([r, v]) => `<tr>
<td style="border-top:1px solid ${LINHA};padding:14px 12px 14px 0;font:400 15px/1.4 ${F};color:${FRACO};">${r}</td>
<td align="right" style="border-top:1px solid ${LINHA};padding:14px 0;font:700 16px/1.4 ${F};color:${TINTA};">${v}</td></tr>`).join('')}</table>`;

/** Lê e remove os comentários `hero:` e `preheader:` do conteúdo. */
export function lerMarcadores(conteudo: string): { hero: Hero; preheader: string; corpo: string } {
  let hero: Hero = HERO_PADRAO;
  let preheader = '';
  const corpo = conteudo.replace(/<!--\s*(hero|preheader):\s*([\s\S]*?)\s*-->\s*/g, (_, chave: string, valor: string) => {
    if (chave === 'preheader') preheader = valor;
    else if ((HEROS as readonly string[]).includes(valor)) hero = valor as Hero;
    return '';
  });
  return { hero, preheader, corpo };
}

export function layoutEmail(conteudo: string, o: {
  appUrl: string;
  assetsUrl?: string;
  /** Marketing leva descadastro no rodapé; e-mail de conta e senha, não. */
  marketing: boolean;
  /** Token do destinatário: `{{email}}` nas campanhas, `{{ .Email }}` no GoTrue. */
  email?: string;
}): string {
  const { hero, preheader, corpo } = lerMarcadores(conteudo);
  const app = o.appUrl.replace(/\/$/, '');
  const img = baseImagens(o.appUrl, o.assetsUrl);
  // Campanha antiga já traz o link no próprio texto: não repetir.
  const descadastro = o.marketing && !corpo.includes('{{link_descadastro}}');
  const link = (t: string, u: string) => `<a href="${u}" style="color:${TINTA};font-weight:700;text-decoration:none;">${t}</a>`;
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>BoraMed</title>
<style>@media(max-width:480px){.g{padding-left:22px!important;padding-right:22px!important}.b{width:100%!important}.h{font-size:32px!important}}</style></head>
<body style="margin:0;padding:0;background-color:#ffffff;">
${preheader ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#ffffff;">${preheader}</div>\n` : ''}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff"><tr><td align="center">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">
<tr><td bgcolor="#2f5bf0"><img src="${img}/hero-${hero}.jpg" width="600" alt="BoraMed" style="display:block;width:100%;height:auto;border:0;font:800 28px/1.2 ${F};color:#ffffff;"></td></tr>
<tr><td class="g" align="left" style="padding:38px 44px 40px;font:400 17px/1.55 ${F};color:${TEXTO};">
${corpo}
</td></tr>
<tr><td class="g" bgcolor="#f1f3fb" align="left" style="padding:30px 44px 34px;">
<img src="${img}/logo-cor.png" width="128" alt="BoraMed" style="display:block;width:128px;height:auto;border:0;margin:0 0 18px;">
<p style="margin:0 0 16px;font:400 14px/1.9 ${F};color:${TINTA};">${link('Gabaritos', `${app}/gabaritos`)}&nbsp;&nbsp;&nbsp;&nbsp; ${link('Planos', `${app}/planos`)}&nbsp;&nbsp;&nbsp;&nbsp; ${link('Guias de estudo', `${app}/guias`)}</p>
<p style="margin:0;font:400 13px/1.6 ${F};color:${FRACO};">Enviado para ${o.email ?? '{{email}}'}. O BoraMed é uma plataforma independente, sem vínculo com a Afya.${descadastro
    ? ` <a href="{{link_descadastro}}" style="color:${FRACO};text-decoration:underline;">Descadastrar</a>` : ''}</p>
</td></tr></table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`;
}
