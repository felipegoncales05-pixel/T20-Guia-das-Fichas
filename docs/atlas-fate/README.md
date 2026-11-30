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

### Revisão com retrato real

As seis capturas mostram Jeanne d’Arc na forma **Ruler**, com a ilustração de Liang Xing (Kikoldraws), a classe Fate e o crédito visível. No celular, a busca destaca a personagem. No desktop, o filtro **Ruler** mostra a galeria da classe.

| Estilo | 390 px | 1440 px |
| --- | --- | --- |
| A · Saint Graph | [Ver](capturas/revisao/390-saint.webp) | [Ver](capturas/revisao/1440-saint.webp) |
| B · Chaldea Database | [Ver](capturas/revisao/390-database.webp) | [Ver](capturas/revisao/1440-database.webp) |
| C · Spirit Origin | [Ver](capturas/revisao/390-spirit.webp) | [Ver](capturas/revisao/1440-spirit.webp) |

## Reaproveitamento visual dos dossiês

O Atlas também reaproveita, como **reserva visual explícita**, os pôsteres SVG editoriais gerados pelas próprias fichas em `wave7-runtime.js`. Cada forma tem seu pôster específico, obtido de `item.portrait.fallback`, sem download adicional nem vinculação a outra manifestação. Quando houver um retrato real aprovado no manifesto, ele continua tendo prioridade.

**Importante:** esses pôsteres são imagens simbólicas de identificação (iniciais, nome e ornamentos), **não ilustrações oficiais dos Servos**. A inscrição “PÔSTER EDITORIAL DO DOSSIÊ” deixa isso visível. O número de retratos reais é mantido em **1**; os outros **147** continuam pendentes de arte, embora agora tenham apresentação visual consistente com o dossiê. Os testes Chromium verificam decodificação do SVG original (600 × 840), variante correta, ausência de chamadas remotas e prioridade da arte real.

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
| Retratos reais carregados no Atlas e decodificados no Chromium | **1** |
| Retratos com permissão comprovada para uso no Atlas | **1** |
| Manifestações ainda pendentes com reserva | **147** |

As quatro artes mostravam Artoria Lancer Alter (Gamebiz), Gilgamesh Caster de Babylonia (site oficial americano de FGO), Jeanne Ruler (Livedoor) e Nero Saber (Pinterest). As mesmas URLs eram reutilizadas para Gilgamesh Archer e Kid, três formas de Jeanne e três de Nero. Esses vínculos continuam preservados no histórico dos dados, mas o catálogo, o dossiê e o Atlas resolvem a mídia exibida pela manifestação exata. Quando a arte pendente vinha repetida numa miniatura de equipamento, a miniatura também usa a reserva, mantendo a descrição e a fonte original da ficha. Os casos HTTP 404 e de rede interrompida foram exercitados separadamente no Chromium.

Os termos de Fate/Grand Order e TYPE-MOON distinguem ilustrações originais, citações de apresentação e capturas autorizadas de gameplay de cópias de artes extraídas. O site inglês de FGO serviu para verificar Gilgamesh Caster, sem conceder permissão de distribuição ou embed. Os espelhos disponíveis também não demonstravam a cadeia de direitos. As alternativas de acervos abertos encontradas na pesquisa eram cosplay, fora do escopo. [TYPE-MOON](https://typemoon.com/copyright) · [FGO e obras derivadas](https://static.fate-go.jp/guidelines/) · [FGO e capturas de jogo](https://static.fate-go.jp/guidelines/guidelines2.html) · [Referência oficial de Babylonia](https://fate-go.us/ctlb6/)

Na nova auditoria, revisei o acervo local, o histórico Git de ativos e o material do kit. Nas buscas externas, a consulta exata a Wikimedia Commons retornou 33 arquivos, entre fotos, eventos e material de divulgação. A consulta de imagens com licença Creative Commons no Internet Archive retornou zero. O Openverse respondeu com HTTP 403. No DeviantArt, foram conferidas 119 páginas de obras priorizando Artoria, Jeanne, Gilgamesh, Mash, Nero, EMIYA e Mordred. Entre os candidatos com licença declarada, foram excluídos cosplay, imagens geradas por IA, publicações com uso restrito e uma montagem cuja arte-base não tinha permissão comprovada. [Wikimedia Commons](https://commons.wikimedia.org/w/index.php?search=%22Fate%2FGrand+Order%22+-cosplay+-cosplayer+filetype%3Abitmap&title=Special:MediaSearch&type=image) · [Internet Archive](https://archive.org/advancedsearch.php) · [Busca de Jeanne Ruler no DeviantArt](https://www.deviantart.com/search?q=Fate%20Jeanne%20Ruler)

A ilustração **Ruler Jeanne d’Arc** foi identificada na página de autoria de Liang Xing, publicada na conta Kikoldraws. A página declara **CC BY-NC-ND 3.0**, que permite compartilhar com atribuição para fins não comerciais, sem adaptações. A cópia local é o JPEG público oferecido na própria página, de **750 × 1000 px** e **108.042 bytes**. O arquivo mantém o crédito da ilustração e o Atlas o exibe inteiro com `object-fit: contain`, separando os links de autoria e licença do quadro da imagem. O SHA-256 está no inventário e é verificado pelo teste de integridade. O vínculo é exclusivo de `fate-jeanne--principal`. J.Alter, Archer e J.Alter B preservam suas reservas. [Página da obra e evidência da licença](https://www.deviantart.com/kikoldraws/art/Ruler-Jeanne-d%27Arc-684652980) · [CC BY-NC-ND 3.0](https://creativecommons.org/licenses/by-nc-nd/3.0/)

Em Chaldea cada reserva tem as iniciais, estado visível e descrição acessível da manifestação. O quadro reserva espaço antes da rede. O retrato autorizado, quando cadastrado, usa carregamento preguiçoso e decodificação assíncrona. Só aparece após `img.decode()`, com crédito. Falhas de rede, decodificação ou tempo esgotado mantêm a reserva e entram no cache de falhas da sessão. O prazo começa somente para a URL pendente que se aproxima da área visível. O início da decodificação cancela o prazo e deixa de observar a imagem. Troca da URL e remoção do elemento invalidam o carregamento anterior.

A suíte simula uma interseção que chega depois de `img.decode()` e avança mais de 12 segundos. O commit anterior remove a imagem nesse teste e a revisão mantém o retrato e o crédito visíveis. O teste também cobre a troca de URL durante um prazo ativo, a remoção do card e uma URL que realmente ultrapassa o prazo. As imagens geométricas desses testes são artificiais. A verificação de Jeanne usa o JPEG do manifesto, sem interceptar a imagem local.

## Como registrar uma nova manifestação ou arte

1. Registre a ficha ou variante nos dados existentes e mantenha o `id` e a `key` fornecidos ao roteador. Para alternativas de Fate o índice usa a classe de Servo do campo `servantClass`; preserve a classe da adaptação T20 em seu campo próprio.
2. Confira a versão representada e documente a permissão do titular para o uso pretendido. Se for possível redistribuir, guarde o arquivo em `assets/card-art/fate/<id>--<key>.<ext>`. Use o original quando a licença exigir uma cópia sem adaptações. Use uma URL HTTPS direta apenas quando a fonte autorizar a incorporação.
3. Cadastre `id`, `key`, `url`, `source`, `credit`, `license`, `licenseUrl`, `permission`, `width` e `height` em [`fate-portrait-sources.json`](../../assets/card-art/fate-portrait-sources.json). O campo opcional `position` aceita porcentagens no formato `50% 35%`. Inclua as dimensões, os bytes e o SHA-256 no inventário quando houver arquivo local.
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
