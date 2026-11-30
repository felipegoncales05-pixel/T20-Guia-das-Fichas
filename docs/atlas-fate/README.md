# Chaldea Saint Graph Archive

A rota `#/atlas/fate` usa os 98 dossiês reais de Fate, com 50 manifestações adicionais e 10 obras cadastradas. O Atlas agrupa por dossiê e usa `id` e `key` para manter classe, atributos exibidos, retrato, comparação e link sincronizados com cada forma.

## Do protótipo ao Atlas

A referência principal foi `Fate_Chaldea_Saint_Graph_Prototipo_V4.html` com as duas capturas do kit. O arquivo V3 citado no prompt não estava no ZIP nem no repositório consultado. A faixa institucional, a tipografia editorial, o astrolábio geométrico e os painéis técnicos seguem a composição do V4. As contagens e a navegação consultam o acervo real.

- **A · Saint Graph** tem retrato vertical 3:4, arco dourado, tarja de classe e insígnia.
- **B · Chaldea Database** coloca retrato e ficha técnica lado a lado, com superfície marfim e divisórias ciano.
- **C · Spirit Origin** organiza os retratos num selo circular e reduz a altura dos registros.
- **Lista** mantém as mesmas ações e o estilo escolhido em linhas compactas. A comparação aceita até duas manifestações, inclusive do mesmo dossiê. A paginação real mostra até 12 grupos por vez.
- O índice de classes conta cada dossiê uma vez por classe, a partir das formas que atendem à busca e aos demais filtros. Um registro com duas classes documentadas pode aparecer em ambas. A busca inclui os nomes, rótulos de manifestação e identidades registrados. A ficha de Tormenta20 conserva suas classes, raças e progressões originais.

### Capturas do Chromium

| Tela | Celular · 390 px | Desktop · 1440 px |
| --- | --- | --- |
| Antes · Fate na `main` de base | [Ver](capturas/390-antes.webp) | [Ver](capturas/1440-antes.webp) |
| Depois · Cabeçalho de Chaldea | [Ver](capturas/390-depois.webp) | [Ver](capturas/1440-depois.webp) |
| A · Saint Graph | [Ver](capturas/390-saint.webp) | [Ver](capturas/1440-saint.webp) |
| B · Chaldea Database | [Ver](capturas/390-database.webp) | [Ver](capturas/1440-database.webp) |
| C · Spirit Origin | [Ver](capturas/390-spirit.webp) | [Ver](capturas/1440-spirit.webp) |
| Lista | [Ver](capturas/390-lista.webp) | [Ver](capturas/1440-lista.webp) |
| Comparação de Saber e Saber Alter | [Ver](capturas/390-comparacao.webp) | [Ver](capturas/1440-comparacao.webp) |
| Seleção de Saber Alter | [Ver](capturas/390-manifestacao.webp) | [Ver](capturas/1440-manifestacao.webp) |

## Auditoria dos retratos

O [inventário por manifestação](media-audit.json) cobre os 148 registros de Fate e inclui as URLs originais, as obras, as classes, as dimensões das artes acessíveis e a situação de uso. Foram inspecionados os registros-base, as versões no runtime, as mídias do equipamento e das referências visuais, os manifestos e os ativos versionados.

| Resultado da auditoria | Quantidade |
| --- | ---: |
| Formas que precisam de retrato | 148 |
| Cadastros que continham apenas pôster editorial | 136 |
| URLs antigas distintas acessíveis e decodificadas | 4 de 4 |
| Registros que referenciavam essas URLs | 12 |
| Correspondências de manifestação confirmadas visualmente | 4 |
| Vínculos com manifestação incorreta removidos da exibição | 8 |
| URLs antigas com 404 ou erro de decodificação na auditoria | 0 |
| Artes com permissão comprovada para uso no Atlas | 0 |
| Retratos reais publicados nesta revisão | 0 |
| Manifestações pendentes com fallback | 148 |

As quatro artes mostravam Artoria Lancer Alter (Gamebiz), Gilgamesh Caster de Babylonia (site oficial americano de FGO), Jeanne Ruler (Livedoor) e Nero Saber (Pinterest). As mesmas URLs eram reutilizadas para Gilgamesh Archer e Kid, três formas de Jeanne e três de Nero. Esses vínculos continuam preservados no histórico dos dados, mas o catálogo, o dossiê e o Atlas resolvem a mídia exibida pela manifestação exata. Quando a arte pendente vinha repetida numa miniatura de equipamento, a miniatura também usa a reserva, mantendo a descrição e a fonte original da ficha. Os casos HTTP 404 e de rede interrompida foram exercitados separadamente no Chromium.

Os termos de Fate/Grand Order e TYPE-MOON distinguem ilustrações originais, citações de apresentação e capturas autorizadas de gameplay de cópias de artes extraídas. O site inglês de FGO serviu para verificar Gilgamesh Caster, sem conceder permissão de distribuição ou embed. Os espelhos disponíveis também não demonstravam a cadeia de direitos. As alternativas de acervos abertos encontradas na pesquisa eram cosplay, fora do escopo. [TYPE-MOON](https://typemoon.com/copyright) · [FGO e obras derivadas](https://static.fate-go.jp/guidelines/) · [FGO e capturas de jogo](https://static.fate-go.jp/guidelines/guidelines2.html) · [Referência oficial de Babylonia](https://fate-go.us/ctlb6/)

Em Chaldea cada reserva tem as iniciais, estado visível e descrição acessível da manifestação. O quadro reserva espaço antes da rede. O retrato autorizado, quando cadastrado, usa carregamento preguiçoso e decodificação assíncrona. Só aparece após `img.decode()`, com crédito. Falhas de rede, decodificação ou tempo esgotado mantêm a reserva e entram no cache de falhas da sessão. Os testes usam uma imagem geométrica isolada para verificar o caminho de sucesso sem confundi-la com uma arte do jogo.

## Como registrar uma nova manifestação ou arte

1. Registre a ficha ou variante nos dados existentes e mantenha o `id` e a `key` fornecidos ao roteador. Para alternativas de Fate o índice usa a classe de Servo do campo `servantClass`; preserve a classe da adaptação T20 em seu campo próprio.
2. Confira a versão representada e documente a permissão do titular para o uso pretendido. Se for possível redistribuir, guarde uma imagem WebP otimizada, com transparência quando necessária, em `assets/card-art/fate/<id>--<key>.webp`. Use uma URL HTTPS direta apenas quando a fonte autorizar a incorporação.
3. Cadastre `id`, `key`, `url`, `source`, `credit`, `license`, `permission`, `width` e `height` em [`fate-portrait-sources.json`](../../assets/card-art/fate-portrait-sources.json). O campo opcional `position` aceita porcentagens no formato `50% 35%`. Inclua as dimensões e os tamanhos do original e do otimizado no inventário quando houver arquivo local. A integração atual deixa o manifesto vazio até que existam artes verificadas e liberadas.
4. Atualize o inventário de mídia, rode `node scripts/build-site.cjs` e repita os testes de índice e mídia.

## Arquivos e validação

| Área | Arquivos |
| --- | --- |
| Visual e metadados de Chaldea | `atlas-fate.js`, `atlas-fate.css`, `atlas-themes.js` |
| Busca, filtros, rotas e comparação | `atlas.js`, `app.js` |
| Manifestações e proveniência de mídia | `assets/card-art/fate-portrait-sources.json`, `media-audit.json` |
| Carregamento do site publicado | `index.html`, `scripts/build-site.cjs`, `site-expansion.bundle.js` |
| Regressão e CI | `tests/atlas.cjs`, `tests/atlas-browser.cjs`, `tests/atlas-fate-browser.cjs`, `.github/workflows/ci.yml` |

- A comparação de integridade usou a revisão `9dcfae7a718914676267b0f11504e75c66726ef1`.
- A auditoria comparou 41 scripts e os registros materializados. Preservou os **421 dossiês**, **42 universos** e **119 formas adicionais**. SHA-256 dos scripts `101f43b4d23ee985d609313d2c3c7ef3767d27d1acead4c53b9ec647dcbd72ff`. SHA-256 dos registros `0ed005784a75f88c473a5990bf16fa2a4e5605cc711c10177c27b976c4f4007f`.
- A suíte de Chaldea exercita 360, 390, 768, 1024 e 1440 px, busca com foco, filtros, paginação, três estilos, galeria/lista, comparação, variantes e histórico. As regressões incluem as 42 rotas do Atlas, a Fase 2, ZZZ, a mídia compartilhada, o catálogo e onze larguras.
- A CI anexa as capturas como artefato **responsivo-capturas**. As capturas de antes incluídas neste relatório usam uma cópia sem alterações do commit-base.

```sh
node scripts/build-site.cjs --check
node scripts/audit-atlas-phase2.cjs 9dcfae7
node tests/atlas.cjs
node tests/media-integrity.cjs
node tests/site-smoke.cjs
node tests/atlas-browser.cjs
node tests/atlas-phase2-browser.cjs
node tests/atlas-zzz-browser.cjs
node tests/portraits-browser.cjs
node tests/responsive-browser.cjs
T20_FATE_SCREENSHOTS=/tmp/t20-fate-capturas node tests/atlas-fate-browser.cjs
```

A variável opcional `T20_FATE_BASELINE` recebe uma URL `file://` do `index.html` da revisão-base para reproduzir também as capturas de antes.
