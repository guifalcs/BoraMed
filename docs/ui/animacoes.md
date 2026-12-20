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

## Login e cadastro (mobile-first)

Camada só visual: rotas, guards, validação e chamadas ao Supabase não mudaram. Nenhuma biblioteca nova; tudo usa CSS e a View Transitions API nativa que o router já liga (`withViewTransitions`). Navegador sem suporte troca de tela direto, como antes.

- **Splash** (`(auth)/login/login-splash.css`) — só na entrada fria do `/login` (primeira navegação do app, `!router.navigated`), inclusive no HTML pré-renderizado. Puro CSS, 560ms: o gradiente recolhe para a faixa da marca (`scaleY`, ou `scaleX` para a coluna da esquerda no desktop) enquanto a logo aparece e se expande. `pointer-events: none`: o formulário já está pronto embaixo e nada espera a splash. Não aparece com sessão guardada (classe `tem-sessao` no `<html>`, marcada por um script inline do `index.html` antes do primeiro paint com o mesmo teste de `sessao-guardada.util.ts`; o guard então leva à área logada) nem com movimento reduzido. Reusa o mesmo `srcset` da logo do painel, sem arquivo novo.
- **Troca login ⇄ cadastro** (`core/utils/transicao-auth.util.ts`, ligado em `onViewTransitionCreated`) — põe `vt-auth` no `<html>` durante a troca; os `view-transition-name` (`styles.css`, seção "Transição login ⇄ cadastro") só valem com essa classe, então as outras navegações seguem com o fade padrão. Abas, pílula da aba ativa, título, e-mail, senha, botão, divisor, Google e rodapé deslizam da posição antiga à nova; nome, unidade, período e confirmar senha entram com fade + deslize em cascata e saem pelo caminho inverso. A animação padrão dos grupos mexe em `width`/`height`; o util a cancela e cria uma só de `transform` com a mesma duração/curva do CSS (420ms, `cubic-bezier(0.2, 0, 0, 1)`). Só a pílula estica (escala); o resto desliza e funde no tamanho natural, para o texto não distorcer. Título, subtítulo e rodapé trocam o texto sem sobrepor (o antigo some antes de o novo aparecer).
- **Sucesso** — login → área logada põe `vt-auth-entrar`: o login sobe e some, a tela nova chega de baixo.
- **Micro-interações** — borda e anel de foco com transição de 160ms (`ui-input`); botão com `[spinner]="true"` mostra spinner + "Entrando..." no lugar da seta, sem mudar de tamanho; erro de login treme o formulário 320ms (`tremer()` em `core/utils/movimento.util.ts`, Web Animations, só `transform`) e a mensagem do campo tem `role="alert"`.
- **Teclado** — `.auth-page` usa `100dvh` (com `100vh` de reserva). `(focusin)` no formulário chama `centralizarCampoAoAbrirTeclado` (`core/utils/teclado-mobile.util.ts`): em tela de toque, quando a área visível encolhe (teclado abrindo), rola suave até centralizar o campo. `scroll-margin` nos campos deixa folga para o botão.
- **Autofill/teclado virtual** — `autocomplete` `email`/`current-password`/`new-password`, `inputmode="email"` e `enterkeyhint` (`next`, `go`) por inputs novos do `ui-input`.
- **Acessibilidade** — abas com `aria-current="page"`, foco visível e 44px de altura; "Esqueci a senha" com área de toque de 44px sem mudar o layout. Com movimento reduzido: sem splash, a troca de tela é direta (`skipTransition()`), sem tremida, rolagem sem suavidade.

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
