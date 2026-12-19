---
name: videos-boramed
description: Use ao criar, regravar ou alterar um vídeo do BoraMed feito em Remotion — tutorial "Como usar" de um módulo (Simulados, Flashcards, Materiais...), vídeo da landing ou de lançamento — e ao publicar o vídeo no app/LP. Ativa ao mencionar vídeo tutorial, tutorial em vídeo, "Como usar", vídeo do módulo, refazer/atualizar o vídeo, vídeo da LP, Remotion.
---

# Vídeos do BoraMed (Remotion)

Os vídeos são feitos quadro a quadro em React (Remotion) a partir de **capturas reais do app local**, com destaque, cursor, legenda e trilha sintetizada. O que o Guilherme cobra: bonito, sem marcação torta, sem texto escondido, ensinando a usar de verdade. Revise cada quadro que importa antes de dizer que está pronto.

## Onde está cada coisa

| O quê | Onde |
|---|---|
| Projeto Remotion (fora do git) | `~/Documentos/BoraMed-videos` (README.md + **TUTORIAIS.md = regras detalhadas, leia sempre**) |
| Um tutorial | `src/tutoriais/<slug>/` (`App.tsx` = janela do app, `Tutorial<Nome>.tsx` = abertura/capítulos/final, `index.ts` + `Root.tsx` próprios) |
| Peças comuns | `src/lib/` (`Tutorial.tsx`: `Capitulos`, `Foco`, `Teclas`; `Pecas.tsx`: `Janela`, `Cursor`, `Legenda`...) |
| Capturas + caixas medidas | `public/telas/tut-<slug>/` + `rects.json` |
| Roteiro de captura e dados de demonstração | `capturas/<slug>/` (`cap.cjs`, `demo.sql`) |
| Áudio | `audio/tutorial-<slug>.py` → `public/audio/tutorial-<slug>.wav` |
| Renders | `out/tutorial-<slug>-v<N>.mp4` (N = versão do render, só sobe) |
| Publicados no site | `frontend/public/video/tutorial-<slug>-v<P>-{1080.webm,1080.mp4,capa.webp}` |
| Lista de tutoriais no app | `frontend/src/app/shared/components/tutorial-video/tutoriais.ts` |
| Doc | `docs/ui/tutoriais.md` |

Referência de qualidade: `src/tutoriais/simulados/` e `src/tutoriais/flashcards/`.

## 0. Preparar a máquina (sempre)

```bash
~/Documentos/BoraMed-videos/preparar.sh
```

Ele recria o que some no reboot (`/tmp/bmv`, venv do áudio) e diz o que falta subir:
- **Supabase de vídeo**: instância isolada `ProjetoMedVideo` (portas 583xx) no worktree `~/Documentos/BoraMed-video`. Os dados ficam no volume do Docker. Se o volume se perder: `npx supabase start` (aplica migrations + `seed.sql`, que cria a aluna Marina) e depois `PGOPTIONS='-c session_replication_role=replica' PGPASSWORD=postgres psql -h 127.0.0.1 -p 58322 -U postgres -f dados/conteudo.sql` (acervo de conteúdo) e os `capturas/*/demo.sql`.
- **App**: `ng serve` na porta 4290 a partir desse worktree. Atualize-o para a main antes de capturar (`git fetch && git checkout --detach origin/main`), senão o vídeo mostra tela velha.
- Aluna fictícia: Marina Costa, `flashcard-tester@boramed.com` / `Teste123!`.

## 1. Vídeo novo de um módulo

Siga TUTORIAIS.md. Em resumo:
1. Entenda o módulo no código e no app. Monte dados de demonstração plausíveis num `capturas/<slug>/demo.sql` que possa rodar de novo sem duplicar.
2. Roteiro: abertura → 3 ou 4 capítulos → final "Agora é com você." + chamada. Cada passo mostra **onde clicar e o que acontece**. 25 a 60 s.
3. Capturas com Playwright headless 1440×900, DPR 2 (`sessao.cjs`). Toda caixa de destaque vem de `getBoundingClientRect()` medido **no mesmo estado** da captura, salvo em `rects.json`.
4. Composição copiando a estrutura do Simulados. Áudio copiando `audio/tutorial-flashcards.py`; a trilha mestre tem 60 s, então corte com `atrim` + `afade` e normalize com `loudnorm=I=-14`.
5. Revisão (obrigatória): `ENTRY=src/tutoriais/<slug>/index.ts COMP=Tutorial<Nome> node quadros.mjs <quadros>` (até ~6 por chamada) e `python3 folha.py saida.jpg arquivos...`. **Abra as imagens e confira** cada destaque, clique e legenda. Faça também a varredura da faixa de cima (um quadro a cada 0,5 s, `crop=1920:140:0:0`): a pílula de capítulos não pode cobrir o que está em foco.
6. Render (um de cada vez na máquina, sempre com timeout):
   ```bash
   flock /tmp/bmv/render.lock timeout 2400 npx remotion render src/tutoriais/<slug>/index.ts Tutorial<Nome> out/tutorial-<slug>-v1.mp4 --codec=h264 --crf=16 --concurrency=3 --log=error
   ```
7. Extraia ~10 quadros do mp4 final com ffmpeg, monte uma folha e olhe.
8. Registre a composição também em `src/Root.tsx` (o Studio usa esse).

## 2. Alterar um vídeo que já existe

- **Tela do app mudou**: atualize o worktree de vídeo, rode `capturas/<slug>/cap.cjs` de novo e confira se as caixas do `rects.json` e os tempos do `App.tsx` ainda batem com a tela nova.
- **Texto, legenda ou ritmo**: edite `App.tsx` / `Tutorial<Nome>.tsx`. Se a duração mudar, ajuste o áudio (quadros dos sons + corte).
- Renderize como **versão nova** (`out/tutorial-<slug>-v<N+1>.mp4`), revise igual a um vídeo novo e só então publique (passo 3), **subindo a versão publicada**.

## 3. Publicar no app (PR)

1. Versão web, a partir do render revisado:
   ```bash
   ~/Documentos/BoraMed-videos/web.sh <slug> <N-do-render> <repo>/frontend/public/video <P>
   ```
   Gera H.264 (mp4, o que toca de fato em quase todo lugar), AV1 (webm, reserva para navegador sem H.264) e a capa. Mantenha o mp4 antes do webm no `<video>` (caminho testado no iPhone). `P` é a versão publicada.
2. **Cache imutável**: a Vercel guarda `/video/*-v<P>-*` por um ano (`vercel.json`). Nunca sobrescreva um arquivo publicado. Vídeo alterado = `P+1`: suba `versao` em `tutoriais.ts` e apague os arquivos da versão antiga.
3. Tutorial novo: entrada em `TUTORIAIS` (`titulo`, `versao`, `duracao` arredondada, ex. "40 s", "1 min") e `<app-tutorial-video tutorial="<slug>" />` no cabeçalho da página, logo depois do subtítulo. Em página com `app-page-header`, coloque dentro dele (ng-content). Importe o `TutorialVideoComponent`.
4. Teste: `npx ng test --watch=false --include="**/tutorial-video/*.spec.ts"` e, com o app da PR rodando, `node ~/Documentos/BoraMed-videos/testar-modal.cjs /dashboard/<rota>` (desktop + celular: nada baixa antes do clique, toca ao abrir, Esc fecha e pausa, sem erro no console). Rode também `node ~/Documentos/BoraMed-videos/testar-modal-webkit.cjs /dashboard/<rota>`, que usa o WebKit, o motor do Safari, e tem que dizer TOCOU. O Chromium escondeu o travamento do iPhone em 19/12. Para preparar o WebKit, veja o cabeçalho do script.
5. Atualize `docs/ui/tutoriais.md` e o CHANGELOG. Abra a PR e **não faça merge**.

## Regras de conteúdo (não negociáveis)

- Nenhum nome de prova real de faculdade (Integradora, TPI 2025.1, N2 MCM...) nem de instituição. Plataforma independente, sem vínculo com a Afya.
- Nunca mostrar contagem de estudantes por cidade. Sem mascote. Texto de UI com inicial maiúscula.
- Nunca mostrar localhost, token, chave ou dado de aluno real. Mexa só nos dados da Marina e nos de demonstração que você criou.
- Banco de vídeo: nunca `db reset`, `supabase stop`, `truncate` ou apagar dado que você não criou.
- Tutoriais vão sem narração; o som é a trilha com efeitos. O vídeo da LP toca mudo.

## Armadilhas que já custaram caro

- **Memória (15 GB)**: o OOM killer já matou o render e parte da sessão do GNOME. Tudo que é pesado passa pelo `flock /tmp/bmv/render.lock` **com `timeout`**: um render travado segurou o lock e parou a fila por 8 horas.
- **Coordenadas**: captura `fullPage` usa coordenadas de página e viewport rolada usa coordenadas de viewport. Misturar as duas jogou o destaque 100 px para baixo. A barra lateral é fixa: num recorte de página inteira ela aparece deslocada (`marginTop` negativo no Simulados).
- **Movimento reduzido**: esta máquina tem as animações do GNOME desligadas, então o Playwright precisa de `reducedMotion: 'no-preference'`.
- O app guarda dados em memória: depois de mexer no banco, abra uma sessão nova do navegador antes de capturar.
- Vercel Hobby tem 100 GB/mês de tráfego. Cada play inteiro gasta ~5–10 MB, e o vídeo só baixa quando o aluno clica.
- O Remotion é grátis para empresa de até 3 pessoas; acima disso, precisa de licença.

## Entregar para o Guilherme ver

Ele costuma estar no app Orca do celular, que não mostra anexo. Mande link pelo Tailscale (IP da máquina: `tailscale ip -4`):
- Vídeos soltos: `cd ~/Documentos/BoraMed-videos/out && python3 -m http.server 8790 --bind <ip>` → `http://<ip>:8790/`.
- App da PR no celular: precisa de HTTPS (o login usa `crypto.randomUUID`). `ng serve --host 0.0.0.0 --allowed-hosts --ssl --proxy-config <proxy de /rest|auth|storage|functions|realtime/v1 para o Supabase>` com `NG_ALLOWED_HOSTS=<ip>` e `NODE_TLS_REJECT_UNAUTHORIZED=0`, e `supabaseUrl: 'https://<ip>:<porta>'` no `environment.local.ts` (gitignored; restaure depois). Envie o link e as credenciais da Marina, avisando do aviso de certificado.
