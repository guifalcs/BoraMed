# Landing 2027.1

Escopo: `frontend/src/app/(marketing)/landing/`. Reescrita em dezembro de 2026 a partir de um protótipo aprovado seção por seção. Substitui a versão de 11/11/2026 (ato preso "Como funciona", demo de 3 questões, bento, foto do fundador), que saiu inteira.

## Para quem e o que deve acontecer

Estudante de medicina da rede Afya, em boa parte no celular. A página precisa, nesta ordem: dizer o que é, deixar claro para quem é, criar identificação com as dores e só então mostrar o produto. Ação única: **criar conta grátis**.

Posicionamento que não muda: plataforma independente, questões autorais no modelo das avaliações, sem vínculo com a Afya.

## Ordem das seções

| # | Seção (âncora) | Papel no funil | Componente |
| --- | --- | --- | --- |
| 1 | Hero | Promessa: "Saiba onde você perde pontos antes da prova." | `landing-hero` |
| 2 | Números | Prova rápida: 7.000+ questões, 1º ao 8º, nota 0 a 100 | shell |
| 3 | Para quem é (`#para-quem`) | Qualifica: o aluno escolhe o período e vê o que já está pronto para ele | `landing-para-quem` |
| 4 | Dores (`#dores`) | "Se você sofre com…": seis dores, cada uma leva à seção que resolve | shell |
| 5 | Vídeo (`#video`) | "O BoraMed em um minuto.": visão geral da plataforma antes dos detalhes | `landing-video` |
| 6 | Questões (`#questoes`) | O principal: quantas questões e de que tipos | `landing-questoes` |
| 7 | Aurora (`#aurora`) | Correção de discursiva na hora, demonstrada | `landing-aurora` |
| 8 | Gabaritos (`#gabaritos`) | Gabarito extraoficial grátis no dia da prova | shell |
| 9 | Ciclo (`#ciclo`) | Treino → diagnóstico → próximo treino | `landing-ciclo` |
| 10 | Relatos (`#relatos`) | Faixa curta com duas falas de alunos | shell |
| 11 | Planos (`#planos`) | Tabela comparando Grátis, Essencial e Avançado | `landing-planos` |
| 12 | Dúvidas (`#duvidas`) | 13 perguntas, 7 à vista | `landing-duvidas` |
| 13 | Fechamento (`#final`) + rodapé | Última chamada | `landing-final`, shell |

Âncoras antigas que deixaram de existir: `#faq`, `#demo`, `#como-funciona`.

## Números e textos que dependem do produto

Mudou o acervo, o preço ou a cobertura por período? Estes são os lugares:

- **Contagens de questões** (`landing-questoes.component.ts`, faixa de números e SEO no shell): 7.000+ no total; 4.100+ nacionais, 1.700+ por tema, 1.100+ de laboratório, 1.200+ discursivas. Conferido em produção em 16/12/2026 (`questao.status = 'ativa'`): 7.041 / 4.126 / 1.784 / 1.131 / 1.274. As discursivas estão contadas dentro dos três tipos.
- **O que existe por período** (`RECURSOS_POR_PERIODO` em `landing-para-quem.component.ts`): treinos nacionais e Aurora do 1º ao 8º; simulados por tema e de laboratório no 1º e 2º; gabarito extraoficial do 1º ao 12º. Tem teste (`landing-para-quem.component.spec.ts`).
- **Preços** (`PRECOS_LANDING` em `landing-planos.component.ts`): a landing é prerenderizada e não lê a tabela `plano`. Ver "Planos" em `docs/business-rules.md`.
- **Dúvidas** (`landing-dados.ts`): a mesma lista alimenta a seção e o JSON-LD de FAQ.
- **Questões das prévias são do acervo**, todas de SOI I (1º período), para o aluno reconhecer o que estuda. Trocar por outra é editar o componente; o id está no comentário de cada uma:
  - Hero: treino nacional, tema Hemostasia e Coagulação (`0c2d069b`), enunciado e alternativas A–D como no app.
  - Ciclo, cartão "Treinar": tema Ciclo Cardíaco (`e3200e25`), encurtada para caber.
  - Aurora: discursiva de treino nacional sobre hiperventilação e alcalose respiratória (`d2f2dcfa`); os critérios são os cinco pontos-chave do gabarito, encurtados. A resposta digitada e os pontos por critério (+25, +20…) são ilustrativos: o gabarito não tem peso por ponto.
  - A alternativa E do hero e do ciclo foi escrita para a página: no acervo, 3.657 das questões nacionais de múltipla escolha têm quatro alternativas e 121 têm cinco.
  - Temas do diagnóstico e do Caderno de Erros são temas reais de SOI I, com o nome encurtado.
- As duas falas de alunos são relatos reais, os mesmos da landing anterior.

## Como foi construído

- **Shell + seções.** `LandingComponent` monta a página; cada seção com estado é um componente filho. Todos usam `ViewEncapsulation.None` e `display: contents`, então o CSS é um só, sempre debaixo da classe raiz `.lp`.
- **CSS em cinco arquivos**, nesta ordem no `styleUrls` do shell (a ordem importa, o último é o de celular): `landing-hero.css`, `landing-pagina.css`, `landing-aurora-questoes.css`, `landing-secoes.css`, `landing-celular.css`. Cada um fica abaixo de 20 kB (orçamento do build). Animações têm prefixo `lp-`. Em dev, se depois de editar um desses arquivos o topo aparecer encolhido no celular, reinicie o `ng serve`: o navegador ficou com a folha antiga, reaplicada por cima da de celular.
- **Estado em signals**: período, ciclo de preço, plano no celular, dúvidas abertas, tipo ativo na constelação, etapas da demo da Aurora, humor das Bolhas.
- **Movimento por quadro em `LandingVida`** (`landing-vida.service.ts`), fora do Angular: paralaxe de ponteiro (`data-d`) e de rolagem (`data-p`), luzes do fundo, entrada das seções (`.vis`), contador (`data-n`), luz sobre as gravuras, olhos da Bolha e as peças de pixel do hero.
- **Fundo contínuo**: um gradiente único atrás da página inteira (`.lp::before`) mais três luzes que andam com a rolagem. Nenhuma seção tem fundo próprio com borda.
- **Aurora** é a Bolha (`landing-bolha.component.ts`): `parada`, `lendo` e `nota`.

## Fluidez

Regras que saíram da medição de 17/12/2026 (rolagem completa com CPU 4× mais lenta: de 5 para 22 quadros por segundo no desktop, build de produção). Quebrar uma delas trava a entrada das seções:

- **Só `transform`, `translate`, `scale` e `opacity` se animam.** Cor de texto grande, fundo e gradiente repintam a cada quadro. As dores acendem por opacidade; a onda dos botões de período é um véu (`::before`) que muda de opacidade.
- **A luz das gravuras é um filho que se desloca** (`.gravura::after`, `--mx`/`--my` de 0 a 100). Como gradiente no fundo da própria gravura, cada quadro repintava a máscara inteira.
- **As peças de pixel do hero** acendem as células num bitmap de 1 pixel por célula e carimbam os pontos com um padrão: duas chamadas de desenho por quadro, não uma por ponto (eram ~10 mil).
- **Quem o JS move a cada quadro tem camada própria** (`will-change` em `[data-p]`, `[data-d]`, luzes); quem espera para entrar em cena também, só até entrar.
- **Seção fora da tela não anima:** `LandingVida` põe a classe `fora`, que pausa as animações em laço.
- **Medir antes de escrever** no mesmo quadro (`rola` e `lanterna` leem todas as caixas e só depois mexem no estilo).
- O nome gigante do rodapé repinta quando a luz muda: só acompanha o cursor, não passeia sozinho.

Cuidado com nome de classe: o Tailwind do app também vale aqui. `ring` desenhava um contorno quadrado no anel do diagnóstico (hoje `aro`).

## Carga no celular

Regras que saíram da medição de 17/12/2026 (celular lento simulado: CPU 4× mais lenta, 4G lento, build de produção). Os números estão no CHANGELOG.

- **Seção longe da tela não é montada** (`content-visibility: auto` em cada `section` do `main`, em `landing-pagina.css`). O navegador pula estilo, layout e pintura dela e só baixa a gravura quando ela chega perto. Antes, a página inteira (1.300 elementos) era recalculada a cada pedaço de HTML e a cada fonte que chegava, e as sete gravuras baixavam junto com as fontes.
  - A altura reservada é um palpite (`contain-intrinsic-size`, um valor para desktop e outro para celular). Seção nova muito mais alta ou mais baixa que a média pede o próprio valor, senão a barra de rolagem pula.
  - **Não medir o que está longe.** `getBoundingClientRect`, `offsetTop` e parecidos, chamados em elemento de seção não montada, obrigam o navegador a montá-la na hora. `LandingVida.paralaxe` só mede quem um `IntersectionObserver` disse que está perto; os olhos da Aurora pulam seção com a classe `fora`; as linhas da constelação de questões são medidas quando a seção se aproxima.
  - **Âncora monta tudo antes de rolar** (classe `inteira` no clique, `:has(:target)` quando o `#id` vem na URL). Com alturas de palpite a rolagem cairia fora do destino.
  - A seção passa a recortar o que sai dela por cima ou por baixo. Só a gravura dos gabaritos saía (a paralaxe a leva até uns 60 px além da borda em tela alta e estreita): a caixa dessa seção desce 96 px por baixo da seguinte, com margem negativa para nada mudar de lugar. Figura nova que atravesse duas seções precisa da mesma folga, ou morar fora delas.
  - No Safari isso também tirou uma faixa azul de 32 px que aparecia entre a chamada final e o rodapé (margem que vazava da seção; o Chrome não mostrava).
  - O Safari monta as seções sob demanda como o Chrome, mas baixa as gravuras todas de início: lá o ganho é só de layout e pintura.
- **Visitante sem sessão não baixa o cliente do Supabase.** A hero só ganhava vida depois de ele baixar, para descobrir que não havia sessão. Agora basta olhar o cookie: ver [auth-root-routing.md](../auth-root-routing.md).
- **O painel não é pré-carregado aqui** (`SelectivePreloadingStrategy`): só para quem tem sessão ou está no login ou no cadastro.
- **O Sentry liga depois da carga**, com o navegador ocioso (`main.ts`). Um erro antes disso liga na hora.
- **A Inter não baixa na landing:** o `body` troca de fonte pela classe `na-landing`, posta já no servidor. Nenhum texto daqui usa Inter, mas a caixa de linha vazia do `app-root` bastava para o navegador pedi-la.

Para medir de novo: build de produção, `tests/layout-shift/proxy-gzip.mjs` na frente (o servidor local não comprime) e Lighthouse no modo celular. A nota varia uns 10 pontos entre rodadas na mesma máquina: comparar sempre a mediana de várias, intercalando antes e depois.

## Imagens

Em `frontend/public/landing-page/`, as gravuras de CSS (`mascara-*.webp`) são máscaras alfa de 16 níveis, pintadas com a cor do CSS. Navegadores sem `mask` ocultam essas gravuras pela regra `@supports` de `landing-celular.css`.

O canvas do hero lê `gravura-coracao-190.webp` e `gravura-cerebro-190.webp` em tons de cinza, na resolução da grade de 190 × 190. As duas juntas ocupam 15 kB. Os logos têm versões menores para a largura de exibição e originais para telas de maior densidade. Veja como [gerar os arquivos e medir o carregamento](performance.md).

**Nunca usar `mask-mode: luminance`.** A primeira versão usava (gravura em tons de cinza, arquivo menor) e a arte dos gabaritos virou um quadrado lilás no iPhone: no Safari do iOS a máscara de luminância deixa de valer quando a imagem passa de 512×512 px de tela, e o elemento aparece inteiro na cor de fundo ([bug 282530 do WebKit](https://bugs.webkit.org/show_bug.cgi?id=282530), aberto). Chrome, Firefox e o WebKit de teste do Playwright não reproduzem. Para converter uma gravura nova: alfa = luminância, RGB branco, WebP sem perdas.

Pixel só no coração e no cérebro do hero (`canvas[data-peca]`), que leem a mesma máscara.

A marca da Afya no título de "Para quem é" é o vetor oficial (só a palavra "Afya"), embutido no template em branco: o magenta original (`#d31c5b`) não tem contraste no fundo roxo. A frase "Plataforma independente, sem vínculo com a Afya" fica logo abaixo e não pode sair dali.

## Vídeo

O vídeo de apresentação (60 s, sem som) fica em `frontend/public/video/` e é servido como arquivo estático pela CDN da Vercel, dentro do plano gratuito (Hobby), que inclui 100 GB de tráfego por mês. Ao passar do limite, a Vercel não cobra, mas pode pausar o projeto inteiro até o mês virar. Por isso o vídeo não baixa nada antes da hora:

- A capa (`landing-v1-capa.webp`, 78 kB) entra só quando a seção chega a uma tela de distância.
- O vídeo (`preload="none"`) só baixa quando começa a tocar: sozinho e mudo quando 40% dele aparece, ou no clique. Fora da tela, pausa.
- Com "reduzir movimento" ou economia de dados ligada, não toca sozinho: fica a capa com o play grande.
- Quem pausa no botão (WCAG 2.2.2) não tem o vídeo retomado sozinho.

| Arquivo | Quem recebe | Tamanho |
| --- | --- | --- |
| `landing-v1-1080.webm` (AV1) | Tela a partir de 768px com AV1 | 11,7 MB |
| `landing-v1-1080.mp4` (H.264) | Tela a partir de 768px sem AV1 (Safari no Mac sem chip M3) | 15,3 MB |
| `landing-v1-720.webm` (AV1) | Celular com AV1 (Android) | 4,1 MB |
| `landing-v1-720.mp4` (H.264) | Celular sem AV1 (a maioria dos iPhones) | 7,3 MB |

Os arquivos têm cache de um ano (`immutable`, regra em `vercel.json`). Para trocar o vídeo, use um nome novo (`landing-v2-*`) e não sobrescreva o arquivo, senão quem já visitou continua vendo o antigo. O projeto do vídeo (Remotion) fica fora do repositório, em `~/Documentos/BoraMed-videos`.

## Fontes

Gabarito (títulos) e Hanken Grotesk (texto), só na landing; o app continua em Inter. As duas têm fontes de reserva calibradas no `index.html` para o texto não pular quando a web font chega: ver "Fontes" em [layout-shift.md](layout-shift.md).

## Movimento reduzido

Com "reduzir movimento" a página chega pronta: sem paralaxe, sem entradas, vídeo parado na capa com o play, constelação parada no primeiro tipo, demo da Aurora já no resultado (sem "Ver de novo"), cartões do ciclo preenchidos, relógio parado.

A máquina de dev reporta "reduzir movimento" (animações do GNOME desligadas). Para ver o movimento: `http://localhost:4200/?motion=full`. Só existe em modo de desenvolvimento.

## Evidência e reprodução

```bash
cd frontend
ng serve
node tests/screenshots/landing-rolagem.mjs   # vídeo da rolagem + um quadro por seção
```

Saída local, ignorada pelo Git: `frontend/tests/screenshots/out/landing/`.

Verificado em 17/12/2026, em Chromium headless a 1440×900 e 390×844:

- Altura de cada seção igual à do protótipo aprovado, sem rolagem horizontal e sem erro de console.
- Interações: seletor de período (e a escolha lembrada ao recarregar), dores levando às seções, constelação (troca sozinha, para quando o visitante escolhe), demo da Aurora até a nota e "Ver de novo", relógio e alternativas do ciclo, ciclo de preço, abas de plano no celular, dúvidas (abrir, "ver mais", foco), Bolhas do fechamento.
- Movimento reduzido: página completa e parada.
- HTML do servidor já traz título, preços, as 13 dúvidas e o JSON-LD.
- Troca de fonte com as web fonts atrasadas 1,5 s: CLS 0,001 no desktop e no celular (build de produção com SSR).
- Build de produção servido com SSR: mesmas alturas, folhas de estilo na ordem certa. 1.016 testes unitários e os dois E2E da seção de planos.

Não verificado: fluidez com placa de vídeo de verdade (o Chromium de teste desenha por software; o que foi medido é o trabalho por quadro), Safari em iPhone real, Android real (a reserva em Roboto saiu de métricas, não de medição), fluidez em aparelho modesto, LCP e CLS em produção.
