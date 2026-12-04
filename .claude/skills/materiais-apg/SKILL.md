---
name: materiais-apg
description: Use ao criar um material de estudo BoraMed para uma APG (resumo ilustrado no padrão do Arthur), entregue em PDF e DOCX com a identidade visual BoraMed e TODAS as figuras já inseridas, tiradas dos livros-texto (Guyton, Junqueira, Tortora). Ativa ao mencionar "material da APG", "resumo da APG", "material de estudo", "padrão do Arthur", ou ao receber um tema com objetivos de aprendizagem para virar material.
---

# Materiais de estudo BoraMed (APGs)

Cada pedido traz um **tema**, os **objetivos de aprendizagem** e, muitas vezes, uma descrição do que o aluno deve saber ao final (às vezes num .docx). O entregável é um **PDF + DOCX** com cerca de 6.000 a 11.000 palavras e **todas as figuras inseridas**. Não existe etapa de "espaço para imagem": o Arthur confirmou que o material sai sempre com as fotos.

Responda com uma frase dizendo o que vai fazer e comece. Pergunte antes só se houver ambiguidade real de escopo (no máximo duas perguntas).

## 1. Regras de conteúdo

Leia `referencia/prompt-base-arthur.md` (o prompt original do Arthur). As seções 1 a 6 e 9 a 10 valem integralmente: público do 1º período, processo antes de nomenclatura, prosa corrida de livro-texto, sem listas, tabelas ou travessões, negrito só na primeira menção, “Integração dos conceitos” como última seção, números só se confiáveis.

**Duas seções do prompt original estão desatualizadas e são substituídas por esta skill:**
- **Seção 7 (formato):** não use Georgia/Letter. O padrão visual é o do PDF de referência `APG_10_P2_BoraMed_identidade_visual.pdf`: A4, Outfit e Work Sans, capa em gradiente navy/roxo, faixa lateral roxo→rosa, termos em negrito roxo. O `scripts/build.py` já reproduz esse visual, não mexa no CSS sem pedido.
- **Seção 8 (imagens):** ignore. O fluxo de imagens está na seção 4 abaixo.

**Referências cruzadas:** cite outras APGs somente se o usuário informar a lista do ciclo atual e o tema dele estiver nela. A lista do prompt base é a do ciclo de neuro; se o tema não estiver ali, não cite nenhuma APG e avise na mensagem final.

**Escopo:** cubra cada objetivo e cada ponto citado na descrição, com um H2 próprio quando for tema grande. Se a descrição do usuário tiver um erro conceitual (por exemplo, “vesículas de cálcio”), escreva o correto e avise na mensagem final.

## 2. Área de trabalho

Tudo fica fora do repo, em `~/Documentos/BoraMed-materiais/` (variável `MATERIAIS_ROOT`):

```
~/Documentos/BoraMed-materiais/
  .venv/                      # python com pypdf, pillow, python-docx
  fontes/<livro>/<livro>.pdf  # PDFs dos livros (cache)
  materiais/<slug>/texto.md   # texto do material
  materiais/<slug>/imagens/   # figuras escolhidas para esse material
  saida/<Nome>_BoraMed.pdf|.docx
```

Se a pasta ou a venv não existirem (a pasta já foi apagada uma vez), recrie:

```bash
R=~/Documentos/BoraMed-materiais
mkdir -p $R/fontes $R/materiais $R/saida
[ -x $R/.venv/bin/python ] || { python3 -m venv $R/.venv && $R/.venv/bin/pip install -q pypdf pillow python-docx; }
```

Também é preciso ter `google-chrome`, `pdfimages`, `pdftoppm`, `pdftotext` e `pdfinfo` (poppler). As fontes Outfit e Work Sans vêm do Google Fonts no momento da renderização, então precisa de internet.

## 3. Escrever o texto

Escreva `materiais/<slug>/texto.md` no formato que o `build.py` entende (blocos separados por linha em branco):

```
# Título do Material
> Subtítulo em uma linha descrevendo o escopo
@short Nome curto para o cabeçalho

## Introdução: ...

Parágrafo com **termo-chave** na primeira menção.

[[FIG arquivo.png | Legenda usando os MESMOS nomes que aparecem rotulados na figura | Livro, Figura X.Y]]
[[FIG a.png+b.png | Legenda única para duas imagens empilhadas | Livro A; Livro B]]
[[FIG arquivo.png | Legenda | Fonte | 70]]   <- 4º campo opcional: altura máxima em mm (padrão 96; pares 62)
```

- **A fonte (3º campo) não aparece no PDF**, igual à referência. Ela serve para rastrear e entra na mensagem final.
- A numeração “Figura N.” é automática, na ordem do texto.
- Coloque cada figura logo depois do parágrafo que a introduz. Um material grande costuma ter de 15 a 22 figuras.
- Escreva o texto já pensando nas figuras disponíveis nos livros (seção 4). Se uma figura usa nomes diferentes dos do texto (por exemplo, “fendas subneurais” × “dobras juncionais”), cite os dois no texto ou na legenda.

## 4. Imagens: sempre dos PDFs dos livros

Fonte padrão: os PDFs que o Arthur compartilhou no Google Drive. Baixe uma vez para `fontes/` e reaproveite.

| Livro | Drive file id | Tamanho | Observação |
|---|---|---|---|
| Guyton e Hall, Tratado de Fisiologia Médica, 14ª ed. | `1BYlBhS08mAdq-b3-G0tiuZ1DK5nW0Yx-` | 41 MB | legendas “Figura 6.1” no pdftotext |
| Junqueira e Carneiro, Histologia Básica (edição anterior à 14ª) | `1bwqFfTDI-prnCdMXDUUATHIe5tkB_J7I` | 71 MB | numeração difere da 14ª |
| Tortora e Derrickson, Princípios de Anatomia e Fisiologia, 16ª ed. | `1n9HM1F6Ji9Ud8fYqQuj4LQ73C9n10VYB` | 1,5 GB | cada página é um print do leitor (1620×2160); recorte a figura |

Se o usuário mandar outros links do Drive, use os mesmos passos. O conector do Google Drive (`get_file_metadata`) serve só para ver título e tamanho; para baixar, use curl, porque o `download_file_content` devolve base64 e não cabe no contexto:

```bash
cd ~/Documentos/BoraMed-materiais/fontes && mkdir -p guyton
curl -sL -o guyton/guyton.pdf "https://drive.usercontent.google.com/download?id=<ID>&export=download&confirm=t" -w '%{http_code} %{size_download}\n'
pdftotext -layout guyton/guyton.pdf guyton/guyton.txt
```

Rode o Tortora em background (1,5 GB) e baixe só se precisar dele.

**Achar as páginas do capítulo** pelas legendas no `.txt` (as páginas são separadas por `\f`):

```bash
python3 -I -c "
import re; pages=open('guyton/guyton.txt',encoding='utf-8',errors='ignore').read().split('\f')
for i,t in enumerate(pages):
  for m in re.finditer(r'Figura 7\.\d+ [A-ZÁÉ][^.]{5,200}\.', re.sub(r'\s+',' ',t)): print(i+1, m.group(0)[:160])"
```

**Extrair e escolher:**

```bash
mkdir -p gx && pdfimages -png -p -f <pág_ini> -l <pág_fim> guyton/guyton.pdf gx/g
$R/.venv/bin/python <skill>/scripts/thumbs.py 'gx/*.png' gsheet.png 7 260   # folha de contato com nomes
```

Abra a folha de contato (Read), confira cada candidata no tamanho real e copie as escolhidas para `materiais/<slug>/imagens/` com nomes descritivos (`g_7-6_acoplamento.png`, `j_10-2_organizacao.png`, `t_ciclo_pontes.png`). No Tortora, renderize a página com `pdftoppm -r 110` para achar as coordenadas e recorte a imagem embutida (`pdfimages`) multiplicando as coordenadas pela razão de escala. Tire bordas, créditos e pedaços da interface do leitor.

**Critérios:**
- A figura precisa mostrar o que o texto descreve, com rótulos legíveis em português.
- Use pelo menos uns 600 px de largura.
- Para histologia (lâminas, microscopia eletrônica, organização do tecido), prefira o Junqueira. Para mecanismos fisiológicos (sinapse, acoplamento, ciclos, gráficos), o Guyton. Para esquemas didáticos simplificados (ciclo das pontes cruzadas, tipos de fibra), o Tortora.
- Imagens empilhadas no mesmo espaço (`a.png+b.png`) quando se completam (por exemplo, filamento fino + molécula de miosina).

**Fallback:** a Minha Biblioteca (`integrada.minhabiblioteca.com.br/home/favorites`, favoritos do Arthur) só se faltar algum livro. O leitor depende da sessão SSO do Arthur e pode cair em loop de redirecionamento: o Network mostra 401 em `books.json`/`pages.json` e depois `logout?redirect`. Nesse caso, quem resolve é o Arthur, entrando de novo pelo portal da instituição. Capture só por zoom/screenshot, nunca faça fetch para localhost a partir das páginas da biblioteca.

Só use `[[ESPACO descrição]]` se nenhum dos livros tiver figura adequada, e avise na mensagem final.

## 5. Gerar e paginar

```bash
R=~/Documentos/BoraMed-materiais; S=<dir desta skill>/scripts
$R/.venv/bin/python $S/otimiza.py $R/materiais/<slug>/texto.md <Nome>_BoraMed
$R/.venv/bin/python $S/paginas.py $R/saida/<Nome>_BoraMed.pdf /tmp/paginas.png 7 30
```

- O `otimiza.py` gera PDF e DOCX, mede o espaço vazio no fim de cada página e, quando uma figura foi empurrada para a página seguinte deixando buraco (>13%), desce essa figura um parágrafo no `texto.md` e gera de novo. No fim, imprime uma tabela por página.
- **Buraco que sobra** (a figura vem antes de um H2 e não pode descer): reduza a altura dessa figura com o 4º campo (por exemplo `| 80`) e rode de novo.
- **Última página quase vazia:** reduza um pouco figuras próximas do fim ou enxugue um parágrafo da Integração.
- **Revise visualmente:** abra `/tmp/paginas.png` e algumas páginas em 60 dpi. Confira se as legendas estão junto das figuras, se nenhum título ficou solto e se a capa ficou certa (título em 1 ou 2 linhas).
- **Checklist do prompt base:** sem listas nem travessões no texto; negrito só na primeira menção; todos os objetivos cobertos; nomes iguais entre texto e figura.

## 6. Mensagem final

Curta, com:
1. Links dos dois arquivos (`saida/…pdf` e `.docx`) e o número de páginas.
2. **Lista numerada das figuras** com a fonte de cada uma (livro e número da figura).
3. Divergências entre fontes ou entre texto e figura, correções feitas no pedido e decisões tomadas (por exemplo, edição do Junqueira diferente da 14ª, ausência de referências cruzadas).
4. “Fontes:” com os livros e capítulos usados.

Não recapitule o processo.
