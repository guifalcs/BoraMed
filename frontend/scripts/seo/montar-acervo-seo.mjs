/**
 * Monta src/app/(marketing)/medicina-afya/acervo-seo.json, a fonte das páginas
 * públicas /medicina-afya e da parte delas no sitemap.
 *
 * Uso: node scripts/seo/montar-acervo-seo.mjs <resultado.json>
 *
 * <resultado.json> é a saída de acervo-seo.sql: o objeto `snapshot` puro, uma
 * linha `[{"snapshot": …}]` ou a resposta inteira do execute_sql do MCP do
 * Supabase (o JSON é extraído de dentro dela).
 */
import { readFile, writeFile } from 'fs/promises';
import { join } from 'path';

const SAIDA = join(import.meta.dirname, '..', '..', 'src', 'app', '(marketing)', 'medicina-afya', 'acervo-seo.json');
const ROMANOS = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12 };

function extrairSnapshot(texto) {
  let dado = JSON.parse(texto);
  if (typeof dado?.result === 'string') {
    const inicio = dado.result.indexOf('[{');
    const fim = dado.result.lastIndexOf('}]');
    if (inicio < 0 || fim < 0) throw new Error('Resposta do MCP sem o JSON da consulta.');
    dado = JSON.parse(dado.result.slice(inicio, fim + 2));
  }
  if (Array.isArray(dado)) dado = dado[0];
  if (dado?.snapshot) dado = dado.snapshot;
  if (!Array.isArray(dado?.disciplinas)) throw new Error('JSON sem a lista de disciplinas.');
  return dado;
}

/** "SOI III" → "soi-3"; "CC I" → "cc-1". */
function slugDisciplina(sigla) {
  const partes = sigla.trim().split(/\s+/);
  const ultimo = partes.at(-1).toUpperCase();
  if (ROMANOS[ultimo]) partes[partes.length - 1] = String(ROMANOS[ultimo]);
  return partes.join('-').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9-]/g, '');
}

async function main() {
  const arquivo = process.argv[2];
  if (!arquivo) throw new Error('Informe o arquivo com o resultado de acervo-seo.sql.');
  const snapshot = extrairSnapshot(await readFile(arquivo, 'utf-8'));
  const disciplinas = snapshot.disciplinas
    // Disciplina sem questão não tem o que mostrar: fica fora até ganhar acervo.
    .filter((d) => d.questoes > 0)
    .map((d) => ({
      slug: slugDisciplina(d.sigla),
      sigla: d.sigla,
      nome: d.nome,
      periodo: d.periodo,
      questoes: d.questoes,
      discursivas: d.discursivas,
      laboratorio: d.laboratorio,
      temas: d.temas.map((t) => ({ nome: t.nome.trim(), questoes: t.questoes })),
    }));
  const slugs = new Set(disciplinas.map((d) => d.slug));
  if (slugs.size !== disciplinas.length) throw new Error('Duas disciplinas geraram o mesmo slug.');
  const saida = { geradoEm: snapshot.gerado_em, disciplinas };
  await writeFile(SAIDA, `${JSON.stringify(saida, null, 2)}\n`, 'utf-8');
  console.log(`acervo-seo.json: ${disciplinas.length} disciplinas, ${disciplinas.reduce((s, d) => s + d.temas.length, 0)} temas.`);
}

main().catch((err) => {
  console.error('Falha ao montar o acervo de SEO:', err.message);
  process.exit(1);
});
