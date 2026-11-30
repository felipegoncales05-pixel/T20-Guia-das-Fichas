# Atlas Multiversal T20 · Fase 2

A branch integra os três protótipos ao roteamento e ao catálogo do Atlas. A revisão visual partiu dos HTMLs fornecidos no kit e das páginas oficiais indicadas abaixo. Os protótipos serviram de referência para composição e interação, e os dados e retratos vêm do catálogo do projeto.

A unificação de mídia incluída no mesmo PR tem um [relatório com a cobertura atual de JoJo e novas capturas comparativas](retratos/README.md).

| Universo | Integração | Desktop (1440 px) | Celular (390 px) |
| --- | --- | --- | --- |
| SIGNALIS | Terminal de arquivo em preto, ferrugem e marfim. Inventário de Elster com retrato local, moldura CRT e seleção contrastante. | [Antes, kit e depois](signalis-1440.webp) | [Antes, kit e depois](signalis-390.webp) |
| Uma Musume | Seleção em galeria ou lista e Painel de Treinamento da Tracen. A seleção rápida reúne as 57 corredoras. As abas exibem atributos, progressão e fontes cadastrados. | [Antes, kit e depois](tracen-1440.webp) · [Treinamento](tracen-treinamento-1440.webp) | [Antes, kit e depois](tracen-390.webp) · [Treinamento](tracen-treinamento-390.webp) |
| JoJo | Capas e lombadas editoriais por Parte, faixa cartográfica exclusiva de Steel Ball Run e comparação entre formas de Diego. A Parte 9 aparece com zero fichas. | [Antes, kit e depois](jojo-1440.webp) · [Comparação de Diego](jojo-diego-1440.webp) | [Antes, kit e depois](jojo-390.webp) · [Comparação de Diego](jojo-diego-390.webp) |

## Integridade

| Medida | Base `60e85d1` | Fase 2 |
| --- | ---: | ---: |
| Dossiês com ID único | 421 | 421 |
| Universos | 42 | 42 |
| Formas adicionais | 119 | 119 |
| Formas totais, contando uma por dossiê mais as alternativas | 540 | 540 |
| Rascunhos do Laboratório | 177 | 177 |
| SIGNALIS / Uma Musume / JoJo | 1 / 57 / 65 | 1 / 57 / 65 |

`node scripts/audit-atlas-phase2.cjs 60e85d1` compara 41 arquivos de catálogo e regras, além dos hashes dos dados e mapas completos de variantes. A contagem de JoJo é feita por dossiê. Diego mantém o mesmo ID e duas rotas com progressões, retratos e metadados próprios. Buscar **THE WORLD** ativa a variante Guerreiro em `#/diego/alternative/overview`. **Scary Monsters** continua disponível como Druida em `#/diego/normal/overview`.

## Arquivos alterados

| Arquivos | Função |
| --- | --- |
| `atlas.js`, `atlas-themes.js` | Registros de temas, contagens por Parte, filtragem por variante, comparação pelo ID e chave da forma e navegação Tracen. |
| `atlas-signalis.css`, `atlas-tracen.css`, `atlas-jojo.css` | Composições e controles isolados dentro dos três diretórios. |
| `atlas-tracen.js` | Painel de leitura dos atributos, progressão e registro da corredora selecionada. |
| `app.js`, `remote-portraits.js` | Retrato ativo resolvido pela ficha real e recuperação preguiçosa dos pôsteres simbólicos de JoJo pelo pipeline existente. |
| `index.html`, `site-expansion.bundle.js` | Carregamento dos temas e do painel Tracen, com bundle de produção regenerado. |
| `scripts/audit-atlas-phase2.cjs`, `tests/atlas.cjs`, `tests/atlas-phase2-browser.cjs`, `.github/workflows/ci.yml` | Auditoria de preservação, testes de aceitação e capturas no CI. |

## Mídia e pendências

- Elster e as duas formas de Diego carregaram os três WebP já locais. Para preservar a figura inteira em retratos com proporções diferentes, os novos diretórios reservam espaço antes da carga e conservam o enquadramento individual onde o catálogo fornece uma posição.
- As 57 URLs de retratos oficiais de Uma Musume já cadastradas responderam com HTTP 200 e `image/png`. As capturas de Tracen exercitam a decodificação de imagens reais e os testes também incluem o pôster de reserva com a rede bloqueada.
- Na primeira revisão, JoJo tinha 18 retratos locais e dois remotos cadastrados entre seus 65 dossiês-base, além do retrato local da forma alternativa de Diego. As 45 fichas restantes dependiam do AniList ou do pôster de reserva. A atualização de mídia recuperou 32 dessas fichas com fontes oficiais. [Auditoria dos retratos](retratos/README.md)
- A Parte 9 tem tema e navegação disponíveis. Os registros começarão a aparecer quando forem cadastrados no catálogo.

## Validação e prévia

- `node scripts/audit-atlas-phase2.cjs`, `node scripts/build-site.cjs --check` e os 13 testes Node de catálogo, mídia, builds e regras.
- `node tests/atlas-phase2-browser.cjs` em 360, 390, 768, 1024 e 1440 px. Cobertura de busca sem perda de foco, filtros combinados, ordenação, paginação, galeria/lista, retratos e fallback, teclado, comparação e navegação para dossiês originais. Inclui as três abas de Tracen e as rotas e a comparação SM/TW.
- `node tests/atlas-browser.cjs` para as 42 rotas e regressões de Honkai, Cyberpunk, Laboratório, isolamento de tema, histórico, foco e movimento reduzido.
- `node tests/responsive-browser.cjs` para o catálogo em onze larguras.

Para abrir a prévia local, sirva a raiz da branch com `python3 -m http.server 8000` e acesse [o Atlas](http://localhost:8000/#/atlas). Os testes de navegador usam Playwright e Chromium. Defina `T20_ATLAS_SCREENSHOTS` com uma pasta de destino para salvar as capturas da suíte de aceitação.

## Referências

- SIGNALIS V2, terminal e organização do inventário. [rose-engine](https://rose-engine.org/signalis/)
- Uma Musume V2, seleção e painel da Tracen. As artes usadas vêm dos registros existentes, creditados à Cygames. [Uma Musume oficial](https://umamusume.com/)
- JoJo — Araki Editorial Edition, índice por Parte e composição de Steel Ball Run. [Portal oficial dos mangás](https://jojo-portal.com/comics/) · [VIZ · Steel Ball Run](https://www.viz.com/shonenjump/chapters/jojos-bizarre-adventure-part-7)
