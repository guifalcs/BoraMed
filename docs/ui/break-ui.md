# Dados extremos na área logada

Rodada 4 da UI 2027.1 (skill `break-ui`): as telas tinham sido feitas com
dados gentis (nomes curtos, XP zero, um aviso). A aluna "pior caso" de
`frontend/tests/break-ui/pior-caso.sql` (só no Supabase local) tem nome real
de 61 letras, e-mail institucional longo, 248.930 XP, 412 dias seguidos,
128 avisos não lidos e um ranking de 1.300 alunos com nome de 2 letras, nome
longo, só e-mail e anônimo.

```bash
docker exec -i supabase_db_<projeto> psql -U postgres < frontend/tests/break-ui/pior-caso.sql
```

Login: `maria.eduarda.albuquerque.vasconcellos@aluno.medicina-exemplo.edu.br`
/ `Teste123!`. Vídeo demo × pior caso: roteiro `bu-passo0-pior-caso.mjs` com
`ANTES_EMAIL`/`DEPOIS_EMAIL` e o viewport `pequeno` (320px) do gravador.

## O que quebrou e como ficou

| Onde | Quebra | Correção |
| --- | --- | --- |
| Perfil | E-mail longo alargava a coluna; campos e "Salvar" saíam do card | `overflow-wrap: anywhere` no e-mail; colunas em `minmax(0, 1fr)` |
| Perfil (320px) | Card "Sequência atual" saía da tela, até com dado normal | Mesmo `minmax(0, 1fr)` |
| Sino | Mostrava 20 com 128 não lidas (contava só a lista carregada) | Contagem real no banco (`count: 'exact', head: true`); "99+" |
| Início (320px) | "XP" de 248.930 XP cortado na borda | Fonte com `clamp()` e "XP" pode descer de linha |
| Ranking | Nome longo em 3–4 linhas | 2 linhas com "…"; tocar mostra inteiro (foco); "Você" foi para a linha do nível |
| Conquistas | "Multidisciplinar" quebrava no meio sem hífen | `hyphens: auto` (o `lang="pt-BR"` da página dá o dicionário) |
| Nome completo | Sem limite no banco nem nos formulários | 80 caracteres no cadastro e no perfil (zod + `maxlength`) |

**Regras:** coluna de grid que recebe texto do usuário é `minmax(0, 1fr)`,
nunca `1fr`; e-mail e URL levam `overflow-wrap: anywhere`; número não se
corta, a fonte é que acompanha a tela.

**Fora:** trava de 80 caracteres no banco (exigiria migration; nomes vindos do
Google podem passar, e a tela já aguenta).

## O que já aguentava

Saudação com o primeiro nome, iniciais do avatar, inicial com acento no
ranking, nome feito de e-mail quebrando a linha, "Anônimo", posição "#1.307 de
1.308", números com milhar, título longo de aviso em 2 linhas, Simulados.
