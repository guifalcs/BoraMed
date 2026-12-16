# Animações de interação — convenções

Rodada de UI 2027.1 (iniciada em 16/12/2026), com as skills de `emilkowalski/skills` (aiforui.dev) como base: `improve-animations`, `emil-design-eng`, `apple-design`, `interrupt-ui`. Referência visual: Apple/iOS. Fontes extras: Vercel Web Interface Guidelines, Rauno Freiberg ("Invisible Details of Interaction Design") e NN/g (duração de animação).

Cada passo é entregue com vídeo lado a lado (antes × depois) gerado por `frontend/tests/screenshots/antes-depois.mjs`, com os roteiros em `frontend/tests/screenshots/roteiros/`. O roteiro do passo 3 inicia uma tentativa real no Supabase local por lado: apagar depois (`delete from tentativa` do usuário de teste). O do passo 4 usa `LOGIN_EMAIL=flashcard-sem-assinatura@boramed.com` e altera perfil, tour e dispensa de pesquisa: a limpeza está no cabeçalho do roteiro (apagar só o que for posterior ao início da gravação).

## Tokens (`frontend/src/styles.css`)

| Token | Valor | Uso |
| --- | --- | --- |
| `--ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Toda entrada/saída e feedback de UI |
| `--dur-popover-in` | `180ms` | Abrir menu, dropdown, select |
| `--dur-popover-out` | `130ms` | Fechar: mais rápido do que abrir |
| `--dur-modal-in` / `--dur-modal-out` | `220ms` / `160ms` | Modal, sheet, fundo escurecido |
| `--ease-drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | Sheet e gaveta (curva do iOS), 320ms na entrada |

Nada de `ease-in`, `transition: all`/`transition-all`, nem `scale(0)`.

## Padrões

- **Pressionar** — `.bm-press`: `scale(0.97)` no `:active` em 160ms (`[--press-scale:0.985]` em superfícies largas).
- **Popover que nasce do gatilho** — `.bm-popover` no elemento do `@if` + `animate.leave="bm-popover-sai"` + `--bm-origin` com o canto encostado no gatilho (ex.: `top right`). Entrada por transição com `@starting-style` (interrompível: abrir e fechar rápido inverte de onde está). Escala pela propriedade `scale`, que se soma ao `transform` de posicionamento; se o componente precisar deslocar o painel, usar `translate` (aplicado antes do `scale`, mantém o canto de origem parado). Em uso: `ui-select`, `ui-multiselect`, sino de notificações, menu do perfil (desktop e mobile).
- **Toque na navegação** — linhas largas e itens de menu (sidebar, card do usuário, itens dos menus) acendem o fundo **na hora** do toque (`transition-duration: 0s` no `:active`) e apagam em 130ms ao soltar, como as listas do iOS; o card e os itens da sidebar também encolhem `0.985`. Botões compactos (avatar, sino) encolhem `0.94`; itens da tab bar mobile encolhem `0.92` e esmaecem para `0.7` (o bloqueado, já apagado, vai a `0.4`). Nada de animação infinita em elemento de navegação: o pulso do marcador do item ativo saiu.
- **Modal** — `.bm-modal` no fundo escurecido (elemento do `@if`) + `animate.leave="bm-modal-sai"`, `.bm-modal-card` no card: o fundo esmaece e o card assenta do centro (`scale` 0,95 → 1); ao fechar, o fundo para de pegar clique na hora. Modal não tem gatilho de origem, por isso nasce do centro. Em uso: paywall, pesquisa rápida, dados obrigatórios, aviso, visualizador de imagem. `<dialog>` com `showModal()` (confirmação, curtidas do deck) usa o mesmo movimento via `@starting-style` no próprio dialog e no `::backdrop`, só na entrada.
- **Sheet** — `.bm-sheet-card`: no celular o card sobe da base da tela (`translate` 100% → 0, 320ms em `--ease-drawer`) e desce ao fechar; do `sm` para cima vira modal comum. Em uso: trocar cartão. Componente montado pelo `@if` do pai só tem entrada (o `animate.leave` precisaria estar no host).
- **Gaveta** — `.bm-gaveta` + `animate.leave="bm-gaveta-sai"`: entra pela direita em 320ms `--ease-drawer`, sai em 200ms. Em uso: suporte.
- **Chevron** — `.bm-chevron` + `[class.bm-chevron-aberto]="aberto()"` no `app-ui-icon` com o ícone de seta para baixo: gira 180° ao abrir. Nunca trocar o ícone de baixo pelo de cima. Em uso: grade de questões (celular), comentários, recurso, chamados e FAQ do suporte, selects.
- **Troca de ícone** — `.bm-icone-entra` em cada ramo de um `@if/@else` de ícones: o novo entra crescendo, sem blur, em 200ms. Em uso: Copiar → ✓ do PIX.
- **Toast** — `.bm-toast` + `animate.leave="bm-toast-sai"` no host do `app-ui-toast`: entra pela direita (de cima no celular) e sai pelo mesmo caminho em 150ms.
- **Entrada de tela frequente** — o início anima a cascata (320ms, 8px, atraso pela metade) só na primeira visita da sessão (flag de módulo, só no navegador); nas voltas pela navegação tudo já aparece no lugar, sem anel nem barras se redesenhando. A animação usa `translate` com `backwards`, para não prender o `transform` do hover/toque depois de terminar.
- **Superfície não clicável não reage ao hover** — card que não navega nem abre nada (ex.: conquistas do perfil) não levanta no hover; o brilho de sombra pode ficar como dica do `title`.
- **Abas na borda** — o estojo do marca-texto e a aba do suporte, empilhados no canto inferior direito, saem da borda em 220ms `--ease-out` (antes 650ms em `cubic-bezier(0.65, 0, 0.35, 1)`). Mesma duração nos dois, de propósito. O atalho `G` também abre o estojo: ação de teclado não pode esperar animação longa. A paleta de cores usa `.bm-popover` com origem `bottom right`.
- **Hover** — utilities `hover:` do Tailwind já são limitadas a mouse (`hoverOnlyWhenSupported`). `:hover` escrito em CSS de componente precisa de `@media (hover: hover) and (pointer: fine)` quando move o elemento.

## Movimento reduzido

`prefers-reduced-motion: reduce` tira **deslocamento**, não feedback. O reset global limita `transition-property` a cor, borda, sombra e opacidade: hover, foco e fade de menu continuam; `transform`/`scale`/`translate` mudam na hora. Keyframes continuam zerados (exceto spinners, ver `.animate-spin`).

Antes de 16/12/2026 o reset zerava todas as transições, então quem usa "reduzir movimento" (inclusive a máquina de dev, com animações do GNOME desligadas) não via nem a troca de cor do hover.

## Passos

| # | Passo | Estado |
| --- | --- | --- |
| 1 | Menus, dropdowns e select saindo do gatilho + movimento reduzido | Feito (16/12) |
| 2 | Toque na navegação (tab bar, sidebar, avatar, sino) | Feito (16/12) |
| 3 | Barra do marca-texto e aba do suporte (650ms → 220ms) | Feito (16/12) |
| 4 | Modais, sheet e gaveta com entrada/saída | Feito (16/12) |
| 5 | Ícones e acordeões (chevron único, copiar → ✓, toast) | Feito (16/12) |
| 6 | Tela inicial | Feito (16/12) |
| 7 | Feedback de toque no restante | Feito (16/12) |
