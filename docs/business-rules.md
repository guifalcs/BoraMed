
# Regras de Negócio — BoraMed

## Materiais de Estudo

### Entidades

* **MaterialCategoria** — card do mural. Identificada por `slug` único. Contém título, descrição, ícone (nome Lucide), gradiente CSS e ordem de exibição.
* **MaterialTopico** — agrupamento opcional dentro de uma categoria (criado no schema, UI futura). FK nullable em `material_arquivo`.
* **MaterialArquivo** — um PDF armazenado no bucket privado `materiais`. Vinculado obrigatoriamente a uma categoria, opcionalmente a um tópico.

### Filtro por período

* Cada `material_arquivo` tem `periodo` (1–12, CHECK no banco). `NULL` = material geral, aparece em qualquer período filtrado.
* Na tela da categoria (`/dashboard/materiais/:slug`) o aluno filtra por período. O filtro abre pré-selecionado com o `profiles.periodo` do cadastro; sem período no perfil, abre em "Todos os períodos". A escolha não é salva.
* O admin define o período no upload e na edição do arquivo em `/admin/materiais`.

### Acesso e autenticação

* Categorias, tópicos e arquivos só são visíveis para **assinantes ativos** (`tem_assinatura_ativa() = true`). Admins têm acesso irrestrito (incluindo registros `ativo = false`).
* Alunos sem assinatura ativa são barrados pelo `lazySubscriptionGuard` antes de chegar à rota `/dashboard/materiais`.
* A visualização de PDF é feita via **signed URL temporária** (TTL 3600s), gerada on-demand ao clicar no arquivo. A URL expira; não há link permanente.
* O PDF abre dentro do app também no celular (iOS/Android), renderizado com pdf.js. Abrir fora do app só acontece como fallback, se a renderização falhar.

### Conteúdo

* Todos os materiais são **100% autorais**, produzidos pelo time do BoraMed. Nenhum material reproduz, transcreve ou adapta conteúdo oficial de instituições (Afya ou outras).
* Materiais no formato APG (Aprendizagem em Pequenos Grupos) seguem a lógica pedagógica do método, mas são independentes e não pertencem à Afya. Qualquer referência ao formato APG deve ser acompanhada de disclaimer de independência ("plataforma independente, sem vínculo com a Afya").
* Administradores fazem upload via painel `/admin/materiais`. O arquivo é armazenado no path `{slug-da-categoria}/{uuid}.pdf` dentro do bucket `materiais`.

### Regras de integridade

* `storage_path` é único por arquivo — não pode haver dois registros apontando para o mesmo caminho.
* Ao deletar um `material_arquivo`, o arquivo correspondente deve ser removido do bucket storage junto com o registro.
* Ao deletar uma `material_categoria`, todos os `material_arquivo` vinculados são removidos em cascata (ON DELETE CASCADE). O admin deve ser alertado antes de confirmar.
* `mime_type` de `material_arquivo` deve ser sempre `application/pdf` (enforced por CHECK constraint).

## Entidades Principais

### Questão

* Tipos: `nacional` | `processual` | `laboratorio`
* Período: 1 a 12 (semestres do curso médico; foco inicial em alunos da rede Afya)
* Questões de laboratório PODEM ter `imagem_url` (lâmina/figura), mas não é obrigatório: há questões conceituais de laboratório sem imagem, e o sorteio (`gerar_simulado_personalizado`) as inclui. A contagem por tema (`listar_temas_com_contagem`) e o gerador precisam aplicar os mesmos filtros — se divergirem, a tela promete questões que o sorteio não entrega.
* Questões fechadas de múltipla escolha têm as alternativas A a D obrigatórias e a E opcional (1 correta). A alternativa E só é gravada e exibida ao aluno quando tem texto ou imagem — em branco, ela não entra na questão e o aluno vê apenas A a D. Verdadeiro/falso usa V e F.
* Questões são autorais, criadas pelo time a partir dos temas, objetivos pedagógicos e formato das avaliações observadas. Não copiar enunciados, alternativas, imagens, gabaritos ou materiais oficiais de instituições.
* Na importação administrativa por IA, `DISCIPLINA` e `TEMA` são opcionais, mas quando informados devem corresponder exatamente a registros cadastrados. O prompt deve incluir as disciplinas e temas existentes para evitar classificação inventada pela IA.
* Questões importadas com `TEMA` válido devem ser vinculadas em `questao_tema`; sem tema, continuam válidas para provas, mas não entram em filtros de simulado por tema.
* Questões vinculadas a tentativas, desafios diários ou provas não devem ser deletadas diretamente; usar arquivamento/status quando for preciso remover da experiência do aluno.
* A visualização administrativa de questão deve reutilizar a mesma renderização do aluno e exibir abaixo um panorama com status, classificação, vínculos, gabarito, revisão e métricas.

#### Formatação do texto (enunciado, apoio e explicação)

`enunciado`, `enunciado_apoio` e `explicacao` são renderizados como **Markdown**. O acervo segue um padrão único de formatação, aplicado em massa pela migration `20260818120000_normalizar_formatacao_questoes` e obrigatório para todo conteúdo novo:

* **Parágrafo separado por linha em branco.** Quebra de linha simples é ignorada pelo Markdown e cola os blocos; sempre `\n\n`.
* **Máximo de ~4–5 linhas por parágrafo** (~420 caracteres). Textos maiores são cortados em fim de frase, nunca no meio.
* **Tópico é lista Markdown de verdade** (`- item`), com linha em branco antes do primeiro e depois do último item. Marcador `•`, travessão ou hífen no meio da frase não vira tópico na tela — vira texto corrido.
* **Enumerações separadas por ponto-e-vírgula** e blocos de dados de exame (`Rótulo: valor. Rótulo: valor.`) viram lista.
* **Rótulos de seção** (`Mecanismo cobrado:`, `Exame físico:`, `Exames laboratoriais:`, `Justificativa:`, `Distratores:`, `Referências bibliográficas:`) abrem parágrafo próprio.
* **A imagem é renderizada ANTES do enunciado.** O texto nunca deve dizer que a imagem está "abaixo" ou "a seguir" — sempre "acima". Enunciados vindos de PDF costumam trazer o sentido invertido.
* Itens em numeral romano (`I.`, `II.`, …) e assertivas ficam cada um em seu parágrafo; a normalização em tempo de exibição continua em `formatarEnunciado` (`shared/utils/`), que é complementar e idempotente.

### Recurso e Anulação de Questões

Três conceitos independentes, todos configurados no admin no criar/editar questão:

* **Recurso (`questao.recurso_texto`):** texto livre com o recurso da faculdade (anulação/modificação da questão). É apenas informativo: sempre que a questão aparece (execução, revisão, admin), o aluno vê um botão para ler o texto. Cadastrar recurso **não** anula a questão por si só.
* **Anulação global (`questao.anulada`):** marcação do admin. A questão continua **visível e respondível** (o aluno pode responder e ver o gabarito para estudar), mas **não conta em nenhuma métrica** daqui pra frente — nota, acertos, `taxa_acerto`/`vezes_respondida` da questão e distribuição por tema. Notas de tentativas já finalizadas e consolidadas **não** são recalculadas retroativamente; a exclusão vale para novas consolidações e para as agregações por tema/histórico (que leem o estado atual da questão).
* **Anulação pelo aluno (`tentativa_resposta.anulada_usuario`):** durante uma tentativa ativa (simulado ou estudo), o aluno pode anular uma questão por conta própria num botão discreto e bem indicativo, para que ela **não conte nas métricas daquela tentativa**. Reversível até a finalização.

Regras de combinação:

* **Só questões sem recurso cadastrado e não anuladas pelo admin podem ser anuladas pelo aluno.** Havendo recurso, o botão de anular não aparece — o aluno apenas visualiza o texto.
* Quando a questão está anulada pelo admin **e** tem recurso, a faixa exibida indica a anulação e permite ler o recurso (o "porquê").
* A validação de quem pode anular é server-side na RPC `anular_questao_usuario` (bloqueia questões com recurso ou já anuladas pelo admin).
* Exclusão das métricas segue o predicado canônico `(questao.anulada OR tentativa_resposta.anulada_usuario)`, aplicado em `finalizar_tentativa`, `consolidar_pontos_tentativa`, `montar_resultado_tentativa` (distribuição por tema), `get_historico_kpis` e `get_desempenho_por_tema`.
* A tela de resultado sinaliza quantas questões foram anuladas e ficaram fora da nota.

### Simulado

* Gerado sob demanda pelo aluno
* Configuração: tipo de prova opcional + tema(s) + quantidade
* Quantidades disponíveis: 5, 10, 15, 20, 30
* Ordem das questões: sempre aleatória
* Provas regulares usam `prova_questao` como fonte canônica de vínculo e ordem das questões.
* A ordem sorteada deve ser persistida em `tentativa_resposta.ordem_na_tentativa` para que a revisão mantenha a mesma sequência da tentativa
* A retomada de qualquer tentativa deve remontar as questões a partir de `tentativa_resposta`, pois simulados personalizados não têm questões vinculadas diretamente à prova sintética
* Se existir tentativa com status `em_andamento` ou `pausada`, a home e a área de simulados devem priorizar um CTA de continuidade para levar o aluno direto de volta à execução
* Ao trocar o formato na montagem de simulado, a lista de temas deve entrar em estado de carregamento e bloquear ações sobre temas até a nova contagem ser retornada
* A montagem de simulado deve permitir a opção sem tipo de prova, sorteando questões ativas dos formatos disponíveis para montagem: processual e laboratório
* Provas prontas exibidas ao aluno devem listar apenas treinos nacionais; processuais e laboratório ficam restritos ao fluxo de montagem personalizada.
* Na listagem de treinos nacionais, a prova que o aluno já concluiu recebe um selo discreto (ícone de check, texto no hover). "Concluída" = existe tentativa `finalizada` do próprio aluno, excluindo modo `visualizar` — ver gabarito não conta como ter feito a prova. Tentativa `em_andamento`/`pausada` não marca o selo.
* Ao montar simulado, o sorteio deve priorizar questões ainda não entregues ao usuário dentro dos filtros escolhidos; questões já vistas só entram aleatoriamente quando as inéditas acabam.
* O histórico de questões já entregues ao usuário é derivado de `tentativa_resposta` vinculada às tentativas do próprio usuário, excluindo modo `visualizar`.
* **Questões equivalentes (aberta × fechada):** questões gêmeas — mesma questão em formatos diferentes (fechada convertida em discursiva) — compartilham `questao.grupo_equivalencia_id`. O aluno **nunca** recebe as duas variantes no mesmo simulado (dedup: uma por grupo). O rodízio/priorização de inéditas trata o grupo como **uma única questão lógica** (`coalesce(grupo_equivalencia_id, id)`): fez a fechada ⇒ a discursiva gêmea também conta como "já vista", e vice-versa. A priorização segue soft (o pool nunca seca).
* **Troca de formato durante a prova:** onde existe gêmea, o aluno pode trocar a questão pela variante do outro formato sem sair da execução (`trocar_formato_questao_tentativa`). Regras: só em prova não-nacional (é onde existem gêmeas), só com a questão **intocada** (não respondida e não enviada — depois disso a discursiva já consumiu correção de IA e a fechada já pode ter revelado o gabarito em modo estudo), nunca para uma gêmea que já esteja na mesma tentativa, e nunca para gêmea arquivada/anulada pelo admin. A troca reescreve `tentativa_resposta.questao_id` da linha: ordem na prova, marcação de revisão e anulação do aluno seguem a questão; o rascunho de texto é descartado (o enunciado muda). Resultado, revisão, nota, distribuição por tema e stats de questão derivam de `tentativa_resposta`, então acompanham sozinhos. Modo `visualizar` não oferece troca.
* **Revisão de conversão (admin):** questões convertidas em massa carregam `questao.revisao_conversao='pendente'` — flag discreta, invisível ao aluno e sem efeito no sorteio. Serve só para curadoria: a aba de questões do admin mostra contador/quick-filter "a revisar" e badge por linha; o sócio confere e marca como `'revisada'`.
* **Eliminar alternativas durante a resolução:** o aluno pode riscar as alternativas que já descartou, só para organizar o raciocínio. Três caminhos para a mesma ação: botão `X` no hover da alternativa (mouse), `Shift` + `A`–`E` / `1`–`5` (teclado) e segurar a alternativa por 500ms (toque). É apoio visual e nada mais — não conta como resposta, não vai para o banco, não aparece em resultado, revisão, nota ou estatística de questão. O estado fica no `sessionStorage` do navegador (`bm_eliminadas_<tentativa_id>`), sobrevive a um F5 no meio da prova e é apagado ao finalizar. Invariante: a alternativa marcada não pode ser riscada e a riscada não pode ser marcada — para escolher uma alternativa riscada é preciso restaurá-la antes. Riscar não fica disponível em modo `visualizar`, em questão discursiva, nem depois que o gabarito aparece na tela (modo estudo já respondido) — nesses casos as riscas somem.
* **Grifar o texto da questão (marca-texto):** durante a resolução o aluno pode grifar trechos do enunciado, do texto de apoio e das alternativas, em **qualquer cor do espectro**, como faria numa prova impressa. A paleta traz quatro atalhos (amarelo, verde, azul, rosa) e um botão que abre uma **grade com 44 cores** (10 matizes × 4 luminosidades + 4 neutros) cobrindo o círculo de cores; as cores escolhidas na grade viram atalho (as 4 mais recentes) e ficam salvas em `bm_grifo_paleta`, que é preferência do aluno e sobrevive à tentativa. **A cor do texto grifado é calculada por contraste** (luminância WCAG): pastel fica com texto escuro, cor escura inverte para branco — sem isso, escolher um roxo forte apagaria o enunciado que se quis destacar. O estojo é um dock flutuante escondido na borda direita, empilhado sobre a aba do widget de suporte — guardado, aparece só a ponta e ele desliza para fora no hover; o modo é explícito (botão ou atalho `G`, que vale também na revisão) porque no toque a seleção de texto disputa o gesto com o long press que risca alternativa — com o marca-texto na mão, quem manda é a seleção. **Atalhos `G` e `Shift + G`:** com texto selecionado, `G` grifa o trecho na cor em uso e `Shift + G` apaga — os dois na hora, sem precisar pegar a ferramenta antes e **sem trocar a que está na mão** (é uma passada, não uma troca de ferramenta). Sem seleção, cada um entrega a sua ferramenta: `G` o marca-texto (na última cor usada), `Shift + G` a borracha; apertado com a própria ferramenta já na mão, guarda. **Com a borracha na mão, `G` devolve a caneta em vez de guardar tudo** — quem pede o marca-texto quer grifar, e ter de clicar numa cor depois anularia o atalho. O botão principal do estojo segue a mesma regra. `B` e `E` não servem de atalho porque respondem alternativa. Valem nas duas telas e são ignorados dentro de campo de texto, com diálogo aberto e **fora de uma tentativa** — o card de questão também renderiza no admin e no gabarito público (`/visualizar`), onde não há grifo para salvar. Com o modo ativo, **o cursor vira a própria ferramenta em cima do texto que aceita pintura** — caneta com a ponta na cor carregada (qualquer que seja, com o contorno clareando em cor escura), bloco para a borracha —, e é o aviso de onde o marca-texto pega; selecionar um trecho grifa na cor escolhida; a borracha apaga o que estiver sob a seleção e "limpar" zera a questão atual. Regra do marca-texto de verdade: a última passada manda — grifar por cima com outra cor substitui a anterior no trecho coberto. É apoio de leitura e nada mais — não conta como resposta, não vai para o banco, não aparece em resultado, revisão, nota ou estatística de questão. O estado fica no `localStorage` do navegador (`bm_grifos_<tentativa_id>`, formato v2 com a cor em hex — payload v1, com as quatro cores por nome, ainda é lido e traduzido; teto de 200 trechos por questão), sobrevive a F5 e a pausar/retomar a tentativa, **sobrevive à finalização** e chaves de tentativas com mais de 30 dias são varridas sozinhas. Com o marca-texto na mão, um clique limpo na alternativa segue respondendo; só o clique que termina uma seleção é ignorado. **`Esc` guarda o marca-texto**, na prova e na revisão; com diálogo aberto, o primeiro `Esc` fecha só o diálogo. **Clique em lugar nenhum guarda o marca-texto** — seguram a caneta na mão o próprio estojo, qualquer controle (alternativa, navegação, finalizar) e o texto grifável; o resto é fundo de tela. Um arrastar que começa no texto e termina fora não conta: o que decide é onde o toque começou. Âncora do grifo: intervalo de caracteres dentro do bloco (enunciado/apoio/alternativa), não nó do DOM — por isso ele reancora sozinho quando o Markdown re-renderiza. A pintura usa a CSS Custom Highlight API; navegador sem suporte mostra a prova normal, sem a pintura.
* **Escrever à mão na questão (lápis):** durante a resolução o aluno pode desenhar por cima do cartão da questão e na área cinza em volta, com caneta, dedo ou mouse. Cabeçalho, menu lateral e barra de baixo ficam de fora; os botões da área cinza (marcar, anterior, próxima, grade) continuam funcionando com o lápis na mão. O lápis fica no mesmo dock do marca-texto, e só uma das duas ferramentas fica na mão por vez. Com ele ativo o toque desenha e **não responde**; guardado, o desenho continua à vista e a prova responde normalmente. **Para sair do lápis:** `Esc`, tocar fora da folha (cabeçalho, menu) ou o botão Fechar; a dica acima da barra diz isso. Rolar a página ou terminar um traço em cima do cabeçalho não guarda. **Atalhos:** `L` lápis e `Shift + L` borracha (repetir a tecla guarda) valem sempre; com o lápis na mão, `P` pincel, `F` formas, `T` texto, `V` mover, `Ctrl + Z` desfaz e `Ctrl + Shift + Z` refaz. Todos são ignorados em campo de texto e com diálogo aberto. `Shift` ao desenhar faz quadrado, círculo ou linha a cada 45°. **Ferramentas:** lápis, pincel transparente (cor e espessura próprias, para não pintar a questão de preto), formas (retângulo, círculo, seta e linha; o botão repete a última usada), texto digitado (tocar num texto pronto reabre para corrigir; vazio apaga), mover e borracha, que apaga o traço inteiro. **Forma automática:** segurar parado por meio segundo no fim do traço troca o desenho torto pela forma (linha, seta feita num traço só, retângulo, triângulo, losango, círculo, elipse); o primeiro desfazer devolve o traço original. Desenho menor que 40 px nunca vira forma (é letra), e na dúvida o traço fica como está. Com o pincel vale só a linha reta. **Estilo:** cinco espessuras, três cores na barra e um painel com grade, vermelho/verde/azul, hex e as cores já usadas na prova. Desfazer e refazer guardam até 50 passos por questão, inclusive o limpar. A barra fica em pé, na margem, a partir de 768 px, e em duas fileiras no celular. **Caneta e dedo:** até a caneta aparecer, um dedo desenha e dois rolam ou dão zoom; depois do primeiro toque dela, só ela escreve e o dedo rola (a palma apoiada não risca); a exceção é a ferramenta de texto, que o dedo continua abrindo. É rascunho provisório: fica no `sessionStorage` (`bm_desenho_<tentativa_id>_<questao_id>`), sobrevive a um F5, é apagado ao finalizar e some ao fechar a aba. Não vai para o banco, não aparece na revisão nem conta em nota ou estatística. Limite conhecido: a posição é em pixels do cartão, então se a largura mudar (girar o celular) o texto quebra em outro lugar e o desenho não acompanha.
* **Grifos na revisão pós-prova:** o que o aluno grifou durante o simulado continua à vista na revisão (`/revisao`), por cima da prova já corrigida. Ali o estojo **só oferece borracha e limpar** — grifar na revisão misturaria o que foi marcado sob o relógio com o que foi marcado depois, já lendo o gabarito. O estojo só aparece se existir algum grifo salvo. Como a revisão lista a prova inteira numa página só, ali o "limpar" vale para **todos os grifos da revisão** e pede confirmação — "esta questão" seria ação destrutiva com alvo invisível, já que o estojo flutua sobre uma lista com todas elas. Na execução, onde há uma questão na tela, o alvo continua sendo ela, sem confirmação. O clique fora guarda a ferramenta também na revisão, pela mesma regra da execução. E quando não sobra grifo nenhum ela é guardada sozinha: o estojo some junto, e a borracha na mão deixaria o cursor preso no texto sem botão para desligar. A revisão de prova sem tentativa (`/visualizar`, gabarito público) não tem grifo nenhum.
* Uma vez iniciado, o tempo corre
* Pode ser pausado e retomado (estado salvo no banco)
* Não pode ser refeito com as mesmas questões na mesma ordem

### Resultado

* Calculado ao finalizar o simulado
* Nota: % de acertos
* Exibe gabarito com alternativa correta destacada
* Histórico visível apenas para o próprio aluno
* Histórico deve deixar explícito quando ainda não há tentativas concluídas, quando filtros zeram os resultados e quando houve falha de carregamento
* No histórico, período, tipo, favoritos e busca afetam a evolução e a lista das últimas 50 tentativas; indicadores e desempenho por tema representam o acumulado e devem indicar esse escopo. A lista pagina 10 itens e informa quando o total acumulado excede os registros carregados.
* A comparação da evolução usa a primeira e a última nota do recorte, em pontos percentuais; não deve ser apresentada como previsão ou tendência estatística. Tentativa finalizada sem nota aparece como “Sem nota”.
* Falha parcial no histórico preserva os indicadores disponíveis. Tentar novamente busca dados sem sair da página. Falha ao favoritar reverte a escolha e informa o aluno; sucesso invalida o cache do histórico.
* Quando houver distribuição por tema, o sistema sugere um próximo treino focado no tema de menor aproveitamento
* Quando múltiplos temas tiverem o mesmo menor aproveitamento, o resultado deve comunicar o conjunto de temas críticos sem eleger arbitrariamente um único pior tema
* Treinos recomendados abrem a montagem de simulado com o tema pré-selecionado e modo estudo quando o objetivo for revisão
* Ao finalizar uma tentativa, a tela de resultado deve oferecer próximos passos objetivos, incluindo a revisão dos erros e o refazer em modo estudo
* Na linha final de ações do resultado, o botão secundário de impressão com gabarito fica à esquerda e o CTA primário `Revisar e anotar` fica à direita
* Anotações de revisão pertencem sempre ao par `tentativa_id + questao_id` do próprio usuário. A mesma questão em outra tentativa não deve exibir nem herdar a anotação anterior.
* Anotações ficam disponíveis apenas na revisão de tentativas finalizadas. A execução cronometrada do simulado não deve exibir editor de anotação para não competir com resposta, timer e navegação.
* Uma anotação só pode ser criada para questão que realmente exista em `tentativa_resposta` daquela tentativa. A validação deve ser server-side e protegida por RLS/RPC.

### Impressão de simulados (levar consigo)

* O aluno pode imprimir / salvar em PDF qualquer simulado — pronto (Afya/autoral) ou montado — por uma tela dedicada (`/imprimir/simulado/:provaId`), fora do layout do dashboard.
* A impressão usa o recurso nativo do navegador (`window.print()` + `@media print`); não há geração de PDF no servidor nem dependência externa.
* **Integridade do gabarito:** o gabarito e as explicações só entram no material impresso quando o aluno **já finalizou** aquela prova (ou é admin). Antes disso, imprime-se apenas o enunciado e as alternativas — preserva a mesma regra de segurança da revisão (`get_revisao_prova`) e protege ranking/gamificação. A RPC `get_simulado_impressao` aplica essa decisão server-side (`correta`/`explicacao` retornam nulos quando não liberado).
* **Montado para impressão:** ao escolher "Apenas imprimir" na montagem, o sistema sorteia as questões via `gerar_simulado_impressao` **sem criar prova nem tentativa** (histórico permanece limpo). O conjunto não é resolvível no app nem persiste além da sessão do navegador.
* O sorteio do montado para impressão aplica **os mesmos filtros da geração normal** (`gerar_simulado_personalizado`): formato da prova, temas, **formato da questão (Objetivas / Discursivas / Misto)**, **uma questão por grupo de equivalência** (a fechada e a gêmea discursiva nunca saem juntas) e prioridade para questões inéditas. Laboratório não exige imagem, como na contagem por tema.
* **Gabarito no montado para impressão (exceção à regra acima, decisão de 11/11/2026):** como esse conjunto nunca vira prova, a regra "após finalizar" o deixaria sem gabarito para sempre. Imprimir montado já é exclusivo do Avançado, que vê o gabarito de qualquer questão do acervo no modo estudo e na revisão, então a RPC devolve o gabarito (letra, explicação, referência, resposta padrão das discursivas) e a opção "Gabarito ao final" vem habilitada, desmarcada por padrão.
* Seções opcionais antes de imprimir: espaço de marcação na questão, cartão-resposta (folha de bolhas), gabarito ao final e explicações no gabarito (estas duas só quando o gabarito está liberado), além de mostrar/ocultar imagens e tamanho da fonte.
* Em midia de impressao, controles e sidebar de configuracao nao podem reservar espaco na folha; o conteudo impresso deve zerar offsets responsivos e ocupar toda a area imprimivel tambem em iPad/Safari.
* **Paginação:** questões que cabem na área útil de uma folha devem ficar inteiras. Questões maiores continuam nas páginas seguintes sem ocultar texto; nesse caso, alternativas, figuras com legenda e linhas de resposta devem permanecer inteiras quando couberem em uma folha. Uma alternativa maior que a folha também pode continuar na próxima página. O fluxo principal de questões e explicações usa blocos em `@media print`, com proteção de quebra no componente de questão e nos blocos internos, sem altura fixa ou recorte. Validação e comando de regressão em [Impressão de simulados](impressao-simulados.md).

### Gamificação Competitiva

* XP é concedido somente após tentativa finalizada e nunca no modo `visualizar`
* XP é creditado **no servidor**, dentro de `consolidar_pontos_tentativa` — o ponto em que a nota fecha (chamado por `finalizar_tentativa` e por `consolidar_correcoes_tentativa`). Não depende de o cliente chamar `conceder_xp_tentativa`: fechar a aba logo após finalizar não faz mais a prova ficar sem XP
* A RPC `conceder_xp_tentativa` continua existindo para o front dar o retorno visual — devolve o XP do evento já gravado (`ja_concedido`) e se foi creditado agora (`concedido_agora`, janela de 10 min)
* Cada tentativa concede XP uma única vez por chave idempotente `tentativa:{tentativa_id}`
* **Sem cap diário**: toda tentativa vale o XP que calculou, quantas provas o aluno fizer no dia. O teto antigo de 500 XP/dia zerava silenciosamente as provas seguintes e foi removido
* Streak v2 considera dias de atividade com tentativa ou desafio diário
* Streak atual permanece válido se o último dia ativo foi hoje ou ontem
* Streak Freeze é consumido automaticamente quando há exatamente 1 dia perdido e o aluno tem protetor disponível
* Um protetor é ganho a cada 7 dias consecutivos completos, com máximo de 2 armazenados
* Conquistas MVP: primeira tentativa, streak 3, streak 7, volume 10 e precisão 70
* Conquistas desbloqueadas são registradas uma única vez por usuário
* Ranking futuro deve medir atividade por XP, nunca percentual de acerto
* Dados competitivos públicos exigem opt-out visível para o aluno em Perfil
* Alunos com opt-out continuam acumulando XP e conquistas, mas devem aparecer como anônimos em rankings
* Ranking competitivo MVP tem recortes Global (`xp_total`) e Semana (`xp_semana_atual`)
* Ranking não expõe e-mail; usa nome completo quando público ou `Anônimo` quando privado
* Desafio diário deve renderizar `imagem_url` e `imagem_legenda` quando a questão possuir imagem, incluindo questões de laboratório.
* Desafio diário deve exibir explicação pedagógica após a resposta quando a questão possuir `explicacao`
* No desafio diário, selecionar uma alternativa não registra a resposta. O estudante pode trocar a escolha antes de **Confirmar resposta**; durante o envio, troca e novo envio ficam bloqueados.
* Se a RPC confirmar a resposta e a recarga da correção falhar, o desafio permanece respondido e oferece **Atualizar correção**, sem reenviar a resposta. Uma resposta prévia em outra aba não é atribuída à alternativa recém-tentada.
* Ranking mostra posição pessoal e total do período selecionado; falhas de carregamento não são apresentadas como ranking vazio ou XP zero. Privacidade permanece gerenciável no Perfil.
* **Cidades do BoraMed (18/12/2026):** painel "BoraMed pelo Brasil" no Competitivo (coluna do desafio). A métrica é qualitativa: **taxa de acerto** da cidade nos simulados (`tentativa` com `status='finalizada'` e `total_questoes>0`, histórico todo, cidade = `profiles.faculdade_unidade`; taxa = `round(100*sum(acertos)/sum(total_questoes),1)`). Uma cidade só entra no ranking com **no mínimo 2 estudantes distintos com simulado finalizado e 50 questões respondidas** (constantes `v_min_estudantes`/`v_min_questoes` no RPC); o piso de estudantes evita expor o aproveitamento de uma pessoa só e o de questões evita taxa de amostra minúscula. As demais cidades aparecem só como chips ("E também em"), ordenadas pelo nº de perfis no servidor. Não se exibe quantidade de estudantes nem de questões em lugar nenhum, nem no payload, para que a vitrine não revele o tamanho de cada cidade. O RPC `get_ranking_cidades()` (`SECURITY DEFINER`, só `authenticated`) devolve `total_cidades`, `minha_unidade`, `ranking[{unidade, taxa_acerto}]` e `outras[unidade]` — nunca ids ou nomes — e conta também perfis privados (`competir_publico=false`), já que nada individual é exposto. Estudantes sem unidade não entram.
* Desafio diário não deve depender de `questao.dificuldade`, pois a classificação de dificuldade foi removida do schema de questões.

### Comentários Públicos por Questão (removido)

* Removido do produto em 27/12/2026 por falta de uso (2 comentários desde junho). As tabelas `questao_comentario*` e as RPCs seguem no banco, sem tela que as use.

## Fluxos Principais

### Onboarding de Novos Usuários

* O onboarding aparece apenas para usuários autenticados que ainda não concluíram nem pularam o fluxo ativo.
* O estado é privado por aluno e persistido por `flow_key` + `flow_version`.
* O usuário pode pular o onboarding a qualquer momento.
* Onboarding não concede XP, conquista, streak ou qualquer recompensa competitiva.
* Falha ao carregar ou salvar onboarding não bloqueia o dashboard.
* O CTA final do fluxo inicial direciona o aluno para o inicio do modulo de simulados, onde ele escolhe o tipo de treino.

### Gerar Simulado Processual ou Laboratório

1. Aluno seleciona tipo (processual ou laboratório)
2. Seleciona período
3. Seleciona tema(s)
4. Define quantidade de questões
5. Sistema sorteia questões do banco respeitando filtros
6. Aluno responde na ordem apresentada
7. Ao finalizar: exibe resultado com gabarito

### Treinos Nacionais no Modelo Afya

1. Aluno navega pela lista de simulados autorais disponíveis
2. Filtra por período e ano
3. Abre o simulado e responde
4. Ao finalizar: exibe resultado com gabarito

### Hist?rico e an?lise de desempenho

* O hist?rico do aluno deve permitir recortes por per?odo de tempo e por formato de treino.
* Os formatos filtr?veis no hist?rico acompanham os formatos pedag?gicos ativos: nacional, processual e laborat?rio.
* Simulados personalizados devem continuar aparecendo no hist?rico com o formato da prova gerada, preservando navega??o para resultado e revis?o.

### Suporte

* O aluno pode abrir chamados e acompanhar o hist?rico de mensagens pelo widget de suporte.
* Chamados resolvidos bloqueiam novas respostas at? serem reabertos.
* Chamados resolvidos s? podem ser reabertos por administradores pelo painel do admin; o aluno n?o tem essa op??o (se ainda precisar de ajuda, deve abrir um novo chamado).
* Ao reabrir, o status volta para `aberto` e uma mensagem de auditoria fica registrada no hist?rico do chamado.
* Quando a equipe reabre um chamado, o aluno recebe uma notifica??o informativa.

## Calend?rio de Refer?ncia (Foco Inicial Afya)

Uso interno como refer?ncia de produto. N?o apresentar como calend?rio oficial, parceria ou representa??o da Afya.

* **N1** (processual): semana 4?5 do semestre
* **P1** (laboratório): semana 6
* **N2** (processual): semana 10–11
* **P2** (laboratório): semana 12
* **Prova Nacional** : semana 14–15

## Regras de Acesso

* Plataforma fechada: apenas alunos cadastrados
* Cadastro: manual por ora
* **Cadastro exige unidade Afya e período (1º a 12º).** Os dois viajam no metadata do `signUp` e são gravados pelo trigger `handle_new_user()`, que descarta silenciosamente valor fora da lista/intervalo (metadata é do cliente; valor inválido não pode abortar a criação da conta).
* **Perfil sem unidade ou sem período é cobrado ao entrar na plataforma**, por modal obrigatório no dashboard (sem Esc, sem fechar no backdrop). O modal mostra só o campo que falta e grava apenas o que pediu, sem sobrescrever o campo já preenchido. Enquanto ele está aberto, avisos, onboarding e paywall ficam suprimidos.
* Na tela de perfil, período é obrigatório para `estudante_medicina`; tipos legados (médico, residente, cursinho, ensino médio, outro) podem permanecer sem período.
* Dados de desempenho: privados por aluno
* Admin: Arthur e Guilherme têm acesso total
* Na criação administrativa de provas, os detalhes, as questões importadas e as questões existentes selecionadas ficam somente no rascunho do navegador até a confirmação final em **Salvar prova**. A gravação é transacional: se qualquer validação ou inserção falhar, nenhuma prova, questão, alternativa, tema ou vínculo é persistido.
* Alterações de papel (`aluno`/`admin`) devem passar pela RPC `alterar_papel_usuario`, nunca por `UPDATE` direto em `profiles` no cliente.
* Apenas administradores podem alterar papéis, e um administrador não pode revogar o próprio acesso.
* Suspensões de usuários devem passar pelas RPCs `admin_banir_usuario` e `admin_desbanir_usuario`, nunca por `UPDATE` direto em `profiles` no cliente.
* Um usuário suspenso permanece autenticado apenas para acessar a página fixa `/conta-suspensa` e o suporte. As demais rotas privadas devem redirecionar para a página de suspensão.
* Tabelas de estudo, gamificação, notificações, avisos e administração devem ter policy restritiva que bloqueia perfis suspensos. Tabelas e RPCs de suporte permanecem acessíveis para abertura e acompanhamento de solicitações.
* Administradores suspensos não contam como `admin` ou `super_admin` em funções de autorização. Nenhum administrador pode suspender a própria conta, e `super_admin` não pode ser suspenso.
* Telas de aluno acessadas por impersonação devem usar o usuário autenticado efetivo como escopo; consultas de histórico/tentativas devem filtrar `user_id` explicitamente e gravações em `tentativa_resposta` devem passar por RPC que valida o dono da tentativa.
* Buckets públicos de imagens podem expor arquivos por URL pública, mas não devem permitir listagem ampla de objetos pelo cliente.
* Métricas individuais de um usuário (tentativas, XP, atividade, assinatura, pagamentos) são visíveis apenas para administradores, exclusivamente via RPC `admin_get_metricas_usuario` (SECURITY DEFINER, exige `is_admin()`); nenhuma policy de SELECT cross-user é aberta nas tabelas `assinatura`, `pagamento` ou `gamificacao_evento` para o cliente.

### Monitoramento de acessos (contas compartilhadas)

* Cada acesso à conta é registrado em `acesso_log` com IP, país, rótulo de dispositivo e id de dispositivo do navegador. As fontes são o trigger de `auth.sessions` (login e troca de IP) e o heartbeat `registrar_acesso` do app (a cada 30 min de uso).
* A coleta é **declarada na política de privacidade** ("dados técnicos: endereço IP, tipo de navegador e sistema operacional, coletados automaticamente para segurança e diagnóstico") e limitada a 180 dias de retenção.
* A finalidade atual é **exclusivamente observação**: nenhuma sessão é expirada, nenhum acesso é bloqueado e nenhum usuário é avisado ou penalizado automaticamente por indício de compartilhamento.
* Os dados são visíveis apenas para administradores, em `/admin/acessos`, via as RPCs `admin_get_acessos_resumo`, `admin_get_acessos_usuario` e `admin_get_redes_multiconta` (SECURITY DEFINER, exigem `is_admin()`). A tabela tem RLS admin-only para SELECT e nenhuma policy de escrita.
* Acessos gerados por impersonação de admin carregam o IP do admin e são marcados `impersonado`; ficam fora de todas as análises (contagens de IP, rede, dispositivo, país, login e sobreposição). O detalhe do usuário mostra quantas janelas foram ignoradas por esse motivo.
* A marcação é feita casando a sessão criada pelo magic link com `admin_impersonation_log`: **mesmo IP e mesmo user agent** do admin, na janela de 15 min do registro de auditoria. Só tempo não basta — marcava como suporte o login real do aluno logo em seguida, o que esconderia compartilhamento verdadeiro.
* A sessão inteira herda a marca pelo `session_id`: refresh de token com troca de IP e heartbeats do app dentro da impersonação também ficam de fora. Janela impersonada e janela real nunca são consolidadas na mesma linha.
* O indício forte de compartilhamento é **sobreposição de janelas de acesso em redes diferentes e dispositivos diferentes**. Contagem alta de redes, isolada, não é conclusiva: CGNAT de operadora móvel e wi-fi de faculdade inflam o número legitimamente.
* Os termos de uso **não** proíbem hoje o compartilhamento de conta. Qualquer medida futura contra contas compartilhadas depende de incluir antes a cláusula de conta pessoal e intransferível.

## Integridade de Dados

* Toda entidade acadêmica (prova, questão, disciplina, tema) pode ser deletada pelo admin; a regra é preservar o histórico do aluno, nunca bloquear a exclusão.
* Deleções administrativas passam pelas RPCs `admin_deletar_prova`, `admin_deletar_questao`, `admin_deletar_disciplina` e `admin_deletar_tema` (SECURITY DEFINER, exigem `is_admin()`), nunca por `DELETE` direto no cliente.
* Prova: delete físico. Antes do delete, um trigger grava `tentativa.prova_snapshot` (nome/tipo/origem/formato) e o FK `tentativa.prova_id` vira `NULL`. O histórico, o resultado e a retomada de tentativas em andamento continuam funcionando; o app exibe o nome do snapshot com selo "prova removida".
* Questão: delete físico quando nunca foi usada por aluno; soft delete (`status='deletada'` + `apto_desafio_diario=false`) quando há respostas de tentativa ou desafio diário — a revisão dos alunos permanece intacta e a questão sai do banco, das provas e dos sorteios.
* Disciplina: delete físico; questões e temas vinculados ficam sem disciplina (`SET NULL`).
* Tema: delete físico; subtemas sobem para o pai do tema removido e as questões apenas perdem a marcação (`questao_tema` em cascade).

## Questões Abertas (Discursivas) com Correção por IA

* `questao.formato = 'resposta_aberta_curta'` identifica discursivas. O gabarito aberto vive em 3 colunas SECRETAS (`resposta_modelo`, `pontos_chave`, `criterios_correcao`) — sem SELECT grant para `authenticated`; leitura só via RPC (mascarado como NULL em `modo='simulado'`, igual a `alternativa.correta`).
* Resposta do aluno: rascunho editável via `salvar_resposta_texto` (sobrevive a F5); envio DEFINITIVO via `enviar_resposta_aberta` (trava a edição, marca `enviada_em` e cria `resposta_correcao` pendente). Limite de 3.000 caracteres.
* Correção por IA: edge function `corrigir-resposta-aberta`, uma resposta por chamada, claim idempotente, 2 retries; provider por env (`AI_GRADING_PROVIDER`: `openai-compat` para OpenRouter/OpenAI/Gemini, ou `fake` determinístico). Cap diário por usuário (`AI_GRADING_DAILY_LIMIT`, default 200).
* **A IA é motor adicional, não dependência**: sem IA configurada/disponível, a correção vira `sem_ia`, a questão sai do denominador da nota e a resposta padrão continua visível ao aluno.
* Nota por pontos: cada questão vale 0–100 (`tentativa_resposta.pontos`; MC = `correta`×100). Expressão canônica das agregações: `coalesce(tr.pontos, (tr.correta)::int*100)`. Nota da tentativa = soma de pontos / `total_pontuaveis` (= total − `sem_ia`). Não respondida = 0 no denominador. Dados antigos ficam corretos por coalesce, sem backfill.
* Simulado: a tela de resultado bloqueia até as correções resolverem (poll 3s + re-disparo), com timeout de 90s que força `sem_ia`. Estudo: correção síncrona inline com feedback + resposta padrão.
* Threshold de "acerto" para stats/erradas/temas: pontos ≥ 70 (mesmo limiar visual do app). XP: base = pontos/10 (tentativas antigas: acertos×10), concedido só após a nota consolidar.
* Desafio diário não sorteia discursivas (fluxo síncrono não combina com latência/custo de IA).
* Conversão fechada→aberta é reversível: as alternativas ficam preservadas no banco e são ignoradas pelo formato.
* Simulado personalizado: formato das questões é escolha do aluno (`fechadas` default | `discursivas` | `misto`).

## Aurora (chat)

* Aba **Aurora** (`/dashboard/aurora`) para Essencial e Avançado. O gratuito vê o item bloqueado, com convite para assinar.
* Nos dois planos: tirar dúvidas, ver desempenho e notas, revisar os próprios erros e pesquisar na web. Só no Avançado: montar simulado e criar flashcards pela conversa. Quem barra é o servidor.
* **Limite por gasto, nunca por mensagens:** sessão de 5 h e semana (vira na segunda, 00:00 de Brasília). Começa em 8% do líquido de cada plano e muda em `/admin/ia`. O aluno vê porcentagem e horário de volta, nunca dinheiro. A correção de discursivas não conta nesse limite.
* Teto mensal geral de gasto do chat. Se estourar, o chat para e a correção continua.
* A questão só entra na conversa depois que a tentativa termina: durante a prova, a Aurora não ajuda a responder.
* 5 mensagens seguidas fora do assunto: pausa de 10 minutos. Urgência ou crise: SAMU 192 e CVV 188, sem contar para a pausa.
* **Avaliação:** 5 estrelas com relato opcional, uma por correção e uma geral por semana, que o aluno pode mudar. O relato da correção leva junto a resposta e a correção; o geral nunca leva conversa.
* O admin vê uso, gasto e avaliações, **nunca o texto das conversas**. O aluno apaga as próprias conversas quando quiser.
* Detalhes: [`aurora-chat.md`](aurora-chat.md).

## Flashcards

* **UI (10/11/2026):** biblioteca com títulos completos, origem/privacidade, ação de estudar e criação visível; abas acessíveis e falhas com retry. Estudo separa revelar/avaliar da navegação; o progresso conta avaliações, não cards visitados. Embaralhar pede confirmação quando há respostas. Reforço usa somente os erros da rodada; **Refazer deck completo** restaura a coleção original. O resultado é explicitamente local à rodada.
* **Editor:** campos associados a labels, imagens opcionais e seleção limitada a 2 MB; upload impede salvar/trocar de card, gravação bloqueia o formulário, falha mantém conteúdo e sair com alterações pede confirmação. Detalhes e antes/depois: `docs/ui/flashcards.md`.

* Três origens de deck: **oficiais** (criados pelo admin, na aba de admin ou pelo MCP de conteúdo com `oficial=true`, `user_id IS NULL` + `oficial=true`), **da comunidade** (decks de usuários com `publico=true`) e **meus decks** (privados ou públicos do próprio usuário).
* Escrita de usuário SOMENTE via RPCs `SECURITY DEFINER` (`flashcards_criar_deck`, `flashcards_atualizar_deck`, `flashcards_excluir_deck`, `flashcards_toggle_like`); admin cria/atualiza deck oficial via RPC atômico `flashcards_admin_salvar_deck_oficial` (exclusão direta por policy). Leitura exige assinatura ativa (exceto decks próprios).
* Deck oficial tem estado de **rascunho**: só fica visível para alunos quando `publico=true` (admin publica explicitamente no editor). Vale para decks e cards (policy de SELECT exige `publico`).
* Limites: título 3–120 chars, descrição ≤ 500, frente/verso do card 1–2.000 chars, 1–200 cards por deck, 50 decks por usuário. Título/descrição passam por filtro de linguagem inapropriada.
* Likes: só em decks públicos não-oficiais; o dono PODE curtir o próprio deck (comunidade e "Meus decks"); exige usuário não banido e assinatura ativa (admin dispensa assinatura); contagem denormalizada (`likes_count`) recalculada por trigger; UI atualiza de forma otimista no feed.
* Feed da comunidade (`flashcards_feed`): ordenação por recentes ou mais curtidos, paginado (limite ≤ 100).
* **Período:** `flashcard_decks.periodo` (1 a 12) é opcional; `NULL` = deck geral, que aparece em qualquer período filtrado (mesma regra dos materiais). O filtro da biblioteca vale para as três abas: Oficiais e Meus decks filtram a lista já carregada, a Comunidade filtra no servidor (`p_periodo` em `flashcards_feed`) porque é paginada. As RPCs de criar/atualizar têm uma sobrecarga com `p_periodo`; a versão sem o parâmetro preserva o período do deck.
* Imagens de cards no bucket `flashcard-imagens` (público, 2 MB, webp/png/jpeg). URLs de imagem são validadas server-side (P0014): precisam apontar para o bucket em host Supabase e, para usuários, para a própria pasta `user/{uid}/` — imagem externa é rejeitada.
* Limpeza de imagens órfãs: ao salvar/excluir deck, o frontend compara as URLs antes/depois e remove do bucket (Storage API, best-effort) as imagens que deixaram de ser referenciadas — o Supabase bloqueia DELETE direto em `storage.objects`, então a limpeza é client-side via as policies de DELETE do bucket (dono da pasta/admin). Falha na limpeza não bloqueia a operação principal (órfão eventual é aceitável).
* Execução do deck: flip frente/verso, aluno marca acerto/erro por card, acompanha contadores de acertos × erros durante a sessão e vê percentual ao final (contagem só em memória — sem persistência de resultado por card no MVP). A tela de conclusão sugere até 3 outros decks (oficiais + comunidade) para continuar estudando.

## Caderno de Erros

* **UI (09/11/2026):** **Começar revisão** percorre as questões pendentes da página atual (até 100), mantendo a ordem da lista. Cada questão mostra sua posição e o avanço na fila; acesso direto sem fila é avulso. Acerto revela gabarito/explicação e move para dominada; erro mantém pendente. A revisão avulsa não altera notas das tentativas.
* **Pendentes / Dominadas** são estados exclusivos da lista. Limpar filtros de busca/tipo/tema preserva o estado selecionado. Indicadores do topo continuam globais, não são recalculados pelos filtros da lista.
* **Gerar simulado com erros:** temas e no máximo um tipo específico são enviados à RPC existente. Sem tipo selecionado, usa todos os tipos permitidos pelo acesso. A busca por enunciado e a seleção de múltiplos tipos bloqueiam o botão com instrução de ajuste, pois a RPC não recebe esses filtros. Pode retornar menos questões que a quantidade pedida se o pool for menor. Detalhes da revisão visual em `docs/ui/caderno-erros.md`.
* Backend em `20260918120000_caderno_de_erros.sql`. Recurso de assinante: gate `tem_assinatura_ativa()` (gratuito fica de fora, também bloqueado no frontend via `lazyNivelPagoGuard` na rota `/dashboard/caderno-de-erros` e `NavItem.requerPago` no menu); tier essencial só vê questões nacionais (`questao.tipo_questao = 'nacional'` — ver nota abaixo sobre `formato_prova`).
* "Errada" usa a mesma convenção de acerto do histórico/desempenho: `coalesce(tr.pontos, tr.correta::int*100) < 70`, olhando só a resposta MAIS RECENTE do aluno por questão, em tentativa `finalizada` e `modo <> 'visualizar'`, excluindo `tr.anulada_usuario`/`questao.anulada`. **Questões discursivas (`resposta_aberta_curta`) ficam fora do Caderno de Erros por enquanto** — `get_caderno_erros`/`get_caderno_erros_resumo` filtram `q.formato <> 'resposta_aberta_curta'` — mesmo que o aluno tenha errado uma; entram no escopo numa fase futura.
* **"Dominada" expira em 30 dias sem novo movimento** (mesmo prazo do grifo/marca-texto): passado isso, a questão some da lista "Dominadas" e, se ainda for erro pela resposta mais recente, volta a "pendente" sozinha. Sem cron — é filtro no `LEFT JOIN` de `get_caderno_erros`/`get_caderno_erros_resumo` (`ces.atualizado_em < now() - interval '30 days'`), a linha continua no banco.
* Estado por aluno/questão vive em `caderno_erro_status` (`pendente`/`dominada` + `ultima_redo_correta`/`ultima_redo_em`). RLS só permite SELECT (dono ou admin); toda escrita é via RPC `SECURITY DEFINER` — a tabela não tem grant de INSERT/UPDATE/DELETE para `authenticated`.
* **Lista agrupada por tema principal** (accordion colapsado por padrão, evita virar parede de cards com volume alto): `get_caderno_erros` devolve `tema_principal` — cascata `questao_tema.principal` → primeiro tema alfabético → `disciplina.sigla` → `tipo_questao` — além do array `temas` completo. A cascata existe porque 91% das questões nacionais em prod (checado 18/09) não têm tema nenhum e 47% nem disciplina; sem ela, quase todo erro nacional cairia junto num "Sem tema" gigante. Buscando por texto, a lista some do agrupamento (fica plana).
* **Gate de tier essencial usa `tipo_questao = 'nacional'`, NUNCA `formato_prova`** — checado em prod: `formato_prova` está NULL em 100% das questões ativas (nenhum fluxo de import o preenche), então gatear por ele deixaria o Caderno de Erros vazio pra todo aluno Essencial.
* RPCs: `get_caderno_erros` (lista com filtros de tema/disciplina/tipo/status, busca por texto no enunciado via `ilike` e paginação server-side — `p_pagina`/`p_por_pagina`, máx. 100/página, `total_count` via window function), `get_caderno_erros_resumo` (KPIs: pendentes, por tipo, tema mais fraco — mesmo corte ≥3 de `get_desempenho_por_tema` —, dominadas nos últimos 7 dias), `get_questao_para_refazer` (questão para responder avulso), `responder_questao_avulsa` (corrige server-side só formatos determinísticos — `resposta_aberta_curta` não é suportado — e faz upsert em `caderno_erro_status`, sem gravar `tentativa`/`tentativa_resposta`), `marcar_questao_dominada` (upsert manual de status).
* `get_questao_para_refazer` mascara `alternativa.correta` (sempre `null`) e toda a narrativa de gabarito (`explicacao`, `referencia`, `resposta_modelo`, etc.) — nada disso é revelado antes do aluno responder. O gabarito só chega na resposta de `responder_questao_avulsa`; a tela de refazer reconstrói o destaque visual localmente a partir de `alternativa_correta_id`.
* `gerar_simulado_personalizado` ganhou o parâmetro opcional `p_apenas_erros` (default `false`, sem quebrar chamadas existentes): quando `true`, monta o simulado só com o pool de questões erradas pendentes do aluno; exige assinatura ativa mesmo no plano gratuito (o crédito único de "montar simulado" do free tier não cobre esse modo). O nome da prova fica "Simulado dos meus erros - N questões" e aparece assim no Histórico (removida a troca hardcoded por "Simulado Personalizado" que existia em `historico.service.ts` para toda prova `origem='personalizado'`).
* `sincronizar_caderno_erro_status_pos_tentativa(p_tentativa_id)`: chamada fire-and-forget pelo client logo após `finalizar_tentativa` (`TentativaService.finalizar`), para QUALQUER tentativa. Se uma questão que já era erro rastreado for respondida certa nesta tentativa real, vira `dominada`; se errar de novo, volta a `pendente`. No-op para questão que nunca foi erro (não polui a tabela). `get_caderno_erros` filtra `ur.nota < 70 OR ces.questao_id IS NOT NULL` (não só `ur.nota < 70`) por causa disso — senão uma questão dominada por essa via (nota real já ≥ 70) sumiria de "Dominadas" mesmo com `status='dominada'`.

## Gabaritos Extraoficiais

* Recurso **gratuito para todos os níveis de acesso**, mas **ver as respostas exige conta**. Guia operacional e técnico em `docs/gabaritos-extraoficiais.md`.
  * A lista (`/gabaritos`) e o link de cada gabarito (`/gabaritos/:slug`) são públicos. Sem login, o link mostra a vitrine: prova, contagens, respostas borradas e convite para criar conta ou entrar.
  * O gabarito completo fica em `/dashboard/gabaritos/:slug`, e a RPC com as respostas não executa para anon.
  * Depois do cadastro ou do login, o aluno é levado direto ao gabarito que abriu.
* Só admin cadastra, edita, publica e exclui. Rascunho nunca é visível para aluno ou visitante (RPCs públicas filtram `status = 'publicado'`; a tabela não tem grant para `anon`).
* **Cadernos:** uma prova pode ter de 1 a 12 cadernos (versões A/B, Azul/Verde…), cada um com **nome** (o da capa) e **folha de respostas própria**; todos com o mesmo número de questões e de alternativas. Com mais de um, o aluno **escolhe o caderno antes de ver qualquer resposta** (nunca é escolhido por ele), e a conferência de nota e as marcações são por caderno. Nomes são obrigatórios e únicos. Prova de um caderno só não mostra seletor. Renomear um caderno não muda o link dele.
* Conteúdo publicado: tipo de prova, período, semestre, data, número → letra, anulada, "em análise", área e comentário autoral da equipe. **O enunciado da prova não é publicado.**
* Todo gabarito é rotulado **extraoficial** até a equipe marcar "conferido com o oficial". Toda tela exibe o aviso de que o oficial é o da instituição e de que o BoraMed não tem vínculo com a Afya.
* Nota do aluno = (acertos + anuladas) / (total − em análise). Anulada pontua para todos; em análise fica fora da conta. Calculada no cliente, e as marcações ficam só no aparelho.
* O slug (link público) é gerado na criação e nunca muda. Republicar não renova `publicado_em`.
* O aviso aos alunos do período é opcional na publicação e tem dois canais, cada um **uma única vez** por gabarito. Um canal só conta como enviado se ao menos um aluno recebeu; senão o admin reenvia depois em "Avisar alunos agora".
  * **App:** notificação para todos os alunos do período (papel `aluno`, não banido, e-mail confirmado).
  * **E-mail:** no máximo **50** por gabarito, com alunos de fora de Ipatinga primeiro e, dentro de cada grupo, o último acesso mais recente primeiro. Excedentes não recebem e-mail. Respeita descadastro, banimento e confirmação de e-mail.
* As telas de gabarito não exibem selo "Grátis"; a gratuidade é comunicada na landing.
* O menu do app mostra o selo "Novo" em Gabaritos quando há publicação nas últimas 24h.
* O MCP editorial tem CRUD completo de gabaritos, inclusive cadernos (exceção à regra de autoria do MCP).

## Minhas Notas (dimensões de nota por período)

* Recurso **gratuito para todos os níveis de acesso**. Guia completo em `docs/minhas-notas.md`.
* O aluno vê só o regulamento **publicado do período do perfil**. Sem período, a tela pede o período ali mesmo; período sem regulamento mostra quais já estão disponíveis.
* Regulamento = eixos → dimensões (cognitiva + habilidades e atitudes, ou dimensão única) → avaliações com pesos (partes opcionais, como APG 20 + 15). A nota é lançada na menor parte.
* Aprovação: `nota_minima`% (70) **em cada dimensão, sem compensação**; dimensão única, 70 no total. Exame especial só na cognitiva dos eixos que o preveem, com cognitiva entre `nota_minima_exame`% (40) e 70 e prática ≥ 70. A frequência mínima aparece nas regras, mas não entra na conta.
* Lançamento: 0 a peso da avaliação, até 2 casas, só no regulamento publicado do próprio período. Vazio apaga. "Apagar minhas notas" zera as do período. As notas são privadas do aluno.
* Insights: falta uma avaliação → nota exata ("Tire 11,5 na Prova N3"); faltam várias → média exigida no que falta + meta da próxima avaliação + leitura do ritmo; 70 impossível na cognitiva com exame → mira nos 40 do exame. Metas são arredondadas para cima.
* Só um regulamento publicado por período: publicar outro arquiva o anterior. O aviso no sino sai uma vez por regulamento.
* Toda tela diz que é uma calculadora independente e que a nota oficial é a do portal da faculdade. Nada sugere vínculo com a Afya.
* O MCP editorial tem CRUD completo de regulamentos (exceção à regra de autoria do MCP).

## Público-Alvo

* **Primário** : alunos de medicina do 1º período em instituições da rede Afya
* **Secundário** : demais períodos de medicina da rede Afya
* **Expansão** : outras instituições de ensino médico após validação do MVP

## Diferencial Competitivo

* Foco em formatos de avaliação pouco atendidos por bancos genéricos (processuais, laboratório e multiestações)
* Personalização granular: aluno monta o simulado exatamente com o que precisa estudar
* Competição por consistência de estudo e XP, sem confronto direto por acurácia

## Monetização

* **Modelo**: freemium com três níveis de acesso. `/dashboard/*` é acessível a
  qualquer autenticado; o que muda é o que cada nível pode fazer lá dentro.
  Admins/super_admins têm acesso de `avancado`.

### Níveis de acesso

A fonte da verdade é `public.nivel_acesso(uid)`, função TOTAL que devolve
`gratuito | essencial | avancado` (nunca NULL). `assinatura_tier()` é derivada
dela e mantém o contrato antigo (NULL para quem não paga).

| Recurso | Gratuito | Essencial | Avançado |
|---|---|---|---|
| Treinos nacionais (`prova.formato = 'nacional'`) | até 2 tentativas | sem limite | sem limite |
| Provas processual / laboratório / integradora | não | não | sim |
| Montar simulado personalizado | **1 vez**, com o acervo inteiro | **não** | sem limite |
| Impressão em PDF | não | sim | sim |
| Materiais de estudo | não | não | sim |
| Flashcards | não | não | sim |
| Conecte sua IA (ChatGPT/Claude), limite de 200 pontos/dia | não | não | sim |
| Caderno de Erros | não | sim (só nacional) | sim |
| Histórico e revisão das próprias tentativas | sim | sim | sim |
| Desafio diário | sim | sim | sim |
| Competitivo / ranking | sim | sim | sim |
| Correção da Aurora (discursivas) | sim, dentro das 3 tentativas | sim | sim |

> **Conecte sua IA** (`docs/mcp-aluno.md`): exclusivo do Avançado, com teto
> diário de 200 pontos por aluno (consultas pesam 1, gerar simulado/revisar
> tentativa/criar deck pesam 5). Fica atrás da flag `environment.mcpAluno` no
> front e `MCP_ALUNO_ABERTO` na Edge Function; fora delas só admin usa, e
> `/planos` e a landing só citam o recurso com a flag ligada.

> **A inversão gratuito × Essencial é deliberada.** Montar simulado é o único
> recurso que o grátis tem e o Essencial não. O que separa os dois planos é o
> **teto de tentativas**, não o catálogo: o gratuito monta uma vez na vida, o
> Essencial treina sem limite no conteúdo que ele vende (nacional pronto).
> Decisão de produto de 08/09/2026 — não "consertar" liberando o Essencial no
> montador sem passar pelo Guilherme.

* **Teto do plano gratuito**: `limite_tentativas_gratuitas()` (hoje 3),
  **vitalício**, não por período, e dividido em **dois baldes independentes**:

  | Balde | Limite | RPC que debita | Função de saldo |
  |---|---|---|---|
  | nacional (treino PRONTO) | `limite_tentativas_gratuitas_nacional()` = 2 | `iniciar_tentativa` | `tentativas_gratuitas_restantes_nacional()` |
  | montado (simulado do aluno) | `limite_tentativas_gratuitas_montado()` = 1 | `gerar_simulado_personalizado` | `tentativas_gratuitas_restantes_montado()` |

  `limite_tentativas_gratuitas()` é DERIVADA (soma dos dois), para o total nunca
  divergir dos baldes. `tentativas_gratuitas_restantes()` continua sendo o saldo
  total e é o que o banner de tentativas exibe.

* **Cap global por cima dos baldes**: cada saldo é
  `greatest(0, least(limite_do_balde − usadas_do_balde, 3 − usadas_no_total))`.
  O segundo termo existe para a conta legada que já queimou 3 tentativas
  nacionais na regra antiga não ganhar uma 4ª de brinde ao estrear o montador.
* **Como os baldes são medidos**: `prova.origem = 'personalizado'` marca a prova
  sintética que só `gerar_simulado_personalizado` cria. Os conjuntos são
  disjuntos por construção — prova personalizada não tem linha em
  `prova_questao`, então `iniciar_tentativa` nunca a aceita (P0004). Não há
  coluna de contador nem backfill: o cálculo varre o histórico de `tentativa`,
  e quem usou a plataforma como assinante e depois churnou chega em 0.
* **O simulado montado do gratuito sorteia do acervo INTEIRO** — nacional,
  processual e laboratório, objetivas ou discursivas. É a amostra grátis do
  Avançado, limitada a uma única geração. Consequência assumida: uma tentativa
  discursiva por conta gratuita consome correção da Aurora (custo de IA).
* **O que debita**: `iniciar_tentativa` com `modo <> 'visualizar'` (balde
  nacional) e `gerar_simulado_personalizado` (balde montado). Sem estorno, mesmo
  se o aluno abandonar a prova. `retomar_tentativa` é outra RPC e nunca debita
  de novo.
* **`listar_temas_com_contagem` é `SECURITY DEFINER`** por causa disso: o RLS de
  `questao` exige `tem_assinatura_ativa()`, e sem o DEFINER a tela de montar
  abriria com 0 questões em todo tema para o gratuito. A função devolve apenas
  contagem agregada por tema, nunca conteúdo de questão.
* **Onde o gate vive**: dentro das RPCs `SECURITY DEFINER` (a escrita direta em
  `tentativa` já é revogada de `authenticated`), mais o RLS de
  `questao`/`alternativa` (`tem_assinatura_ativa()`) e de
  materiais/flashcards (`tem_acesso_avancado()`). Os guards Angular são
  conveniência de navegação, não a fronteira de segurança.
* **Erros**: `P0015 tier_upgrade_required` (recurso de plano superior — no
  montador, hoje só o Essencial), `P0016 free_limit_reached` (balde do gratuito
  esgotado; esgotar um balde não esgota o outro), `P0009
  subscription_required` (gate binário legado, hoje só nas RPCs de impressão).
  Os três abrem paywall na UI.
* **Guards Angular**: `/dashboard/simulados/montar` usa o `montarSimuladoGuard`,
  que barra **apenas** o essencial — não o `tierAvancadoGuard`. O gratuito sem
  crédito entra na tela e vê o aviso ali; barrar a rota esconderia o recurso de
  quem está justamente no momento de decidir assinar.
* **Leitura**: abrir o sino marca todas as notificações como lidas, sem clicar
  em cada uma. Catálogo e regras das automáticas em `docs/notificacoes.md`.
* **Validade na caixa**: notificação in-app lida deixa de ser exibida 7 dias
  depois da leitura (`notificacoes.lida_em`), para a caixa não acumular
  histórico. Não lida nunca expira, e nada é apagado do banco.
* **Pesquisas in-app**: formulários exibidos como modal na entrada do app
  (`/admin/pesquisas`), com os mesmos segmentos dos avisos e uma janela
  opcional (`pesquisa.encerra_em`). **Responder nunca é obrigatório** — fechar,
  Esc ou "Agora não" dispensam a pesquisa de vez para aquele usuário; perguntas
  podem ser marcadas como obrigatórias, mas só valem para quem escolheu
  responder. Uma resposta por aluno por pesquisa, sem edição depois de enviada.
  Pergunta deixada em branco não vira linha, então "não respondeu" e "respondeu
  vazio" não se confundem no resultado. A partir da primeira resposta a
  estrutura fica congelada: mudar as perguntas exige duplicar a pesquisa.
* **Prioridade dos modais na entrada**: dados obrigatórios → tour de onboarding
  → aviso → pesquisa. Nunca dois ao mesmo tempo; a pesquisa é a última da fila
  porque é a única que pede algo em troca de nada.
  Só um deles por entrada: o que ficou para trás nem é buscado e aparece na
  próxima (exceção: dados obrigatórios e tour, que são o mesmo primeiro acesso).
  Se a pessoa já abriu outro modal, o automático espera ele fechar. Regra
  técnica em `docs/design-system.md`, "Um modal por vez".
* **Segmentação de comunicação**: avisos (`avisos.segmento`) e notificações
  in-app (`admin_enviar_notificacao(p_segmento)`) filtram por nível
  (`todos | pagantes | gratuitos | essencial | avancado`), para conteúdo de
  assinante não chegar em quem não paga. O broadcast alcança apenas
  `papel = 'aluno'` não banido com e-mail confirmado.
* **Gateway**: Mercado Pago com **checkout embutido** na plataforma (Payment
  Brick + Checkout API, ver ADR-029). O aluno paga sem sair do BoraMed; os
  dados de cartão são digitados em campos seguros (iframes) do Mercado Pago —
  o BoraMed segue fora do escopo PCI.
* **Pagamento único (semestral, e o Pix do mensal)**: à vista, sem
  renovação automática — cartão (só no semestral, em até 3x sem juros; teto no front e na edge, e o "sem juros" é configurado na conta do Mercado Pago), Pix (expira em 30min) ou boleto (3 dias) via edge
  `mp-processar-pagamento` → `POST /v1/payments`. O acesso é concedido por
  `frequency` meses (`proxima_cobranca = now + N meses`). Preço sempre do
  banco (nunca do cliente), idempotência por `attempt_id`/`X-Idempotency-Key`,
  rate limit de 5 tentativas/15min por usuário **e por tipo de meio** (cartão
  x Pix/boleto: o teto existe contra card testing, então recusas no cartão
  nunca bloqueiam o Pix), bloqueio 409 com acesso ativo.
  A assinatura (`mp-processar-assinatura`) segue a mesma regra: o teto conta
  só tentativas de cartão e a mensagem do 429 aponta o Pix de 1 mês.
  Cada tentativa vira uma linha em `pagamento_intencao` (o frontend acompanha
  por polling; RLS "select own").
* **Recusa de pagamento (nov/2026)**: ninguém pode ficar sem saber o motivo
  nem sem uma saída. Dados de produção mostraram o padrão: o aluno repete o
  mesmo cartão em segundos e a 2ª/3ª tentativa vira `cc_rejected_high_risk`;
  e o cartão "em análise" (`in_process`) é recusado pelo antifraude ~1 min
  depois, quando o aluno muitas vezes já fechou a tela. Regras:
  - Mensagem por `status_detail` (mapa em `core/models/mp-status-detail.map.ts`,
    cobre a tabela oficial do MP); a copy diz o que fazer, não só "tente de
    novo". Erro técnico de edge (401, `invalid form_data`, 429...) nunca chega
    cru: `core/models/checkout-erros.ts` traduz.
  - Recusa de **cartão** oferece **"Pagar com Pix"** em 1 clique (gera o Pix
    pela mesma edge, só com o e-mail da conta), no checkout e na tela de
    status. Falta de limite num plano de vários meses também aponta os planos
    mensais (`/planos?ciclo=mensal`).
  - O banner de recusa rola para a vista (no celular ele fica acima do Brick).
  - Cupom aplicado fica guardado na aba (`sessionStorage`) e é reaplicado ao
    voltar ao checkout depois de uma recusa; é limpo na aprovação.
  - Cartão ainda em análise (intenção `pendente` de cartão com menos de
    15 min) gera aviso no checkout para não pagar de novo, e nesse caso o Pix
    não é oferecido (risco de cobrança dupla).
  - A tela de status em análise pede para manter a página aberta (~1 min),
    reconsulta ao voltar para a aba e, depois de 2 min, libera o aluno para
    fechar. A última intenção recusada vira banner no próximo checkout.
* **Mensal no cartão via Asaas (implementado, desligado em produção)**: com
  `assinaturaCartaoAsaas` ligado, o cartão do mensal sai do Mercado Pago e vai
  para a página do Asaas; Pix e semestral não mudam. Ver `docs/asaas-assinatura.md`.
* **Mensal = assinatura no cartão + Pix avulso** (desde 17/12/2026; foi
  pagamento único de 07/2026 a 12/2026). Os dois planos mensais têm
  `plano.recorrente = true`:
  - **Cartão** assina: `mp-processar-assinatura` cria um preapproval **sem
    plano associado**, `status: authorized`, com o card token do Brick, o
    Device ID no header `X-meli-session-id` e `external_reference` único. O
    Mercado Pago cobra todo mês; o aluno cancela, pausa, reativa ou troca o
    cartão em Minha assinatura (`mp-gerenciar-assinatura`, que também envia o
    Device ID na troca).
  - **Pix** paga 1 mês avulso, sem renovação: `mp-processar-pagamento` aceita
    plano recorrente só com `payment_method_id = pix` (cartão e boleto dão 400).
    É a saída de quem não tem cartão ou teve o cartão recusado: a recusa da
    assinatura oferece "Pagar 1 mês com Pix" em 1 clique.
  - **Cupom na assinatura do Mercado Pago não vale** (o preapproval cobra
    sempre o preço cheio): com cupom aplicado, o Brick mostra só o Pix.
  - **Cupom na assinatura do Asaas vale pelo período do cupom**
    (`cupom.meses_desconto`, padrão 1, editável em `/admin/cupons`): as N
    primeiras cobranças saem com desconto e depois a assinatura volta ao preço
    cheio. A comissão do responsável conta só sobre essas N cobranças. Em
    compra única (Pix do mensal, semestral) o cupom segue valendo sobre o valor
    da compra. Detalhes em `docs/asaas-assinatura.md`.
  - A UI identifica a recorrência pelo `assinatura.mp_preapproval_id`, não
    pelo `plano.recorrente` (o mesmo plano pode ter sido pago por Pix).
  - Preapprovals anteriores a 17/12/2026 pertencem à conta antiga do Mercado
    Pago e estão todos cancelados ou pendentes; não há assinante legado ativo.
* **Planos**: definidos na tabela `plano`, com `tier` (`essencial`/`avancado`),
  preço e frequência por linha, ajustáveis sem deploy — ou seja, o preço muda
  por `UPDATE` direto em produção, sem passar por migration. Catálogo em
  2026-08-02 (**confirmar em produção antes de usar estes números** — é dado,
  não schema, e já mudou pelo menos uma vez sem deixar rastro em migration):

  | slug | tier | preço | período |
  |---|---|---|---|
  | `essencial-mensal` | essencial | R$ 23,90 | 1 mês |
  | `essencial-semestral` | essencial | R$ 83,40 | 6 meses |
  | `mensal` | avancado | R$ 69,90 | 1 mês |
  | `semestral` | avancado | R$ 299,40 | 6 meses |

  **Promoção (coluna `plano.preco_original_centavos`, desde 2026-11-25):**
  quando preenchida, é o preço cheio exibido riscado com o selo de promoção
  (landing, `/planos`, checkout). O valor cobrado é sempre `preco_centavos`.
  Quando o mensal de um tier custa por mês o mesmo que o semestral, o
  semestral some com a âncora e o "Economize" (seria falso contra o mensal).
  O badge do toggle usa o maior desconto entre os tiers. A landing não lê a
  coluna: promoção nela é o campo `de` de `PRECOS_LANDING` + JSON-LD.
  Histórico: reta final de 2026.2, Avançado Mensal a R$ 49,90 de 25/11 a
  02/12/2026 (migrations 20261125120000 e 20261202120000). Sem promoção ativa.

  O plano gratuito NÃO tem linha em `plano`: é a ausência de assinatura ativa.
  As colunas `mp_preapproval_plan_id`/`mp_init_point` são legadas (redirect) e
  não são usadas em compras novas.

  > A landing repete esses preços em constantes (`PRECOS_LANDING` em
  > `(marketing)/landing/landing-planos.component.ts`, mais o JSON-LD em
  > `landing.component.ts`), porque é prerenderizada e não lê `listarPlanos()`.
  > Ao mexer em preço, alterar os dois lugares — e checar produção primeiro: preço muda por `UPDATE`, sem
  > migration, então o histórico de commits não é fonte confiável do valor
  > atual.
* **Estados da assinatura** (espelham o Mercado Pago): `pending` →
  `authorized` (ativa) → `paused`/`cancelled`. **Fonte da verdade: webhook do
  MP** (a resposta síncrona do checkout apenas antecipa o mesmo sync,
  idempotente). Reconciliação ativa via `mp-consultar-pagamento` ("Já paguei",
  webhook atrasado, pós-3DS).
* **O webhook aceita os dois canais do MP.** O moderno
  (`?data.id=..&type=..`) vem assinado e é validado por HMAC. O IPN legado
  (`?id=..&topic=..`) sem assinatura vale só como *gatilho*: o estado sempre
  vem de um `GET` no recurso da nossa conta e o sync é idempotente, então
  nada do corpo dele é confiado. Assinatura **presente e inválida** continua
  401 — isso é adulteração, não canal legado.
  > Observado em produção (nov/2026): o MP envia o IPN **com** um
  > `x-signature` que não confere, então todo IPN morre em 401 e nenhum foi
  > processado até hoje (`mp_webhook_evento` sem chave `:ipn`). Hoje é
  > inofensivo: o canal moderno entrega `payment.created`/`payment.updated`
  > em ~1 s. A rede de segurança não depende do IPN: a tela de status
  > reconsulta o MP (`mp-consultar-pagamento`) a cada ~20 s enquanto o
  > pagamento está pendente, e a reconciliação horária cobre o resto.
* **Nenhuma intenção de acesso único fica `pendente` para sempre.** Além do
  webhook e do "Já paguei", a reconciliação horária varre as intenções
  `pendente` com payment criado nas últimas 72h e reconsulta o MP: concede o
  acesso de quem pagou e marca `expirada`/`recusada` quem não pagou.
* **Retry de cobrança** (regra do MP): após 3 parcelas recusadas a assinatura é
  cancelada automaticamente.
* **Vínculo aluno↔assinatura**: `external_reference` = `profiles.id` nos
  payments e preapprovals novos; fallbacks legados do webhook (payer_email,
  linha de assinatura existente) preservados para assinantes antigos.
* **Assinantes legados (pré-checkout embutido)**: continuam nos preapprovals
  criados via redirect, cobrados e geridos normalmente — não há migração.

### Cupons de desconto e comissão de indicação

Gestão em `/admin/cupons` (menu Gestão → Cupons). Antes disso, cupom só nascia
por migration — hoje migration de cupom é exceção, não fluxo.

* **CRUD pela plataforma.** Código (sempre em maiúsculas, único), desconto
  percentual ou fixo, plano específico ou qualquer plano, validade, limite total
  e limite por usuário. A validação do checkout continua sendo `validar_cupom`
  server-side: a tela só administra a linha, nunca o preço.
* **Cupom pode ser restrito a e-mails ou usuários específicos.** Com
  `cupom.restrito = true`, só quem está em `cupom_destinatario` consegue usá-lo.
  Cada destinatário é um usuário (`user_id`) **ou** um e-mail — o e-mail libera
  quem ainda não tem conta: o cupom passa a valer quando a pessoa se cadastra e
  **confirma** o e-mail (a checagem usa `auth.users.email` confirmado, nunca o
  e-mail digitado no checkout). Regras:
  * `restrito` é flag explícita: esvaziar a lista nunca transforma um cupom
    exclusivo em público. Restrito com lista vazia é recusado ao salvar
    (`restrito_sem_destinatarios`); para tornar público, desmarque a restrição.
  * Quem não é destinatário recebe "Cupom inválido", idêntico a um código
    inexistente — não dá para descobrir que um código restrito existe. A checagem
    vem antes de expirado/plano/esgotado, pelo mesmo motivo.
  * A lista é salva junto com o cupom, numa única chamada (`admin_salvar_cupom`
    com `p_destinatarios`; omitir mantém a lista, array substitui). Limite de
    1000 destinatários, e-mails normalizados em minúsculas e sem repetição.
  * `validar_cupom` usa sempre o `auth.uid()` quando há sessão e ignora
    `p_user_id`; só a edge (service_role) informa o usuário. Antes, qualquer
    autenticado podia passar o id de outro.
  * Escopo: só o checkout de pagamento único (mesmo que o resto dos cupons).
  * A restrição é avaliada na **criação** da intenção de pagamento. Remover o
    aluno da lista (ou desativar o cupom) não cancela uma intenção já criada
    — p.ex. um Pix gerado antes —, que mantém o desconto snapshotado.
* **Cupom já usado em checkout não é excluído, é desativado.** Apagar quebraria
  o histórico da venda (`pagamento_intencao.cupom_id`). A RPC faz isso sozinha e
  avisa na UI.
* **Responsável é opcional e tem duas formas**, não excludentes: vínculo com um
  usuário da plataforma (`responsavel_user_id`) e/ou nome livre
  (`responsavel_nome`), para quem não tem conta. Sem responsável = campanha da
  casa, sem repasse.
* **A regra de comissão mora no cupom**, não no usuário: é o cupom que aparece
  na venda, e o mesmo responsável pode ter cupons com regras diferentes.
  Compõem a regra:
  * `comissao_ativa` — liga/desliga o repasse do cupom;
  * `comissao_pct_ipatinga` e `comissao_pct_fora` — percentuais distintos por
    origem do **aluno que comprou** (`profiles.faculdade_unidade`);
  * `comissao_planos_avancado` / `comissao_planos_essencial` — quais tiers de
    plano geram comissão.
* **Aluno sem unidade no perfil entra pela faixa "fora de Ipatinga"** e sai
  marcado na tela e no PDF (`unidade_indefinida`). Conferir antes de fechar o
  repasse — é chute assumido, não fato.
* **Base de cálculo: valor LÍQUIDO** (`pagamento.liquido_centavos`: desconto do
  cupom e taxa do Mercado Pago já descontados; fallback para `valor_centavos`
  quando o líquido não foi informado, mesma regra do financeiro), só em
  pagamentos `approved`. A comissão nunca incide sobre o bruto pago pelo aluno —
  a taxa do gateway não chega ao caixa. Estorno e cancelamento não geram
  comissão. Recorte do período por `pagamento.criado_em`. Tela e PDF mostram
  "Valor pago" e "Líquido" lado a lado; a coluna de comissão sai do líquido.
* **Competências fechadas/pagas antes de 29/09/2026 foram acertadas sobre o
  bruto** e mantêm o snapshot congelado; aparecem como divergentes até serem
  recalculadas (refechar atualiza o snapshot para a base líquida).
* **Venda de plano fora da regra aparece na competência com comissão zero e o
  motivo** (`tier_nao_elegivel`, `comissao_desativada`, `percentual_zero`),
  nunca sumindo da lista — o que não entrou no repasse fica visível.

#### Competência mensal: aberta → fechada → paga

A apuração é **automática por mês**, não sob demanda: todo mês com venda por
cupom aparece na aba Comissões sem ninguém pedir. O ciclo de vida fica em
`comissao_competencia`, e é ele que dá o histórico do que já foi pago.

* **Aberta** — não existe linha em `comissao_competencia`. O valor é recalculado
  a cada leitura. O mês corrente vive aqui (exibido como "em andamento").
* **Fechada** — o fechamento **congela** vendas, bruto e comissão num snapshot.
  Venda ou estorno posterior não mexe no valor já acertado com o responsável.
* **Paga** — repasse efetuado, com data e observação (ex.: "Pix enviado").
* **Reabrir descarta o fechamento** (e a marca de pagamento): o mês volta a ser
  recalculado ao vivo. É a saída para fechamento feito errado.
* **Divergência é mostrada, não corrigida em silêncio.** Se o cálculo ao vivo
  passar a diferir do snapshot, a linha sinaliza e oferece "Recalcular" — quem
  decide se o valor acertado muda é o admin.
* **Marcar como paga fecha antes, se preciso**: não existe repasse pago sem
  valor congelado.
* **O PDF de repasse sai da própria tela** (`/imprimir/comissao/:cupom/:mes`),
  no mesmo layout do `gerar.py` da skill `prestacao-contas-cupom` — mesma conta,
  mesmo documento. Vendas sem repasse saem numa tabela separada, com o motivo, e
  o e-mail do assinante é sempre mascarado.
* **O repasse continua sendo despesa manual**: fechar ou marcar como paga não
  lança nada no financeiro (ver abaixo).

### MRR e previsão de 30 dias

* **MRR conta só assinatura com cobrança automática**: status `authorized`,
  não cortesia, plano recorrente, ainda dentro do período e com
  `mp_preapproval_id` ou `asaas_subscription_id`. Compra avulsa do mensal (Pix,
  ou o mensal de pagamento único de out-nov/2026) não entra, porque acaba sem
  renovar. Semestral também não entra (não renova).
* **Previsão de 30 dias** usa o mesmo critério, para as renovações que vencem
  nos próximos 30 dias.

### Contagens do financeiro

* **Mês é o de Brasília** em todo o financeiro (receita do mês, série mensal,
  lucro). O banco roda em UTC; sem isso, venda depois das 21h do último dia
  caía no mês seguinte.
* **Alunos pagantes**: alunos distintos com acesso pago agora, inclusive quem
  cancelou a renovação e ainda está no período pago. Cortesia não conta.
* **Novos no mês**: alunos cuja primeira compra aprovada foi neste mês.
  Recompra do mensal avulso não conta como nova.
* **Saídas no mês**: alunos cujo acesso pago terminou neste mês sem outro
  acesso pago agora. Cobre quem não renova sozinho (Pix de 1 mês, semestral,
  mensal de pagamento único), que nunca aparece como "cancelamento".
* **Cancelaram a renovação** (legenda das saídas): ex-pagantes que cancelaram
  a assinatura automática no mês.
* **Pagamentos aprovados no mês** fica embaixo da receita do mês; o total
  histórico segue na própria função (`pagamentos_aprovados`).

### Despesas e resultado

* **Toda despesa é lançamento manual** em `/admin/financeiro/despesas` (menu
  Gestão → Despesas). Não há integração com fornecedor: o que não for lançado
  não existe no resultado.
* **`competencia`** é o mês/dia a que o gasto pertence — lançar em setembro um
  custo de agosto joga o valor no mês de agosto, não no corrente.
* **Custo recorrente é lançado mês a mês.** A marca `mensal`/`anual` serve só
  para leitura e para o KPI "custo fixo do mês"; nada é criado automaticamente.
* **Gasto em moeda estrangeira entra convertido em reais**, com a cotação usada
  anotada na observação. A tabela só guarda BRL.
* **Lucro = receita líquida − despesas da competência.** Receita líquida é o
  valor já sem a taxa do Mercado Pago, ou seja, o que entrou na conta.
* **Comissão de afiliado (cupom) é despesa da categoria `comissao`** e só deve
  ser lançada quando o repasse for efetivamente pago.
* Tela e dados são **admin-only** (RLS em todas as operações).

## Conteúdo por Período

### 1º Período — fonte: Arthur Barata (a preencher)

Temas cobrados em avaliações processuais e de laboratório do 1º semestre.
Arthur deve fornecer lista de temas por tipo de prova (N1, P1, N2, P2).

### 2º–12º Períodos

A mapear com colegas do Arthur após validação do MVP.
