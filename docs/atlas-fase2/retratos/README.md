# Retratos compartilhados entre o Arquivo e o Atlas

Comparação com o commit `f395881` do PR #18. O Arquivo já tratava erros e mantinha uma lista de falhas por sessão. O Atlas usava esse tratamento, com uma escolha inicial de retrato própria. A recuperação remota também observava o Arquivo e o Atlas por seletores diferentes e não iniciava em um dossiê aberto diretamente.

O Arquivo, as galerias do Atlas, o painel Tracen e os retratos dos dossiês agora usam o mesmo renderizador e o mesmo tratamento de falhas. Cada retrato é identificado pelo ID e pela chave exata da ficha. No Atlas, o renderizador tenta arte local, a fonte externa da ficha, as alternativas registradas para aquela arte e a recuperação remota, nessa ordem. O pôster de reserva é a última opção. O Arquivo mantém as capas que já foram designadas para seus cards editoriais, com a mesma cadeia de recuperação em caso de falha.

O sistema conserva o carregamento preguiçoso, a decodificação assíncrona, a prioridade inicial dos primeiros cards no Arquivo, o espaço reservado e os recortes já configurados. Requisições de descoberta externa começam perto da área visível, são deduplicadas por ficha e variante e têm limite de duas consultas em paralelo e timeout de cinco segundos por consulta. A descoberta de JoJo exige uma única correspondência pelo nome completo e pela Parte. Falhas conhecidas ficam registradas na sessão. Um HTTP 403 suspende as novas consultas ao provedor. Resultados válidos de descoberta expiram em 30 dias.

## Cobertura verificada de JoJo

| Retratos dos 65 dossiês-base | Antes | Depois |
| --- | ---: | ---: |
| Artes reais locais cadastradas | 18 | 18 |
| Artes reais externas já cadastradas | 2 | 2 |
| Novas artes oficiais externas verificadas | 0 | 32 |
| Dossiês com pôster de reserva como única opção estável | 45 | 13 |

Scary Monsters e THE WORLD continuam usando dois WebPs locais distintos. O segundo conta como imagem de variante, fora das 65 fichas-base.

Os 32 novos retratos foram conferidos com as páginas de personagens, HTTP 200, decodificação e comparação visual dos arquivos. O Chromium carregou os 52 retratos reais, incluindo os 20 já cadastrados. Cada URL, crédito, Parte e tamanho registrado está no [manifesto de retratos oficiais](../../../assets/card-art/jojo-portrait-sources.json). Steel Ball Run usa os PNGs de personagem, conferidos separadamente das texturas decorativas das páginas. Stephen Steel consta como **Steven Steel** no portal. As novas artes são servidas pela origem oficial. Os arquivos fonte continuam na origem, pois as referências consultadas não deram permissão para republicar os binários no repositório.

Fontes oficiais consultadas por Parte. [Phantom Blood](https://jojo-portal.com/anime/pb-bt/character/pb/) · [Battle Tendency](https://jojo-portal.com/anime/pb-bt/character/bt/) · [Stardust Crusaders](https://jojo-portal.com/anime/sc/character/) · [Diamond is Unbreakable](https://jojo-portal.com/anime/du/character/) · [Golden Wind](https://jojo-portal.com/anime/gw/character/) · [Stone Ocean](https://jojo-portal.com/anime/so/character/) · [Steel Ball Run](https://jojo-portal.com/anime/sbr/character/)

**Pendentes.** Poco, Dire, Straizo, Smokey Brown, Suzi Q, Anne, Wekapipo, Yasuho Hirose, Rai Mamezuku, Kei Nijimura, Norisuke Higashikata IV, Karera Sakunami e Josefumi Kujo. A busca no catálogo, nas pastas de arte, nos manifestos e no histórico de mídia do Git não encontrou retratos correspondentes para esses 13. A consulta original ao AniList voltou a responder HTTP 403. A JoJo Wiki foi consultada para identificação. Sua licença Creative Commons é para o texto, e as ilustrações continuam protegidas pelos respectivos titulares. [Política de direitos da JoJo Wiki](https://jojowiki.com/JoJo_Wiki:Copyrights)

Elster continua com seu WebP local. Os 57 retratos oficiais de Uma Musume já mapeados preservam as mesmas URLs e o pôster de reserva. Esses 57 endereços responderam HTTP 200 na auditoria da Fase 2 anterior.

## Capturas antes e depois

| Tela | Evidência |
| --- | --- |
| Atlas desktop, Diamond is Unbreakable | [1440 px](atlas-1440.webp) |
| Atlas celular, Noriaki Kakyoin | [390 px](atlas-390.webp) |
| Arquivo principal, Rohan Kishibe | [1440 px](arquivo-1440.webp) |
| Dossiê direto, Hot Pants | [390 px](dossie-390.webp) |

O “antes” foi capturado no commit do PR sem a integração de mídia nova, com AniList indisponível. O “depois” carregou as imagens oficiais ao vivo no Chromium.

## Arquivos e validação

- `app.js` centraliza renderização, resolução de fontes e fallback. `atlas.js` e `atlas-tracen.js` continuam usando a interface compartilhada `T20_CATALOG_VIEW.portrait`.
- `remote-portraits.js` contém apenas a descoberta externa, a correspondência e o cache. As fontes de JoJo ficam no manifesto. `scripts/build-site.cjs` inclui as referências no bundle de expansão e `index.html` atualiza a chave de cache.
- `tests/portraits-browser.cjs` cobre Arquivo, Atlas, Galeria/Lista, Tracen, dossiê e volta pelo histórico. Também testa paginação, busca, SM/TW, Goku GT, falha da arte local, rede desativada, reaproveitamento de reserva e rejeição de correspondências ambíguas. Respostas simuladas exercitam a descoberta e o HTTP 403. A aceitação das artes publicadas foi verificada separadamente, com rede.
- Os 13 testes Node, o teste dedicado de retratos e as suítes Chromium do Atlas e da Fase 2 passaram. `tests/media-integrity.cjs` inspecionou 1.569 referências. `node scripts/audit-atlas-phase2.cjs f395881` confirmou hashes idênticos do catálogo e dos mapas de variantes, com **421 dossiês, 42 universos e 119 formas adicionais**.
