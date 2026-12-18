// Neutros puxados para a tinta da marca (#0a1033), do papel ao texto.
const TINTA = {
  50: '#f6f7fc', 100: '#eff1f9', 200: '#e4e7f2', 300: '#d0d4e4', 400: '#9ea4bd', 500: '#6a7290',
  600: '#4f5775', 700: '#3a4260', 800: '#1b2247', 900: '#0a1033', 950: '#060a24',
};
// Azul da logo: 600 é o de ação (#2554dc), 800 o profundo (#1e40af).
const AZUL = {
  50: '#eef3ff', 100: '#e0e9ff', 200: '#c5d4ff', 300: '#9db6fc', 400: '#6e90f4', 500: '#4470ea',
  600: '#2554dc', 700: '#1f46c0', 800: '#1e40af', 900: '#1b3385', 950: '#111f52',
};

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{html,ts}',
  ],
  // `hover:` só onde existe hover de verdade: no toque o estado ficava preso
  // no último elemento tocado até o próximo toque.
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      // Fundações 2027.1 (as da landing): Hanken no texto, Gabarito nos títulos,
      // neutros com a tinta azul-marinho da marca e o azul da logo. Ver docs/design-system.md.
      fontFamily: {
        sans: ['"Hanken Grotesk"', '"Hanken Fallback"', '"Hanken Fallback R"', 'sans-serif'],
        display: ['Gabarito', '"Gabarito Fallback"', '"Gabarito Fallback R"', 'sans-serif'],
      },
      colors: {
        gray: TINTA,
        slate: TINTA,
        blue: AZUL,
      },
    },
  },
  plugins: [],
};
