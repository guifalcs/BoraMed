# Tutoriais em vídeo ("Como usar")

Cada módulo da área logada tem um vídeo curto, de 30 s a 1 min, que ensina a usar a página: onde clicar e o que acontece. Os vídeos são feitos em Remotion a partir de capturas reais do app, com uma aluna fictícia e dados de demonstração. Não têm narração, só trilha e efeitos.

## Na interface

- **Link:** "▶ Como usar · duração" fica logo abaixo do subtítulo da página. É o componente `app-tutorial-video` (`shared/components/tutorial-video/`).
  - O visual é uma pílula de contorno fino, com o texto na cor secundária, e só o play na cor da marca. É discreto e continua visível no celular, onde algumas páginas escondem o subtítulo.
  - Em página com `app-page-header`, o link entra pelo `ng-content` do cabeçalho.
- **Modal:** o clique abre um `<dialog>` nativo com o vídeo já tocando. No celular o modal vira uma folha que sobe de baixo.
  - Fecha pelo X, pelo Esc ou tocando fora. Ao fechar, o vídeo pausa e o foco volta para o link.
  - O título do modal é "Como usar <módulo>", com a duração acima.
- **Carregamento:** nada baixa antes do clique (`preload="none"`; a capa só entra ao abrir).
  - O H.264 (mp4) vem primeiro e é o que todo navegador comum toca. O AV1 (webm) fica de reserva para quem não tem H.264, como o Chromium ou o Firefox de algumas distros Linux.
  - O `<video>` nasce com `preload="none"` e passa para `auto` no clique, antes do `play()`. Sem essa troca, o Safari (iPhone e Mac) fica em "tocando" em 00:00 sem baixar nada. O WebKit só escolhe a fonte no `play()`, suspende o carregamento por causa do `none` e esquece o pedido de tocar. O problema só acontece com vídeo criado por JavaScript, como o Angular cria; vídeo escrito direto no HTML toca.
  - Teste sempre no WebKit (`BoraMed-videos/testar-modal-webkit.cjs`), não só no Chromium. O Chromium do Playwright tocava normalmente e escondeu esse defeito.
  - O `play()` é chamado dentro do clique, então o vídeo toca com som.
- **Gabaritos:** o link fica no banner azul, ao lado do contador de visualizações (variante `class="tv--escuro"`). Só aparece dentro do app, não na página pública.

## Onde aparece

<!-- tabela gerada a partir de frontend/public/video -->
| Página | Rota | `tutorial` | Duração | AV1 (webm) | H.264 (mp4) |
|---|---|---|---|---|---|
| Simulados | `/dashboard/simulados` | `simulados` | 1 min | 8,0 MB | 10,9 MB |
| Flashcards | `/dashboard/flashcards` | `flashcards` | 50 s | 5,0 MB | 7,8 MB |
| Treinos nacionais | `/dashboard/simulados/rede-afya` | `treinos` | 40 s | 4,2 MB | 6,1 MB |
| Materiais | `/dashboard/materiais` | `materiais` | 40 s | 6,4 MB | 7,8 MB |
| Minhas notas | `/dashboard/notas` | `notas` | 30 s | 2,5 MB | 4,3 MB |
| Histórico | `/dashboard/historico` | `historico` | 35 s | 4,6 MB | 6,6 MB |
| Gabaritos | `/dashboard/gabaritos` | `gabaritos` | 40 s | 4,4 MB | 7,0 MB |
| Caderno de Erros | `/dashboard/caderno-de-erros` | `caderno-erros` | 40 s | 5,1 MB | 7,0 MB |
| Conecte sua IA | `/dashboard/conectar-ia` | `ia` | 30 s | 3,0 MB | 4,8 MB |
| Competitivo | `/dashboard/competitivo` | `competitivo` | 45 s | 5,5 MB | 7,8 MB |

## Arquivos, versão e cache

- **Arquivos:** ficam em `frontend/public/video/tutorial-<id>-v<versao>-{1080.webm,1080.mp4,capa.webp}`. A lista (título, versão, duração) está em `tutoriais.ts`; módulo fora dela não mostra o link.
- **Cache:** o `vercel.json` serve `/video/*-v<n>-*` com cache de um ano (`immutable`). Por isso um vídeo alterado sempre ganha versão nova: suba `versao` em `tutoriais.ts`, publique os arquivos com o número novo e apague os antigos. Nunca sobrescreva um arquivo publicado.
- **Tráfego:** a Vercel do projeto é o plano Hobby, com 100 GB por mês. Um play completo baixa de 2,5 a 11 MB, e o vídeo só baixa quando o aluno clica.

## Como fazer ou alterar um vídeo

Siga a skill `videos-boramed` (`.claude/skills/videos-boramed/SKILL.md`). O projeto Remotion fica fora deste repositório, em `~/Documentos/BoraMed-videos`, junto com os roteiros de captura e os dados de demonstração de cada vídeo.

Os vídeos seguem as regras de conteúdo do produto:
- Nenhum nome de prova real de faculdade nem de instituição.
- Nenhuma contagem de estudantes por cidade.
- Nenhum endereço local, token ou dado de aluno real.
