# Desempenho da landing e da área logada

## Medição de 18/12/2026

Comparação entre a versão publicada anteriormente (`6806ec2`) e as otimizações do PR #56. A interface atual já não usa as ilustrações das telas de erro e do tour do primeiro protótipo.

Medianas de três aberturas por rota no Chromium, com cache desabilitado. A coluna de dados usa kB decimais. FCP mede a primeira pintura de conteúdo. LCP mede quando o maior elemento visível foi pintado. Cada par mostra antes → depois.

| Rota | Dados (kB) | JavaScript (kB) | Chamadas REST | FCP (ms) | LCP (ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| / | 361,9 → 290,6 | 161,0 → 150,6 | 0 → 0 | 596 → 320 | 932 → 780 |
| /login | 533,0 → 378,3 | 412,8 → 275,0 | 0 → 0 | 512 → 336 | 512 → 336 |
| /dashboard | 502,8 → 340,1 | 401,9 → 247,9 | 30 → 17 | 4.400 → 3.044 | 6.068 → 4.572 |
| /dashboard/simulados | 508,2 → 404,2 | 407,2 → 312,0 | 24 → 11 | 4.396 → 3.852 | 5.988 → 5.288 |
| /dashboard/historico | 514,1 → 353,6 | 413,1 → 261,4 | 26 → 13 | 3.748 → 3.684 | 5.268 → 5.212 |

A simulação usa janela de 390 × 844, CPU 3 vezes mais lenta, latência de 150 ms, download de 400 kB/s e upload de 150 kB/s. O servidor local usa gzip. O build combina otimizações de produção e ambiente E2E, com Supabase local e sem Sentry ou Analytics. A conta de teste tinha tentativa em andamento e pesquisa pendente. O conteúdo da conta pode alterar o LCP e o total de chamadas.

A coleta aguarda a rede ociosa, a conclusão das duas gravuras na landing e mais 650 ms. A soma de `encodedBodySize` abrange o documento e os recursos com tamanho exposto ao navegador, incluindo downloads em segundo plano nesse intervalo. Exclui cabeçalhos e corpos de respostas opacas. A contagem REST inclui requisições a `/rest/v1/`, inclusive HEAD. Os tempos são de laboratório e variam com a carga da máquina, que também executava testes. As diferenças pequenas de tempo, sobretudo no histórico, são inconclusivas. A confirmação em produção depende de nova medição após a publicação, sobretudo para o LCP das rotas autenticadas, que ainda passa de 4 s nesta simulação.

## O que mudou

- O servidor deixa de consultar a sessão na raiz quando não há cookie de autenticação. Em uma entrada direta na área logada com cookie, o navegador começa a baixar os módulos da rota durante a inicialização do Angular. Os guards continuam validando o acesso.
- O painel reutiliza o perfil do guard. Os sinos compartilham uma consulta de notificações. Mudanças na tentativa ativa deixam de disparar novamente as consultas de entrada.
- O suporte carrega ao abrir, a lista e a FAQ em suas abas e as conversas com anexos ao expandir cada chamado. Modais e tour só baixam quando necessários. O pré-carregamento da execução de simulados fica restrito às rotas de simulados.
- A divisão dos estilos de gabaritos e as importações mais específicas de validação, monitoramento e serviços reduzem o JavaScript entregue. No build de medição, o conjunto inicial de JS e CSS passou de 450,60 para 415,90 kB sem compressão. O arquivo assíncrono de inicialização do Sentry passou de 450,70 para 144,74 kB.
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
