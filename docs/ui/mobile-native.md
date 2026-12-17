# Sensação de app nativo no celular

Rodada 3 da UI 2027.1 (skill `mobile-native`): tirar, uma a uma, as marcas de
"site aberto no navegador" quando o BoraMed roda no celular. A maior parte
são uma ou duas linhas de CSS na camada da plataforma (toque, rolagem, áreas
seguras, barra do navegador).

Já existia antes desta rodada (rodada 1, `docs/ui/animacoes.md`):
`-webkit-tap-highlight-color: transparent`, `touch-action: manipulation` em
controles, campos com 16px em `pointer: coarse` (sem zoom ao focar) e
`hoverOnlyWhenSupported` no Tailwind.

## Hover preso depois do toque

No celular, o primeiro toque aplica `:hover` e ele só sai quando se toca em
outro lugar: o card tocado ficava com o anel colorido, a pergunta do suporte
com fundo cinza, o botão com a cor de hover.

- As classes `hover:` do Tailwind já eram filtradas (`hoverOnlyWhenSupported`).
- As regras `:hover` escritas à mão nos CSS de componente (66 em 22 arquivos,
  mais o `page-header`) passaram para dentro de
  `@media (hover: hover) and (pointer: fine)`. Quando o seletor misturava
  `:hover` com `:active`/`:focus`, só a parte do hover foi para o `@media`.

**Regra:** todo `:hover` em CSS de componente vai dentro de
`@media (hover: hover) and (pointer: fine) { … }`. Quem usa toque recebe o
retorno pelo `:active` (padrão `bm-press`).

## Áreas seguras do iPhone (notch e barra de gestos)

Sem `viewport-fit=cover`, todo `env(safe-area-inset-*)` vale `0px`: os poucos
usos que já existiam (grifo, tour, vitrine de gabaritos) não faziam nada. No
Safari com a barra recolhida e no app instalado, a barra de baixo ficava na
faixa da barra de gestos, com os rótulos embaixo da "pílula".

- `index.html`: `viewport-fit=cover` na meta viewport.
- Dashboard no celular: o cabeçalho cresce por `safe-area-inset-top` (e
  laterais, no paisagem); a barra de baixo cresce por `safe-area-inset-bottom`.
  `--bm-topbar` passou a incluir a área de cima, então quem gruda no topo
  (cabeçalho da prova, âncoras das notas) acompanha.
- Botão e gaveta do suporte, toasts, sheet de trocar cartão e cabeçalho da
  landing usam as áreas seguras.

**Regra:** elemento `fixed` encostado numa borda soma a área segura daquela
borda, sempre com fallback: `calc(1rem + env(safe-area-inset-bottom, 0px))`.

## Cor da barra do navegador

`theme-color` (e `theme_color` do manifest) era o índigo da marca, mas o topo
de todas as telas é branco: no Chrome do Android a barra de endereço ficava
roxa em cima de um cabeçalho branco. Agora é `#ffffff`. A landing é a exceção: o topo dela é azul, então o `LandingComponent` troca a `theme-color` para `#2b4be0` enquanto está na tela e devolve o branco ao sair. Não há modo escuro no
app, então uma cor só basta. A barra de status do app instalado no iPhone
continua `default` (texto escuro sobre o branco).

## Rolagem de dentro que arrastava a página

Lista, menu ou modal com rolagem própria, ao chegar no fim, passava o resto
do arrasto para a página atrás (no "Montar simulado", a página inteira descia
junto com a lista de temas). Agora usam `overscroll-behavior: contain`
(`overscroll-contain` no Tailwind): o elástico da própria lista continua, a
página atrás fica parada.

Onde: lista de temas do montar simulado, lista do material, select e
multiselect, notificações, gaveta do suporte, curtidas do deck, modal de
pesquisa, sheet de trocar cartão, sequência de "colar gabarito". O menu do
avatar e o flashcard já tinham.

**Regra:** todo elemento com `overflow-y: auto` dentro da página leva
`overscroll-behavior: contain`.

**De propósito, fora:** `overscroll-behavior: none` na raiz. O app é página
que rola; no Android o puxar-para-atualizar é a saída de quem ficou preso
numa tela, e no app instalado do iPhone ele nem existe.

## Altura da tela com a barra do navegador

`100vh` no celular é a altura com a barra de endereço recolhida: com ela à
mostra, telas de altura mínima "tela cheia" ficavam maiores que o visível
(conteúdo centralizado abaixo do meio, rolagem sobrando).

- Altura mínima de página (`min-h-screen`, `min-height: 100vh`) → `svh`
  (a menor altura: estável, não pula quando a barra some).
- Sobreposições com altura máxima em `vh` (sheet, modais, visualizador de
  imagem, notificações) → `dvh`, que acompanha a barra.
- Barra lateral do desktop: `100dvh`.

## Toque longo em controle

Segurar o dedo num botão selecionava o rótulo; na barra de baixo, abria o
menu de link do iOS. Agora `button`, `[role=button]` e `[role=tab]` têm
`user-select: none` (regra global em `styles.css`), e os itens da barra de
baixo também `-webkit-touch-callout: none`. Texto de conteúdo continua
selecionável.

**Exceção:** a alternativa com o marca-texto na mão tem o texto dentro de um
`<button>`; a regra global pula tudo dentro de `.select-text`, senão o grifo
nas alternativas parava de funcionar.

**De propósito, fora:** `interactive-widget=resizes-content`. No Android ele
faz o teclado encolher a página, e a barra de baixo subiria para cima do
teclado, ocupando o pouco espaço que sobra.
