# SEO

Como o BoraMed aparece no Google e nos links compartilhados, e onde mexer em cada coisa.

## Para quem

Aluno de medicina da rede Afya procurando simulado, questões ou gabarito da prova que vai fazer. Os termos que importam: "simulado de medicina", "questões de medicina", "modelo das provas da Afya", "gabarito extraoficial N1/N2". A referência à Afya é sempre comparativa ("no modelo das provas da Afya"), nunca de vínculo, e a página diz que a plataforma é independente.

## Endereço canônico

O site é servido em `https://www.boramedoficial.com.br`. O endereço sem `www` só redireciona (308) para ele. Canonical, `og:url`, sitemap e JSON-LD usam o `www` (`SITE_URL` em `frontend/src/app/core/seo/seo.config.ts`). Até 17/12/2026 apontavam para o endereço sem `www`: toda página declarava como oficial uma URL que redirecionava.

Se o domínio principal mudar na Vercel, mudar `SITE_URL`, `frontend/src/index.html` e `frontend/public/robots.txt` juntos. O sitemap lê o `SITE_URL` sozinho.

## Onde fica cada texto

| O quê | Onde |
| --- | --- |
| Título e descrição da home | `HOME_TITLE` e `HOME_DESCRIPTION` em `seo.config.ts`; repetidos à mão em `index.html` (é o que sai se o SSR falhar) |
| Título e descrição das outras páginas públicas | `this.seo.update({…})` no construtor de cada componente (login, cadastro, gabaritos, guias, termos, privacidade) |
| Imagem do link compartilhado | `frontend/public/og-boramed-2027.jpg` (1200×630), `DEFAULT_OG_IMAGE` |
| Dados estruturados | `SeoService` (WebSite, Organization, BreadcrumbList) e `LandingComponent` (SoftwareApplication, FAQPage) |
| O que o robô não deve ler | `frontend/public/robots.txt` |
| Lista de páginas | `frontend/scripts/generate-sitemap.mjs` gera o `sitemap.xml` antes de cada build (`npm run build`). Guia novo entra sozinho; rota pública nova entra na lista `staticRoutes` do script. Não editar o XML à mão: o build sobrescreve |

Limites: título até 60 caracteres, descrição até 155 (o Google corta o resto).

## Quantidade de questões

O número aparece em mais de um lugar e já ficou desatualizado uma vez (o login dizia "5 mil" com o acervo em 7 mil). Ao mudar, conferir todos:

- `HOME_DESCRIPTION` (`seo.config.ts`) e a descrição do `SoftwareApplication` (`landing.component.ts`)
- `index.html` (três vezes: description, og e twitter) e o `alt` da imagem
- `login.component.ts` (descrição) e `login.component.html` (painel)
- `brand-panel.component.html` (indicador "+7k")
- landing: faixa de números e título do banco de questões (`landing.component.html`, `landing-questoes.component.html`)
- a imagem `og-boramed-2027.jpg` (o número está desenhado nela)

## Dados estruturados

- **WebSite** com `name` e `alternateName`: é de onde o Google tira o nome "BoraMed" que aparece acima do título. Sem `SearchAction`: a caixa de busca nos resultados foi descontinuada em 2024.
- **SoftwareApplication**: os preços são os valores cobrados de fato (23,90 a 299,40), não a parcela mensal do semestral. Sem nota de avaliação: só entra quando houver avaliações reais.
- **FAQPage**: o Google não mostra mais o resultado expandido de FAQ, mas a marcação continua útil para leitura por máquinas e fica.
- Não usar `Course` nem "practice problems": o Google deixou de usá-los em 2025.

## Regras de página

- Um `<h1>` por página; títulos descem em ordem (h2, h3).
- Prévia de produto desenhada em HTML (o mock da hero) não usa `<a>` sem destino nem `<h4>`–`<h6>`: para o robô isso é link quebrado e título solto.
- Logo no lugar de palavra (a marca da Afya no título de "Para quem é") leva o texto junto em `sr-only`.
- Página pública com dados (gabaritos) devolve 404 de verdade quando não existe, com `noindex`.

## Como conferir

```bash
# o que o robô recebe, sem rodar JS (título, descrição, canonical, JSON-LD)
curl -sL -A Googlebot https://www.boramedoficial.com.br/ | grep -o '<title>[^<]*\|rel="canonical" href="[^"]*'
# auditoria (SEO deve dar 100)
npx lighthouse https://www.boramedoficial.com.br/ --only-categories=seo
```

Em 17/12/2026 o Lighthouse deu SEO 100 na home, login, gabaritos e num guia (antes, 92 na home: dez links sem destino no mock).

## Em aberto

- **Desempenho no celular**: no Lighthouse (aparelho lento simulado) a home dá 52, com a primeira pintura em 3,3 s. No desktop dá 97. Vale uma rodada própria.
- **E-mail de contato**: `contato@boramed.com.br` aparece no rodapé, nas dúvidas, nos termos e na política, mas o domínio `boramed.com.br` não existe. Saiu dos dados estruturados; os links visíveis esperam o endereço certo.
- **Search Console**: enviar o sitemap novo e pedir reindexação da home e do login.
