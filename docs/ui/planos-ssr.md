# /planos renderizado no servidor

A tela de planos era `RenderMode.Client`: o HTML chegava vazio e nada aparecia
até o JavaScript inteiro baixar e o Supabase responder. No 4G lento (DevTools:
562,5 ms, 1,6 Mbps, CPU 4×, cache desligado, via `tests/layout-shift/proxy-gzip.mjs`):

| | Primeira pintura | Preço visível |
| --- | --- | --- |
| Antes (Client) | ~6,5 s | ~8,0 s |
| Depois (Server) | ~0,9 s | ~0,9 s |

Vídeo: roteiro `tests/screenshots/roteiros/planos-4g.mjs` (parte de aba em
branco, como quem abre o link do WhatsApp/e-mail).

## Como funciona

- `app.routes.server.ts`: `planos` em `RenderMode.Server`, como o dashboard. O
  servidor tem a sessão pelo cookie e roda os guards: logado vê a tela;
  deslogado recebe `302` para `/#planos` (seção de planos da landing).
- `PlanosComponent.ngOnInit`: no servidor, a busca (assinatura + planos) fica
  dentro de `PendingTasks` (senão o SSR zoneless serializa antes da resposta) e
  o resultado vai para o `TransferState` (`planos:tela`). Na hidratação o
  browser usa esse estado: não pisca o esqueleto nem refaz a busca dos planos;
  só a assinatura é recarregada por trás (banner de "pausada").
- Navegação dentro do app (sem SSR) segue o caminho de antes: esqueleto, busca,
  planos.

**Nunca Prerender:** o HTML de build não tem usuário, e o carregamento frio
caía no `/login`.
