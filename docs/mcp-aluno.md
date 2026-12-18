# Conecte sua IA (MCP do aluno)

O aluno do plano **Avançado** conecta o ChatGPT, o Claude ou outra IA compatível ao BoraMed e, por conversa, consulta o próprio desempenho, gera simulados, revisa tentativas e cria flashcards. Na interface a palavra "MCP" não aparece (só dentro do pedido copiável, que a IA precisa ler).

- Tela: `/dashboard/conectar-ia` (`(dashboard)/conectar-ia`) e cartão na sidebar. Mostra o pedido para copiar, o uso do dia e as conexões ativas, com revogação.
- Endpoint público: `https://www.boramedoficial.com.br/ia`, um rewrite da Vercel (`vercel.json`, incluindo `/.well-known/oauth-protected-resource/ia`) para `https://gakvktwtdunljojghpff.supabase.co/functions/v1/boramed-mcp-aluno`, que continua funcionando direto. O secret `MCP_ALUNO_URL_PUBLICA=https://www.boramedoficial.com.br/ia` faz a metadata OAuth anunciar o endereço público; sem ele (local) vale o padrão da biblioteca. (MCP Streamable HTTP + OAuth 2.1 com PKCE pelo Supabase Auth, o mesmo servidor OAuth do `docs/mcp-conteudo.md`).
- Consentimento: `/oauth/consent`, a mesma página do MCP de conteúdo. Para o aluno ela mostra o texto "A IA poderá consultar seu desempenho e suas notas, gerar simulados, revisar os simulados que você finalizou e criar flashcards na sua conta. Esses dados vão para a IA que você escolheu."

## Como a IA aprende a conectar

Os menus do ChatGPT e do Claude mudam com frequência, então a tela não traz tutorial com capturas. Ela entrega um **pedido copiável** ("Copiar pedido" ou só "Copiar só o endereço"): a própria IA lê, confere a central de ajuda oficial dela e guia o aluno passo a passo até o `/oauth/consent`.

## Ferramentas e pesos

Cada chamada consome pontos da cota diária. Limite: **200 pontos por dia por aluno**, renovado à meia-noite de Brasília (`mcp_aluno_limite_diario()`).

**Ferramenta que falha não gasta ponto.** Antes de executar, a função só lê `mcp_aluno_uso_hoje()` e confere se o peso cabe; roda a ferramenta; só em caso de sucesso debita com `mcp_aluno_autorizar(peso)`. Não existe RPC de estorno chamável pelo cliente (seria abusável). Consequência aceita: uma corrida exatamente no limite pode deixar passar 1 chamada acima do teto (o resultado é devolvido mesmo assim). Upgrade, se virar problema: débito e execução numa RPC só.

| Ferramenta | Peso | O que faz |
|---|---|---|
| `boramed_quickstart` | 0 | Orientações de uso para a IA |
| `meu_desempenho` | 1 | Taxa de acerto, tema mais fraco, desempenho por tema, resumo do caderno de erros |
| `listar_temas` | 1 | Temas e contagem de questões (nunca as questões) |
| `listar_minhas_tentativas` | 1 | Tentativas finalizadas com nota e `tentativa_id` |
| `minhas_notas` | 1 | Notas lançadas em Minhas notas e o regulamento do período |
| `gabaritos_publicados` | 1 | Lista os gabaritos extraoficiais que **já são públicos** no site (com `slug`, traz o gabarito completo e conta a visualização como a página pública, best-effort) |
| `gerar_simulado` | 5 | Monta o simulado no servidor e devolve o link; a IA não recebe as questões |
| `revisar_tentativa` | 5 | Revisa UMA tentativa finalizada, até 40 questões por chamada |
| `criar_deck_flashcards` | 5 | Cria deck privado só de texto (1 a 200 cards) |

Fonte dos pesos: `PESOS` em `supabase/functions/boramed-mcp-aluno/cota.ts`.

## Regras de acesso (gate)

A Edge Function valida, nesta ordem: sessão válida, conta não banida, flag do servidor, plano Avançado (decisão pura em `decidirAcesso`, `cota.ts`). O banco repete banimento e plano a cada débito, dentro de `mcp_aluno_autorizar(p_peso)`, e também em `mcp_revisar_tentativa` (a RPC é chamável direto pelo PostgREST). A **cota** só vale pelo caminho da Edge Function: as RPCs que o aluno já chama pelo app (`gerar_simulado_personalizado`, `flashcards_criar_deck`) continuam com as regras de plano delas, sem cota do MCP.

- **Avançado apenas.** `nivel_acesso()` conta admin/super_admin como Avançado.
- **Banido nunca** (P0009).
- **Limite diário estourado**: P0030, sem debitar; o teto vai no `detail` do erro para a mensagem ao aluno.
- **Revisão de tentativa só de visualização** (`modo = 'visualizar'`): P0031.
- **Gabarito só por revisão da própria tentativa finalizada** (`mcp_revisar_tentativa`): nunca de questão avulsa nem de tentativa em andamento. Isso protege o gabarito de quem está resolvendo a prova.
- **O consentimento é só de interface**: a tela `/oauth/consent` filtra quem pode autorizar, mas quem realmente barra é a Edge Function (banimento, flag, plano) e o banco. Quem burlar a tela continua sem acesso.
- Na tela de consentimento: o admin do MCP editorial (e-mail autorizado + papel admin) mantém o fluxo antigo; os demais passam por banimento, plano Avançado e flag (`decidirConsentimento` em `oauth-consent.component.ts`). A página não sabe qual recurso está sendo autorizado: o MCP de conteúdo recusa não-admin do lado do servidor.

## Flag de abertura

Duas chaves independentes; ambas desligadas = só admin. **Abertas aos alunos Avançado em 18/12/2026** (secret `MCP_ALUNO_ABERTO=true` e `mcpAluno: true` em `environment.prod.ts`).

| Onde | Chave | Efeito |
|---|---|---|
| Front | `environment.mcpAluno` (`environment.ts`, `environment.prod.ts`, `environment.local.ts`); o endereço colado na IA vem de `environment.mcpAlunoUrl` | Item de menu, cartão da sidebar, rota `/dashboard/conectar-ia` (`mcpAlunoGuard`), item "Conecte sua IA" em `/planos` e na tabela da landing |
| Servidor | secret `MCP_ALUNO_ABERTO` (`true`) da Edge Function | Com ela fora, a função só atende admin |

**Ordem para abrir:** primeiro o secret `MCP_ALUNO_ABERTO=true` no servidor, depois `mcpAluno: true` no front (senão o aluno vê o menu e a função ainda recusa). **Para fechar:** primeiro o front (`mcpAluno: false`), depois o secret.

## Deploy (nesta ordem)

1. Migration `20261218162335_mcp_aluno.sql` (tabela `mcp_aluno_uso` com RLS, `mcp_aluno_autorizar`, `mcp_aluno_uso_hoje`, `mcp_revisar_tentativa`). O merge em `main` já aplica em produção pela integração GitHub.
2. Edge Function: `npx supabase functions deploy boramed-mcp-aluno --project-ref gakvktwtdunljojghpff`. Precisa de `verify_jwt = false` no gateway (publica o desafio OAuth; o middleware valida o token).
3. Secret: `npx supabase secrets set MCP_ALUNO_ABERTO=true --project-ref gakvktwtdunljojghpff` quando for abrir aos alunos.
4. Frontend: virar `mcpAluno: true` em `environment.prod.ts` e publicar.

## Fora de propósito

- **Materiais** (PDFs do acervo) não são expostos à IA.
- **Busca de questões** não existe: a IA só vê questão (e gabarito) na revisão de tentativa própria já finalizada.
- Nada de escrita além de simulado gerado e deck privado de flashcards.
- Sem cobrança por uso: só o teto diário.

## Testes

Specs: `conectar-ia.component.spec.ts`, `oauth-consent.component.spec.ts`, `mcp-aluno.guard.spec.ts`, E2E `frontend/tests/e2e/conectar-ia.spec.ts` (projeto `mocked`, precisa de build com `mcpAluno: true`); função: `supabase/functions/boramed-mcp-aluno/cota.test.ts` (`deno test` em `supabase/functions`); banco: `supabase/tests/mcp_aluno_test.sql` (cota, plano, banimento, revisão com fixture própria).
