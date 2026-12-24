# E-mails automáticos

Fila `email_automacao_envio`, regras em SQL (migration `20261224174500_email_automacao`)
e envio pela edge function `email-automacao`, chamada pelo cron `email-automacao` a cada
10 minutos. Textos em `_shared/automacao-email.ts` e `_shared/recusa-email.ts`; layout em
`_shared/email-layout.ts`.

## Fluxos

| Fluxo | Quando | Para quando |
|---|---|---|
| `pagamento_recusado` | 1h, 24h e 3 dias após a recusa | paga ou tem acesso ativo |
| `plano_vencendo` | 7 dias antes (3 no mensal avulso), 1h depois e 3 dias depois de vencer | compra outro plano |
| `renovacao_recusada` | na hora e 2 dias depois | cobrança passa ou assinatura é cancelada |
| `pagamento_aprovado` | na hora | estorno antes do envio |
| `ativacao` | 1, 3 e 7 dias após o cadastro | faz o 1º simulado |
| `inatividade` | 14 e 30 dias sem treinar nem acessar | aparece, ou começam as férias |

- `plano_vencendo` vale para quem não renova sozinho (semestral e mensal no Pix). O botão de
  renovar só aparece depois de vencer: o checkout recusa (409) quem ainda tem acesso ativo.
- `renovacao_recusada` e `pagamento_aprovado` são avisos da conta: vão mesmo para quem se
  descadastrou e não levam link de descadastro.

## Limites

- Convites (marketing, menos o de recusa) só entre 9h e 20h de Brasília.
- 12h no mínimo entre dois convites para a mesma pessoa; com dois no mesmo dia, vale a
  `prioridade` da tabela `email_automacao_fluxo`.
- `ativacao` e `inatividade`: até 2 convites por semana e nunca nas 24h após uma campanha.
- `inatividade`: 40 por dia no total e uma sequência por aluno a cada 45 dias.
- Falha no provedor: 3 tentativas. Fila parada: vale só a etapa mais recente.

## Período letivo

`inatividade` só roda dentro de `email_periodo_letivo`. A contagem recomeça no `inicio`, então o
primeiro "saudade" sai 14 dias depois. O semestre 2027.2 (09/08 a 27/11) é **estimativa**: conferir
com o calendário da Afya.

```sql
update email_periodo_letivo set inicio = '2027-08-02', fim = '2027-11-30' where inicio = '2027-08-09';
insert into email_periodo_letivo values ('2028-01-31', '2028-06-20');
```

## Ligar, desligar e testar

- **Tudo:** secret `EMAIL_AUTOMACAO_ATIVO=true`. Sem ele nada sai. (`EMAIL_RECUSA_ATIVO=true` libera só
  o fluxo de pagamento recusado.)
- **Um fluxo:** `update email_automacao_fluxo set ativo = false where fluxo = 'inatividade';`
- **Teste:** `{"modo":"teste","fluxos":["inatividade"]}` manda exemplos só para o super_admin.
- **O que saiu:** `select fluxo, etapa, status, motivo, count(*) from email_automacao_envio group by 1,2,3,4;`
- **Testes das regras:** `supabase/tests/email_automacao/rodar.sh` (Postgres local, relógio controlado).
