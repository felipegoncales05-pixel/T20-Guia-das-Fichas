# New Eridu no Atlas Multiversal

A rota `#/atlas/zenless-zone-zero` integra o HTML de referência do Gemini à navegação do Atlas. A galeria inicia no **Disco Lateral V2**. O **Anel Integrado V1** usa o mesmo retrato circular e a Lista usa um retrato compacto. O segundo disco é desenhado em CSS. As fontes do protótipo têm arquivos locais e as novas fontes têm licença OFL no repositório.

## Fichas e retratos

| Registro real | Metadados exibidos | Retrato local | Fonte e situação | Chromium |
| --- | --- | --- | --- | --- |
| Hoshimi Miyabi · `zzz-miyabi` | Section 6 · Guerreiro · Moreau da Raposa | `assets/card-art/zzz-miyabi-cosplay.webp` | Fotografia de Kaila Reina em cosplay de Miyabi. © VulcanSphere / Wikimedia Commons / CC BY 4.0. Recortada e redimensionada para 480 × 480 em WebP. [Original](https://commons.wikimedia.org/wiki/File:Hoshimi_Miyabi_cosplay_during_Zenless_Zone_Zero_(ZZZ)_Graffiti_Drip_Fest_(2024-07-12).jpg) · [Licença](https://creativecommons.org/licenses/by/4.0/) | Decodificou em V1, V2 e Lista sem rede externa |
| Remielle Dan · `zzz-remielle` | Covenant of Dayat · Bardo · Eiradaan | `assets/card-art/zzz-remielle.webp` | WebP de 383 × 680 já adotado pelo projeto. A autoria original não consta no histórico da imagem. [Commit de origem](https://github.com/felipegoncales05-pixel/T20-Guia-das-Fichas/commit/fcf0303) | Decodificou em V1, V2 e Lista sem rede externa |

O inventário em execução encontrou dois registros de ZZZ e nenhuma variante cadastrada para eles. Classe e raça foram lidas de `info.className` e `info.race`. Os IDs e links são os mesmos do roteador. As facções são metadados de exibição vinculados ao ID, confirmados no [catálogo oficial de Zenless Zone Zero](https://zenless.hoyoverse.com/en-us/main).

O acervo ZZZ-Assets está arquivado e sem licença declarada. Foram examinados os 29 ícones circulares e os nomes de modelos da árvore. O ícone `IconRoleCircle13.png` apresenta uma aparência compatível com Miyabi, sem identificação nominativa no arquivo ou autorização de redistribuição. O guia oficial trata de criações derivadas e exclui cópia simples de material. O Atlas usa a fotografia licenciada, identificada no próprio card, e preserva a referência visual anterior no dossiê. [ZZZ-Assets](https://github.com/m4urlclo0/ZZZ-Assets) · [Guia de criações de fãs](https://www.hoyolab.com/article/30075725?lang=en-us)

## Comparação visual

| Modo | Desktop | Celular |
| --- | --- | --- |
| Disco Lateral V2 · Atlas anterior, referência e implementação | [1440 px](disco-1440.webp) | [390 px](disco-390.webp) |
| Anel Integrado V1 · Referência e implementação | [1440 px](anel-1440.webp) | [390 px](anel-390.webp) |

Nas capturas do kit, a busca foi preenchida com “Miyabi” para mostrar a composição ao lado do Atlas. O painel comparativo do protótipo serviu como referência. A implementação usa a comparação de fichas existente.

## Arquitetura e validação

- `atlas-zzz.css` e `atlas-zzz.js` apresentam as duas composições e as facções. `atlas.js`, `atlas-themes.js` e `index.html` ligam o módulo ao Atlas e reutilizam busca, filtros, paginação, comparação e rotas.
- `app.js` encaminha os dois retratos locais ao renderizador compartilhado na rota do Atlas. `assets/card-art/sources.json` registra a origem dos dois arquivos e `scripts/build-site.cjs` inclui os créditos licenciados no bundle regenerado.
- `tests/atlas-zzz-browser.cjs` cobre 360, 390, 768, 1024 e 1440 px. Exercita os dois layouts, Galeria/Lista, busca com foco, filtros, comparação, os dois links de ficha, volta pelo histórico, rota direta, falha de mídia e reserva de espaço sob carregamento lento.
- Passaram os 13 testes Node e `node scripts/build-site.cjs --check`. A auditoria `node scripts/audit-atlas-phase2.cjs 7ba1e1d` confirmou os mesmos 421 dossiês, 42 universos e 119 formas adicionais, com os hashes de dados e regras idênticos à base.
