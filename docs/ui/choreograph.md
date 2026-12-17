# Rodada choreograph (UI 2027.1)

Ordem e ritmo do que entra junto (skill `choreograph`). Roteiros em
`frontend/tests/screenshots/roteiros/co-*.mjs`.

## Passo 1: tela de resultado do simulado

Antes: os 4 blocos subiam iguais (8px, 400ms, um a cada 60ms, como um
metrônomo); a barra da nota esperava 250ms e levava 700ms (terminava em
~950ms); o aviso de questões anuladas surgia parado antes dos blocos de cima.

| Elemento | Papel | Começa | Duração | Movimento | Relação |
| --- | --- | --- | --- | --- | --- |
| Card da nota | Protagonista | 0ms | 450ms | esmaece + sobe 12px | — |
| Barra da nota | Efeito da nota | 150ms | 550ms | revela da esquerda | Começa quando o card assenta |
| Acertos/tempo | Apoio | 90ms | 380ms | esmaece + sobe 6px | Sobrepõe a nota |
| Aviso de anuladas | Decoração | 90ms | 300ms | só esmaece | Junto com acertos/tempo |
| Desempenho por tema | Apoio | 150ms | 380ms | esmaece + sobe 4px | Sobrepõe |
| Próximos passos | Apoio | 190ms | 300ms | só esmaece | Sobrepõe |

Intervalos encurtando (90 → 60 → 40ms) e deslocamento diminuindo por
importância. Tudo assenta em ~700ms (antes ~950ms). Botões clicáveis desde o
primeiro quadro. Movimento reduzido: sem atrasos, tudo junto
(`styles.css`, `.animate-rise-in` com `--atraso`/`--sobe`/`--dur`).

## Passo 2: entrada dos blocos do início

Antes: 13 blocos subiam iguais (8px, 320ms), um a cada 30ms até 290ms,
inclusive os que estão abaixo da dobra no celular. Só na 1ª visita da sessão
(continua assim).

| Elemento | Papel | Começa | Duração | Movimento | Relação |
| --- | --- | --- | --- | --- | --- |
| Saudação | Protagonista | 0ms | 380ms | esmaece + sobe 12px | — |
| Aviso "continuar simulado" | Apoio | 0ms | 300ms | só esmaece | Junto com a saudação |
| Seu progresso | Apoio | 70ms | 340ms | esmaece + sobe 6px | Sobrepõe |
| Evolução das notas | Apoio | 120ms | 300ms | esmaece + sobe 4px | Sobrepõe |
| Demais blocos | Decoração | 150ms | 300ms | só esmaece | Todos juntos |

Tudo assenta em 450ms (antes 610ms). Movimento reduzido: sem atrasos
(`inicio.component.css`, `--d`/`--sobe`/`--dur` por bloco).
