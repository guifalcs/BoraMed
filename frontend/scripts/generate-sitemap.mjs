/**
 * Gera o sitemap.xml a partir das rotas públicas + guias de conteúdo.
 *
 * Roda automaticamente antes do build (npm `prebuild`). Os slugs dos guias são
 * extraídos de src/app/(marketing)/guias/guias.data.ts, então cada novo guia
 * entra no sitemap sem manutenção manual.
 */
import { readFile, writeFile } from 'fs/promises';
import { join } from 'path';

const ROOT = join(import.meta.dirname, '..');
const SEO_CONFIG = join(ROOT, 'src', 'app', 'core', 'seo', 'seo.config.ts');
const GUIAS_DATA = join(ROOT, 'src', 'app', '(marketing)', 'guias', 'guias.data.ts');
const ACERVO_SEO = join(ROOT, 'src', 'app', '(marketing)', 'medicina-afya', 'acervo-seo.json');
const OUTPUT = join(ROOT, 'public', 'sitemap.xml');

const today = new Date().toISOString().slice(0, 10);

/** Rotas públicas estáticas, incluindo a lista de gabaritos. */
const staticRoutes = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/gabaritos', changefreq: 'daily', priority: '0.9' },
  { path: '/guias', changefreq: 'weekly', priority: '0.9' },
  { path: '/cadastro', changefreq: 'monthly', priority: '0.8' },
  { path: '/login', changefreq: 'monthly', priority: '0.5' },
  { path: '/termos-de-uso', changefreq: 'yearly', priority: '0.3' },
  { path: '/politica-de-privacidade', changefreq: 'yearly', priority: '0.3' },
];

async function getGuias() {
  const source = await readFile(GUIAS_DATA, 'utf-8');
  const slugs = [...source.matchAll(/slug:\s*'([^']+)'/g)].map((m) => m[1]);
  const dates = [...source.matchAll(/atualizadoEm:\s*'([^']+)'/g)].map((m) => m[1]);
  return slugs.map((slug, i) => ({
    path: `/guias/${slug}`,
    changefreq: 'monthly',
    priority: '0.7',
    lastmod: dates[i] ?? today,
  }));
}

/**
 * Páginas /medicina-afya (hub, período e disciplina). Mesma fonte e mesmos
 * caminhos que medicina-afya.data.ts: período "3o-periodo", disciplina no slug do JSON.
 */
async function getMedicinaAfya() {
  const acervo = JSON.parse(await readFile(ACERVO_SEO, 'utf-8'));
  const lastmod = acervo.geradoEm ?? today;
  const periodos = [...new Set(acervo.disciplinas.map((d) => d.periodo))].sort((a, b) => a - b);
  return [
    { path: '/medicina-afya', changefreq: 'weekly', priority: '0.9', lastmod },
    ...periodos.map((p) => ({ path: `/medicina-afya/${p}o-periodo`, changefreq: 'weekly', priority: '0.8', lastmod })),
    ...acervo.disciplinas.map((d) => ({
      path: `/medicina-afya/${d.periodo}o-periodo/${d.slug}`,
      changefreq: 'weekly',
      priority: '0.8',
      lastmod,
    })),
  ];
}

function urlEntry(siteUrl, { path, changefreq, priority, lastmod }) {
  return [
    '  <url>',
    `    <loc>${siteUrl}${path}</loc>`,
    `    <lastmod>${lastmod ?? today}</lastmod>`,
    `    <changefreq>${changefreq}</changefreq>`,
    `    <priority>${priority}</priority>`,
    '  </url>',
  ].join('\n');
}

/** O endereço vem do mesmo lugar que o canonical das páginas: uma cópia aqui já ficou para trás (sem `www`). */
async function getSiteUrl() {
  const m = (await readFile(SEO_CONFIG, 'utf-8')).match(/export const SITE_URL = '([^']+)'/);
  if (!m) throw new Error('SITE_URL não encontrado em seo.config.ts');
  return m[1];
}

async function main() {
  const siteUrl = await getSiteUrl();
  const guias = await getGuias();
  const medicinaAfya = await getMedicinaAfya();
  const all = [...staticRoutes, ...guias, ...medicinaAfya];
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...all.map((rota) => urlEntry(siteUrl, rota)),
    '</urlset>',
    '',
  ].join('\n');

  await writeFile(OUTPUT, xml, 'utf-8');
  console.log(`sitemap.xml gerado com ${all.length} URLs.`);
}

main().catch((err) => {
  console.error('Falha ao gerar sitemap:', err);
  process.exit(1);
});
