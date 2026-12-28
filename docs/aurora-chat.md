# Chat da Aurora

Aba `/dashboard/aurora`, para Essencial e Avançado. Regras de produto em [`business-rules.md`](business-rules.md); decisão em ADR-046.

## Peças

| Peça | Onde |
|---|---|
| Tela, convite na questão e estrelas | `(dashboard)/aurora`, `shared/components/aurora-convite`, `shared/components/aurora-avaliacao` |
| Função | `supabase/functions/aurora-chat`: `handler.ts` (acesso, gravação), `agente.ts` (prompt, modelo, streaming), `acoes.ts` (o que ela consulta e cria) |
| Banco | `20261228230000_aurora_chat.sql`: `aurora_conversa`, `aurora_mensagem`, `aurora_evento`, `aurora_uso`, `aurora_limite`, `aurora_avaliacao` |
| Admin | `(admin)/ia`, com `admin_aurora_dados` e `admin_aurora_salvar_limite` |

## Uma mensagem, do começo ao fim

1. O aluno envia. A função confere a sessão e pega o plano no banco.
2. `aurora_reservar` garante uma resposta por vez e confere pausa, sessão, semana e teto do mês.
3. O histórico vem do banco, nunca do navegador. As ações rodam com o token do aluno.
4. A resposta chega em partes (SSE): `texto`, `acao`, `busca`, `cartao`, `fontes`, `fim` ou `erro`.
5. `aurora_concluir` grava as mensagens e o evento, e desconta o custo real. Se o aluno fecha a aba, o servidor termina e desconta do mesmo jeito: cancelar perderia o desconto do cache.

## Limites

`semana = líquido do semestre × parte ÷ 26 ÷ dólar`, e `sessão = semana ÷ 3`.

| | Essencial | Avançado |
|---|---|---|
| Líquido por semestre (ago a dez/2026) | R$ 68,94 | R$ 231,57 |
| Semana, a 8% | US$ 0,0354 | US$ 0,1188 |
| Sessão de 5 h | US$ 0,0118 | US$ 0,0396 |
| Mensagens por semana, estimativa | 71 a 236 | 238 a 792 |

- O percentual e o teto do mês (US$ 30) mudam em `/admin/ia`, aba Limites, e valem na próxima mensagem. Cada mudança é uma linha nova em `aurora_limite`.
- Líquido e dólar não têm tela. Para atualizar, inserir uma linha nova em `aurora_limite`.
- O estouro possível é de uma resposta, porque o custo só é conhecido no fim.

## Modelo e cache

- Modelo `meta/muse-ember-1.1`; reserva, o da correção (`AI_GRADING_MODEL`). Escolhido em 28/12/2026 entre 16 modelos, por qualidade das explicações, regras cumpridas e custo. É novo (08/12/2026): repetir a comparação a cada semestre.
- Todo pedido vai com `data_collection: deny`. A correção de discursivas ainda não usa essa opção.
- O cache vale até o primeiro caractere diferente. A ordem é: ferramentas e regras (iguais para o plano inteiro), questão, conversa.
- **Dia, hora, nome, saldo ou qualquer coisa que varie nunca entra antes do fim.** Mês e ano podem.
- Mudar o prompt ou uma ferramenta zera o cache de todos uma vez: junte mudanças numa publicação.
- O admin mostra o percentual que veio do cache.

## Busca na web

Em qualquer site, por decisão de 28/12/2026: a lista fechada de domínios (`allowed_domains`) saiu, e o prompt só pede preferência por órgão de saúde, sociedade médica e artigo científico. Quem decide pesquisar é a IA, pela regra `PESQUISE`: não pesquisa o que não muda (conceito, mecanismo, bases); pesquisa o que muda com o tempo e, **na dúvida, pesquisa**. Decisão de 28/12/2026: qualidade antes de economia, porque a busca já desconta do limite do aluno e o teto de gasto não muda. O servidor garante uma busca por pergunta: depois dela, a ferramenta sai do pedido.

Medido em 28/12/2026 com a IA de verdade: 1 busca à toa em 14 dúvidas de conceito; em questão aberta sobre vacina, pesquisa. Na versão anterior da regra, mais fechada, pesquisou em 8 de 8 perguntas que precisavam de dado atual. O total de buscas aparece no admin, aba Uso.

O aluno vê a pesquisa acontecer: "Pesquisando na web", "Lendo 9 páginas" com os sites, e "9 páginas consultadas" acima da resposta, com os links. O OpenRouter não avisa quando a busca começa: `agente.ts` deduz pelos comentários `: OPENROUTER PROCESSING` que chegam depois de o fluxo abrir. Se era só demora, o próximo texto desfaz o aviso.

Custa como 12 mensagens comuns. Sem ela, a Aurora errou 3 de 6 perguntas sobre normas que mudaram; com ela, acertou as 6. Reduz o erro, não elimina.

## Microfone (desligado)

**Desligado em 28/12/2026:** nos testes, a transcrição do navegador errou demais. O código ficou guardado; para religar, trocar `temMicrofone` em `aurora.component.ts`, tirar o `skip` do teste em `aurora.spec.ts` e devolver o parágrafo do áudio à política de privacidade.

Usa o reconhecimento de voz do próprio navegador (`core/utils/ditado.util.ts`): grátis, sem servidor nosso, e o áudio nunca passa pelo BoraMed. O texto cai no campo e o aluno confere antes de enviar. Onde o navegador não tem o recurso (Firefox), o botão não aparece. No celular a escuta termina na pausa, porque o Chrome do Android repete trechos na escuta contínua; um novo toque continua de onde parou.

## Proteções

| Risco | O que segura |
|---|---|
| Gasto | Sessão, semana, teto do mês, uma resposta por vez, 2.000 caracteres por mensagem |
| Plano, limite ou nota alterados pela conversa | Não existe ação para isso; o plano vem do banco |
| Dados de outro aluno | Ações com o token do próprio aluno, sob RLS |
| Instrução escondida na questão ou na web | Tratada como dado; nenhuma ação apaga ou envia nada |
| Código na resposta | O texto nunca vira HTML |
| Bobeira | Recusa curta; 5 seguidas, pausa de 10 minutos sem chamar a IA |

A IA marca `[FORA]` no começo quando a mensagem é fora do assunto. O servidor conta e tira a marca antes de mostrar.

## Métricas

`aurora_evento` tem uma linha por resposta ou barreira, sem texto, com plano, cidade e período **daquele momento**. `limite_*` e `pausa` são gravados quando o aluno cruza o limite. Apagar a conversa não apaga o evento; excluir a conta tira o vínculo com a pessoa.

Recorte com menos de 5 alunos mostra contagem, não porcentagem.

## Configuração

- Usa a conexão da correção (`AI_GRADING_*`). `AURORA_CHAT_API_KEY` (opcional) separa a chave do chat.
- Uma chave própria separa o **teto**, não o **saldo**: as duas gastam da mesma conta do OpenRouter. Se o saldo acabar, a correção para junto. Mantenha a recarga automática ligada.
- Desligar o chat: `/admin/ia`, Configuração, Chat, "Agente ativo".

## Testes

```bash
cd supabase/functions && deno test -A --no-check --frozen aurora-chat
psql "$DB_LOCAL" -v ON_ERROR_STOP=1 -f supabase/tests/aurora_chat_test.sql
cd frontend && npx playwright test aurora.spec --project=mocked
```
