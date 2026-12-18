
# Arquitetura — BoraMed

> Decisões são append-only. Nunca editar uma decisão anterior — apenas adicionar novas.

## ADR-001: Angular + Supabase

 **Data** : 2025-05
 **Decisão** : Angular 18+ (standalone components, signals) para frontend; Supabase para DB, Auth e Storage.
 **Motivo** : Stack padrão Rebuild já dominada pelo time. Angular standalone + signals reduz boilerplate. Supabase elimina backend próprio para time de 2 pessoas.

## ADR-002: Web-first, mobile-friendly

 **Data** : 2025-05
 **Decisão** : Aplicação web responsiva. Sem app nativo no MVP.
 **Motivo** : Velocidade de entrega. Alunos de medicina estudam no notebook e no celular — browser cobre os dois.

## ADR-003: Auth por email/senha

 **Data** : 2025-05
 **Decisão** : Supabase Auth com email/senha. Sem OAuth social por ora.
 **Motivo** : Simplicidade. Cadastro manual no MVP. OAuth pode ser adicionado depois sem quebrar nada.

## ADR-004: Storage de imagens no Supabase

 **Data** : 2025-05
 **Decisão** : Imagens de lâminas e peças armazenadas no Supabase Storage.
 **Motivo** : Integrado ao mesmo projeto, RLS nativo, CDN incluído no plano.

## ADR-005: Deploy Vercel + Supabase Cloud

 **Data** : 2025-05
 **Decisão** : Vercel para frontend, Supabase Cloud para backend.
 **Motivo** : Free tier suficiente para MVP. Integração nativa entre os dois. Zero DevOps.

## ADR-006: Questões autorais, não copiadas

 **Data** : 2025-05
 **Decisão** : Banco de questões processuais e de laboratório contém questões autorais criadas pelo time, inspiradas em temas, objetivos pedagógicos e formatos de avaliação observados. Não armazenar cópias, transcrições ou adaptações próximas de provas, materiais, imagens, alternativas ou gabaritos oficiais de instituições.
 **Motivo** : Conteúdo institucional e docente pode ter proteção autoral. Conteúdo autoral reduz risco jurídico e é suficiente para o propósito pedagógico.

## ADR-010: Posicionamento independente sobre instituições citadas

 **Data** : 2026-05
 **Decisão** : Textos públicos devem apresentar o BoraMed como plataforma independente. Menções à Afya devem ser nominativas e contextuais, usando linguagem como "foco inicial em alunos da rede Afya" ou "modelo das avaliações", sem sugerir parceria, vínculo oficial, representação, acervo oficial ou uso de questões da instituição.
 **Motivo** : A plataforma precisa atrair alunos do público inicial sem criar risco de confusão de marca, parceria inexistente ou apropriação de conteúdo protegido.

## ADR-007: Sorteio de questões server-side via Supabase RPC

 **Data** : 2025-05
 **Decisão** : Lógica de sorteio e montagem do simulado roda em Supabase RPC ou Edge Function, não no cliente Angular.
 **Motivo** : Evita exposição dos IDs de todas as questões antes do aluno responder. Reduz superfície de manipulação.

## ADR-008: Google OAuth adicionado ao MVP

 **Data** : 2026-05
 **Decisão** : Google OAuth via Supabase Auth adicionado, ao lado de email/senha. ADR-003 revisado.
 **Motivo** : Templates de auth já previam os botões. Supabase OAuth não adiciona complexidade de backend nem exige mudança de schema.

## ADR-009: Onboarding próprio e versionado

 **Data** : 2026-05
 **Decisão** : O onboarding de novos usuários será implementado como componente Angular próprio, orquestrado pelo shell do dashboard e persistido em tabela Supabase `user_onboarding_state` por usuário, fluxo e versão.
 **Motivo** : O BoraMed precisa de uma experiência integrada ao design system, responsiva para sidebar/bottom-nav e segura por RLS. Ferramentas externas de product tour ficam para uma fase futura, quando houver necessidade real de edição no-code, segmentação avançada ou analytics de growth.
## ADR-011: Provas separadas por origem, formato e instituição

 **Data** : 2026-05
 **Decisão** : A modelagem de provas passa a separar origem (`autoral`, `faculdade`, `personalizado`), formato pedagógico (`nacional`, `processual`, `laboratório`, `multiestações`) e contexto institucional (`rede`, `faculdade_id`, `subtipo`). `prova.tipo` permanece apenas como campo legado de compatibilidade.
 **Motivo** : O produto precisa atender os formatos iniciais no modelo Afya sem travar o banco a uma única rede. Separar as dimensões permite cadastrar novos formatos da Afya e, futuramente, outras faculdades sem reescrever fluxos de admin, listagem e tentativa.

## ADR-012: Dependências ricas carregadas fora do bootstrap

 **Data** : 2026-05
 **Decisão** : Dependências pesadas de renderização, como Markdown e Chart.js/ng2-charts, devem ser providas nos componentes ou rotas que as usam, evitando registro global no bootstrap principal.
 **Motivo** : A primeira carga atende landing, auth e shell do aluno. Isolar Markdown e gráficos em chunks lazy reduz o bundle inicial e melhora o tempo até a primeira interação sem remover recursos das telas de questões, histórico, competitivo e admin.

## ADR-013: Auth e dashboard carregados sob demanda

 **Data** : 2026-05
 **Decisão** : O bootstrap principal não deve inicializar AuthService/Supabase globalmente. Guards de auth, guest e admin carregam a sessão sob demanda, e as rotas internas do dashboard ficam em arquivo lazy separado.
 **Motivo** : Landing e rotas públicas não precisam carregar Supabase Auth, resolvers do dashboard ou telas logadas na primeira renderização. Deixar auth e dashboard em chunks sob demanda reduz o bundle inicial e mantém a proteção das rotas privadas no ponto de navegação.

## ADR-014: Avisos broadcast via tabela Supabase + modal no shell do dashboard

 **Data** : 2026-05
 **Decisão** : Avisos administrativos (imagem + texto opcional) são armazenados na tabela `avisos`. O controle de visualização por usuário é feito via `avisos_vistos`. A verificação ocorre uma vez por sessão no `effect()` do `DashboardComponent`, ignorada durante impersonação. O modal fica montado no shell, não em rotas filhas.
 **Motivo** : Solução simples, sem polling, sem Realtime. Admin cria o aviso, usuários veem na próxima entrada. Impersonação ignorada para não poluir a experiência de debug do admin.

## ADR-015: Notificações in-app com estrutura pronta, sem gatilhos predefinidos

 **Data** : 2026-05
 **Decisão** : A tabela `notificacoes` e o `AppNotificacaoService` estão implementados, mas sem gatilhos automáticos ainda. Novos tipos (`sistema`, `conquista`, `info`, `aviso`) serão adicionados via RPCs SECURITY DEFINER em migrations futuras conforme a necessidade.
 **Motivo** : Evitar acoplamento prematuro a eventos de negócio ainda indefinidos. A estrutura está pronta para receber qualquer tipo de notificação sem reescrever o frontend.
 **Atualização 2026-09** : notificação lida some da caixa 7 dias depois da leitura. `notificacoes.lida_em` é preenchida por trigger (`notificacoes_lida_em_trg`) sempre que `lida` vira `true`, e zerada se voltar para `false`; `buscar_notificacoes` filtra `lida = false OR lida_em > now() - interval '7 days'`. A linha continua no banco — some só da caixa do aluno, e o histórico do admin (`admin_listar_notificacoes`) não muda.

## ADR-019: Buckets públicos sem listagem ampla

 **Data** : 2026-05
 **Decisão** : Buckets públicos usados para imagens (`avisos`, `questao-imagens`) podem servir arquivos por URL pública, mas não devem manter policy ampla de `SELECT` em `storage.objects`. Escrita, update e delete seguem restritos a administradores.
 **Motivo** : URL pública é suficiente para renderizar imagens já referenciadas no banco. Permitir `SELECT` amplo em objetos de bucket público também permite listagem de arquivos, aumentando exposição sem necessidade funcional.

## ADR-014: Performance visual sem decoração cara

 **Data** : 2026-05
 **Decisão** : Componentes públicos devem respeitar o budget de CSS por componente e evitar texturas SVG inline, fundos decorativos animados e listeners de scroll sem limitação por frame. Imagens abaixo da dobra devem usar carregamento/decodificação não bloqueante.
 **Motivo** : A landing é a primeira experiência pública do produto. Reduzir CSS, trabalho de pintura e callbacks de scroll melhora carregamento e fluidez sem retirar funcionalidades centrais para o usuário.

## ADR-015: Imagens públicas otimizadas para entrega web

 **Data** : 2026-05
 **Decisão** : Assets raster usados na landing devem ser servidos em formatos e dimensões adequados ao tamanho real de exibição. PNGs grandes ficam reservados para casos que exigem transparência ou fidelidade sem perdas.
 **Motivo** : Depois da redução de JS e CSS, imagens passam a dominar o payload percebido. Redimensionar e comprimir assets públicos reduz tempo de carregamento, consumo de dados e tamanho do deploy sem alterar a experiência funcional.

## ADR-016: Fonte externa única no frontend

 **Data** : 2026-05
 **Decisão** : O frontend carrega apenas Inter como família externa global. Títulos e painéis devem reutilizar Inter ou fontes do sistema, salvo justificativa forte de marca.
 **Motivo** : Cada família adicional de fonte aumenta requisições, bytes e risco de troca visual tardia. Como Playfair Display era usada em apenas um título, o custo de carregamento era maior que o ganho de experiência.

## ADR-017: Allowlist explícita para CommonJS auditado

 **Data** : 2026-05
 **Decisão** : O build Angular permite explicitamente o pacote `cookie` como dependência CommonJS conhecida.
 **Motivo** : `cookie` é usado internamente por `@supabase/ssr@0.10.3`, versão mais recente disponível no momento da decisão. O allowlist remove ruído de build para esse caso auditado sem desativar alertas para novos pacotes CommonJS.

## ADR-018: Prefetch de rotas e cache leve para percepção de velocidade

 **Data** : 2026-05
 **Decisão** : Após login, carregar chunks das rotas mais prováveis em idle time. Dados dos resolvers do dashboard são cacheados em sessionStorage com TTL de 5 min (stale-while-revalidate).
 **Motivo** : Reduz tela em branco após login e entre navegações do aluno. O cache é limpo no logout. Nenhum dado sensível além do necessário para UX é cacheado. Rotas admin não são pré-carregadas.

## ADR-020: Anexos privados nas mensagens de suporte

 **Data** : 2026-06
 **Decisão** : Fotos e vídeos enviados no suporte ficam no bucket privado `suporte-anexos`, com metadados em `suporte_anexos` ligados a `suporte_mensagens`. A UI abre arquivos por URLs assinadas temporárias, nunca por URL pública.
 **Motivo** : Evidências de debug podem conter dados sensíveis da tela do usuário. Associar anexos a mensagens preserva contexto da conversa, enquanto bucket privado + RLS restringe leitura ao dono do ticket e administradores.

## ADR-021: Anotações de questão vinculadas à tentativa

 **Data** : 2026-06
 **Decisão** : Anotações do aluno em questões são armazenadas por `user_id + tentativa_id + questao_id`, exibidas somente na revisão de uma tentativa finalizada. A revisão principal usa a rota `/dashboard/simulados/:provaId/tentativa/:tentativaId/revisao` e a RPC `get_revisao_tentativa` para carregar exatamente as questões daquela tentativa.
 **Motivo** : A mesma questão pode aparecer em simulados diferentes, com contexto pedagógico, ordem, desempenho e objetivo de revisão distintos. Vincular anotações à tentativa evita vazamento de contexto entre simulados e preserva uma UX limpa durante a execução cronometrada.

## ADR-022: Impressão de simulados via print nativo do navegador

 **Data** : 2026-06
 **Decisão** : A impressão/PDF de simulados usa `window.print()` + `@media print` (variantes `print:` do Tailwind), em uma rota dedicada fora do dashboard (`/imprimir/simulado/:provaId` e `/imprimir/simulado/montado`). Não há biblioteca de PDF nem geração server-side. Os dados vêm de duas RPCs SECURITY DEFINER: `get_simulado_impressao(uuid, boolean)` para simulados existentes (provas prontas via `prova_questao`; montados via `tentativa_resposta` da tentativa mais recente) e `gerar_simulado_impressao` para montar um simulado só para impressão sem criar prova/tentativa. O gabarito (`correta`/`explicacao`) só é exposto após o aluno finalizar a prova (ou admin), espelhando `get_revisao_prova`. Exceção: `gerar_simulado_impressao(uuid[], int, text, text, text, boolean)` (assinatura desde 20261111120000) recebe o formato da questão e devolve o gabarito com `p_com_gabarito = true`, porque o montado só-impressão é exclusivo do Avançado e nunca vira prova finalizável.
 **Motivo** : O print nativo entrega texto vetorial nítido, imagens em alta, quebra de página por CSS e zero dependência/manutenção extra, contra rasterização e reconstrução manual de markdown/imagens das libs de PDF. A geração só-impressão mantém o histórico limpo e o mascaramento server-side do gabarito preserva a integridade do ranking/gamificação.

 **Paginação (2026-11-01)** : Na impressão, questões e explicações seguem fluxo de blocos, em vez de uma coluna flex. O host de `QuestaoImpressaoComponent` é um bloco com `break-inside: avoid-page` e o alias legado `page-break-inside: avoid`. Quando uma questão excede uma folha, o navegador pode fragmentá-la; alternativas, figuras/legendas e linhas de resposta possuem a mesma proteção interna para evitar cortes desnecessários. Não há cálculo de altura ou paginação no cliente. A regressão gera PDFs reais com Chromium e lê texto, coordenadas e imagens com PDF.js, dependência exclusiva de desenvolvimento; não entra no bundle do produto. Ver [validação de impressão](impressao-simulados.md).

## ADR-024: Comentários públicos por questão com provider isolado por instância

 **Data** : 2026-06
 **Decisão** : `ComentarioQuestaoService` é declarado com `@Injectable()` sem `providedIn: 'root'` e provido via `providers: [ComentarioQuestaoService]` no decorator do `QuestaoComentariosComponent`. Na tela de revisão (`prova-visualizar`), múltiplas instâncias do componente coexistem no mesmo `@for`, cada uma com seu próprio estado isolado.
 **Motivo** : Comentários de questões diferentes são independentes. Um service singleton com `Map<questaoId, estado>` gerenciaria estado morto de questões não visíveis e complicaria o cleanup. O escopo de componente garante que o estado é destruído junto com o componente e elimina colisão entre acordeons simultâneos.

## ADR-023: Suspensão administrativa preserva acesso ao suporte

 **Data** : 2026-06
 **Decisão** : Usuários suspensos são marcados em `profiles` (`banido`, `banido_em`, `banido_por`, `motivo_banimento`) por RPC administrativa, não pelo ban nativo do Supabase Auth. A sessão autenticada permanece válida para que a rota fixa `/conta-suspensa` consiga exibir o estado da conta e manter o widget de suporte disponível. Tabelas fora do suporte recebem policy RLS restritiva para negar acesso a perfis suspensos.
 **Motivo** : O ban nativo do Auth impediria login/refresh e bloquearia o canal autenticado de suporte. O bloqueio em aplicação permite restringir a navegação normal e remover permissões administrativas (`is_admin()`/`is_super_admin()` ignoram perfis suspensos), mantendo um canal formal para contestação ou esclarecimento.

## ADR-025: Pagamentos recorrentes via Mercado Pago (assinaturas) com paywall total

> **Superado (parcialmente) pelo ADR-029** (2026-07): o checkout por
> **redirecionamento** descrito abaixo foi substituído pelo checkout
> **embutido** (Payment Brick + Checkout API) para compras novas. O restante
> do ADR (tabelas, webhook como fonte da verdade, paywall via
> `tem_assinatura_ativa()`) permanece válido. O fluxo de redirect segue
> deployado apenas para assinantes legados e checkouts em voo, até a limpeza
> pós-janela de observação.

 **Data** : 2026-06
 **Decisão** : Monetização por assinatura recorrente usando Mercado Pago no modelo *assinatura com plano associado* (`preapproval_plan` + checkout por redirecionamento via `init_point` do plano). Três tabelas novas — `plano` (catálogo: preço, frequência, `mp_preapproval_plan_id`, `mp_init_point`), `assinatura` (espelho do `preapproval`: `status` em `pending`/`authorized`/`paused`/`cancelled`, `proxima_cobranca`) e `pagamento` (histórico de parcelas). Escrita em `assinatura`/`pagamento` somente via service role (edge functions); aluno tem RLS de SELECT apenas das próprias linhas. Três edge functions: `mp-criar-assinatura` (autenticada, devolve o `init_point` do plano com `external_reference` = `profiles.id`), `mp-webhook` (pública, `verify_jwt=false`, valida `x-signature` HMAC-SHA256 e é a fonte da verdade do status — consulta o recurso no MP e faz upsert) e `mp-gerenciar-assinatura` (cancelar/pausar via `PUT /preapproval/{id}`). Paywall total: `lazySubscriptionGuard` protege `/dashboard`, consultando a RPC `tem_assinatura_ativa()` (autoritativa, sem estado local), com bypass para admin; sem assinatura → redireciona a `/planos`.
 **Motivo** : O redirect mantém o BoraMed fora do escopo PCI (cartão digitado no ambiente do Mercado Pago) e é a integração mais simples e rápida para o pré-lançamento; dá para migrar a checkout transparente (CardForm) depois sem refazer o backend. O webhook como fonte da verdade evita confiar no retorno do navegador (assíncrono e burlável). O modelo *sem plano associado* (que carregaria `external_reference` nativo e retorna `init_point` por usuário) foi descartado por retornar HTTP 500 consistente no app de teste; o `external_reference` é então anexado ao `init_point` do plano, com fallback de reconciliação por `payer_email`.

## ADR-026: Logout centralizado no AuthService

 **Data** : 2026-06
 **Decisao** : O logout da aplicacao deve passar por `AuthService.signOut()`, que limpa estado local de auth, impersonacao e cache, encerra a sessao no Supabase e navega para `/login` com `replaceUrl`. O evento `SIGNED_OUT` do Supabase permanece como fallback para encerramentos externos de sessao.
 **Motivo** : Botoes de sair existem em shells diferentes (aluno, admin, planos e conta suspensa). Centralizar a navegacao evita depender de cada componente ou da ordem de emissao do evento de auth para retirar o usuario de uma rota protegida.

## ADR-027: Impressao de simulados sem offset responsivo no papel

 **Data** : 2026-06
 **Decisao** : Em `@media print`, a rota de impressao de simulados deve zerar explicitamente qualquer offset visual da sidebar de configuracao e deixar o documento ocupar 100% da area imprimivel. A regra vale mesmo quando o viewport ainda ativa breakpoints desktop, como no Safari/iPad em landscape.
 **Motivo** : Alguns navegadores moveis preservam classes responsivas do layout de tela ao abrir o fluxo de impressao. Se o `margin-left` da sidebar continuar ativo depois que a sidebar e ocultada, a folha fica com uma coluna branca e o conteudo impresso e comprimido.

## ADR-028: Módulo de Materiais de Estudo — bucket privado + signed URLs

 **Data** : 2026-06
 **Decisão** : PDFs de materiais de estudo ficam em bucket privado `materiais` (Supabase Storage, public=false). O acesso do aluno é servido via `createSignedUrl` com TTL de 3600s, gerada on-demand ao clicar no arquivo. A visualização é feita via `<iframe>` embutido com parâmetro `#toolbar=0&navpanes=0` para suprimir a toolbar de download/impressão nativa do navegador (proteção "soft" — não impede captura de tela ou inspect). **No celular (iOS/Android)** o `<iframe>` só mostra a 1ª página (e o Chrome Android nem isso), então o `PdfViewerComponent` desenha as páginas em `<canvas>` com o build legacy do `pdfjs-dist` (compatível com Safari antigo), carregado sob demanda; o worker é copiado para `/pdfjs/` pelo `angular.json`. Só as páginas a até uma tela de distância ficam em canvas, as demais são liberadas, para não estourar a memória do Safari com PDFs grandes. Se o pdf.js falhar, cai no botão "Abrir documento" (visualizador nativo). O acesso ao bucket e às tabelas é gateado por `tem_assinatura_ativa()` via RLS.
 **Hierarquia** : `material_categoria` (mural) → `material_arquivo` (PDFs diretos). A tabela `material_topico` foi criada com FK nullable em `material_arquivo` para permitir agrupamento por tópico sem nova migration estrutural quando o volume crescer.
 **Motivo** : Conteúdo autoral restrito a assinantes não deve ser acessível via URL pública. O bucket privado + signed URL segue o padrão já aplicado em `suporte-anexos`. A tabela de tópicos antecipa crescimento do módulo (APGs por sistema, por período etc.) sem forçar refatoração futura.

## ADR-029: Métricas por usuário no admin — RPC agregada única

 **Data** : 2026-07
 **Decisão** : A tela de métricas individuais do admin (`/admin/usuarios/:id/metricas`) é servida por uma única RPC `admin_get_metricas_usuario(p_user_id, p_desde, p_ate)` (`SECURITY DEFINER` + `is_admin()` na entrada, `REVOKE` de `PUBLIC`/`anon`), em vez de múltiplas queries do cliente. A RPC agrega em um JSONB: perfil, tentativas do período (totais, nota média, tempo, distribuição por modo/formato), séries diárias (tentativas e XP, via `generate_series` no fuso America/Sao_Paulo, limitadas a 366 dias), snapshot de gamificação, assinatura relevante (com flag `renovacao_cancelada` = cancelou mas segue na carência), histórico de assinaturas e pagamentos do período (máx. 100). Cada tabela é lida uma única vez em CTEs compartilhados; índice de suporte `tentativa (user_id, iniciada_em)`.
 **Motivo** : Um único round-trip com agregação server-side é mais rápido e mais barato que N chamadas PostgREST, e mantém o padrão de segurança das demais RPCs administrativas — nenhuma policy RLS nova foi aberta em `assinatura`, `pagamento` ou `gamificacao_evento`; a RPC é o único canal de leitura cross-user desses dados.

## ADR-030: Checkout embutido com Checkout Bricks (Payment Brick + Checkout API)

 **Data** : 2026-07
 **Decisão** : O pagamento passa a acontecer **dentro da plataforma** (rotas `/checkout/:plano` e `/checkout/status/:intencaoId`), substituindo o redirect ao site do Mercado Pago para compras novas. UI de coleta: **Payment Brick** do SDK v2 (campos de cartão em iframes PCI do MP, validação inline, device ID automático, 3DS e Pix/boleto prontos), tematizado com a identidade BoraMed — e não Secure Fields custom, que exigiria reconstruir validação/parcelas/3DS à mão sem ganho no backend. Processamento: semestral via `POST /v1/payments` (cartão até 6x, Pix com expiração de 30min, boleto de 3 dias) na edge `mp-processar-pagamento`; mensal via `POST /preapproval` com `status:'authorized'` e `card_token_id` na edge `mp-processar-assinatura`; reconciliação ativa via `mp-consultar-pagamento`. Nova tabela `pagamento_intencao` registra cada tentativa (idempotência por `attempt_id`/`X-Idempotency-Key`, rate limit 5/15min por tipo de meio — cartão x Pix/boleto, snapshot do preço do banco, polling do frontend via RLS "select own"). O `mp-webhook` continua sendo a **fonte da verdade** (mesma URL, mesmo secret, mesmos topics); a lógica do branch `payment` foi extraída para `_shared/mp-payment-sync.ts`, idempotente e compartilhada entre webhook, resposta síncrona e reconciliação. `mp-gerenciar-assinatura` ganhou a ação `trocar_cartao` (`PUT /preapproval/{id}` com `card_token_id` novo).
 **Nota /v1/payments vs Orders API** : a documentação do MP marca `/v1/payments` como API anterior (sucessora: Orders API), mas o fluxo documentado dos Bricks e o webhook atual usam `/v1/payments` — ficamos nela; migrar a Orders no futuro não altera o Brick nem o modelo de dados.
 **3DS** : `three_d_secure_mode:'optional'`; quando o emissor exige challenge (`pending_challenge`), o **Status Screen Brick** renderiza o iframe do banco — é o único uso do Status Screen (os demais estados têm UI própria com mensagens do mapa `mp-status-detail.map.ts`).
 **Coexistência com o legado** : corte direto na UI para compras novas, sem feature flag; nada é removido no mesmo deploy. As edges/rotas do redirect (`mp-criar-assinatura`, `mp-vincular-assinatura`, `mp-retorno`, `/assinatura/retorno`) permanecem deployadas durante a janela de observação — rollback = reverter só o frontend. Assinantes mensais legados **não migram**: os preapprovals antigos seguem cobrando e sendo geridos pelos mesmos webhooks e pela `mp-gerenciar-assinatura` (contrato preservado por testes de regressão). Payments legados sem `metadata.intencao_id` são tratados pelo sync exatamente como antes (refund/chargeback continuam revogando acesso).
 **Motivo** : o redirect quebrava a conversão (saída da plataforma, retorno por polling) e limitava o feedback de erro a estados genéricos. O checkout embutido mantém o BoraMed fora do escopo PCI, eleva o score de qualidade da integração (device ID, `additional_info`, `statement_descriptor`, `external_reference`, notification_url) e permite UX específica por cenário de recusa (`status_detail` → mensagem acionável).

## ADR-031: Questões abertas — correção por IA plugável, nota por pontos sem backfill

 **Data** : 2026-07
 **Decisão** : Questões discursivas (`formato='resposta_aberta_curta'`) são corrigidas pela edge function `corrigir-resposta-aberta` (uma resposta por chamada, fan-out no cliente, claim idempotente em `resposta_correcao`). O motor de correção é a interface `GradingProvider` (`_shared/grading-provider.ts`) com impls `openai-compat` (OpenRouter/OpenAI/Gemini via chat completions JSON, temperature 0) e `fake` (determinístico para dev/e2e); a seleção é 100% por env (`AI_GRADING_PROVIDER/_BASE_URL/_MODEL/_API_KEY`). A pontuação usa `tentativa_resposta.pontos` (0–100) com a expressão canônica `coalesce(tr.pontos, correta::int*100)` em todas as agregações e `coalesce(t.pontos, t.acertos*100)`/`coalesce(t.total_pontuaveis, t.total_questoes)` no nível tentativa — dados antigos corretos por construção, zero UPDATE em massa. Falha permanente de IA (`sem_ia`) exclui a questão do denominador. O gabarito aberto (`resposta_modelo`/`pontos_chave`/`criterios_correcao`) segue o modelo de colunas secretas da migration 20260624125610 (sem SELECT grant; mascarado em simulado pelas RPCs).
 **Motivo** : IA como motor adicional e não dependência (o app funciona sem rede/provider); troca de modelo/provider sem deploy de código; consistência das notas históricas sem migração de dados; o mecanismo de segredo de gabarito já existente cobre o novo tipo de conteúdo sem inventar mecanismo novo.

## ADR-032: Equivalência de questões (dedup abertas×fechadas) + flag de revisão de conversão

 **Data** : 2026-07
 **Decisão** : Ao converter questões fechadas em discursivas gêmeas (mesmo conteúdo, formatos diferentes), as duas passam a compartilhar `questao.grupo_equivalencia_id` (uuid, nullable). A "questão lógica" é `coalesce(grupo_equivalencia_id, id)`. O sorteio (`gerar_simulado_personalizado`) usa isso em duas frentes: (1) **dedup** — `row_number() over (partition by grupo)` garante no máximo uma variante por grupo por simulado (relevante no formato `misto`); (2) **rodízio group-aware** — a anti-repetição agrega as questões já entregues por grupo lógico, então quem fez a versão fechada é despriorizado da discursiva gêmea e vice-versa. Mantém-se **soft** (despriorização por `ORDER BY entregue ASC, random()`, não exclusão): o pool nunca seca. A cópia discursiva no admin (`criarCopiaDiscursiva`) grava o grupo na gêmea e carimba a original quando ela ainda não tinha grupo (par simétrico). Separadamente, `questao.revisao_conversao` (`'pendente'`/`'revisada'`/NULL) é uma flag **discreta, admin-only** para curadoria de conversões em massa — não afeta o aluno nem o sorteio; aparece só como badge/chip/quick-filter na aba de questões do admin. Ambas as colunas não são secretas: têm SELECT grant explícito para `authenticated` (grant é por coluna nessa tabela).
 **Motivo** : a base de produção é 100% fechada; converter parte dela para discursiva criaria duplicatas visíveis ao aluno. Um grupo lógico compartilhado resolve dedup e rodízio com uma única chave, simétrica e extensível a N variantes, sem tocar no id das questões nem no histórico. Soft-dedup evita "nenhuma questão encontrada" em disciplinas rasas. A flag de revisão desacopla "publicar a conversão" de "conferir a conversão" sem poluir o enum de `status`.

## ADR-033: Campanhas de e-mail via Resend — segmento definido no banco, opt-out obrigatório

 **Data** : 2026-07
 **Decisão** : E-mail de marketing/reativação sai pela edge function `enviar-campanha-email` (admin-only) usando o endpoint `/emails/batch` do **Resend** — separado do SMTP do Supabase Auth, que continua cuidando só de confirmação de cadastro e recuperação de senha. O **público é definido em SQL**, na função `public.email_publico_alvo(segmento)` (`SECURITY DEFINER`, grant apenas para `service_role`), com quatro segmentos: `sem_assinatura_ativa` (o caso de uso principal — criou conta e não assina hoje), `nunca_assinou`, `ex_assinantes` e `todos`. A prévia de contagem no admin (`admin_contar_publico_email`) chama a MESMA função, então "o número na tela" e "quem recebe" não podem divergir. Filtros aplicados a todos os segmentos: `papel='aluno'`, não banido, sem opt-out e **e-mail confirmado** (`auth.users.email_confirmed_at`) — cadastro não confirmado costuma ser endereço inválido, e hard bounce queima a reputação do domínio. Cada disparo materializa `email_campanha` + uma linha por destinatário em `email_campanha_destinatario` **antes** de enviar; o envio marca linha a linha com o `resend_id`. Isso dá idempotência (UNIQUE `(campanha_id, email)` + status) e permite **retomar** um disparo interrompido — a function para sozinha aos ~100s e fecha a campanha como `parcial` em vez de morrer no meio de um lote. Opt-out não é opcional: `profiles.email_token` (uuid aleatório, não o `id`) alimenta o link público `/descadastrar` e o header `List-Unsubscribe`; se o autor da campanha não colocar `{{link_descadastro}}` no corpo, um rodapé com o link é anexado automaticamente. O opt-out é reconferido no momento do envio, então quem se descadastra entre a montagem da lista e a retomada não recebe. O **layout é um envelope fixo no código** (`envelopeCampanha`), não um campo editável: o admin escreve só o conteúdo do card e a function embrulha no mesmo desenho dos e-mails transacionais (header em gradiente com a logo, card de 560px, rodapé com o opt-out). A tela mostra uma **prévia renderizada pela própria function** (modo `previa`, sem chamar o Resend nem escrever no banco) dentro de um `<iframe sandbox>` — o preview usa o mesmo `montarEmail()` do disparo, então não existe "no preview estava certo".
 **Motivo** : a alternativa (exportar CSV e disparar por fora) perde o vínculo com o estado real da base, não tem opt-out rastreável e reenvia para quem já recebeu quando algo falha no meio. Definir o segmento no banco em vez de no cliente evita a classe de bug mais cara aqui — mandar o e-mail errado para a lista errada, sem desfazer. Personalização por template (`{{primeiro_nome}}` etc.) com escape de HTML mantém o nome vindo do cadastro como dado, não como marcação.

> **Atualização (18/12/2026):** o provedor passou do Resend para o **MillionSend** (API compatível com a do Resend; Starter US$ 9/mês contra o primeiro plano pago do Resend). O código só trocou URL (`https://api.millionsend.com/emails/batch`) e secrets (`MILLIONSEND_API_KEY`, `MILLIONSEND_FROM`); o SMTP do Supabase Auth também vai para `smtp.millionsend.com:587`. A coluna `email_campanha_destinatario.resend_id` manteve o nome e passou a guardar o id do MillionSend. O MillionSend exige `List-Unsubscribe-Post` junto do `List-Unsubscribe`, então o header passou a apontar para a edge function pública `descadastrar-email` (POST grava o opt-out; GET só redireciona para `/descadastrar`). Passo a passo em `docs/campanhas-email.md`.

## ADR-034: Free tier — nível de acesso como função total, paywall fora da rota

 **Data** : 2026-08
 **Decisão** : O paywall total sai do `/dashboard`. `canActivate`/`canActivateChild` do dashboard passam a ter só o `lazyAuthGuard`, e o `subscriptionGuard` é excluído (substituído pelo `nivelPagoGuard`, aplicado apenas em `/imprimir/simulado/:provaId`). No banco, `public.nivel_acesso(uid)` vira a fonte única e **TOTAL** do acesso, devolvendo `gratuito | essencial | avancado` e nunca NULL; `assinatura_tier()` é reimplementada como `nullif(nivel_acesso(uid), 'gratuito')`, preservando o contrato antigo para o `tierAvancadoGuard` e para os gates P0015 de 20260717142000. `tem_assinatura_ativa()` **não muda de semântica** — continua significando "tem acesso pago" e segue protegendo o RLS de `questao`/`alternativa` e, via `tem_acesso_avancado()`, materiais e flashcards, que por isso ficaram bloqueados para o gratuito sem uma linha de alteração. O teto do gratuito é `limite_tentativas_gratuitas()` (3), **vitalício**, aplicado dentro de `iniciar_tentativa` com o novo `ERRCODE P0016` (`free_limit_reached`); o contador `tentativas_gratuitas_restantes()` deriva de `count(*)` sobre `tentativa` (exceto `modo = 'visualizar'`) em vez de uma coluna materializada. `get_status_acesso()` devolve nível e contador num único payload, consumido pelo `SubscriptionService` com o mesmo cache/dedup/TTL de 5 min já usado pelo paywall; `TentativaService.iniciar` invalida esse cache, porque iniciar é o que debita. Na UI, recursos pagos passam a aparecer **bloqueados** no menu (botão com selo PRO que abre o `paywall-modal`) em vez de sumirem, comportamento que também corrige o `essencial`. Avisos e notificações in-app ganham segmentação por nível (`avisos.segmento`, `admin_enviar_notificacao(p_segmento)`), com o broadcast varrendo `profiles` filtrado em vez de `auth.users` cru.
 **Motivo** : forçar pagamento antes de qualquer valor entregue derrubava a conversão de quem ainda não confia na plataforma; o pedido de assinatura passa a acontecer no momento da limitação, não na porta de entrada. Fazer de `nivel_acesso` uma função total elimina o `NULL` ambíguo ("sem acesso" x "não carregou") que já produzia divergência entre `tem_assinatura_ativa` (respeitava a carência de `cancelled`) e `assinatura_tier` (não respeitava), bug corrigido de carona. Derivar o contador do histórico em vez de materializá-lo dispensa coluna nova, backfill e risco de dessincronia — e faz ex-assinantes chegarem naturalmente em 0, o que é o comportamento antifraude desejado. Manter o gate nas RPCs `SECURITY DEFINER` (a escrita direta em `tentativa` já era revogada de `authenticated`) mantém a fronteira de segurança no servidor: os guards Angular viram conveniência de navegação, não proteção. Esconder recurso pago do menu escondia junto o motivo para assinar.

## ADR-035: Troca de formato em tempo de prova — mutação de `tentativa_resposta`, não da prova

 **Data** : 2026-08
 **Decisão** : Onde existe gêmea (ADR-032), o aluno troca a questão pela variante do outro formato durante a execução, via `trocar_formato_questao_tentativa(p_tentativa_id, p_questao_id)` (`SECURITY DEFINER`, dona da tentativa, `REVOKE` de `PUBLIC`/`anon`). A troca é um `UPDATE` de **uma linha** de `tentativa_resposta` (`questao_id` novo; `alternativa_id`, `resposta_texto` e `correta` zerados), preservando `ordem_na_tentativa`. Nada em `prova`/`prova_questao` é tocado: simulados não-nacionais são sempre personalizados e não têm `prova_questao` — as questões da tentativa vivem só em `tentativa_resposta`, que é também de onde resultado, revisão, KPIs de histórico, desempenho por tema e stats de questão já derivam. Guards: questão **intocada** (`respondida_em IS NULL AND enviada_em IS NULL`, senão `P0014`), gêmea `ativa`, não anulada e **ausente da mesma tentativa** (`P0013` — não há UNIQUE em `(tentativa_id, questao_id)`), origem não-nacional, tier Avançado (`P0015`) e modo `simulado`/`estudo`. O payload da questão nova é montado pelo helper interno `montar_questao_tentativa_json(questao, modo, prova, ordem)`, que replica a máscara de gabarito de `iniciar_tentativa` (em `simulado`: `resposta_modelo`/`criterios_correcao` NULL, `pontos_chave` `[]`, `alternativa.correta` NULL). A RPC devolve também o **mapa invertido** da gêmea, para a UI permitir a volta sem refazer `get_gemeas_tentativa` (chamada uma vez ao carregar a tela, só com ids e formato — nunca gabarito).
 **Motivo** : a alternativa óbvia — materializar as duas variantes e escolher na hora de corrigir — duplicaria a linha de resposta e contaminaria denominador da nota, distribuição por tema e `taxa_acerto`. Mutar a linha existente mantém uma resposta por questão lógica e faz todo o resto do sistema acompanhar sem nenhuma mudança: a nota já mistura formatos pela expressão canônica do ADR-031, o rodízio já trata as gêmeas como a mesma questão lógica pelo ADR-032, e a gêmea herda os temas da origem, então o bucket de desempenho não muda. Travar a troca na questão intocada é o que protege o custo de IA já gasto (a discursiva enviada já criou `resposta_correcao`) e o gabarito já revelado em modo estudo — permitir troca depois exigiria estorno de correção, que não existe.

## ADR-036: Monitoramento de acessos por IP — trigger em `auth.sessions` + heartbeat, só observação

 **Data** : 2026-09
 **Decisão** : O histórico de "de onde cada conta é usada" vive em `public.acesso_log`, alimentado por **duas** fontes. (1) Triggers em `auth.sessions` (`AFTER INSERT` e `AFTER UPDATE WHEN NEW.ip IS DISTINCT FROM OLD.ip`) chamando `public.trg_acesso_sessao()` — pega todo login novo e toda troca de IP dentro de uma sessão, server-side, sem depender do frontend e para qualquer cliente; IP e `user_agent` vêm do próprio GoTrue. Todo o corpo do trigger está em bloco `EXCEPTION WHEN OTHERS THEN NULL`: ele roda dentro da transação de login e monitoramento quebrado não pode impedir ninguém de entrar. (2) O RPC `registrar_acesso(p_device_id)`, um heartbeat que o layout do dashboard dispara ao montar e a cada 30 min (`AcessoService`), e que resolve o IP a partir de `cf-connecting-ip` em `current_setting('request.headers')` — header que o Cloudflare na borda do Supabase **reescreve**, então o cliente não o forja; `x-forwarded-for` é fallback e `cf-ipcountry` dá o país sem API externa. Cada linha é uma **janela de presença**, não um evento solto: `registrar_acesso_evento()` consolida eventos do mesmo usuário/IP/dispositivo dentro de 30 min em `ultimo_em`/`eventos`, e o heartbeat se junta à linha criada pelo login preenchendo o `device_id` que ela não tinha. `device_id` é um UUID em `localStorage` — indício, nunca prova, porque o usuário apaga. Sessões nascidas de impersonação de admin são marcadas `impersonado = true` e excluídas de toda análise. A correlação é feita por `public.impersonacao_recente()`, que exige **IP e user agent do admin iguais** aos registrados em `admin_impersonation_log` dentro de 15 min — a sessão do alvo nasce no navegador do próprio admin, então os dois batem; só proximidade temporal marcava por engano o login real do aluno logo depois do atendimento. A marca é herdada por `session_id`, então refresh de IP e heartbeat dentro do atendimento também ficam de fora, e a consolidação de janelas nunca mistura linha impersonada com linha real (`impersonado` entra no critério de casamento). A coluna `admin_id` guarda quem estava impersonando. O heartbeat manda o `session_id` do claim do JWT e o frontend continua não o disparando sob impersonação — a checagem no banco é rede de segurança. A leitura é admin-only: RLS com `is_admin()` para SELECT, nenhuma policy de escrita, e três RPCs `SECURITY DEFINER` (`admin_get_acessos_resumo`, `admin_get_acessos_usuario`, `admin_get_redes_multiconta`) com `REVOKE` de `anon`/`PUBLIC`. Retenção de 180 dias por cron diário (`purgar_acesso_log`). **Nada bloqueia, expira sessão ou avisa o usuário** — a fase atual é só instrumentação.
 **Motivo** : `auth.sessions` já guarda `ip` e `user_agent`, mas é um retrato do agora — a linha morre no logout/expiração — e `auth.audit_log_entries` é purgada pela plataforma; sem tabela própria não existe histórico para comparar. Só o login não bastaria: duas pessoas que entram uma vez e ficam logadas por semanas produzem dois logins e nenhum sinal de uso paralelo, e é a **sobreposição de janelas em redes diferentes** que separa compartilhamento de deslocamento. Por isso o heartbeat, e por isso a consolidação em janelas — que também mantém o volume em ~1–3 linhas por usuário-dia. Agrupar IP por `/24` (v4) / `/48` (v6) em `rede_do_ip()` neutraliza IP dinâmico da mesma casa; ignorar pares de mesmo `device_id` neutraliza wi-fi → 4G no mesmo aparelho. O score exposto na tela é aritmética simples e auditável (redes, dispositivos, países, sobreposições), não classificador: CGNAT de operadora e wi-fi de faculdade produzem falso positivo inevitável, então a decisão fica no julgamento humano com a evidência à vista. Capturar o IP no banco em vez de numa edge function dispensa infraestrutura nova e mantém a única fonte confiável do endereço (o header da borda) fora do alcance do cliente.

## ADR-037: Consumo de IA por aluno — derivado de `resposta_correcao`, sem tabela de uso

 **Data** : 2026-09
 **Decisão** : O ranking de "quem mais usa a IA" (`/admin/ia`) é **derivado** da própria auditoria de correção, não de uma tabela de uso paralela. A RPC `admin_get_ranking_ia_usuarios(p_dias, p_limit)` (`SECURITY DEFINER` + `is_admin()`, `REVOKE` de `anon`/`PUBLIC`) atribui cada linha de `resposta_correcao` ao aluno pela cadeia `resposta_correcao → tentativa_resposta → tentativa.user_id` e agrega correções, tokens (prompt/resposta), custo em USD, falhas e o uso de hoje. `p_dias = 0` significa total histórico; o limite é capado em 200 linhas. Índice de apoio: `resposta_correcao_criado_em_idx`. A tela mostra o cap diário do agente ao lado do uso de hoje, marcando quem já bateu o limite.
 **Motivo** : `resposta_correcao` já é 1:1 com a resposta corrigida e já carrega `tokens_prompt`, `tokens_resposta` e `custo_usd` (ADR-031 + migration `20260708120000`) — uma tabela `ia_uso` seria duplicação com risco de divergir do que foi realmente cobrado pelo provider. Derivar mantém uma única fonte de verdade de custo, faz o número por aluno bater com o agregado de `admin_get_metricas_ia()` por construção, e não custa nada no caminho quente da correção (nenhuma escrita extra na edge function). A atribuição por join é possível porque toda correção nasce de uma tentativa com dono; correções órfãs (tentativa apagada) simplesmente somem do ranking, o que é o comportamento desejado para um painel de consumo.

## ADR-038: Despesas lançadas à mão — lucro = receita líquida − despesa, sem gerador de recorrência

 **Data** : 2026-09
 **Decisão** : O custo da plataforma vive em `public.despesa`, uma linha por gasto, lançada à mão em `/admin/financeiro/despesas`. Cada linha tem `competencia` (a `date` a que o gasto pertence no caixa, não o instante do lançamento), `categoria` de uma lista fechada por CHECK, `valor_centavos` sempre em BRL e um rótulo `recorrencia` (`unica | mensal | anual`). O rótulo **não gera nada**: despesa recorrente é lançada mês a mês, então não existe caminho para dupla contagem entre linha real e linha projetada. A leitura agregada é o RPC `admin_get_resultado_financeiro(p_meses)` (`SECURITY DEFINER`, guard `is_admin()`, `REVOKE` de `anon`/`PUBLIC`), que cruza despesa com a **receita líquida** de `pagamento` — a mesma base do KPI "Líquido no mês", já sem a taxa do Mercado Pago — e devolve mês corrente, acumulado, série dos últimos N meses e quebra por categoria. CRUD é escrita direta na tabela com RLS admin-only nas quatro operações (padrão que `avisos` e `ia_agente` já usam); `criado_por` é preenchido por trigger a partir de `auth.uid()`, e o mesmo trigger congela `criado_em`/`criado_por` no UPDATE.
 **Motivo** : o financeiro só enxergava a entrada, então não respondia "sobrou quanto?" — a pergunta que motivou a tela. Gasto real do BoraMed não tem fonte automática única (Supabase, Vercel, OpenRouter, comissão de afiliado, contador), e integrar cada fornecedor seria construir um ERP para um punhado de linhas por mês; lançamento manual entrega o número hoje e não fecha porta nenhuma. Lucro sobre o **líquido** (e não sobre o bruto) porque a taxa do MP já saiu antes do dinheiro chegar — usar o bruto infla o resultado em ~4%. Valor só em BRL: gasto em dólar entra convertido, com a cotação na observação, porque somar duas moedas na mesma coluna exigiria taxa de câmbio por linha e data, complexidade sem retorno nessa escala. `competencia` como `date` separada de `criado_em` é o que permite lançar em setembro um gasto de agosto sem sujar o mês corrente.

## ADR-039: Webhook do MP nos dois canais — IPN legado como gatilho, cron cobrindo o acesso único

 **Data** : 2026-09
 **Decisão** : O `mp-webhook` passa a aceitar **os dois canais de notificação** do Mercado Pago. O moderno (`?data.id=..&type=..`) vem com `x-signature` e continua validado por HMAC. O IPN legado (`?id=..&topic=..`) **não é assinado pelo MP** e é tratado como *gatilho*: o `topic` é traduzido para o `type` interno (`mpTopicToType`), o estado real vem sempre de um `GET` no recurso da **nossa** conta no MP e o sync é idempotente — nada do corpo é confiado. Como o IPN não tem `action`, suas notificações registram o evento para auditoria mas **nunca** usam o atalho de replay da chave de idempotência (senão só a primeira transição do recurso seria processada). Assinatura **presente e inválida** continua `401`: aí é adulteração. Em paralelo, a `mp-reconciliar-assinaturas` (horária, pg_cron) deixa de olhar só para recorrentes e passa a varrer as intenções de **acesso único** ainda `pendente` com payment criado nas últimas 72h, rodando nelas o mesmo `syncAcessoUnicoPayment`.
 **Motivo** : incidente de 10/09/2026. O IPN sempre morreu em `401` aqui — ruído inofensivo enquanto o canal moderno entregava tudo. Quando o moderno passou a entregar só o `payment.created`, **todo** `payment.updated` do Pix caiu no IPN e sumiu: a intenção do aluno ficou `pendente` para sempre, sem `expirada` para quem não pagou e — o caso caro — sem acesso para quem pagou. Nada cobria esse buraco: o acesso único não tem `preapproval`, então estava fora da reconciliação horária, e o botão "Já paguei" depende do aluno continuar com a tela aberta. Aceitar o canal não assinado não afrouxa a segurança porque a notificação nunca foi a fonte do estado — o `GET` autenticado é; o pior que um POST forjado consegue é nos fazer reconsultar um pagamento nosso e reescrever o mesmo valor. A varredura de 72h cobre boleto (3 dias) sem reler o histórico inteiro a cada hora, e é barata: intenção genuinamente pendente no MP continua pendente aqui, sem escrita.

## ADR-040: Pesquisas in-app — estrutura relacional, resposta por RPC e estrutura congelada na primeira resposta

 **Data** : 2026-09
 **Decisão** : Pesquisas (`pesquisa` → `pesquisa_pergunta` → `pesquisa_opcao`) reaproveitam **a mecânica de entrega dos avisos** (ADR-014): modal no shell do dashboard, verificação uma vez por sessão no `effect()` do `DashboardComponent`, recorte por `segmento` com `nivel_no_segmento()` e dispensa permanente por usuário (`pesquisa_dispensa`, espelho de `avisos_vistos`). Responder **nunca** é obrigatório — só perguntas individuais podem ser, dentro de uma pesquisa que o aluno pode fechar inteira. A resposta não é escrita direto na tabela: passa por `responder_pesquisa(p_pesquisa_id, p_itens)` (`SECURITY DEFINER`), que valida segmento/janela, recusa duplicata pelo `UNIQUE (pesquisa_id, user_id)`, descarta item vazio (pergunta pulada não vira linha) e aborta se faltar obrigatória. As alternativas marcadas vivem em `pesquisa_resposta_item.opcao_ids uuid[]`, não em tabela de junção. **A estrutura congela na primeira resposta**: `admin_salvar_pesquisa` recusa (`P0026`) qualquer payload com `perguntas` numa pesquisa já respondida; o caminho para mudar é `admin_duplicar_pesquisa`, que gera um rascunho novo. O modal espera a fila de avisos esvaziar e o tour de onboarding terminar antes de aparecer.
 **Motivo** : usar as mesmas tabelas dos avisos não servia — aviso é imagem + texto, pesquisa é formulário com tipos, ordem e alternativas. Tabela relacional (e não um `jsonb` de perguntas) porque a tela de resultados conta por alternativa: com `jsonb`, renomear uma opção depois de coletada quebraria a contagem silenciosamente; com `pesquisa_opcao`, o `id` é a identidade e o texto é só rótulo. O array `opcao_ids` em vez de terceira tabela porque a opção só desaparece junto com a pergunta, que já cascateia o item — não existe órfão possível, e a agregação vira um `= ANY`. Escrita por RPC e não por RLS porque "não gravar item vazio", "obrigatória preenchida" e "escolha única aceita uma" são regras de formulário: no cliente elas são conveniência, no servidor são o que garante que o resultado significa alguma coisa. O congelamento é a decisão mais importante: sem ele, apagar uma pergunta depois da coleta apagaria as respostas junto (cascade) e trocar o tipo de uma pergunta deixaria itens antigos num formato que a agregação não lê — o gráfico continuaria desenhando, mentindo. Duplicar é barato e deixa a pesquisa antiga intacta como registro histórico.

## ADR-041: Marca-texto da prova — CSS Custom Highlight API e âncora por offset de texto

 **Data** : 2026-09
 **Decisão** : Grifar trechos da questão durante a resolução é pintado pela **CSS Custom Highlight API** (`CSS.highlights` + `::highlight()`), sem inserir nenhum nó no DOM. A cor é livre (o aluno escolhe no espectro), e como `::highlight()` exige **uma regra de CSS por nome de highlight**, essas regras não moram no `styles.css`: são escritas em tempo de execução, uma por cor em uso, numa folha `<style data-bm="grifos">` — o mesmo motivo leva o cursor de caneta para `[style.cursor]` em vez de classe. A cor do texto por cima do grifo é calculada por contraste WCAG, não fixada. A escolha da cor é uma **grade de 44 cores renderizada na página**, e não o `<input type="color">` do sistema: o popup nativo é UI do navegador, ancorada no input, e o estojo mora no canto inferior da tela — lá ele abria cortado, para fora, sem nada no CSS que pudesse reposicioná-lo. O grifo é ancorado por **intervalo de caracteres dentro de um bloco lógico** (`enunciado`, `apoio`, `alt:<alternativa_id>`) — não por nó, XPath ou id de elemento. O estado vive no `localStorage` por tentativa (`bm_grifos_<tentativa_id>`), nunca no banco, como as alternativas riscadas. O modo marca-texto é **explícito** (botão no dock flutuante ou atalho `G`): enquanto ativo, a seleção de texto é o gesto que grifa, o long press que risca alternativa fica desligado e o `select-none` das alternativas vira `select-text`. A álgebra de intervalos (aplicar, apagar, fundir, cortar ao meio) é função pura, testada em unitário; DOM e storage ficam fora dela. Sem suporte à API, a prova renderiza normal e o grifo segue sendo gravado, só não aparece.
 **Motivo** : o enunciado é Markdown renderizado pelo `ngx-markdown`. Envolver o trecho selecionado em `<mark>` — o que rangy, web-highlighter e afins fazem — significaria cortar nós de texto dentro de uma árvore que o Angular re-renderiza a cada troca de questão (o `QuestaoCardComponent` é reaproveitado, não recriado), com grifo sobreposto gerando `<mark>` aninhado e marcação do enunciado corrompida na primeira mudança de conteúdo. As duas bibliotecas também estão sem release recente. A Highlight API é baseline desde junho/2025 e resolve o problema na raiz: o DOM não muda, então nada quebra — e repintar depois do re-render é só remontar os `Range`. A âncora por offset é o que torna essa repintura possível: nó do DOM morre no re-render, offset de caractere não, então o mesmo grifo vale depois do F5, ao voltar para a questão e ao retomar a tentativa dias depois. O modo explícito existe pelo conflito de gesto no toque: segurar uma alternativa já significa "riscar", e a seleção nativa do sistema abriria por cima. Storage local e não banco porque grifo é apoio de leitura do aluno naquela prova — não entra em nota, resultado, revisão nem estatística de questão, e sincronizar cada traço geraria escrita por seleção sem nada em troca.

## ADR-042: Caderno de Erros — estado próprio fora de `tentativa`, refazer avulso nunca grava histórico

 **Data** : 2026-09
 **Decisão** : "Errada" não ganhou coluna nova — é derivada por RPC (`get_caderno_erros`, `get_caderno_erros_resumo`) com a mesma convenção já usada em `get_desempenho_por_tema` (ADR de métricas de abertas): resposta mais recente do aluno para a questão, em tentativa `finalizada` e `modo <> 'visualizar'`, nota abaixo de 70. O único estado novo é `caderno_erro_status` (`pendente`/`dominada` por aluno+questão, mais o resultado do último "refazer"), escrito só por RPC `SECURITY DEFINER`, sem grant de INSERT/UPDATE/DELETE para `authenticated` — mesmo hardening de `tentativa`/`tentativa_resposta` (ADR de segurança do gabarito). "Refazer avulso" (`responder_questao_avulsa`) corrige na hora e atualiza esse status, mas **nunca** grava em `tentativa`/`tentativa_resposta`: o histórico e as métricas de desempenho do aluno ficam exatamente como estavam antes do refazer, só a UI do caderno muda. "Gerar simulado com os erros" é o caminho oposto — vira uma tentativa de verdade, contando no histórico — implementado como parâmetro novo (`p_apenas_erros`) em `gerar_simulado_personalizado` em vez de uma função irmã, porque duplicar o dedup por `grupo_equivalencia_id` e o gate de tier já frágeis (função redefinida muitas vezes) era mais risco que estender a assinatura existente com um parâmetro opcional no final. `get_questao_para_refazer` mascara `alternativa.correta` e toda narrativa de gabarito antes da resposta — o front reconstrói o destaque visual localmente a partir do `alternativa_correta_id` devolvido por `responder_questao_avulsa`. O feedback pós-resposta na tela de refazer não tem UI própria: reaproveita o mesmo padrão do `QuestaoCardComponent` em modo `estudo` já usado no resto do app (cor nas alternativas + `QuestaoExplicacaoComponent`), sem caixa/badge de "acertou/errou" adicional. Questões discursivas (`resposta_aberta_curta`) ficam de fora do Caderno de Erros por enquanto — filtradas em `get_caderno_erros`/`get_caderno_erros_resumo` — para não misturar o fluxo determinístico do refazer avulso com a correção por IA.
 **Motivo** : misturar "refazer" com a máquina de tentativa/histórico contaminaria as métricas que o aluno já confia (taxa de acerto por tema, evolução de nota) com respostas de treino avulso — o pedido explícito era poder errar de novo sem punição estatística. Guardar só o status derivado (não uma cópia das questões erradas) evita duas fontes de verdade: se o aluno acerta a questão de novo numa tentativa de verdade depois, `get_caderno_erros` já para de listá-la sozinho, sem precisar sincronizar `caderno_erro_status`. Mascarar o gabarito em `get_questao_para_refazer` foi ajuste feito após a primeira implementação expor `correta` sem necessidade (o componente de questão já sabia reconstruir o destaque a partir da resposta do refazer) — deixar o valor real ali só vazava a resposta no payload de rede antes do aluno tentar.
# ADR-042: MCP OAuth para autoria de conteúdo editorial

**Decisão:** oferecer um endpoint MCP remoto Streamable HTTP na Edge Function `boramed-mcp`, autenticado com OAuth 2.1/PKCE do Supabase Auth e consentimento em `/oauth/consent`. O servidor revalida o token e autoriza apenas `arthurcoelho3524@gmail.com` com papel admin ativo. A leitura usa o acervo editorial com privilégio de admin. Escritas privilegiadas usam a service role somente dentro da função; cada registro criado recebe autoria em `mcp_created_content`, tabela com RLS e grants revogados para clientes. Toda atualização ou exclusão exige uma correspondência de tipo, ID e proprietário nessa tabela. Flashcards continuam passando pelas RPCs existentes de criação/atualização para preservar as regras de domínio.

**Motivo:** permitir que o responsável editorial use diferentes clientes de IA com login e consentimento OAuth, sem compartilhar credenciais de banco. A autorização por e-mail e papel é repetida no servidor a cada requisição, independente da tela de consentimento. O registro privado de autoria evita que os métodos MCP alterem conteúdo preexistente, mesmo quando o token pertence a um admin. A URL do servidor e o inventário de ferramentas ficam em [`docs/mcp-conteudo.md`](mcp-conteudo.md).

## ADR-043: Gabaritos extraoficiais via RPC, sem grant de tabela para anon; respostas só com conta

 **Data** : 2026-11
 **Decisão** : os gabaritos (`gabarito_prova` + `gabarito_prova_questao`) são lidos pelo público, inclusive sem sessão, mas as tabelas ficam com RLS admin-only e **sem nenhum grant para `anon`**. A leitura passa só por RPCs `SECURITY DEFINER` que filtram `status = 'publicado'`. Anon executa apenas `listar_gabaritos_provas` e `get_gabarito_prova_vitrine` (prova e contagens, sem letras). As respostas (`get_gabarito_prova`) exigem conta, e a página pública `/gabaritos/:slug` é uma vitrine com convite ao cadastro (decisão de produto de 05/11: o gabarito é isca de cadastro). O destino é preservado no `localStorage`, porque o template de confirmação de e-mail fixa `next=/dashboard`. A escrita é feita só por `admin_salvar_gabarito_prova` (folha inteira numa transação), `admin_publicar_gabarito_prova` e `admin_excluir_gabarito_prova`. As páginas públicas usam `RenderMode.Server` (não prerender), com `PendingTasks` + `TransferState` no service. A conferência de nota do aluno é feita no cliente. **Cadernos (2026-11-05, evolução):** uma prova pode ter vários cadernos, cada um com folha própria (`gabarito_prova_caderno`; `gabarito_prova_questao` passa a `(caderno_id, numero)`). O modelo é "cabeçalho + N folhas" e não "N gabaritos", para manter um único link, uma única notificação/e-mail e uma única vitrine por prova. A vitrine pública traz só os nomes dos cadernos, nunca letras, e o aluno escolhe o caderno antes de ver respostas, porque chutar um daria nota errada.
 **Motivo** : uma policy `anon` com `status = 'publicado'` também resolveria, mas dependeria de uma única camada que o `db pull` já reabriu antes (grants default). Com RPC, um grant re-emitido por engano ainda não expõe o rascunho. Prerender congelaria a lista no build, e o valor do recurso é publicar "antes do oficial", sem esperar deploy; SSR por requisição também entrega título/OG da prova no preview do WhatsApp. `PendingTasks` é necessário porque o SSR zoneless não espera promises soltas, e sem `TransferState` a hidratação refaria a RPC e piscaria o skeleton. Nota no cliente porque quem tem as respostas já está logado e as recebeu: não há o que proteger no cálculo. Bloquear pelo grant da RPC, e não só na tela, garante que a anon key não leia as respostas pela API. As letras borradas da vitrine são falsas.

## ADR-044: Minhas notas — regulamento relacional por período, cálculo no cliente, lançamento por RPC

 **Data** : 2026-11
 **Decisão** : a composição de nota de cada período fica em quatro tabelas relacionais (`notas_regulamento` → `notas_eixo` → `notas_dimensao` → `notas_item`, com `pai_id` para partes de um item), e a nota do aluno em `notas_lancamento (user_id, item_id)`, sempre num item-folha. A árvore é gravada inteira por `admin_salvar_notas_regulamento`, que preserva ids (itens que continuam mantêm as notas dos alunos) e exclui o que sumiu do payload. O MCP herda os ids casando por sigla/tipo/nome antes de salvar. Estrutura com RLS admin-only e sem grant para `anon`; o aluno lê por `get_minhas_notas` e escreve só por `salvar_nota_lancamento`, que valida folha, intervalo e regulamento publicado do período do perfil. Um publicado por período (índice único parcial); publicar arquiva o anterior. O cálculo de situação, metas e insights é feito no cliente (`notas-calculo.util.ts`), puro e testado.
 **Motivo** : JSON único por regulamento seria mais simples de editar, mas a nota do aluno precisa de uma chave estável por avaliação, que sobreviva a correções de texto e de peso no regulamento; ids relacionais dão isso e deixam o banco recusar nota acima do peso. O cálculo é determinístico, barato e muda a cada tecla. No cliente, o recálculo é instantâneo e não gasta CPU do free tier; o servidor só guarda números validados.

