# Rodada apple-design (UI 2027.1)

Polimento da área logada no celular pela referência iOS (skill `apple-design`,
WWDC *Designing Fluid Interfaces*). Um passo por vez, cada um com vídeo antes ×
depois em `frontend/tests/screenshots/roteiros/ap-*.mjs`.

## Passo 1: barras de vidro

Cabeçalho e barra de baixo do celular (`dashboard.component.css`, abaixo de
768px) viraram material translúcido: branco 72% + `backdrop-filter: blur(20px)
saturate(180%)`, com linha fina (0,5px) no lugar da borda de 1px. O conteúdo
passa borrado por baixo, como na barra de abas do iOS.

- O desfoque fica num `::before` da barra, não na barra: `backdrop-filter` cria
  bloco de contenção para filhos `position: fixed`, e o fundo "toque fora fecha"
  do menu do perfil (que mora dentro do cabeçalho) encolheria para 60px.
- Sem suporte a `backdrop-filter`, ou com `prefers-reduced-transparency` /
  `prefers-contrast: more`: barra branca sólida com a borda de antes.

## Passo 2: título grande

- **Telas principais** (caminho `Início › X`, até 2 níveis): o título do
  `page-header` no celular vai de 20px/700 para 28px/800, o mesmo que
  Flashcards e Competitivo já usavam. Antes, cada aba tinha um tamanho.
- **Telas internas** (deck, montar simulado, detalhe da prova, questão): ficam
  em 20px, como as telas "empurradas" do iOS. Com título grande, um nome longo
  de deck ocupava 7 linhas em 320px.
- Títulos `h1`–`h3` da área logada (`styles.css`, `:where(.shell)`): espaço
  entre letras de -0,02em (Inter grande fica aberta demais) e `text-wrap:
  balance`. `:where` deixa a especificidade de elemento, então quem já define
  `letter-spacing` no componente (Competitivo) continua mandando.

## Passo 3: sheets que fecham arrastando

No celular (abaixo de 640px), o aviso de recurso pago (`paywall-modal`), os
avisos (`aviso-modal`), a pesquisa rápida (`pesquisa-modal`) e o trocar cartão
sobem de baixo como sheet (`.bm-sheet-card`), em vez de abrir no meio da tela.
No computador continuam modais centrados. "Complete seus dados" fica de fora:
é obrigatório, não pode ser dispensado.

Alça: `<div class="bm-puxador" appPuxadorSheet (puxou)="fechar()">`
(`shared/directives/puxador-sheet.directive.ts`).

- O card segue o dedo 1:1; para cima resiste (elástico). O fundo escuro clareia
  junto com a descida.
- Ao soltar, projeta a inércia (`projetar`, desaceleração 0,998, a da rolagem do
  iOS) e fecha se o ponto projetado passar da metade do card (`deveFechar`).
  Um peteleco curto fecha; um puxão lento e curto volta (320ms, `--ease-drawer`).
- Ao fechar, a diretiva limpa o estilo inline e emite: a transição de saída do
  `animate.leave` parte da posição atual do card, sem salto.
- Só a alça tem `touch-action: none` (faixa central de 28px no topo, longe do X):
  o conteúdo do sheet continua rolando.
- Testar com toque real: CDP `Input.dispatchTouchEvent`. Cada envio leva ~50ms,
  então um "peteleco" com pausas entre os toques vira arrasto lento (e volta);
  para petelecos, mandar os toques em sequência sem `waitForTimeout`.

## Passo 4: arrastar o flashcard para responder

Com a resposta à mostra, arrastar o card para a **direita** marca "Acertei" e
para a **esquerda**, "Errei" (`shared/directives/arrastar-card.directive.ts`,
em `.exec-card` do `deck-execucao`). Os botões continuam lá.

- Só depois de virar (`[appArrastarCard]="virado()"`): antes disso o toque vira
  o card, como sempre.
- Folga de 10px e eixo decidido no começo: movimento mais vertical que lateral
  fica com a rolagem. `touch-action: pan-y` vai no card **e nos filhos**
  (`[data-arrastavel] *` em `styles.css`): o `touch-action` só vale até o
  contêiner de rolagem mais próximo, e o verso rola sozinho; sem isso o
  primeiro movimento lateral virava `pointercancel`.
- O card segue o dedo com inclinação (até 8°, girando pela base) e um selo
  "Acertei"/"Errei" ganha opacidade (`--forca`) conforme anda.
- Ao soltar: mesma projeção de inércia do passo 3 (`projetar`). Passou da
  metade da largura, voa para fora (220ms) e responde; senão volta com um leve
  quique (o gesto trouxe impulso). Timer em vez de `transitionend`, porque com
  movimento reduzido não há transição.
- O `click` que o navegador dispara ao fim do arrasto é engolido na fase de
  captura (senão o botão do flip desviraria o card).
- Só toque e caneta; no mouse, arrastar selecionaria texto.
