# Rodada remove-animations (UI 2027.1)

Depois das rodadas que acrescentaram movimento, cada animação da área do aluno
passou pelo crivo da skill `remove-animations` (teclado? alta frequência? dado
funcional? tem propósito?). Roteiro: `frontend/tests/screenshots/roteiros/rm-*.mjs`.

## Passo 1: laços decorativos e dados redesenhados

| Onde | Era | Veredito | Por quê |
| --- | --- | --- | --- |
| `greeting-hero.component.css` | Gradiente do topo do início andando em laço (8s, infinito) | Removido; parado no quadro inicial | Decoração em laço num bloco visto todo dia |
| `styles.css` `.animate-shimmer-bar` (cards de números do caderno de erros, barra da nota do resultado) | Brilho correndo em laço (2,5s, infinito) | Removido; a classe ficou pelo posicionamento | Laço em elemento que fica na tela |
| `inicio.component.css` anel de nível/acerto/nota | Redesenho do zero (1s) na 1ª visita da sessão | Removido; fica a transição para mudança real de valor | Dado funcional |
| `inicio.component.css` barras de evolução das notas | Crescem do zero em cascata (0,7s + 70ms por barra) | Removido | Dado funcional |
| `styles.css` | `gradient-shift`, `count-pop`, `breathe-glow`, `float-slow`, `text-shimmer` | Removidos | Zero usos |

Ficaram (com propósito):

- Entrada em cascata do resultado do simulado (`animate-rise-in`/`animate-bar-reveal`): momento raro.
- Entrada dos blocos do início (`bento-rise`, 320ms): só na 1ª visita da sessão.
- Brilho da conquista lendária no perfil: recompensa rara.
- Prova e alternativas: só cor e afundar no toque; nada a tirar.
- Esqueletos e giradores de carregamento.

## Passo 2: barra de carregamento do topo

`app.component.css` `.nav-progress` aparecia em toda navegação e ficava 6–50ms
na rede local: um lampejo de 1–3 quadros que lê como falha (a skill corta
indicador de carregamento em operação de menos de 300ms). Agora ela nasce
invisível (`@starting-style`) e só esmaece para visível depois de 200ms
(`transition-delay`); se o carregamento acabar antes, nunca aparece. Na rede
lenta ela continua aparecendo. Só CSS, sem timer.
