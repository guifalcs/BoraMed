# Layout shift

Conteúdo que pula sozinho enquanto a página carrega (fonte trocando, dado
chegando, bloco aparecendo em cima de um botão). Esta página registra como
medimos, o que já foi corrigido e as regras para não reintroduzir.

## Como medir

O pulo só aparece em conexão lenta e cache frio — na máquina de dev, com tudo
em cache, a página monta de uma vez. Por isso a medição usa:

- `tests/layout-shift/build-local.sh /tmp/shift-dist/<rotulo>`: build de
  **produção** (mesmo CSS crítico embutido do deploy) apontando para o Supabase
  local. Troca o `environment.prod.ts` só durante o build e restaura sempre.
- `PORT=4322 node /tmp/shift-dist/<rotulo>/server/server.mjs`: serve com SSR.
- `node tests/layout-shift/medir.mjs <rotulo> http://localhost:4322 [filtro]`:
  abre cada rota a 390px (celular, toque, CPU 4×) e 1440px, em Slow 4G sem
  cache, grava vídeo com cada pulo contornado em vermelho e escreve
  `tests/layout-shift/out/<rotulo>/report.md` (CLS no padrão do Chrome +
  elementos que se moveram, antes → depois). Rotas logadas usam a sessão em
  `/tmp/layout-shift-auth.json` (conta de teste do seed local, fora do repo);
  `TENTATIVA=<provaId>/tentativa/<id>` inclui a tela de resultado.

Compare sempre dois builds feitos pelo mesmo script: um build `development`
não tem o CSS crítico e esconde (ou cria) pulos que a produção tem.

**Comprima como a produção.** O servidor SSR local manda HTML sem compressão
(110KB numa tela logada, ~19KB em gzip). No 4G lento simulado, o HTML cru
chega aos pedaços e o navegador pinta páginas pela metade, gerando pulos que
a Vercel (que comprime) quase não tem. Meça através do proxy:
`node tests/layout-shift/proxy-gzip.mjs http://localhost:4322 4323` e use
`http://localhost:4323` no medidor.

## Fontes

Hanken Grotesk, Gabarito e Inter são servidas pelo próprio
site em WOFF2 variável, com o subconjunto latino e `font-display: swap`.
Até chegarem, o texto aparece numa fonte do sistema. Se
essa fonte tem outra largura, a quebra de linha muda quando a web font chega
e tudo abaixo pula — era o maior pulo da landing (título de 4 para 3 linhas)
e o do cabeçalho do Competitivo (o botão "Fazer simulado" caía para a linha
de baixo).

A correção são **fontes de reserva com as medidas da web font**
(`@font-face` com `size-adjust` e `ascent/descent/line-gap-override`), no
`<style>` do `src/index.html`:

- `"Inter Fallback"` / `"Bricolage Fallback"` usam Arial (iPhone, Mac,
  Windows); `"... Fallback R"` usam Roboto (Android não tem Arial).
- Um `size-adjust` por faixa de peso: a Inter alarga mais que a Arial Bold
  conforme engrossa (600, 700 e 800 têm valores diferentes).
- As pilhas viraram `Inter, "Inter Fallback", "Inter Fallback R", "Segoe UI",
  sans-serif` (`styles.css`, `brand-panel`).
- **Landing 2027.1 (17/12/2026):** a landing trocou Bricolage por Gabarito
  (títulos) e Inter por Hanken Grotesk (texto). A Bricolage e suas reservas
  saíram do `index.html`; entraram `"Hanken Fallback"` e `"Gabarito
  Fallback"` (e as `R`), usadas em `--ft`/`--fd` de `landing-hero.css`. A
  Hanken regular tem praticamente a largura da Arial (100%); em negrito,
  94%. Com as web fonts atrasadas 1,5 s, CLS 0,001 no desktop e no celular.

**Por que no `index.html` e não no `styles.css`:** o build embute só o CSS
crítico no HTML e carrega o resto depois; esse corte descarta `@font-face`.
Com as faces no `styles.css`, a família de reserva só passava a existir
quando a folha completa chegava — depois do primeiro texto, que já tinha sido
desenhado na sans-serif genérica.

**Calibrar:** `node tests/layout-shift/calibrar-fontes.mjs http://localhost:4322/`
mede o texto real da landing nas duas fontes; cada peso deve dar ~99–101%.
Ao trocar de fonte ou de pesos, refaça: `size-adjust novo = atual / razão`.
O script mede a 32px porque em tamanhos pequenos o Chrome headless do Linux
arredonda a largura dos glifos e a razão oscila ±5%. Roboto não está
instalada na máquina de dev: os valores `R` saíram das métricas dos arquivos.

### Larguras em `ch`

`max-width: 12ch` depende da fonte carregada (1ch = largura do "0"), então a
caixa do título mudava de largura na troca, mesmo com a reserva ajustada. Na
landing, as larguras em `ch` viraram `em` equivalentes (Bricolage: 1ch =
0,59em; Inter 400: 1ch = 0,63em). **Regra:** não usar `ch` para largura de
bloco de texto com web font; use `em` ou `rem`.

### O que ficou de fora

- Não trocamos o CSS crítico embutido por folha bloqueante: segurava o pulo,
  mas atrasava a primeira pintura em ~700ms em Slow 4G (landing de 1,5s para
  2,2s). Esconder o pulo atrasando a página não é correção.
- Self-hosting das fontes (e `preload`) encurtaria o período de reserva, mas
  não é necessário para o pulo sumir.

## HTML que chega aos pedaços

O SSR manda o HTML em partes e, no 4G lento, o navegador pinta antes de o
documento terminar de chegar. Qualquer layout que dependa de irmãos que ainda
não chegaram se rearruma quando eles aparecem.

> Medido depois com o proxy de compressão: com o HTML em gzip, a barra e o
> rodapé da sidebar chegam inteiros no primeiro quadro, inclusive no build
> anterior à correção. Em produção esses pulos são bem mais raros do que o
> servidor local sugeria. A correção da barra fica (é inofensiva e aumentou a
> área de toque); os casos abaixo de login e botão de suporte, vistos só sem
> compressão, não foram mexidos.

- **Barra de baixo (celular):** usava `justify-content: space-around`; com só
  4 dos 5 itens recebidos, os 4 se espalhavam e depois se espremiam. Virou grade
  com o número de colunas no próprio `<nav>` (`[style.--itens]`, que chega na
  tag de abertura, antes dos itens). De quebra, cada item ocupa a coluna
  inteira (área de toque maior) e "Início" fica no centro exato.
  **Regra:** em barras e listas horizontais de itens fixos, prefira colunas
  definidas no contêiner a `space-around`/`space-between`.
- **Rodapé da sidebar (desktop), não corrigido:** por ~1 quadro aparece só o
  sino e o bloco sobe quando o avatar chega (está ancorado embaixo com
  `margin-top: auto`). Corrigir exigiria inverter a ordem visual em relação ao
  HTML (`column-reverse`), o que quebra a ordem de leitura e de Tab. Efeito:
  CLS 0,001 por ~25ms.

## Dados que chegam depois

Toda área que depende de dados do Supabase precisa ocupar, enquanto carrega,
o espaço que vai ocupar pronta. Texto "Carregando…" de uma linha ou nada
renderizado fazem tudo abaixo (ou ao lado) pular quando os dados chegam.

- **Planos (`/planos`):** "Carregando planos…" (~200px) virou esqueleto do
  toggle + dois cards nas alturas medidas (Avançado 611/539px, Essencial
  743/651px abaixo/acima de `lg`). O rodapé descia ~1.400px no celular.
  Desde 17/12/2026 a tela é SSR com os planos no HTML (ver
  `docs/ui/planos-ssr.md`); o esqueleto só aparece em navegação dentro do app.
- **Início:** o card do desafio só existia depois dos dados e, no desktop,
  empurrava os 4 cards seguintes uma coluna. Agora há um card reservado
  (`carregado()` falso) na mesma posição da grade. A "Evolução das notas"
  mostrava o estado vazio ("Sua evolução aparece aqui") até as notas chegarem
  e crescia 12px; agora reserva a linha do subtítulo e a área do gráfico.
- **Assinatura:** "Carregando…" virou card reservado (321/301px) na altura do
  card pronto.
- **Competitivo:** "Sua posição" chegava depois da lista do ranking e
  empurrava tudo ~130px; enquanto carrega, renderiza o mesmo bloco com texto
  invisível (altura idêntica por construção).
- **Caderno de erros:** o esqueleto dos KPIs tinha 112px e os cards prontos
  120px (celular) / 139px (≥768px).

**Regra:** esqueleto com a altura do conteúdo pronto. Quando a altura é fixa
por construção (mesmo bloco, texto invisível), prefira isso a número mágico;
quando for número medido, deixe comentado de onde veio.

### O que não dá para prever

- **Competitivo:** a altura do desafio depende do tamanho da questão e a do
  ranking, de quantos participantes há. Os esqueletos existentes ficam como
  aproximação; o painel do ranking ainda se ajusta quando os dados chegam.
- **Gabaritos (desktop):** o Chrome registra um pulo de ~0,02 do aviso
  extraoficial (fora da tela) ~12s após abrir, mas nenhum quadro do vídeo
  nem a varredura quadro a quadro do DOM mostram movimento. Tratado como
  artefato de medição.

## Pulos menores

- **Perfil (celular):** a coluna de campos era centralizada e com a largura do
  próprio conteúdo, então mudava ~12px quando a Inter chegava. Agora ocupa a
  largura do card (`align-self: stretch`), o que também deixou os campos mais
  largos e alinhados ao título "Dados Pessoais".
- **Login (desktop), sem mudança:** o painel da marca usa `space-between`;
  sem compressão, o rodapé "BoraMed é uma plataforma independente" chegava
  depois e o bloco subia 140px. O login pré-renderizado tem ~9,6KB em gzip e
  chega inteiro; com o proxy, o pulo só aparece por causa da compressão em
  partes do próprio proxy.
- **Botão de suporte, sem mudança:** crescia por HTML parcial; com compressão
  fica estável.

## Resultado por passo

| Passo | Tela | CLS antes | CLS depois |
| --- | --- | --- | --- |
| 1 — fontes | landing celular | 0,104 | 0,000 |
| 1 — fontes | landing desktop | 0,099 | 0,000 |
| 1 — fontes | competitivo celular | 0,201 | 0,058 |
| 1 — fontes | perfil celular | 0,013 | 0,007 |
| 2 — barra de baixo | todas as telas logadas, celular | itens se rearrumavam | só o item ainda chegando cresce no lugar |
| 3 — dados | planos celular | 0,274 | 0,000 |
| 3 — dados | início desktop | 0,203 | 0,001 |
| 3 — dados | assinatura celular | 0,144 | 0,001 |
| 3 — dados | competitivo celular | 0,201 | 0,020 |
| 3 — dados | competitivo desktop | 0,045 | 0,005 |
| 3 — dados | caderno de erros desktop | 0,014 | 0,004 |
| 4 — menores | perfil celular (com gzip) | 0,013 | 0,000 |
