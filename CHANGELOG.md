# Changelog

## 2026-12-31 | Funcionalidade | Guia "provas antigas da Afya"

- Guia novo em `/guias/provas-antigas-afya` para quem procura provas antigas da Afya no Google: o que dá para aproveitar delas, onde falham e como treinar no modelo com questões autorais. Diz com todas as letras que o BoraMed não tem provas da Afya.
- As 39 páginas de medicina Afya linkam para ele. Sitemap com 52 endereços.
- A descrição do guia "Simulado no modelo da Afya" passava de 155 caracteres e foi encurtada. Teste novo confere o tamanho de título e descrição de todos os guias.
- Docs: [`docs/seo.md`](docs/seo.md#páginas-de-medicina-afya).

## 2026-12-31 | Funcionalidade | Páginas de medicina Afya para o Google

- 39 páginas públicas novas para o aluno da Afya achar o BoraMed no Google: uma de entrada (`/medicina-afya`), uma por período (1º ao 8º) e uma por disciplina (30, de HAM I a IESC VIII).
- Cada disciplina mostra os temas com questões e quantas tem cada um, como treinar para a prova e perguntas frequentes. Período ou disciplina inexistente dá 404.
- O sitemap passou de 12 para 51 endereços.
- Os números vêm de um retrato do acervo salvo no repositório, sem consulta ao banco na página. Sem migration.
- Docs: [`docs/seo.md`](docs/seo.md#páginas-de-medicina-afya).

## 2026-12-28 | Mudança | Aurora na tela de correção do simulado

- Enquanto as discursivas são corrigidas, no fim do simulado, a Aurora aparece lendo no lugar do círculo girando.
- Com movimento reduzido, o anel dela continua girando enquanto trabalha (aqui, no chat e na correção de cada resposta) e os olhos ficam parados.

## 2026-12-28 | Mudança | Aurora pisca na barra lateral

- A bolha da Aurora na barra lateral pisca, como no chat. Quem usa o aparelho com movimento reduzido continua vendo ela parada.

## 2026-12-28 | Funcionalidade | Lápis: escrever e desenhar por cima da questão

- Durante a prova, o aluno pode escrever e desenhar sobre a questão e na área cinza em volta, com a caneta do iPad, o dedo ou o mouse. O lápis fica no estojo, acima do marca-texto.
- Ferramentas: lápis, pincel transparente, formas (retângulo, círculo, seta e linha), texto digitado, mover e borracha. Desenhar com o lápis e segurar parado no fim transforma o traço em forma perfeita (linha, seta, retângulo, triângulo, losango, círculo ou elipse). Cinco espessuras, três cores à mão e um painel com grade de cores, vermelho/verde/azul e código hex. Desfazer, refazer e limpar.
- Depois que a caneta toca a tela, ela escreve e o dedo rola a página. Com o lápis na mão o toque não responde a questão; é preciso guardá-lo.
- Para sair do lápis: `Esc`, clicar fora da folha (cabeçalho ou menu) ou o botão Fechar. Uma dica na tela mostra o caminho.
- Atalhos: `L` lápis, `P` pincel, `F` formas, `T` texto, `V` mover, `Shift + L` borracha, `Ctrl + Z` desfaz, `Ctrl + Shift + Z` refaz, `Esc` guarda. `Shift` ao desenhar uma forma faz quadrado, círculo ou linha reta. O `Esc` passa a guardar também o marca-texto, na prova e na revisão.
- O rascunho é provisório: sobrevive ao recarregar, some ao finalizar ou fechar a aba, não aparece na revisão e nunca vai para o banco.
- Dependência nova: `perfect-freehand` (MIT, 2 KB). Sem migration.
- Docs: [`docs/business-rules.md`](docs/business-rules.md) e ADR-047 em [`docs/architecture.md`](docs/architecture.md).

## 2026-12-28 | Mudança | Microfone da Aurora desligado

- O botão de falar saiu do chat: a transcrição do navegador errava demais. O código ficou guardado, e a política de privacidade deixou de citar o áudio.

## 2026-12-28 | Mudança | Aurora em destaque na barra lateral

- No computador, a Aurora aparece com a bolha branca cheia e o nome em branco, sem fundo próprio. No gratuito ela deixa de ficar apagada e segue com o selo do plano.

## 2026-12-28 | Funcionalidade | Microfone na Aurora

- O aluno pode falar a pergunta: o navegador transforma a voz em texto no campo, e ele confere antes de enviar. Não aparece em navegador sem o recurso (Firefox).
- A política de privacidade explica que o áudio não passa pelo BoraMed.

## 2026-12-28 | Mudança | Aurora pesquisa em toda a web

- A busca deixou de ser limitada a uma lista de sites. A Aurora dá preferência a órgão de saúde, sociedade médica e artigo científico, e o aluno continua vendo as páginas consultadas.
- No chat, no admin, no convite do plano e na política de privacidade, "fontes oficiais" virou "na web".

## 2026-12-28 | Funcionalidade | Aurora: chat de estudo para Essencial e Avançado

- **Nova aba Aurora**, logo abaixo de Simulados: conversa sobre a matéria, o desempenho, as notas e os erros do aluno. No Avançado, também monta simulado e cria flashcards.
- **Pela questão:** na revisão, o aluno abre a conversa já com a questão que errou.
- **Fontes oficiais:** para o que muda com o tempo (vacina, diretriz, rastreio), ela pesquisa em páginas oficiais, e o aluno acompanha a pesquisa no chat e abre as páginas consultadas.
- **Limites** por sessão de 5 horas e por semana, em porcentagem, maiores no Avançado.
- **Avaliação em estrelas** com relato opcional: em cada correção e uma geral no topo do chat.
- **Admin:** a página da IA virou um painel com uso, avaliações, limites, alunos e configuração, com filtros por tempo, plano, período e cidade. O ranking antigo saiu.
- **Menu:** no celular, a Aurora fica no menu do perfil. Itens pagos mostram o plano em que começam.
- Política de privacidade e termos citam o uso de IA, os serviços envolvidos e o que é enviado.
- Migration `20261228230000_aurora_chat` e função nova `aurora-chat`. Secret opcional: `AURORA_CHAT_API_KEY`.
- Docs: [`docs/aurora-chat.md`](docs/aurora-chat.md).

## 2026-12-27 | Funcionalidade | Notificações automáticas e sino que se lê ao abrir

- **Abrir o sino marca tudo como lido.** O contador zera na hora, as novas mantêm o ponto enquanto o painel está aberto e o botão "Marcar todas" saiu. O suporte dentro da conta do aluno não marca nada.
- **Avisos novos:** conta criada, conquista desbloqueada, conteúdo novo do período (no máximo um por dia) e plano vencendo ou vencido.
- **Progresso:** ao fechar um simulado, o aluno é avisado de semanas seguidas, melhor nota, marco de questões e dias de treino na semana. Na segunda, às 9h, recebe o resumo da semana.
- **Medição:** o clique em cada aviso passa a ser registrado (`clicada_em`).
- **Textos curtos:** toda notificação automática tem um título e no máximo uma linha, inclusive as antigas.
- **Correção:** o aviso da comunidade no WhatsApp não abria o link, porque o sino só aceitava rota interna. Agora links `https` abrem em outra aba.
- Docs: `docs/notificacoes.md`.

## 2026-12-27 | Correção | Um modal na tela por vez

- Dois modais não aparecem mais um sobre o outro. Quando um segundo abre, o primeiro sai de cena com o fundo escuro dele e volta, com o que já estava preenchido, quando o segundo fecha.
- Na entrada do app aparece no máximo um modal automático, nesta ordem: dados obrigatórios, tour, aviso, pesquisa. O que ficou para trás aparece na próxima entrada. Antes o aviso abria por cima do tour.
- Aviso que chega com outro modal aberto (suporte, tutorial, planos) espera ele fechar.
- Um Esc fecha só o modal da frente. Antes fechava todos e podia marcar como visto um aviso que a pessoa não leu.
- Todo modal novo deve usar a diretiva `appModal`.
- Docs: [`docs/design-system.md`](docs/design-system.md), [`docs/business-rules.md`](docs/business-rules.md).

## 2026-12-27 | Remoção | Comentários públicos nas questões

- A seção de comentários saiu da tela de prova: foram 2 comentários desde junho, e não havia tela para moderar denúncias.
- Só o frontend mudou. As tabelas `questao_comentario*` e as RPCs continuam no banco, com os dados. A explicação das questões e os comentários da equipe nos gabaritos seguem iguais.

## 2026-12-24 | Funcionalidade | E-mails automáticos: vencimento, renovação, aprovação, ativação e saudade

- Cinco fluxos novos na mesma fila do pagamento recusado: plano vencendo, renovação recusada, pagamento aprovado, ativação de quem nunca fez simulado e inatividade.
- O de inatividade só sai em período letivo (`email_periodo_letivo`). Convites respeitam descadastro, horário (9h às 20h) e limite semanal.
- A função `email-recusa` virou `email-automacao`. Nada sai para aluno sem o secret `EMAIL_AUTOMACAO_ATIVO=true`.
- Migration `20261224174500_email_automacao`.
- Docs: [`docs/emails-automaticos.md`](docs/emails-automaticos.md).

## 2026-12-24 | Funcionalidade | E-mails com novo visual e fluxo de pagamento recusado

- Todos os e-mails (campanhas, gabarito, confirmar conta, redefinir senha) usam o mesmo padrão: gravura em pontilhado por assunto, logo maior, título grande e um botão. Layout em `_shared/email-layout.ts`; imagens em `frontend/public/brand/email/`.
- O link de descadastro voltou ao rodapé dos e-mails de marketing.
- Novo fluxo para quem teve o pagamento recusado e não assinou: e-mails em 1h, 24h e 3 dias, que param quando a pessoa paga ou se descadastra. Migration `20261224165037_email_recusa`.
- Exige: site publicado antes das funções (as imagens saem dele), deploy de `enviar-campanha-email`, e colar os templates de `supabase/email-templates/` no painel do Supabase Auth.
- Docs: [`docs/campanhas-email.md`](docs/campanhas-email.md).

## 2026-12-22 | UI | Todos os campos do sistema no novo design

- Campos de texto, seletores e caixas de texto do app do aluno, do login e do admin têm agora a mesma altura, cantos mais suaves e um contorno leve no lugar da borda. Antes cada tela tinha o seu estilo, e texto e seletor lado a lado ficavam com alturas diferentes.
- O foco é sempre azul; havia roxo no admin e verde no suporte.
- O estilo vem de uma classe só, `.bm-input` (`styles.css`).
- Docs: [`docs/design-system.md`](docs/design-system.md).

## 2026-12-22 | UI | Filtros dos Treinos nacionais alinhados

- A busca e os filtros de subtipo, período e matéria ficaram na mesma altura, no estilo de pílula (`pilula` agora também em `app-ui-multiselect`). Antes a busca aparecia desalinhada dos seletores.

## 2026-12-22 | Funcionalidade | Filtro de período nos flashcards

- A biblioteca de flashcards ganhou o filtro "Período", que vale para Oficiais, Meus decks e Comunidade.
- Cada deck pode ser ligado a um período (1º ao 12º) no editor do aluno, no admin e pelo MCP de conteúdo. O período aparece no card do deck.
- O período e a ordenação da Comunidade usam a nova versão em pílula do select (`pilula` em `app-ui-select`), no estilo dos filtros de Materiais.
- Deck sem período é geral e aparece em qualquer filtro. Os decks que já existiam começam assim, até serem classificados.
- Migration `20261222120000_flashcards_periodo`; o MCP de conteúdo exige deploy da função `boramed-mcp`.
- Docs: [`docs/business-rules.md`](docs/business-rules.md), [`docs/mcp-conteudo.md`](docs/mcp-conteudo.md).

## 2026-12-22 | Funcionalidade | Decks oficiais pelo MCP de conteúdo

- `criar_deck_flashcards` e `atualizar_deck_flashcards` aceitam `oficial`: com `true`, o deck aparece em "Decks oficiais", sem autor, igual ao criado pela aba de admin. Só admin, com validação no servidor.
- Na atualização, sem o campo o deck continua como está. Sem migration nova; exige deploy da função `boramed-mcp`.
- Docs: [`docs/mcp-conteudo.md`](docs/mcp-conteudo.md).

## 2026-12-21 | Funcionalidade | Temas com CRUD completo no MCP de conteúdo

- O MCP de conteúdo (conta do Arthur) agora cadastra, edita e exclui qualquer tema, inclusive subtemas, disciplina e tipos de prova.
- Também vincula e desvincula qualquer questão do acervo a um tema, não só as que ele criou pelo MCP, e pode trocar todos os temas de uma questão de uma vez.
- Ferramentas novas: `listar_temas`, `obter_tema`, `criar_tema`, `criar_temas_em_lote` (até 1000 de uma vez, sem duplicar), `atualizar_tema`, `excluir_tema`, `vincular_questoes_tema`, `desvincular_questoes_tema` e `definir_temas_questao`.
- Excluir um tema não apaga questões. Sem migration nova; exige deploy da função `boramed-mcp`.
- Docs: [`docs/mcp-conteudo.md`](docs/mcp-conteudo.md).

## 2026-12-19 | Correção | Tutorial em vídeo voltou a tocar no iPhone

- No Safari (iPhone e Mac), o "Como usar" abria e o vídeo ficava parado em 00:00 sem baixar nada. A causa real era o `preload="none"` num vídeo criado por JavaScript: o WebKit escolhe a fonte só no `play()`, suspende o carregamento e esquece o pedido de tocar.
  - Agora o `preload` passa para `auto` no clique, e nada baixa antes dele.
  - A troca de ordem do mp4 com o webm feita mais cedo não era a causa, mas fica: o mp4 é o formato que todo navegador toca.
- Defeito reproduzido e correção conferida no WebKit (motor do Safari) com o app local. O script do teste está em `BoraMed-videos/testar-modal-webkit.cjs`.

## 2026-12-19 | Correção | Estorno de Pix não tirava o acesso

- Quando um pagamento por Pix era estornado no Mercado Pago, o BoraMed ignorava o aviso e o aluno continuava com acesso até o fim do período.
  - O aviso de estorno chega com o mesmo tipo do aviso de aprovação (`payment.updated`), e o webhook o tratava como repetido.
  - Agora o webhook diferencia os avisos pelo identificador de cada notificação. Reenvios do mesmo aviso continuam ignorados.
- Detalhes em [`docs/architecture.md`](docs/architecture.md) (decisão sobre os dois canais de notificação do `mp-webhook`).

## 2026-12-19 | Correção | Tutorial em vídeo travado no iPhone

- No iPhone, o "Como usar" abria e o vídeo ficava parado em 00:00 sem começar. Agora o H.264 (mp4) vem primeiro, e o AV1 (webm) fica só de reserva para navegador sem H.264.
  - Provável causa: o iPhone com AV1 por hardware escolhia o webm, que o Safari não tocou.

## 2026-12-19 | Funcionalidade | Tutoriais em vídeo em cada módulo

- Simulados, Treinos nacionais, Flashcards, Materiais, Minhas notas, Caderno de Erros, Histórico, Gabaritos, Competitivo e Conecte sua IA ganharam um link discreto "▶ Como usar" abaixo do título.
  - O link abre um vídeo de 30 s a 1 min que mostra onde clicar e o que acontece.
  - As telas são reais, com destaque no que está sendo explicado, legenda e trilha.
- O vídeo abre num modal e já toca. No celular, o modal sobe de baixo como uma folha. Fecha no X, no Esc ou tocando fora, e pausa ao fechar.
- Nada é baixado antes do clique. Os arquivos (AV1 ou H.264, de 2,5 a 11 MB) são servidos pela CDN da Vercel com cache longo e versionado.
- Docs: [`docs/ui/tutoriais.md`](docs/ui/tutoriais.md). Para fazer ou alterar um vídeo, use a skill `videos-boramed`.

## 2026-12-19 | Funcionalidade | Vídeo de apresentação na landing

- Nova seção "O BoraMed em um minuto." logo depois das dores, com o vídeo de apresentação da plataforma. O vídeo tem 60 segundos e roda sem som.
- O vídeo toca sozinho, mudo, enquanto está na tela, e pausa ao sair dela. O botão de pausa fica no canto. Com "reduzir movimento" ou economia de dados ligada, o vídeo espera o clique.
- Os arquivos são servidos pela CDN da Vercel e só baixam quando o vídeo começa a tocar. Computadores recebem 1080p e celulares recebem 720p (4 a 7 MB), em AV1 quando o aparelho suporta.
- Docs: [`docs/ui/landing.md`](docs/ui/landing.md#vídeo).

## 2026-12-18 | Melhoria | Carregamento da landing e da área logada

- A landing usa fontes locais, gravuras ajustadas ao canvas e logos responsivos. O navegador pode reutilizar arquivos versionados entre visitas.
- O painel reaproveita o perfil e as notificações, antecipa o download dos módulos de entrada e carrega suporte, conversas e modais conforme o uso. A execução de simulados só é pré-carregada na seção de simulados.
- A separação de estilos dos gabaritos e a redução das importações de validação e monitoramento diminuem os arquivos enviados ao navegador.
- Na [medição móvel local](docs/ui/performance.md), o volume de dados caiu 20% na landing e 32% no painel. O painel passou de 30 para 17 chamadas REST. A medição inclui login, simulados e histórico e pode ser repetida com Playwright.

## 2026-12-18 | Funcionalidade | Cidades no Competitivo

Novo painel "BoraMed pelo Brasil" abaixo do "Desafio de hoje": total de cidades e ranking pela taxa de acerto nos simulados finalizados (as 5 melhores, com barra e selo "Sua cidade"; cidade do aluno fora do top 5 aparece com a posição real). A cidade só entra com ao menos 2 estudantes e 50 questões respondidas; as demais aparecem em chips. Nenhuma quantidade de estudantes ou de questões é exibida. Nova RPC `get_ranking_cidades()` (migration `20261218230000_ranking_cidades.sql`) que devolve só agregados e códigos de cidade. Docs: `docs/business-rules.md` e `docs/ui/competitivo.md`.
- Arte de pódio igual ao ranking de pessoas: coroa e anel no top 3, manto no 1º.

## 2026-12-18 | Melhoria | Admin usa a bolha da Aurora

- O item "IA · Aurora" do menu do admin, o cabeçalho da página de IA e o bloco "Gasto com IA (Aurora)" do Financeiro trocam o ícone genérico de brilho (e o ✦) pela bolha da Aurora (`app-aurora-bolha`), a mesma que o aluno vê na correção. No menu roxo ela fica branca com os olhos no roxo da barra.
## 2026-12-18 | Correção | Financeiro do admin com contagens coerentes

- O mês do financeiro passa a ser o de Brasília: venda depois das 21h do último dia não cai mais no mês seguinte.
- "Assinaturas ativas" virou "Alunos pagantes" e passa a contar quem cancelou a renovação mas ainda tem acesso pago.
- "Novos no mês" conta só a primeira compra do aluno; recompra do mensal avulso não conta mais como nova.
- "Cancelamentos no mês" virou "Saídas no mês": inclui quem deixou o acesso acabar sem renovar (Pix, semestral), que antes nunca aparecia.
- A legenda da receita do mês mostra os pagamentos do mês, e não mais o total histórico.
- Docs: `docs/business-rules.md`.

## 2026-12-18 | Melhoria | Início: cartão de saudação sem vão no celular e no iPad em pé

- Até 1023px o cartão de saudação deixa a altura mínima de 16rem e fica com a altura do conteúdo (256 → 208px no celular): o botão "Novo simulado" vem logo abaixo do texto. No desktop, onde divide a linha com "Sua semana", nada muda.

## 2026-12-18 | Correção | MRR do admin conta só assinatura que renova sozinha

- O MRR e a previsão de 30 dias somavam compras de 1 mês do plano mensal (Pix ou o mensal de pagamento único), que acabam sem renovar. Agora contam só assinaturas com cobrança automática no Mercado Pago ou no Asaas.
- Docs: `docs/business-rules.md`.

## 2026-12-18 | Funcionalidade | Conecte sua IA liberado para os alunos do Avançado

O secret `MCP_ALUNO_ABERTO=true` foi ligado no servidor e `mcpAluno: true` em produção, nesta ordem. O cartão no menu, a página "Conecte sua IA" e o item na landing e em /planos aparecem para todos. Quem não tem o Avançado vê a oferta do plano. O aluno conecta a IA em `https://www.boramedoficial.com.br/ia`.

## 2026-12-18 | Funcionalidade | Assinatura mensal no cartão passa a ser pelo Asaas

- A conta do Asaas foi aprovada e a assinatura mensal no cartão sai do Mercado Pago: o botão "Assinar com cartão" leva o aluno à página de pagamento do Asaas. Pix e planos semestrais continuam no Mercado Pago.
- Assinaturas antigas do Mercado Pago seguem como estão até o aluno cancelar.
- Docs: `docs/asaas-assinatura.md`.
## 2026-12-18 | Melhoria | Menu do avatar: logos do ChatGPT e do Claude em "Conecte sua IA"

- O item "Conecte sua IA" do menu do avatar (celular e iPad em pé) troca o ícone de tomada pelos logos oficiais do ChatGPT e do Claude, os mesmos da página.
- O menu passa a ter a largura do maior item: ancorado no avatar, ele encolhia até 160px e quebrava "Conecte sua / IA".

## 2026-12-18 | Funcionalidade | Cupom vale na assinatura mensal no cartão (Asaas)

- Com o Asaas ligado, o aluno que aplica um cupom no plano mensal pode assinar no cartão: paga o valor com desconto pelo período do cupom e depois a assinatura segue no preço cheio. O checkout avisa isso antes do pagamento.
- **Período do cupom configurável:** novo campo "Meses com desconto" em Gestão → Cupons (padrão 1 mês, até 12).
- **Comissão:** conta só sobre as cobranças dentro do período do cupom. Pix e semestral não mudam.
- **Correção:** aplicar o cupom logo que o checkout abria podia deixar dois formulários de Pix na tela.
- Docs: `docs/asaas-assinatura.md`, `docs/business-rules.md`.
## 2026-12-18 | Melhoria | Celular e iPad: toque, larguras e telas mais enxutas

- **iPad em pé:** até 1023px a navegação passa a ser a do celular (barra de baixo + menu do avatar). Com a barra lateral sobravam 580px de conteúdo e o resultado do simulado, o histórico e Simulados espremiam texto em colunas de uma palavra. A aba de suporte e o estojo do marca-texto sobem acima da barra nessa faixa.
- **Histórico:** gráfico e "Desempenho por tema" empilham até 1279px (no iPad deitado a coluna de temas tinha ~300px). **Simulados:** o nome dos últimos simulados quebra em até duas linhas em vez de ser cortado, e as três colunas só a partir de 1024px.
- **Alvos de toque:** classe nova `bm-alvo` (44px de área sem mudar o desenho) no sino, no avatar, em links de voltar e "Ver …", no breadcrumb, em "Selecionar com questões", "Adicionar anotação" e Embaralhar. Quantidade de questões, busca de tema, nome da prova, Imprimir da revisão e a grade questão por questão do resultado sobem para 44px.
- **Retorno ao toque:** link e botão que só tinham `hover:` passam a apagar ao toque (regra global em `styles.css`).
- **Perfil:** conquistas mostram as desbloqueadas e completam a dezena, com "Ver todas as N conquistas" (6.214px → 2.869px no celular); o cartão de Protetores ocupa a linha toda em vez de ficar sozinho.
- Docs: `docs/design-system.md` (Toque e Navegação).

## 2026-12-18 | Feature | Conecte sua IA: o aluno Avançado usa o BoraMed dentro do ChatGPT, do Claude ou de outra IA

- **O que o aluno faz:** conecta a própria IA à conta (OAuth, autorização na tela de consentimento no visual novo) e, pelo chat, consulta desempenho e notas, gera simulados (sorteio no servidor, a IA recebe só o link), revisa um simulado finalizado por vez com gabarito e explicação, cria decks de flashcards privados e lê os gabaritos extraoficiais já publicados. Materiais ficam de fora.
- **Página "Conecte sua IA":** benefícios no topo, pedido copiável para a própria IA ensinar a conectar (sem tutorial com prints, que envelhece), uso do dia e conexões autorizadas com "Revogar acesso". Entrada por um cartão de vidro na sidebar, acima de Notificações; fora do Avançado o cartão abre a oferta do plano.
- **Servidor:** edge function nova `boramed-mcp-aluno` com o token do próprio aluno (nunca service role), 9 ferramentas, cota de 200 pontos por dia (renova à meia-noite de Brasília) cobrada só quando a ferramenta dá certo. Migration `20261218162335_mcp_aluno.sql`: tabela `mcp_aluno_uso` (RLS), `mcp_aluno_autorizar`, `mcp_aluno_uso_hoje` e `mcp_revisar_tentativa` (só a tentativa finalizada do próprio aluno, plano checado no banco).
- **Atrás de flag:** `environment.mcpAluno` (tela, landing e /planos) e o secret `MCP_ALUNO_ABERTO` (servidor). Desligadas, só admin usa. Abrir: primeiro o secret, depois a flag da tela.
- **Testes:** unitários (página, cartão, serviço, consentimento, guard, flag em /planos e landing), Deno (porta de acesso, cota, payloads), SQL (`supabase/tests/mcp_aluno_test.sql`) e e2e `conectar-ia.spec.ts` (roda com a flag ligada).
- Docs: `docs/mcp-aluno.md`, `docs/architecture.md` (ADR-045), `docs/business-rules.md`.
- Último commit: `d08d58f`.

## 2026-12-18 | Melhoria | E-mails passam do Resend para o MillionSend

- **Por quê:** o MillionSend tem a mesma API do Resend e um plano Starter de US$ 9/mês, mais barato que o primeiro plano pago do Resend. A assinatura começa em 2027.
- **Campanhas e e-mail de gabarito:** a edge function `enviar-campanha-email` envia por `https://api.millionsend.com/emails/batch`. Secrets novos: `MILLIONSEND_API_KEY` e `MILLIONSEND_FROM` (substituem `RESEND_API_KEY` e `RESEND_FROM`). Lotes, retomada, opt-out e List-Unsubscribe não mudam.
- **Cadastro e recuperação de senha:** o SMTP do Supabase Auth passa para `smtp.millionsend.com:587` (STARTTLS), usuário `millionsend`, senha = chave `ms_`.
- **Descadastro em um clique:** o "Cancelar inscrição" do Gmail/Outlook agora descadastra direto, sem abrir o site. Nova edge function pública `descadastrar-email`: o POST grava o opt-out e o GET leva à página `/descadastrar`. O MillionSend recusa campanhas sem isso.
- **No ar em 18/12:** domínio verificado no MillionSend (DKIM e DMARC novos no DNS da Vercel), secrets em produção, as duas functions publicadas e o SMTP do Auth trocado. Testado com envio pela API e com recuperação de senha real, ambos entregues.
- A coluna `resend_id` manteve o nome e agora guarda o id do MillionSend.
- Docs: `docs/campanhas-email.md`, `docs/architecture.md` (ADR-033).

## 2026-12-18 | Melhoria | Comunidade com o ícone do WhatsApp

No menu do perfil (computador e celular), o item "Comunidade" troca o balão genérico pelo glifo oficial do WhatsApp (Simple Icons, CC0), no verde da marca.

## 2026-12-18 | Melhoria | Flashcards: estudo e fim da rodada no visual 2027.1

Topo simples ("← Flashcards" + título grande) e Embaralhar em pílula. Progresso em tira com um pedaço por card (verde acerto, vermelho erro, azul atual); acima de 40 cards vira barra contínua. Carta com duas cartas aparecendo atrás; Errei e Acertei com o mesmo peso. Atalhos no computador: Espaço vira a carta, 1 = Errei, 2 = Acertei (a dica de tecla só aparece com mouse). Fim da rodada: anel colorido pela nota, acertos e erros em pílulas, lista dos cards errados com o número de cada um e "Revisar os N que errei" ao lado de "Refazer o deck inteiro"; sem erros, um cartão só. A lista de decks não mudou.

## 2026-12-18 | Melhoria | Materiais no visual 2027.1

Página inicial com cartão por categoria (total, períodos e "Abrir"; largo quando há uma só) e "Do seu período" com seis materiais do período do perfil. Lista da categoria com períodos em chips, busca em pílula e cartões com o número da APG em destaque, título inteiro e descrição; saíram o tamanho do arquivo e a caixa vazia ao lado da lista. A leitura passa a ocupar a largura toda, com anterior/próximo, e o arquivo aberto fica na URL (o voltar do celular volta à lista). Acesso, regras de RLS e URLs assinadas não mudam.

## 2026-12-18 | Melhoria | Competitivo no padrão de números 2027.1 e últimos simulados no hub

Competitivo: a faixa de indicadores vira três cartões (nível em anel com o quanto falta para o próximo, XP da semana em número com degradê, dias seguidos em laranja); ranking com "Global/Semana" em chips, sua linha sem a borda lateral e "de N participantes" colado à posição; alternativas do desafio em fundo suave. Simulados: os dois caminhos ficam como estavam e, abaixo, entram os três últimos simulados com o anel da nota e link para o resultado. O cálculo de progresso de nível passou para `core/utils/nivel.util.ts`, usado pelo Início e pelo Competitivo.

## 2026-12-18 | Melhoria | Caderno de Erros no visual 2027.1

Topo em um cartão só (questões esperando revisão, selos, "Começar revisão" e "Treinar em simulado", que saiu do fim da página) ao lado de "Onde você mais erra"; filtros em chips numa linha; temas num cartão único com a quantidade de erros em selo e barra; "Dominei" e "Ver no simulado" com texto no lugar de ícones. A tela de refazer questão acompanha: topo enxuto ("← Caderno de Erros" e o contador em chip), barra de progresso em degradê, retorno em cartão sem borda e "Próxima questão" em pílula.

## 2026-12-18 | Melhoria | Minhas notas no padrão de números 2027.1

Eixos viram cartões com anel (mostram a parte que mais pede atenção, porque teoria e prática não se compensam); cada dimensão ganha anel com os pontos, frase de quanto falta para o mínimo e uma barrinha de aproveitamento por avaliação. Cálculo e salvamento não mudam.

## 2026-12-18 | Melhoria | Gabaritos: arte por tipo de prova

N1, N2, P1, P2, Integradora, TPI, SOI e HAM ganham arte em vidro (`public/gabaritos/tipos/*.webp`) na lista, na vitrine e na página do gabarito; tipo sem arte segue com o selo de texto (`arteTipoProva`).

## 2026-12-18 | Melhoria | Histórico e resultado do simulado no padrão do Início

- Histórico: indicadores em anel na cor da nota (acerto geral, última nota com variação, melhor nota), filtros de período e tipo em botões, o mesmo gráfico de evolução do Início, temas com barra colorida e atalho para treinar o mais fraco, e anel com a nota em cada tentativa.
- Resultado: anel grande com a nota, placar e tempos, mapa "Questão por questão" (verde acertou, vermelho errou) que abre a revisão direto na questão, temas em porcentagem e ações em lista com "Revisar e anotar" em destaque.
- Gráfico de evolução e anel viraram componentes compartilhados (`app-evolucao-nota-chart` em SVG, `app-anel-nota`).

## 2026-12-17 | Melhoria | Início repensado: semana, evolução das notas e onde focar

- Sua semana: questões de simulados por dia, com o número em cima de cada barra, os dias seguidos e a comparação com a semana passada.
- Evolução das suas notas: gráfico de linha com eixo, valor em cada ponto e a cor da nota (verde, laranja, vermelho), mais a média recente e a variação.
- Onde focar: os cinco temas de pior aproveitamento, com barra na cor da nota e atalho para treinar o pior.
- Última linha com acerto geral e nível em anel, posição no ranking e o desafio do dia em destaque.
- A saudação continua como era; saem os cartões de número solto, a lista de últimos simulados e o cartão da comunidade.

## 2026-12-17 | Melhoria | Ícones próprios no menu e Aurora com o bot

- Menu e barra do celular: ícones próprios, só de contorno e com traço fino; o item ativo engrossa o traço.
- "Novo" de Gabaritos: pílula de vidro com um brilho que atravessa, sem o ícone de brilho.
- Correção de discursiva: a Aurora aparece como o bot da landing, com os olhos acompanhando o ponteiro.
- Convites de upgrade: cadeado abrindo no lugar do ícone de brilho.
- Área do aluno inteira na biblioteca de ícones BoraMed: cerca de 70 desenhos próprios, traço fino em todos, sem o ícone de alvo e sem o de brilho.

## 2026-12-17 | Melhoria | Onboarding novo, sem mascote

- **Onboarding em 4 telas curtas** no lugar do tour de 7 passos pelos menus: boas-vindas e depois o que a plataforma tem, em três blocos (Treine, Estude, Acompanhe), cada item com o nome e o ícone do menu. O botão final leva para Simulados.
- **Mascote removido** do produto: onboarding, páginas de erro (404, 403 e erro genérico, que agora mostram o código em destaque) e a tela de período sem regulamento em Minhas notas. A pasta `public/illustrations` saiu do projeto.
- **Mais leve:** sem imagens, sem holofote sobre o menu e sem ouvintes de rolagem/redimensionamento; só `transform`, `opacity` e cor animam.
- O onboarding marca o que é pago conforme o plano (selo PRO, "1 grátis" em Montar simulado) e avisa o aluno gratuito dos 3 simulados grátis.
- Quem já concluiu ou pulou o tour antigo não vê o novo; quem parou no meio recomeça do primeiro passo.
- Detalhes em `docs/onboarding.md`.

## 2026-12-17 | Melhoria | Área logada no visual da landing (redesign 2027.1)

A área logada passa a falar a mesma língua visual da landing nova.

- **Base:** fontes Hanken Grotesk (texto) e Gabarito (títulos e números), paleta de tinta azulada no lugar dos cinzas, botões em pílula. Feito nas paletas do Tailwind e nas variáveis de `styles.css`, sem reescrever os templates.
- **Menu lateral** no campo da logo (azul → roxo), com o item atual em vidro.
- **Vidro do sistema** (`.bm-vidro`), campo da logo (`.bm-campo`) e cartão padrão (`.bm-cartao`) como classes globais.
- **Início:** saudação no campo da logo com a ficha "Seu simulado" em vidro (substitui a faixa amarela de retomar), Desafio do dia em campo roxo, cartões sem faixa colorida, números grandes, evolução das notas com trilho e `%`, trajetória com nota em número colorido.
- **Simulados, Histórico, Competitivo, Flashcards, Caderno de Erros, Minhas notas, Assinatura, Perfil, Montar simulado, resultado e cartão da questão:** cartões sem borda, ícones soltos, rótulos sem caixa alta, botões em pílula, números em Gabarito.
- **Título de página** maior nas telas principais.
- **Texto:** toda linha começa com inicial maiúscula ("Ontem", "Há 2 dias", "Últimas 4 notas").
- **Correção:** percentuais do Início usam vírgula decimal ("58,3%"), como no Histórico.
- O cartão de números compartilhado (`app-kpi-card`) mudou junto nas duas telas do admin que o usam.
- **Gabaritos** (lista e detalhe, também na versão pública): cartões sem borda com sombra macia, filtros e botões em pílula.
- Textos que começavam com minúscula corrigidos ("Ver curtidas", "Nível 3", datas relativas em comentários e curtidas); ícone do "Montar simulado" solto, sem ficha de fundo.
- Regras em `docs/design-system.md` ("Superfícies e padrão de cartão", "Vidro", "Tipografia").
## 2026-12-17 | Melhoria | Selo de recurso bloqueado usa o nome do plano

- O selo "PRO" não correspondia a nenhum plano. No menu, Materiais e Flashcards mostram "Avançado"; nos demais recursos pagos, "Assinante".

## 2026-12-17 | Funcionalidade | Assinatura mensal no cartão pelo Asaas (desligada em produção)

- **Por quê:** o produto de assinatura do Mercado Pago recusa quase todo cartão na validação (1 aprovada em 17 tentativas desde julho), e ele não permite cobrar cartão salvo sem o código de segurança.
- **O que muda quando ligar:** no plano mensal, o botão "Assinar com cartão" leva o aluno à página de pagamento do Asaas; ao pagar, a assinatura nasce no BoraMed pelo aviso do Asaas e renova todo mês. Pix e semestral continuam no Mercado Pago.
- **Minha assinatura:** assinaturas do Asaas mostram próxima cobrança e podem ser canceladas; para trocar o cartão, o aluno cancela e assina de novo.
- **Proteções contra cobrança indevida** (bateria de testes de 17/12): quem paga já tendo acesso recebe o estorno automático e mantém o plano vigente; abrir outra página de pagamento cancela a anterior; assinatura superada por outra compra é encerrada no Asaas ou no Mercado Pago, não só no banco; estorno de um mês antigo não derruba o mês atual.
- **Renovação recusada:** "Minha assinatura" mostra "Pagamento recusado", o prazo do acesso e o botão "Pagar fatura pendente"; o aluno recebe um aviso no sino.
- **Avisos do Asaas ao aluno (e-mail/SMS) são desligados** quando a assinatura nasce.
- **Correções de tela:** desistir da página do Asaas não mostra mais "pagamento em análise"; a tela de retorno reconhece recusa; datas sempre no fuso de Brasília; botão não trava em rede ruim.
- **Rede de segurança para aviso perdido:** a rotina horária de reconciliação relê no Asaas as cobranças confirmadas dos últimos 3 dias e libera o acesso de quem pagou e não foi registrado.
- **Termos de uso e política de privacidade** passam a citar o Asaas como processador da assinatura mensal no cartão.
- **Estado:** ligado só no ambiente local (`assinaturaCartaoAsaas`). Entra em produção quando a conta real do Asaas estiver aprovada.
- Docs: `docs/asaas-assinatura.md`, `docs/business-rules.md`.

## 2026-12-17 | Melhoria | Início entra com hierarquia

- Na primeira visita da sessão, a saudação entra primeiro e com mais destaque; progresso e evolução das notas vêm logo depois; o resto chega junto, só esmaecendo. Tudo assenta em 0,45s (antes 0,6s).
- Docs: `docs/ui/choreograph.md`.

## 2026-12-17 | Melhoria | Resultado do simulado entra como uma onda

- A nota entra primeiro e com mais destaque; a barra enche logo que o card assenta; os blocos seguintes chegam com cada vez menos movimento. Tudo assenta em ~0,7s (antes ~1s).
- O aviso de questões anuladas entra junto com os números, em vez de aparecer antes dos blocos de cima.
- Docs: `docs/ui/choreograph.md`.
## 2026-12-17 | Mudança | Parcelamento sem juros passa a ser em até 3x

- **Semestral no cartão:** o parcelamento máximo cai de 6x para 3x, no checkout e na validação do servidor.
- **Textos:** página de planos, landing, FAQ e descrição dos planos passam a dizer "em até 3x sem juros" (com o valor da parcela em 3x).
- **Mensal** segue à vista (assinatura no cartão ou Pix de 1 mês).

## 2026-12-17 | Correção | Checkout: saídas claras em todos os erros de pagamento

Resultado da bateria de testes no sandbox do Mercado Pago (cartão avulso, assinatura, Pix, boleto e 3DS, no computador e no celular).

- **Verificação do banco (3DS) que não abre:** a tela mostrava dois erros empilhados e nenhum botão. Agora explica que nada foi cobrado e oferece "Pagar com Pix agora" e "Tentar novamente".
- **Plano mensal:** o selo do cartão dizia "Parcelamento disponível"; passa a dizer "Assinatura mensal, cancele quando quiser". Com cupom, o Pix já abre selecionado e o resumo deixa de falar em assinatura.
- **Limite de tentativas na assinatura:** passa a contar só tentativas de cartão e a mensagem aponta o Pix de 1 mês (antes dizia só para aguardar).
- **Pix que falha ao ser gerado:** mensagem própria com botão para tentar de novo (antes mandava conferir o CPF do cartão).
- **Pix expirado:** o botão "Gerar novo Pix" gera o código direto, sem voltar ao formulário.
- **Trocar cartão:** o formulário abre direto no cartão e o selo deixa de falar em parcelamento.
- **Recusa anterior da assinatura:** ao voltar ao checkout, o aviso mostra o motivo específico.


## 2026-12-17 | Melhoria | Barra de carregamento do topo não pisca à toa

- A barra só aparece quando o carregamento passa de 200ms. As navegações rápidas não piscam mais; nas lentas ela continua aparecendo.
- Docs: `docs/ui/remove-animations.md`.

## 2026-12-17 | Melhoria | Menos animação decorativa na área do aluno

- O gradiente do topo do início e o brilho dos cards de números não correm mais em laço.
- O anel de nível e as barras de evolução das notas aparecem prontos, sem se redesenhar do zero.
- Removidas animações sem uso do CSS global.
- Docs: `docs/ui/remove-animations.md`.
## 2026-12-17 | Melhoria | Landing carrega mais rápido no celular

Medido em build de produção local, com celular lento simulado (CPU 4× mais lenta, 4G lento), mediana de rodadas intercaladas antes e depois:

| | Antes | Depois |
| --- | --- | --- |
| Lighthouse celular (nota de desempenho) | 66 | 82 |
| Maior elemento na tela (LCP, Lighthouse) | 5,7 s | 3,8 s |
| Página pronta para uso (TTI, Lighthouse) | 7,9 s | 4,2 s |
| Peso baixado na carga | 1.051 kB | 489 kB |
| JavaScript baixado na carga | 593 kB | 312 kB |
| Trabalho do navegador nos primeiros 9 s | 4,1 s | 2,3 s |

- **Seção longe da tela não é montada** (`content-visibility`): o navegador deixava de recalcular a página inteira a cada fonte que chegava, e as gravuras das seções de baixo (260 kB) só baixam quando a pessoa rola até perto.
- **Visitante sem sessão não baixa o cliente do Supabase** para descobrir que não está logado: a hero ganhava vida só depois desse download (entre 4,2 e 5,0 s no celular lento; agora entre 2,1 e 2,5 s). Quem tem sessão segue sendo levado ao painel como antes.
- **O painel não é mais pré-carregado para visitante** (uns 160 kB): só para quem tem sessão ou está no login ou no cadastro.
- **Sentry liga depois da carga**, com o navegador ocioso. Erro que aconteça antes liga na hora e é reportado.
- **A fonte Inter não baixa mais na landing** (48 kB que nenhum texto usava).
- **Safari:** sumiu uma faixa azul de 32 px entre a chamada final e o rodapé.
- Sem mudança visual: posição de todos os elementos conferida antes e depois, no Chrome e no WebKit, em celular e desktop. Regras em `docs/ui/landing.md` ("Carga no celular").

## 2026-12-17 | Correção | Gestos e janelas que podem ser interrompidos no meio

- **Segurar e soltar não conta mais como arremesso:** arrastar a janela ou o flashcard até perto da metade, parar o dedo e soltar faz ela voltar. Antes, a janela fechava e o card se respondia sozinho.
- **Pegar no meio do movimento:** a janela que ainda sobe ou o card que ainda volta param embaixo do dedo, sem pular.
- **Flashcard arremessado:** a resposta vale no instante em que o dedo solta e o próximo card já aparece por baixo.
- **Reabrir no meio do fechamento:** o sino, o menu do perfil, a gaveta de suporte e as janelas continuam de onde estavam. Antes piscavam ou voltavam do começo.
- **Escape** fecha o menu do perfil e o sino.
- Docs: `docs/ui/interrupt-ui.md`.
## 2026-12-17 | Mudança | Plano mensal volta a ser assinatura

- **Cartão assina:** Essencial Mensal e Avançado Mensal voltam a renovar todo mês no cartão, com cancelamento a qualquer momento em Minha assinatura.
- **Pix continua no mensal:** paga 1 mês avulso, sem renovação. Quem tem o cartão recusado na assinatura recebe a opção "Pagar 1 mês com Pix" na mesma tela.
- **Cupom:** vale no Pix do mensal; a assinatura no cartão cobra sempre o preço cheio.
- **Quem já tem mensal avulso** segue com acesso até o fim do período; na renovação já entra no modelo novo.
- **Semestral** não muda.
- **Mercado Pago:** a assinatura é criada sem plano associado (os planos antigos eram da conta anterior) e a troca de cartão passa a enviar o Device ID, como o Mercado Pago recomenda.


## 2026-12-17 | Melhoria | Celular com cara de iOS: barras de vidro, títulos grandes e gestos de arrastar

- **Cabeçalho e barra de baixo** ficaram translúcidos, como no iPhone: o conteúdo passa borrado por trás ao rolar.
- Quem pede menos transparência ou mais contraste no sistema continua vendo as barras brancas sólidas.
- **Título grande** igual em todas as telas principais do celular (Simulados, Caderno, Histórico, Materiais, Perfil), como Flashcards e Competitivo já tinham; telas internas mantêm o título normal.
- Títulos com letras um pouco mais juntas e quebra de linha equilibrada.
- **Janelas que sobem de baixo:** no celular, o aviso de recurso pago, os avisos, a pesquisa rápida e o trocar cartão sobem de baixo e fecham arrastando a alça para baixo (um peteleco basta). No computador continuam no centro.
- **Flashcards:** com a resposta à mostra, arraste o card para a direita para "Acertei" ou para a esquerda para "Errei". Um selo mostra para onde ele vai antes de soltar; os botões continuam valendo.
- Docs: `docs/ui/apple-design.md`.
## 2026-12-17 | Infra | Mercado Pago passa para a conta do BoraMed

- Os pagamentos saem da conta pessoal do Guilherme e passam a cair na conta aberta para o BoraMed (aplicação "BoraMed Pagamentos", `7920726988897770`).
- **O que mudou:** public key de produção no frontend, secrets `MP_ACCESS_TOKEN` e `MP_WEBHOOK_SECRET` das edge functions e o webhook cadastrado na aplicação nova. Nenhuma mudança de código.
- **Pagamentos anteriores a esta data** ficam na conta antiga: reembolso e contestação deles só pelo painel dela.

## 2026-12-17 | Melhoria | SEO: endereço oficial, textos e 7 mil questões

- **Endereço oficial corrigido:** canonical, sitemap, `og:url` e dados estruturados apontavam para `boramedoficial.com.br`, que só redireciona para o `www`. Agora apontam para o endereço que o site serve.
- **Textos do Google:** título e descrição novos na home (descrição cabia 216 caracteres, o Google cortava em 155), no login e no cadastro. Login e painel lateral diziam "5 mil questões"; agora 7 mil.
- **Imagem do link compartilhado** refeita com a cara da landing nova.
- **Dados estruturados:** saiu a caixa de busca (descontinuada pelo Google), o e-mail de um domínio que não existe e o preço que não era cobrado; entrou o nome do site.
- **Landing mais legível para o robô:** o mock do topo não tem mais links sem destino nem títulos soltos, "Afya" no título de "Para quem é" virou texto, a ordem dos títulos foi corrigida. Lighthouse SEO de 92 para 100.
- **robots.txt:** `/dashboard` e `/admin` sem a barra final também ficam fora.
- **Sitemap:** o script que o gera a cada build tinha o endereço antigo fixo e sobrescrevia o arquivo; agora lê o mesmo `SITE_URL` das páginas.
- Documentação nova em `docs/seo.md`.

## 2026-12-17 | Correção | Arte dos gabaritos na landing aparece no iPhone

- **Sintoma:** no Safari do iPhone, a gravura da seção de gabaritos não aparecia; no lugar ficava um quadrado na cor de fundo dela.
- **Causa:** as gravuras eram máscaras de luminância (`mask-mode: luminance`). No iOS essa máscara deixa de valer quando a imagem passa de 512×512 px de tela (bug 282530 do WebKit, aberto); a dos gabaritos é a única grande.
- **Correção:** as sete gravuras usadas em CSS viraram máscaras alfa (`mascara-*.webp`), o caminho que todo navegador trata igual. Mesmo desenho, mesmo peso.

## 2026-12-17 | Correção | Renderização no servidor volta a funcionar na Vercel

- **Causa:** o servidor Angular recebia o cabeçalho `x-forwarded-for` da Vercel sem confiar nele e, por segurança, entregava a página vazia. Em produção, planos e gabaritos nunca saíam prontos do servidor.
- **Planos:** agora chega com os preços também em produção (no 4G, ~1 s em vez de ~8 s).
- **Gabaritos:** o link no WhatsApp volta a mostrar o título da prova (prévia/OG) e a página é indexável.
- **Painel:** continua montado no navegador, como sempre esteve em produção (`dashboard/**` = Client).
- Docs: `docs/ui/planos-ssr.md` (seção "Proxy da Vercel").

## 2026-12-17 | Melhoria | Tela de planos abre em 1 segundo no 4G

- **/planos renderizada no servidor:** a página chega já com os preços. No 4G lento, os preços apareciam em ~8 s (tela em branco até o JavaScript baixar); agora em ~1 s.
- Quem abre `/planos` sem login é redirecionado direto pelo servidor para a seção de planos da landing.
- Docs: `docs/ui/planos-ssr.md`.

## 2026-12-17 | Feature | Landing 2027.1

- **Página nova de ponta a ponta:** fundo contínuo em azul e violeta, gravuras, a Aurora como personagem (a Bolha) e movimento em todas as seções. Fontes Gabarito e Hanken Grotesk, só na landing.
- **Funil refeito:** promessa → números → "para quem é" (o aluno escolhe o período e vê o que já está pronto) → dores ("Se você sofre com…") → banco de questões por tipo → Aurora → gabaritos → ciclo → relatos → planos → dúvidas.
- **Números atualizados:** mais de 7.000 questões autorais (4.100+ nacionais, 1.700+ por tema, 1.100+ de laboratório, 1.200+ discursivas).
- **Planos em tabela comparativa** (no celular, um plano por vez); dúvidas com 13 perguntas, incluindo as de 1º e 2º período.
- **Saíram:** teste de 3 questões, ato preso "Como funciona", bento "quatro formas", seção "quem fez". Âncoras `#faq`, `#demo` e `#como-funciona` não existem mais.
- Fonte Bricolage removida do carregamento (ninguém mais usa).
- **Fluidez:** entrada das seções e rolagem sem travar (pixel do topo redesenhado de forma barata, luz das gravuras e parallax em camada própria, animações pausadas fora da tela).
- **Questões de verdade nas prévias:** hero, cartão de treino e demo da Aurora usam questões do acervo de SOI I (1º período), com temas reais no diagnóstico.
- **Celular:** a landing nova segue as regras da rodada "cara de nativo" (hover só com mouse, cabeçalho abaixo do notch, barra do navegador azul como o topo).
- Marca da Afya (vetor oficial, em branco) no título de "Para quem é", com o aviso de plataforma independente logo abaixo.
- Docs: `docs/ui/landing.md`, `docs/design-system.md` (Landing), `docs/ui/layout-shift.md` (Fontes).
## 2026-12-17 | Correção | Prova, revisão e flashcards aguentam conteúdo longo

- **Tabela no enunciado:** rola de lado no celular; antes a última coluna (às vezes a resposta) ficava cortada.
- **Verso do flashcard:** resposta longa não passa mais por cima da dica; o card rola.
- **Caderno de erros:** o tema do "Foco sugerido" aparece em até 2 linhas, em vez de "Distúr…".
- **Revisão:** nome longo da prova não fica espremido pelo botão "Imprimir".
- **Prova em celular pequeno:** o cabeçalho mostra só progresso e tempo (o nome virava "Integ…").
- **Flashcards:** as três abas cabem inteiras em 320px.
- Dados de teste: `frontend/tests/break-ui/pior-caso-prova.sql`.

## 2026-12-17 | Correção | Telas que aguentam nome longo, XP alto e muitos avisos

- **Perfil:** e-mail longo não empurra mais os campos para fora do card; o card competitivo cabe em celular pequeno.
- **Sino:** mostra o total real de avisos não lidos ("99+"), não mais no máximo 20.
- **Início:** XP alto cabe no cartão de progresso em celular pequeno.
- **Ranking:** nome longo em até 2 linhas, com o nome inteiro ao tocar.
- **Conquistas:** palavra longa quebra com hífen.
- **Nome completo:** limite de 80 caracteres no cadastro e no perfil.
- Docs: `docs/ui/break-ui.md`; dados de teste em `frontend/tests/break-ui/pior-caso.sql`.

## 2026-12-17 | Melhoria | Celular com cara de app: toque e bordas do iPhone

- **Hover só com mouse:** cards, botões, abas e perguntas do suporte não ficam mais com a cor/sombra de hover presa depois de tocados no celular (66 regras em 22 componentes).
- **Barra de gestos do iPhone:** a barra de baixo, o botão e a gaveta do suporte, os avisos e o sheet de trocar cartão não ficam mais embaixo da "pílula" do iPhone (Safari com a barra recolhida e app instalado).
- **Cor da barra do navegador:** branca, como o topo das telas (era o roxo da marca, no Chrome do Android).
- **Rolagem de dentro não arrasta a página:** listas, selects, notificações, suporte e modais param no fim da própria rolagem, sem levar a página atrás junto.
- **Altura da tela no celular:** telas de altura cheia e modais acompanham a barra do navegador (`svh`/`dvh`), sem sobra de rolagem.
- **Toque longo em botão:** não seleciona mais o rótulo nem abre o menu de link na barra de baixo; o grifo nas alternativas continua funcionando.
- Docs: `docs/ui/mobile-native.md`.

## 2026-12-16 | Melhoria | Campos do perfil na largura toda no celular

- **Perfil:** no celular, os campos de dados pessoais ocupam a largura do card e não mudam mais de largura quando a fonte carrega.
- **Medição:** `tests/layout-shift/proxy-gzip.mjs` comprime como a produção; sem ele o servidor local exagera pulos de HTML parcial.
- Docs: `docs/ui/layout-shift.md`.

## 2026-12-16 | Melhoria | Telas que não pulam quando os dados chegam

- **Planos:** enquanto os planos carregam aparece o esqueleto dos dois cards no tamanho certo; o rodapé não pula mais para fora da tela.
- **Início:** o desafio do dia tem lugar guardado desde o primeiro quadro (no computador, os cards de baixo andavam uma coluna para o lado quando ele chegava); "Evolução das notas" não mostra mais o estado vazio antes das notas chegarem.
- **Assinatura:** card reservado no lugar do "Carregando…"; o resto da página não desce mais ~300px.
- **Competitivo:** o bloco "Sua posição" tem lugar guardado e não empurra mais o ranking.
- **Caderno de erros:** esqueleto do resumo na altura dos cards prontos.
- Docs: `docs/ui/layout-shift.md`.

## 2026-12-16 | Melhoria | Barra de baixo que não se rearruma ao abrir

- **Celular:** a barra de navegação de baixo deixou de espalhar e depois espremer os itens enquanto a página carrega (o último item chegava depois). Agora são 5 colunas iguais desde o primeiro quadro; cada item ocupa a coluna inteira e "Início" fica no centro.
- Docs: `docs/ui/layout-shift.md`.

## 2026-12-16 | Melhoria | Texto que não pula quando a fonte carrega

- **Fontes de reserva medidas:** enquanto Inter e Bricolage chegam, o texto aparece em Arial (ou Roboto no Android) ajustada para a mesma largura e altura; a troca não muda mais a quebra de linha.
- **Landing:** o título do topo deixou de pular de 4 para 3 linhas no carregamento (CLS 0,10 → 0).
- **Competitivo:** o botão "Fazer simulado" não cai mais para a linha de baixo quando a fonte chega.
- **Larguras da landing:** `max-width` em `ch` virou `em` (o `ch` mudava com a fonte).
- Medição: `tests/layout-shift/` (build local de produção, medidor em Slow 4G, calibração das fontes).
- Docs: `docs/ui/layout-shift.md`.

## 2026-12-16 | Melhoria | Toque no resto do app

- **Competitivo:** o toque nos botões e links passou a responder também ao dedo (antes só com mouse) e afunda em vez de descer 1px.
- **Planos, checkout e PIX:** botões de assinar, aplicar cupom, pagar com PIX, copiar código e recarregar afundam ao toque (`bm-press`).
- **Entrar com Google:** afunda ao toque.
- **Materiais e guias:** cards e linhas trocam `transition-all` pelo toque padrão.
- **Perfil:** os cards de conquista (não clicáveis) não levantam mais no hover.
- Docs: `docs/ui/animacoes.md`.

## 2026-12-16 | Melhoria | Início mais rápido e cards que respondem ao toque

- **Entrada:** a cascata dos cards caiu de ~1,1s para ~0,6s e roda só na primeira visita da sessão; voltar ao início pela navegação mostra tudo no lugar, sem os anéis e barras se redesenharem.
- **Hover:** os cards clicáveis (desafio, ranking, tema, streak, comunidade, aviso) voltaram a levantar no hover — a animação de entrada prendia o `transform` e anulava o efeito.
- **Toque:** os mesmos cards e o botão do topo afundam levemente ao toque (`bm-press`); a seta do botão do topo agora anda no hover (faltava o `group`).
- **Decoração:** as bolhas flutuantes em loop do topo e do desafio ficaram paradas.
- Docs: `docs/ui/animacoes.md`.

## 2026-12-16 | Melhoria | Chevrons que giram, toast com saída e ícone do PIX

- **Chevrons:** grade de questões no celular, comentários, recurso, chamados e FAQ do suporte usam um chevron só que gira 180° ao abrir, em vez de trocar seco o ícone de baixo pelo de cima.
- **Toast:** além de entrar, agora sai pelo mesmo caminho (antes sumia seco); entrada por transição, interrompível.
- **PIX:** o botão Copiar troca o ícone por ✓ ao copiar, com o ícone novo entrando.
- **Padrão:** `.bm-chevron`, `.bm-icone-entra`, `.bm-toast` em `styles.css`.
- Docs: `docs/ui/animacoes.md`.

## 2026-12-16 | Melhoria | Modais, sheet e gaveta com entrada e saída

- **Modais:** paywall (aberto por todo item bloqueado), pesquisa rápida, dados obrigatórios, aviso e visualizador de imagem passam a entrar com o fundo esmaecendo e o card assentando do centro, e a sair esmaecendo (220ms / 160ms). Antes, paywall, pesquisa e dados obrigatórios apareciam e sumiam secos; aviso e visualizador tinham só entrada por keyframes.
- **Trocar cartão:** no celular sobe da base da tela como sheet do iOS; no desktop entra como modal.
- **Suporte:** a gaveta entra pela direita na curva de gaveta do iOS e sai deslizando; o fundo esmaece em vez de surgir seco.
- **Curtidas do deck:** mesma entrada dos modais.
- **Padrão:** `.bm-modal`, `.bm-modal-card`, `.bm-sheet-card`, `.bm-gaveta` em `styles.css`, com os tokens `--dur-modal-in/out` e `--ease-drawer`.
- Docs: `docs/ui/animacoes.md`.

## 2026-12-16 | Melhoria | Marca-texto e aba do suporte mais rápidos

- **Estojo do marca-texto:** abrir e guardar (pelo botão ou pelo atalho `G`) passa de 650ms em curva lenta para 220ms com `--ease-out`. A paleta de cores cresce a partir do canto do estojo e fecha esmaecendo, em vez de aparecer seca.
- **Aba do suporte:** mesmo ritmo do estojo, logo acima dela (220ms). O hover que puxa a aba para fora vale só com mouse; no toque ela ficava presa para fora.
- Docs: `docs/ui/animacoes.md`.

## 2026-12-16 | Melhoria | Navegação responde ao toque

- **Tab bar (iPhone):** o item encolhe e esmaece no instante do toque. Antes não havia nenhum retorno até a tela trocar.
- **Sidebar, card do usuário e itens dos menus:** o fundo acende na hora do toque e apaga em 130ms ao soltar; card e itens da sidebar encolhem levemente. Avatar e sino encolhem ao pressionar.
- **Hover só com mouse:** os `:hover` de CSS da estrutura e do sino ficam restritos a `(hover: hover) and (pointer: fine)`; no toque o fundo cinza grudava depois do tap.
- **Sem pulso:** o marcador do item ativo da sidebar parou de pulsar (animação infinita no elemento mais visto do app).
- Docs: `docs/ui/animacoes.md`.

## 2026-12-16 | Melhoria | Menus e dropdowns abrem a partir do gatilho

- **Menus, select e sino:** o menu do perfil (desktop e mobile), o sino de notificações, `ui-select` e `ui-multiselect` passam a crescer a partir do botão que os abriu (escala 0,96 → 1 + opacidade, 180ms) e a fechar esmaecendo (130ms). Antes, o menu do perfil aparecia e sumia seco, e select/sino entravam por keyframes sem saída e sem poder ser interrompidos.
- **Padrão novo:** `.bm-popover` + `animate.leave="bm-popover-sai"` + `--bm-origin` em `styles.css`, com os tokens `--dur-popover-in`/`--dur-popover-out`. Chevron do select na mesma curva.
- **Movimento reduzido:** o reset global deixa de zerar todas as transições; com "reduzir movimento" o deslocamento some, mas cor e opacidade continuam em transição.
- Docs: `docs/ui/animacoes.md` (novo).

## 2026-12-16 | Ajuste | Plano Avançado cobre até o 2º período

- **Texto do plano:** na landing e em `/planos`, o benefício do Avançado passa de "simulados sem limite (processual e laboratório) do 1º período" para "até o 2º período". Só muda o texto, nada de banco.

## 2026-12-16 | Melhoria | Busca de texto nos temas do admin

- **`/admin/temas`:** campo de busca acima da tabela que filtra enquanto digita, por nome do tema ou sigla da disciplina, sem diferenciar maiúsculas nem acentos ("respiratoria" acha "Respiratória"). Mostra "N de M" com termo ativo, volta para a 1ª página a cada busca e avisa quando nada é encontrado. A paginação passa a contar só os resultados filtrados.
- Filtro no cliente: a tela já carrega todos os temas de uma vez, então não há mudança de banco.
- **Verificação:** 4 testes novos em `admin-temas.component.spec.ts`; testado no navegador com os 49 temas do banco local.

## 2026-12-16 | Melhoria | Filtro de período e PDF no celular nos materiais de estudo

- **Aluno:** a lista de arquivos da categoria ganha o filtro "Período", pré-selecionado com o período do cadastro (sem período no perfil, abre em "Todos os períodos"). Combina com a busca por nome.
- **Admin:** `/admin/materiais` pede o período no upload e na edição do arquivo; vazio = material geral, que aparece em qualquer período.
- **Banco:** migration `20261216120000_material_arquivo_periodo` cria `material_arquivo.periodo` (smallint, nullable, check 1–12) e marca os 9 resumos APG existentes como 1º período.
- **iPhone/Android: PDF abre dentro do app.** Antes o celular só mostrava o botão "Abrir documento", que levava o PDF para fora do app, porque o Safari renderiza só a 1ª página de um PDF em `<iframe>`. Agora as páginas são desenhadas com pdf.js (build legacy, carregado sob demanda) e roláveis no próprio visualizador. Para poupar memória, só as páginas perto da tela ficam renderizadas. O botão de abrir fora vira fallback, se o pdf.js falhar. Desktop segue no `<iframe>`.
- **Verificação:** testado no navegador com dados locais (aluno do 2º período, 11 PDFs reais), Chromium emulando iPhone 15 para o visualizador (24 páginas, no máximo 4 em canvas), desktop sem regressão; 1.012 testes unitários.
- Docs: `docs/business-rules.md` e `docs/architecture.md` (ADR-028).

## 2026-12-02 | Melhoria | Fim da promoção de reta final no Avançado Mensal

- **Preço:** Avançado Mensal volta a **R$ 69,90**. Saem o preço riscado e o selo "Promoção reta final" da landing, de `/planos` e do checkout.
- **Semestral do Avançado:** volta a mostrar a âncora "R$ 419,40" e o "Economize R$ 120,00" na landing e em `/planos`, porque a economia contra o mensal voltou a ser real.
- **Banco:** migration `20261202120000_encerra_promo_avancado_mensal` (`preco_centavos = 6990`, `preco_original_centavos = null`). A coluna e o suporte a promoção no frontend ficam para usar de novo.
- **Mantido da promoção:** o badge do toggle em `/planos` segue usando o maior desconto entre os tiers (-42%, Essencial), igual à landing.
- Docs: `docs/business-rules.md` e `docs/campanhas/README.md`.

## 2026-11-25 | Melhoria | Promoção de reta final no Avançado Mensal

- **Preço:** Avançado Mensal cai de R$ 69,90 para **R$ 49,90**, o mesmo valor por mês do Avançado Semestral (R$ 299,40 / 6). Cupons continuam aplicados sobre o preço novo, no servidor.
- **Indicativo de promoção:** "R$ 69,90 preço normal do mensal" riscado e selo "Promoção reta final" na landing (CTA "Aproveitar a promoção") e em `/planos`; no checkout, selo "Promoção" com o preço cheio riscado (com cupom aplicado vale o riscado do cupom).
- **Semestral do Avançado:** sem âncora "R$ 419,40" nem "Economize R$ 120,00" enquanto a promoção durar, porque contra o mensal promocional a economia é zero. Badge do toggle em `/planos` passa a usar o maior desconto entre os tiers (-42%, Essencial) e some se não houver desconto.
- **Banco:** migration `20261125120000_promo_avancado_mensal_reta_final` cria `plano.preco_original_centavos` (nullable, check `> preco_centavos`) e aplica `mensal` = 4990 / original 6990. Encerrar a promoção: `preco_centavos = 6990, preco_original_centavos = null` no mesmo UPDATE e reverter `pricingPlans` + JSON-LD da landing.
- **Verificação:** 1.010 testes unitários (3 novos em `planos.component.spec.ts`), build com prerender, 60 E2E (`tier-essencial`, `checkout`, `pagamento`) e revisão visual headless em 1280px e 375px.
- Docs: `docs/business-rules.md` e `docs/campanhas/README.md`.

## 2026-11-11 | Correção | "Apenas imprimir" respeita Discursivas/Objetivas e traz gabarito

- **Formato da questão ignorado:** no Montar simulado, "Apenas imprimir" não repassava a escolha Objetivas/Discursivas/Misto, e `gerar_simulado_impressao` sorteava do acervo inteiro. Quem pedia só discursivas recebia fechadas misturadas, e a fechada podia sair junto com a sua gêmea discursiva, porque o sorteio também não deduplicava por `grupo_equivalencia_id`. A RPC passa a aplicar os mesmos filtros de `gerar_simulado_personalizado`. Também deixa de exigir imagem em laboratório, o que alinha o sorteio com a contagem por tema.
- **Gabarito sempre desabilitado:** no montado só-impressão a opção "Gabarito ao final" ficava cinza com a dica "Disponível após finalizar a prova", mas esse conjunto nunca vira prova. Decisão de produto: como imprimir montado é exclusivo do Avançado, que já vê o gabarito no modo estudo, a RPC devolve o gabarito (letra, explicação e resposta padrão) e a opção fica habilitada, desmarcada por padrão. Sorteio feito antes da mudança e guardado na sessão mostra "Gere o simulado novamente para incluir o gabarito".
- **Banco:** migration `20261111120000_impressao_montado_formato_e_gabarito`. A assinatura muda para `(uuid[], int, text, text, text, boolean)` e a de 4 argumentos sai. EXECUTE só para `authenticated`/`service_role`. Com os defaults, um cliente antigo recebe objetivas sem gabarito. **Publicar o banco antes do frontend.**
- **Verificação:** reproduzido e validado em navegador (Playwright headless, banco local com 66 gêmeas discursivas). Antes: Discursivas × 30 vinha com 11 a 16 fechadas, 2 a 5 pares de gêmeas e gabarito desabilitado. Depois: 30/30 discursivas, zero gêmeas e gabarito com resposta padrão; Objetivas com 30/30 fechadas e letras; Misto sem gêmeas. Matriz SQL tipo × formato (9 combinações × 5 sorteios) sem nenhum vazamento de formato, tipo ou gêmea; `anon` sem EXECUTE. Spec novo `impressao-simulado.service.spec.ts`.
- Docs: `docs/business-rules.md` e `docs/architecture.md`.

## 2026-11-11 | Melhoria | Landing com rolagem dirigida, hero em planos e pico em "Como funciona"

- **Pico:** "Como funciona" passa a ser um ato preso, no navy da marca. As 20 células de um treino de exemplo são marcadas, corrigidas, viram os segmentos das barras por tema e convergem no ponto final da curva de evolução, conforme a rolagem. A seção sobe para logo depois da demo e emenda na Aurora, cujo gradiente abre em círculo.
- **Hero:** fundo, palco, questão e diagnóstico em planos independentes na rolagem e no ponteiro. Na chegada a alternativa é marcada e o diagnóstico aparece. O destaque do H1 troca o texto em degradê por azul da marca com grifo de marca-texto.
- **Fechamento:** o mini-diagnóstico da demo reaparece ao lado do CTA; quem respondeu as três questões lê "Seu diagnóstico já começou.".
- **Demais seções:** entrada única ao aparecer, números da faixa de fatos sobem, gabarito se preenche. Percentuais de exemplo unificados entre hero e ciclo (43%, 83%, 86%; 14 de 20).
- **Base:** `LandingScroll`, runtime de rolagem com o contrato `data-sc-*` da skill scroll-craft, com desmontagem na troca de rota e sem esconder nada no HTML do servidor. Com movimento reduzido nada fica preso e "Como funciona" vira abas. `?motion=full` (só em dev) mostra o movimento em máquina com animações do sistema desligadas.
- **Verificação:** harness da skill em 1440×900 e 390×844 sem rolagem morta nem erro de console; ato preso conferido em oito viewports; build com prerender, 1.004 testes unitários e E2E da seção de planos. Vídeos reproduzíveis por `frontend/tests/screenshots/landing-rolagem.mjs`. Não conferido em iPhone real. Sem mudanças de banco, RPC ou preços.
- Docs: `docs/ui/landing.md` e `docs/design-system.md`.

## 2026-11-10 | Melhoria | Competitivo com desafio confirmado e ranking contextualizado

- Indicadores compactos, com ícone, contexto e valor na mesma linha e sem altura vazia reservada; desafio e ranking lado a lado no desktop, mantendo coroas e manto do pódio.
- Alternativas com letra em círculo no padrão visual do simulado, seleção por radio e confirmação explícita; resultado, XP e correção textual próximos da questão. Zoom independente para imagens opcionais.
- Posição pessoal por período, abas acessíveis por teclado, nomes completos, fallback de avatar e estado de anonimato com acesso ao perfil.
- Falhas de carregamento separadas de estados vazios, com nova tentativa. Resposta já salva permanece bloqueada mesmo se a correção falhar ao carregar.
- Validação responsiva em 98 larguras de 280 a 3.840px, texto a 200%, nove estados e rotação por toque: 546 combinações e 32 testes E2E incluídos no CI. Comparação reproduzível em celular/desktop. Sem mudanças de RPC, regras de XP ou migrations.
- Docs: `docs/ui/competitivo.md`, `docs/business-rules.md` e `docs/design-system.md`.

## 2026-11-10 | Melhoria | Flashcards com biblioteca, editor e estudo mais claros

- **Biblioteca:** criar deck visível, títulos completos, privacidade/origem e ação Estudar; abas com teclado/ARIA, controles de 44px, falhas persistentes com retry e curtidas protegidas contra envio duplicado.
- **Estudo:** revelar e avaliar separados da navegação, corrigindo o Próximo fora da tela no celular. Zoom separado do botão de virar; face oculta fora da leitura acessível; falha de imagem com mensagem. Virada curta, sem contadores ou dicas animadas em loop.
- **Rodadas:** progresso por cards avaliados, confirmação antes de embaralhar respostas existentes e restauração do deck original após reforço. Resultado com singular/plural correto e revisão dos erros em destaque; autoavaliação local informada.
- **Editor:** rótulos associados, privacidade explicada, contagem de cards completos e imagens opcionais recolhidas. Proteção de saída sem salvar, confirmação ao remover conteúdo, bloqueio durante gravação/upload e recuperação de falha. Limite de imagem configurado em 2 MB para o módulo.
- **Curtidas:** diálogo nativo com Escape, ciclo de Tab, restauração de foco e recuperação de falhas.
- **Evidências:** fixtures, Playwright e galeria reproduzível com antes/depois de 13 etapas/estados, em mobile/desktop. Sem dependências ou migrations novas.
- Docs: `docs/ui/flashcards.md`, `docs/business-rules.md` e `docs/design-system.md`.

## 2026-11-10 | Correção | Restaura o resumo do Caderno de Erros

- Restaurados os cards compartilhados `app-kpi-card` usados antes do commit `3aba334` (09/11). O nome extenso do tema prioritário volta a usar reticências, com texto completo no `title`, impedindo que um único tema estique os quatro cards.
- Subtítulo inicial e grid dos indicadores recuperam a apresentação anterior; removidos os estilos específicos do resumo introduzidos ontem. Mantidos filtros, revisão e demais correções do fluxo.
- Regressão reproduzida com os dados da captura de produção: 574 pendências, zero dominadas e “Imunidade Adaptativa (Celular e Humoral)”. Testes e capturas em 390 e 1440px.

## 2026-11-10 | Ajuste visual | Cores dos indicadores do histórico

- Restauradas as cores semânticas nos valores e ícones dos cards iniciais: verde para progresso, âmbar para atenção e vermelho para prioridade de revisão, com os limites anteriores de aproveitamento.
- Acerto geral com fundo azul institucional preenchido e valor/ícone brancos; demais cards com fundo branco e valores/ícones nas cores semânticas. Mantidos o formato compacto, espaçamentos e posição dos ícones, sem faixa superior.
- Documentação e comparação visual do histórico atualizadas.

## 2026-11-09 | Melhoria | Histórico com contexto e revisão acessível no celular

- Indicadores com contexto visível no celular, acerto geral em destaque e tema prioritário legível; recomendação de treino próxima do resumo.
- Filtros com rótulos, busca e favoritos em controles de 44px. A interface explicita o escopo: evolução e lista filtradas; KPIs e temas acumulados.
- Tabela substituída por lista responsiva com títulos completos, data, modo, nota, acertos e link de resultado acessível por teclado. Mantidas ordenação, paginação de 10 itens e consulta das últimas 50 tentativas.
- Evolução com comparação explícita entre primeira e última nota; gráfico sem animação de atualização, com descrição acessível e cores da marca. Temas ordenados por aproveitamento e expansíveis após os cinco primeiros.
- Estado vazio único, falhas parciais preservando indicadores, retry sem reload e favoritos com rollback, mensagem e invalidação de cache.
- Fixtures e Playwright para filtros, paginação, favoritos, navegação e textos extensos; galeria antes/depois mobile/desktop com seis estados. Sem dependências ou migrations novas.
- Documentação: `docs/ui/historico.md`, `docs/design-system.md` e `docs/business-rules.md`.

## 2026-11-09 | Melhoria | Minhas notas com metas e preenchimento mais claros

- **Contexto:** período/semestre identificados, nome completo do eixo visível e contagem de avaliações lançadas. Abas com seleção azul sublinhada e indicadores de status preservados.
- **Leitura:** status por texto, legenda do mínimo na barra e distinção entre ausência de nota e zero. Teoria e prática continuam independentes, com os cálculos existentes.
- **Preenchimento:** campos de pelo menos 44px, cabeçalhos Avaliação/Sua nota, agrupamento de partes com peso total e orientação de salvamento automático. Estados de gravação/exclusão informados; limpeza bloqueada durante gravações e campos bloqueados durante a exclusão.
- **Acessibilidade:** setas/Home/End nas abas, associação ao painel, foco visível, erros ligados ao campo e aviso que também move o foco. Movimento reduzido respeitado; dados e barra sem animação decorativa.
- **Evidências:** fixture com composição do 2º período, Playwright com cenários de falha e casos extremos, capturas antes/depois em mobile/desktop e galeria interativa local. Sem dependências ou migrations novas.
- Docs: `docs/minhas-notas.md`, `docs/ui/minhas-notas.md` e `docs/design-system.md`.

## 2026-11-09 | Melhoria | Caderno de Erros com revisão guiada e UI mais clara

- **Próxima ação:** botão “Começar revisão” abre a fila de questões pendentes da página atual. Geração de simulado passa a painel secundário expansível.
- **Consistência do resumo:** valores com o mesmo tamanho e peso nos quatro cards e larguras iguais no desktop; removida a redução de tipografia dos dois últimos indicadores. Cards mais compactos: sem altura mínima nos rótulos, menos padding vertical e 6px entre rótulo e valor.
- **Cores do resumo:** restauradas as cores anteriores na faixa superior, nos valores e nos ícones com fundo suave, preservando o formato compacto dos novos cards.
- **Lista:** resumo mais compacto, nomes de tema com quebra de linha, contagem em pt-BR, seleção explícita Pendentes/Dominadas e filtros organizados para celular. Limpar filtros mantém o status selecionado.
- **Leitura e toque:** prévia do enunciado em duas linhas, Refazer com texto, botões de pelo menos 44px, foco visível, estado dos accordions acessível e feedback `bm-press`. “Errou de novo” passa a “Precisa de mais uma revisão”.
- **Refazer:** posição real na fila, progresso e feedback de acerto/erro. A explicação retornada pela RPC agora é exibida após responder; antes não era aplicada ao card. Acesso direto aparece como questão avulsa.
- **Consistência:** descarta respostas antigas de filtros; impede revisão durante carregamento e debounce; atualização de domínio informa processamento, trata falha e recarrega a lista/contagem.
- **Simulado:** a UI explica os filtros efetivamente aceitos e impede geração com busca por enunciado ou múltiplos tipos selecionados, que a RPC atual não recebe. Sorteio e correção continuam server-side.
- **Responsividade:** versão aprovada validada em 320, 390, 768, 1024 e 1280px, com texto ampliado a 200%, nomes longos e checagem de recorte interno dos cards.
- **Evidências:** fixtures, testes Playwright e gerador de galeria antes/depois para mobile/desktop com demo, pior caso, vazio, uma questão e falha. Sem novas dependências ou migrations.
- Docs: `docs/ui/caderno-erros.md`, `docs/design-system.md` e `docs/business-rules.md`.

## 2026-11-09 | Melhoria | Simulados com toque e movimento no padrão iOS

Primeira rodada de polimento de UI no módulo de simulados, tendo o iOS como referência (a maioria dos alunos usa aparelhos Apple).

- **Cabeçalho da prova não some mais.** Cronômetro, progresso e **Finalizar** saíam da tela ao rolar uma questão longa, no celular e no desktop. O `sticky` nunca funcionou porque `.main-content` era contêiner de rolagem (`overflow-y: auto`); passou a `overflow-x: clip`. No celular a barra encosta abaixo do topo fixo do app (`--bm-topbar`) e é translúcida.
  - A correção é no shell do dashboard, então vale para qualquer `sticky` de página dentro dele.
  - A grade de decks de `/dashboard/flashcards` estourava 25px no celular e ganhou `grid-cols-1`.
- **Cabeçalho no celular:** contador `0 / 6` em uma linha (quebrava em duas), cronômetro com algarismos tabulares e mais espaço para o nome da prova.
- **Feedback no toque** (`bm-press`): alternativas, grade de questões, Anterior/Próxima, botões do cabeçalho, cards do hub, modo, opções do Montar simulado, próximos passos do resultado e todo `app-ui-button`.
- **Fim do hover preso no toque:** `hover:` só vale onde existe hover (`future.hoverOnlyWhenSupported`). Vale para o app inteiro.
- **Alternativas mais largas no celular:** o botão de eliminar, invisível no toque, deixou de reservar largura, e o card da questão tem menos respiro lateral.
- **Confirmação** (`app-ui-confirm-dialog`, usada no app e no admin): entra em 200ms em vez de aparecer seca (a classe `animate-in` não existia), texto centralizado e dois botões de mesma largura.
- **Resultado:** nota com vírgula decimal (`33,3%`, era `33.3%`); blocos entram em cascata e a barra da nota se revela. O brilho das barras anima por `transform` (era `left`).
- **iOS:** campos com fonte mínima de 16px no toque (o Safari dava zoom ao focar busca e resposta discursiva), sem flash cinza no toque, sem atraso de toque duplo em botões e links.
- Docs: `docs/design-system.md` (Toque E Movimento, SimuladoHeader).

## 2026-11-06 | Feature | Cupons restritos a e-mails ou usuários específicos

Um cupom agora pode valer só para quem você escolher: por e-mail (mesmo de quem ainda não tem conta) ou por usuário da plataforma.

- **Admin** (`/admin/cupons`, formulário do cupom): caixa **Restringir a e-mails ou usuários específicos**. Ao marcar, aparece a lista de destinatários:
  - adiciona usuário buscando por nome ou e-mail;
  - cola e-mails de uma vez (um por linha ou separados por vírgula/ponto e vírgula, serve colar coluna de planilha): normaliza, tira repetidos e devolve ao campo o que não parece e-mail;
  - remove um a um ou todos. Na listagem, selo **Restrito · N** ao lado do código.
  - Restrito com lista vazia não salva.
- **Checkout**: quem não está na lista vê "Cupom inválido", igual a um código que não existe. Quem é destinatário por e-mail só ganha o desconto com o e-mail **confirmado** na conta. Vale só para pagamento único, como os demais cupons.
- **Segurança**: `validar_cupom` passa a usar sempre o usuário da sessão e ignora `p_user_id` (só a edge, com service_role, informa o usuário). Antes, um autenticado podia passar o id de outra pessoa.
- **Banco** (`20261106130000_cupons_restritos_destinatarios`): coluna `cupom.restrito`, tabela `cupom_destinatario` (RLS, só admin lê, sem escrita direta, sem grant para `anon`), `validar_cupom`, `admin_listar_cupons` e `admin_salvar_cupom` atualizadas. `admin_salvar_cupom` ganhou `p_restrito` e `p_destinatarios` (omitidos = mantém), e a assinatura antiga foi removida. Teste: `supabase/tests/cupons_restritos_test.sql`.
- **Deploy:** `db push` antes do frontend. A edge `mp-processar-pagamento` não muda (já chama `validar_cupom` com o id do JWT).
- Docs: `docs/business-rules.md` (Cupons de desconto e comissão de indicação).

## 2026-11-06 | Feature | Minhas notas: dimensões de nota por período

O regulamento de avaliação 2026.2 divide a nota de cada eixo em dimensões independentes (Cognitiva × Habilidades e Atitudes, ou Dimensão Única), cada uma com as suas avaliações e pesos, e exige 70 em cada dimensão, sem compensação. O aluno agora tem isso no app, com as próprias notas e o que fazer a seguir.

- **Aluno** (`/dashboard/notas`, grátis, item **Minhas notas** no menu, sem selo de novidade): vê o regulamento publicado do período do perfil. Lança as notas por avaliação, inclusive partes como APG 20 + 15 e Memorial 2,5 + 2,5. Salva ao sair do campo, valida o peso ("Máximo 15") e recalcula na hora.
  - Por dimensão: placar, barra até o mínimo, uma frase do que fazer e os campos de nota.
  - Frases: falta uma avaliação → nota exata ("Tire 11,5 na Prova N3"); faltam várias → % exigido no que falta + meta da próxima ("Próxima: TPI, mire em 20,3 de 30"); 70 fora de alcance na teoria → mira nos 40 do exame especial.
  - Aviso de foco de uma linha quando algo pede atenção, abas por eixo com status, regras recolhidas e "Apagar minhas notas".
  - Sem período no perfil, a tela pede o período ali mesmo. Período ainda sem regulamento mostra os disponíveis. Rodapé: calculadora independente; a nota oficial é a do portal da faculdade.
- **Admin** (`/admin/notas`, em Conteúdo → Dimensões de nota): lista por período com status e adesão dos alunos; publicar/tirar do ar (publicar arquiva o anterior do período e avisa os alunos no sino, uma vez); "Avisar alunos" para regulamento no ar ainda sem aviso; duplicar para outro semestre/período; excluir.
  - Editor da árvore: cabeçalho (período, semestre, 70/40/75%, fonte, observação), eixos com Teoria + prática ou Dimensão única, itens com pontos, detalhe, ordem e "Dividir em partes". Lateral de conferência (somas e problemas). Confirmação ao remover item com notas de alunos. Guard de alterações não salvas.
- **MCP**: `listar/obter/criar/atualizar/publicar/excluir_dimensoes_nota`. Atualizar com a árvore nova herda os ids por sigla/tipo/nome e preserva as notas lançadas.
- **Banco**:
  - `20261106120000_notas_dimensoes_periodo`: 5 tabelas com RLS. A estrutura é admin-only e não tem grant para `anon`; o aluno lê só os próprios lançamentos. RPCs do aluno (`get_minhas_notas`, `salvar_nota_lancamento`, `limpar_minhas_notas`) e do admin.
  - `20261106120100_notas_regulamentos_1_2_periodo`: 1º e 2º período 2026.2 (SOI, HAM, IESC, MCM, PIEPE), já publicados.
  - **Deploy:** `db push` antes do frontend e redeploy de `boramed-mcp`. Depois do deploy, usar "Avisar alunos" nos dois regulamentos para notificar os alunos do 1º e 2º período.
- Seed local: `aluno-notas@boramed.com` (1º período, meio de semestre) , `aluno-notas-2p@boramed.com` (2º, sem notas) e `aluno-notas-9p@boramed.com` (9º, sem regulamento). Senha `Teste123!`.
- Docs: `docs/minhas-notas.md`, `docs/business-rules.md`, `docs/mcp-conteudo.md` e ADR-044.
- Tela do aluno simplificada (pedido do Guilherme: estava carregada). Saem o hero com números, os cartões de "Próximos passos", a régua com legenda, o texto de ritmo, as descrições dos itens e o simulador. Fica cabeçalho simples, um aviso de foco de uma linha (só quando algo pede atenção), abas por eixo e, por dimensão, placar, barra até o mínimo, **uma frase** do que fazer e os campos de nota. Regras recolhidas em três linhas.
- Admin: a lista virou linhas de largura total (antes, um card por período com muito espaço vazio); o resumo de números foi para o subtítulo.
- Menu do perfil no mobile: fica acima da barra inferior (antes ela cobria os últimos itens em telas baixas) e rola quando não cabe na tela.
- Ajustes da revisão de código:
  - Dividir um item com nota, ou reduzir os pontos abaixo de uma nota lançada, agora pede confirmação no editor e entra na contagem de notas removidas. Antes, a nota sumia sem aviso.
  - Trocar a estrutura do eixo também confirma quando há notas.
  - O editor fica travado durante o save e reage à troca de `:id` na rota.
  - "Tirar do ar" pede confirmação, e só dá para excluir o que não está no ar.
  - A leitura do ritmo não diz mais "dá para virar" quando os 70 já estão fora de alcance.
  - Nota acima do peso é limitada ao peso no cálculo.
  - Gravações seguidas no mesmo campo não deixam mais a tela diferente do banco.
  - MCP: um id não é herdado duas vezes; `exame_especial` omitido mantém o valor atual; escrita por período exige `id` quando há mais de um regulamento vivo.
- Verificado:
  - Teste SQL `notas_dimensoes_test.sql`: privilégios, conteúdo, aluno sem período, lançamento validado, isolamento, admin (validações, ids preservados, divisão e redução de pontos contadas, publicar/arquivar/notificar, exclusão bloqueada no ar) e limpar.
  - Frontend: 993 testes unitários (17 novos no motor de cálculo) e 2 E2E novos (`notas.spec.ts`); E2E de gabaritos sem regressão.
  - MCP: Deno (herança de ids) e `deno check`, mais integração local reenviando a árvore sem ids (0 notas perdidas).
  - `ng build` de produção sem avisos, advisors do Supabase sem achados e revisão visual em 1440 e 390 px.
  - Não verificado: as ferramentas MCP via OAuth, porque exigem deploy.

## 2026-11-05 | Feature | Gabaritos: cadernos de prova

Uma mesma prova (ex.: N1 2026.2 do 3º período) costuma ter vários cadernos com as mesmas questões em ordem diferente. Agora é possível cadastrar de 1 a 12 cadernos por prova, cada um com **nome** e **folha de respostas própria**.

- **Editor** (`/admin/gabaritos`): novo passo **Cadernos da prova**, com "Adicionar caderno", atalhos de nome (Próximo caderno, Azul, Verde, Amarelo…) e nome digitado, renomear e excluir (com confirmação se há respostas). O cartão-resposta ganha **abas por caderno** com o progresso de cada um, e a lateral mostra o progresso por caderno e a distribuição de letras do caderno aberto. Nº de questões e A–D/A–E valem para todos os cadernos; colar gabarito aplica no caderno aberto. Publicar com caderno sem nenhuma resposta pede confirmação. O card da lista do admin mostra os cadernos com o progresso de cada um.
- **Aluno**: com vários cadernos, a tela pergunta **"Qual é o seu caderno?"** e não mostra resposta nenhuma antes da escolha (a ordem das questões muda, então chutar daria nota errada). Depois, a faixa "Seu caderno" troca entre eles, e a grade, a conferência de nota e as marcações são por caderno. O caderno escolhido é lembrado no aparelho. Prova de um caderno só não muda nada (marcações antigas continuam valendo).
- **Público**: o card da lista e a vitrine mostram os nomes dos cadernos, **sem nenhuma letra**. O e-mail de aviso cita os cadernos quando há mais de um.
- **MCP**: `criar_gabarito` aceita `cadernos`; `atualizar_gabarito` troca a folha de um caderno (`caderno`) ou redefine a lista (`cadernos`, casando por nome).
- **Banco**: migration `20261105190000_gabaritos_cadernos` (tabela `gabarito_prova_caderno` com RLS admin-only e sem grant para `anon`; `gabarito_prova_questao` passa a `(caderno_id, numero)`). Gabaritos existentes viram 1 "Caderno único", sem mudar link nem respostas. `admin_salvar_gabarito_prova` recebe `cadernos[]` e continua aceitando o payload antigo; `get_gabarito_prova` mantém `questoes` (= 1º caderno) na raiz só por compatibilidade durante o deploy. Renomear caderno preserva id e slug. **Deploy: `db push` antes do frontend**, e redeploy de `enviar-campanha-email` e `boramed-mcp`.
- Seed local: `n1-3-periodo-2026-2` (N1 · 3º período 2026.2) com 3 cadernos (Azul, Verde, Amarelo), a questão anulada em posição diferente em cada um e uma em análise no Amarelo.
- Docs: `docs/gabaritos-extraoficiais.md`, `docs/business-rules.md`, `docs/mcp-conteudo.md` e ADR-043.
- Verificado: teste SQL `gabaritos_provas_test.sql` com 7 blocos (cadernos: folha própria, renomear preserva slug, remoção, validações, vitrine sem letras, payload legado, cascade); 976 testes unitários; 10 E2E de gabaritos (4 novos: vitrine e lista com cadernos, aluno escolhe e alterna cadernos sem misturar marcações, admin cadastra 2 cadernos, recarrega e exclui); Deno (e-mail com cadernos) e `deno check` de `boramed-mcp` e `enviar-campanha-email`; `ng build` de produção sem avisos; revisão visual em 1360/1100/390 px. Não verificado: envio real do e-mail pelo Resend e as ferramentas de MCP com cadernos via OAuth (exigem deploy).

## 2026-11-05 | Feature | Gabaritos extraoficiais (grátis)

- Novo `/admin/gabaritos`: a equipe cadastra o gabarito de uma prova recém-aplicada (tipo, período, semestre, A–D/A–E, nº de questões) num cartão-resposta com digitação rápida (letras em sequência; `X` anula; espaço deixa em análise), colagem de gabarito em vários formatos, área e comentário por questão, progresso e distribuição das letras. Ao publicar: aviso in-app aos alunos do período (uma vez só), copiar link e WhatsApp. Selo "conferido com o oficial" quando o oficial sai.
- Páginas públicas `/gabaritos` e `/gabaritos/:slug` (sem login, SSR com título/OG por prova) e o mesmo conteúdo em `/dashboard/gabaritos`, com item **Gabaritos · Grátis** no menu. Aba **Conferir minha nota**: o aluno marca ou cola as respostas e vê nota, acertos/erros e a correção linha a linha. Anulada pontua para todos; em análise fica fora da conta.
- Landing: seção `#gabaritos`, selo "Grátis" no hero, item no menu, no plano Grátis, no FAQ e no rodapé, com o aviso de gabarito extraoficial e de independência da Afya. Sitemap inclui `/gabaritos`.
- Sino de notificações abre `dados.link` interno.
- Banco: migration `20261105120000_gabaritos_provas` (RLS admin-only, sem grant para `anon`, leitura pública só por RPC que filtra publicado). Seed local com 4 gabaritos publicados + 1 rascunho do 6º período.
- Docs: `docs/gabaritos-extraoficiais.md`, `docs/business-rules.md` e ADR-043.
- Ajustes da revisão: aviso ao período só conta como enviado se alguém recebeu, com botão "Avisar alunos agora"; exclusão por RPC; guard de alterações não salvas no editor; colagem numerada imune a palavras ("da", "e") e limitada a 200; corte de questões avisa sobre área e comentário; detalhe acompanha troca de slug na mesma rota; 404 real no SSR; visualização contada uma vez por sessão.
- Segunda rodada (pedidos do Guilherme):
  - "Avisar alunos" também manda **e-mail**: até 50 alunos do período, fora de Ipatinga primeiro, pela tubulação de campanhas (segmento `gabarito`, uma campanha por gabarito, prévia no editor, histórico e Retomar em `/admin/campanhas`).
  - **MCP** com CRUD completo de gabaritos (`listar/obter/criar/atualizar/publicar/excluir_gabarito`).
  - Selo "NOVO" em Gabaritos no menu do app, no formato do selo PRO e em azul (publicação nas últimas 24h; no mobile, no item do menu do perfil e com um ponto no avatar).
  - Sem selo "Grátis" nas telas de gabarito.
  - Compartilhar usa a folha nativa do celular, com fallback para o WhatsApp.
  - Ícone novo em "Conferir minha nota".
  - Espaçamento do gabarito dentro do app igual ao das outras telas.
  - Admin em largura total, inputs (select, number, date, textarea) no padrão `ui-field` e semestre no `app-ui-select`.
  - Dica de que o link copiado é público e abre sem login.
- Terceira rodada: **ver o gabarito exige conta**.
  - O link público vira uma vitrine com convite ao cadastro: prova, contagens, respostas borradas com cadeado, "Criar conta e ver o gabarito" e "Já tenho conta · Entrar".
  - As respostas só saem por `get_gabarito_prova` para `authenticated`; a nova `get_gabarito_prova_vitrine` é pública e não tem nenhuma letra.
  - Depois do cadastro (com confirmação de e-mail) ou do login, o aluno cai direto no gabarito: `?next` no login e destino guardado no navegador, consumido pelo painel.
  - Cadastro e login mostram o contexto "Falta pouco para ver o gabarito". Logado, as páginas públicas levam ao app.
  - Textos da landing ajustados ("é só criar sua conta").
  - Verificado: 6 E2E (vitrine sem respostas, inclusive chamando a API com a anon key; cadastro com contexto; login devolve ao gabarito; destino consumido) e 958 testes unitários.
- Verificado: `ng build` de produção sem avisos; 954 testes unitários; 4 E2E de gabaritos (stack local); 208 testes Deno (inclui template do e-mail e parser do MCP); `deno check` de `boramed-mcp` e `enviar-campanha-email`; teste SQL `gabaritos_provas_test.sql` com 6 blocos (no CI) e o de grants existente. O fluxo de e-mail foi exercitado localmente com chave falsa do Resend (campanha criada, idempotência, nada entregue) e a prévia renderizada. Revisão visual em 1680/1440/390 px. Não verificado: envio real pelo Resend e as ferramentas do MCP com OAuth (exigem deploy).

## 2026-11-03 | Fix | Recusas de pagamento: motivo claro e saída pelo Pix

**Análise dos logs de produção (`pagamento_intencao`, `mp_webhook_evento`, logs das edges)**

- Padrão das recusas: `cc_rejected_high_risk` é a principal. O aluno repete o mesmo cartão em segundos e a 2ª/3ª tentativa vira recusa do antifraude. Hoje (03/11, 03h22) um aluno teve 2 recusas por limite no semestral em 2x e, na 3ª, o cartão entrou "em análise" e foi recusado 64 s depois, quando ele já tinha saído da tela. Não voltou. O mesmo "em análise → recusa em ~64 s" aconteceu 5 vezes.
- `cc_amount_rate_limit_exceeded` (visto em produção) caía na mensagem genérica.
- O rate limit de 5 tentativas/15 min somava Pix e cartão: quem teve 5 recusas no cartão ficava 15 min sem conseguir pagar com o Pix que a própria mensagem recomendava.
- Cupom se perdia ao voltar da tela de status para o checkout (o aluno pagava o preço cheio ou desistia).
- O IPN legado do MP chega com `x-signature` que não confere e morre em 401: nenhum IPN foi processado até hoje. Inofensivo agora (o canal moderno entrega em ~1 s), mas a tela não pode depender disso.

**Mudanças**

- `mp-status-detail.map.ts`: códigos que faltavam (`cc_amount_rate_limit_exceeded`, `rejected_insufficient_data`, `rejected_by_regulations`, `rejected_high_risk`, `bank_error`, `cc_rejected_time_out`/`expired_operation`) e copy acionável. Antifraude avisa que repetir o mesmo cartão costuma falhar; limite insuficiente explica que o parcelado consome o limite total.
- Checkout: banner de recusa rola para a vista (no celular ficava acima do Brick, fora da tela), botão **"Pagar com Pix"** que gera o Pix em 1 clique, atalho para os planos mensais quando falta limite no semestral, aviso de cartão ainda em análise (evita cobrança dupla), cupom guardado na aba e reaplicado.
- Erros técnicos das edges (401 do gateway, `invalid form_data`, `attempt_id em uso`...) viram mensagens em português (`core/models/checkout-erros.ts`). 401 = sessão expirada.
- Tela de status: análise pede para manter a página aberta (~1 min), reconsulta ao voltar para a aba e libera o aluno após 2 min. Recusa assíncrona mostra o motivo com "Pagar com Pix agora". Reconsulta ativa do MP (`mp-consultar-pagamento`) a cada ~20 s enquanto pendente. Expirado tem copy por método (Pix, boleto, cartão/3DS, estorno). Falha ao carregar mostra erro com "Tentar de novo" em vez de mandar para `/planos` calado.
- `/planos?ciclo=mensal` abre direto nos planos mensais.
- Edge `mp-processar-pagamento`: rate limit separado por tipo de meio (cartão x Pix/boleto, 5/15 min cada). 429 do cartão aponta o Pix.
- CI passa a rodar também o `checkout.spec.ts` (E2E do checkout embutido; antes só a jornada legada `pagamento.spec.ts` rodava).
- CI: Supabase CLI fixada em 2.122.1. A 3.0.0 (02/11) não aceita mais `[inbucket]` no `config.toml` e o job "DB — invariantes de segurança" quebrava no `supabase start`, independente do código.
- Docs: `business-rules.md` (regras de recusa e nota do IPN), ADR-029 e `testes-automatizados-pagamento.md`.
- Verificado: 31 testes Deno do `mp-processar-pagamento` (5 novos), suíte Deno completa, `deno check`, 951+ testes unitários (2 specs novos), 35 E2E do checkout embutido e jornada legada (9 novos) e `ng build`.

## 2026-11-01 | Fix | Paginação da impressão de simulados

- Corrigida a divisão de alternativas entre páginas em questões extensas: a proteção que existia somente no artigo não era suficiente quando a questão ultrapassava uma folha. Alternativas, figuras com legenda e linhas de resposta agora também têm proteção de quebra.
- Questões e explicações usam fluxo de blocos na impressão, com proteção no host do componente da questão e espaçamento preservado. Questões/alternativas maiores que uma folha continuam nas páginas seguintes sem altura fixa ou recorte.
- Nova suíte de regressão lê PDFs reais: fontes, temas, textos extensos, imagens, discursivas, quatro viewports, cartão-resposta, gabarito comentado e 100 questões. Incluída no CI; PDF.js é usado somente nos testes.
- Regras e validação documentadas em `docs/impressao-simulados.md`, `docs/business-rules.md` e ADR-022.
- Verificado: build de produção, 936 testes unitários, 31 E2E (20 de paginação + 11 de pagamento), TypeScript estrito da nova suíte e revisão visual de PDFs; caso extenso também validado no print nativo do Firefox 158.

## 2026-10-17 | Ajuste | "corno" sai da blocklist

- Migration `blocklist_remove_corno` remove `corno` de `palavra_proibida`. `corna` continua bloqueada.

## 2026-10-17 | Feature | Envio de imagens pelo MCP

- Nova ferramenta `enviar_imagem`: recebe PNG/JPEG/WEBP em base64 ou URL https e devolve a URL para flashcards (`flashcard-imagens`, 2 MiB) ou questões (`questao-imagens`, 5 MiB). Permite que a IA gere uma imagem por outro conector e a coloque no card.
- `excluir_deck_flashcards` passa a remover as imagens que o MCP enviou para o deck.
- Verificado: `deno check` e detecção de tipo/recusa de URL sem https.

## 2026-10-17 | Fix | Consentimento OAuth do MCP recusado por origem

- O Auth montava o link de consentimento com o Site URL `https://boramedoficial.com.br`, que a Vercel redireciona para `www`. A tela chamava `/oauth/authorizations` a partir de `www` e o Auth respondia `400 unauthorized request origin`, exibido como "solicitação expirou".
- Site URL passa a ser `https://www.boramedoficial.com.br` e `www` entra nas URLs de redirecionamento (config local + painel de produção).

## 2026-10-16 | Fix | Leitura completa de provas no MCP

- Adicionada `obter_prova`, que retorna metadados, questões na ordem vinculada, alternativas e temas para leitura editorial completa.
- Atualizados o quickstart MCP e a documentação de ferramentas.
- Verificado: `deno check` e fluxo MCP local com login, descoberta de ferramentas, leitura ordenada de questão da prova, edição/exclusão de conteúdo próprio e recusa de edição de questão preexistente.

## 2026-10-16 | Feature | MCP editorial remoto com OAuth

- Adicionado o endpoint MCP remoto com OAuth 2.1/PKCE, consentimento em `/oauth/consent` e bloqueio por e-mail + papel admin em cada chamada.
- Ferramentas de leitura do acervo e criação/edição/exclusão de questões, provas autorais, PDFs e flashcards. Alterar ou excluir exige autoria registrada pelo MCP.
- A integração e a URL ficam visíveis no admin somente para `arthurcoelho3524@gmail.com`.
- Detalhes de conexão e operação em `docs/mcp-conteudo.md`; decisão arquitetural em ADR-042.
- Verificado: `ng build`, 925 testes unitários, `deno check`, handshake de metadados/401 no Edge Runtime e migration de autoria em produção. Conclusão do OAuth exige login real da conta autorizada.

## 2026-10-14 | Fix | Login caía segundos depois de entrar com o relógio do aparelho adiantado

**Relato de aluno (vídeo): entra, o dashboard abre e alguns segundos depois volta para a tela de login, em qualquer página**

- **Causa:** o supabase-js decide se o token venceu comparando o `expires_at` do servidor com o relógio do aparelho (margem de 90 s). Com o aparelho ~1 h adiantado, todo token novo já nasce "vencido", cada request força um refresh (~32 em 7 s nos logs de auth), o `/token` responde `429 over_request_rate_limit` e o auth-js limpa a sessão (`SIGNED_OUT`). Só uma conta afetada nas últimas 24 h, iPad (app do Google) e Mac Safari. O limite do `/token` é por IP: um aparelho assim também pode derrubar quem está na mesma rede.
- **Agora:** `core/utils/relogio-dispositivo.util.ts` mede o desvio pelo `iat` de um token recém emitido. No `login()` com desvio crítico (token nasceria vencido) a sessão local é encerrada na hora e o login devolve `CLOCK_SKEW`. Num `TOKEN_REFRESHED` crítico (login com Google, sessão já aberta) a sessão local também é encerrada, sem esperar o 429. A tela de login mostra alerta com o desvio e como corrigir (data e hora automáticas). Desvio acima de 5 min que não derruba a sessão só gera um toast de aviso após o login.
- Testes novos para o util, `AuthService` e `LoginComponent`.

## 2026-10-09 | Design | Landing redesenhada: menos cara de template, mais produto

**A landing tinha gradiente azul→roxo espalhado em texto, selo, ícone e botão, esteira de chips em loop, ilustrações geradas por IA (com rótulos em inglês) e seções repetindo o mesmo molde de selo + título + parágrafo + checklist**

- **Direção nova** documentada em `docs/design-system.md` (seção "Landing"): títulos em Bricolage Grotesque e cores do próprio app. O gradiente institucional azul→violeta (mesma receita do BrandPanel e de `/planos`) fica concentrado em três superfícies: palco da hero, faixa da Aurora e plano recomendado. Botão primário no azul de ação do app, navy do logo para texto e chamada final, sem rótulos em caixa-alta.
- **Hero**: prévia montada em HTML com uma questão real do acervo e o diagnóstico por tema, no lugar do screenshot genérico e dos 4 cards flutuando em loop. O fim do título ("antes da prova.") vai no degradê da marca. O H1 passa a ser o LCP (antes ficava invisível até o JS hidratar).
- **Esteira de recursos e faixa de números** viram uma faixa estática de quatro fatos.
- **Aurora**: faixa no gradiente da marca, título curto e a correção contada num relance, sem lista: a Aurora grifa na própria resposta do aluno os trechos que valeram ponto, mostra o que faltou e dá a nota (dados de uma correção real). A demo roda sozinha quando entra na tela (componente `landing-aurora`) e pode ser repetida; a sequência é dirigida por estado, então também aparece com "reduzir movimento". Disclaimer de independência mantido.
- **Como funciona**: abas verticais (Treinar, Revisar, Acompanhar) com telas montadas do app usando rótulos reais (modos Simulado/Estudo, Caderno de Erros, sequência, ranking). Componente `landing-ciclo`, navegável por teclado.
- **Modos de treino**: cartão-resposta, lâmina, seleção de temas reais do 1º período e flashcard que vira no clique, no lugar das imagens geradas. Nova `landing-page/lamina-he.webp` (recorte da lâmina que já existia).
- **Removidas** as seções "Inteligência de estudo" e "Passo a passo" (repetiam "Como funciona"). Depoimentos e fundador viram uma seção só; garantia, comunidade e pagamento viram uma linha abaixo dos planos.
- Copy, preços, planos, FAQ, âncoras (`#demo`, `#aurora`, `#treinos`, `#planos`, `#faq`) e o contrato do e2e de planos preservados. `#solucao` virou `#como-funciona`.
- Verificado: `ng build` sem aviso de budget, e2e "Landing — seção de planos" verde, capturas em 390/820/1440 px e contraste AA nos pares de cor da página.

## 2026-09-29 | Fix | Simulado de laboratório repetia as mesmas questões / não gerava + tentativas fantasma com 0%

**Três relatos de aluno: "não consigo gerar alguns simulados", "gera sempre as mesmas questões que já fiz" e "às vezes finalizo duas vezes e na segunda aparece 0%"**

- **Laboratório ignorava questão sem imagem**: `gerar_simulado_personalizado` filtrava `imagem_url IS NOT NULL` em laboratório, mas há questões de laboratório conceituais (sem lâmina) e a contagem por tema nunca aplicou esse filtro. Resultado: Ciclo Cardíaco mostrava 25 questões, o gerador só enxergava as 5 com imagem — pedir 20 devolvia sempre as mesmas 5; Genética mostrava 15, tinha 0 com imagem e dava "Nenhuma questao encontrada". Migration `20260929120000` remove o filtro do gerador (corpo idêntico ao de `20260918120000`; mesma assinatura, grants preservados). Regra "laboratório SEMPRE tem imagem" reescrita em `docs/business-rules.md`. O front já renderiza questão sem imagem e o banco não tem constraint que exija.
- **Tentativas fantasma**: `iniciar`, `retomar` (detalhe da prova) e `confirmarFinalizacao` (execução) não tinham trava de reentrada; duplo toque disparava duas RPCs antes do `[disabled]` renderizar. Em prod há alunos com 4–5 tentativas da mesma prova criadas em ~20 s, quase todas com 0 respostas e nota 0% que entram no Histórico. Agora o segundo toque é ignorado. Causa do "0%" é provável, não confirmada com a aluna.
- Testes novos de duplo toque para iniciar e finalizar (falham sem a trava). As tentativas fantasma já gravadas em prod não foram limpas.

## 2026-09-29 | Fix | Comissão de cupom passa a incidir sobre o valor líquido

**A prestação de contas calculava a comissão sobre o valor bruto pago pelo aluno, antes da taxa do Mercado Pago**

- **Antes:** `comissao_vendas_calculadas` usava `pagamento.valor_centavos` (já com o desconto do cupom, mas sem descontar a taxa do gateway). O responsável recebia percentual de dinheiro que nunca chegou ao caixa.
- **Agora:** a base é `pagamento.liquido_centavos`, com fallback para `valor_centavos` quando o líquido não foi informado (mesma regra do financeiro). Migration `20260929130000`, só `create or replace` da função (assinatura e colunas de retorno inalteradas, então `admin_comissoes_competencias`, `admin_comissao_detalhe` e `admin_fechar_comissao` herdam a mudança sem alteração). Em prod, os 24 pagamentos aprovados com cupom têm líquido preenchido.
- **UI:** a tabela de competências mostra "Base (líquido)" com o valor pago em texto secundário; o detalhe e o PDF de repasse ganharam a coluna "Líquido" ao lado de "Valor pago", e o texto "Como foi calculado" descreve a nova base. A skill `prestacao-contas-cupom` passa a usar líquido por padrão.
- **Competências já fechadas/pagas não mudam sozinhas** (snapshot congelado): ficam como "divergente" até serem recalculadas. Em prod: agosto (MA20, YAS20) e julho (CALOURO20) já foram pagos sobre o bruto; setembro (MA20, YAS20) está fechado e não pago, então precisa refechar para adotar a nova base.

## 2026-09-19 | Feature | Caderno de Erros bloqueado no gratuito + copy na landing

- **Gate explícito pra conta gratuita**: rota `/dashboard/caderno-de-erros` ganhou `lazyNivelPagoGuard` (mesmo guard já usado pela impressão — bloqueia só quem não tem nenhum plano pago, libera Essencial e Avançado) e o item de menu ganhou `requerPago` (aparece bloqueado com paywall em vez de sumir, mesmo padrão de Materiais/Flashcards). O backend já bloqueava via `tem_assinatura_ativa()`; isso fecha o lado da UI, que antes deixava o gratuito clicar e só receber um erro de RPC cru.
- **Landing page**: Caderno de Erros citado na aba "Revisar" da seção de solução, no FAQ de revisão de erros, na lista de benefícios do Essencial/Avançado e no "não inclui" do plano grátis.

## 2026-09-18 | Feature | Caderno de Erros

**Aluno revisita questões erradas de qualquer prova/simulado, refaz avulso ou monta um simulado só com os próprios erros**

- **Nova tela `/dashboard/caderno-de-erros`**, sem paywall extra: quem é Essencial já só vê erros de questões nacionais (é tudo que já acessa hoje), Avançado vê nacional/processual/laboratório. É recurso de assinante — plano gratuito não entra. Filtros por tipo de questão e tema (dois selects), busca por texto no enunciado (debounce, servidor), paginação (10 por página), KPIs (pendentes, dominadas nos últimos 7 dias, tema mais fraco, tipo com mais erros).
- **Menu do perfil no mobile ganhou seção "Módulos"** (Histórico + Caderno de Erros por enquanto), separada de "Conta" (Perfil, Assinatura, Comunidade, Sair) por um divisor. `NavItem` ganhou a flag `ocultoNaBarraMobile`: todo módulo que não couber na barra inferior entra ali automaticamente — o próximo módulo não precisa mais de uma exceção hardcoded no template do menu.
- **"Errada" usa a mesma convenção do histórico**: resposta mais recente do aluno para a questão, em tentativa finalizada, nota abaixo de 70. **Questões discursivas ficam fora por enquanto** — o caderno só lista fechadas (múltipla escolha, verdadeiro/falso, associação).
- **Refazer avulso não conta como tentativa nova**: responde ali mesmo, servidor corrige na hora, mas nada é gravado em `tentativa`/`tentativa_resposta` — o histórico do aluno fica intocado. Acertar marca a questão como "dominada" e ela sai da lista sozinha; errar de novo desfaz isso. O feedback pós-resposta é o mesmo padrão já usado no resto do app (cor nas alternativas + explicação abaixo), sem caixa/aviso próprio.
- **"Gerar simulado com esses erros" é diferente**: monta uma tentativa de verdade (conta no histórico normalmente), reaproveitando o mesmo motor de sorteio de `gerar_simulado_personalizado` (novo parâmetro `p_apenas_erros`, sem quebrar as chamadas existentes).
- Reaproveita a tela de revisão pós-tentativa já existente (`.../revisao?filtro=erros`) para "ver a prova inteira onde errei", em vez de recriar renderização de questão/imagem de lâmina.
- Tabela nova `caderno_erro_status` (estado por aluno/questão) com RLS e escrita só via RPC `SECURITY DEFINER`, seguindo o mesmo hardening de `tentativa`/`tentativa_resposta`.
- **Acertar de novo conta como dominado**: gerar um simulado com os erros e acertar marca a questão como "dominada" (conta no KPI e aparece em "Mostrar dominadas"), via `sincronizar_caderno_erro_status_pos_tentativa`, chamada após qualquer tentativa finalizar.
- **Nome real da prova no Histórico**: "Simulado dos meus erros - N questões" em vez do genérico "Simulado Personalizado" que era forçado pra toda prova personalizada.
- **"Dominada" expira em 30 dias** sem novo movimento (mesmo prazo do grifo) — some da lista, e volta a "pendente" sozinha se ainda for erro de verdade.
- **Lista agrupada por tema** (accordion colapsado por padrão) em vez de um card gigante por questão — resolve a poluição visual pra quem tem volume alto de erros. Cascata tema → disciplina → tipo quando falta tema (91% das nacionais em prod não têm — checado via MCP). Buscando por texto, vira lista plana e compacta. Corrigido também um bug real: `temas` vinha como `text[]` do banco mas o service lia como array de objetos (`.nome` sempre `undefined`).
- **Bug crítico corrigido antes de ir pra prod**: o gate "Essencial só vê nacional" usava `q.formato_prova IS NOT NULL`, mas essa coluna está NULL em 100% das questões reais — deixaria o Caderno de Erros vazio pra todo aluno Essencial. Trocado por `tipo_questao = 'nacional'` e testado com usuário não-admin.
- Verificado: `db advisors` sem alertas, `ng build` limpo, 923 unitários, e o fluxo completo (gerar → acertar → finalizar → dominada → expiração) testado ponta a ponta no banco local.

## 2026-09-16 | Fix | Voltar da borracha para a caneta sem clicar na paleta

**Depois do `Shift + G`, o `G` só ligava e desligava o modo — a borracha continuava na mão**

- **Sintoma:** usou `Shift + G`, quis voltar a grifar e apertou `G`: o modo desligava e religava **ainda com a borracha**, obrigando a clicar numa cor na paleta. O mesmo acontecia pelo botão principal do estojo.
- **Causa:** `G` e o botão chamavam um `toggleModo()` que mexia só em ligado/desligado e nunca na ferramenta. Quem trocava de ferramenta era só a paleta.
- **Correção:** os dois passaram a significar "pegar o marca-texto". Com a borracha na mão, **devolvem a caneta na última cor usada**; com a caneta na mão, guardam. `Shift + G` é o espelho disso para a borracha. A regra ficou no `GrifoService` (`alternarCaneta` / `alternarBorracha`), então teclado e botão não podem mais divergir — era exatamente essa divergência que deixava o botão com o mesmo defeito.
- Verificado: **37 e2e** (3 novos: o ciclo caneta → borracha → caneta pelo teclado, o mesmo pelo botão, e o `G` seguindo guardar quando já está com a caneta). Conferido no stack real: verde → `Shift + G` → `G` volta em verde → `G` guarda.

## 2026-09-16 | Feature | Shift + G vai direto na borracha

**O outro lado da mesma tecla: `G` pinta, `Shift + G` apaga**

- **Com trecho selecionado**, `Shift + G` apaga o grifo dali na hora — e **sem trocar a ferramenta que está na mão**: quem estava com a caneta azul continua com ela depois. É uma passada de borracha, não uma troca de ferramenta.
- **Sem seleção**, entrega a borracha (e, apertado de novo, guarda), do mesmo jeito que `G` faz com o marca-texto.
- **`B` e `E` ficaram de fora de propósito**: as duas respondem alternativa na execução. `Shift + G` é vizinho do atalho de grifar e estava livre — `Shift` + letra já era o padrão do "outro lado da ação" na tela (Shift + A–E elimina alternativa).
- A dica do rodapé da execução e o tooltip da borracha passaram a mostrar o atalho.
- Verificado: **34 e2e** (2 novos: apagar por seleção mantendo a cor na mão, e o liga/desliga sem seleção) e 915 unitários.

## 2026-09-16 | Feature | Atalho G pinta o trecho selecionado, sem pegar a caneta

**Selecionar e apertar `G` grifa na hora — e o atalho passou a valer na revisão**

- **`G` lê o contexto**: com texto selecionado, grifa o trecho na cor em uso (ou apaga, na revisão) **sem exigir que a ferramenta esteja na mão** e sem deixar o modo ligado depois — é uma pincelada, não um estado. Sem seleção, continua ligando e desligando o modo, como antes.
- **O atalho saiu da tela de execução para o serviço de render.** Ele vivia no `keydown` do `TentativaExecComponent` e por isso não existia na revisão, que é justamente onde o estojo fica escondido na borda. Agora é um só, registrado junto com os outros ouvintes de documento enquanto houver bloco grifável na tela.
- Ignorado dentro de `input`/`textarea`/`contenteditable` e com diálogo aberto — ali `G` é só uma letra.
- **E ignorado fora de uma tentativa.** O `questao-card` também renderiza no admin de questões e no gabarito público (`/visualizar`); sem essa trava o atalho ligaria o marca-texto numa tela sem estojo, para pintar algo que não seria salvo em lugar nenhum.
- **Revertido:** o clique fora volta a guardar a ferramenta também na revisão, igual à execução. A exceção que eu tinha aberto para a revisão foi um erro de leitura do que o Guilherme pediu.
- Verificado: **32 e2e** (4 novos do atalho: pincelada com o modo guardado, respeito à cor escolhida, `G` dentro de campo de texto não virando atalho, e apagar por `G` na revisão) e 915 unitários. Conferido no stack real com duplo clique numa palavra + `G`.

## 2026-09-16 | Fix | Diálogo de confirmação volta a escurecer a tela inteira

**O escurecido parava na sidebar — em todas as 14 telas que usam o diálogo**

- **Sintoma:** com um diálogo aberto (limpar grifos, finalizar prova, excluir no admin…), o escurecido cobria só a coluna de conteúdo. A sidebar continuava acesa e clicável por cima do modal.
- **Causa: não era geometria, era pintura.** A div do backdrop tinha `position: fixed; inset: 0` e media a tela inteira (`getBoundingClientRect` confirmou 0,0,1280,900) — mas ela vive dentro do `.main-content`, que tem `isolation: isolate`. Isso cria um contexto de empilhamento, e o `z-50` do backdrop passou a valer só ali dentro; a sidebar, com `z-index: 80` no contexto de fora, pinta por cima.
- **Correção: `<dialog>` nativo aberto com `showModal()`.** Ele vai para a *top layer* do navegador, acima de qualquer `z-index` ou `isolation` da página, e traz o `::backdrop` junto — que passou a ser o escurecido, no lugar da div. Nenhuma mudança de API: mesmos inputs, mesmos outputs, mesmo visual. De brinde vêm o foco preso no diálogo e o Esc nativos.
- Como o `@if` do componente pai é quem tira o diálogo da tela, o fechamento nativo do Esc é barrado e vira `cancelar` — senão a caixa sumiria com o pai ainda achando que está aberta.
- Corrige de uma vez as 14 telas que usam `app-ui-confirm-dialog` (execução de prova, revisão, flashcards e 11 do admin).

## 2026-09-16 | Feature | Grifos seguem para a revisão pós-prova, com borracha

**O que o aluno grifou durante o simulado continua à vista depois, e pode ser apagado**

- **Finalizar a prova não apaga mais os grifos.** Eles eram descartados no `confirmarFinalizacao`; agora seguem no `localStorage` e a revisão (`/revisao`) os pinta por cima da prova já corrigida. Quem recolhe o lixo continua sendo a varredura de 30 dias.
- **Na revisão o estojo só apaga**: borracha e "limpar esta questão", sem paleta, sem espectro. Grifar ali misturaria o que foi marcado sob o relógio com o que foi marcado depois, já lendo o gabarito — e essa é justamente a informação que o grifo carrega. O estojo nem aparece se não houver grifo salvo.
- **Na revisão, "limpar" vale para a revisão inteira, com confirmação.** A primeira versão elegia a "questão em leitura" por `IntersectionObserver` — ou seja, uma ação destrutiva cujo alvo o aluno não via e não escolhia. O escopo passou a ser o da página (a prova toda, que é o que está na tela) e o diálogo de confirmação entrou junto. Na execução, com uma questão na tela, o alvo continua sendo ela e sem confirmação.
- **Sem grifo sobrando, a borracha é guardada sozinha.** Na revisão o estojo só existe enquanto há o que apagar; zerando tudo ele sumia com a ferramenta ainda na mão, e o cursor de borracha ficava preso no texto sem nenhum botão para desligar. Vale para o "limpar tudo" e para apagar o último trecho à mão.
- **O estojo passou a saber em que escopo está** (`execucao` | `revisao`), e esse dado decide a paleta reduzida e o alvo do limpar.
- **A tentativa da revisão passou a vir da rota**, não do estado da navegação. Ela só era preenchida em quem chegava pela tela de resultado — num F5 ou link direto o componente ficava sem `tentativaId`. Isso é o que os grifos precisavam para carregar, e de quebra conserta as **anotações**, que pelo mesmo motivo sumiam ao recarregar a revisão.
- Verificado: **27 e2e** (8 novos cobrindo a revisão: grifo pintado, estojo sem cor, borracha apagando, limpar com confirmação, clique fora não guardando a borracha, cursor voltando ao normal ao zerar os grifos pelos dois caminhos, e a ausência de estojo sem grifo) e 915 unitários. Conferido ponta a ponta contra o stack local: grifar → finalizar → revisão.

## 2026-09-16 | Feature | Marca-texto aceita o espectro inteiro de cores

**A paleta deixou de ser uma lista de quatro e passou a ser um seletor de cor**

- **Grade com 44 cores** (10 matizes × 4 luminosidades + 4 neutros, montada em HSL) cobrindo o círculo de cores, aberta por um botão na paleta. Os quatro atalhos continuam para o uso comum, e **as 4 últimas cores escolhidas viram atalho** — reabrir a grade a cada questão seria trabalhoso. A paleta é preferência do aluno (`bm_grifo_paleta`), não da tentativa: sobrevive ao fim da prova.
- **A grade é painel da página, não o `<input type="color">` do sistema.** A primeira versão usava o seletor nativo e ele abria **cortado, para fora da tela**: o popup é UI do navegador, ancorada no input, e o estojo mora no canto inferior direito — não existe CSS que reposicione aquilo. O painel próprio abre para cima, dentro do dock, com largura presa a `calc(100vw-1.5rem)`, então cabe na tela por construção (e tem e2e medindo isso contra o viewport).
- **O que travava em quatro era o motor, não a UI:** `::highlight()` exige uma regra de CSS por nome de highlight, e elas estavam escritas à mão no `styles.css`. Agora são **geradas em tempo de execução**, uma por cor que entra em cena, numa folha `<style data-bm="grifos">`; cor que sai de cena tem o highlight removido do registro. Pelo mesmo motivo o cursor de caneta saiu de classe de CSS para `[style.cursor]`: não existe lista de regras possíveis quando a cor é livre.
- **A cor do texto passou a ser calculada, não fixada.** Luminância relativa + razão de contraste (WCAG 2.1) escolhem entre texto escuro e branco. Com quatro pastéis dava para cravar `#0f172a`; com o espectro aberto, escolher um roxo forte apagaria justamente o enunciado que o aluno quis destacar. A mesma conta decide o contorno da ponta no cursor (que sumiria em cor escura) e o ícone do botão principal, que assume a cor carregada como fundo.
- **Formato salvo virou v2** (cor em hex). O v1, com as quatro cores por nome, **continua sendo lido e traduzido** — prova pausada antes da mudança não perde os grifos.
- **A paleta aberta quebra em duas fileiras no celular**: com atalhos + recentes + espectro + borracha + limpar, uma fileira só passava da largura da tela e vazava pela borda.
- Verificado: **19 e2e** (cor da grade pintando, inversão do texto em cor escura, recente virando atalho, painel cabendo na tela) e **40 unitários** entre álgebra de intervalos, contraste, cursores e a migração v1→v2. Suíte inteira verde (915).

## 2026-09-16 | Feature | Marca-texto na prova (grifar trechos da questão)

**O aluno grifa enunciado, texto de apoio e alternativas em quatro cores, como faria na prova impressa**

- **Estojo flutuante no rodapé** com liga/desliga, paleta de quatro cores (amarelo, verde, azul, rosa), borracha e "limpar esta questão". Atalho `G` pega e guarda o marca-texto; a dica acima do dock diz o que a ferramenta na mão vai fazer.
- **O modo é explícito de propósito.** No toque, a seleção de texto disputa o mesmo gesto com o long press que risca alternativa (`select-none` existe justamente para o long press não abrir a alça de seleção do sistema). Com o marca-texto na mão a regra se inverte: quem manda é a seleção, e o long press de riscar fica desligado. Clique limpo na alternativa **continua respondendo** — só o clique que termina uma seleção é ignorado.
- **Pintura sem tocar no DOM**, via CSS Custom Highlight API (`CSS.highlights` + `::highlight()`). Foi a escolha central: grifar em cima de Markdown já renderizado por inserção de `<mark>` quebraria a marcação do enunciado e brigaria com o re-render do Angular. Navegador sem a API mostra a prova normal, só sem a pintura — o grifo continua sendo gravado. Baseline desde junho/2025 (Chrome 105+, Safari 17.2+, Firefox 140+).
- **Âncora por offset de caractere dentro do bloco** (`enunciado`, `apoio`, `alt:<id>`), não por nó do DOM. É o que faz o grifo reancorar sozinho ao trocar de questão (o card é reaproveitado), ao re-renderizar o Markdown e depois do F5. Bibliotecas do gênero (rangy, web-highlighter) foram descartadas: as duas mutam o DOM e nenhuma tem release recente.
- **Regra do marca-texto de verdade: a última passada manda.** Grifar por cima com outra cor substitui a anterior no trecho coberto; a mesma cor funde num bloco só. A borracha parte em dois o grifo atravessado pelo meio e leva junto o espaço em volta — sem isso, apagar uma palavra deixava dois riscos soltos pintando o branco.
- **Estado local, como as alternativas riscadas**: `localStorage` (`bm_grifos_<tentativa_id>`), teto de 200 trechos por questão, apagado ao finalizar e chaves de tentativa com mais de 30 dias varridas sozinhas. `localStorage` e não `sessionStorage` porque a tentativa pode ser pausada e retomada dias depois — perder a leitura grifada de uma prova inteira ao fechar a aba doeria. **Não vai para o banco, não entra em resultado, revisão, nota nem estatística de questão.**
- **Posicionamento do dock**: empilhado em cima da aba do widget de suporte, no mesmo canto — os dois são flutuantes e disputariam a faixa lado a lado. A altura sai da posição do suporte, que troca de breakpoint sozinho (`bottom: 2rem` no desktop, `5.5rem` até 480px, onde ele já sobe para escapar da barra de navegação de 64px). No modo foco, onde suporte e barra somem, o dock desce para o rodapé.
- **O cursor vira a ferramenta em cima do texto grifável**: caneta inclinada com a ponta na cor carregada (a mesma que vai pintar o texto, não a da paleta) e bloco deitado para a borracha — silhueta oposta de propósito, para não se confundirem. Desenhados em SVG por data URI, com `text` como fallback de quem não renderizar cursor em SVG; nada de asset binário e nítido em qualquer DPI. Fora do modo marca-texto, cursor normal.
- **Guardado, o estojo se esconde na borda**, igual à aba do suporte logo abaixo: encosta na direita, perde o arredondamento desse lado e desliza para fora no hover, deixando à mostra só os 2rem do ícone — que no toque, onde hover não existe, são o alvo do dedo. Aberto, volta inteiro para dentro da tela.
- **Clique em lugar nenhum guarda o marca-texto**, o gesto de largar a caneta na mesa. Seguram a caneta na mão o próprio estojo, qualquer controle (a alternativa que se marca, navegar, finalizar) e o texto grifável, que é onde ela trabalha. O que decide é **onde o toque começou**, não onde terminou: arrastar do texto para fora é seleção legítima, não clique fora.
- **Seed local ganhou dois casos clínicos longos** (IAMCSST e TEP) com texto de apoio, Markdown e cinco alternativas extensas, nas duas primeiras posições do *Treino Nacional — Cardiologia*: o seed não tinha nenhuma questão com `enunciado_apoio`, que é justamente o material que se grifa.
- Verificado: **14 e2e novos** (`grifar-texto.spec.ts`, incluindo grifo sobrevivendo ao F5 e alternativa não sendo marcada ao grifar) e **21 unitários** da álgebra de intervalos e da serialização. Suíte unitária inteira verde (895) e build de produção limpo.

## 2026-09-16 | Fix | Suíte unitária volta ao verde (campanhas de e-mail)

**Três testes de `admin-campanhas` cobravam uma assinatura de método que a feature de lista manual já tinha mudado**

- **Sintoma:** `Frontend unit (Vitest)` vermelho no CI, com 3 falhas em `admin-campanhas.component.spec.ts` do tipo `expected [ 'sem_assinatura_ativa' ]` mas recebido `[ 'sem_assinatura_ativa', [] ]`.
- **Causa: os testes estavam desatualizados, não o código.** A campanha por lista manual (`20260911130000_campanha_email_lista_manual`) acrescentou `emailsManuais` em `contarPublicoCampanha` e `destinatariosManual` em `dispararCampanhaEmail`. O componente passa os dois corretamente e o serviço só os envia no segmento `lista_manual` — as assertivas é que continuaram cobrando a assinatura antiga.
- **As três assertivas passaram a verificar a chamada completa**, incluindo os argumentos novos. Asserção parcial foi exatamente o que deixou o CI vermelho sem ninguém notar.
- **Teste novo para o caminho `lista_manual`**, que não tinha cobertura neste nível apesar de ser o motivo dos argumentos: contagem e disparo levam a lista já deduplicada e sem os tokens que não são e-mail.
- Verificado: **874 unitários verdes, zero falhas** — a suíte inteira no verde pela primeira vez desde que a lista manual entrou.

## 2026-09-16 | Fix | `db reset` e CI quebrados desde 14/09

**A migration que trancou o backup manual do Arthur derrubava todo banco que nasce do zero**

- **Sintoma:** `npx supabase db reset` e o job `DB — invariantes de segurança` do CI morriam em `20260914183834_trancar_backup_tentativa_arthur.sql` com `relation "public.backup_tentativa_arthur_20260910" does not exist (SQLSTATE 42P01)`. Todo PR aberto desde 14/09 nasceu vermelho, e ninguém conseguia resetar o banco local.
- **Causa:** a tabela foi criada à mão direto em produção, fora do fluxo de migrations. Em prod ela existe e a migration roda; num banco que nasce das migrations (local e CI) ela nunca existiu, e o `revoke` era a primeira linha a estourar.
- **Correção:** os quatro comandos passaram para dentro de um bloco `do $$` guardado por `to_regclass(...) is null`, que sai com um `raise notice` quando a tabela não existe. **A migration virou re-executável em qualquer banco sem mudar nada em produção** — lá a tabela existe e o bloco roda exatamente como antes.
- **Por que editar uma migration já aplicada, contrariando a regra:** o `schema_migrations` de produção já registra esta version, então o arquivo nunca mais roda lá — editar não cria divergência, *conserta* a que existia entre o repo e um banco limpo. Confirmado depois do fix: `db push --linked --dry-run` responde `upToDate: true` e a tabela em prod segue com RLS ligada, zero policies e sem `SELECT` para `anon`/`authenticated`.
- Verificado: `db reset` completo verde pela primeira vez desde 14/09 (201 migrations + seed), e `grants_gabarito_test.sql` — o mesmo arquivo que o CI roda — passando nos 5 invariantes.

## 2026-09-15 | Feature | Módulo de pesquisas in-app

**Formulário de pesquisa na entrada do app, com construtor e resultados no admin**

- **Novo módulo `/admin/pesquisas`**: listagem (com respostas, dispensas e status), construtor de formulário e tela de resultados. Entra em Comunicação, ao lado de Avisos.
- **Seis tipos de campo**: texto curto, texto longo, escolha única (radio), múltipla escolha (checkbox), escala (1 a 3/4/5/7/10 com rótulos nos extremos) e NPS (0–10). Cada pergunta pode ser marcada como obrigatória e reordenada no construtor.
- **Entrega igual à dos avisos** (ADR-014): modal no shell do dashboard, verificado uma vez por sessão, recortado por `segmento` (`todos | pagantes | gratuitos | essencial | avancado`) e com `encerra_em` opcional. **A pesquisa nunca é obrigatória** — fechar, Esc ou "Agora não" gravam a dispensa (`dispensar_pesquisa`) e ela não volta.
- **O modal é o último da fila**: só aparece depois de dados obrigatórios, tour de onboarding e avisos. Dois modais na mesma entrada seriam ruído, e o que pede algo do aluno vai por último.
- **Resposta grava por RPC** (`responder_pesquisa`, `SECURITY DEFINER`): valida segmento e janela, recusa duplicata, descarta pergunta pulada (não vira linha, para "não respondeu" não virar dado) e aborta se faltar obrigatória. Escolha única com duas marcadas é recusada no servidor, não só na UI.
- **Estrutura congela na primeira resposta**: `admin_salvar_pesquisa` recusa mudança de perguntas em pesquisa já respondida (`P0026`) e o editor mostra o aviso com o campo travado. Para mudar, o caminho é **Duplicar** — a cópia nasce rascunho e a original fica intacta como registro.
- **Resultados**: contagem e percentual por alternativa, média e distribuição das escalas, **NPS calculado** (promotores − detratores) e a lista das respostas de texto com autor e data. Taxa de resposta = respondeu ÷ (respondeu + dispensou), o único jeito de saber se a pesquisa foi ignorada ou não chegou.
- **Migration `20260915120000_modulo_pesquisas`**: 6 tabelas com RLS (leitura do aluno só nas ativas e nas próprias respostas; escrita de estrutura só por admin), índices cobrindo as FKs, `REVOKE` explícito de `anon` em todas e 7 RPCs com `search_path` fixo.
- **Seed local** com três pesquisas (uma no ar, uma já respondida por 6 alunos sintéticos para a tela de resultados, e uma fora do segmento do usuário de teste) — e `faculdade_unidade`/`periodo` preenchidos no seed, que faltando bloqueavam qualquer modal atrás do de dados obrigatórios.
- **Correções do review pré-deploy (8 achados):**
  - **Select do editor mostrava o valor errado ao abrir uma pesquisa salva.** `[value]` num `<select>` cujas `<option>` vêm de um `@for` não pega no primeiro render — o Angular escreve o value antes de as opções existirem e o browser volta para a primeira. Uma pesquisa salva como `pagantes` aparecia como "Todos os alunos"; o admin não mexia no campo e salvava achando que estava certo. Passou a usar `[ngModel]`, como o resto do admin já fazia.
  - **Nota fora da escala é recusada no servidor** (`P0029`): em `escala`, um valor fora de `min..max` sumia do gráfico (a distribuição só varre a faixa) mas continuava puxando a média — as barras não fechavam com o total e nada na tela explicava.
  - **A cópia não herda mais `encerra_em`**: duplicar é o caminho para mexer numa pesquisa que já rodou, e essa costuma ter data no passado — a cópia nascia publicada e invisível.
  - **A prioridade do aviso virou decisão única, no `PesquisaService`**: havendo aviso pendente a fila nem é buscada. Antes a visibilidade reagia ao sinal, então fechar o aviso fazia a pesquisa pular no mesmo instante — os dois modais na mesma entrada que se queria evitar.
  - **O modal some durante impersonação**: o serviço é root-scoped e trocar de usuário é navegação de SPA, então a fila do admin sobrevivia e "Enviar" gravaria resposta no nome do aluno.
  - **"Agora não" só fecha se o banco confirmou** — antes, falha de rede fechava o modal sem gravar e a pesquisa voltava na entrada seguinte.
  - **`admin_resultados_pesquisa` devolve `textos_total`**: a tela prometia "ver todas as N" com o N da amostra de 300, escondendo o resto sem dizer.
  - **UPDATE de alternativa ganhou guarda `IF NOT FOUND`** (`P0028`), igual ao de pergunta: com duas abas abertas, a que renomeava perdia a alternativa em silêncio e ainda via "Pesquisa salva".
- Verificado: build de produção OK; 865 unitários verdes (+9 de `pesquisa.service.spec.ts`; as 3 falhas em `admin-campanhas.component.spec.ts` já existiam antes); 5 e2e novos (`pesquisas.spec.ts`, projeto `mocked`); e round-trip real contra o stack local — responder pelo modal grava as 5 linhas certas em `pesquisa_resposta_item`.

## 2026-09-14 | Feature | Distribuição por período com recorte por cidade

**O gráfico de períodos do dashboard admin passa a aceitar filtro de cidade ("1º período em Ipatinga")**

- **Nova RPC `admin_get_distribuicao_periodo_unidade()`**: grade cruzada cidade x período com total e assinantes pagantes por célula. Uma chamada só — agregar todas as cidades dá o total por período, então o filtro é instantâneo, sem ida ao banco a cada troca.
- **`admin_get_distribuicao_periodos()` foi removida** na mesma migration: nasceu e morreu no mesmo dia, substituída pela grade cruzada.
- **Select "Cidade" no card**, com as unidades ordenadas por volume e o total de cada uma no rótulo. O percentual, o eixo e o "sem período cadastrado" passam a ser da cidade escolhida, não do geral.
- Trocar a cidade fecha o detalhe aberto: ele vinha de outra base e o número ficaria mentindo.
- Verificado: build de produção OK; 856 unitários verdes (as 3 falhas em `admin-campanhas.component.spec.ts` já existiam antes da mudança).

## 2026-09-14 | Feature | Período no admin: coluna e relatório de distribuição

**Período do aluno passa a aparecer na lista de usuários e vira gráfico no dashboard**

- **Coluna "Período" em `/admin/usuarios`**, entre Cidade e Cadastro. Sem query nova: `listarUsuarios` já traz `profiles.*`, o campo só não era exibido. Quem não informou aparece como `—` (helper `periodoLabel` em `admin-labels.util.ts`).
- **Novo card "Distribuição por período" no dashboard admin**, barras verticais com o percentual de alunos em cada período. Os 12 períodos aparecem sempre, mesmo zerados — o buraco em um período informa tanto quanto o pico no outro.
- **RPC `admin_get_distribuicao_periodos()`** (`security definer`, guardada por `is_admin()`, execute só para `authenticated`), espelhando `admin_get_distribuicao_unidades`: total por período + assinantes pagantes (cortesia fora, como nas métricas financeiras).
- **Base do percentual exclui quem não informou período** — entraria como bloco dominante e mascararia a distribuição real. O total sem período é exibido no subtítulo do card.
- Clique numa barra abre o detalhe com total absoluto de alunos, assinantes e percentual, igual ao gráfico de cidades.
- Verificado: build de produção OK; 856 unitários verdes (as 3 falhas em `admin-campanhas.component.spec.ts` já existiam antes da mudança).

## 2026-09-14 | Fix | Título da aba parava de acompanhar a página

**A aba do navegador ficava presa em "Entrar | BoraMed" o app inteiro**

- **A causa é do roteador, não das telas.** O Angular só reescreve o `<title>` quando a rota ativada declara `title`, e nenhuma rota do app declarava. Só as páginas públicas mexiam no título, pelo `SeoService` chamado no construtor — como toda sessão começa no `/login`, o "Entrar | BoraMed" que ele setava ficava grudado em todas as telas seguintes.
- **`BoraMedTitleStrategy` (`core/seo/title.strategy.ts`) passa a reescrever o título em toda navegação:** usa o `title` da rota com o sufixo ` | BoraMed`, ou cai no título institucional se a rota não declarar nada. O fallback é de propósito — rota nova que esqueça o `title` nasce com o título da marca, nunca com o da tela anterior.
- **Título declarado em todas as rotas** — raiz, dashboard, simulados, materiais, flashcards e admin (`Admin · <seção>`). O sufixo não duplica quando o título já traz a marca.
- **As 7 páginas públicas com SEO próprio ficam de fora, via `data: { seoTitle: true }`** (landing, login, cadastro, guias, guia por slug, termos, privacidade). Nelas quem manda continua sendo o `SeoService`, que além do título cuida de description, canonical e Open Graph. Sem a exceção, a estratégia sobrescreveria os títulos de SEO — inclusive os dinâmicos dos guias — por um genérico, e o estrago apareceria só no Google.
- **Por que a exceção não podia ser "não mexer quando a rota não tem título":** é exatamente esse o comportamento padrão que causava o bug. A ordem também importa e não é estável: o `updateTitle` roda depois da ativação do componente nas navegações seguintes, mas antes dele na primeira carga — daí a marcação explícita em vez de depender de quem escreve por último.
- Verificado: **852 unitários verdes** (+5 em `title.strategy.spec.ts`, cobrindo sufixo, troca ao sair de uma página de SEO, preservação do título de SEO e fallback), build de produção OK e os 17 HTMLs pré-renderizados conferidos um a um — `/login` e os guias mantêm o título de SEO, `/recuperar-senha`, `/erro` e `/sem-permissao` passaram a sair com título próprio.
- Sem migration, sem RPC e sem mudança de comportamento fora do `<title>`.
## 2026-09-13 | Fix | Simulados que não pontuavam XP

**O XP saiu do cliente e passou a ser creditado no servidor, e o cap diário de 500 XP acabou**

- **Sintoma:** alunos relataram provas finalizadas que não geravam XP nenhum, sem aviso e sem padrão claro ("algumas pontuam, outras não").
- **Causa 1 — XP dependia do cliente.** `conceder_xp_tentativa` só era chamada pelo front, depois de `finalizar_tentativa`/consolidação. Qualquer falha nesse ponto (rede, aba fechada, navegação imediata para o resultado, erro engolido pelo `catch`) perdia o XP daquela prova **para sempre**. Agora o evento é gravado dentro de `consolidar_pontos_tentativa` — o ponto canônico em que a nota fecha — via `conceder_xp_tentativa_interno`, sem `auth.uid()` e sem cliente no caminho.
- **Causa 2 — cap diário de 500 XP, invisível.** Uma prova nacional de 60 questões com nota alta calcula 650 XP: estourava o teto e **zerava silenciosamente tudo o que viesse depois no mesmo dia**. O cap foi **removido**: toda tentativa vale o XP que calculou, quantas provas o aluno fizer.
- **Recrédito e backfill:** eventos antigos cortados pelo cap voltam ao valor cheio (`metadata.xp_calculado`), e toda tentativa finalizada (fora do modo `visualizar`) sem `gamificacao_evento` ganha o evento que faltava. Em seguida `xp_total`/`xp_semana_atual`/`nivel` são recalculados a partir dos eventos — necessário porque eventos retroativos entram com `criado_em` antigo e o trigger só soma no insert, sobrescrevendo a semana corrente.
- **Toast sem repetição:** revisitar um resultado antigo pelo histórico não mostra mais "+X XP" de novo — o aviso só sai quando `concedido_agora` (janela de 10 min).
- Verificado em Postgres local com todas as migrations aplicadas do zero: três provas de 60 questões no mesmo dia creditam 650 XP cada, **sem o front chamar a RPC**; a RPC devolve o mesmo valor com `ja_concedido: true` e não duplica evento; evento cortado em 500 volta para 650 no recrédito; tentativa sem evento é recuperada pelo backfill; stats fecham em 1950 XP. Typecheck do frontend limpo.
- **Aplicada em produção** (version `20260913032707`): 86 eventos estavam cortados pelo cap, somando 8.534 XP devolvidos aos alunos, e 1 tentativa sem evento foi recuperada pelo backfill. Depois da migration: nenhuma tentativa finalizada sem XP, nenhum evento capado e nenhuma linha de `user_gamificacao_stats` divergindo da soma dos eventos.

## 2026-09-11 | Feature | Período obrigatório no cadastro e gate de dados do perfil

**Quem cria conta informa o período junto da unidade. Quem já tinha conta preenche o que falta ao entrar**

- **O cadastro pedia unidade Afya, mas não o período** — justo o dado que define quais provas e treinos fazem sentido para o aluno. `/cadastro` ganha o select de **Período** (1º a 12º), obrigatório como os demais campos, e o formulário passa a **dois campos por linha no desktop**: Nome + E-mail, Unidade + Período, Senha + Confirmar senha. No mobile segue em coluna única.
- **O período viaja no metadata do `signUp`**, como a unidade: `handle_new_user()` lê `raw_user_meta_data->>'periodo'`, valida contra o intervalo 1–12 e grava no perfil. **Metadata é do cliente, então não é confiado**: valor fora da faixa (ou nem numérico) vira `null` em vez de estourar o CHECK e abortar a criação da conta inteira — mesmo tratamento que a unidade já tinha. Quem cai nesse caminho é coberto pelo modal do dashboard.
- **O modal obrigatório que cobrava a unidade passa a cobrar os dois campos** e só mostra o que falta: perfil legado sem nada vê unidade e período; quem já tem unidade vê só período, e vice-versa; quem está completo não vê modal nenhum. Continua sem Esc, sem backdrop clicável e com foco preso, e o shell do dashboard segue suprimindo aviso/onboarding/paywall enquanto ele está de pé.
- **Grava só o que foi pedido.** O `update` monta o payload apenas com os campos exibidos, em vez de mandar a linha inteira — sem isso, o modal aberto por falta de período apagaria a unidade de quem já a tinha, numa corrida com o formulário do perfil.
- **`profiles.periodo` entrou no repo.** A coluna existe em produção desde os "campos pessoais", mas a migration correspondente (`20260508150659`) está vazia em arquivo: banco recriado por `db reset` nascia sem ela, e o `update` do perfil falhava em silêncio no ambiente local. A migration nova é idempotente (`add column if not exists` + CHECK 1–12 criado só se ausente), então em produção é no-op e o local passa a bater com o remoto.
- **Período vira obrigatório também na tela de perfil**, mas só para `estudante_medicina` (único tipo oferecido hoje). Tipos legados — médico, residente, cursinho — continuam podendo salvar sem período, senão ficariam impedidos de editar qualquer dado.
- Verificado no banco local: trigger testado com metadata válido (unidade + período gravados) e com lixo (`"faculdade_unidade":"marte"`, `"periodo":"abc"` → ambos `null`, conta criada); `db reset` aplica a migration limpa do zero. 850 testes unitários verdes, incluindo os novos de schema (período ausente/fora do intervalo), do cadastro e do gate (`precisaDadosObrigatorios`, `updateDadosObrigatorios`).
- Pendente de `npx supabase db push --linked` (migrations não saem por CI).

## 2026-09-11 | Feature | Campanha de e-mail para pessoas específicas (segmento `lista_manual`)

**Antes disto, mandar e-mail para alguém específico era abusar do botão "Enviar teste"**

- **Sintoma/lacuna:** o único jeito de mandar e-mail fora de um segmento inteiro da base era o modo `teste` — uma cópia avulsa para um único endereço, sem registrar nada no banco. Não existia meio-termo entre "campanha para milhares" e "cópia de teste para um".
- **Novo segmento `lista_manual`** no seletor de público de `/admin/campanhas`: aparece como "Pessoas específicas" e abre um campo de texto para colar os e-mails (vírgula, espaço, quebra de linha ou colado de planilha — tudo aceito).
- **Reaproveita toda a tubulação de campanha existente**, em vez de inventar um caminho novo: vira uma `email_campanha` normal, aparece no histórico, tem log por destinatário e o botão **Retomar** funciona se alguma entrega falhar.
- **Elegibilidade continua sendo verificada pela mesma função** (`email_publico_alvo`), agora com um parâmetro `p_emails` opcional: admin, banido, optout e e-mail não confirmado continuam de fora mesmo na lista manual. Colar o e-mail de um admin ou de quem já descadastrou simplesmente não entrega nada para aquele endereço, sem furar a regra.
- **Teto de 200 e-mails por disparo** (`MAX_LISTA_MANUAL`), e-mail fora do formato básico é descartado antes de contar/enviar, com aviso na tela de quantos tokens foram ignorados.
- Verificado localmente: 19 testes unitários verdes (2 novos, para os helpers de validação/normalização da lista), `deno check`/`deno lint` limpos, e a RPC testada diretamente contra dados de seed (resolve e-mail case-insensitive, ignora inválido, respeita optout/banimento) e via REST autenticado como admin — mesma chamada que o frontend faz.
- `docs/campanhas-email.md` atualizado com a nova seção do segmento.

## 2026-09-11 | Feature | Cupons e comissões no admin — CRUD, responsável e fechamento mensal de repasse

**Cupom deixa de nascer por migration, e a conta da comissão deixa de ser feita à mão**

- **Novo módulo `/admin/cupons`** (menu Gestão → Cupons), com duas abas: **Cupons** (CRUD completo) e **Comissões** (fechamento mensal de repasse, com histórico do que já foi pago).
- **Antes, criar cupom era escrever uma migration** — `MA20`, `MARIBRASIL` e `IZA15` foram aplicados direto em produção e depois reconstruídos em arquivo para o histórico voltar a bater. Agora código, tipo de desconto, plano, validade e limites (total e por usuário) são editáveis na tela. A validação do checkout continua onde estava: `validar_cupom` server-side, intocada.
- **Cupom já usado em checkout não é excluído, é desativado.** Apagar arrastaria o vínculo da venda (`pagamento_intencao.cupom_id`); a RPC detecta o uso, desativa e a UI explica o que aconteceu.
- **Responsável por cupom, em duas formas opcionais e combináveis:** vínculo com um usuário da plataforma (com busca por nome/e-mail) e/ou nome livre, para embaixador sem conta. Sem responsável, é campanha da casa.
- **A regra de comissão mora no cupom, não no usuário.** É o cupom que aparece na venda, e o mesmo responsável pode ter cupons com regras diferentes. A regra guarda: percentual para **aluno de Ipatinga**, percentual para **aluno de fora**, e quais tiers de plano geram comissão (**Avançado** e/ou **Essencial**), além do liga/desliga do repasse.
- **A faixa aplicada é a do aluno que comprou**, lida de `profiles.faculdade_unidade`. Perfil sem unidade cai na faixa "fora de Ipatinga" e sai **marcado** na tela e no PDF: a skill manda perguntar a unidade nesses casos, e o número não pode fingir certeza que não tem.
- **Venda que não gera comissão continua aparecendo, com o motivo** (`tier_nao_elegivel`, `comissao_desativada`, `percentual_zero`). O que ficou de fora do repasse é visível em vez de sumir da lista.
- **A apuração é automática por mês, não sob demanda.** Relatório por período livre não deixava rastro: não havia como saber o que já tinha sido apurado, fechado ou pago. Agora todo mês com venda aparece por cupom sem ninguém pedir, com ciclo de vida em `comissao_competencia`: **aberta** (sem linha no banco, valor recalculado a cada leitura, mês corrente incluído) → **fechada** (valores congelados) → **paga** (data e observação do repasse).
- **Fechar congela o snapshot** porque venda ou estorno posterior não pode mudar em silêncio um valor já acertado com o responsável. Quando o cálculo ao vivo passa a divergir, a linha sinaliza e oferece "Recalcular" — a decisão é do admin, não do sistema. Reabrir descarta o fechamento e a marca de pagamento.
- **Marcar como paga fecha antes, se ainda estiver aberta**: não existe repasse pago sem valor congelado.
- **O PDF de repasse sai da própria tela** (`/imprimir/comissao/:cupom/:competencia`), no layout do `gerar.py` da skill `prestacao-contas-cupom` — header em gradiente com a logo branca, cartões de metadados, tabela de vendas e faixa de "valor a receber". Mesma conta da skill (junção `pagamento → pagamento_intencao → cupom`, recorte por `criado_em`, base = valor pago, só `approved`), então os dois documentos nunca divergem. Vendas fora do repasse saem em tabela separada com o motivo, e o e-mail do assinante é sempre mascarado.
- **Todo select da tela é o `app-ui-select` do design system**, não o `<select>` nativo — o dropdown nativo aparecia com o estilo cru do navegador, fora do padrão da plataforma.
- **Base de cálculo: valor pago pelo aluno**, já com o desconto do cupom. Estorno e cancelamento ficam fora. O repasse continua sendo lançamento manual de despesa `comissao` — fechar ou marcar como paga não mexe no financeiro.
- **Segurança:** todas as RPCs novas são `security definer` com guard explícito de `is_admin()` e `search_path` fixo; `grant execute` só para `authenticated`. A tabela `cupom` segue sem policy de escrita direta.
- Verificado no banco local com dados povoados: 16 vendas em 4 cupons ao longo de 4 meses, incluindo plano não elegível, comissão desativada e aluno sem unidade, com competências pagas, fechadas e o mês corrente aberto. Conferência manual de agosto do YAS20 (71,86 + 16,78 + 0 + 95,81 + 22,37 = R$ 206,82) bate com o snapshot do fechamento. E2E cobre o ciclo fechar → pagar → reabrir e a emissão do PDF.
- `docs/business-rules.md` atualizado (seção "Cupons de desconto e comissão de indicação").

## 2026-09-10 | Fix | Desfecho do Pix perdido — intenção presa em "pendente" e acesso pago em risco

**O Mercado Pago passou a entregar o `payment.updated` só pelo canal que o webhook rejeitava com 401**

- **Sintoma:** aluno gera o Pix do Avançado Semestral, o registro nasce `pendente` e nunca mais muda — nem para `aprovada`, nem para `expirada`. No caso que levantou isto o aluno não chegou a pagar, então nada foi cobrado indevidamente; o que a auditoria mostrou é que **um Pix pago teria dado no mesmo**: dinheiro dentro e sem acesso.
- **A causa são dois canais de notificação, não um bug de assinatura.** O MP entrega o mesmo evento pelo webhook moderno (`?data.id=..&type=..`, assinado) e pelo IPN legado (`?id=..&topic=..`, **sem `x-signature`**). O IPN sempre bateu 401 aqui — ruído inofensivo enquanto o moderno entregava tudo. De 09/09 em diante o canal moderno passou a trazer só o `payment.created`: o último `payment.updated` processado foi 08/09 21:04, e todas as transições posteriores morreram em 401.
- **O IPN passa a valer como gatilho, não como fonte.** O `topic` é traduzido para o `type` interno, o estado real vem sempre de um `GET` no recurso da nossa conta no MP e o sync é idempotente — nada do corpo da notificação é confiado. **`x-signature` presente e inválida continua 401**: aí é adulteração, não canal legado.
- **IPN não usa o atalho de replay.** Ele não manda `action`, então "criado", "aprovado" e "expirado" do mesmo payment colidiriam na mesma chave de idempotência e só o primeiro seria processado — exatamente o desfecho que se queria recuperar. Ele registra o evento para auditoria e segue processando sempre.
- **A reconciliação horária deixou de ignorar o acesso único.** Ela só varria recorrentes (as que têm `preapproval`), e acesso único não tem — o semestral estava fora de qualquer rede de segurança, com o botão "Já paguei" como único resgate, e ele depende do aluno continuar com a tela aberta. Agora varre as intenções `pendente` com payment criado nas últimas 72h (janela que cobre o boleto de 3 dias) e roda nelas o mesmo sync: concede o acesso de quem pagou e marca `expirada`/`recusada` quem não pagou.
- **A varredura é barata e idempotente:** intenção genuinamente pendente no MP continua pendente aqui, sem escrita; sem `mp_payment_id` nem chega a consultar o MP. O resumo do cron ganhou `acesso_unico_verificados` e `acesso_unico_resolvidos`.
- **Vale conferir no painel do MP** se o endpoint moderno ainda tem o evento de atualização de pagamento marcado — o fix torna o sistema imune à resposta, mas o canal assinado é o caminho preferido.
- Verificado: **194 testes de edge function verdes**, `deno check` e `deno lint` limpos. Cobertura nova: IPN aceito como gatilho concedendo acesso, reentrega de IPN com novo status escapando do replay, `topic` fora do escopo, assinatura adulterada ainda em 401, e os quatro cenários de reconciliação do acesso único.
- `docs/architecture.md` (ADR-039), `docs/business-rules.md` e `docs/testes-automatizados-pagamento.md` atualizados.

## 2026-09-10 | Fix | Impersonação de admin contava como acesso do aluno em /admin/acessos

**Contas que só receberam suporte apareciam com uma rede a mais — o IP do admin — inflando o indício de compartilhamento**

- **Sintoma:** no ranking de `/admin/acessos`, alunos que nunca compartilharam a conta apareciam com 2 redes e score inflado. Auditando o banco: 327 janelas registradas, só 3 marcadas como `impersonado`, contra 30+ entradas em `admin_impersonation_log`.
- **Eram quatro furos na marcação, não um:**
  1. **Detecção só por tempo.** O trigger marcava qualquer login do usuário até 5 min depois da entrada de auditoria. Errava dos dois lados: perdia a impersonação quando o GoTrue demorava e marcava como suporte o login **real** do aluno logo em seguida — que é justamente o caso em que esconder o acesso apaga evidência de compartilhamento.
  2. **Só o login era marcado.** Refresh de token com troca de IP na mesma sessão de impersonação e heartbeats do app entravam como acesso legítimo.
  3. **A consolidação apagava a marca.** `impersonado = impersonado AND p_impersonado` rebaixava a linha do login para `false` assim que qualquer evento não marcado caísse nos 30 min seguintes no mesmo IP.
  4. **A carga inicial nunca consultou a auditoria.** Toda sessão de impersonação anterior a 04/09 entrou como acesso do aluno — a origem da maior parte dos falsos positivos visíveis hoje.
- **A correlação passa a exigir IP e user agent do admin.** A sessão do alvo nasce no navegador do próprio admin: mesmo IP e mesmo `user-agent` que o edge function gravou segundos antes. Com os dois, um login real do aluno saindo por acaso do mesmo IP (café, mesma operadora) continua contando como acesso real. O IP do admin é o **primeiro** elemento do `x-forwarded-for` guardado em `admin_impersonation_log.ip`; o resto são proxies.
- **A sessão inteira herda a marca pelo `session_id`.** O heartbeat passa a mandar o `session_id` que vem do claim do JWT, então refresh e heartbeat dentro do atendimento herdam de quem o trigger de login já classificou. O frontend continua não disparando heartbeat sob impersonação — a checagem no banco é rede de segurança para reload de página e rotas fora do dashboard.
- **Janela impersonada e janela real nunca mais se consolidam na mesma linha:** `impersonado` entrou no critério de casamento de `registrar_acesso_evento`, junto com o `session_id`. Some a linha do UPDATE que rebaixava a marca.
- **Backfill retroativo em duas etapas:** casamento por (usuário, IP do admin, user agent, momento) e depois propagação por `session_id`. No estado atual do banco isso corrige 7 janelas que estavam contando como acesso do aluno, em 7 contas diferentes.
- **Nova coluna `acesso_log.admin_id`:** qual admin gerou o acesso de suporte. Antes só dava para saber *que* houve impersonação, não de quem.
- **O detalhe do usuário passa a mostrar "Suporte: N"** com a nota de quantas janelas ficaram fora dos números. Sem isso não dá para distinguir "conta limpa" de "conta cujo suporte sumiu do cálculo".
- Verificado: migration aplicada em Postgres 16 limpo com as anteriores da série, cobrindo login de impersonação, login real na mesma janela e **no mesmo IP** do admin, refresh com troca de IP dentro do atendimento, heartbeat de cada sessão e o backfill das linhas legadas. **847 unitários verdes**, `tsc` limpo e build de produção OK.
- `docs/business-rules.md` e `docs/architecture.md` atualizados.

## 2026-09-09 | Fix | Campanha parada em "401 API key is invalid" depois da rotação da chave

**A chave gravada no secret não era a nova; o e-mail de cadastro continuar funcionando não provava nada sobre ela**

- **Sintoma:** `Enviar teste` e o disparo da campanha "Chamada N1" voltando `Resend: 401 {"message":"API key is invalid"}` (38 destinatários, 0 enviados, todas as linhas em `falhou`, nada entregue). O que confundiu o diagnóstico foi o e-mail de cadastro seguir normal: ele sai pelo SMTP do Supabase Auth (GoTrue), outro caminho e outra credencial, então não valida a `RESEND_API_KEY`.
- **O que provou que não era código nem configuração da campanha:** a MESMA versão da function (deployment 5, de 30/07, sem redeploy desde então) entregou 39/39 na campanha de 26/08. Entre uma coisa e outra só a chave mudou.
- **`supabase secrets set` religa as functions sozinho — não precisa redeploy.** Medido aqui: o `secrets set` subiu a versão de todas as edge functions do projeto (`enviar-campanha-email` 6→7, `mp-webhook` 42→43, …) mantendo o `ezbr_sha256` de cada uma, e o envio de teste passou em seguida sem nenhum deploy. O doc pedia um redeploy desnecessário e foi corrigido.
- **`.trim()` na `RESEND_API_KEY` e no `RESEND_FROM`** (`enviar-campanha-email/index.ts`): espaço ou `\n` no fim do secret entra literal no header `Authorization: Bearer <chave>` e o Resend responde o mesmo 401 sem dizer que o problema é o invisível no fim. Não era a causa desta vez, mas é a que mais custa a achar.
- **Ordem de diagnóstico registrada em `docs/campanhas-email.md`**, começando pelo curl direto na API do Resend, que separa "chave inválida" (401) de "chave boa, valor errado no secret". Chave *restricted* sem permissão de envio devolveria 403, não 401 — o que descarta essa hipótese na leitura da mensagem.
- **A campanha falha é retomável e não duplica:** linhas em `falhou` voltam para a fila do botão "Retomar", `enviado` nunca volta. Criar uma campanha nova no lugar do Retomar é que sujaria o histórico.
- Junto: conteúdo pronto do e-mail de reta final da N1 em `docs/campanhas/2026-09-n1-semana-que-vem.html`, com a janela de disparo (5 a 8 dias antes da prova) e a regra de parar no segundo toque no mesmo público.

## 2026-09-09 | Feature | Selo de "já fez" na lista de treinos nacionais

**A tabela de provas nacionais passa a dizer, sem ocupar espaço, quais o aluno já concluiu**

- **O problema era de navegação, não de dados.** O aluno já tinha o histórico, mas na hora de escolher a próxima prova a lista não distinguia o que ele já tinha feito do que era inédito — a conferência exigia sair da tela.
- **Selo discreto na linha:** bolinha com check (`CircleCheck`, `--color-success`) alinhada à direita, antes da seta. O texto "Você já fez essa prova uma vez" só aparece no hover do próprio ícone — grupo nomeado (`group/feita`), porque a linha inteira já é um `group` e o balão abriria em qualquer hover da linha. Balão posicionado à esquerda do ícone, não abaixo: o card da lista tem `overflow-hidden` e cortaria o balão na última linha.
- **"Já fez" = tentativa `finalizada`, excluindo modo `visualizar`.** Ver o gabarito não conta como ter feito a prova. Tentativa em andamento ou pausada também não marca o selo — o estado "retomar" já é resolvido pelo CTA de continuidade na home.
- **Requisição própria, depois da lista.** `TentativaService.provasJaFeitas(ids)` consulta só os ids da página visível, então o custo não cresce com o histórico do aluno, e a listagem renderiza sem esperar o selo. Resposta de página que já saiu da tela é descartada. Se a consulta falhar, devolve conjunto vazio: selo é enfeite e não pode derrubar a lista.
- **Sem migration e sem RPC nova** — a query usa a RLS que já existe em `tentativa` (o aluno só lê as próprias).
- Verificado: **847 unitários verdes** (+10 entre `prova-card` e `provas-afya`, cobrindo o selo por linha, o caso de lista vazia sem consulta, o rótulo acessível e o balão), `tsc` limpo e build de produção OK. Prints de validação (desktop e mobile, com e sem hover) gerados por `tests/screenshots/prova-feita.spec.ts`, no mesmo padrão do `propostas.spec.ts`.
- **Acessibilidade:** o ícone vive dentro do `<button>` da linha, então o gatilho não pode ser outro elemento focável — o texto vai como `sr-only` (lido junto com a linha) e o balão fica `aria-hidden`. No mobile não há hover: o ícone comunica sozinho e o leitor de tela lê o `sr-only`.
- Pendência conhecida: o selo aparece com **uma ou mais** tentativas finalizadas, mas o texto diz "uma vez". Para quem repetiu a prova, o rótulo fica impreciso — corrigir depois exige trocar o `select` por contagem agregada por `prova_id`.
- `docs/business-rules.md` atualizado.

## 2026-09-08 | Feature | Plano gratuito passa a montar simulado — a cota de 3 vira 2 + 1

**O grátis deixa de ser só "prova pronta": ganha uma bala de prata para montar o próprio simulado, com o acervo inteiro**

- **O teto de 3 tentativas vitalícias deixou de ser um balde único e virou dois.** `nacional` (treino PRONTO, via `iniciar_tentativa`) = 2, `montado` (via `gerar_simulado_personalizado`) = 1. `limite_tentativas_gratuitas()` continua valendo 3 e continua sendo o número que a landing anuncia — mas agora é **derivada** da soma dos dois, para o total nunca divergir dos baldes.
- **Por que dois baldes e não um saldo livre de 3:** com balde único o aluno gastaria tudo em prova pronta e nunca provaria o montador, que é justamente o produto do Avançado. Separar garante que toda conta gratuita experimente as duas coisas.
- **A escada de planos inverte de propósito e isso está documentado.** Montar simulado passa a ser o único recurso que o gratuito tem e o **Essencial (pago) não tem** — o Essencial continua barrado com P0015, de caso pensado. O que separa os dois planos é o teto de tentativas, não o catálogo: o grátis monta uma vez na vida, o Essencial treina sem limite no conteúdo que ele vende. Registrado em `docs/business-rules.md` com um aviso para ninguém "consertar" isso depois.
- **O simulado montado do gratuito sorteia do acervo inteiro** — nacional, processual e laboratório, objetivas ou discursivas. É a amostra grátis do Avançado, limitada a uma geração. Custo assumido junto: uma tentativa discursiva por conta gratuita consome correção da Aurora, e `corrigir-resposta-aberta` não tem gate de tier.
- **Cap global por cima dos baldes, senão haveria 4ª tentativa de brinde.** Cada saldo é `greatest(0, least(limite_do_balde − usadas_do_balde, 3 − usadas_no_total))`. Sem o segundo termo, a conta legada que já queimou 3 nacionais na regra antiga ganharia um montado novo. Com ele, quem bateu no teto segue bloqueado nos dois caminhos.
- **Como os baldes são medidos, sem coluna nova nem backfill:** `prova.origem = 'personalizado'` marca a prova sintética que só `gerar_simulado_personalizado` cria. Os conjuntos são disjuntos por construção — prova personalizada não tem linha em `prova_questao`, então `iniciar_tentativa` nunca a aceita (P0004).
- **`gerar_simulado_personalizado` trocou o gate binário pelo gate por nível:** saiu o `tem_assinatura_ativa()` (P0009), entrou `nivel_acesso()` — essencial cai em P0015, gratuito sem crédito cai em P0016, gratuito com crédito passa.
- **`listar_temas_com_contagem` virou `SECURITY DEFINER`, e sem isso a feature nasceria quebrada:** o RLS de `questao` exige `tem_assinatura_ativa()`, então a tela de montar abriria com 0 questões em todo tema para o gratuito e o botão desabilitado. A função devolve só contagem agregada por tema — verificado em teste que o gratuito lê 13 temas com contagem e continua lendo **0 linhas** de `questao` direto.
- **`get_status_acesso` passou a devolver os dois baldes** (`nacional_*`, `montado_*`) no mesmo payload, sem segunda RPC. O total sozinho não serve para a UI: com `restantes = 1` o aluno pode ter 1 treino pronto OU 1 montado, que são caminhos diferentes. Por isso a tela de detalhe da prova agora decide o botão "Iniciar" pelo balde nacional, não pelo total — antes o label prometeria "1 grátis" e o servidor recusaria com P0016.
- **Guard novo em `/dashboard/simulados/montar`:** `montarSimuladoGuard` barra **apenas** o essencial. O gratuito sem crédito entra na tela e lê o aviso ali — barrar a rota esconderia o recurso de quem está no momento exato de decidir assinar. O botão vira "Assinar para montar de novo" e leva a `/planos?origem=limite-tentativas`.
- **Impressão não foi junto:** segue benefício de assinante (`gerar_simulado_impressao` recusa o gratuito com P0009, `/imprimir` tem o `nivelPagoGuard`), então o botão "Apenas imprimir" simplesmente não é renderizado para o gratuito, em vez de existir só para dar erro.
- **Copy atualizada onde o número aparecia como "3 simulados" genérico:** landing (card do plano grátis, parágrafo da seção de planos, FAQ de laboratório), `/planos` (contextos `limite-tentativas` e `simulado-personalizado`, listas de benefícios do Essencial e do Avançado), paywall in-app, banner de tentativas (agora quebra o saldo: "Ainda dá para fazer 2 treinos nacionais e 1 simulado montado por você") e a tela Minha assinatura. O "3 simulados grátis" do hero segue verdadeiro — o total não mudou.
- Verificado: migration aplicada no banco local e exercitada em transação com `ROLLBACK` como usuário `authenticated` real — fluxo completo do gratuito (2 nacionais → 3ª recusada com P0016 → 1 montado → 2º recusado com P0016), conta legada com 3 nacionais sem ganhar o montado, essencial recusado com P0015, avançado montando 2× sem limite, `anon` recebendo 42501 nas funções novas e `authenticated` recebendo 42501 no helper interno `tentativas_gratuitas_usadas`. `tsc` limpo, build de produção OK, **837 unitários verdes** (+4) e **25/25 e2e** em `tier-essencial.spec.ts` (+5). A suíte `mocked` completa tem 56 falhas pré-existentes, idênticas antes e depois da mudança (conferido com `git stash`).
- **Aplicado em produção** em 08/09 por `db push --linked`, com `--dry-run` antes e `seeds` vazio nas duas vezes. Conferido no banco de prod: limites 3/2/1, `iniciar_tentativa` debitando do balde nacional, `gerar_simulado_personalizado` sem `tem_assinatura_ativa`, `listar_temas_com_contagem` como DEFINER, `anon` sem EXECUTE em nenhuma função nova e `authenticated` sem EXECUTE no helper interno.
- **Follow-up imediato (`20260908130000`):** o `get_advisors` acusou `function_search_path_mutable` nas três funções de limite — duas nascidas nesta feature e a `limite_tentativas_gratuitas()`, que já vinha assim desde 20260801115817. Migration separada fixando `search_path` nas três; advisor voltou a zero para esse lint. O resto do relatório é a linha de base conhecida do projeto (86 SECURITY DEFINER para `authenticated`, o unsubscribe público intencional, 3 tabelas com RLS sem policy).
- **O push esbarrou numa divergência repo↔prod de nomes de migration**, resolvida no commit anterior: três arquivos aplicados direto em produção tinham ficado com um timestamp diferente do registrado em `supabase_migrations.schema_migrations`, e o `db push` recusava rodar inteiro. Renomeados para a version real (`20260904170000 → 20260904170124`, `20260905120000 → 20260905235528`, `20260905130000 → 20260905235701`), sem tocar no SQL. É o mesmo ajuste que `b37cea3` já tinha feito no `admin_ranking_ia_usuarios`; sem ele, uma vez destravado, o push trataria os três como pendentes e tentaria reaplicá-los em prod — inclusive as duas migrations de DADOS do Riquelme.
- **Dois achados anotados de passagem em `despesa`**, encontrados ao conferir o schema de prod contra o repo, ambos fora do escopo desta feature e pendentes de decisão: (1) a tabela tem os grants default para `anon` — hoje inofensivo, porque a RLS está ligada e as quatro policies exigem `is_admin()`, mas o revoke não está aplicado; (2) o trigger é `BEFORE INSERT` apenas, embora `despesa_touch()` tenha um ramo de UPDATE — efeito: `atualizado_em` nunca muda e as proteções de `criado_em`/`criado_por` contra edição não rodam.
- `docs/business-rules.md` atualizado.
## 2026-09-06 | Feature | Consumo de IA por aluno no `/admin/ia`

**O painel de IA já dizia quanto a Aurora custa. Agora diz de quem é o custo**

- **Nova RPC `admin_get_ranking_ia_usuarios(p_dias, p_limit)`**: correções, tokens (prompt/resposta), custo em USD, falhas (`erro`/`sem_ia`), uso de hoje e primeira/última correção — por aluno, com janelas de 7/30/90 dias e "tudo" (`p_dias = 0`).
- **Sem tabela nova.** A atribuição sai da própria auditoria de correção (`resposta_correcao → tentativa_resposta → tentativa.user_id`), que já guarda tokens e `custo_usd` reportados pelo provider. Uma tabela de uso paralela só criaria uma segunda versão do custo, com chance de divergir da primeira (ADR-037).
- **Tela**: seção "Quem mais usa a IA" em `/admin/ia`, abaixo da configuração da Aurora. Totais do período no topo, tabela ordenável por custo (padrão), correções ou tokens, e a coluna "Hoje" comparada ao **cap diário do agente** — quem bateu o limite aparece destacado, que é o sinal prático de abuso ou de limite mal calibrado.
- **Acesso fechado** no padrão do resto do admin: `SECURITY DEFINER` + `is_admin()`, `REVOKE` de `anon`/`PUBLIC`, `GRANT` só para `authenticated` (o guard interno é quem decide). Índice `resposta_correcao_criado_em_idx` para o recorte por data.
- Verificado: `ng build` de produção OK e **837 unitários verdes** (6 novos em `admin-ia.component.spec.ts` — carga, ordenações, troca de janela, marcação de limite e falha isolada do ranking sem derrubar o form).
- **Aplicado em produção** em 06/09 via MCP (`apply_migration`, versão `20260906001225`, mesmo caminho das duas últimas migrations). Conferido em prod: RPC responde com dados reais (6 alunos, 32 correções, US$ 0,0124 em 30 dias), aluno não-admin recebe `permission_denied`, `anon` sem `EXECUTE`, índice criado. `get_advisors` sem alerta novo além do `authenticated_security_definer_function_executable` que os outros 81 RPCs já têm.
- `docs/architecture.md` (ADR-037) atualizado.

## 2026-09-06 | Feature | Despesas no admin — o financeiro passa a mostrar lucro

**Lançamento manual de gastos e o cruzamento com a receita líquida, que é o que responde "sobrou quanto?"**

- **O financeiro só via a entrada.** Receita, MRR, previsão, pagamentos — nada do outro lado. `public.despesa` é uma linha por gasto: descrição, categoria (lista fechada por CHECK), valor em centavos de BRL, `competencia`, `recorrencia`, fornecedor e observação.
- **`competencia` é `date` e separada de `criado_em`**, então dá para lançar em setembro um custo de agosto sem sujar o mês corrente — o valor cai no mês a que pertence.
- **Recorrência é rótulo, não gerador.** Custo mensal é lançado mês a mês; nada é criado automaticamente, o que elimina por construção a dupla contagem entre linha real e projeção. O rótulo alimenta o KPI "custo fixo do mês".
- **Lucro sobre o líquido, não sobre o bruto.** `admin_get_resultado_financeiro(p_meses)` cruza a despesa com `COALESCE(liquido_centavos, valor_centavos)` dos pagamentos aprovados — mesma base do KPI "Líquido no mês". Usar o bruto inflaria o resultado em ~4% (a taxa do Mercado Pago sai antes do dinheiro chegar).
- **Só BRL na tabela.** Gasto em dólar (OpenRouter, Vercel) entra convertido, com a cotação na observação: guardar duas moedas na mesma coluna exigiria câmbio por linha e data, complexidade sem retorno nessa escala. O formulário diz isso na tela.
- **`/admin/financeiro/despesas`** (menu Gestão → Despesas): KPIs do mês (receita líquida, despesas, lucro com margem, acumulado), formulário de lançamento/edição, resultado mês a mês, gasto por categoria e a lista com filtro por mês e categoria, total do filtro e paginação. A página do Financeiro ganhou o bloco "Resultado" com os mesmos números e um botão para lançar.
- **Admin-only ponta a ponta:** RLS com `is_admin()` nas quatro operações, RPC `SECURITY DEFINER` com guard e `REVOKE` de `anon`/`PUBLIC`. Trigger preenche `criado_por` de `auth.uid()` no insert e congela `criado_em`/`criado_por` no update.
- **Detalhes de fuso tratados:** competência é montada a partir da data local (não `toISOString`, que joga o lançamento para o dia anterior à noite no Brasil) e exibida por split da string ISO, não por `new Date(iso)`.
- Verificado: migration aplicada e exercitada em Postgres 16 local com stubs de `profiles`/`pagamento`/`is_admin` — RPC conferida contra dados sintéticos (série mensal, categoria, fixo mensal, lucro do mês e acumulado), CHECK de valor > 0 rejeitando zero, trigger de update preservando `criado_em`, e guard devolvendo `permission_denied` com `is_admin()` falso. `tsc` limpo, build de produção OK e **832 unitários verdes**.
- **Aplicada em produção** em 06/09, banco antes do frontend: tabela, policies, trigger e RPC criados no ref de prod com autorização explícita do Guilherme, e a migration registrada em `supabase_migrations.schema_migrations` como `20260906120000`. Conferido no banco real — RPC devolvendo a série dos 3 últimos meses com a receita líquida verdadeira e despesas zeradas (nada lançado ainda), e o guard devolvendo `permission_denied` para sessão não-admin. `get_advisors` (security) não trouxe nenhum alerta citando `despesa`.
- **Divergência repo↔prod encontrada no caminho** (não tratada aqui, mas trava um futuro `db push`): prod tem `20260906001225_admin_ranking_ia_usuarios` aplicada direto, sem arquivo no repo, e as duas migrations do Riquelme estão registradas com versões diferentes das commitadas (`20260905235528`/`20260905235701` em prod × `20260905120000`/`20260905130000` no repo).
- `docs/architecture.md` (ADR-038) e `docs/business-rules.md` atualizados.

## 2026-09-04 | Feature | Monitoramento de acessos por IP

**Estrutura para saber se uma assinatura está sendo usada por mais de uma pessoa — coleta, análise e tela. Nada bloqueia ninguém**

- **O ponto de partida era um vazio, não um dado bruto.** `auth.sessions` já traz `ip` e `user_agent` (as 90 sessões vivas em produção têm IP), mas a linha morre no logout/expiração, e `auth.audit_log_entries` está zerada — a plataforma purga. Sem tabela própria não havia histórico com o que comparar. `public.acesso_log` é essa tabela.
- **Duas fontes alimentam o log.** Triggers em `auth.sessions` (`AFTER INSERT`, e `AFTER UPDATE` com `WHEN NEW.ip IS DISTINCT FROM OLD.ip`) capturam todo login novo e toda troca de IP dentro de uma sessão — server-side, sem depender do frontend, valendo para qualquer cliente. E o RPC `registrar_acesso(p_device_id)`, heartbeat que o layout do dashboard dispara ao montar e a cada 30 min.
- **Só login não resolveria o problema pedido.** Duas pessoas que entram uma vez e ficam logadas por semanas geram dois logins e nenhum sinal de uso paralelo. O heartbeat é o que produz **janelas de presença** e, com elas, a detecção de acesso simultâneo em redes diferentes — que é o indício que separa compartilhamento de deslocamento.
- **De onde sai o IP, verificado empiricamente em produção** (função temporária, chamada por curl, removida em seguida): há Cloudflare na frente do Supabase, e o `request.headers` do PostgREST chega com `cf-connecting-ip`, `x-forwarded-for` **e** `cf-ipcountry`. O RPC lê `cf-connecting-ip` primeiro — a borda reescreve esse header, então o cliente não o forja —, cai para o primeiro elemento de `x-forwarded-for` e aproveita o país de graça, sem API de geolocalização.
- **Cada linha é uma janela, não um evento.** `registrar_acesso_evento()` consolida eventos do mesmo usuário/IP/dispositivo dentro de 30 min em `ultimo_em`/`eventos`. Efeito colateral desejado: o heartbeat se junta à linha criada pelo login e preenche nela o `device_id` que o trigger não tinha como saber. Volume fica em ~1–3 linhas por usuário-dia.
- **`device_id` é um UUID em `localStorage`**, gerado pelo `AcessoService`. Serve para distinguir dois aparelhos atrás do mesmo IP e para seguir o mesmo aparelho trocando de rede. O usuário pode apagar — é indício, nunca prova, e está comentado como tal no código.
- **Trigger em schema `auth` é risco de login, e está tratado como tal.** O corpo inteiro de `trg_acesso_sessao()` roda em bloco `EXCEPTION WHEN OTHERS THEN NULL`: ele executa dentro da transação do GoTrue, e monitoramento quebrado não pode impedir alguém de entrar. Segue o precedente que já existia no projeto (`trg_sync_ultimo_login` em `auth.users`).
- **Impersonação de admin seria falso positivo garantido:** ela cria uma sessão real do usuário-alvo a partir do navegador do admin. O trigger cruza `admin_impersonation_log` (5 min anteriores) e marca `impersonado`; toda análise filtra essas linhas, e o heartbeat não roda sob impersonação (o `effect` do dashboard já distinguia esse caso).
- **Ruído tratado nas próprias consultas.** IP agrupado por `/24` (v4) / `/48` (v6) em `rede_do_ip()`, para IP dinâmico da mesma casa não contar como rede nova; pares de mesmo `device_id` ignorados na detecção de simultaneidade, para wi-fi → 4G no mesmo aparelho não virar acusação; tolerância de 10 min ao cruzar janelas.
- **O score na tela é aritmética auditável, não classificador**: redes, dispositivos, países e sobreposições, com peso explícito, teto em 100 e faixas alto/médio/baixo. CGNAT de operadora e wi-fi de faculdade produzem falso positivo inevitável — as duas telas dizem isso em texto e mostram a evidência bruta, porque a decisão é humana.
- **`/admin/acessos`** (menu Gestão): ranking de contas com filtro de 7/30/90 dias, drill-down por usuário (totais, pares de uso simultâneo, agregado por IP, histórico) e aba "Redes com várias contas" — o ângulo inverso, muitas contas num lugar só.
- **Acesso fechado:** RLS admin-only para SELECT, **nenhuma** policy de escrita (a gravação é exclusiva das funções `SECURITY DEFINER`), `REVOKE` de `anon`/`PUBLIC` nas RPCs e `REVOKE` também de `authenticated` nas internas. Verificado por curl: aluno chamando RPC admin recebe `permission_denied`, aluno lendo a tabela recebe `[]`, aluno tentando `INSERT` recebe 42501, anon nas duas funções internas recebe 42501.
- **Teto anti-abuso no heartbeat:** um cliente malicioso poderia inflar a tabela variando `p_device_id` a cada chamada, então `registrar_acesso` para de criar linhas novas acima de 20 por hora por usuário.
- **Retenção de 180 dias** via `purgar_acesso_log()` agendada em `pg_cron` (04:17 diário). A coleta de IP já estava declarada na política de privacidade ("dados técnicos… para segurança e diagnóstico").
- **Achado que fica pendente, fora do escopo:** os **termos de uso não proíbem** compartilhar conta — proíbem copiar conteúdo, criar múltiplas contas e burlar autenticação, nada sobre conta pessoal e intransferível. Sem essa cláusula, não há base contratual para agir sobre o que o monitoramento mostrar. Registrado em `docs/business-rules.md`.
- Verificado: migration aplicada no Supabase local, login real via GoTrue gravando a linha pelo trigger, heartbeat consolidando e criando linha por `device_id` distinto, as três RPCs conferidas contra dados sintéticos de sobreposição, `tsc` limpo, build de produção OK, **832 unitários verdes** (6 novos em `acesso.service.spec.ts`) e a tela navegada no browser contra o banco local (ranking, drill-down e aba de redes).
- **Aplicado em produção** em 04/09 por `db push --linked --include-all` (caminho documentado em `supabase/CLAUDE.md`, com `--dry-run` antes e `seeds` vazio). Conferido no banco de prod: 90 linhas de carga inicial vindas de `auth.sessions`, 2 triggers em `auth.sessions`, RLS ligada com 1 policy, cron `purgar-acesso-log` agendado. Guards reconferidos por curl contra prod com a anon key: `registrar_acesso`, `admin_get_acessos_resumo`, SELECT e INSERT na tabela todos 42501. `get_advisors` não trouxe nenhum alerta novo — só o `authenticated_security_definer_function_executable` esperado em `registrar_acesso`, que é o padrão de outras 80 funções do projeto.
- **O push destravou duas divergências repo↔prod que estavam escondidas:** (1) prod tinha a migration `20260903125850_cupom_iza15` aplicada direto no banco em 03/09, sem arquivo local — o `db push` recusava rodar por causa dela; o SQL foi recuperado do `supabase_migrations.schema_migrations` de prod e reconstruído no repo, mesmo tratamento que MA20 e MARIBRASIL já tinham recebido. (2) `20260902120000_notificacoes_expiram_apos_leitura` estava commitada desde 02/09 mas **nunca havia sido aplicada** — coluna `lida_em`, função, trigger e índice não existiam em produção, enquanto o frontend que lê `lida_em` já estava no ar. Era exatamente o cenário que `supabase/CLAUDE.md` alerta ("banco antes do frontend"), com efeito degradado e silencioso: a expiração de 7 dias nunca acontecia. Foi aplicada junto, com aprovação explícita.
- `docs/architecture.md` (ADR-036) e `docs/business-rules.md` atualizados.

## 2026-09-02 | Melhoria | Cards do hub de Simulados param de quebrar no mobile

**Fecha os dois pontos que a auditoria de texto deixou abertos: o layout de três colunas do hub e o parágrafo de apresentação do Competitivo**

- **O problema não era texto, era o `flex items-center` de três colunas.** O card do hub é ícone (56px) · conteúdo · seta (44px) na mesma linha. Em 390px, descontando o padding da página (32px), o `p-7` do card (56px), o ícone, a seta e os dois `gap-6` (48px), sobravam **154px** para o conteúdo — daí o título quebrar em duas linhas e os três chips empilharem um por linha. A redução de texto do commit anterior aliviou (780→502px) sem resolver a causa.
- **Correção:** `flex-col items-start gap-4 p-6` no mobile, voltando a `sm:flex-row sm:items-center sm:gap-6 sm:p-7` daí para cima. Vale para os dois cards (o de treinos nacionais no template, o de montar simulado no `montarSimuladoCardClass`). 502→462px, título em uma linha, chips em duas.
- **A seta some abaixo de `sm` (`hidden sm:flex`).** Empilhada ela virava um elemento solto no canto inferior esquerdo, e no toque não existe hover para ela sinalizar afordância — o card inteiro já é o link. Só a seta: o botão **“Fazer upgrade”** e o texto “Disponível no plano Avançado.” do card bloqueado continuam visíveis no mobile, porque são a conversão da tela. Validado com print do estado gratuito.
- **Desktop inalterado**, conferido em print a 1280px: parágrafo, chips em linha única e seta todos no lugar.
- **Parágrafo do Competitivo removido em todos os breakpoints** (“Progresso competitivo do BoraMed, começando por XP, sequência e conquistas ligadas aos simulados.”). O commit anterior só o ocultou no mobile; ele descrevia o que a própria tela mostra logo abaixo. −56px no desktop.
- Harness de prints ganhou `SHOT_VP=desktop` (viewport 1280×900) e `propostas.spec.ts`, que captura os casos acima incluindo o card bloqueado.
- Verificado: `tsc` limpo, 826 unitários verdes, 11 e2e em `pagamento --project=mocked` (o que o CI roda). `provas.spec.ts` falha 10 testes com e sem esta mudança — spec desatualizada, aponta para a rota antiga `/dashboard/provas`, e fica como dívida separada.

## 2026-09-02 | Melhoria | Menos texto no mobile

**Auditoria de densidade de texto abaixo de 640px: −1050px de altura somados em 18 pontos do app, sem tirar nada do desktop**

- **O corte é por função do texto, não por tamanho.** Sai o que o elemento ao lado já comunica (título, chip, CTA, valor do KPI); fica o que é a única forma de entender o estado — aviso de plano bloqueado, erro e o texto de `empty-state`, onde a frase *é* o valor da tela. Regra escrita em `docs/design-system.md` (Layout → Densidade De Texto No Mobile).
- **`page-header` resolve 7 telas num arquivo só:** o subtítulo vira `sr-only` abaixo de 640px (Simulados, Montar simulado, Histórico, Perfil, Materiais, Flashcards, Editor de deck). `sr-only` e não `display:none` de propósito — o título já é o descritor visual, mas o leitor de tela continua recebendo a frase. −43px por tela.
- **Maiores ganhos:** hub de Simulados 780→502px (parágrafo dos dois cards; os chips já carregavam a informação, e "Laboratório com imagem" virou "Laboratório"), Montar simulado 580→420px (legenda dos 6 cards de formato, que quebravam em 2–3 linhas cada), cards do competitivo no Perfil 359→272px, "próximos passos" do resultado 314→242px, cabeçalho do Competitivo 188→108px.
- **Trocas de texto curto/longo** onde a informação não podia sumir: "Você tem um simulado para continuar" → "Continuar simulado"; "em relação à tentativa anterior" → "vs. anterior"; "XP para o próximo nível" → "XP p/ próximo".
- **CSS puro, zero JS.** `hidden sm:block` e swap `sm:hidden`/`hidden sm:inline`. Detectar viewport em JS quebraria no SSR (o servidor não sabe a largura e daria flash de conteúdo errado). O Perfil corta em 768px porque o `perfil.component.css` já tinha esse `@media`; seguir o breakpoint do arquivo ao mexer lá.
- **Nada saiu do desktop.** Toda regra é `min-width`-reversível: acima do breakpoint o texto volta idêntico.
- **Harness de prints em `frontend/tests/screenshots/`** (config própria, `testMatch` isolado — o `npx playwright test` do CI não coleta). Boota autenticado via cookie `base64-` com rede 100% mockada e dados ricos, recorta a união das bounding boxes de cada ponto auditado e gera `comparacao-mobile.html` com os 18 pares antes/depois lado a lado. `out/` e o HTML ficam fora do git. Repetir com `SHOT_DIR=depois npx playwright test --config=tests/screenshots/playwright.screenshots.config.ts`.
- Verificado: `tsc` limpo e 826 unitários verdes. E2E: 11 passando em `pagamento --project=mocked`, que é o que o CI roda. **Correção de uma afirmação anterior deste changelog:** eu havia escrito "71 e2e (`mocked`) verdes" — errado. `npx playwright test --project=mocked` coleta 123 testes e 52 falham desde antes desta mudança, porque a maior parte das specs pertence ao projeto `chromium` (auth real via `auth.setup.ts`) e não sobrevive sem sessão. O número 71 vinha de ler só o fim da saída, sem o `52 failed` logo acima.
- **Achado que não é texto e ficou pendente:** os dois cards do hub de Simulados usam `flex items-center gap-6` com ícone e seta de largura fixa — em 390px sobram ~180px para o meio, então o título quebra em duas linhas e os chips empilham. É layout, já era assim antes da auditoria, e o fix é `flex-col sm:flex-row`. Não aplicado: fora do escopo pedido.

## 2026-09-02 | Feature | Eliminar alternativas durante a prova

**O aluno risca o que já descartou, como faria na prova em papel — sem precisar de mouse e sem tocar no banco**

- **A ação é um botão fantasma na própria alternativa**, não clique com o botão direito: o `X` aparece só no hover ou no foco de teclado da alternativa, com tooltip escuro que repete o rótulo e ensina o atalho (`Eliminar alternativa A (Shift + A)`). Riscada, o botão vira `Undo2` em opacidade cheia — é o único caminho de volta, então não pode se esconder. Atalho equivalente: `Shift` + `A`–`E` ou `Shift` + `1`–`5`, anunciado na linha de dicas junto com os outros.
- **No toque, o gesto é segurar a alternativa** (500ms) — sem hover o `X` nunca apareceria, e encher a lista de cinco ícones permanentes no mobile era justamente o que se queria evitar. Toque curto segue marcando; arrastar mais de 10px cancela, senão rolar a página riscaria sem querer. O `click` que fecha o long press é descartado (flag que sobrevive ao `pointerup`), o menu de contexto é suprimido, `select-none` mata a alça de seleção de texto e `navigator.vibrate(10)` confirma a ação onde existe. Dica abaixo de `sm`: "Segure uma alternativa para eliminá-la".
- **Visual da riscada:** fundo `--color-surface-2`, texto em `--color-text-muted` com `line-through`, letra em círculo vazado. Imagem de alternativa riscada em `grayscale` a 40%.
- **Invariante: marcada e riscada nunca coexistem.** A alternativa selecionada não oferece o botão de riscar (a risca contradiria a resposta) e a riscada não pode ser selecionada — nem por clique (o `radio` fica `disabled`), nem por atalho, nem pelo `onResponder`, que rejeita id riscado por qualquer caminho. Para escolher uma riscada, restaure antes.
- **A risca some sozinha quando o gabarito entra na tela** (modo estudo já respondido, revisão, `visualizar`): a partir daí ela é ruído. `riscada` é computed sobre o estado da alternativa, não sobre o input cru.
- **Não é dado de tentativa.** Nada de migration, RPC ou coluna nova: é apoio de raciocínio, não resposta. Fica em `sessionStorage` (`bm_eliminadas_<tentativa_id>`), sobrevive ao F5 no meio da prova — que é justamente quando doeria perder — e é apagado ao finalizar. Nota: as métricas, o resultado e a revisão nunca enxergam esse estado.
- **`Shift` + tecla é tratado antes do `switch` do teclado**: com `Shift` o `key` das letras chega maiúsculo (colidiria com responder) e o dos números vira símbolo (`!`, `@`), por isso o dígito é lido de `event.code`.
- Testes: 12 unitários em `alternativa-item` (incluindo os 6 de long press: dispara, cancela na rolagem, ignora mouse, toque curto ainda marca), 8 em `tentativa-exec` (atalho, invariantes, persistência) e 7 e2e novos em `eliminar-alternativa.spec.ts` (projeto `mocked`: riscar, bloquear seleção, restaurar, atalho sem responder, long press, arrastar não risca, risca sobrevivendo ao reload). Suíte completa verde: 826 unitários.
- Stories novas em `alternativa-item.component.stories.ts`; `docs/design-system.md` e `docs/business-rules.md` atualizados.

## 2026-09-02 | Feature | Notificação lida some da caixa depois de 7 dias

**A caixa de notificações passa a mostrar só o que é não lido ou lido há menos de uma semana**

- **A tabela só tinha `lida` boolean**, então não havia como saber quando a leitura aconteceu. A migration `20260902120000` adiciona `notificacoes.lida_em TIMESTAMPTZ` e faz backfill com `criado_em` para o histórico já lido — o efeito prático é que tudo que já estava lido há mais de 7 dias sai da caixa na primeira carga.
- **Trigger, não RPC:** `notificacoes_lida_em_trg` (BEFORE INSERT OR UPDATE OF `lida`) preenche `lida_em` quando `lida` vira `true` e zera quando volta para `false`. Cobre `marcar_notificacao_lida`, `marcar_todas_notificacoes_lidas` e qualquer UPDATE direto pela policy `notificacoes_update_own` sem duplicar a regra em cada caminho.
- **`buscar_notificacoes`** passa a filtrar `lida = false OR lida_em IS NULL OR lida_em > now() - interval '7 days'`. Não lida nunca expira. Índice parcial `notificacoes_lida_em_idx` para o filtro.
- **Nada é apagado.** A linha continua no banco e `admin_listar_notificacoes` segue mostrando o histórico completo — a expiração é só de exibição, reversível baixando/subindo o intervalo em uma linha da RPC.
- Frontend: `AppNotificacao.lida_em`, atualização otimista no `AppNotificacaoService` e tipos gerados. Typecheck limpo.
- Validado num Postgres 16 local: backfill escondendo o lido antigo e preservando o lido recente, leitura nova continuando visível, sumiço depois de 8 dias simulados, `marcar_todas_notificacoes_lidas` carimbando `lida_em`, reversão limpando o carimbo e reaplicação idempotente da migration.
- Pendente de `npx supabase db push --linked` (migrations não saem por CI).

## 2026-08-31 | Feature | Coluna de cupom na tabela de pagamentos do admin

**`/admin/financeiro` passa a mostrar qual cupom foi usado em cada pagamento, com o desconto ao lado**

- **O cupom não vive em `pagamento`.** O snapshot fica em `pagamento_intencao.cupom_id/desconto_centavos` (checkout embutido) e o pagamento aponta para a intenção por `pagamento.intencao_id`. A migration `20260831182947` recria `admin_listar_pagamentos` com dois `LEFT JOIN` nesse caminho (`pagamento_intencao` → `cupom`) e devolve `cupom_codigo` + `desconto_centavos`.
- **`LEFT JOIN`, não `JOIN`:** pagamento de assinatura recorrente e cobrança antiga não têm intenção — voltam com `cupom_codigo` null e `desconto_centavos` 0, e a UI mostra "—". Nenhuma linha some da tabela.
- **UI:** coluna "Cupom" entre Plano e Bruto, com o código em badge roxo e o desconto (`−R$ x,xx`) em texto secundário; o `title` do badge repete o valor do desconto. `min-w` da tabela de 640px para 760px para a coluna nova não espremer as outras no mobile.
- Tipos atualizados em `admin.service.ts` (`AdminPagamento`) e `database.types.ts`. Build de produção limpo.
- **Aplicada em produção** (projeto `gakvktwtdunljojghpff`) via MCP, com autorização explícita do Guilherme — migrations não saem por CI. Prod não tinha drift: a função lá era idêntica à do repo antes da troca. Conferido depois de aplicar: 45 pagamentos no total, 21 com intenção, 11 com cupom (CALOURO20 ×6, MA20 ×3, YAS20 ×2) e desconto > 0; o nome do arquivo segue a versão gravada no ledger.

## 2026-08-29 | Fix | Novo usuário voltou a chegar com nome

**O trigger de criação de perfil tinha parado de gravar `nome_completo`; todo cadastro desde 28/08 nascia sem nome e a UI caía no fallback de e-mail**

- **A causa foi um `create or replace` que reescreveu a função inteira.** A migration `20260828210000` alterou `handle_new_user()` para ler `faculdade_unidade` do metadata, mas o corpo novo passou a inserir só `(id, email, faculdade_unidade)` — a versão anterior também gravava `nome_completo` a partir de `raw_user_meta_data->>'full_name'`. Como `create or replace` substitui a função toda, o campo saiu junto.
- **O que despistava: essa versão anterior nunca esteve no repositório.** Ela tinha sido editada direto no banco, então o diff da migration não mostra nenhuma linha sendo removida — só o corpo novo, aparentemente completo. O `git log` de `handle_new_user` tem exatamente dois arquivos, e nenhum dos dois menciona o nome.
- **O frontend nunca teve culpa.** `auth.service.ts` sempre mandou `full_name` no `options.data` do `signUp`, e o Google preenche `full_name` e `name` sozinho. O dado chegava intacto em `auth.users` o tempo todo — só não era copiado para `profiles`.
- **Números:** 54 de 54 perfis criados até 27/08 têm nome; a partir de 28/08, 2 de 7 (e esses dois preencheram na mão pelo perfil). Dos 56 perfis com nome, 52 são idênticos ao `full_name` do metadata — a assinatura do preenchimento automático que havia parado. 5 usuários afetados, todos recuperáveis.
- **`coalesce('full_name', 'name')`** porque o cadastro por e-mail/senha manda só a primeira chave e o Google manda as duas. **`trim` + `left(…, 200)`** porque o metadata é preenchido pelo cliente e esse texto aparece em ranking, comentários e e-mail de campanha; string vazia ou só de espaços vira `NULL`, não `''`.
- **O backfill só toca em quem está sem nome**, para não sobrescrever quem já tinha corrigido na tela de perfil. A `faculdade_unidade` segue com o mesmo descarte silencioso de valor fora do CHECK — nome preenchido não pode abortar a criação da conta.
- Validado num Postgres 16 local com schema espelhando `auth.users` + `profiles`: o bug foi reproduzido com a função de produção (3 de 3 sem nome), e depois da migration foram conferidos backfill, preservação do nome editado à mão, cadastro por e-mail e por Google, fallback para `name`, `trim`, metadata vazio, nome de 500 caracteres truncado em 200, unidade inválida descartada sem abortar a conta, e reaplicação idempotente.
- Pendente de `npx supabase db push --linked` (migrations não saem por CI).

## 2026-08-26 | Feature | `/planos` decide o destino pela sessão

**Um link só para campanha, bio e anúncio: logado cai na tela de planos do app, deslogado cai na seção de planos da landing**

- **O problema era o link de campanha.** `/planos` é rota guardada e o `authGuard` manda quem não tem sessão para `/login` sem guardar a rota de destino — depois de entrar, a pessoa terminava no `/dashboard`, nunca na oferta que a fez clicar. Mandar o link para `/#planos` resolvia o deslogado e quebrava o logado, que o `rootRedirectGuard` desvia de `/` para `/dashboard`.
- **Novo `planosPublicoGuard`** (`core/guards/planos-publico.guard.ts`), declarado ANTES do `authGuard` no `canActivate` da rota: sem sessão, desvia para `/#planos`; com sessão, devolve `true` e o `authGuard` segue tratando recovery, conta suspensa e vínculo pendente de assinatura como sempre.
- **`location.replace`, não `Router`**: a âncora só rola até a seção num carregamento de página (o router não está com `anchorScrolling` ligado), e o `replace` mantém `/planos` fora do histórico — com `assign`, o "voltar" cairia no mesmo desvio. Fora do browser o guard devolve `UrlTree` para a landing; como `/planos` é `RenderMode.Client`, esse caminho é só rede de segurança.
- Testes: 3 unitários em `planos-publico.guard.spec.ts` (sessão segue para o app, visitante vai para a âncora da landing, SSR usa `UrlTree`).
- Conteúdo pronto da campanha da N1 em `docs/campanhas/`, apontando para esse link. Documentação em `docs/auth-root-routing.md`.

## 2026-08-25 | Feature | Trocar o formato da questão durante a prova

**Onde existe gêmea, o aluno decide na hora se responde por alternativas ou por escrito**

- **A escolha de formato só existia na montagem do simulado** (`fechadas`/`discursivas`/`misto`), antes de ver uma única questão. Agora, na execução, questão que tem gêmea (mesma questão lógica no outro formato, ADR-032) mostra um botão discreto no topo do card — "Responder por escrito" ou "Responder por alternativas".
- **A troca é um `UPDATE` de uma linha de `tentativa_resposta`.** Simulado não-nacional é sempre personalizado e não tem `prova_questao`: as questões da tentativa vivem só em `tentativa_resposta`, e resultado, revisão, KPIs do histórico, desempenho por tema e `taxa_acerto` já derivam dali. Trocar o `questao_id` propaga sozinho — nenhuma dessas telas precisou de uma linha de mudança.
- **A nota não precisou de nada.** A expressão canônica `coalesce(tr.pontos, correta::int*100)` já mistura formatos (é o caso `misto`), `total_pontuaveis` é calculado na consolidação — depois da troca — e a gêmea herda os temas da origem, então a distribuição por tema não muda de bucket.
- **Só troca questão intocada** (`respondida_em IS NULL AND enviada_em IS NULL`). Depois de enviada, a discursiva já criou `resposta_correcao` e já consumiu correção de IA; depois de respondida, a fechada já pode ter revelado o gabarito em modo estudo. Permitir a troca ali exigiria estorno de correção, que não existe. O rascunho de texto não bloqueia — é descartado, com diálogo de confirmação antes (o enunciado da outra versão é outro).
- **Guard de duplicidade porque não há UNIQUE em `(tentativa_id, questao_id)`**: se a gêmea já estivesse na mesma tentativa, a troca duplicaria a questão na tela. O sorteio nunca monta assim (dedup do ADR-032, e nenhuma prova do acervo tem as duas hoje), mas a RPC recusa (`P0013`) e o mapa nem oferece.
- **A questão nova volta mascarada.** Helper interno `montar_questao_tentativa_json` replica a máscara de `iniciar_tentativa`: em modo simulado, `resposta_modelo`/`criterios_correcao` NULL, `pontos_chave` `[]` e `alternativa.correta` NULL. Sem isso, trocar de formato seria um caminho para extrair gabarito no meio da prova.
- **O id da questão muda, e todo o estado da tela é indexado por ele.** Marcação de revisão e anulação do aluno migram de chave (são do aluno sobre a questão lógica); rascunho e resposta são descartados; o autosave em voo é cancelado antes, senão escreveria o rascunho na questão que está saindo. O mapa de gêmeas é invertido com o que a própria RPC devolve, então dá para voltar ao formato anterior sem nova consulta.
- **`get_gemeas_tentativa` é acessória e falha em silêncio**: sem ela a prova roda igual, só sem o botão. Devolve só ids e formato — nunca gabarito.
- **Cobertura hoje: 290 pares, todos de laboratório.** A conversão em lote (24/08) ainda não chegou nas 787 processuais fechadas, então o botão só aparece em questão de lâmina por enquanto. As gêmeas novas seguem com `revisao_conversao='pendente'` — flag de curadoria, que não afeta aluno nem sorteio.
- Testes: 6 de regressão em `supabase/tests/troca_formato_gemea_test.sql` (troca/máscara/simetria, bloqueio por resposta, duplicidade, elegibilidade, integridade do resultado, dono), 14 unitários do `tentativa-exec` e 3 e2e no projeto `mocked`.

## 2026-08-24 | Feature | Pódio do ranking competitivo

**Os três primeiros do ranking ganham coroa de ouro, prata e bronze; o 1º ganha manto de rei**

- **O top 3 era indistinguível do resto da lista**: mesma linha, mesmo `#1 #2 #3` em cinza. Sem hierarquia visual, o ranking não criava nenhuma aspiração — a posição só era legível lendo o número.
- **Coroa em SVG inline, não imagem.** Dois componentes novos em `shared/components/ui/coroa-podio/`: `ui-coroa-podio` (coroa de três pontas com gemas, gradiente por metal) e `ui-manto-rei` (capa vermelha atrás do avatar do 1º). A 18px — o tamanho real na linha — um PNG ilustrado vira mancha; o SVG fica nítido em qualquer DPI, pesa ~1KB contra ~40KB por arquivo e não custa requisição.
- **Cada instância gera o próprio id de gradiente.** Sem isso as três coroas colidiriam no mesmo DOM e as três sairiam douradas, porque `url(#id)` resolve pelo primeiro match do documento.
- **O metal aparece em quatro lugares por linha**, para a posição ser legível sem ler o número: coroa sobre o avatar, anel colorido no avatar, o `#N` tingido e um fundo bem claro na linha.
- **Bronze puxado para o marrom avermelhado** (`#c2803f`), não para o ouro escuro: a 18px, bronze e ouro com a mesma matiz amarela ficam indistinguíveis.
- **`is_me` continua visível dentro do pódio.** O fundo do metal vence o azul, e a identidade fica na borda esquerda azul mais o "(você)" — antes era `bg-blue-50` puro, que apagaria o pódio de quem está em 1º.
- **O manto é todo em retas** (`M7 17 L2 42 L22 37 L42 42 L37 17 Z`), saindo 4px de cada lado do avatar. A primeira versão, curva e larga, lia como pedestal de pódio em vez de capa — o oposto do efeito. Com o tamanho atual a capa cabe no `py-3` da linha, então todas as linhas do ranking mantêm a mesma altura.
- Sem animação nenhuma: o reset global de `prefers-reduced-motion` do projeto congelaria qualquer transição aqui.
## 2026-08-24 | Fix | Enunciado de apoio no desafio diário

**O desafio diário nunca renderizou o enunciado de apoio — 80% do acervo elegível responde a questão sem ler o caso**

- **O card do desafio imprimia só `enunciado`.** A RPC `get_desafio_diario()` sempre devolveu `enunciado_apoio`, o `DesafioService` sempre fez o parse dele e o `DesafioQuestao` sempre teve o campo: o que faltava era o bloco no template do `competir-hub`. Em questão de comando curto — o caso clínico e as afirmativas I a IV vivem no apoio — o aluno via "É correto o que se afirma em" seguido direto de "I e III, apenas", sem nunca ver as afirmativas.
- **Não era caso isolado do dia:** 4.001 das 4.983 questões aptas ao desafio têm `enunciado_apoio`. O sorteio é LRU sobre a base inteira, então a chance de cair numa questão mutilada era ~80% todo dia. O desafio de 23/08 (malária no Pará) tinha o mesmo problema.
- **Ordem de renderização segue o `questao-card`**: badge de disciplina → imagem/legenda → apoio → enunciado. O bloco de apoio usa `var(--color-bg-soft)` em vez do `bg-slate-50` fixo do `questao-card`, que não acompanha o tema escuro.
- **Não corrigido, precisa de decisão de conteúdo:** a questão de 24/08 (`08275fa9`) cita `Influenza A (H1N3)`, subtipo que não existe — erro de transcrição na origem (`origem_geracao: ia_assistida`, `revisado: false`), duas ocorrências no apoio e nenhuma outra questão do acervo com o mesmo defeito. A mesma questão está com `disciplina_id` nulo, então o desafio do dia também apareceu sem o badge de disciplina.

## 2026-08-18 | Fix | Formatação das questões

**Acervo inteiro normalizado: tópicos viram tópicos, parágrafos param de virar parede de texto e imagem deixa de ser "abaixo"**

- **O acervo tinha 5.808 blocos de texto acima de 450 caracteres** (o maior com 4.012, ~40 linhas na tela). Enunciado, apoio e explicação são renderizados como Markdown, então quebra de linha simples era engolida e o aluno lia parágrafos de 10+ linhas. Sobraram 535 blocos grandes, e nenhum deles é divisível sem reescrever conteúdo: ou é uma frase única longa, ou é uma lista inteira (que não pode ser partida sem quebrar a lista).
- **Tópico não aparecia como tópico.** As questões guardavam listas com marcador `•`, travessão ou hífen no meio da frase (`Incorretas: – item – item – item`), que o Markdown renderiza como texto corrido. Viraram listas `- item` de verdade — 387 questões passaram a ter lista Markdown. Também entram nessa conta as enumerações separadas por ponto-e-vírgula (`intro: item; item; item`) e os blocos de dados de exame (`IMC: 31,5. Pressão arterial: 148/90.`), que agora são um item por linha.
- **`markdown ul/ol` não tinha `list-style`.** O preflight do Tailwind zera o marcador e o `styles.css` só restaurava margem e padding — ou seja, mesmo a lista Markdown que já existia no banco renderizava sem bolinha nenhuma, indistinguível de parágrafos soltos. Sem essa correção, metade do trabalho no banco não apareceria na tela.
- **Imagem é renderizada ANTES do enunciado, mas 14 questões diziam "abaixo".** Herança das provas em PDF, onde a figura vem depois do texto. Cada caso foi conferido individualmente antes de trocar para "acima" — "as alternativas abaixo" e "as assertivas a seguir" apontam para o texto, não para a imagem, e ficaram como estavam. De carona, dois erros de digitação: `imagem a acima` e `acimarepresentado`.
- **Rótulos de seção ganharam parágrafo próprio** (`Mecanismo cobrado:`, `Exame físico:`, `Exames laboratoriais:`, `Justificativa:`, `Distratores:`, `Referências bibliográficas:`). Só quando aparecem em início de frase: `Porto Alegre:` e `São Paulo:` de referência bibliográfica não são rótulo, e `Explicação dos Distratores:` não pode ser partido no meio.
- **A explicação estruturada renderizava o texto da alternativa com interpolação** (`{{ alt.texto }}`), que achata tudo em uma linha só — qualquer parágrafo ou tópico gravado no banco era perdido exatamente ali, onde as explicações são mais longas. Passou a renderizar Markdown. Mesmo problema no gabarito da impressão de simulado (`simulado-impressao`), também corrigido.
- **A normalização não altera conteúdo.** Invariante verificada antes e depois em todas as 4.952 questões: a projeção alfanumérica de cada campo (texto sem espaço nem pontuação) é idêntica — só mudam espaçamento e marcadores. As 14 diferenças alfanuméricas registradas são exatamente as trocas de "abaixo" por "acima". 4.252 questões foram alteradas.
- **`questao_backup_formatacao` guarda o snapshot dos três campos** antes da migration, com RLS ligado e sem policy (só service role). Rollback é um `update ... from` direto.
- Convenção de formatação documentada em `docs/business-rules.md` → Questão → Formatação do texto.
- **Defeitos pontuais de origem, corrigidos junto:** marcador de item sozinho na linha com o texto do item na linha seguinte (`1.` / `Confusão mental nova…`, 4 ocorrências); a tabela do escore CRB-65 desenhada com espaços — que o Markdown colapsa, embaralhando as colunas — virou tabela Markdown, com a linha de cabeçalho duplicada no meio dos dados removida; e espaços repetidos no meio da frase.
- **Não corrigido de propósito, precisa de decisão de conteúdo:** 2 questões com o texto intercalado por extração de PDF em duas colunas (`781fd5c8`, `0417f7fc`), que nenhuma regra determinística reconstitui, e 1 questão que cita "ver imagem a seguir" duas vezes mas não tem `imagem_url` (`120d068e`) — falta a imagem, não é erro de direção.


## 2026-08-10 | Feature | Free tier

**Free tier: plano gratuito com 3 simulados, upsell em vez de paywall**

- **O paywall total acabou.** `/dashboard/*` exigia assinatura `authorized`, e quem se cadastrava caía direto em `/planos` sem ver nada do produto. Agora qualquer autenticado entra; o que muda é o que cada nível pode fazer lá dentro. O `subscriptionGuard` saiu do dashboard (e do repo) e virou `nivelPagoGuard`, aplicado só na impressão de simulados.
- **`nivel_acesso()` é a nova fonte única, e é TOTAL**: devolve `gratuito | essencial | avancado`, nunca NULL. `assinatura_tier()` passa a ser `nullif(nivel_acesso(uid), 'gratuito')`, preservando o contrato antigo do `tierAvancadoGuard` e dos gates P0015. `tem_assinatura_ativa()` não mudou de semântica: continua significando "acesso pago" e por isso materiais e flashcards ficaram bloqueados para o gratuito **sem uma linha de alteração** nas policies.
- **O teto é vitalício, não por período.** 3 tentativas via `limite_tentativas_gratuitas()`, aplicadas em `iniciar_tentativa` com o novo `ERRCODE P0016` (`free_limit_reached`). O contador deriva de `count(*)` sobre `tentativa` (exceto `modo = 'visualizar'`), não de uma coluna materializada: dispensa backfill, não dessincroniza, e faz ex-assinante chegar naturalmente em 0. Debita ao iniciar, sem estorno; `retomar_tentativa` é outra RPC e nunca debita de novo.
- **`get_status_acesso()` devolve nível e contador num payload só**, porque quase toda tela precisa dos dois juntos. Entra no `SubscriptionService` com o mesmo cache/dedup/TTL de 5 min já usado pelo paywall, e o `TentativaService.iniciar` invalida esse cache — sem isso o aluno via "3 restantes" depois de gastar uma.
- **Recurso pago agora aparece bloqueado, não some.** Materiais e Flashcards viram botão com selo PRO que abre o `paywall-modal` no contexto daquele recurso. Vale também para o `essencial`, que antes simplesmente não via os itens: esconder o recurso escondia junto o motivo para assinar.
- Quatro componentes novos em `shared/components/`: `upgrade-badge`, `upgrade-card`, `limite-tentativas-banner` (tom escalando neutro → âmbar → vermelho conforme o saldo cai) e `paywall-modal`, com `PaywallService` para disparo sem prop drilling. Pontos de contato: Início, hub de Simulados, detalhe da prova (botão vira "Iniciar (2 grátis)" e depois "Assinar para continuar"), tela de resultado (enquadramento de perda logo abaixo da nota) e Minha assinatura.
- **Avisos e notificações ganharam segmentação por nível** (`todos | pagantes | gratuitos | essencial | avancado`), para conteúdo de assinante não chegar em quem não paga. De carona, corrige um problema que já existia: o broadcast varria `auth.users` **sem filtro nenhum**, incluindo admins, contas banidas e cadastros não confirmados. Agora varre `profiles` filtrado.
- **Bug corrigido de carona**: `assinatura_tier()` ignorava a carência de assinatura `cancelled` que `tem_assinatura_ativa()` respeitava, então quem cancelava dentro do período pago passava no paywall e era barrado pelo gate de tier. E `bottomNavItems` era array estático que não passava pelo filtro de tier: o usuário `essencial` via Materiais e Flashcards na barra inferior mobile como se estivessem liberados.
- **Corrigida a inconsistência de tagline da landing**: "até o 4º período" contra "até o 8º" na lista de features do Essencial. O `TODO(integração)` para ler `listarPlanos()` continua aberto — preço de plano muda por `UPDATE` direto em produção, sem migration, então qualquer número hardcoded aqui é candidato a ficar desatualizado silenciosamente (já aconteceu uma vez nesta mesma sessão: "corrigi" o preço da landing usando os valores do banco local, que estavam desatualizados frente à produção real).
- Landing ganhou a coluna "Grátis" como âncora baixa da grade e CTAs de "Criar minha conta" para "Começar grátis, sem cartão".
- **Impressão de provas ficou bloqueada no plano gratuito**, com o mesmo tratamento visual dos itens do menu: botão visível e apagado, selo PRO e clique que abre o paywall (contexto `impressao`) em vez de um redirect sem explicação. A regra no servidor já existia (`get_simulado_impressao` recusa com P0009 e `/imprimir/**` tem o `nivelPagoGuard`); o que faltava era a UI não convidar para um clique que ia falhar. Vale nos três pontos que o gratuito alcança: detalhe da prova, resultado da tentativa e revisão.
- **Fechado um bypass do teto**: `iniciar_tentativa` isentava o modo `visualizar` da contagem, mas esse modo devolve o payload COM gabarito, explicação e resposta modelo — uma conta gratuita, mesmo com 0 restantes, extraía o acervo nacional inteiro chamando a RPC direto. Agora, no nível gratuito, `visualizar` só vale para prova já finalizada (mesma regra de `get_revisao_prova`). Antes do free tier isso era protegido porque a RPC exigia assinatura em qualquer modo.
- **Copy do upsell corrigida para quem paga**: o contexto `prova-bloqueada` atende gratuito E essencial (os dois batem no P0015), mas dizia "o plano gratuito cobre os treinos nacionais" e prometia "sem limite de tentativas" — ou seja, tratava um assinante do Essencial como se estivesse no plano grátis, no exato momento do upsell. Ajustada no modal e no cabeçalho de `/planos`.
- **`/planos` deixou de ser prerenderizado.** Sem entrada em `app.routes.server.ts` a rota caía no `**` = `RenderMode.Prerender`: o HTML saía no build, sem sessão, e o carregamento frio (link direto, F5, link de e-mail) passava pelo `/login` e terminava no `/dashboard` — nunca em `/planos`. O bug é anterior a esta feature, mas estava mascarado: o paywall do dashboard devolvia o não-assinante para `/planos`. Sem o paywall, o principal destino de upsell do free tier ficaria inalcançável. Era também a causa das falhas de `pagamento.spec.ts` no CI.

## 2026-08-02 | Feature | Redirecionamento rapido da rota raiz

- A rota `/` agora consulta a sessao local de forma idempotente antes de
  carregar a landing: usuarios autenticados seguem direto para `/dashboard`,
  enquanto visitantes continuam vendo a landing normalmente.
- O guard permanece lazy e nao cria uma tela de loading; o fluxo de recovery
  continua direcionando para `/redefinir-senha`.
- No acesso direto ao dominio, o SSR tambem redireciona pela sessao dos
  cookies antes de renderizar a landing, eliminando o flash visual para quem
  ja esta autenticado.
- Adicionado fallback lazy na propria landing para entradas hidratadas pelo
  SSR em que o guard de rota nao e reavaliado imediatamente no navegador.

## 2026-08-01 | Feature | Paginacao das tabelas do admin

- Todas as tabelas de listagem do painel administrativo agora exibem controles
  de paginação responsivos e consistentes: disciplinas, temas, campanhas,
  destinatários, financeiro, FAQ, métricas detalhadas de usuário e previews de
  importação.
- O controle compartilhado mantém o intervalo visível, desabilita os limites
  anterior/próxima e corrige páginas que ficaram inválidas após filtro, recarga
  ou exclusão. Usuários, questões, provas, avisos, notificações e flashcards
  preservam a paginação que já existia.
- O modal de destinatários troca o antigo "carregar mais" por navegação de
  páginas usando o `offset` da RPC, sem acumular e-mails de pessoas reais em
  memória. O conteúdo completo das prévias continua disponível para importar o
  lote inteiro.

## 2026-07-31 | Copy | sem commit

- Atualizada a comunicação da landing page e do painel visual do login para destacar **+4k questões para treinar**.

## 2026-07-31 | Feature | sem commit

**Pipeline de devolutiva generalizado: SOI, HAM e questões discursivas**

- `scripts/importar-prova-integradora/` → **`scripts/importar-prova-devolutiva/`**, e a skill junto. O pipeline nunca foi sobre a Integradora: é sobre o **relatório de devolutiva da AFYA**, e SOI, HAM e Integradora saem do mesmo gerador. O que variava entre elas estava embutido como se fosse fixo — o título procurado pela palavra `INTEGRADORA`, o bloco "Filtros da questão" assumido presente, alternativas assumidas obrigatórias.
- **Questão discursiva ponta a ponta.** SOI e HAM trazem duas por prova; a Integradora, nenhuma. O relatório não declara o formato: a discursiva é a que emite `Alternativas:` seguido de `--`, e a resposta esperada vem na resposta comentada. Ela entra no admin como `FORMATO: aberta` + `RESPOSTA_MODELO` — que é o gabarito exibido ao aluno e a referência que a **Aurora** usa para corrigir —, com crivo próprio (crivo 1b) no lugar do cruzamento por `(CORRETA)`, que ali é inaplicável. `PONTOS_CHAVE` e `CRITERIOS` saem vazios de propósito: o relatório não os traz, e destilá-los do texto seria inventar rubrica; ficam listados em `PENDENCIAS.md` como passe manual.
- **`formato: indefinido` é o terceiro valor, e é a razão de a classificação existir.** "Sem alternativa nenhuma" é exatamente o que se vê quando o autômato de rótulos erra e come o campo — sem esse terceiro estado, uma múltipla escolha mutilada entraria no acervo como discursiva, perda silenciosa disfarçada de formato. Só é discursiva quando o campo veio de fato vazio; campo com texto e sem `(alternativa X)` é bloqueio.
- **Enunciado com subitens ganhou corte próprio.** A discursiva termina numa lista de comandos (`a) Caracterize…`, `b) Explique…`, `c) Descreva…`), e o corte por parágrafo levava **só o item `c)`** para `ENUNCIADO`: nada se perdia, mas a questão entrava perguntando um terço do que pergunta. Exige dois itens em sequência alfabética fechando o enunciado — item isolado é lista dentro do caso clínico.
- **Título da prova virou posicional.** Procurar `INTEGRADORA` não achava nada em SOI nem em HAM, e filtrar por caixa alta reprovava `Nl ESPECIFICA SOi 4 04MAIO2023` (caixa mista e erro de digitação no próprio PDF). Agora é o que está solto acima de "RELATÓRIO DE DEVOLUTIVA DE PROVA", juntando as linhas quando o título quebra em duas.
- **Marcador `Nª QUESTÃO` deixou de exigir linha própria.** Em SOI e HAM o `-layout` o põe na mesma linha de outro elemento (`Enunciado:    1ª QUESTÃO`, `Feedback:    8ª QUESTÃO`), e ancorado em `^…$` ele não casava: **11 das 13 questões da SOI 2022.2 desapareciam em silêncio**. O texto que divide a linha é redistribuído — rótulo de abertura (`Enunciado:`, `Unidade de avaliação:`) vai para a questão que começa, rótulo de fechamento (`Feedback:`) fica com a que terminou.
- **Origem em caixa mista sem `[IES]` para confirmar.** `(AFYA Bragança)`, `(FASA Vic)`, `(AFYA Cruzeiro do Sul)` — SOI e HAM não trazem o filtro que confirmava a origem na Integradora, e a regra de caixa alta as rejeitava, deixando a sigla no meio do enunciado. Passa a bastar a primeira palavra ser sigla em caixa alta, o que nenhum caso clínico faz.
- Mais três defeitos de PDF digitalizado, todos da SOI 2023.1: **ordinal corrompido** (`12!! QUESTÃO`, que reprovava a prova inteira por lacuna na numeração), **hash de autenticação espaçado** (`000072. 59001d.`, que passava a limpeza e entrava como conteúdo de campo) e itens de comando em maiúscula.
- **`pdftotext` passou a ser chamado com `-enc UTF-8` explícito.** O build avulso do Git for Windows emite na codepage local, e aí "QUESTÃO" chega como bytes Latin-1 lidos como UTF-8: nenhum rótulo casa e a prova sai vazia **sem erro nenhum**. `pdfimages` virou opcional — sem ele o pipeline segue com aviso e perde só o sinal de raster embutido, em vez de derrubar tudo com `ENOENT`.
- **O relatório de 2022.2 vem em duas colunas** (rótulos empilhados à esquerda, texto todo à direita) e ali `Alternativas:` aparece na altura da segunda linha do enunciado — o autômato transiciona cedo e metade do enunciado vira alternativa. Detectado por indentação (1%–3% das linhas de conteúdo passam da coluna 15 nas provas lineares, 84%–86% nessas) e **bloqueado com essa mensagem**, em vez de importar questão deformada. Prova de 2022.2 entra à mão pelo `/admin/questoes`.
- `verificar-roundtrip.mjs` (compartilhado com o pipeline do TPI) confere a discursiva campo a campo: formato `resposta_aberta_curta`, resposta modelo intacta e ausência de alternativa. `formato` ausente na validação continua significando fechada, então o TPI não muda de comportamento.
- **Julgamento empacotado num parágrafo só deixou de acusar em falso.** A IESC 2025.2 escreve os quatro vereditos seguidos, sem linha em branco (`Incorreto: … Correto: … Incorreta: …`), e o comentário inteiro virava **um** parágrafo: o veredito lido era o do começo do bloco, que julga outra alternativa, e a questão 1 saía com o gabarito acusado de errado. O comentário agora é subdividido nas fronteiras de frase seguidas de veredito — mas **só quando ele próprio abre com um veredito**, porque o formato espelhado da IESC 2025.1 (`<citação da alternativa>. Incorreta: <justificativa>`) se comporta ao contrário: cortar ali junta a justificativa de uma alternativa com a citação da seguinte e desloca tudo em um, o que acusou o gabarito correto da questão 4. Sem o corte esse formato fica em `sem_eco`/`presenca` — ausência de confirmação, que é diferente de acusação. Os dois formatos viraram teste.
- Resultado: **19 provas de calibração, 16 rodando ponta a ponta** com round-trip íntegro — 3 Integradoras (50 questões cada), 5 SOI (15 cada: 13 fechadas + 2 discursivas), 3 HAM (10 cada: 8 + 2) e 5 IESC (10 cada: 8 + 2). As três de 2022.2 bloqueiam com diagnóstico. `testar.mjs`: 64 → 114 verificações.

**Pipeline de importação da prova Integradora**

- Novo pipeline em `scripts/importar-prova-integradora/` + skill `importar-prova-integradora`, para a **Integradora** (N1+N2 por período), que chega como relatório de devolutiva da AFYA: PDF com camada de texto em 100% das páginas, uma seção por questão, resposta certa marcada em linha (`(alternativa C) (CORRETA)`). **Nenhuma etapa envolve IA e o custo em tokens é zero** — enunciado, alternativas, gabarito, explicação, referências e classificação saem por regex do próprio PDF. Separado do `importar-prova-scan`, que existe porque a TPI é digitalizada e precisa de visão.
- **Imagem e tabela são sinalizadas, nunca convertidas em texto.** O relatório é documento de texto: quando a questão original tinha figura, o gerador não a incluiu, então não há recorte a extrair — o entregável é a lista de questões com **um trecho do enunciado para buscar** no `/admin/questoes` e anexar a figura à mão. Tabela tem o bloco de colunas alinhadas substituído por placeholder na posição em que estava, com o conteúdo removido preservado em `PENDENCIAS.md` para remontar a grade. Achatar tabela em prosa produz enunciado sem sentido, e é o que o pipeline evita.
- Detecção de figura exige **dêixis** ("observe a imagem abaixo", "a radiografia a seguir"): é o que separa figura anexa de achado narrado por escrito ("a ultrassonografia revelou imagem hiperecogênica de 8 mm"). `quadro` ficou fora do detector de propósito — em texto médico "quadro clínico"/"quadro febril" é o caso do paciente e dava dezenas de falsos positivos por prova.
- Crivo de gabarito próprio: `(CORRETA)` é metadado da questão e a resposta comentada é prosa de quem escreveu, então são **duas fontes independentes dentro do mesmo PDF**. Cinco níveis de cobertura, com `forte_por_eliminacao` (o comentário chama de incorretas todas as outras) porque a justificativa da correta costuma parafrasear em vez de transcrever — sem essa regra metade da prova ficaria sem confirmação.
- Questões de assertivas (`I, apenas.`, `III e IV.`) ganharam o crivo mais forte do pipeline: o comentário julga cada numeral romano, então dá para montar o conjunto dos corretos e achar a alternativa que o reproduz. Comparar conjunto contra conjunto não depende de similaridade de texto — no pipeline do TPI esse caso virava `cruzamento_inaplicavel` e ficava sem conferência nenhuma.
- Três defeitos reais da prova de calibração viraram reparo ou flag: **rótulo casado sem sensibilidade à caixa** fazia a questão 7 perder as quatro alternativas em silêncio (a linha `referência: 0,4 a 0,9 mg/dL)` do enunciado casava com `Referências:` e pulava o autômato para a bibliografia); **ligadura tipográfica e acento decomposto** quebravam busca no admin (`ﬁsiopatológico` é um codepoint só); e um parágrafo com a **camada de texto embaralhada** (`regiã o`, `vô mitos`, `dnáuseasas`) que não tem reparo mecânico e agora é flag alta. Campo obrigatório vazio no fim da extração passou a ser bloqueio: perda silenciosa é o pior modo de falha.
- Divisão apoio/pergunta em dois cortes, nenhum deles descartando ou reordenando texto: por parágrafo (35 de 50 questões) e por fronteira de frase antes de abertura de comando (14 de 50, porque nessas o caso e a pergunta estão no mesmo parágrafo). Quando nenhum se aplica com segurança o enunciado fica em campo único — `ENUNCIADO_APOIO` é opcional no admin, e corte errado é pior que nenhum corte.
- Reaproveitados do pipeline do TPI, em vez de duplicados: `lib/texto.mjs` (comparação e desdobramento de texto de PDF) e `verificar-roundtrip.mjs`, que roda o `parseBlocos()` de verdade do `admin-importar.component.ts` contra o markdown. Duplicar o round-trip criaria duas versões do único teste que fala com o parser de produção.
- Resultado na Integradora 4 (2025.2): 50 questões extraídas, 50 no markdown, round-trip íntegro. A questão 46 saiu do PDF com a camada de texto embaralhada e foi corrigida à mão em `questoes-revisadas.json` (`regiã o` → região, `dnáuseasas` → de náuseas, `dolo(sa` → dolorosa, `compativelem que` → compatível com, e a referência `Gastroe4.ªerologia` → Gastroenterologia).
- `validar.mjs` passou a aplicar a revisão manual **antes** dos crivos, recalculando o detector de corrupção sobre o texto corrigido. Antes a questão mantinha a flag original e ganhava só um "mas foi revisada" por cima, então uma correção que ainda deixasse texto corrompido passava batido — o loop de revisão era decorativo.

**Segunda prova: Integradora 4 (2025.1)**

- 50 questões, 50 no markdown, round-trip íntegro. A prova exigiu ajuste do parser em cinco pontos, o que é a melhor medida disponível de quanto o formato varia entre edições: prefixo de origem em **caixa mista** (`(AFYA Paraíba)` contra `(FESAR)` — agora confirmado contra o filtro `[IES]` da própria questão em vez de heurística de capitalização), **vocabulário de rótulo** diferente no comentário (`Comentário: Correta.` e `Classificação: incorreta.` contra `Alternativa correta:`), comentário organizado **em seções** (`Resposta correta:` … `Por que as demais estão incorretas:`, que agora valem para os parágrafos seguintes), valor de filtro `[IES]` **duplicado**, e figura de verdade embutida no PDF.
- **Crivo de gabarito deixou de acusar em falso.** A 2025.1 produziu 7 flags altas, e 6 eram falso positivo — o pior defeito possível num crivo de gabarito, porque queima a confiança no relatório inteiro. Três causas distintas, todas corrigidas e cobertas por teste: veredito lido de dentro do texto da própria alternativa (`"A assertiva I é verdadeira e a II é falsa."` sendo acusada de incorreta pelo "falsa" que ela mesma contém); oração concessiva lida como veredito (`"Erro: Embora … estejam corretos, o Albendazol …"` virando "correta" pelo "corretos", quando o veredito é o `Erro:` inicial); e empate de bigramas quando o discriminador é um caractere só (`"Hepatite viral tipo A aguda"` casando com o parágrafo da tipo B, porque a letra é curta demais para virar token). Agora o veredito só é lido **em posição de veredito** — início do parágrafo, rótulo curto anterior, parágrafo seguinte quando o atual é citação pura, ou seção — e empate sem margem não decide nada.
- **Detector de corrupção deixou de acusar `prevê`.** A terminação em `ê` saiu do nível "certo": ao contrário das nasais `ã`/`õ`/`ô`, cuja lista de palavras válidas é fechada, as formas verbais de terceira pessoa (`vê`, `lê`, `crê`, `prevê`, `provê`, `revê`) são classe aberta. `"a rede Alyne, que prevê mais estrutura"` é português correto e estava bloqueando a questão 25.
- **Novo `extrair-imagens.mjs`**: a 2025.2 sustentava que o gerador do relatório sempre descarta a figura, e a 2025.1 desmentiu — a questão 28 traz os dois gráficos de crescimento da OMS embutidos na página 67, e o enunciado depende deles ("Após colocar os dados antropométricos nos gráficos…"). O script extrai o stream JPEG sem recompressão para `saida/imagens/qNNN-N.jpg`, descartando logo e elementos de template por assinatura repetida. `gerar.mjs` agora marca no resumo quais questões têm raster extraível e deixou de apagar `saida/` inteiro (levava as figuras já extraídas junto).
- Divisão apoio/pergunta ficou mais geral e menos dependente de lista de palavras: o corte por **última frase interrogativa** não precisa reconhecer abertura nenhuma, só o `?` no fim. Também foi corrigido um `\b` que caía no meio de palavra e fazia `diante\s+d` nunca casar com "diante do" — o mesmo defeito de classe que já tinha atingido `corret`. Nas duas provas, 49 das 50 questões agora dividem, e a única que não divide é a que tem a pergunta no meio seguida das assertivas, onde dividir exigiria reordenar o texto.
- `testar.mjs`: 51 → 64 verificações. Cada novo teste é um defeito que passou em silêncio uma vez.

**Terceira prova: Integradora 4 (2024.2)**

- 50 questões, 50 no markdown, round-trip íntegro. Mais quatro defeitos de classe nova, o que confirma o padrão: **cada edição exige ajuste do parser**, e vale contar com isso em vez de assumir que a próxima passa limpa.
- **Marca d'água entrando como enunciado.** O PDF foi redistribuído com um stamp (`www.acervo.top/integradora-iv …`) na margem direita da linha `Enunciado:`, e o `-layout` o entregava como primeira linha do enunciado da questão 1 — além de empurrar o `(FACIMPA)` para o meio do texto e quebrar a detecção de origem. Campo de bloco (`enunciado`, `alternativas`, `comentario`, `referencias`) agora ignora conteúdo na mesma linha do rótulo quando separado por vão de 5+ espaços, porque nesse relatório o valor sempre começa na linha seguinte. `Filtros da questão:` fica de fora da regra: lá a chave `[Semanas]` é emitida na linha do rótulo com vão largo e é valor de verdade. Nada é descartado em silêncio — vira aviso da extração.
- **`quadro` + dêixis saiu do detector de tabela.** A dêixis desambigua figura ("observe a radiografia abaixo") mas não desambigua `quadro`: em prosa médica *"Diante do quadro acima, analise as assertivas"* é o caso do paciente, e era o único "achado" de tabela da prova. Sobraram as formas em que a palavra só pode ser grade (`tabela`, `quadro 2`, `quadro comparativo`); tabela de verdade continua sendo pega pelo sinal estrutural de colunas alinhadas, que não depende de como o enunciado a chama.
- **Alternativa degenerada virou bloqueio.** Na questão 21 a alternativa C do PDF é literalmente `x` — erro de digitação da questão original da AFYA, não da extração. Alternativa com 4 caracteres ou menos agora barra a questão, porque `x` não pode entrar no acervo como alternativa. Em troca, o antigo `alternativa_curta` (limiar de 12 caracteres) deixou de existir: resposta de uma palavra é normal em prova médica (`Fimose.`, `Sífilis.`, `Baby blues.`) e gerava 8 avisos inúteis por prova. A resposta comentada revelou a alternativa perdida — discute "Hipospadia (Incorreta)", que não corresponde a nenhuma das outras três —, e a correção foi aplicada em `questoes-revisadas.json` com a evidência registrada.
- **Tabela pode chegar como imagem.** A questão 24 traz a "TABELA 38-1 — Taxas de falha dos contraceptivos" como raster, não como texto: o detector de tabela corretamente não acha nada (não há texto para alinhar) e o caminho de imagem resolve.
- **Imagem em página dividida por duas questões.** Uma questão termina no meio da página em que a seguinte começa, e o `pdfimages` não informa posição vertical, então a página sozinha não diz de quem é a figura — a tabela dos contraceptivos (página 36) era creditada à questão 24, que é dela, **e** à 25, que é sobre fases do parto, e o arquivo era extraído duas vezes. `extrair.mjs` agora detecta a ambiguidade sem ler a imagem e emite sinal explícito; `extrair-imagens.mjs` extrai cada imagem **uma vez** e desempata por OCR, comparando o texto da figura com o de cada candidata e exigindo margem (aqui: `Q24:0.36 Q25:0.04`). Sem `tesseract` o desempate não roda e a imagem sai marcada como ambígua, com nome de página, em vez de ser atribuída no chute.
- Registrado que **a força do cruzamento varia muito entre edições** e depende de como a devolutiva foi escrita: 27 gabaritos confirmados na 2025.2, 19 na 2025.1 e 12 na 2024.2, cujo comentário parafraseia as alternativas em vez de citá-las e às vezes explica o conceito sem dizer "correta"/"incorreta". Não é defeito de extração, é confirmação ausente — e o relatório continua distinguindo as duas coisas em vez de somar tudo como "verificado".
- `testar.mjs`: 64 → 71 verificações.

---

## 2026-07-31 | Docs | sem commit

**Escopo da skill de importação delimitado a TPI**

- A skill `importar-prova-scan` e o README passam a declarar que servem **só para TPI** (Teste de Progresso Institucional), o único tipo de prova do acervo que chega como PDF digitalizado. Treinos Nacionais, Simulados Processuais e Laboratório são autorais e entram direto pelo `/admin/questoes`; prova com camada de texto nas questões não precisa do pipeline (`pdftotext` resolve). A `description` da skill ganhou o "NÃO use para…" explícito, para não ser acionada em conteúdo autoral.
- Limites declarados: o pipeline foi calibrado e testado em **uma** prova (TPI 2025.1, 46 páginas de scan, 120 questões), e os limiares saíram dela — eco no OCR 0.45, cruzamento 0.6/0.34, faixa de zoom 470px. Como os scripts imprimem os números e não só o veredito, muitas flags `sem_eco_no_ocr` de uma vez indicam recalibrar o limiar, não transcrição ruim.
- Documentado o que é genérico e o que é específico do formato do relatório AFYA: a arquitetura de verificação (4 crivos, OCR como testemunha, zoom, round-trip) vale para qualquer prova fotografada, mas a classificação das seções está em três regex de `lib/pdf.mjs` — gabarito espera a tabela `001 (E)`, devolutiva espera `Nª QUESTÃO`/"Resposta comentada:", scan é página com menos de 60 caracteres alfanuméricos. Estrutura diferente faz `extrair.mjs` sair com erro em vez de adivinhar.
- Registrado o custo de rodar **sem devolutiva**: o crivo 3 desaparece (é o que confere se o gabarito aponta para a alternativa certa), o preenchimento automático de `[?]` perde a única fonte confiável, a regra "devolutiva acima da folha" fica sem efeito, e as questões entram sem `EXPLICACAO` nem `REFERENCIA`.
- Bloco de comandos do README atualizado: estava descrevendo o fluxo antigo de dois passes de IA e sem `ocr.mjs`, `zoom-lacunas.mjs` e `limpar.mjs`.

---

## 2026-07-31 | Fix + Tooling | sem commit

**Importação de prova digitalizada: lacunas automáticas, relatório de pendências e limpeza**

Fechamento do pipeline depois de importar a TPI 2025.1 inteira (120 questões) com sucesso.

- **Preenchimento automático de trecho ilegível** (`lib/lacunas.mjs`): o transcritor marca `[?]` onde a foto está ilegível, e revisar isso à mão era o gargalo — 22 questões na TPI. Agora o pipeline resolve casando o padrão da palavra danificada (`avaliaç[?]` → `^avaliac.{0,14}$`) contra a devolutiva, ancorado nas palavras vizinhas *inteiras*. Duas versões foram medidas antes de escolher: âncora de 26 caracteres exatos deu **14% e com resultados errados** (`avaliaç«ão e» especializada`), porque a borda da âncora cai no meio de uma palavra e é ali que o OCR tem ruído; casamento por palavra deu **19% com 7 de 7 corretos**. O OCR foi **descartado como fonte de preenchimento** — acertou 2 de 8, porque o ponto está ilegível na foto e o OCR erra exatamente ali (deu "nbilical" para *umbilical*, "Dk" para *DNA*). Marca isolada entre espaços é rejeitada: sem prefixo nem sufixo não há padrão, e o casamento capturava a própria palavra-âncora ("atividade física física").
- **Resolução por zoom** (`zoom-lacunas.mjs`): a causa raiz do `[?]` é resolução. A página tem ~7,7 MP e a leitura de imagem reduz para ~1,15 MP — 2,6× menos resolução linear, justo onde a letra já era ruim. Recortar faixas de 470px na largura nativa mantém 1,02 MP, então **nenhum pixel é descartado** e o trecho fica legível. 83 faixas para 29 lacunas. Bug corrigido no caminho: questão que atravessa páginas usava o percentual da primeira página nas seguintes, recortando a região de outra questão.
- **Dedução explícita e separada**: em vários casos os caracteres estão **fisicamente fora da foto** (cortados pela borda ou encadernação) e nenhum zoom recupera. O pipeline agora completa a palavra pelo fragmento visível mais contexto, mas marca `lacuna_deduzida` (média) em vez de `lacuna_preenchida` (baixa) — texto deduzido não é texto verificado. Medido contra a revisão manual do usuário: **10 idênticos, 6 diferentes**, e entre as diferenças o automático acertou 2 que passaram na revisão humana (o "I-" de uma enumeração e uma conjunção "e"). Os agentes deixaram 3 lacunas pendentes em vez de chutar (dígito de espaço intercostal coberto pela dobra, onde 2º a 5º são todos plausíveis).
- **Trava contra resolução que mexe fora da lacuna** (`validarResolucao`): confere mecanicamente que cada pedaço do texto original entre marcas reaparece na ordem, e que o crescimento é proporcional ao número de lacunas. Regra de prompt não garante isso.
- **Detecção de tabela/quadro** em `validar.mjs`: tabela transcrita achatada em texto corrido (rótulo "Tabela:/Quadro:/Gráfico:", ou densidade de `|` e ` / ` no apoio) recebe flag `tabela_complexa` e entra no relatório de pendências. O conteúdo está lá, a grade não.
- **Relatório final de trabalho manual** em `gerar.mjs`: termina imprimindo o bloco `INSERIR MANUALMENTE DEPOIS DE IMPORTAR`, questão por questão, com imagem e tabela separadas, gabarito, página do scan, caminho do recorte e um **trecho para busca** no `/admin/questoes`. O trecho vem do começo do texto de apoio, não da pergunta: pergunta de prova é genérica e se repete ("É correto o que se afirma em" aparece em várias), enquanto o começo do caso clínico é praticamente único. A pergunta completa de cada questão também vai no `PENDENCIAS.md`. É a única parte que o pipeline não resolve, então precisa ser dita explicitamente em vez de ficar só no `PENDENCIAS.md`. A skill agora obriga repassar essa lista no fechamento.
- **Limpeza** (`limpar.mjs`): remove o intermediário — páginas do scan, OCR, recortes de zoom e `revisao.html` (que fica com todas as imagens quebradas sem `paginas/`) — liberando 48,6 MB numa prova de 46 páginas, e preserva o que é registro: markdown, validação, gabarito, devolutiva, transcrição e revisão manual. `--raiz` recolhe para o diretório de trabalho os arquivos que escapam para a raiz do projeto (o PDF de entrada e o `questoes-revisadas.json` baixado pelo navegador). `--seco` mostra sem apagar, `--tudo` remove o diretório inteiro.
- `.gitignore`: `/questoes-revisadas*.json` na raiz, que era a única contaminação real da árvore — `.trabalho/` e os PDFs já estavam cobertos.
- `precisa_imagem` passou de alta para média: o texto da questão está verificado como qualquer outro, só a figura não viaja pelo markdown. Bloquear a importação por isso deixava a questão de fora em vez de entrar sem a imagem, e o `PENDENCIAS.md` já garante que não seja esquecida.

---

## 2026-07-31 | Fix + Tooling | sem commit

**Importação de prova digitalizada: correção da resolução de gabarito e redesenho de custo**

Rodar o pipeline de verdade na TPI 2025.1 (46 páginas, 120 questões) expôs um bug de correção e um problema de custo. Os dois estão corrigidos.

- **Bug: a regra "devolutiva acima da folha" trocava gabarito errado** (`lib/gabarito.mjs`). Duas causas, ambas encontradas por dados reais:
  - *Letra tinha prioridade sobre texto.* Na Q93 a devolutiva diz "letra A, por Incontinência urinária de esforço" — mas "de esforço" é a alternativa **B**, a mesma da folha. A letra citada pelo comentarista está errada e o texto está certo. Agora o **texto ganha da letra**: é imune a alternativa transcrita fora de ordem, enquanto a letra depende de uma ordem que quem comentou pode ter errado. Quando os dois discordam, vale o texto e a questão recebe flag alta `devolutiva_inconsistente`.
  - *A janela da afirmação atravessava para os distratores.* Na Q11 a janela de 260 chars capturou "…fertilidade. ALTERNATIVA: Embolização das artérias uterinas. **Incorreta**: …" e trocou o gabarito para uma alternativa explicitamente marcada como incorreta. Agora a janela é recortada no primeiro marcador de distrator (`ALTERNATIVA:`, `Incorreta`, `Errada`, `Distratores`, `Justificativa`, `Comentários:`).
  - Resultado: de 2 trocas espúrias para **zero**. Os dois casos entraram como teste de regressão (43 verificações em `testar.mjs`).
- **Custo: ~80% dos tokens era overhead de subagente, não trabalho.** Medido: ~26k tokens por página, dos quais só ~5k são conteúdo (prompt 2k + imagem 1,5k + JSON 1,2k); o resto é system prompt e schema de ferramentas do agente `general-purpose`, reenviados a cada turno. Dois passes das 46 páginas custaram ~2,4M. Quatro mudanças, sem tocar nos crivos:
  - Novo agent type `transcritor` (`.claude/agents/transcritor.md`) com apenas Read+Write e modelo sonnet — a tese do pipeline é que a garantia vem dos crivos mecânicos, não da esperteza do transcritor.
  - Lotes de 5–6 páginas por agente em vez de uma página por agente: o overhead é pago por agente, então 8 agentes fazem o trabalho de 46.
  - Prompt de transcrição colado inline no despacho, em vez de cada agente ler o arquivo (economiza um turno de contexto cheio por agente).
  - **Segundo passe de IA substituído por OCR** (`ocr.mjs`, tesseract): custa zero e é melhor ciência — dois passes do mesmo modelo erram de forma correlacionada, enquanto um motor OCR clássico erra de forma completamente diferente de um LLM (confunde glifo, não alucina frase plausível). Pré-processa com escala de cinza, autocontraste e upscale das páginas de baixa resolução. Estimativa do redesenho: ~300k contra ~2,4M.
- **Novo crivo 2b em `validar.mjs`**: cobertura contra o OCR da página. Não é diff estrito (foto torta destrói o layout), é eco — cada trecho transcrito tem que aparecer no OCR da mesma página, medido por `similaridadeVocabulario`, que é robusta a ruído de glifo. Pega alucinação e troca de palavra; não pega alternativa fora de ordem. Página com menos de 200 caracteres reconhecidos é descartada como testemunha em vez de contar como verificada.
- **Modo de um passe** (`--um-passe`, ou automático quando `passe2/` está vazio): permite validar e gerar markdown sem pagar o segundo passe, com a falta de consenso graduada pelas outras testemunhas — `sem_segundo_passe_ia` (baixa, devolutiva + OCR confirmam), `sem_consenso_mas_ocr` / `sem_consenso_mas_cruzada` (média, uma testemunha só) e `sem_consenso` (alta, nenhuma). O relatório lista quais páginas ainda precisam de testemunha, para gastar só onde falta.
- Estado da TPI 2025.1: passe 1 completo, 120 questões, numeração sem lacuna; 36 sem nenhum problema além da falta do segundo passe; 20 com trecho ilegível marcado `[?]` (nessas o segundo passe não ajuda — o scan é ilegível ali, só olho humano resolve), 4 precisam de figura, 2 com devolutiva contraditória (Q11, Q93).

---

## 2026-07-30 | Tooling | sem commit

**Pipeline de importação de provas digitalizadas com verificação cruzada**

- Novo pipeline em `scripts/importar-prova-scan/` + skill `importar-prova-scan`, para PDFs de prova que são foto da prova de um aluno — o caso em que pedir a transcrição direto para uma IA no `/admin/importar` produz texto quebrado, alternativas não confiáveis e gabarito errado. A garantia não vem de a IA acertar: vem de cada campo ser conferido contra uma segunda fonte independente do mesmo PDF.
- **Descoberta que muda a abordagem**: esse formato de PDF não é todo imagem. Na TPI 2025.1, 99 das 145 páginas têm camada de texto — páginas 1–46 são scan, 47–48 são a folha de gabarito e 49–145 a devolutiva comentada. Gabarito (120 letras), explicação, distratores e referências saem por regex, com fidelidade absoluta; só enunciado e alternativas passam por IA. `extrair.mjs` classifica as seções e falha com exit 1 se alguma página com texto não se encaixar.
- **Marcação à mão é veneno**: o scan traz as respostas do aluno (setas, círculos, X) e elas erram — na questão 3 o aluno circulou "Leucemia Mieloide Aguda" e o gabarito oficial é "Leucemia Linfoide Aguda". `PROMPT-TRANSCRICAO.md` proíbe transcrever qualquer manuscrito, e `carregarPasse()` rejeita arquivo de transcrição que traga campo de gabarito. O gabarito só existe em `gabarito.json`.
- **Quatro crivos em `validar.mjs`** (tudo determinístico): estrutura (5 alternativas a–e, gabarito aponta para alternativa existente), consenso entre dois passes independentes de transcrição com diff palavra a palavra, cruzamento contra a devolutiva oficial, e integridade (`[?]`, `�`, parênteses desbalanceados, truncamento, palavra colada). O crivo de consenso pega erro que um passe cometeu e o outro não; o de cruzamento pega erro que os dois cometeram igual (falha correlacionada do mesmo modelo) — testado injetando os dois tipos.
- **Cruzamento por bigrama, não por saco de palavras**: alternativas de prova médica diferem por uma palavra, então containment de unigramas dá 1.0 para todas e não distingue nada. Duas métricas com papéis distintos: `similaridade` (bigrama) decide *qual* alternativa a devolutiva descreve; `similaridadeVocabulario` (unigrama em janela deslizante) decide se o texto *existe*, robusta a reescrita, e é a rede contra corrupção de OCR.
- **A força do cruzamento varia e o relatório declara**: nível forte (a devolutiva nomeia a letra), média (transcreve a resposta correta — 32/120 nesta prova) ou presença (só confere que a alternativa existe no texto oficial). Nível presença pega OCR corrompido mas não pega troca de ordem das alternativas, porque só 7 das 120 questões têm seção `Distratores:` separada — no resto a devolutiva comenta todas as alternativas no mesmo bloco. `relatorio-validacao.md` traz a distribuição para não confundir "sem flag" com "verificado a fundo".
- **Regra de negócio — devolutiva acima da folha** (`lib/gabarito.mjs`): entre as duas fontes oficiais do PDF, a devolutiva comentada vale mais que a folha de gabarito seca. Onde discordam, a troca é automática e apenas registrada (flag `gabarito_ajustado_pela_devolutiva`, severidade média — não bloqueia). Três caminhos em ordem de força: `devolutiva_letra` (a devolutiva nomeia a letra; não depende do scan), `devolutiva_texto` (a devolutiva transcreve a resposta certa e vale a alternativa cujo **texto** casa com ela — decidir por texto e não por letra torna a resolução imune a alternativa transcrita fora de ordem) e `folha`. O caminho por texto exige margem sobre a segunda colocada: empate entre alternativas parecidas cai de volta na folha e deixa o crivo 3 sinalizar. `validacao.json` guarda `letra_oficial` (em uso), `letra_folha` e `gabarito_origem`; `relatorio-validacao.md` lista as trocas.
- **Achado no PDF de origem**: a questão 93 se contradiz — a folha de gabarito diz **B** e a devolutiva diz "A resposta correta seria letra A". Pela regra acima, vale **A**.
- **Bug corrigido no parser do `/admin/importar`** (`parseQuestaoBloco()` em `admin-importar.component.ts`): os campos eram detectados por prefixo de linha *case-insensitive* em qualquer posição do bloco, e conteúdo de prova tem linhas assim. Uma legenda `Fonte: Federação Internacional...` no texto de apoio era consumida como o campo `FONTE` e **desaparecia** do enunciado; uma linha `Gabarito: A alternativa correta...` na explicação casava com `/^GABARITO:\s*([A-Ea-e])/i` e **invertia o gabarito** para A. Silencioso nos dois casos — a questão entrava mutilada sem nenhum erro de validação. Duas regras novas desambiguam rótulo de conteúdo: (1) **primeira ocorrência ganha** em campo de valor único, já que o template emite todos antes de `EXPLICACAO`, então repetição depois é conteúdo; (2) dentro de seção de texto livre (`ENUNCIADO`, `ENUNCIADO_APOIO`, `EXPLICACAO`, `RESPOSTA_MODELO`) o rótulo só vale na **forma canônica em maiúsculas** — o template sempre usa maiúscula, prosa de prova não. Cabeçalhos de seção (palavra isolada) seguem tolerantes a caixa. Efeito colateral aceito: markdown com rótulo em minúsculas dentro de texto livre passa a ser lido como conteúdo, o que aparece como erro de validação visível em vez de corrupção silenciosa. 4 casos novos em `admin-importar.parser.spec.ts` (11 no arquivo, 747 na suíte, tudo verde).
- `gerar.mjs` também blinda do lado da geração, defesa em profundidade para markdown consumido por versões antigas do parser: gruda a linha suspeita na anterior (texto preservado, só a quebra de linha muda) e, quando o rótulo cai na primeira linha de um campo — onde não há para onde grudar, já que o parser dá `trim()` antes de testar —, exclui a questão em vez de emiti-la quebrada.
- `verificar-roundtrip.mjs` transpila `admin-importar.component.ts` e roda o `parseBlocos()` de verdade contra o markdown gerado, conferindo campo por campo que nada se perdeu nem mudou. Etapa obrigatória antes de colar no admin.
- `revisao.mjs` gera `revisao.html` auto-contido: scan da página à esquerda posicionado na questão, transcrição editável à direita, flags do validador e o passe 2 para comparar; autossalva em localStorage e baixa `questoes-revisadas.json`. Correções vão nesse arquivo, nunca editando `validacao.json` — `gerar.mjs` mescla campo a campo, então a revisão sobrevive a um novo `validar.mjs`.
- `recortar.mjs` recorta as figuras embutidas (ECG, cardiotocografia) a partir da banda vertical estimada na transcrição; o markdown do admin não carrega imagem, então essas questões entram sem figura e ficam listadas em `PENDENCIAS.md` para anexar em `/admin/questoes`. `testar.mjs` cobre discriminação do cruzamento, costura de questão partida entre páginas e desdobramento do texto do PDF (27 verificações).
- `.trabalho/` e PDFs na raiz entraram no `.gitignore`: contêm material de prova e fotos com dados de aluno.
- `CLAUDE.MD`: removida a regra que proibia reproduzir questões reais da Afya e afirmava conteúdo 100% autoral (regra de negócio mudou). Mantida a proibição de afirmar parceria/vínculo oficial.

---

## 2026-07-30 | Feature | sem commit

**Campanhas de e-mail personalizadas via Resend**

- Migration `20260730120000_campanhas_email_resend.sql`: novas colunas em `profiles` (`email_marketing_optout`, `email_marketing_optout_em`, `email_token` uuid único para o link de descadastro), tabelas `email_campanha` (histórico do disparo) e `email_campanha_destinatario` (log por e-mail, com `resend_id`, UNIQUE `(campanha_id, email)` — base da idempotência e da retomada). RLS: leitura só para admin, escrita só via service role.
- Segmentação definida em SQL na função `email_publico_alvo(segmento)` (grant só para `service_role`), com os segmentos `sem_assinatura_ativa`, `nunca_assinou`, `ex_assinantes` e `todos`. Todos excluem admins, banidos, quem pediu descadastro e contas com e-mail não confirmado. `admin_contar_publico_email` dá a prévia no admin pela mesma função, então a contagem exibida é exatamente o público do disparo.
- Envelope da marca aplicado no envio (`envelopeCampanha` em `_shared/campanha-email.ts`): header em gradiente com a logo branca, card branco de 560px sobre fundo cinza e rodapé com o link de descadastro — o mesmo desenho de `supabase/email-templates/{confirm-signup,reset-password}.html`, em `<table>`/style inline e com fallback VML do gradiente para o Outlook. O campo do admin passa a ser o **conteúdo do card**, não o e-mail inteiro: não há como quebrar o layout editando o corpo, e mudar o visual de todas as campanhas é mexer numa função. O rodapé do envelope já traz `{{link_descadastro}}`, então `garantirRodapeDescadastro` fica como invariante (nunca tem o que anexar).
- Prévia do e-mail na própria tela: modo `previa` da edge function renderiza pelo mesmo `montarEmail()` do disparo (tokens substituídos, rodapé de descadastro anexado) e devolve o HTML, sem tocar no Resend nem na base — funciona antes do domínio estar verificado e sem `RESEND_API_KEY`. O frontend não remonta nada, então o preview não divirge do envio; o corpo aparece num `<iframe sandbox>` (sem `allow-scripts`/`allow-same-origin`) com largura alternável entre 640 px e 375 px, atualizando ~0,7s depois da última tecla.
- Nova edge function `enviar-campanha-email` (admin-only) com três modos de envio: `teste` (uma cópia para o próprio admin, sem registrar campanha), `enviar` (materializa a lista, cria a campanha e dispara em lotes de 100 pelo `/emails/batch` do Resend, com 600ms entre lotes e retry em 429/5xx) e `retomar` (reenvia só o que ficou `pendente`). A function encerra sozinha aos ~100s marcando a campanha como `parcial`, em vez de ser derrubada no meio de um lote.
- Personalização por template: `{{primeiro_nome}}`, `{{nome}}`, `{{email}}` e `{{link_descadastro}}`. Valores vindos do banco são escapados no corpo HTML (e não no assunto). Helpers puros em `_shared/campanha-email.ts` com testes em `_shared/campanha-email.test.ts`.
- Opt-out: header `List-Unsubscribe` em todo envio (sem `List-Unsubscribe-Post`: declarar o um-clique da RFC 8058 exigiria uma URL que processa POST, e a nossa é uma página do SPA — um POST devolve 200 sem gravar, o provedor avisaria a pessoa que ela saiu e ela receberia a campanha seguinte), página pública de descadastro, nova RPC pública `descadastrar_email_marketing(token)` e nova rota pública `/descadastrar` (`DescadastrarComponent`). O opt-out é reconferido no envio, então quem se descadastra antes da retomada não recebe.
- Nova tela `/admin/campanhas` (`AdminCampanhasComponent`, menu Comunicação): editor de assunto/HTML, seletor de público com contagem ao vivo, envio de teste, confirmação explícita antes do disparo e histórico com status e botão "Retomar".
- Modal "Destinatários" no histórico (migration `20260730200000`): lista por destinatário (e-mail, nome, status, quando, erro do Resend) com filtros por status e paginação de 200. Vem da RPC `admin_listar_destinatarios_campanha` (`SECURITY DEFINER`, `is_admin()` dentro), porque as tabelas não têm grant para `authenticated`. Ordena problema primeiro (falhou → pendente → cancelado → enviado), devolve o `total` do filtro via `count(*) OVER ()` para paginar sem segunda consulta, e a lista é descartada ao fechar o modal.
- "Retomar" passou a reprocessar os destinatários `falhou`, não só os `pendente`: sem isso, estourar a cota do Resend marcava as linhas como `falhou` e elas nunca eram tentadas de novo. `enviado` continua imune (é a garantia de não duplicar entrega). Junto, o status da campanha passou a ser derivado dos **totais do log** e não dos contadores da rodada — antes, retomar uma campanha em que nada saiu fechava ela como `enviada` com zero enviados, apagava o erro, preenchia `concluida_em` e bloqueava retomadas futuras. Novas regras: sobrou pendente → `parcial`; só falhas → `falhou`; parte entregue e parte falhou → `parcial`. E `email_campanha.erro` agora guarda a resposta literal do Resend (antes ficava `null` quando tudo falhava, deixando o admin sem motivo no histórico).
- Migration `20260730180000_campanhas_email_grants.sql`: `GRANT SELECT, INSERT, UPDATE` em `email_campanha` e `email_campanha_destinatario` para `service_role`, e `REVOKE ALL` das mesmas tabelas para `anon`/`authenticated` — em produção o default privileges ainda concede `arwdDxtm`, então as tabelas nasceriam com escrita para o cliente, seguradas só pela RLS. O admin lê pelas RPCs `SECURITY DEFINER`, então tirar o SELECT direto não afeta a tela. A migration original esqueceu, e como o `ALTER DEFAULT PRIVILEGES` do schema `public` deste projeto não dá mais DML por padrão (sobrou só `Dxtm`), o disparo morria em `permission denied for table email_campanha` e a tela mostrava "falha ao registrar a campanha" — com o agravante de o **Enviar teste funcionar**, porque ele não toca nessas tabelas. Sem `DELETE`: a function nunca apaga histórico. Nada para `authenticated`, que lê pelas RPCs `SECURITY DEFINER`.
- Secrets novos das edge functions: `RESEND_API_KEY` e `RESEND_FROM` (reusa `APP_URL` para montar o link de descadastro). `EMAIL_ASSETS_URL` é opcional e só faz sentido em desenvolvimento: define o host da logo do envelope, porque o proxy de imagem do Gmail/Outlook não alcança o `localhost` da `APP_URL` e a logo chegaria quebrada — enquanto o link de descadastro precisa continuar local para ser clicável.

---

## 2026-07-23 | Fix | sem commit

**Filtro de matéria em Treinos Nacionais respeita o período da matéria**

- O filtro "Matéria" (`ProvasAfyaComponent`) passava só `disciplina_id`. Como uma matéria pertence a um único período, o filtro agora também amarra o período: envia o período da(s) matéria(s) selecionada(s) (interseção com o filtro de período manual, quando houver). Assim, uma prova com `disciplina_id` de período divergente do seu `periodo` (dado inconsistente) deixa de vazar — ex: filtrar "4º período" e aparecer prova do 1º.
- Causa-raiz no admin (`AdminProvasComponent`): trocar o período da prova não limpava a matéria já selecionada, salvando `disciplina_id` de outro período. Novo `onPeriodoFormChange` zera a matéria quando ela não pertence ao novo período.
- Migration `20260723120000_limpar_disciplina_id_periodo_divergente.sql`: zera `prova.disciplina_id` nas provas cujo vínculo aponta para disciplina de período diferente do `prova.periodo`, limpando os dados já inconsistentes.

---

## 2026-07-22 | Feature | sem commit

**Recurso e anulação de questões**

- Migration `20260722150000_questao_recurso_e_anulacao.sql`: novas colunas `questao.recurso_texto` (texto do recurso da faculdade), `questao.anulada` (anulação global do admin) e `tentativa_resposta.anulada_usuario` (anulação individual do aluno). Grant de `SELECT (recurso_texto, anulada)` para `authenticated` e índice parcial em `anulada`.
- Nova RPC `anular_questao_usuario(tentativa, questao, anular)`: aluno anula/desanula a questão numa tentativa ativa. Bloqueia (server-side) questões com recurso cadastrado ou já anuladas pelo admin — só questões "limpas" podem ser anuladas pelo aluno.
- Métricas passam a excluir questões anuladas (admin ou aluno) pelo predicado `(questao.anulada OR tentativa_resposta.anulada_usuario)`, redefinindo `finalizar_tentativa`, `consolidar_pontos_tentativa` (nota/`total_pontuaveis`), `montar_resultado_tentativa` (distribuição por tema + expõe `recurso_texto`/`anulada`/`anulada_usuario`), `get_historico_kpis` e `get_desempenho_por_tema`. `iniciar_tentativa`, `retomar_tentativa`, `get_revisao_prova` e `gerar_simulado_personalizado` passam a devolver `recurso_texto`/`anulada` nas questões. Notas já consolidadas não são recalculadas retroativamente.
- Novo componente compartilhado `QuestaoRecursoComponent` (com story e testes): faixa no topo da questão que mostra o banner de anulação (admin/aluno), o botão "Ver recurso" (texto expansível) e o botão discreto de "Anular questão" / "Desfazer". Integrado ao `QuestaoCardComponent` (novos inputs `anuladaUsuario`/`podeAnular`/`anulandoQuestao` e output `toggleAnular`), portanto aparece em execução, revisão e preview do admin. Ícones da lucide (`Scale`, `Ban`, `Info`, `FileText`, `Undo2`).
- Execução do simulado (`TentativaExecComponent`): botão de anular por questão (só nas sem recurso e não anuladas pelo admin), estado otimista com rollback, e questões anuladas deixam de ser contadas como "sem resposta" no aviso de finalização. `TentativaService.anularQuestao`.
- Revisão (`ProvaVisualizarComponent`) e resultado (`ResultadoSummaryComponent`) exibem a anulação em modo leitura; o resumo do resultado sinaliza quantas questões anuladas ficaram fora da nota.
- Admin de Questões: seção "Recurso e anulação" no criar/editar (textarea + checkbox de anular), badges "anulada"/"recurso" na listagem, e linhas + bloco de texto do recurso na visualização.

---

## 2026-07-22 | Feature | sem commit

**Filtro por matéria (hierárquico por período) em Treinos Nacionais**

- `UiMultiselectComponent`/`SelectOption` ganham suporte a agrupamento: campo opcional `group` nas opções — itens consecutivos com o mesmo `group` ficam sob um cabeçalho comum no dropdown (novo `.ui-select__group-label`). Retrocompatível: sem `group`, o comportamento é o mesmo de antes (lista plana). Nova story `ComGrupos`.
- Novo filtro "Matéria" em Treinos Nacionais (`ProvasAfyaComponent`), ao lado de Subtipo/Período: lista as disciplinas ativas agrupadas por período ("1º período", "2º período", ...) via `ProvaService.listarDisciplinas()` (novo método + model `Disciplina`). Seleção filtra `prova.disciplina_id` (`ListarProvasParams.disciplinaIds`) direto na query.

---

## 2026-07-22 | Feature | sem commit

**Backfill do vínculo prova → matéria: período 2**

- Migration `20260722140000_prova_disciplina_id_backfill_periodo2.sql`: agora que as matérias do período 2 (HAM II, IESC II, MCM II, SOI II) foram cadastradas, as 32 provas não-integradoras do período foram vinculadas à matéria correspondente por correspondência de nome, mesmo critério do período 1. As 5 integradoras do período seguem sem vínculo.

---

## 2026-07-22 | Feature | sem commit

**Vínculo prova → matéria (disciplina) + backfill do período 1**

- Nova coluna `prova.disciplina_id` (FK para `disciplina`, `ON DELETE SET NULL`, índice) — migration `20260722120000_prova_disciplina_id.sql`. Opcional: provas sem matéria única (ex.: integradoras) ficam com `disciplina_id = NULL`.
- Admin de Provas ganha select "Matéria" no formulário de detalhes (opções filtradas pelo período selecionado) e nova coluna "Matéria" na listagem. `admin_criar_prova_com_questoes` passa a gravar `disciplina_id` da prova.
- Backfill (produção): 38 provas do período 1 vinculadas à matéria correspondente por correspondência de nome (`N1/N2 <SIGLA> <ano.sem>` → sigla da disciplina), excluindo as 7 integradoras do período (ficam sem vínculo, como esperado). Períodos 2+ ainda não têm matérias cadastradas — backfill fica pendente até lá.

---

## 2026-07-20 | Feature | sem commit

**Resumos APG (materiais): scroll na lista, botão de voltar e filtro por nome**

- Tela de categoria de materiais (`MaterialCategoriaComponent`, ex. `/dashboard/materiais/resumos-apg`): a lista de arquivos ganha scroll próprio (`max-h-[70vh] overflow-y-auto`, `sticky top-4` no desktop) — antes a lista crescia sem limite e rolava a página inteira, deixando o visualizador do PDF fora de vista com muitos arquivos.
- Novo botão "Voltar aos materiais" no topo (navega para `/dashboard/materiais`) — antes só havia o breadcrumb como retorno.
- Novo campo de busca por nome (filtro client-side case-insensitive sobre `titulo` via `computed` `arquivosFiltrados`), com ícone de lupa, contador refletindo o filtro e estado vazio ("Nenhum arquivo encontrado."). Sem `FormsModule` — evento `(input)` + signal `termoBusca`.
- E2E: `materiais.spec.ts` (projeto `mocked`) cobre lista/contador, overflow da lista, retorno pelo botão e filtro (incluindo estado vazio).

---

## 2026-07-17 | Tweak | sem commit

**Alternativa E opcional nas questões fechadas**

- No cadastro/edição de questões (admin), múltipla escolha passa a exigir apenas A–D; a E é opcional. Validação em `salvar()` troca o antigo "mínimo 2 alternativas" por "A, B, C, D obrigatórias" (V/F segue com mínimo 2). Alternativa em branco (sem texto nem imagem) continua sendo descartada no save.
- Como as alternativas são linhas da tabela `alternativa` e o `QuestaoCardComponent` itera só as gravadas, uma E vazia nunca é persistida e o aluno vê apenas A–D — sem mudança de schema/RPC. Hint e placeholder do formulário atualizados para sinalizar a E como opcional.

---

## 2026-07-17 | Feature | 1b3f633

**Plano Essencial (tier barato: só treinos nacionais) + pricing 2 tiers com toggle mensal/semestral**

- Novos planos `essencial-mensal` (R$29,90) e `essencial-semestral` (R$119,40 à vista, "R$19,90/mês"); planos atuais renomeados para "Avançado Mensal/Semestral". Coluna `plano.tier` + funções `assinatura_tier()`/`tem_acesso_avancado()` (cortesia/admin contam como avançado). Migrations `20260717140000/141000/142000` + reparo `20260717125900` (`notificar_nova_assinatura` só existia em prod).
- Gates server-side: RLS de flashcards/materiais (e storage) exige tier avançado; RPCs de simulado personalizado/impressão bloqueiam essencial (`tier_upgrade_required`, P0015); `iniciar_tentativa` bloqueia provas não nacionais. Edge functions/Mercado Pago sem mudanças (preço lido do banco).
- Página `/planos` e landing redesenhadas: 2 cards (Essencial | Avançado "Recomendado") × toggle mensal/semestral (semestral default, novo `UiSegmentedToggleComponent` com story), JSON-LD e FAQ atualizados.
- Testes: 680 unit verdes, e2e `tier-essencial.spec.ts` (+ fixtures de plano com tier), 160 testes deno inalterados. Review aplicada (fix do cache de tier pós-checkout).

Detalhes da integração frontend↔backend:

- `Plano`/`AssinaturaPlano` ganham `tier` (`'essencial' | 'avancado'`); `PlanosComponent` passa a carregar os 4 planos reais via `listarPlanos()` (mock local removido).
- `SubscriptionService.tierAtivoServidor()`: RPC `assinatura_tier()` com o mesmo cache/dedup/TTL (5 min) de `temAssinaturaAtivaServidor()`, invalidado nos mesmos pontos (`invalidarAcesso()`); computed `tier` (uso de UI, ex. sidebar) deriva da assinatura já carregada — decisões de acesso continuam sempre no servidor.
- Novo guard `tierAvancadoGuard` (+ `lazyTierAvancadoGuard`): bloqueia Materiais, Flashcards, "Montar simulado" e a impressão do simulado montado para tier essencial, redirecionando a `/planos`. A impressão de prova por id fica fora do guard estático (nacional é liberada ao essencial) — a checagem condicional acontece na RPC (`get_simulado_impressao`, P0015).
- Sidebar (`DashboardComponent`) esconde Materiais/Flashcards para essencial (tier buscado sob demanda no init do dashboard, sem round-trip serial no boot); enquanto desconhecido, mostra o menu completo. Card "Montar simulado" na home de provas ganha variante bloqueada (esmaecida, cadeado, CTA "Fazer upgrade") em vez de sumir.
- P0015 (`tier_upgrade_required`) tratado nos pontos que podem recebê-lo — `iniciar_tentativa`, `gerar_simulado_personalizado`, `gerar_simulado_impressao`, `get_simulado_impressao` — com toast/upsell + redirect a `/planos` (novo util `tier-error.util.ts`).
- `MinhaAssinaturaComponent`: texto fixo "mensal libera 1 mês / semestral 6 meses" generalizado para o período real do plano contratado (`periodoAcessoTexto()`).

---

## 2026-07-12 | Fix | sem commit

**Flashcards: correções de segurança e UX da revisão de código**

- Migration `20260712150000_flashcards_fixes_revisao.sql`:
  - `flashcards_toggle_like` agora exige usuário não banido e assinatura ativa (P0009/P0011) — antes furava ban e paywall via chamada direta ao RPC.
  - URLs de imagem de card validadas server-side (novo helper `flashcards_imagem_url_valida`, erro P0014): host Supabase + pasta própria (`user/{uid}/`) para usuários — bloqueia imagem externa (tracking pixel/conteúdo sem moderação).
  - Decks oficiais ganham estado de rascunho: policy de SELECT passa a exigir `publico=true` também para oficiais; admin publica via checkbox "Publicado" no editor (coluna na tabela). Seed atualizado (`publico=true` nos oficiais).
  - Novo RPC atômico `flashcards_admin_salvar_deck_oficial` (create/update numa transação) substitui o fluxo update+delete+insert do frontend que podia deixar o deck oficial vazio em falha parcial.
- Editor de deck (aluno): card com imagem mas sem frente/verso preenchidos não é mais descartado em silêncio — o save bloqueia apontando o card incompleto.
- Execução: a sessão só finaliza quando TODOS os cards foram respondidos (pular com "Próximo" não encerra mais com resumo parcial; ao responder, avança para o próximo card sem resposta); tela de erro não fica mais "presa" ao navegar para outro deck após uma falha de carregamento.
- Feed: falha ao trocar a ordenação não deixa mais o signal `feedOrdenacao` inconsistente com a lista carregada (rollback); removido signal morto `_feedOffset`.
- Limpeza de imagens órfãs no storage: ao salvar/excluir deck (aluno e admin), os services comparam as URLs de imagem antes/depois e removem do bucket as que deixaram de ser referenciadas (Storage API, best-effort — novo util `storage-imagens.util.ts`, também reutilizado pelo `image-upload`). Trigger SQL foi descartado: o Supabase bloqueia DELETE direto em `storage.objects` (deixaria o blob órfão no S3).

---

## 2026-07-10 | Tweak | sem commit

**Flashcards: deck-cards com altura padronizada**

- Os cards de deck (sugestões, abas Oficiais/Meus/Comunidade) agora têm a mesma altura independentemente do conteúdo: título em 1 linha e descrição em até 2 linhas, truncados com reticências; espaço da descrição/autor sempre reservado; rodapé alinhado à base. Decks oficiais mostram "deck oficial · há X" quando o autor é exibido.

---

## 2026-07-10 | Tweak | 6a3ab68

**Flashcards: conclusão com sugestões, like no próprio deck e fixes**

- Tela de conclusão: emoji substituído por ícone da biblioteca (PartyPopper/lucide) em círculo com gradiente da marca; nova seção "Continue estudando" sugere até 3 outros decks (oficiais + comunidade, excluindo o atual) com navegação direta — a rota de estudo agora observa o `paramMap` e reinicia a sessão ao trocar de deck.
- Curtir o próprio deck: migration `20260712100000_flashcards_curtir_proprio_deck.sql` recria `flashcards_toggle_like` sem o bloqueio de dono (antigo P0013); botão de curtir também na aba "Meus decks" (decks públicos) ao lado de "ver curtidas"; `listarMeusDecks` resolve `curtido_por_mim` via embed de `flashcard_deck_likes`; smoke test atualizado.
- Fix: no carrossel do editor, a imagem enviada num card "vazava" para o card recém-criado — o `app-image-upload` agora descarta o estado local quando o pai troca a `currentUrl` (componente reutilizado entre cards), com spec de regressão.

---

## 2026-07-10 | Tweak | sem commit

**Flashcards: refinos de UX na execução e no editor + fix do modal de curtidas**

- Execução: botão "Voltar", contadores ao vivo de acertos × erros (com animação de pop, sem persistência), barra de progresso, card muito maior centralizado no espaço disponível e visual lúdico — frente com gradiente da marca (azul→roxo), verso em teal→azul, selos "Pergunta"/"Resposta", texto escala conforme o tamanho do conteúdo, animações de entrada/flip.
- Editor: cards em carrossel (um por vez, com navegação e contador "Card X de Y"), checkbox "Tornar este deck público" com o texto na mesma linha, ações por ícone com tooltip (trocar posição, remover), botão de adicionar vira ícone "+" à esquerda e Salvar/Cancelar alinhados à direita.
- Fix: modal "Quem curtiu" ficava preso em "Carregando…" — a carga inicial lia o input `deckId` no construtor, antes de ele estar disponível (NG0950); movida para `ngOnInit`, com spec de regressão.

---

## 2026-07-10 | Feature | 767238c

**Módulo de Flashcards**

- Novo módulo em `/dashboard/flashcards`: decks oficiais (admin), decks da comunidade (públicos, com likes e feed ordenável por recentes/mais curtidos) e decks próprios do aluno (editor com cards frente/verso e imagens opcionais).
- Execução do deck com flip de card, marcação de acerto/erro e percentual final.
- Backend: migration `20260711120000_flashcards.sql` — tabelas `flashcard_decks`, `flashcard_cards`, `flashcard_deck_likes`; escrita de usuário só via RPCs `SECURITY DEFINER` (`flashcards_criar_deck/atualizar_deck/excluir_deck/toggle_like`, `flashcards_feed`, `flashcards_listar_likes_deck`, `admin_get_flashcards_stats`); limites (200 cards/deck, 50 decks/usuário) e filtro de linguagem; bucket `flashcard-imagens` (2 MB).
- Admin: `/admin/flashcards` com stats e CRUD de decks oficiais.
- Testes: smoke test SQL (`supabase/tests/flashcards_smoke_test.sql`), specs unitários dos componentes/serviço e E2E Playwright (`flashcards.spec.ts`).

---

## 2026-07-09 | Fix | sem commit

**Criação atômica de provas no admin**

- A nova prova, as questões importadas e os vínculos com questões existentes permanecem em rascunho até a confirmação final em `Salvar prova`.
- Nova RPC `admin_criar_prova_com_questoes` persiste toda a criação em uma única transação; uma falha não deixa provas, questões, alternativas, temas ou vínculos parciais no banco.
- O fluxo agora mostra uma etapa de revisão antes da gravação definitiva.

---

## 2026-07-09 | Feature | d0a112b

**Checkout embutido (Mercado Pago Payment Brick + Checkout API) — go-live F7**

- O pagamento agora acontece dentro da plataforma (`/checkout/:plano` e `/checkout/status/:intencaoId`), substituindo o redirect ao Mercado Pago para compras novas: cartão em até 6x (semestral), assinatura mensal via preapproval com card token, Pix (QR + copia-e-cola, 30min) e boleto, com 3DS embutido e mensagens específicas por recusa.
- Backend: migration aditiva `pagamento_intencao` + colunas em `pagamento` (aplicada no prod como `20260710000113`); edges novas `mp-processar-pagamento`, `mp-processar-assinatura`, `mp-consultar-pagamento`; `mp-webhook` e `mp-gerenciar-assinatura` atualizados (F6/F6-b: acesso provisório do mensal, regras de `paused`, "uma assinatura viva só" — cancela preapproval órfão ao conceder acesso único, ação `trocar_cartao`).
- Fluxo legado (redirect) permanece deployado durante a janela de observação; rollback = reverter só o frontend. Detalhes e ADR-030 em `docs/architecture.md`; histórico completo em `docs/HANDOFF-CHECKOUT-EMBUTIDO.md`.

---

## 2026-07-09 | Fix | sem commit

**Impersonação: voltar para a conta de admin sem deslogar**

- Fix: ao entrar como um usuário pela tela de admin e clicar em "voltar" no banner de impersonação, o admin era completamente deslogado do app (a sessão só era encerrada e caía no login), porque nenhum token do admin era guardado. Agora os tokens da sessão do admin são mantidos **apenas em memória** durante a impersonação (nunca em storage, que é exfiltrável por XSS) e `voltarParaAdmin` restaura essa sessão via `setSession`, retornando direto para `/admin/usuarios`.
- Se os tokens não estiverem em memória (ex.: reload da página durante a impersonação) ou a sessão do admin tiver expirado, mantém-se o comportamento seguro anterior: encerra a sessão e envia para o login.

---

## 2026-07-08 | Feature | 9609153

**Admin: métricas individuais por usuário**

- Nova tela `/admin/usuarios/:id/metricas` (também acessível por `/admin/usuarios/metricas` e pelo botão "Ver métricas" na listagem de usuários): busca de usuário por nome/e-mail e visão completa das métricas dele com filtro de período (7/30/90 dias ou intervalo personalizado).
- Métricas exibidas: tentativas (total, finalizadas, em andamento, acertos, nota média, tempo de estudo, distribuição por modo e formato de prova), gamificação (XP no período, XP total, nível, streak atual/recorde, freezes), atividade diária (gráficos de tentativas/dia e XP/dia) e último login.
- Assinatura em detalhe: status, plano e periodicidade (mensal/anual), valor, próxima cobrança/acesso até quando, cortesia e flag "renovação cancelada" (cancelou mas segue na carência), além do histórico completo de assinaturas e dos pagamentos do período.
- Backend: RPC única `admin_get_metricas_usuario(p_user_id, p_desde, p_ate)` `SECURITY DEFINER` com checagem `is_admin()` e `REVOKE` de `PUBLIC`/`anon` — nenhuma policy nova foi aberta nas tabelas sensíveis; período das séries limitado a 366 dias; novo índice `tentativa (user_id, iniciada_em)`. Migration em `supabase/migrations/20260708120000_admin_metricas_usuario.sql`.
- Novos componentes shared (com Storybook e specs): `AdminUserSearchComponent` (autocomplete de usuário, extraído de admin-notificações, que passou a reutilizá-lo), `PeriodoFilterComponent` e `SerieDiariaChartComponent`.

---

## 2026-07-07 | Feature | sem commit

**Questões abertas (Fase 7) — transversais: XP, desafio diário, impressão e docs**

- Migration `20260707160000_abertas_transversais.sql`:
  - `conceder_xp_tentativa`: XP base migra de acertos×10 para pontos/10 via coalesce canônico (tentativas antigas idênticas; verificado 83 XP = 18 base + 50 nota + 15 tempo em tentativa mista).
  - `get_desafio_diario`: discursivas excluídas do sorteio (D14 — fluxo síncrono não combina com latência/custo de IA).
  - `get_simulado_impressao`: emite `resposta_modelo`/`pontos_chave` apenas quando o gabarito está liberado; `gerar_simulado_impressao` (montado, sem gabarito) emite sempre NULL.
- Frontend:
  - XP só é concedido após a nota consolidar: `finalizar()` pula o XP quando há `correcoes_pendentes` e a tela de resultado concede após `consolidarCorrecoes` (RPC idempotente).
  - Impressão: discursivas ganham linhas para resposta manuscrita; com gabarito, imprime a resposta padrão (inline e na seção Gabarito, no lugar da letra); alternativas preservadas de conversões não são impressas.
  - `database.types.ts` regenerado do schema local (novas colunas, tabela `resposta_correcao` e RPCs).
- Docs: seção "Questões Abertas (Discursivas) com Correção por IA" em `business-rules.md`, ADR-029 em `architecture.md` (correção plugável + nota por pontos sem backfill) e adendo no `security-audit-2026-06-24.md` (novas colunas secretas + aviso de regressão de grants).
- Anotações, comentários e favoritos: agnósticos de formato — sem mudança (confirmado).
- Verificação final: `db reset` completo aplica todas as migrations; 58 testes Deno e 501 specs frontend passando.

---

## 2026-07-07 | Feature | sem commit

**Questões abertas (Fase 6) — import markdown/IA e conversão fechada→aberta**

- Import de questões (mesma sessão/fluxo, lotes mistos): parser aceita por bloco `FORMATO: aberta`, `RESPOSTA_MODELO` (seção multilinha), `PONTOS_CHAVE` (lista `- item`) e `CRITERIOS:`. Matriz de validação: aberta ⇒ RESPOSTA_MODELO obrigatória e ALTERNATIVAS/GABARITO proibidos; fechada ⇒ vice-versa; `FORMATO` desconhecido é erro.
- `montarPromptQuestoes()` ensina a IA externa os dois formatos (fechada e aberta) e quando usar cada um.
- Preview de import renderiza discursivas (badge "Discursiva", resposta modelo, pontos-chave, critérios); importação grava os campos abertos com `origem_geracao: ia_assistida`.
- Admin > Questões (edição): botão "Converter para discursiva" — muda o formato, pré-preenche a resposta modelo com a alternativa correta + explicação e sugere stub de pontos-chave; as alternativas são mantidas no banco (conversão reversível — D12).
- 7 novos specs do parser (501 no total passando): aberta completa, fechada intacta, lote misto e a matriz de validação.

---

## 2026-07-07 | Feature | sem commit

**Questões abertas (Fase 5) — revisão, histórico e métricas por pontos**

- Migration `20260707150000_abertas_revisao_e_metricas.sql`:
  - `get_revisao_tentativa` passa a delegar ao helper `montar_resultado_tentativa` (Fase 3): a revisão devolve também as `respostas` com a correção da IA embutida e as questões incluem `resposta_modelo`/`pontos_chave` — mesma classe de exposição pós-finalização de `explicacao`.
  - `get_revisao_prova` inclui o gabarito aberto nas questões (ambos os ramos: aluno com tentativa e admin).
  - `get_historico_kpis` e `get_desempenho_por_tema` migram das somas binárias para a expressão canônica `coalesce(tr.pontos, correta::int*100)`: aproveitamento geral pondera pontos/`total_pontuaveis` (tentativas antigas seguem por acertos, sem backfill); tema mais fraco/desempenho por tema usam média de pontos, incluem abertas corrigidas e excluem `sem_ia` naturalmente (o filtro `alternativa_id IS NOT NULL` foi substituído); "acertos" por tema = respostas com ≥ 70.
  - Smoke test local: revisão com correção embutida, KPI misto (100+40)/2 = 70.
- Frontend:
  - `ProvaService.getQuestoesRevisao` devolve `{ questoes, respostas }`; `prova-visualizar` hidrata as respostas direto da RPC (funciona por URL direta, não só vindo do resultado) e renderiza discursivas: resposta do aluno (somente leitura), feedback da correção, resposta padrão e anotações; filtro de erros inclui abertas com pontos < 70.
  - `questao-card` em modo revisão/gabarito mostra a resposta discursiva como cartão somente leitura (sem textarea editável).
  - Histórico/labels: já usavam "aproveitamento" — sem mudança.

---

## 2026-07-07 | Feature | sem commit

**Questões abertas (Fase 4) — simulado com discursivas e resultado bloqueante**

- Migration `20260707140000_abertas_simulado_personalizado.sql`: `gerar_simulado_personalizado` ganha `p_formato_questao` (`fechadas` default | `discursivas` | `misto`). O default `fechadas` blinda simulados existentes de sortearem discursivas recém-cadastradas; o payload agora emite o gabarito aberto mascarado em modo simulado (mesmo padrão de `iniciar_tentativa`). Assinatura antiga removida (evita overload ambíguo no PostgREST). Smoke test no stack local: filtro por formato, default e mascaramento simulado/estudo.
- Montar simulado: nova seção "Formato das questões" (Objetivas / Discursivas / Misto).
- Execução (simulado): confirmação de finalização alerta discursivas escritas mas não enviadas (não serão corrigidas).
- Tela de resultado bloqueante: com correções de IA pendentes, mostra progresso ("Corrigindo suas respostas discursivas… 2/3"), re-dispara a edge function para correções paradas (pendente/erro), faz poll de `get_status_correcoes` a cada 3s e consolida a nota ao terminar; timeout de 90s força `sem_ia` com banner explicando a exclusão da nota.
- `resultado-summary` por pontos: card de acertos vira "Aproveitamento (≥70)" quando há discursivas (inclui abertas com pontos ≥ 70 e denominador `total_pontuaveis`); contagem de erradas inclui discursivas com pontos < 70.

---

## 2026-07-07 | Feature | sem commit

**Questões abertas (Fase 3) — RPCs core + modo estudo de ponta a ponta**

- Migration `20260707130000_abertas_rpcs_resposta_e_nota_pontos.sql`:
  - `tentativa` ganha `pontos` e `total_pontuaveis` (NULL em dados antigos — leituras usam coalesce, sem backfill).
  - Novas RPCs: `salvar_resposta_texto` (rascunho, sobrevive a F5), `enviar_resposta_aberta` (trava a edição + cria `resposta_correcao` pendente), `consolidar_correcoes_tentativa` (fecha a nota quando as correções resolvem; `p_forcar_sem_ia` para o timeout da UI) e `get_status_correcoes` (polling).
  - `finalizar_tentativa` v2: corrige só as objetivas, deixa `nota` NULL enquanto houver correção de IA pendente e retorna `correcoes_pendentes`; tentativa só-MC consolida inline (comportamento idêntico ao anterior). Nota = soma de pontos / `total_pontuaveis` (questões `sem_ia` saem do denominador).
  - `iniciar_tentativa`/`retomar_tentativa` emitem o gabarito aberto (`resposta_modelo`/`pontos_chave`/`criterios_correcao`) mascarado em `modo='simulado'` — mesmo mecanismo do `alternativa.correta`.
  - Helpers internos sem EXECUTE para clientes: `consolidar_pontos_tentativa` (idempotente; stats de abertas com threshold 70) e `montar_resultado_tentativa` (respostas incluem a `correcao`).
  - Smoke test completo no stack local: mascaramento, rascunho, envio, re-envio rejeitado, nota mista (100+80)/2=90, `sem_ia` reduz denominador, só-MC inline.
- Frontend:
  - Novos models (`correcao.ts`) e campos em `Tentativa`/`TentativaResposta`/`ResultadoTentativa`; novos métodos no `TentativaService` (`salvarRespostaTexto`, `enviarRespostaAberta`, `getStatusCorrecoes`, `consolidarCorrecoes`, `listarCorrecoes`) e novo `CorrecaoIaService` (invoke da edge function).
  - Novos shared components com stories: `resposta-aberta-input` (textarea com contador 3000, autosave com debounce, envio com confirmação, estados rascunho/enviando/enviada), `correcao-feedback` (nota 0–100 com thresholds 70/50, checklist atendidos/faltantes, erros, estados corrigindo/erro/sem_ia) e `resposta-padrao` (card da resposta modelo + pontos-chave).
  - `questao-card` ramifica por `questao.formato`: bloco discursivo no lugar das alternativas.
  - `tentativa-exec`: rascunho com autosave, envio definitivo, correção aguardada inline no estudo (feedback + resposta padrão) e fire-and-forget no simulado; contagem de respondidas e grade incluem abertas enviadas; estado restaurado após F5 (rascunho, envio e correções).
- Testes: 24 novos specs (494 no total passando) — métodos do service e os dois componentes interativos.

---

## 2026-07-07 | Feature | sem commit

**Questões abertas (Fase 2) — edge function de correção por IA**

- Nova edge function `corrigir-resposta-aberta` (padrão `index.ts` fino + `handler.ts` com DI): corrige UMA resposta aberta por chamada (fan-out no cliente). Valida JWT/ownership, exige resposta enviada (`enviada_em`), faz claim idempotente em `resposta_correcao` (`pendente`/`erro` → `corrigindo`), 2 retries com backoff para 429/5xx/JSON inválido, persiste resultado (`corrigida` + `tentativa_resposta.pontos`) ou `erro`; sem env de IA → `sem_ia` (app segue funcionando sem IA).
- Novos módulos compartilhados: `grading-provider.ts` (interface `GradingProvider` + tipos + clamp 0–100), `grading-openai-compat.ts` (chat completions JSON — OpenRouter/OpenAI/Gemini por config, temperature 0, timeout 60s, prompt PT com delimitação anti-injection da resposta do aluno) e `grading-fake.ts` (determinístico por cobertura de pontos-chave, para dev/e2e).
- `Deps` ganha `gradingProvider()` (seleção por env `AI_GRADING_PROVIDER`/`_BASE_URL`/`_MODEL`/`_API_KEY`) e `sleep()`; cap diário por usuário via `AI_GRADING_DAILY_LIMIT` (default 200) contado em `resposta_correcao` do dia.
- 15 novos testes Deno (58 no total passando): sucesso, retry de JSON inválido, 5xx esgota retries → `erro`, 4xx sem retry, claim duplo → 202, re-claim de `erro`, idempotência de `corrigida`, ownership → 404, rascunho → 409, cap diário → 429, `sem_ia`, provider fake.
- Env vars documentadas em `supabase/functions/.env.local.example`; execução apenas local via `functions serve` (sem deploy/secrets remotos nesta fase).

---

## 2026-07-07 | Feature | sem commit

**Questões abertas (Fase 1) — schema de correção por IA + cadastro de discursivas no admin**

Primeira fase do plano `docs/plano-questoes-abertas-ia.md` (questões discursivas com correção por IA).

- Migration `20260707120000_abertas_schema_correcao_e_grants.sql`:
  - `questao` ganha `resposta_modelo`, `pontos_chave` (jsonb array) e `criterios_correcao` — colunas de gabarito aberto, SECRETAS (sem SELECT grant para `authenticated`; nascem ocultas pelo modelo de grants por coluna da `20260624125610`; escrita admin segue pelo grant de tabela).
  - `tentativa_resposta` ganha `enviada_em` (lock de envio definitivo, NULL = rascunho) e `pontos` (0–100, NULL = não pontuável).
  - Nova tabela `resposta_correcao` (1:1 com `tentativa_resposta`): estado/resultado/auditoria da correção por IA (status, pontos, feedback, pontos atendidos/faltantes, provider, tokens, retries). RLS de SELECT para o dono da tentativa; escrita exclusiva de service-role/SECURITY DEFINER; índice parcial para pendências.
  - `admin_get_questao` não precisou mudar (usa `to_jsonb`, já devolve os campos novos ao admin).
- Admin > Questões: novo formato **Discursiva** no formulário — textarea de resposta modelo (obrigatória), editor de lista de pontos-chave e critérios de correção; seção de alternativas oculta para discursivas. Ao editar uma discursiva as alternativas existentes são preservadas no banco (conversão fechada→aberta reversível — D12 do plano).
- Verificado no banco local: `authenticated` recebe `permission denied` ao ler `resposta_modelo` e continua lendo colunas públicas; INSERT/UPDATE das colunas novas funcionam.

---

## 2026-06-29 | Fix + Feature | sem commit

**Métricas financeiras: receita completa e acesso de cortesia**

- Fix (líquido das mensais): o endpoint `authorized_payment` do Mercado Pago não retorna o valor líquido, então as cobranças recorrentes ficavam com `liquido_centavos` nulo e sumiam de todas as métricas de "Líquido" (só o semestral aparecia). O `mp-webhook` passa a buscar o líquido e o método no pagamento real subjacente (`ap.payment.id`); a RPC `admin_get_financeiro` usa o bruto como fallback quando o líquido é desconhecido.
- Fix (pagamentos por fora): assinaturas pagas fora do MP e ativadas manualmente não geravam registro em `pagamento`, ficando fora da receita. Nova RPC `admin_ativar_assinatura_manual` (registra assinatura + pagamento `manual`) e backfill das assinaturas pagas por fora.
- Feature (acesso de cortesia): coluna `assinatura.cortesia` marca acessos liberados de graça. Cortesias concedem acesso normalmente, mas ficam fora de receita, MRR, previsão e "assinaturas ativas (pagantes)", aparecendo num indicador próprio ("Acessos cortesia"). RPCs `admin_liberar_acesso_gratuito` e `admin_revogar_acesso_gratuito`.
- Admin de usuários: botão "Liberar acesso gratuito" (com duração em meses) e "Revogar cortesia" por usuário; o chip de assinatura distingue "Cortesia". Migration em `supabase/migrations/20260629120000_financeiro_liquido_e_pagamento_manual.sql`.

---

## 2026-06-27 | Melhoria | sem commit

**Viewer de PDF: tela cheia, zoom e correção de upload**

- Viewer de PDF agora tem barra de controles com zoom (−/%/+, 50%–300%) e botão de tela cheia. O zoom varia a largura do iframe (visualizador nativo reflui a página nítida), sem recarregar o arquivo; reseta para 100% ao trocar de PDF.
- Tela cheia via Fullscreen API, com saída por `Esc` e sincronização do estado/ícone.
- Fix: `PdfUploadComponent` descartava o caminho de sessão apenas no reset visual, mas mantinha a referência interna — o upload seguinte apagava do storage o arquivo recém-salvo. Corrigido para limpar a referência quando o `currentPath` é zerado.

---

## 2026-06-27 | Feature | sem commit

**Novo módulo: Materiais de Estudo (APGs)**

- Módulo extensível de materiais de estudo: mural de categorias com cards, visualizador de PDF embutido, acesso gateado por assinatura.
- Banco: bucket privado `materiais` (Supabase Storage, 50 MB, somente PDF), tabelas `material_categoria`, `material_topico` (preparado para UI futura) e `material_arquivo` com RLS completo via `tem_assinatura_ativa()`. Migration em `supabase/migrations/20260627120000_materiais_estudo.sql`.
- Frontend (aluno): rota `/dashboard/materiais` (mural) e `/dashboard/materiais/:categoriaSlug` (lista de PDFs + viewer). PDF exibido em iframe com `#toolbar=0&navpanes=0` via signed URL temporária (TTL 1h). Protegido pelo `lazySubscriptionGuard` do dashboard pai.
- Frontend (admin): `/admin/materiais` com CRUD de categorias e upload/gerenciamento de PDFs por categoria. Exclusão de arquivo remove também do storage.
- Novos componentes shared (com Storybook): `MaterialCardComponent`, `PdfViewerComponent`, `PdfUploadComponent`.
- Novo serviço `MaterialService` + métodos de materiais no `AdminService`.
- Link "Materiais" adicionado ao menu do dashboard e ao sidebar admin.
- ADR-028 adicionado em `docs/architecture.md`; seção "Materiais de Estudo" adicionada em `docs/business-rules.md`.

---

## 2026-06-25 | Fix | sem commit

**Correcoes de pre-producao no admin**

- Admin de questoes passa a validar alternativas preenchidas antes de salvar, impedindo questao objetiva ativa sem gabarito valido.
- Impressao de simulados zera o offset da sidebar em `@media print`, evitando coluna branca e conteudo espremido no Safari/iPad sem alterar a visualizacao normal no desktop.
- Drawer de questoes de uma prova agora carrega inicialmente respeitando o filtro visivel de status e o formato da prova aberta.
- Importacao de disciplinas transforma siglas duplicadas em erro de validacao, cobrindo duplicatas ja cadastradas e duplicatas no proprio lote.
- Admin de usuarios passa a usar paginacao server-side e busca normalizada, evitando carregar todos os perfis de uma vez e reduzindo falhas com caracteres especiais no filtro.
- Build pode ser executado tambem a partir da raiz do repositorio via scripts que delegam para `frontend/`, evitando falha `ENOENT` por ausencia de `package.json` no diretorio raiz.
- Landing page divide estilos de secoes grandes em stylesheets dedicados e remove CSS legado nao usado, eliminando o warning de budget `anyComponentStyle` no build.
- Logout passa a redirecionar de forma centralizada para `/login` no `AuthService`, com limpeza imediata de usuario/cache local e fallback pelo evento `SIGNED_OUT`.
- Desafio diario passa a renderizar imagens e legendas de questoes, cobrindo questoes de laboratorio no hub competitivo.

---

## 2026-06-23 | SEO | sem commit

**Fundação técnica de SEO + motor de conteúdo indexável**

- Novo `core/seo/seo.service.ts` (SSR-safe) + `seo.config.ts`: centraliza title, description, robots, canonical, Open Graph, Twitter e blocos JSON-LD por rota. Helpers para `WebSite`+`SearchAction` (sitelinks search box), `Organization`, `BreadcrumbList`, `Article`, `FAQPage` e `ItemList`.
- Páginas que herdavam o meta da landing (login, cadastro, termos, privacidade) agora têm **title/description/canonical próprios** — fim do conteúdo duplicado.
- Landing refatorada para usar o `SeoService`; passa a emitir `WebSite`+`SearchAction` e `Organization` (antes ausentes). Título encurtado para < 60 caracteres.
- **Motor de conteúdo** `(marketing)/guias/`: hub `/guias` + 4 guias autorais pré-renderizados (`/guias/:slug`) atacando buscas reais ("como estudar para prova de medicina", "simulado de medicina", "questões de medicina por especialidade", "avaliação nacional de medicina"). Conteúdo data-driven em `guias.data.ts` — novo guia entra sozinho no sitemap e na pré-renderização.
- Sitemap dinâmico (`scripts/generate-sitemap.mjs`, hook `prebuild`): enumera rotas públicas + guias automaticamente. `robots.txt` ampliado com as rotas privadas/transacionais.
- Conteúdo segue a regra de independência: **não referencia marca de instituição** em metadados, URLs ou structured data.

---

## 2026-06-22 | Pagamentos | sem commit

**Unicidade de assinatura ativa (B5) + mapeamento de estorno recorrente (D4)**

- Nova migration `20260622130000_unicidade_assinatura_ativa.sql`: índice único parcial `assinatura (user_id) WHERE status='authorized'` (com normalização dos dados existentes), fechando a corrida que podia criar duas assinaturas ativas e inflar MRR.
- `mp-webhook`: ao conceder/renovar acesso (preapproval autorizado e acesso único aprovado), passa a **superar** (cancelar) as assinaturas `authorized` anteriores do usuário — mantém no máximo uma ativa e evita que o índice bloqueie reassinatura legítima após o semestral expirar (que permanece `authorized`).
- `mp-webhook`: branch `subscription_authorized_payment` agora mapeia `refunded`/`charged_back` (antes virava `pending`), refletindo estornos no financeiro. Acesso recorrente não é revogado por uma parcela estornada.
- **Aplicar em produção:** rodar a migration e redeploy da function `mp-webhook`.

---

## 2026-06-22 | Pagamentos | sem commit

**Revisão pré-produção do fluxo de pagamento — correções de UX e cobrança dupla**

- `mp-criar-assinatura`: bloqueio de reassinatura (409) enquanto houver acesso ativo, incluindo assinatura `cancelled` ainda em carência (`proxima_cobranca` futura). Evita criar um novo preapproval que cobraria de novo sobre o período já pago (cobrança dupla).
- `/assinatura/retorno`: novo estado "Pagamento não aprovado". A tela lê `status`/`collection_status` da back_url e, em `rejected`/`failure`/`cancelled` (após uma confirmação no servidor para evitar falso-negativo de corrida com o webhook), mostra mensagem clara e CTA "Tentar novamente" — antes, cartão recusado caía em "em processamento".
- `/dashboard/assinatura`: estado `paused` agora exibe aviso de pausa e botão "Reativar assinatura" (paused→authorized via `mp-gerenciar-assinatura`); "Assinar novamente" fica oculto durante a carência para não induzir cobrança dupla.
- Doc `docs/analise-pagamentos.html` atualizado (B4, U5, U6, U7, D3, D4). Verificado no banco de produção que `plano` já usa IDs do Mercado Pago de produção e que não há dados de teste residuais.
- **Pendente:** confirmar secrets de produção das functions (`MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `APP_URL`, `APP_ALLOWED_ORIGINS`); índice único parcial `(user_id) WHERE status='authorized'` (B5); notificações de ativação/cobrança recusada (U7); mapear `refunded` na parcela recorrente (D4). Deploy das edge functions necessário para as mudanças de backend valerem.

---

## 2026-06-20 | Pagamentos | sem commit

**Integração Mercado Pago — assinaturas recorrentes + paywall total**

- Nova migration `20260620120000_planos_assinaturas_pagamentos.sql`: tabelas `plano`, `assinatura` e `pagamento` com RLS (aluno só lê as próprias; escrita de assinatura/pagamento apenas via service role), trigger `set_atualizado_em`, helper `tem_assinatura_ativa()` (SECURITY DEFINER, admin sempre passa) e seed dos planos mensal/anual.
- Três edge functions: `mp-criar-assinatura` (autenticada — devolve o `init_point` do plano com `external_reference`), `mp-webhook` (pública, `verify_jwt=false` — valida `x-signature` HMAC-SHA256 e faz upsert de assinatura/pagamento; fonte da verdade do status) e `mp-gerenciar-assinatura` (cancelar/pausar via `PUT /preapproval/{id}`). Helpers de CORS/JSON em `functions/_shared/cors.ts`.
- Frontend: `SubscriptionService` + `subscription.types.ts`; `lazySubscriptionGuard` (paywall total em `/dashboard`, bypass admin, consulta RPC autoritativa); rotas `/planos` e `/assinatura/retorno`; tela `/dashboard/assinatura` (gerenciar e histórico). `mercadoPagoPublicKey` adicionada aos environments (reservada para futura migração a CardForm).
- Modelo: assinatura recorrente *com plano associado*, checkout por redirecionamento (sem manuseio de cartão no app). Planos de TESTE (sandbox) criados no Mercado Pago. **Pendente para produção**: ativar credenciais MP, recriar planos com token de produção, definir preços finais, configurar webhook + secret e fazer deploy das migrations/functions (ver ADR-025).

---

## 2026-06-18 | Backend | sem commit

**Fuso de Brasília na API e `atualizado_em` nas entidades de questão**

- Nova migration `20260618140000_fuso_horario_brasil_api.sql`: define `timezone = America/Sao_Paulo` nos papéis da API (`authenticator`, `anon`, `authenticated`, `service_role`). Colunas `timestamptz` seguem armazenadas em UTC; muda apenas a apresentação, fazendo `criado_em`/`atualizado_em` retornarem com offset `-03:00` (hora exata do Brasil).
- Nova migration `20260618150000_atualizado_em_entidades_questao.sql`: adiciona `atualizado_em` (com trigger `update_atualizado_em()` em BEFORE UPDATE) a `disciplina`, `tema`, `prova` e `alternativa`. `alternativa` ganha também `criado_em`. Linhas existentes recebem `atualizado_em = criado_em`.

---

## 2026-06-15 | Performance | sem commit

**Navegação sem espera bloqueante e com feedback**

- Barra de progresso global no topo (`app-root`) acende durante a navegação do router (guards lazy + download de chunks) e durante carregamentos de dados de página, eliminando a navegação "travada sem feedback".
- Novo `NavigationProgressService` centraliza o estado de carregamento; páginas registram seus fetches via `track()`.
- `app.config.ts` passa a pré-carregar os chunks lazy em background (`withPreloading(PreloadAllModules)`) e habilita `withViewTransitions()`.
- **Nenhuma rota logada bloqueia mais a navegação.** Todos os resolvers foram removidos (`inicio`, `historico`, `provas-afya`, `montar-simulado`, `prova-visualizar`): as páginas navegam instantaneamente e carregam os dados no próprio componente, com skeleton/barra enquanto chegam. `inicio` e `historico` usam stale-while-revalidate (cache aplicado na hora em revisitas).
- O bloqueio só faria sentido em página pública/SEO; a única candidata (landing) é estática e não busca dados, então segue sem resolver.
- Novo método `ProvaService.getQuestoesRevisao()` encapsula os RPCs de revisão (antes chamados direto no resolver).
- `ProfileService.loadProfile()` passa a deduplicar chamadas concorrentes (guard + effect do dashboard no load inicial).
- Imagens de questão (lâminas) passam a usar `loading="lazy"` + `decoding="async"`: num simulado com muitas questões, as imagens não baixam mais todas de uma vez.
- Gráfico de evolução do histórico carregado via `@defer (on viewport)`: o `chart.js` (~440 kB) sai do caminho de carregamento da página e só é baixado quando o gráfico entra na tela.

---

## 2026-06-14 | Feature | sem commit

**Suspensão administrativa de usuários**

- Admin de usuários passa a permitir suspender e reativar contas, com motivo opcional e status visível na listagem.
- Ações da lista de usuários passam a usar botões apenas com ícones, com tooltip no hover/foco explicando cada opção.
- Nova migration `20260614151017_admin_banir_usuario.sql` adiciona campos de suspensão em `profiles`, RPCs `admin_banir_usuario`/`admin_desbanir_usuario`, `is_banned` e policies restritivas para bloquear tabelas fora do suporte.
- `is_admin()` e `is_super_admin()` deixam de considerar perfis suspensos, impedindo privilégios administrativos durante a suspensão.
- Rotas privadas redirecionam usuários suspensos para `/conta-suspensa`, página fixa em português formal com acesso apenas ao suporte e opção de sair.
- Atualizados `docs/business-rules.md`, `docs/architecture.md` e `database.types.ts`.

---

## 2026-06-14 | UX | sem commit

**Ações finais do resultado de simulado**

- Resultado passa a exibir `Imprimir com gabarito` e `Revisar e anotar` na mesma linha final.
- O CTA primário colorido `Revisar e anotar` fica à direita, enquanto impressão ocupa a ação secundária à esquerda.
- Atualizados `docs/business-rules.md` e `docs/design-system.md`.

---

## 2026-06-13 | Feature | sem commit

**Anota??es por quest?o em revis?o de tentativa**

- Alunos agora podem criar anota??es privadas por quest?o dentro da revis?o de uma tentativa finalizada; a mesma quest?o em outro simulado n?o herda a anota??o.
- Nova tabela `tentativa_questao_anotacao` com RLS, grants expl?citos para Data API e unicidade por `user_id + tentativa_id + questao_id`.
- Novas RPCs: `get_revisao_tentativa`, `listar_anotacoes_tentativa`, `salvar_anotacao_questao` e `excluir_anotacao_questao`.
- Resultado passa a abrir a revis?o pela rota `/dashboard/simulados/:provaId/tentativa/:tentativaId/revisao`, preservando filtro de erros e contexto da tentativa.
- Frontend adiciona painel colaps?vel de anota??o por quest?o, com autosave, contador, estado de salvamento e exclus?o.
- Atualizados `docs/business-rules.md`, `docs/design-system.md`, `docs/architecture.md` e `database.types.ts`.

---

## 2026-06-12 | Feature | sem commit

**Exclusão de provas, questões, disciplinas e temas preservando histórico do aluno**

- Provas agora podem ser deletadas mesmo com tentativas vinculadas: trigger grava snapshot (nome/tipo/origem/formato) em `tentativa.prova_snapshot`, o FK vira `SET NULL` e o histórico/resultado/retomada do aluno seguem funcionando.
- Questões com respostas de alunos ou uso em desafio diário recebem soft delete (`status='deletada'`): saem do banco de questões, das provas e dos sorteios, mas a revisão dos alunos permanece intacta. Questões nunca usadas são removidas fisicamente.
- Disciplinas e temas podem ser deletados sempre: questões/temas ficam sem disciplina (`SET NULL`), subtemas sobem para o pai do tema removido e `qtd_questoes` das provas afetadas é recalculado.
- Novas RPCs SECURITY DEFINER com checagem `is_admin()`: `admin_deletar_prova`, `admin_deletar_questao`, `admin_deletar_disciplina`, `admin_deletar_tema`; `admin.service.ts` deixou de fazer guards client-side.
- Modais de confirmação do admin explicam o impacto real de cada exclusão e os toasts informam quantas tentativas/respostas foram preservadas ou vínculos desfeitos.
- Histórico do aluno exibe selo "prova removida" com o nome vindo do snapshot; página de resultado oculta ações de revisar/refazer quando a prova não existe mais e mostra aviso de que o desempenho continua salvo.
- Migration `20260612220000_exclusao_entidades_preserva_historico.sql`; `docs/business-rules.md` atualizado (seção Integridade de Dados).

---

## 2026-06-12 | Feature | sem commit

**Anexos e reabertura no suporte**

- Widget de suporte permite anexar at? 3 imagens/v?deos na abertura do chamado e nas respostas do usu?rio.
- Anexos exibem estado visual de upload com spinner, linha "Enviando anexos..." e controles travados enquanto o envio esta em andamento.
- Spinner dos anexos no suporte passa a girar corretamente durante o envio de arquivos, exibindo apenas um indicador no estado de envio.
- Chamados resolvidos podem ser reabertos pelo dono do ticket ou por administradores; a reabertura volta o status para `aberto` e registra uma mensagem no hist?rico.
- Painel admin exibe anexos no hist?rico do ticket com links assinados para abrir os arquivos privados.
- Painel admin de suporte passa a usar layout responsivo: master-detail em telas largas e lista/detalhe alternados em larguras compactas, com filtros, conversa, anexos, resposta e FAQ adaptados ao mobile.
- Novas migrations criam bucket privado `suporte-anexos`, tabela `suporte_anexos`, policies de Storage/RLS e RPCs `buscar_anexos_ticket`/`registrar_anexos_mensagem`/`reabrir_ticket`.
- `docs/architecture.md` documenta a decisao de manter evidencias de suporte em bucket privado com URLs assinadas temporarias.
- `docs/business-rules.md` documenta o ciclo de vida de chamados reabertos.

---

## 2026-06-12 | UX | sem commit

**Hub de simulados mais denso**

- `/dashboard/simulados` deixa o grid de dois cards pequenos e passa a usar cards de ação em largura total, empilhados com separador de decisão entre treino nacional pronto e montagem personalizada.
- Cards receberam mais preenchimento visual com altura mínima, blocos informativos, linha de atributos, CTA lateral com ícone e bordas de acento para ocupar melhor o espaço útil sem parecer landing page.
- O card de Treinos nacionais mantém o degradê institucional anterior; Montar simulado segue em superfície branca sem degradê.
- Em larguras abaixo de `lg`, os cards ficam mais enxutos: blocos grandes dão lugar a chips compactos e o CTA ocupa o rodapé inteiro.
- `docs/design-system.md` documenta o padrão do hub de simulados.

---

## 2026-06-11 | UX | sem commit

**Admin responsivo no mobile**

- Shell admin passa a usar drawer lateral em telas estreitas, com botão de menu no topbar, backdrop, botão de fechar e fechamento ao navegar.
- Dashboard, listagens, importação e fluxos de Questões/Provas receberam ajustes mobile: padding menor, toolbars/formulários empilhados, tabelas com rolagem horizontal controlada e drawers em tela cheia.
- `docs/design-system.md` documenta os padrões de responsividade do admin.

---

## 2026-06-09 | Segurança | sem commit

**Hardening pré-produção (fase 2 — Crítico 1: gabarito)**

Política: gabarito/explicação são segredo até o aluno finalizar a prova (admin vê sempre).

- **Banco:** revogada a leitura das colunas de resposta (`alternativa.correta`, `questao.{resposta_correta_texto,respostas_aceitas,explicacao,explicacao_alternativas}`) de `authenticated` — feito via `REVOKE SELECT ON tabela` + `GRANT SELECT (colunas seguras)`, porque revoke de coluna não tem efeito com SELECT a nível de tabela. `anon` já não lia essas tabelas. Fecha REST e GraphQL, inclusive durante simulado. Migration `20260609130000` (+ correção de grants).
- **RPC `get_revisao_prova`:** revisão do aluno só devolve o gabarito de provas que ele já finalizou (admin sempre). `SECURITY DEFINER`, EXECUTE só para `authenticated`.
- **RPC `admin_get_questao`:** editor de questões lê a questão completa (com gabarito) validando `is_admin()`.
- **Frontend:** resolver de revisão e `admin.service.buscarQuestaoCompleta` passam por RPC; selects admin sem `*`; código morto (`prepararVisualizacao*`) repontado para a RPC; removido o link aberto "Só quero ver as questões e o gabarito" do prova-detalhe; `database.types.ts` atualizado.
- **Verificação:** confirmado no banco que `authenticated` não lê mais `correta`/`explicacao`; a RPC entrega o gabarito a quem tem tentativa finalizada e bloqueia quem não tem.

---

## 2026-06-09 | Segurança | sem commit

**Hardening pré-produção (fase 1 — Crítico 2 + Médios/Baixos seguros)**

Baseado em `AUDITORIA_SEGURANCA.md`. Crítico 1 (gabarito) e Storage→signed URL ficaram para uma fase com smoke test dedicado.

- **CRÍTICO 2 — fim do farm de XP/nota forjada:** revogada escrita direta (`INSERT/UPDATE/DELETE`) de `authenticated` em `tentativa`/`tentativa_resposta` e removidas as policies de escrita. Toda escrita segue exclusivamente pelas RPCs `SECURITY DEFINER`. Migration `20260609120000_seguranca_bloquear_escrita_tentativa.sql`.
- **Ranking não desanonimiza perfil privado:** `get_ranking_global/_semana` mascaram `user_id` (NULL) quando o perfil é privado e não é o próprio usuário. Frontend ajustado (`RankingItem.user_id: string | null`, parser tolerante a NULL, `trackBy` por `posicao`). Migration `20260609120100`.
- **Open redirect** em `/auth/callback` corrigido (`server.ts` + `auth-callback.component.ts`): bloqueia `//evil.com`.
- **Headers de segurança** em `vercel.json`: X-Frame-Options, X-Content-Type-Options, Referrer-Policy, HSTS. (CSP deferida para a fase de teste.)
- **Refresh token de admin** não é mais persistido em `sessionStorage` durante impersonação; saída re-autentica o admin.
- **Edge function `admin-impersonate`:** auditoria gravada com `await` antes de emitir o token (aborta se falhar); CORS travável por `APP_ALLOWED_ORIGINS`.
- **Endurecimento de banco:** revogados grants legados (`TRUNCATE/TRIGGER/REFERENCES` + DML do `anon` em `profiles`/`notificacoes`); `pg_temp` adicionado ao `search_path` de 6 funções definer; leitura do log de impersonação restrita a `super_admin`. Migrations `20260609120200`/`20260609120300`/`20260609120400`.
- **config.toml:** `minimum_password_length=8` + `password_requirements="letters_digits"`.
- **Pendências de dashboard/deploy:** habilitar HIBP e política de senha em produção; `deploy` da edge function; definir secret `APP_ALLOWED_ORIGINS`.

---

## 2026-06-08 | UX | sem commit

**Dashboard inicial redesenhado (layout bento)**

- `InicioComponent` reescrito do zero com um layout *bento* de blocos grandes e chamativos: hero, anel de progresso de nível/XP, gráfico de barras de evolução das notas, desafio do dia em destaque, anéis (gauges) de acerto geral e última nota, blocos de simulados concluídos e ranking, trajetória recente e bloco lateral de reforço de tema/streak.
- Anéis SVG (gauges) com gradiente, faixas de acento no topo dos cards, entrada escalonada (`bento-rise`), desenho animado dos anéis (`gauge-draw`) e crescimento das barras (`bar-grow`) — tudo respeitando `prefers-reduced-motion`.
- Progresso de nível derivado honestamente da fórmula do backend (`nivel = floor(sqrt(xp/100))`), sem inventar curva.
- Thresholds de cor (≥70 sucesso / ≥50 atenção / <50 perigo) centralizados em `varianteNota()` e reaproveitados por anéis, barras e badges.
- `greeting-hero` mantido e reaproveitado como hero. Componente órfão `ranking-status-bar` (só usado na início) removido junto com sua story. `kpi-card` deixa de ser usado na início, mas permanece em Histórico/Admin.
- `docs/design-system.md` documenta o padrão Dashboard Inicial (Bento).

---

## 2026-06-08 | Tweak | sem commit

**Provas prontas apenas nacionais**

- A lista de provas prontas (`/dashboard/simulados/rede-afya`) passa a ignorar formatos processual e laboratório, mantendo somente treinos nacionais mesmo quando houver query param legado.
- Removidos os atalhos visuais para processual e laboratório nessa lista; esses formatos ficam restritos ao fluxo de montar simulado.
- `docs/business-rules.md` documenta a separação entre provas prontas nacionais e montagem personalizada processual/laboratório.

---

## 2026-05-27 | Fix | sem commit

**Limpeza de advisors Supabase**

- Corrigidos warnings remotos plausiveis do Security/Performance Advisor: `search_path` fixo em RPCs de avisos/notificacoes, remocao de listagem ampla dos buckets publicos `avisos` e `questao-imagens`, consolidacao da policy de SELECT em `avisos`, e revogacao de EXECUTE direto em `is_super_admin`/`sync_ultimo_login`.
- Mantidos warnings de RPCs `SECURITY DEFINER` autenticadas que fazem parte do contrato do frontend e validam permissao internamente.
- `Leaked Password Protection` permanece dependente de configuracao do Auth no painel/plano Supabase, fora de migration SQL.

---

## 2026-05-27 | Fix | sem commit

**Desafio diario sem coluna de dificuldade**

- Nova migration redefine `get_desafio_diario` sem ler `questao.dificuldade`, coluna removida do schema em `20260520180000_remover_dificuldade_e_campos_prova.sql`.
- Contrato TypeScript do desafio diario e mocks de teste deixam de esperar `dificuldade` na questao.
- `docs/business-rules.md` documenta que o desafio diario nao depende mais de dificuldade.

---

## 2026-05-24 | UX | sem commit

**Melhoria de navegação e orientação do usuário**

- Criado componente reutilizável `PageHeaderComponent` com breadcrumbs contextuais e subtítulo em `shared/components/page-header/`.
- Breadcrumbs adicionados em: Histórico, Perfil, Suporte, Simulados (home, treinos nacionais, montar simulado, detalhes da prova).
- Bottom nav (mobile): indicador visual de barra superior na rota ativa com gradiente.
- Admin sidebar: barra lateral branca na rota ativa para melhor distinção.
- Atalho "Ir para o Suporte →" adicionado ao final da página de Perfil.
- Links de retorno manuais (`← Simulados`) substituídos por breadcrumbs consistentes.
- Subtítulos contextuais nas páginas principais para o usuário entender o que pode fazer.
- Imports não utilizados removidos (ChevronLeft, UiIconComponent, RouterLink) das páginas refatoradas.

---

## 2026-05-24 | Perf | sem commit

**Prefetch, cache e skeletons para percepção de velocidade**

- `PrefetchService` criado: após login ou auth-callback, carrega os chunks das rotas mais prováveis (`dashboard`, `simulados`, `historico`, `perfil`) durante idle time via `requestIdleCallback`.
- `CacheService` criado: cache leve em memória + `sessionStorage` com TTL de 5 min (stale-while-revalidate).
- Resolvers `inicioResolver` e `historicoResolver` agora retornam dados cacheados instantaneamente quando disponíveis e frescos, eliminando espera na navegação interna.
- Cache é limpo automaticamente no `signOut`.
- `SkeletonComponent` reutilizável adicionado a `shared/components/` com variantes `text`, `card`, `kpi`, `row`.
- Nenhum dado sensível é cacheado além do necessário para UX. Rotas admin e fluxos raros não são pré-carregados.

---

## 2026-05-23 | Perf | sem commit

**Otimizacao de imagens e compressao de uploads**

- Imagens estaticas convertidas de PNG/JPG para WebP com redimensionamento adequado ao uso na UI.
- Peso total de imagens em `frontend/public` reduzido de ~6.2 MB para ~437 KB (economia de 93%).
- Utilitario `image-compress.util.ts` criado para pre-processamento de imagens no cliente antes de upload.
- Uploads de questoes, avatares e avisos agora comprimem automaticamente para WebP (max 1200px, qualidade 82%).
- Logo para email otimizada separadamente (PNG, 2 KB) por compatibilidade com clientes de email.
- Imagens originais pesadas removidas do deploy.

---

## 2026-05-23 | Tweak | sem commit

**Warning CommonJS do Supabase SSR**

- `cookie` foi adicionado ao allowlist de CommonJS do build Angular.
- O pacote e usado internamente por `@supabase/ssr@0.10.3`, que ja esta na versao mais recente disponivel.
- O build passa a alertar apenas novos CommonJS nao auditados, mantendo este caso conhecido documentado.

---

## 2026-05-23 | Tweak | sem commit

**Fonte externa simplificada**

- Import global de fontes passou a carregar apenas Inter.
- Playfair Display foi removida do CSS global, evitando uma familia externa usada em apenas um titulo.
- Painel visual de auth foi alinhado ao Inter com peso maior, mantendo hierarquia sem custo adicional de fonte.

---

## 2026-05-23 | Feat | sem commit

**Sistema de notificacoes e avisos broadcast**

- Migration `20260523000001_sistema_notificacoes.sql`: tabelas `notificacoes`, `avisos` e `avisos_vistos` com RLS, indices e RPCs.
- Storage bucket `avisos` (publico, limite 5 MB, JPEG/PNG/WebP/GIF) com policies de leitura publica e escrita restrita a admin.
- RPCs: `buscar_avisos_pendentes`, `marcar_aviso_visto`, `buscar_notificacoes`, `marcar_notificacao_lida`, `marcar_todas_notificacoes_lidas`, `admin_listar_avisos`.
- `AvisoService`: carrega avisos pendentes na entrada do dashboard (pula durante impersonacao), remove do estado local apos marcar como visto.
- `AppNotificacaoService`: gerencia notificacoes in-app por usuario com signals; estrutura pronta para receber novos tipos futuros.
- `AvisoModalComponent`: modal fullscreen com imagem + texto opcional, tecla Esc, fecha e marca como visto automaticamente.
- `NotificacoesSinoComponent`: sino com badge de nao lidas, dropdown animado, "marcar todas como lidas"; fecha ao clicar fora.
- Stories Storybook para ambos os componentes (`ComTexto`, `SomenteImagem`, `Vazio` / `ComNaoLidas`, `TodasLidas`, `Vazia`).
- `AdminAvisosComponent` em `/admin/avisos`: CRUD completo com upload de imagem para bucket, toggle ativo/inativo e preview instantaneo.
- Rota `/admin/avisos` adicionada ao `admin.routes.ts`; item "Avisos" adicionado ao menu lateral do admin.
- Dashboard integrado: `AvisoModalComponent` e `NotificacoesSinoComponent` montados no shell; sino visivel no header mobile.

---

## 2026-05-23 | Tweak | sem commit

**Imagens da landing otimizadas**

- Imagens principais da landing foram convertidas de PNG para JPEG redimensionado.
- Payload dos assets usados na landing caiu em aproximadamente 4.2 MB.
- Hero passou de `heroImage.png` com ~841 KB para `hero-image.jpg` com ~84 KB.
- Cards de modos e imagem de performance passaram a usar arquivos entre ~78 KB e ~190 KB.
- Assets PNG antigos da landing foram removidos do deploy apos troca das referencias.
- Placeholder institucional antigo, sem uso no app, foi removido de `public/landing-page`.

---

## 2026-05-23 | Tweak | sem commit

**Landing e SSR com menos custo de renderizacao**

- CSS da landing foi reduzida abaixo do budget de 20 kB por componente.
- Removidas texturas SVG inline e animacoes decorativas continuas que nao traziam valor direto ao usuario.
- Listener de scroll da landing passou a usar `requestAnimationFrame`, reduzindo trabalho em eventos frequentes.
- Imagens da landing ganharam `decoding="async"` para reduzir bloqueios de decodificacao.
- Header mobile do dashboard deixou de carregar `logotipo.png` de ~2 MB, passou a reutilizar `logo.png`, e o asset antigo foi removido do deploy.
- `SupabaseService` deixou de importar diretamente o pacote CommonJS `cookie`; o aviso restante vem do `@supabase/ssr`.

---

## 2026-05-23 | Tweak | sem commit

**Bundle inicial com auth e dashboard lazy**

- Bootstrap do Angular deixou de inicializar AuthService/Supabase antes da primeira rota protegida.
- Guards de auth, guest e admin passam a carregar a sessao sob demanda e de forma idempotente.
- Rotas internas do dashboard foram movidas para `dashboard.routes.ts`, mantendo resolvers e telas protegidas fora do chunk inicial.
- Bundle inicial do build de producao caiu de 638.85 kB para 396.21 kB, removendo o warning de budget inicial de 500 kB.
- Build e suite unitaria passaram apos a mudanca, com 393 testes executados.

---

## 2026-05-23 | Fix | sem commit

**Carregamento da lista de provas**

- Corrigida a query de listagem de provas para deixar de ordenar pela coluna removida `edicao`.
- Listagem passa a ordenar por `criado_em` e `subtipo`, ambos existentes no schema atual.
- Adicionado teste em `ProvaService` para impedir regressao com ordenacao por coluna removida.

---

## 2026-05-23 | Tweak | sem commit

**Melhorias de performance, historico e testes**

- Bundle inicial do build de producao reduzido ao mover Markdown e Chart.js/ng2-charts para providers locais das telas que usam esses recursos.
- Historico passa a oferecer filtro de laboratorio junto de nacional e processual.
- Textos visiveis de simulados foram ajustados para reforcar treinos autorais e reduzir risco de leitura como vinculo institucional.
- Specs foram alinhadas aos modelos atuais de prova, perfil, questao e onboarding; suite unitaria voltou a passar com 392 testes.
- Arquitetura e regras de negocio documentam o carregamento lazy de dependencias ricas e os filtros atuais do historico.

---

## 2026-05-21 | Tweak | sem commit

**Logo menor na sidebar logada**

- Reduzida a logo da sidebar desktop da area logada para `2.25rem`.
- Marca da sidebar alinhada a esquerda no topo com recuo discreto.
- Ajustado o espacamento inicial da navegacao para manter a sidebar compacta.
- Design system atualizado com a escala atual da logo na navegacao desktop.

---

## 2026-05-17 | Docs | sem commit

**Landing page BoraMed**

- Criado `docs/landing-page/design.json` com analise estrutural da landing de referencia da Salte e traducao para a identidade BoraMed.
- Criado `docs/landing-page/boramed-landing-agent-prompt.md` com prompt pronto para gerar uma landing responsiva, com SEO, placeholders de imagem e guardrails de posicionamento.
- Implementada landing publica na rota raiz com hero, mockup de produto, secoes de treinos, tabs de solucao, timeline, FAQ, CTA final e SEO.
- Aplicadas as imagens adicionadas em `frontend/public/landing-page` no card de Treinos Nacionais e no bloco institucional da landing.
- Hero principal usa um frame de janela estilo macOS com mockup limpo em HTML/CSS, evitando reaproveitar a foto de estudo como imagem principal.
- Removido o formulario/lista de e-mails da hero; CTA principal agora direciona direto para cadastro.
- Ajustado layout da hero para texto centralizado com largura confortavel e mockup abaixo em largura ampla.
- Landing deixa de usar Playfair Display na hero e passa a usar Inter em toda a pagina.
- Reduzida a escala dos headings da landing para melhorar legibilidade e ritmo visual.
- Headline da hero reformulada em duas linhas curtas para melhorar leitura acima da dobra.
- Removida a imagem de estudante do card inicial de Treinos Nacionais para impedir que ela seja percebida como imagem da hero.
- Hero passa a renderizar `/landing-page/heroImage.png` dentro do frame estilo janela do macOS.
- Orçamento de CSS por componente no build foi ajustado para acomodar a landing completa sem forçar cortes visuais artificiais.
- A especificacao reforca que o BoraMed e plataforma independente, com questoes autorais no modelo das avaliacoes, sem sugerir vinculo oficial ou acervo Afya.

---

> Registro de todas as alterações do projeto.
> Atualizado automaticamente ao final de cada feature, fix ou tweak.

<!-- Formato:
## YYYY-MM-DD | Tipo | hash_commit
Descrição do que foi feito.
-->

## 2026-05-21 | Fix | sem commit

**Isolamento de dados em sessão impersonada**

- Histórico passa a filtrar tentativas explicitamente pelo `user_id` do usuário autenticado.
- Fluxos de tentativa personalizada e nota anterior também passam a restringir leituras ao usuário atual.
- Salvamento de resposta passa pela RPC `salvar_resposta_tentativa`, que valida o dono da tentativa antes de atualizar `tentativa_resposta`.
- Impersonação valida que a sessão trocada corresponde ao usuário alvo antes de exibir o banner de acesso incorporado.
- Regras de negócio documentam o escopo obrigatório das telas de aluno em impersonação.

---

## 2026-05-20 | Feature | sem commit

**Priorização de questões inéditas no montar simulado**

- RPC `gerar_simulado_personalizado` passa a consultar o histórico do usuário em `tentativa_resposta` antes do sorteio.
- Questões ainda não entregues ao usuário são priorizadas dentro dos filtros de formato e tema.
- Quando as questões inéditas acabam, o sorteio completa a quantidade com questões já vistas em ordem aleatória.
- Adicionado índice em `tentativa` para acelerar a leitura do histórico por usuário.
- Geração da prova sintética do simulado ganhou retry para evitar colisão de `edicao` em gerações muito próximas.
- Regras de negócio documentam a política de anti-repetição em simulados personalizados.

---

## 2026-05-20 | Tweak | sem commit

**Ícones nas ações dos CRUDs admin**

- Ações de visualizar, editar e deletar nas tabelas administrativas passam a usar ícones em vez de texto.
- Admin de questões usa `Eye`, `Pencil` e `Trash2` nas ações de linha.
- Admin de provas, disciplinas e temas usam botões compactos com ícones para ações repetidas.
- Design system documenta o padrão de ações por ícone em tabelas.

---

## 2026-05-20 | Feature | sem commit

**Visualização de questão no admin**

- Admin de questões ganha ação Visualizar em cada linha da listagem.
- A visualização reutiliza o `app-questao-card`, preservando a renderização vista pelo aluno.
- Abaixo da questão, a modal exibe panorama administrativo com status, tipo, formato, disciplina, temas, vínculo de prova, gabarito, revisão e métricas.
- Regras de negócio documentam que a visualização administrativa deve reaproveitar a experiência do aluno.

---

## 2026-05-20 | Tweak | sem commit

**Tabela de questões sem coluna de prova**

- Removida a coluna Prova da listagem administrativa de questões para reduzir ruído visual.
- O vínculo com prova permanece disponível no drawer de criação/edição da questão.

---

## 2026-05-20 | Feature | 90dcc17

**Impersonação de usuário pelo admin ("Entrar como")**

- Admins podem logar como qualquer aluno diretamente pela lista de usuários.
- Edge Function `admin-impersonate` verifica papel admin via JWT, gera magic link com service role, e protege o email do owner contra impersonação.
- Audit log (`admin_impersonation_log`) registra todas as impersonações com IP, user agent, admin e alvo — visível apenas para admins via RLS.
- Sessão admin é salva no `sessionStorage` antes da troca; restaurada ao clicar "Voltar para minha conta".
- Banner âmbar visível em todo o dashboard durante impersonação, com nome do usuário e botão de retorno.
- Corrige bugs em migrations pré-existentes que impediam `db reset` local.

---

## 2026-05-20 | Tweak | sem commit

**Checkbox visual no admin**

- Criado o componente compartilhado `app-ui-checkbox` com visual próprio, foco acessível e variante de card.
- Admin de questões passa a usar o novo checkbox em temas e opções do formulário.
- Admin de provas passa a usar o novo checkbox nas opções de publicação/arquivamento e seleção de questões.
- Design system documenta o padrão de checkbox do sistema.

---

## 2026-05-19 | Feature | sem commit

**Simulado sem tipo de prova**

- Montagem de simulado ganha a opção Todos para sortear questões sem filtrar por tipo de prova.
- RPC `gerar_simulado_personalizado` passa a aceitar `p_tipo_questao` e `p_formato` nulos como ausência de filtro.
- Contagem de temas reaproveita o carregamento geral quando a opção Todos está selecionada.
- Regras de negócio documentam que o tipo de prova é opcional na montagem do simulado.

---

## 2026-05-19 | Fix | sem commit

**Loading ao trocar formato no montar simulado**

- Tela de montar simulado passa a exibir estado de carregamento específico ao alternar entre Nacional, Processual e Laboratório.
- Lista de temas mostra skeleton com mensagem contextual enquanto a contagem por formato recarrega.
- Ações sobre formatos e temas ficam bloqueadas durante a recarga para evitar interação com dados antigos.
- Regras de negócio documentam o comportamento esperado da recarga de temas por formato.

---

## 2026-05-18 | Feature | sem commit

**Formatos de provas extensiveis**

- Nova migration adiciona `origem`, `formato`, `rede`, `subtipo`, `publicada` e `arquivada` em `prova`, mantendo `tipo` como legado.
- Questoes passam a ter `tipo_questao`, com regra de banco exigindo `imagem_url` para laboratorio.
- Bucket `questao-imagens` e policies de storage foram formalizados para upload administrativo.
- RPC de simulado personalizado passa a gravar `origem = 'personalizado'` e filtrar por tipo de questao.
- Admin de provas passa a separar origem, formato, rede e subtipo, permitindo Nacional, Processual, Laboratorio e Multiestacoes.
- Admin de questoes permite marcar questao como Laboratorio e exige imagem nesse caso.
- Listagem de simulados no modelo Afya passa a alternar por formato via query param.

---

## 2026-05-18 | Docs | sem commit

**Plano de adaptacao para tipos de provas**

- Adicionado plano em `docs/plano-adaptacao-tipos-provas.md` para adaptar o app aos formatos Nacional, Processual e Laboratorio.
- Plano separa origem, formato pedagogico e instituicao/rede para manter compatibilidade futura com outros formatos da Afya e outras faculdades.
- Documento lista fases de schema, admin, laboratorio, experiencia do aluno, RPCs, testes e criterios de pronto.

---

## 2026-05-18 | Feature | sem commit

**Importacao de questoes com temas cadastrados**

- Prompt de questoes passa a incluir as disciplinas e temas cadastrados no banco para orientar a IA com opcoes reais.
- Importacao de questoes passa a aceitar `TEMA:`/`TEMAS:` e validar o nome contra os temas existentes, usando a disciplina para desambiguar quando informada.
- Questoes importadas com tema valido agora criam o vinculo em `questao_tema`, inclusive no fluxo de criar prova.
- Regras de negocio documentam que disciplina e tema seguem opcionais, mas nao devem ser inventados pela IA.

---

## 2026-05-18 | Fix | sem commit

**Ajustes visuais na criacao de provas**

- Corrigida a altura do botao Buscar na etapa de selecao de questoes do fluxo administrativo de provas.
- Removida a largura total do botao Concluir no rodape do drawer, mantendo o padrao dos demais botoes do sistema.

---

## 2026-05-18 | Fix | sem commit

**Travas de relacionamento e delecao administrativa**

- Nova migration bloqueia delecoes silenciosas de disciplinas, temas e questoes vinculadas por FKs `RESTRICT`.
- `tentativa_resposta.ordem_na_tentativa` passa a ser garantida e usada nas RPCs de iniciar, retomar, finalizar e gerar simulado personalizado.
- RPCs de tentativa voltam a usar `disciplina_id` e `prova_questao`, evitando referencias a colunas antigas removidas.
- Leituras regulares de questoes de prova no frontend passam a usar `prova_questao` como fonte canonica.
- Admin antecipa bloqueios de delecao com mensagens especificas para disciplina, tema, questao e prova.
- Regras de negocio documentam as travas de integridade esperadas.

---

## 2026-05-18 | Fix | sem commit

**Sparkline da última nota no início**

- Card de última nota passa a desenhar o sparkline em escala fixa de 0 a 100, evitando distorção visual quando as notas variam pouco.
- Linha usa apenas as notas recentes do histórico da tela inicial, em ordem cronológica.
- Design system documenta que sparklines de nota devem seguir escala percentual fixa.

---

## 2026-05-16 | Fix | sem commit

**Persistência do papel de administrador**

- Nova RPC `alterar_papel_usuario` centraliza a promoção e revogação de administradores.
- A alteração de papel deixa de depender de `UPDATE` direto em `profiles`, que era bloqueado pelo RLS e atualizava zero linhas sem erro visível.
- A tela de usuários passa a usar o perfil retornado pelo banco após a persistência.
- A regra de acesso documenta que papéis devem ser alterados pela RPC e que administradores não podem revogar o próprio acesso.

---

## 2026-05-16 | Infra | sem commit

**Histórico de migrations alinhado ao Supabase remoto**

- `supabase/migrations` foi sincronizado com o histórico real registrado no projeto remoto.
- Migrations locais duplicadas com timestamps antigos foram removidas do diretório ativo para evitar reaplicação indevida.
- `supabase db push --linked --dry-run` voltou a retornar `Remote database is up to date`.

---

## 2026-05-16 | Feature | sem commit

**Onboarding de novos usuários — tour inicial do dashboard**

- Nova tabela `user_onboarding_state` persiste status do onboarding por usuário, fluxo e versão com RLS e grants explícitos.
- Novo `OnboardingService` controla carregamento, avanço, retorno, pulo e conclusão do fluxo `dashboard_intro`.
- Novo `OnboardingTourComponent` compartilhado renderiza welcome com Poloca, spotlight desktop, bottom sheet mobile e fallback central.
- Welcome/final usam o Poloca raster (`funny.png`) em vez da versão vetorial inicial.
- Dashboard passou a orquestrar o onboarding e expõe alvos estáveis para Início, Simulados, Competitivo, Histórico e Perfil.
- CTA final direciona o aluno para o inicio do modulo de simulados, onde ele escolhe o tipo de treino.
- Storybook, testes unitários, docs de onboarding, design system, arquitetura, regras de negócio e inventário do Poloca atualizados.

---

## 2026-05-16 | Fix | sem commit

**Retomada de simulado personalizado e streak v2**

- Nova migration recria `retomar_tentativa` para remontar questões pela tabela `tentativa_resposta`, cobrindo provas regulares e simulados personalizados.
- `retomar_tentativa` preserva a ordem da tentativa com `ordem_na_tentativa` quando disponível.
- `get_streak_estudo_v2` foi recriada de forma mais defensiva para evitar falha ao inicializar estatísticas do usuário.
- Frontend ordena respostas retomadas pela ordem persistida da tentativa.
- Tela de execução passa a exibir a mensagem real de falha da retomada, em vez de sempre mostrar erro genérico de carregamento da prova.

---

## 2026-05-16 | Fix | sem commit

**Resultado pós-simulado com próximos passos de revisão**

- Tela de resultado agora destaca ações objetivas para revisar os erros, refazer em modo estudo e treinar o tema de menor aproveitamento.
- Empates entre temas com o menor aproveitamento agora são tratados como um conjunto de temas críticos, sem eleger um único tema arbitrariamente.
- Revisão aceita filtro `erros` e mostra apenas as questões respondidas incorretamente quando acionada a partir do resultado.
- Detalhe da prova passa a aceitar `modo=estudo` por query param para reduzir atrito no refazer guiado.
- `docs/business-rules.md` documenta a obrigatoriedade de próximos passos acionáveis após finalizar a tentativa.

---

## 2026-05-16 | Fix | sem commit

**Histórico com estados vazios e erros mais úteis**

- Histórico agora diferencia ausência de tentativas, filtros sem resultado e falhas de carregamento.
- KPIs, evolução e desempenho por tema exibem empty states acionáveis com CTA para começar simulado, limpar filtros ou tentar novamente.
- Filtros e insights só aparecem quando fazem sentido, evitando uma tela ambígua para quem ainda não concluiu tentativas.
- `docs/business-rules.md` documenta a necessidade de estados explícitos no histórico do aluno.

---

## 2026-05-16 | Fix | sem commit

**Continuidade de tentativa em andamento**

- `TentativaService` agora hidrata a tentativa ativa mais recente do usuário ao entrar no dashboard, mesmo após recarregar a página.
- Home e entrada de simulados passam a destacar um CTA de continuidade com progresso da tentativa em andamento ou pausada.
- Novo teste cobre a exibição do card de continuidade em `ProvasHomeComponent`.
- `docs/business-rules.md` documenta a priorização do fluxo de retomada.

---

## 2026-05-16 | Fix | sem commit

**Revisão de simulado personalizado — ordem das questões**

- Nova migration adiciona `tentativa_resposta.ordem_na_tentativa` para persistir a sequência sorteada das questões.
- RPC `gerar_simulado_personalizado` agora grava a ordem de cada questão usando `WITH ORDINALITY`.
- Visualização de simulado personalizado reordena as questões completas conforme a sequência da tentativa antes de renderizar a revisão.
- `database.types.ts` atualizado com a nova coluna.
- `docs/business-rules.md` documenta a regra de preservação da ordem sorteada na revisão.

---

## 2026-05-16 | Feature | sem commit

**Desafio diário — explicação após resposta**

- Hub competitivo agora exibe a explicação pedagógica da questão após o aluno responder o desafio diário.
- A explicação usa Markdown, mantendo o mesmo padrão visual das explicações de questões em modo estudo.
- Teste do `CompetirHubComponent` cobre a exibição da explicação quando o desafio respondido possui `explicacao`.
- `docs/business-rules.md` documenta a regra de explicação pós-resposta no desafio diário.

---

## 2026-05-16 | Feature | sem commit

**App do aluno — treino recomendado por tema fraco**

- Tela de resultado agora sugere um próximo treino com base no tema de menor aproveitamento da tentativa.
- Home e Histórico ganharam CTAs para treinar o tema fraco usando os dados de desempenho já carregados.
- Montagem de simulado aceita `temaId` ou `tema` via query params e pré-seleciona o tema recomendado.
- Treinos recomendados abrem em modo estudo com 10 questões por padrão.
- `docs/business-rules.md` documenta a regra de sugestão de treino após resultado.

---

## 2026-05-16 | Fix | sem commit

**Admin sidebar — footer estável**

- Corrigido o shell do admin para ocupar `100dvh` com overflow controlado.
- Sidebar agora mantém o footer (`Voltar ao app` e `Sair`) fixo dentro do viewport, enquanto o conteúdo principal rola separadamente.

---

## 2026-05-16 | Tweak | sem commit

**Admin Dashboard — visualização analítica**

### Frontend
- Dashboard admin redesenhado com KPIs compactos, ícones Lucide e layout responsivo.
- Uso de `ng2-charts`/Chart.js já instalados no app para gráficos de volume da plataforma, status das questões e movimento do dia.
- Novos sinais operacionais derivados do RPC `admin_get_stats`, incluindo banco publicado, fila editorial, tentativas por usuário e questões por prova.
- Painel de prioridades exibe alertas e sinais úteis para acompanhamento editorial e uso diário.

### Docs
- `docs/design-system.md` documenta o padrão de Admin Analytics.

---

## 2026-05-15 | Feature | 32e8198

**Módulo Competitivo — MVP completo**

### Frontend
- Nova rota autenticada `/dashboard/competitivo`
- Novo `CompetirHubComponent` com KPIs iniciais do módulo e ordem visual de implementação
- Sidebar e navegação mobile agora exibem o item `Competitivo` entre Simulados e Histórico
- Novo `GamificacaoService` com cache em signal para stats de XP
- Finalização de tentativa chama `conceder_xp_tentativa` e exibe toast de XP quando houver ganho
- Tela inicial agora exibe o KPI `XP da Semana` com nível e XP total
- Tela de perfil agora incorpora nível, XP, streak e placeholders de conquistas em uma seção única
- Rota antiga `/dashboard/perfil/competitivo` redireciona para `/dashboard/perfil`
- Tela inicial agora consome `get_streak_estudo_v2` e mostra recorde, protetores e próximo marco
- Perfil agora lista conquistas reais do catálogo MVP e diferencia bloqueadas/desbloqueadas
- Finalização de tentativa exibe toast quando uma conquista é desbloqueada
- Perfil ganhou controle de privacidade competitiva público/anônimo, salvo imediatamente
- Hub competitivo agora exibe ranking Global/Semana com posição do usuário
- Tela inicial ganhou `RankingStatusBarComponent` com posição global/semanal e XP da semana
- Tela inicial ganhou card de **Desafio Diário** com 3 estados: oculto (indisponível), CTA pendente, e feito (com XP ganho)

### Backend
- Migration `gamificacao_xp_base` com `gamificacao_evento`, `user_gamificacao_stats`, trigger de snapshot, RLS e RPCs `get_meu_xp`/`conceder_xp_tentativa`
- XP de tentativa segue cap diário de 500 XP, ignora modo visualização e usa chave idempotente por tentativa
- Migration `streak_v2_stats` preserva `get_streak_estudo`, adiciona `get_streak_estudo_v2` e atualiza streak/protetores no trigger de eventos
- Backfill inicial preenche streak atual, recorde e protetores a partir de tentativas já finalizadas
- Migration `conquistas_mvp` adiciona `conquista_catalogo`, `user_conquista`, seed de 5 conquistas iniciais e RPCs `get_minhas_conquistas`/`verificar_conquistas_usuario`
- `conceder_xp_tentativa` agora retorna conquistas recém-desbloqueadas
- Migration `perfil_competitivo_privacidade` adiciona `profiles.competir_publico` e sincroniza o snapshot `user_gamificacao_stats.competir_publico`
- Migration `ranking_competitivo_mvp` adiciona RPCs `get_ranking_global`, `get_ranking_semana` e `get_minha_posicao_ranking`
- Migration `ranking_is_me` reescreve `get_ranking_global/semana` com campo `is_me` e auto-inclui o usuário fora do top-N
- Migration `desafio_diario` cria tabelas `desafio_diario`/`desafio_diario_resposta`, RPCs `get_desafio_diario` e `responder_desafio_diario` com anti-cheat (campo `correta` omitido antes de responder) e XP idempotente
- Migration `conquistas_expandidas` adiciona 7 badges (streak_14/30, volume_25/50, precisao_80, desafio_diario_1/7) e expande `verificar_conquistas_usuario`
- Migration `security_perf_fixup` revoga acesso anon de todas as RPCs e adiciona índices nas FKs de `desafio_diario`, `desafio_diario_resposta` e `user_conquista`
- Migration `desafio_null_guard` adiciona validação de `p_alternativa_id IS NULL` na RPC de resposta

### Frontend (continuação — ranking, desafio e conquistas)
- Ranking com `is_me` destacado em azul e separador `···` entre posições não-consecutivas
- Seção "Desafio de hoje" com 4 estados: loading skeleton, indisponível, pendente e respondido (com correta/incorreta e estatística coletiva)
- `DesafioService` com parser robusto sem `any` e refetch pós-resposta para exibir `correta` nas alternativas

### Testes
- 33 novos testes (27 arquivos total, 372 testes): `desafio.service.spec.ts` (16), `competir-hub.component.spec.ts` (17)
- Fix dos mocks de `Profile` em `perfil.component.spec.ts` e `profile.service.spec.ts`

### Docs
- `docs/business-rules.md` documenta as primeiras regras de gamificação competitiva, Streak Freeze, conquistas MVP, opt-out e ranking

---

## 2026-05-13 | Feature | 1575d3f

**Páginas de erro — 404, 403 e 500**

Implementação das páginas de erro globais do frontend, com design amigável e tom médico.

### Frontend
- `ErrorStateComponent` (`shared/components/error-state/`) — componente reutilizável com badge colorido por código, ícone Lucide, título, mensagem, texto de detalhe em itálico e lista de ações configurável; acessível com `role="alert"`, `aria-live` e `aria-hidden` no ícone decorativo
- Página 404 `/` (wildcard) — "Página não diagnosticada": ícone `FileQuestionMark`, ações para voltar ao início e ver simulados
- Página 403 `/sem-permissao` — "Acesso restrito": ícone `ShieldAlert`, botão "Voltar" com fallback para `/dashboard` quando não há histórico de navegação
- Página 500 `/erro` — "Parada no servidor": ícone `ServerCrash`, botão de retry via `window.location.reload()`
- 404 dentro do shell autenticado (`/dashboard/**`) renderiza com sidebar e bottom-nav preservados
- Stories Storybook: `Erro404`, `Erro403`, `Erro500`, `SemAcoes`, `SemDetalhe`
- `app.routes.ts` atualizado — wildcards corrigidos em nível raiz e dentro do dashboard

---

## 2026-05-11 | Feature | 72146cb

**Módulo de Simulados — BoraMed (modelo Afya)**

Implementação completa do módulo central da plataforma: alunos acessam simulados autorais inspirados no modelo de avaliações médicas, com foco inicial em alunos da rede Afya.

### Frontend
- Página `/dashboard/provas` com cards por instituição
- Página `/dashboard/provas/afya` com listagem de simulados nacionais, filtros por tipo, período e ano (selects com truncamento)
- Página `/dashboard/provas/:id` (detalhe da prova) com contagem de questões e botão de iniciar
- Página `/dashboard/provas/:id/tentativa` (execução) com navegação entre questões, timer e pausa
- Página `/dashboard/provas/:id/resultado` com resumo de acertos, nota e distribuição por tema
- Componentes compartilhados: `ProvaCardComponent`, `QuestaoCardComponent`, `AlternativaItemComponent`, `ResultadoSummaryComponent`, `TentativaHeaderComponent`
- Componentes UI: `UiSelectComponent` com label, validação e dropdown acessível

### Backend (Supabase)
- 8 tabelas: `faculdade`, `prova`, `tema`, `questao`, `alternativa`, `questao_tema`, `tentativa`, `tentativa_resposta`
- RLS em todas as tabelas; tabelas de conteúdo apenas leitura para `authenticated`, sem acesso para `anon`
- 4 RPCs SECURITY DEFINER: `iniciar_tentativa`, `retomar_tentativa`, `pausar_tentativa`, `finalizar_tentativa`
- `finalizar_tentativa` idempotente: retorna resultado existente se já finalizada
- Seeds de demonstração: 1 faculdade, 3 temas, 3 provas, 5 questões com alternativas
- Todos os advisors de segurança resolvidos (auth_rls_initplan, missing index, bucket policy)
