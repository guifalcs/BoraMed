# Rodada interrupt-ui (UI 2027.1)

Interromper cada animação da área logada no meio e corrigir as que saltam
(skill `interrupt-ui`). Roteiros em `frontend/tests/screenshots/roteiros/in-*.mjs`.

## Inventário

Tudo que abre/fecha na área logada já é transição (`@starting-style` + classe de
saída do `animate.leave`, ver `styles.css` `.bm-*`), que inverte do ponto atual.
`@keyframes` só em entradas únicas (início), brilhos e giradores: não precisam
ser interrompíveis. O risco estava nos gestos da rodada apple-design.

## Passo 1: gestos (sheet e flashcard)

| Onde | Interrompido por | O que acontecia | Correção |
| --- | --- | --- | --- |
| Sheet e flashcard | Arrastar, **parar o dedo** e soltar | Contava como arremesso: o sheet fechava e o card voava e respondia sozinho | `velocidadeFinal` (`puxador-sheet.directive.ts`): sem amostra nos últimos 100ms, velocidade 0. Antes caía na 1ª amostra do gesto |
| Sheet | Pegar a alça enquanto sobe | Pulava 134px para a posição final | `inicio()` mede a posição na tela, compara com o repouso e continua dali |
| Sheet | Pegar no meio da volta | Saltava para o repouso + dedo | Idem |
| Flashcard | Pegar no meio da volta (quique) | Saltava ~750px de um quadro para outro (arremesso falso) / ao repouso | `base` = `m41` da transform atual no início do arrasto |
| Flashcard | Responder arremessando | A resposta só valia 220ms depois, ao fim da animação; o próximo card esperava | Resposta no soltar; uma cópia estática (`voar()`, `inert`) sai voando e o próximo card já aparece por baixo (38ms vs 320ms) |

Medição: posição por quadro (`requestAnimationFrame`) e câmera lenta via CDP
`Animation.setPlaybackRate`. Toques via CDP chegam ~50ms atrasados: com o
elemento em movimento, o toque cai fora da alça; para "pegar no meio da subida"
o teste dispara `pointerdown` direto na alça.

Não é bug do app: o Chrome descarta um toque que chega até ~300ms depois de um
arrasto (as duas versões fazem isso; o iOS também come o toque que para uma
rolagem).

## Passo 2: reabrir enquanto fecha, toques rápidos, Escape

| Onde | Interrompido por | O que acontecia | Correção |
| --- | --- | --- | --- |
| Sino, janela de planos (sheet) | Reabrir no meio do fechamento | Sumia por 1–2 quadros (opacidade 0,51 → 0) e o sheet voltava a subir do fundo (779px → 844px) | `RetomaSaidaDirective` (`shared/directives/retoma-saida.directive.ts`) |
| Gaveta de suporte | Idem | Uma gaveta nova entrava da borda (390px) enquanto a velha ainda saía (302px) | Idem |
| Menu do perfil | Idem | Caía para 21% de opacidade e voltava | Idem |
| Menu do perfil, sino | Escape | Não fechava | `(document:keydown.escape)` em `dashboard.component.ts` e no sino |

Por que acontecia: `@if` + `animate.leave` destrói e recria o painel. O novo
nasce do `@starting-style` (invisível, fora da tela) enquanto o velho ainda sai;
num `@if` de um elemento só, o Angular ainda remove o velho na hora em que o
novo entra. A diretiva pega pela classe (`.bm-popover`, `.bm-modal`,
`.bm-gaveta`): no construtor (o velho ainda está no DOM) copia opacidade,
`scale` e `translate` em voo do velho e do card dele; no `ngOnInit` aplica no
novo sem transição, esconde o velho e, no quadro seguinte, solta para a
transição do CSS. Basta importar no componente.

Não quebrou: 5 toques seguidos (70ms) sempre terminam no estado do último
toque; o clique atravessa o painel que está fechando (`pointer-events: none`
nas classes `-sai`); o foco volta ao gatilho depois do Escape.

Medição: a câmera lenta do CDP não serve para a saída (o Angular remove o
elemento por timer, que não desacelera); medir em tempo real por quadro.
