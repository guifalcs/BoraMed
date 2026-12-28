# Notificações do sino

Tabela `notificacoes`; o sino é `shared/components/notificacoes-sino`. As automáticas nascem no banco
(migrations `20261227230000_notificacoes_padrao` `20261227230100_notificacoes_progresso` e
`20261227230200_notificacoes_textos_curtos`), sem código no cliente.

**Critério:** o sino só alcança quem já abriu o app. Chamar de volta quem sumiu é papel do e-mail
([emails-automaticos.md](emails-automaticos.md)).

## O que existe

| Aviso | Quem recebe | Quando | Origem |
|---|---|---|---|
| Sua conta está pronta | todo cadastro | na hora | trigger em `profiles` |
| Conquista desbloqueada | quem desbloqueou | na hora; várias juntas viram um aviso | trigger em `user_conquista` |
| Progresso (abaixo) | quem fechou a nota de um simulado | na hora, no máximo 1 por simulado | trigger em `tentativa` |
| Sua semana: N questões em N dias | quem treinou na semana que acabou | segunda, 9h | cron `resumo-semanal` |
| Chegou conteúdo novo | alunos do período; materiais e flashcards só para Avançado | 9h, no máximo 1 por dia | rotina diária |
| Seu plano vence em DD/MM | quem não renova sozinho | 7 dias antes (3 no mensal) | rotina diária |
| Seu plano venceu | idem | 9h seguintes ao vencimento | rotina diária |
| Bem-vindo à comunidade BoraMed! | assinante novo | na aprovação, uma vez | trigger em `assinatura` |
| Pagamento recusado (Asaas) | assinante | na recusa | `asaas-webhook` |
| Solicitação recebida, resposta, resolvido, reaberto | dono do chamado | na hora | RPCs de suporte |
| Saiu o gabarito extraoficial | alunos do período | ao publicar, se o admin marcar | `admin_publicar_gabarito_prova` |
| Suas notas do Nº período | alunos do período | ao publicar, se o admin marcar | `admin_publicar_notas_regulamento` |
| Aviso manual | um aluno ou um segmento | quando o admin envia | `/admin/notificacoes` |

## Progresso

A unidade é a **semana**, não o dia: em 2026 o aluno típico treinou cerca de 2 dias por semana e a maioria nunca passou
de 1 dia seguido. Sequência diária seria aviso de fracasso. Nenhum aviso compara para baixo nem cobra ausência.

| Feito | Regra |
|---|---|
| N semanas seguidas treinando | 1º treino da semana, com treino também na anterior |
| Sua melhor nota até agora | modo simulado, 10+ questões, prova inédita, 3+ notas anteriores |
| N questões respondidas | 50, 100, 250, 500, 1.000, 2.500, 5.000, 10.000, 20.000 |
| N dias de treino nesta semana | no 3º, 5º e 7º dia |

Vários feitos no mesmo simulado viram um aviso só, com no máximo dois. Quantidade de simulados já é coberta pelas conquistas (1, 5, 10, 25...).
Simulado finalizado em branco não conta.

O resumo de segunda traz uma linha só, a primeira que existir: o tema que mais subiu (10+ questões antes e na semana,
10+ pontos), questões a mais que na semana anterior, quanto falta para o próximo marco (se couber em mais uma semana
igual) ou o acerto.

No histórico real até 27/12/2026, os avisos por simulado dariam 1,2 por aluno por semana, no máximo 5.

## Regras

- **Texto curto:** um título e no máximo uma linha. No celular cabem cerca de 37 caracteres por linha. Sem saudação nem explicação.
- **Abrir o sino marca todas como lidas.** As novas mantêm o ponto enquanto o painel está aberto. A lista é
  recarregada antes de marcar. Suporte dentro da conta do aluno não marca nada.
- Notificação lida some 7 dias depois; não lida nunca expira.
- `dados.link` aceita rota interna (`/...`) ou `https://` (abre em outra aba). `dados.link_label` é o texto do link.
- `dados.chave` impede repetição: o par aluno + chave é único (`notificacoes_user_chave_idx`).
- Conteúdo já anunciado fica em `notificacao_conteudo_avisado`. Rascunho publicado depois também é anunciado.
- Conta como conteúdo: material ativo, deck oficial público com cartas e prova nacional não arquivada. Item sem período vale para todos.

## Quais funcionam

`lida` não mede interesse, porque abrir o sino lê tudo. `clicada_em` guarda o primeiro clique no link:

```sql
select regexp_replace(titulo, '[0-9]+', 'N', 'g') as aviso, count(*) as enviadas,
       count(clicada_em) as clicadas, round(100.0 * count(clicada_em) / count(*)) as pct
  from notificacoes where dados ? 'link' and criado_em > now() - interval '30 days' group by 1 order by 2 desc;
```

## Operação

```sql
select public.gerar_notificacoes_diarias();              -- rodar agora (não repete o que já saiu)
select cron.unschedule('notificacoes-diarias');          -- desligar a rotina
-- Subiu algo que não merece aviso? Antes das 9h:
insert into notificacao_conteudo_avisado (item_id) select item_id from notificacao_conteudo_visivel() on conflict do nothing;
```

Testes das regras: `supabase/tests/notificacoes_padrao_test.sql` e `notificacoes_progresso_test.sql`.
