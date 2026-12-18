# Onboarding — BoraMed

## Objetivo

Guiar o aluno novo até o primeiro momento de valor: entender onde escolher um treino, onde acompanhar evolução e onde ajustar privacidade/suporte.

O onboarding não é um tutorial longo. É uma camada curta de ativação dentro do dashboard.

## Fluxo atual (2027.1)

Fluxo ativo: `dashboard_intro` v1. É uma apresentação da plataforma em 4 telas curtas: o que tem e onde fica. Cada item usa o nome e o ícone do menu, para o aluno reconhecer depois.

1. **Boas-vindas** (`welcome`): saudação pelo nome e os três blocos (Treine, Estude, Acompanhe).
2. **Treine** (`treinar`): Simulados, Montar simulado, Competitivo.
3. **Estude** (`estudar`): Materiais, Flashcards, Caderno de Erros.
4. **Acompanhe** (`acompanhar`): Histórico, Minhas notas, Gabaritos. O botão final leva para `/dashboard/simulados`.

Por plano (mesma regra do menu lateral):

- **Gratuito:** a saudação diz "Você começa com 3 simulados grátis"; Materiais, Flashcards e Caderno de Erros levam o selo PRO; Montar simulado leva "1 grátis".
- **Essencial:** Materiais, Flashcards e Montar simulado levam o selo PRO.
- **Avançado** (ou plano ainda não carregado): nenhum selo.

Ao criar uma área nova no menu, incluir no passo correspondente (`PASSOS` em `onboarding-tour.component.ts`).

Descartado em 17/12/2026 (decisão do Guilherme): onboarding com questão de exemplo para responder e escolha de objetivo. O onboarding serve para apresentar a plataforma.

## Regras de Produto

- Deve aparecer somente para usuário autenticado sem onboarding concluído ou pulado.
- Deve ser pulável a qualquer momento ("Pular" no topo ou Esc).
- Deve persistir estado por usuário, chave de fluxo e versão.
- Não concede XP, conquista ou qualquer recompensa competitiva.
- Não bloqueia o uso da plataforma se o Supabase falhar; nesse caso o dashboard continua normal.
- A versão do fluxo continua 1 de propósito: quem já concluiu ou pulou o tour antigo não vê o novo. Quem parou no meio do tour antigo recomeça do passo 1 (passo salvo desconhecido volta para o primeiro).
- Não há mascote nem ilustração: o destaque visual é o campo da logo (`.bm-campo`).

## UX

- No celular é uma folha que sobe da base da tela; do `sm` para cima, um modal centralizado. Entrada e saída vêm de `.bm-modal` / `.bm-sheet-card`.
- Cada passo tem a altura do próprio conteúdo (título no campo da logo + 3 itens): o painel azul nunca é esticado para preencher espaço.
- Só `transform`, `opacity` e cor animam. Sem imagens, sem ouvintes de rolagem ou de redimensionamento.

## Dados

Tabela: `public.user_onboarding_state`.

Campos principais:

- `user_id`
- `flow_key`
- `flow_version`
- `status`: `not_started`, `started`, `completed`, `skipped`
- `current_step`
- `started_at`, `completed_at`, `skipped_at`
- `metadata`

Chave primária: `(user_id, flow_key, flow_version)`.

RLS: usuário autenticado só lê, insere e atualiza o próprio estado. `anon` sem acesso.

## Evolução Futura

- Reabrir onboarding pelo Perfil ou Suporte.
- Checklist de ativação: completar perfil, fazer primeiro simulado, revisar resultado, treinar tema fraco.
- Segmentação por período, faculdade/rede e tipo de usuário.
- Analytics de funil por etapa.
- Fluxos editáveis via Admin quando houver necessidade real de operação no-code.
