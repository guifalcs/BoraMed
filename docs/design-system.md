# Design System — BoraMed

Direção visual: plataforma educacional médica com aparência institucional, limpa e confiante. A base deve combinar uma experiência de estudo objetiva com momentos de marca mais fortes, usando azul médico/institucional como cor principal e acentos violetas apenas em gradientes de marca.

## Cores

```css
/* Primária */
--color-primary: #1E40AF;
--color-primary-light: #3B82F6;
--color-primary-dark: #1E3A8A;
--color-action: #2554DC;

/* Gradiente institucional */
--gradient-brand: linear-gradient(145deg, #1E40AF 0%, #2451D8 48%, #6427D9 100%);
--gradient-brand-highlight: radial-gradient(circle at 82% 22%, rgba(255, 255, 255, 0.18), transparent 26%);
--gradient-brand-accent: radial-gradient(circle at 20% 85%, rgba(13, 148, 136, 0.22), transparent 28%);

/* Feedback */
--color-success: #059669;
--color-danger: #DC2626;
--color-warning: #D97706;

/* Neutros */
--color-bg: #F4F5FB;
--color-bg-soft: #F8F9FD;
--color-surface: #FFFFFF;
--color-surface-2: #EFF1F9;
--color-border: #E4E7F2;
--color-text: #0A1033;
--color-text-muted: #6A7290;
--color-text-inverse: #FFFFFF;
```

Uso:

* `--color-primary` para navegação, estados ativos e elementos estruturais.
* `--color-action` para botões primários de ação.
* `--gradient-brand` para painéis institucionais, onboarding e autenticação.
* `--color-surface` para formulários, cards e áreas de leitura.
* Evitar telas inteiras em roxo. O violeta só entra como fim do gradiente institucional.

Redesign 2027.1 (área logada no mesmo sistema da landing):

* Os neutros `gray` e `slate` do Tailwind foram remapeados em `tailwind.config.js` para a tinta azul-marinho da marca (do papel `#F6F7FC` ao texto `#0A1033`), e o `blue` para o azul da logo (600 = `#2554DC`, 800 = `#1E40AF`). Usar as classes normais do Tailwind já dá a cor certa; não escrever hex de cinza.
* **Campo da logo**: azul subindo para roxo, com grão (`--grao`, sempre com `background-blend-mode: overlay`). É o fundo do menu lateral e da saudação do Início. Não repetir imagens da landing dentro do app.

## Vidro (Liquid Glass do sistema)

Classe `.bm-vidro` em `styles.css`, para o que pousa sobre o campo da logo: fichas, botões soltos e o item atual do menu.

* Tinta branca leve (`--vidro-fundo`, 0,13 → 0,05), luz na borda de cima e aro fino (`--vidro-borda`), desfoque de 16px do que estiver atrás. É o meio-termo escolhido em 17/12/2026: com o dobro de tinta fica claro demais numa ficha grande; em tinta escura fica pesado.
* Texto sobre vidro: branco, peso 500 ou mais. Botão sobre vidro: sólido branco com texto azul. Nunca vidro sobre vidro.
* O vidro precisa de algo atrás para parecer vidro: sobre cor chapada, pôr luzes suaves no fundo (ver `.hero-luzes` do `app-greeting-hero`).
* Com "reduzir transparência" ou "mais contraste" ligados, vira azul sólido.
* Não há a lente que entorta o fundo na borda: o recurso só existe no Chromium, e o Safari ignora.

## Superfícies e padrão de cartão (redesign 2027.1)

Duas superfícies, como classes globais em `styles.css`:

- **`.bm-cartao`**: superfície branca padrão. Raio 1.5rem, sombra macia, **sem borda e sem faixa colorida** no topo ou na lateral.
- **`.bm-campo`**: o campo da logo (azul → roxo, com grão). É o destaque da tela: um por tela, no máximo dois. Texto branco; fichas e selos em `.bm-vidro`; botão sólido branco.

Regras de conteúdo dentro do cartão:

- **Número:** rótulo pequeno cinza em cima, número grande em Gabarito (`font-display`) embaixo. Percentual sempre com `%` e vírgula decimal (`formatNumber`).
- **Ícone:** solto, na cor dele, sem ficha colorida de fundo.
- **Rótulo:** sem caixa alta colorida. Cinza (`--color-text-muted`), peso 600.
- **Cor de nota:** chapada, sem degradê: verde (≥ 70), âmbar (≥ 50), vermelho (< 50). Nota em lista é número colorido, sem pílula de fundo.
- **Botão:** primário azul em pílula; secundário neutro em pílula (`--color-surface-2`). Vermelho e verde cheios só para ação destrutiva ou confirmação.
- **Texto:** toda linha começa com inicial maiúscula, inclusive legendas e datas relativas ("Ontem", "Há 2 dias"). Em texto dinâmico, `first-letter:uppercase`.

Telas com CSS próprio (Histórico, Competitivo, Caderno de Erros, Perfil, Minhas notas, cartão de deck) recebem essas regras num bloco "Redesign 2027.1" **no fim do arquivo CSS**, que vence as regras de base sem reescrevê-las.

## Tipografia

Fontes (as mesmas da landing, no app inteiro desde o redesign 2027.1):

* **Texto e UI**: Hanken Grotesk (`font-sans` do Tailwind).
* **Títulos** (`h1` a `h4`, e `font-display`): Gabarito, com `letter-spacing: -0.015em`.
* **Leitura longa** (enunciado, alternativas, explicação): Hanken com `font-size-adjust: 0.54` e `letter-spacing: 0.01em`. A Hanken tem altura-x de 0,50 contra 0,55 da Inter, então no mesmo tamanho parecia menor e mais apertada; o ajuste devolve o tamanho aparente sem trocar de fonte.

Hierarquia:

```text
Saudação do Início: clamp(2.25rem, 9vw, 3.25rem) / 700 / Gabarito / line-height 1
Título de página: 2rem / 800 / Gabarito
Título de seção: 1.25rem / 700 / Gabarito
Texto de apoio: 1rem / 400 / Hanken Grotesk
Label: 0.8125rem / 700 / Hanken Grotesk
Texto auxiliar: 0.8125rem / 400-600 / Hanken Grotesk
```

Regras:

* Em telas operacionais, priorizar densidade e leitura. Em telas institucionais, permitir títulos maiores e mais expressivos.
* Botões em pílula (`border-radius: 999px`).

## Layout

Mobile-first:

* Abaixo de `md`: uma coluna, padding lateral de `1rem`.
* Desktop: usar duas colunas quando houver narrativa institucional + formulário.
* Conteúdo de formulários: `max-width: 400px`.
* Conteúdo de estudo: `max-w-3xl mx-auto`.

### Densidade De Texto No Mobile

Abaixo de `sm` (640px) o texto de apoio some; o de decisão fica. A regra é a
altura acima da dobra, não a economia de palavras.

* **Sai:** subtítulo de `page-header`, terceira linha de card de KPI, parágrafo
  descritivo cujo título/chip/CTA ao lado já comunica a mesma coisa, legenda de
  opção cujo label se explica sozinho.
* **Fica:** qualquer texto que seja a única forma de entender o estado —
  bloqueio de plano, erro, aviso e o texto de `empty-state` (ali a frase *é* o
  valor; corte o `py-16`, não a explicação).
* **Como:** CSS puro — `hidden sm:block`, ou swap `sm:hidden` + `hidden sm:inline`
  para versão curta/longa. Nunca detectar largura em JS: o app é SSR e o servidor
  não sabe o viewport.
* **Acessibilidade:** `hidden` tira do leitor de tela. Quando o texto oculto é o
  único descritor do elemento, usar `sr-only` (é o que o `page-header` faz) em vez
  de escondê-lo de vez.
* O Perfil corta em 768px, não 640px, porque o `perfil.component.css` já tinha um
  `@media (max-width: 767px)`. Ao mexer lá, seguir o breakpoint do arquivo.

Autenticação:

```css
.auth-page {
  min-height: 100vh;
  display: grid;
}

@media (min-width: 900px) {
  .auth-page {
    grid-template-columns: minmax(420px, 44vw) 1fr;
  }
}
```

## Toque E Movimento (referência iOS)

A maioria dos alunos usa iPhone, iPad e Mac: o comportamento de referência é o do iOS, no desktop e no mobile.

* **Feedback no toque:** todo controle responde no instante em que o dedo encosta. Usar a classe `bm-press` (em `styles.css`) no lugar de `transition-colors`/`transition-all`: escala `0.97` em `:active`, 160ms, curva `--ease-out`. Em superfície larga (card, alternativa) somar `[--press-scale:0.985]`. Linha de lista não escala: destaca o fundo com `active:bg-[var(--color-surface-2)]`. `app-ui-button` já tem o feedback embutido.
* **Alvo de toque de 44px:** link de texto e botão pequeno (voltar, "Ver histórico →", sino, avatar) levam a classe `bm-alvo`, que cria um `::after` invisível de pelo menos 44×44px centrado no elemento, sem mudar desenho nem espaço. Não usar em dois elementos a menos de 44px um do outro (as áreas se sobrepõem). Botões e campos com fundo próprio usam `min-h-11`.
* **Toque sem retorno:** no toque (`hover: none`), link e botão que têm `hover:` do Tailwind e não têm `bm-press` nem `active:` apagam para 0,6 enquanto o dedo está em cima (regra global em `styles.css`, como o botão de texto do iOS). Elemento novo com retorno próprio deve usar `bm-press` ou `active:`.
* **Hover só onde existe hover:** o Tailwind está com `future.hoverOnlyWhenSupported`, então `hover:` e `group-hover:` não valem no toque. Em CSS próprio, envolver `:hover` em `@media (hover: hover) and (pointer: fine)`. Nada pode depender só de hover para ser alcançado no celular.
* **Curva e duração:** `var(--ease-out)` para entradas e respostas, UI abaixo de 300ms, só `transform` e `opacity`. Nunca `ease-in`, nunca `transition: all`, nunca partir de `scale(0)`.
* **Não animar o que se repete:** ação de teclado (A–E, setas, atalhos) e troca de questão não têm animação. O orçamento de encanto fica nos momentos raros (resultado do simulado: `animate-rise-in` com `--i` para a cascata, `animate-bar-reveal` na barra da nota).
* **Modal:** entra com `opacity 0 → 1` e `scale(0.95) → 1` em 200ms, do centro. `app-ui-confirm-dialog` segue o alerta do iOS: texto centralizado e dois botões de mesma largura.
* **Um modal por vez:** nunca dois cards nem dois fundos escuros na tela. Todo modal, sheet, gaveta e `<dialog>` leva a diretiva `appModal` no elemento do `@if`; ela registra na pilha do `ModalService`, que mostra só o do topo e devolve o anterior quando ele fecha.
  * O fundo escuro fica dentro do elemento com `appModal`. Se for irmão, vem imediatamente antes dele e entra na regra `.bm-modal-coberto` de `styles.css`.
  * Esc é pelo `(modalEsc)`, nunca com listener no `document`. `<dialog>` nativo usa o `(cancel)` dele.
  * Modal que se abre sozinho leva também `modalAutomatico`: espera atrás do que a pessoa abriu.
  * `<dialog>` que fica sempre no DOM chama `ModalService.abrir()` e `fechar()` direto (ver `tutorial-video`).
  * Antes de abrir um modal de dentro de outro, veja se cabe como etapa do mesmo modal ou na própria tela.
  * Referências: Apple HIG, [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets) ("close the first sheet before displaying the new one") e [Modality](https://developer.apple.com/design/human-interface-guidelines/modality).
* **Campos:** no toque a fonte de `input`, `textarea` e `select` é forçada a no mínimo 16px (regra global em `styles.css`), porque o Safari do iOS dá zoom na página em campo menor que isso. Nunca resolver com `maximum-scale=1`.
* **Números que mudam** (cronômetro, contador, nota): `tabular-nums` na fonte do app, não fonte monoespaçada.
* **Movimento reduzido:** o reset global zera durações; o que for cascata com atraso declara o atraso dentro de `@media (prefers-reduced-motion: no-preference)`.

## Padrão De Marca

### BrandPanel

Usado em login, cadastro, recuperação de senha e futuras telas de onboarding.

```css
color: var(--color-text-inverse);
background:
  var(--gradient-brand-highlight),
  var(--gradient-brand);
```

Elementos:

* Logo/monograma no topo, `48px`, `border-radius: 12px`, fundo branco com 14% de opacidade.
* Nome `BoraMed` em Inter 800.
* Headline em Inter 800, com destaque por peso, escala e contraste.
* Métricas em cards translúcidos com borda branca em 18% de opacidade.

Exemplo de tom:

```text
Treine com questões autorais no modelo da sua prova.
```

## Componentes Base

### Button

```css
primary:
  min-height: 3rem;
  border-radius: 0.5rem;
  background: var(--color-action);
  color: var(--color-text-inverse);
  font-weight: 700;
  box-shadow: 0 10px 20px rgba(37, 84, 220, 0.18);

secondary:
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
  border-radius: 0.5rem;

danger:
  background: var(--color-danger);
  color: var(--color-text-inverse);
```

Botões de formulário devem ocupar largura total quando forem ação primária da tela.

### Input

Todo `input`, `textarea`, `select` e gatilho de select usa a classe global `.bm-input` (`styles.css`): 2.75rem de altura, raio de 0.875rem, anel suave no lugar da borda. O CSS do componente só define largura e espaço, nunca borda, raio, fundo ou foco. Select nativo já ganha a seta própria.

Busca e select que filtram lista usam a pílula: `[pilula]="true"` em `app-ui-select` e `app-ui-multiselect`. As barras de filtro do admin seguem com `.bm-input` e rótulo visível.

Estados:

* Foco: anel de 2px em `--color-primary-light`.
* Erro: `aria-invalid="true"` ou `.bm-input--erro` (anel `--color-danger`) e texto inline abaixo do campo.
* Erros nunca devem aparecer em alert/modal para formulários.

### Checkbox

Checkboxes usam o componente standalone `app-ui-checkbox`, com input nativo preservado para acessibilidade e visual próprio alinhado ao azul institucional.

Estados:

* Marcado: preenchimento `--color-action`, check branco e halo azul suave.
* Foco: outline `--color-primary-light` no controle visual.
* Variante `card`: usada em listas selecionáveis e opções administrativas, com borda, hover e estado selecionado.
* Variante compacta: usada em grades densas de filtros e temas.

### Ações Em Tabelas

Tabelas administrativas devem usar botões quadrados com ícones para ações repetidas de linha.

* Visualizar: ícone `Eye`.
* Editar: ícone `Pencil`.
* Deletar: ícone `Trash2`, mantendo a cor de perigo.
* Sempre manter `aria-label` para preservar acessibilidade sem exibir texto visual.
* Usar texto apenas em ações de fluxo ou comandos pouco óbvios, como salvar, cancelar, filtrar e iniciar processos.

### AuthTabs

```css
display: inline-grid;
grid-auto-flow: column;
gap: 0.25rem;
border-radius: 0.5rem;
padding: 0.25rem;
background: var(--color-surface-2);
```

Tab ativa:

```css
background: var(--color-surface);
color: var(--color-text);
box-shadow: 0 1px 4px rgba(15, 23, 42, 0.1);
```

### Feedback Inline

```css
.error {
  color: var(--color-danger);
  font-size: 0.8125rem;
}

.success {
  border: 1px solid rgba(5, 150, 105, 0.24);
  color: var(--color-success);
  background: #ECFDF5;
}
```

### InfoTooltip (`app-ui-info-tooltip`)

Ícone de informação discreto (lucide `Info`, muted) com balão no hover/foco. Sem
JS: visibilidade por CSS (`group-hover` + `group-focus-within`) — funciona com
mouse e teclado. Gatilho é um `button` focável com `aria-label`; balão tem
`role="tooltip"`, largura limitada (`max-w-[calc(100vw-3rem)]`) para não estourar
em telas pequenas. Props: `text` (obrigatório), `ariaLabel`, `size` (default 14).
Uso atual: disclaimer da correção da IA (Aurora) — deixa claro que é apoio ao
estudo, não a correção oficial, e reforça a independência em relação à Afya.

## Componentes De Simulado

### QuestaoCard

```css
border: 1px solid var(--color-border);
border-radius: 0.75rem;
background: var(--color-surface);
padding: 1.5rem;
box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06);
```

* N?mero da quest?o: badge cinza no canto superior esquerdo.
* Enunciado: `text-base font-medium text-[--color-text]`.
* Imagem de laborat?rio: acima do enunciado, `rounded-lg max-w-lg w-full mx-auto mb-4`.
* Alternativas: lista vertical com `gap-2`.

### QuestaoAnotacao

Usado apenas na revis?o de uma tentativa finalizada, abaixo do `QuestaoCard`.

Padr?es:

* Painel colaps?vel por quest?o, nunca aberto em massa por padr?o.
* Superf?cie azul muito suave (`bg-blue-50`) com borda discreta (`border-blue-100`), separada do card da quest?o por `gap-3`.
* Header compacto com ?cone Lucide `StickyNote`, estado "Adicionar anota??o" quando vazio e "Anota??o salva" com preview de uma linha quando preenchido.
* Editor em `textarea` com altura m?nima confort?vel, autosave silencioso e contador `0/5000`.
* Estados inline pequenos: `Salvando...`, `Salvo` e erro em vermelho; n?o usar modal/toast para falhas de autosave.
* Bot?o de excluir usa ?cone `Trash2`, s? aparece quando h? conte?do e mant?m `aria-label`.
* A execu??o do simulado n?o renderiza o painel para evitar distra??o durante prova cronometrada.

### Alternativa

```css
border: 1px solid var(--color-border);
border-radius: 0.5rem;
padding: 1rem;
font-size: 0.875rem;
cursor: pointer;
```

Estados:

* Hover: `background: var(--color-surface-2)`, borda `--color-primary-light`.
* Selecionada: `background: #EFF6FF`, borda `--color-primary`.
* Correta: `background: #ECFDF5`, borda `--color-success`, texto `--color-success`.
* Errada: `background: #FEF2F2`, borda `--color-danger`, texto `--color-danger`.
* Riscada (eliminada pelo aluno): `background: var(--color-surface-2)`, texto `--color-text-muted` com `line-through`, letra em círculo vazado com `ring` na cor da borda. Imagem de alternativa riscada fica em `grayscale` com 40% de opacidade.

Ação de riscar:

* Botão fantasma de 28px no canto direito da alternativa, ícone `X` (riscar) ou `Undo2` (restaurar).
* O `X` só aparece no hover ou no foco de teclado da alternativa — em repouso a lista fica idêntica ao que era antes da feature.
* Riscada, o botão de restaurar fica 100% visível: é o único caminho de volta.
* **Toque:** sem hover o `X` nunca apareceria, então o gesto é segurar a alternativa por 500ms (risca e restaura). Toque curto continua marcando. Arrastar mais de 10px cancela — senão rolar a página riscaria sem querer. `select-none` no container evita a alça de seleção de texto do sistema durante o gesto; `navigator.vibrate(10)` confirma a ação onde existe. Dica visível só abaixo de `sm`: "Segure uma alternativa para eliminá-la".
* Tooltip escuro abaixo do botão, no mesmo padrão do "Anular questão", com o rótulo e o atalho: `Eliminar alternativa A (Shift + A)`. Usa `group` nomeado (`group/risca`) para não acender junto com o hover da alternativa inteira.
* Atalho equivalente: `Shift` + `A`–`E` (ou `Shift` + `1`–`5`).

### SimuladoHeader

```css
position: sticky;
top: var(--bm-topbar, 0px); /* 60px no mobile (barra fixa do app), 0 no desktop e no modo foco */
z-index: 10;
background: rgb(255 255 255 / 0.9);
backdrop-filter: blur(24px) saturate(1.5);
border-bottom: 1px solid var(--color-border);
padding: 0.75rem 1rem;
```

* Fica sempre visível ao rolar a questão: cronômetro, progresso e `Finalizar` não podem sair da tela.
* Material translúcido: a questão passa por baixo da barra. Não baixar de 90% de opacidade, porque onde o blur não é aplicado o texto por baixo briga com o cronômetro.
* O `sticky` depende de `.main-content` não ser contêiner de rolagem (`overflow-x: clip`, nunca `overflow: auto/hidden`).

* Esquerda: progresso, exemplo `8 / 20`.
* Centro: nome do simulado.
* Direita: timer + botão `Finalizar`.

### Timer

* Normal: `--color-text-muted`.
* Abaixo de 5 min: `--color-warning`, `font-semibold`.
* Abaixo de 1 min: `--color-danger`, `font-bold`, `animate-pulse`.

### ResultadoSummary

* Nota em destaque com cor contextual.
* `>= 70%`: `--color-success`.
* `50-69%`: `--color-warning`.
* `< 50%`: `--color-danger`.
* Incluir barra de progresso por tema e lista de questões com link para revisão.
* A linha final de ações deve manter `Imprimir com gabarito` como botão secundário à esquerda e `Revisar e anotar` como botão primário à direita em telas `sm+`; em mobile, empilhar nessa mesma ordem.

### Hub De Simulados

O hub `/dashboard/simulados` usa cards de ação em largura total, empilhados verticalmente, para reduzir vazio visual e deixar a escolha mais explícita.

Padrões:

* Cada opção é um card clicável com `border-radius: 8px`, borda esquerda de acento e ícone Lucide em bloco fixo.
* O card de treinos nacionais mantém o gradiente institucional com texto claro, por ser o caminho pronto e principal.
* O card de montar simulado permanece em superfície branca, sem gradiente, com acento verde discreto.
* Conteúdo principal: título, badge de estado, descrição curta, blocos informativos e uma linha final de atributos objetivos.
* Cards devem ter altura mínima suficiente para ocupar a área útil apenas em desktop largo (`lg+`, `min-height` aproximado de 16rem). Em mobile e tablet, usar chips compactos e ocultar os blocos informativos maiores.
* Ação lateral em desktop com rótulo curto e botão quadrado com `ArrowRight`; abaixo de `lg`, a área de ação ocupa a largura inteira como rodapé do card.
* Abaixo de `sm` o card empilha (`flex-col items-start`, `p-6`): as três colunas — ícone, conteúdo, seta — deixariam ~154px para o texto em 390px, quebrando o título e desmontando a fileira de chips. O `ArrowRight` some (`hidden sm:flex`), porque empilhado ele fica solto no canto e no toque não há hover para sinalizar; o card inteiro já é o link. O CTA textual do estado bloqueado (`Fazer upgrade`) NUNCA é ocultado.
* Separador textual entre opções quando houver caminhos com intenção diferente, como treino pronto vs. montagem personalizada.
* Evitar círculos/orbes decorativos nessa tela operacional; usar densidade, gradiente institucional e chips para ocupar espaço.

## Badges

```css
Nacional:    background #DBEAFE; color #1E40AF;
Processual:  background #EDE9FE; color #5B21B6;
Laboratório: background #CCFBF1; color #0F766E;
```

## Upsell (plano gratuito e essencial)

Quatro componentes compartilhados, todos usando o gradiente institucional
(`--gradient-brand` + highlights radiais) quando precisam de destaque.

* **`app-upgrade-badge`** — selo "PRO" com cadeado. Variantes `suave` (âmbar,
  padrão), `solido` (sobre superfície clara) e `contorno` (sobre gradiente).
* **`app-upgrade-card`** — bloco de upsell com gradiente. `inline` para o corpo
  da página, `compacto` para o rodapé da sidebar. Aceita `origem`, propagada
  para `/planos` como query param.
* **`app-limite-tentativas-banner`** — contador com barra de progresso. O tom
  escala com o saldo: **neutro** (2+ restantes) → **âmbar** (1) → **vermelho**
  (0). O limite precisa ficar visível antes de bloquear.
* **`app-paywall-modal`** — modal contextual, disparado pelo `PaywallService`
  e montado uma única vez no shell do dashboard. Cabeçalho em gradiente, lista
  de benefícios com check verde, fechamento em caixa neutra e CTA primário.

Ordem dos benefícios no modal segue **efeito de posição serial**: o mais forte
primeiro, o utilitário no meio, o fechamento por perda logo acima do CTA.

**Regra de navegação**: recurso pago aparece **bloqueado**, nunca escondido.
Item de menu vira `<button>` com `opacity` reduzida, ícone original preservado
e selo PRO à direita; o clique abre o paywall no contexto daquele recurso.
Esconder o item esconde junto o motivo para assinar.

## Navegação

Desktop:

```css
width: 16rem;
background: var(--color-surface);
border-right: 1px solid var(--color-border);
height: 100vh;
position: sticky;
top: 0;
```

Logo: `height: 2.25rem`, alinhada a esquerda no topo com recuo discreto, mantendo proporcao original e espaco compacto antes da lista.

Itens:

* Provas Nacionais
* Simulados Processuais
* Simulados de Laboratório
* Histórico
* Desempenho

Mobile e iPad em pé (até 1023px): barra de navegação de baixo com ícones, cabeçalho com sino e avatar, e os módulos que não cabem na barra no menu do avatar. A barra lateral (240px) só aparece a partir de 1024px: no iPad em pé ela deixava 580px de conteúdo e as telas que abrem em duas colunas no `md` espremiam texto. Telas com duas colunas lado a lado devem caber em ~780px de conteúdo (iPad em pé) e em ~940px (iPad deitado, com a barra lateral); se a coluna estreita ficar abaixo de ~320px, empilhar.

## Estados De Loading

* Botões: manter largura fixa, trocar texto por gerúndio (`Entrando...`, `Criando conta...`) e aplicar `opacity: 0.78`.
* Skeleton: `animate-pulse`, `background: var(--color-surface-2)`, `border-radius: 0.5rem`.
* Imagens de laboratório: skeleton `aspect-video`.
* Lista de questões: 3 skeletons empilhados.

## Ícones

Usar Lucide quando biblioteca de ícones estiver instalada. Tamanho padrão: `20px`.

Enquanto a biblioteca não estiver instalada, ícones simples podem ser CSS-only ou texto, desde que mantenham o mesmo espaço visual e acessibilidade com `aria-label`.

### Biblioteca de ícones BoraMed (2027.1)

- `shared/icons/bm-icons.ts` é a fonte dos ícones da área do aluno. Além dos `Bm*` da navegação, exporta cerca de 70 desenhos próprios com o mesmo nome do ícone Lucide que substituem (`X`, `Check`, `Trash2`...), então trocar é só mudar o import.
- Importar de `bm-icons` primeiro; só vem do `lucide-angular` o que não existe lá (desenhos complexos mantidos: cérebro, microscópio, engrenagem, espadas...).
- `app-ui-icon` desenha tudo com traço 1,6.
- O alvo (`Target`) não é usado em lugar nenhum: taxa de acerto usa `Acerto` (porcentagem) e tema usa `Tag`.
- Variações da mesma ideia (`CheckCircle2`, `Loader2`, `AlertTriangle`...) apontam para um desenho só.

### Ícones próprios da navegação (2027.1)

- Os nove itens do menu usam um conjunto próprio em `shared/icons/bm-icons.ts` (`BmInicio`, `BmSimulados`, `BmMateriais`, `BmFlashcards`, `BmCompetitivo`, `BmNotas`, `BmGabaritos`, `BmHistorico`, `BmCadernoErros`). Mesmo formato dos ícones Lucide, entram direto no `app-ui-icon`.
- Regra de desenho: só contorno, traço fino (1,6), poucos detalhes. Nada preenchido nem em dois tons.
- Item ativo: o mesmo desenho com traço 2,3 (CSS no `dashboard.component.css`).
- O onboarding usa os mesmos ícones do menu.
- Sem ícone de brilho (sparkles) na área do aluno: o "Novo" de Gabaritos é uma pílula de vidro com um brilho que atravessa; convites de upgrade usam o cadeado abrindo (`LockOpen`).
- Aurora: sempre o bot `app-aurora-bolha` (`shared/components/aurora-bolha`), o mesmo da landing. Estados `parada`, `lendo`, `nota`; `[segue]="true"` faz os olhos acompanharem o ponteiro fora da landing. Espera pela IA usa `lendo`, nunca o círculo girando; com movimento reduzido só o anel gira. Na sidebar do aluno ela entra branca, piscando e sem anel, com o nome em branco cheio e sem fundo próprio; o vidro continua sendo só do item aberto.

## Onboarding

O onboarding usa uma camada curta de ativação, não uma tela de marketing.

Padrões:

* Sem mascote nem ilustração: o destaque é o campo da logo (`.bm-campo`). Detalhes em `docs/onboarding.md`.
* Folha que sobe da base no celular e modal centralizado do `sm` para cima (`.bm-modal` / `.bm-sheet-card`), raio 2rem, sem borda.
* Cada passo tem a altura do próprio conteúdo, sem painel esticado; só `transform`, `opacity` e cor animam.

## Admin Analytics

O dashboard administrativo usa `ng2-charts`/Chart.js, já instalados no frontend, para visualizações operacionais sem adicionar nova dependência.

Padrões:

* Sparklines de notas em cards devem usar escala percentual fixa de 0 a 100, com padding interno, para não exagerar pequenas variações.
* KPIs em cards compactos com ícones Lucide, `border-radius: 8px` e acentos por categoria.
* Gráfico de barras para volume total da plataforma.
* Doughnut para composição do banco de questões por status.
* Barras menores para movimento do dia.
* Sinais operacionais derivados das estatísticas existentes, sem buscar dados sensíveis adicionais no cliente.

## Admin Mobile

O admin deve permanecer utilizável em viewport mobile sem expor navegação desktop fixa.

Padrões:

* Abaixo de `900px`, a sidebar vira drawer lateral acionado pelo botão de menu no topbar.
* O drawer usa backdrop e botão de fechar; links de navegação fecham o menu após toque.
* Conteúdo principal usa padding de aproximadamente `1rem` no mobile.
* Toolbars e formulários administrativos empilham campos e botões em largura total abaixo de `640px`.
* Tabelas administrativas mantêm rolagem horizontal com largura mínima por contexto, evitando colunas ilegíveis.
* Telas administrativas com padrão master-detail, como Suporte, colapsam antes do mobile quando a área útil fica estreita; abaixo desse ponto, lista e detalhe alternam entre si com ação explícita de voltar.
* Drawers de criação/edição ocupam a viewport no mobile, com footer de ações empilhado.

## Dashboard Inicial

Redesenho de 17/12/2026. A saudação (`app-greeting-hero`) não mudou. Abaixo e ao lado dela:

1. **Sua semana:** questões de simulados por dia (segunda a domingo), valor em cima de cada barra, dias seguidos e diferença contra a semana anterior.
2. **Evolução das suas notas:** média dos simulados mais recentes, variação em p.p. e a linha dos últimos 8 simulados, com eixo de 0 a 100%, valor e data em cada ponto.
3. **Onde focar:** quatro temas de pior aproveitamento, do mais fraco ao mais forte, com "Treinar <tema>" no pior.
4. **Última linha, quatro cartões iguais:** acerto geral (anel), nível (anel), ranking e desafio do dia (campo roxo enquanto pendente).

- As contas ficam em `(dashboard)/inicio/inicio-insights.ts` (com teste).
- Cor: linha e barras da semana em degradê azul para roxo; pontos, barras de tema e anel de acerto na cor da nota (`corDaNota`: 70 ou mais verde, 50 a 69 laranja, abaixo de 50 vermelho). Fundo dos gráficos sempre claro.
- O gráfico tem dois quadros (computador e celular) para o texto não encolher. Porcentagens aparecem inteiras.
- Os cartões de cada linha fecham na mesma altura; nenhum fica com sobra.
- Limite conhecido: "Sua semana" conta só questões de simulados finalizados entre as 30 últimas tentativas.

## Números e gráficos (padrão 2027.1)

Vale para Início, Histórico e resultado do simulado.

- **Cor da nota:** `corDaNota` (`shared/components/evolucao-nota-chart/grafico-notas.ts`): 70 ou mais verde, 50 a 69 laranja, abaixo de 50 vermelho. Usada em pontos do gráfico, barras de tema, anéis e porcentagens de tema.
- **`app-anel-nota`:** anel de porcentagem (`valor`, `texto`, `tamanho`, `marca` para o degradê azul para roxo quando não é nota). Substitui número colorido solto.
- **`app-evolucao-nota-chart`:** linha das notas em SVG próprio (sem Chart.js), fundo claro, eixo de 0 a 100%. Desenha no tamanho real da caixa (mede com `ResizeObserver`), então quem usa define a altura por classe (`h-60`, `flex-1`…) e o texto nunca encolhe; com pontos demais para a largura, só parte leva rótulo.
- **Variação:** selo verde ou vermelho com seta e "p.p.".
- **Filtros de lista:** botões em pílula, não campo de seleção do navegador (a ordenação das tentativas ainda é um campo de seleção).
- **Resultado:** o mapa "Questão por questão" leva à revisão com `?questao=<id>`, que rola até a questão.
- Porcentagens inteiras; `tabular-nums` em números.
- **Início sem rolagem:** no computador (`lg`) a tela tem a altura da janela (`h-dvh`): saudação e última linha têm altura própria e a linha do meio (gráfico e temas) absorve a diferença. Janela baixa (até 820 px) entra em modo compacto. Cabe de 1366×650 para cima; abaixo de 560 px de altura volta a rolar. No celular a tela rola normalmente.
- **Resultado:** "Revisar e anotar" e "Imprimir com gabarito" são os dois botões de destaque; as demais ações ficam em cartões de altura natural (nunca esticados) e os temas em duas colunas.
- **Histórico sem temas** (aluno novo ou plano gratuito): o gráfico ocupa a linha toda, mais baixo, em vez de um cartão vazio ao lado.

## Landing (marketing)

A landing pública (`(marketing)/landing/`) tem identidade própria, separada do app: fundo contínuo em azul e violeta, texto claro, gravuras e movimento. Ordem das seções, dados e como foi construída: [docs/ui/landing.md](ui/landing.md).

Tokens (na classe raiz `.lp`, em `landing-hero.css`). São valores próprios, não apontam para as variáveis do app:

```css
--blue: #2554DC;   /* marca: botões, seleção, destaque */
--field: #2B4BE0;  /* azul do campo da logo: topo da página */
--deep: #1E40AF;   /* azul fundo */
--violet: #6427D9; /* violeta da marca */
--ink: #0A1033;    /* texto sobre superfície clara (prévias do produto, tabela de planos) */
--fd: Gabarito, …;         /* títulos */
--ft: 'Hanken Grotesk', …; /* texto e UI */
```

Tipografia:

* **Títulos**: Gabarito 700/800. **Texto e UI**: Hanken Grotesk. As duas só existem na landing; o app continua em Inter.
* Sem rótulo em caixa-alta acima de título e sem texto em degradê.

Composição:

* **Uma página só, não blocos empilhados.** O fundo é um gradiente único do topo ao rodapé, com luzes que andam na rolagem. Nenhuma seção tem fundo próprio de borda a borda.
* **Gravuras** (coração, cérebro, microscópio, caderno, provas, papel, nuvem) são a linguagem de imagem: uma cor só, pintadas por máscara, acendem perto do ponteiro. **Pixel** apenas no coração e no cérebro do hero.
* **Prévias do produto** ficam em superfícies claras (janela do app, celular, cartões do ciclo, tabela de planos) com a cara do app: é onde o conteúdo real aparece.
* **A Aurora é a Bolha**: círculo com dois olhos, três humores (parada, lendo, nota). Nada de ícone genérico de IA.
* Cada seção usa um padrão diferente (janela, seletor, lista, constelação, demo, cartões, faixa, tabela, sanfona) para a página não repetir o mesmo desenho.
* Proibido: cartão inclinado "de brinquedo", bolha de cartão-resposta solta no fundo, selo escuro de rótulo, textura pixelada fora do hero.
* Verde e vermelho só para acerto/erro e incluído/não incluído.
* Botão principal branco com texto azul; secundário em contorno claro.

Movimento:

* Nada fica 100% parado: gravuras flutuam, luzes do fundo acompanham a rolagem, peças do hero reagem ao ponteiro, a constelação troca de tipo sozinha, a Aurora corrige uma resposta, o relógio do treino anda.
* Seções entram uma vez ao aparecer. Estado discreto em signals; movimento por quadro em `LandingVida`.
* Movimento reduzido: tudo chega pronto e parado. Revisão em máquina que reporta "reduzir movimento": `?motion=full` (só em dev).

## Imagens

* Formato padrão: **WebP** para todas as imagens estáticas e uploads.
* Ilustrações de estado (erro, onboarding): max 600px de largura.
* Imagens de landing page: max 800px de largura (exceção: `mascara-provas.webp`, 1000px, arte da seção de gabaritos). Gravuras são máscaras alfa (`mascara-*.webp`); nunca `mask-mode: luminance`, que falha no Safari do iPhone.
* Logo: max 400px, servida em WebP (`brand/logo.webp`, `brand/logo-branca.webp`).
* E-mails: layout único em `supabase/functions/_shared/email-layout.ts`, imagens em `brand/email/` (JPG/PNG por compatibilidade). Regras em `docs/campanhas-email.md`.
* Uploads do usuário/admin: comprimidos automaticamente no cliente para WebP (max 1200px, qualidade 82%) via `core/utils/image-compress.util.ts`.
* Avatares: max 512px, WebP, qualidade 80%.


## Caderno de Erros (09/11/2026)

- Resumo compacto separa números e nomes de tema: nomes quebram linha; números usam pt-BR e algarismos tabulares. A ação principal é **Começar revisão**.
- Status exclusivos usam controle segmentado Pendentes/Dominadas com `aria-pressed`; os filtros ficam em painel próprio e sua limpeza preserva o status.
- Linha de questão: metadados, prévia de duas linhas e ações. No celular, ações ocupam linha própria. Alvos de toque de pelo menos 44px, foco visível e texto completo na revisão.
- Simulado é alternativa expansível com `aria-expanded`/`aria-controls`. Instruções necessárias para compreender limites da geração continuam visíveis no celular.
- Revisão mostra posição e progresso sem animar dados ou atrasar a navegação. Acerto/erro têm texto além de cor. Texto sem tom punitivo.
- Reutilizar `bm-press` e `--ease-out`; sem cascata decorativa. Movimento reduzido remove transformações de toque e rotação animada. Tipografia em rem permite ampliação.
- Auditoria, escolha de skills, casos extremos e reprodução das capturas: [docs/ui/caderno-erros.md](ui/caderno-erros.md).
- O resumo do Caderno de Erros reutiliza `app-kpi-card`, como antes de 09/11/2026: faixa superior, ícone à direita e valores com reticências quando extensos. O nome completo fica no `title` do card. Cores por estado: vermelho para pendências/foco, verde para progresso e azul para o tipo.
- Não aplicar tamanho de número com quebra livre ao nome do tema prioritário: esse texto não deve esticar a linha inteira de indicadores. Grid em duas colunas no celular e quatro a partir de 768px, como na apresentação anterior.

### Minhas notas: contexto e preenchimento (09/11/2026)

- Abas de eixos usam seleção azul com sublinhado e mantêm indicadores de status; o nome completo do eixo aparece no conteúdo, além do `title`. Setas/Home/End e relação ARIA com o painel completam a navegação.
- Dimensões mantêm uma frase de orientação. Placar com números tabulares, status escrito e mínimo identificado na barra; ausência de nota usa travessão, zero permanece válido.
- Inputs com pelo menos 44px de altura e teclado decimal. Partes são agrupadas sob nome/peso total da avaliação. Nomes podem quebrar linha e os campos podem passar à linha seguinte com texto ampliado.
- Salvamento automático é explicado e informa processamento/sucesso. Dados e barra atualizam sem animação de largura; feedback de toque reutiliza `bm-press`. Regras continuam recolhidas.
- Auditoria e evidências: [Minhas notas — revisão de UI](ui/minhas-notas.md).

## Histórico: resumo, recortes e revisão

Os cards do histórico mantêm o formato compacto e ícones na posição superior direita. O acerto geral tem fundo azul institucional preenchido, valor e ícone brancos e textos auxiliares claros. Os demais cards têm fundo branco e cores semânticas nos valores e ícones: verde para progresso/acerto a partir de 70%, âmbar entre 50% e 69%, vermelho abaixo de 50% e no tema prioritário; azul quando não há dados. Não usar faixa superior nem reposicionar os ícones. Os valores são tabulares e o contexto permanece visível também no celular. Nomes de temas quebram linha. A recomendação fica junto do resumo.

Os filtros ficam em painel com rótulos e controles nativos de pelo menos 44px. O escopo é explícito: evolução e tentativas acompanham os filtros; indicadores e temas mostram todo o período. A lista usa links reais para o resultado e botão separado de favorito, título completo e nota/acertos visíveis sem rolagem horizontal.

Apenas feedback de pressão discreto nos controles; respeitar movimento reduzido e hover com ponteiro. O gráfico de evolução atualiza sem animação e tem nome acessível. Temas mostram cinco itens e expansão explícita, sem cortar o último item num painel com altura fixa. Detalhes e comparação: [revisão do histórico](ui/historico.md).

## Flashcards: biblioteca, edição e estudo (10/11/2026)

- Decks usam título completo, privacidade/origem e ação explícita de estudo. Descrição é prévia de duas linhas; autor quebra linha. Estudar e ações de gerenciamento/curtida são botões nativos independentes, sem controles interativos aninhados.
- Biblioteca com seleção de origem azul sublinhada, uma parada de Tab entre abas, setas/Home/End e painel associado. Criar deck é visível sem entrar em Meus decks.
- Estudo mantém o card com gradiente de marca; a virada é curta (220ms, `--ease-out`), sem entrada por card ou dica pulsante. Navegação, avaliação e progresso têm funções distintas; controles se reorganizam com largura/texto ampliado.
- Editor com labels associados, um card por vez, ferramentas de pelo menos 44px e imagens em área opcional. Campos e navegação ficam indisponíveis durante operações que poderiam produzir conteúdo inconsistente.
- Erros permanecem no conteúdo com retry. Modal de curtidas usa dialog nativo, Escape, ciclo de foco e retorno ao acionador.
- Auditoria, skills, limites e comparações: [Flashcards — revisão de UI](ui/flashcards.md).


## Competitivo: desafio e ranking (10/11/2026)

- Cabeçalho compacto sem parágrafo introdutório; resumo em linhas no celular e colunas no desktop, com ícone, rótulo/contexto e valor alinhados horizontalmente em cada indicador, sem altura reservada vazia. Desafio e ranking ficam lado a lado a partir de 1180px e mantêm a ordem de leitura no celular.
- Alternativas usam radios nativos e confirmação explícita. Letras seguem o padrão do simulado: círculo de 24px neutro, azul ao selecionar, verde/vermelho na correção. A correção identifica a alternativa correta e a própria escolha por texto, ícone e cor; zoom fica em botão separado.
- Ranking com abas de 44px, setas/Home/End e painel associado; posição pessoal com total e período. Coroas e manto preservados. Nomes completos quebram linha e avatar indisponível usa inicial por grafema.
- XP e posições têm formatação `pt-BR` e algarismos tabulares. Container queries em `rem` dão uma linha inteira aos números quando a largura ou ampliação de texto exigem. Não truncar valores numéricos. Em espaços extremos, o sufixo XP pode passar para outra linha e o espaçamento lateral se reduz. Com dois indicadores na primeira linha, o terceiro ocupa toda a segunda linha.
- Erros locais têm recuperação e não substituem dados por zero/vazio. Estado de anonimato e link para Perfil aparecem também no celular.
- Sem animação de entrada, contagem ou reordenação. Transições apenas de cores/bordas, hover com ponteiro fino e preferência de movimento reduzido respeitada.
- Auditoria e comparação: [Competitivo — revisão de UI](ui/competitivo.md).

### Arte por tipo de prova (gabaritos)

Cada tipo de prova tem uma arte quadrada em vidro sobre o degradê azul-roxo, em `frontend/public/gabaritos/tipos/<tipo>.webp` (208 px, minúsculas: `n1`, `n2`, `p1`, `p2`, `integradora`, `tpi`, `soi`, `ham`). `arteTipoProva()` (`core/models/gabarito-prova.ts`) devolve o caminho; tipo sem arte cai no selo de texto `.gb-tipo`. Para um tipo novo: gerar a arte no mesmo estilo, salvar o webp e incluir a chave em `TIPOS_COM_ARTE`.

### Minhas notas (padrão 2027.1)

Eixos em cartões com `app-anel-nota` (52 px) no lugar das abas de texto; o anel usa `[cor]` com a cor do nível (`COR_NIVEL`), não a cor da nota, e mostra a dimensão mais urgente do eixo (`dimensaoMaisUrgente`). Cada dimensão: anel de 96 px com os pontos, selo em pílula, "Faltam X pontos para os Y do mínimo", barra com marcador do mínimo e barrinha de aproveitamento por avaliação (escondida no celular).

### Caderno de Erros (padrão 2027.1)

Cartão de topo com o número de pendentes em degradê vermelho para laranja (verde para azul quando zera), selos lado a lado (nunca empilhados) e os dois botões; "Onde você mais erra" lista os três temas com mais erros da página carregada. Filtros são chips de mesma altura (2,5 rem), texto sem quebra. Ações da questão sempre com texto ("Refazer", "Dominei", "Ver no simulado"), nunca ícone solto. Sem borda lateral colorida em cartões ou dados.

### Flashcards: estudo (padrão 2027.1)

- Progresso em tira segmentada (um pedaço por card, cor pela resposta); acima de 40 cards vira barra contínua (`MAX_SEGMENTOS`).
- Atalhos no `deck-execucao`: Espaço vira, 1 Errei, 2 Acertei. Não interceptam campos, diálogos nem o Espaço de um botão focado (que já clica). A dica `<kbd>` só aparece com `(hover: hover) and (pointer: fine)`.
- Fim da rodada: placar com `app-anel-nota` + `corDaNota`; com erros, cartão "Vale revisar" ao lado, botões presos no rodapé; sem erros, um cartão só centralizado.
- A lista de decks (abas Oficiais/Meus decks/Comunidade) ficou como estava, por decisão de produto.

### Materiais (padrão 2027.1)

- Página inicial: um cartão por categoria (`app-material-card`) com o total em número grande, os períodos em pílulas e "Abrir"; uma categoria ocupa a linha toda (`largo`), duas ficam em duas colunas, três ou mais em três. A contagem por período inclui o material geral (sem período), igual ao que o filtro da lista mostra. Abaixo, "Do seu período" com até seis materiais do período do perfil, alternando entre as categorias para nenhuma sumir atrás da maior ("Para começar" sem período cadastrado); com várias categorias, cada cartão ganha o selo da categoria.
- Lista da categoria: períodos em chips (só os que têm material, mais "Todos"), busca em pílula (título e descrição) e grade de `app-material-arquivo-card`.
- `app-material-arquivo-card`: quando o título segue `SIGLA N · Título` ("APG 5 · …", "APG 29-30 · …"), a sigla e o número viram destaque e o resto é o título; fora do padrão, mostra o título inteiro (`partesDoTitulo` em `core/utils/material-titulo.util.ts`).
- Leitura: o PDF ocupa a largura toda, com "← Categoria", contador "N de M" e anterior/próximo dentro da lista filtrada. O arquivo aberto fica na URL (`?arquivo=id`), então o voltar do navegador/celular volta à lista.
