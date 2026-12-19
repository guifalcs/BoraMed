// Gera derivados dos WebP originais. Não recomprimir os próprios derivados
// nem aplicar estas opções a imagens de questões, laudos ou lâminas.
import { stat } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const raiz = join(import.meta.dirname, '..', 'public');

async function gerar(nome, largura) {
  const origem = join(raiz, nome + '.webp');
  const destino = nome + '-' + largura + '.webp';
  const imagem = sharp(origem).resize({ width: largura, withoutEnlargement: true });
  const formato = imagem.webp({ quality: 90, effort: 6 });
  const resultado = await formato.toFile(join(raiz, destino));
  const antes = (await stat(origem)).size;
  console.log(destino, antes, '→', resultado.size, 'bytes');
}

// O canvas amostra a luminância em uma grade fixa de 190 x 190.
await gerar('landing-page/gravura-coracao', 190);
await gerar('landing-page/gravura-cerebro', 190);
// Logos com os originais disponíveis para telas de maior densidade.
await gerar('landing-page/logo-branca', 228);
await gerar('landing-page/logo', 192);
await gerar('brand/logo', 200);
