// ============================================================
// Conteúdo do e-mail "saiu o gabarito extraoficial".
//
// Este é só o MIOLO. O layout (gravura, rodapé com descadastro), os tokens e o
// List-Unsubscribe vêm do mesmo montarEmail() das campanhas. O texto vive em código, e não no
// admin, porque o disparo é automático na publicação.
// ============================================================
import { escaparHtml } from './campanha-email.ts';
import { botao, forte, grifo, nota, p, titulo } from './email-layout.ts';

/** Teto de e-mails por gabarito (cota diária do MillionSend). A RPC também limita. */
export const MAX_EMAILS_GABARITO = 50;

export type GabaritoParaEmail = {
  readonly slug: string;
  readonly titulo: string | null;
  readonly tipo_prova: string;
  readonly periodo: number;
  readonly semestre: string;
  /** Questões POR caderno. */
  readonly total_questoes: number;
  /** Nomes dos cadernos, em ordem. Com mais de um, o e-mail avisa que há um gabarito por caderno. */
  readonly cadernos?: readonly string[];
};

/** "N2 · 3º período", ou o título próprio. Mesma regra do frontend. */
export function nomeGabarito(g: Pick<GabaritoParaEmail, 'titulo' | 'tipo_prova' | 'periodo'>): string {
  return g.titulo?.trim() || `${g.tipo_prova} · ${g.periodo}º período`;
}

export function linkGabarito(appUrl: string, slug: string): string {
  return `${appUrl.replace(/\/$/, '')}/gabaritos/${encodeURIComponent(slug)}`;
}

export function conteudoEmailGabarito(
  g: GabaritoParaEmail,
  appUrl: string,
): { nome: string; assunto: string; html: string } {
  const nome = nomeGabarito(g);
  const nomeHtml = escaparHtml(nome);
  const link = escaparHtml(linkGabarito(appUrl, g.slug));
  const questoes = g.total_questoes === 1 ? '1 questão' : `${g.total_questoes} questões`;
  const cadernos = g.cadernos ?? [];
  const paragrafoCadernos = cadernos.length > 1
    ? p(`A prova teve ${forte(`${cadernos.length} cadernos`)} (${cadernos.map(escaparHtml).join(', ')}). Escolha o da capa da sua prova: cada um tem o seu gabarito.`)
    : '';

  const html = `<!-- hero: gabarito -->
<!-- preheader: As respostas já estão no ar. Confira e calcule sua nota. -->
${[
    titulo(`Saiu o gabarito da ${g.titulo?.trim() ? nomeHtml : `${escaparHtml(g.tipo_prova)} do&nbsp;${g.periodo}º&nbsp;período`}`),
    p(`Oi, {{primeiro_nome}}. A equipe BoraMed resolveu a prova e o gabarito extraoficial (${escaparHtml(g.semestre)}, ${questoes}) já está no ar, antes do oficial.`),
    paragrafoCadernos,
    p(`Marque o que você respondeu e ${grifo('veja sua nota na hora')}, com a correção questão por questão.`),
    botao('Conferir minha nota', link),
    nota('Gabarito extraoficial, feito pela equipe BoraMed. O que vale é o oficial da sua instituição.'),
  ].filter(Boolean).join('\n')}`;

  return {
    nome: `Gabarito · ${nome} · ${g.semestre}`,
    assunto: `Saiu o gabarito da ${nome} 👀`,
    html,
  };
}
