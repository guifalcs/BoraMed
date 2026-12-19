# Desempenho da landing e da área logada

## Primeira medição de 18/12/2026

Esta série compara a revisão local `70495cb` com o primeiro conjunto de otimizações aplicado sobre ela. A publicação incorpora a interface mais recente de `6806ec2`, que já havia removido as ilustrações das telas de erro e do tour. Os valores abaixo servem de referência para o experimento inicial.

Medianas de três aberturas por rota no Chromium, com cache desabilitado. A coluna de dados usa kB decimais. FCP mede a primeira pintura de conteúdo. LCP mede quando o maior elemento visível foi pintado. Cada par mostra antes → depois.

| Rota | Dados (kB) | JavaScript (kB) | Chamadas REST | FCP (ms) | LCP (ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| / | 361,8 → 289,3 | 161,5 → 149,9 | 0 → 0 | 520 → 492 | 892 → 716 |
| /login | 504,3 → 351,8 | 405,4 → 269,8 | 0 → 0 | 368 → 304 | 368 → 304 |
| /dashboard | 474,2 → 315,0 | 394,5 → 244,0 | 29 → 16 | 3.860 → 2.740 | 5.152 → 4.132 |
| /dashboard/simulados | 479,2 → 374,9 | 399,4 → 303,9 | 23 → 10 | 3.760 → 2.960 | 4.868 → 4.236 |
| /dashboard/historico | 485,7 → 326,5 | 406,0 → 255,5 | 26 → 13 | 3.580 → 2.956 | 4.844 → 4.204 |

A simulação usa janela de 390 × 844, CPU 3 vezes mais lenta, latência de 150 ms, download de 400 kB/s e upload de 150 kB/s. O servidor local usa gzip. O build combina otimizações de produção e ambiente E2E, com Supabase local e sem Sentry ou Analytics. A conta de teste tinha tentativa em andamento e pesquisa pendente. O conteúdo da conta pode alterar o LCP e o total de chamadas.

A coleta termina 650 ms após a rede ficar ociosa. A soma de `encodedBodySize` abrange o documento e os recursos com tamanho exposto ao navegador, incluindo downloads em segundo plano nesse intervalo. Exclui cabeçalhos e corpos de respostas opacas. A contagem REST inclui requisições a `/rest/v1/`, inclusive HEAD. Os tempos são de laboratório e variam com a máquina. A confirmação em produção depende de nova medição após a publicação, sobretudo para o LCP das rotas autenticadas, que ainda passa de 4 s nesta simulação.

## O que mudou

- O servidor deixa de consultar a sessão na raiz quando não há cookie de autenticação. Em uma entrada direta na área logada com cookie, o navegador começa a baixar os módulos da rota durante a inicialização do Angular. Os guards continuam validando o acesso.
- O painel reutiliza o perfil do guard. Os sinos compartilham uma consulta de notificações. Mudanças na tentativa ativa deixam de disparar novamente as consultas de entrada.
- O suporte carrega ao abrir, a lista e a FAQ em suas abas e as conversas com anexos ao expandir cada chamado. Modais e tour só baixam quando necessários. O pré-carregamento da execução de simulados fica restrito às rotas de simulados.
- A divisão dos estilos de gabaritos e as importações mais específicas de validação, monitoramento e serviços reduzem o JavaScript entregue. No build de produção, o conjunto inicial de JS e CSS passou de 458,13 para 418,77 kB sem compressão. O arquivo assíncrono de inicialização do Sentry passou de 450,70 para 144,74 kB.
- Fontes WOFF2 variáveis do subconjunto latino são servidas com as licenças em `frontend/public/fonts`. Ao trocar uma fonte, altere a versão no nome e a referência em `src/index.html`. Fontes versionadas e JS/CSS com hash usam cache imutável de um ano. Imagens públicas de marca, tipos de gabarito e landing usam um dia. As regras de cache longo não abrangem o HTML ou a API.
- Para atualizar as variantes, execute `node scripts/optimize-images.mjs` em `frontend`. A origem é sempre o WebP original. O script gera versões menores das gravuras e dos logos. Ícones de instalação e prévias de compartilhamento mantêm seus formatos. Imagens de questões e lâminas no Storage ficam fora dessa compressão.

## Como repetir

Com o Supabase local e a conta de teste do seed disponíveis, execute em `frontend` com Chromium do Playwright instalado. Use terminais separados para o servidor, o proxy e o medidor.

```bash
./node_modules/.bin/ng build -c production,e2e --output-path tmp/perf/medicao
PORT=4322 node tmp/perf/medicao/server/server.mjs
```

```bash
node tests/layout-shift/proxy-gzip.mjs http://localhost:4322 4323
```

```bash
node tests/layout-shift/performance.mjs 4323
E2E_BASE_URL=http://localhost:4322 ./node_modules/.bin/playwright test --project=mocked performance.spec.ts
```

Os testes verificam as requisições da landing móvel, as consultas duplicadas do painel, o carregamento do suporte e o bloqueio de perfil incompleto. Para investigar mudanças de posição dos elementos, veja [estabilidade visual](layout-shift.md).
