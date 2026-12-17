// Confere se as fontes de reserva (index.html) ocupam a mesma largura que as
// fontes web, medindo o texto real de uma página nas duas. 100% = ajuste certo.
// Fora de ~99–101%, corrija o size-adjust da face: novo = atual / (razão).
// Só mede Arial: Roboto (Android) não está instalada nesta máquina.
// Mede a 32px: em tamanhos pequenos o Chrome headless do Linux arredonda a
// largura de cada glifo (hinting) e a razão oscila ±5% entre 13, 16 e 20px.
//
//   node tests/layout-shift/calibrar-fontes.mjs [url=http://localhost:4322/]
import { chromium } from 'playwright';

const url = process.argv[2] ?? 'http://localhost:4322/';
const casos = [
  ['Inter', 'Inter Fallback', [400, 500, 600, 700, 800], 'p, li, a, button, span, label'],
  // landing
  ['Hanken Grotesk', 'Hanken Fallback', [400, 500, 600, 700], 'p, li, a, button, span, small, em, td, th'],
  ['Gabarito', 'Gabarito Fallback', [600, 700, 800], 'h1, h2, h3, .cz-n b, .nums strong, .rel blockquote'],
];

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(url, { waitUntil: 'networkidle' });
for (const [web, reserva, pesos, seletor] of casos) {
  await page.evaluate(([f, ps]) => Promise.all(ps.map((w) => document.fonts.load(`${w} 16px "${f}"`))), [web, pesos]);
  for (const peso of pesos) {
    const razao = await page.evaluate(
      ([web, reserva, peso, seletor]) => {
        const textos = [...document.querySelectorAll(seletor)]
          .map((e) => e.textContent.trim().replace(/\s+/g, ' '))
          .filter((t) => t.length > 8);
        const largura = (familia) =>
          textos.reduce((soma, t) => {
            const s = document.createElement('span');
            s.style.cssText = `font-family:"${familia}";font-weight:${peso};font-size:32px;white-space:nowrap;position:absolute;top:-9999px`;
            s.textContent = t;
            document.body.append(s);
            const w = s.getBoundingClientRect().width;
            s.remove();
            return soma + w;
          }, 0);
        return largura(reserva) / largura(web);
      },
      [web, reserva, peso, seletor],
    );
    console.log(`${reserva} ${peso}: ${(razao * 100).toFixed(1)}% da ${web}`);
  }
}
await browser.close();
