# New Eridu no Atlas Multiversal

A rota `#/atlas/zenless-zone-zero` integra o HTML de referência do Gemini à navegação do Atlas. A galeria inicia no **Disco Lateral V2**. O **Anel Integrado V1** usa o mesmo retrato circular e a Lista usa um retrato compacto. O segundo disco é desenhado em CSS. As fontes do protótipo têm arquivos locais e as novas fontes têm licença OFL no repositório.

## Fichas e retratos

| Registro real | Metadados exibidos | Retrato local | Fonte e situação | Chromium |
| --- | --- | --- | --- | --- |
| Hoshimi Miyabi · `zzz-miyabi` | Section 6 · Guerreiro · Moreau da Raposa | `assets/card-art/zzz-miyabi-icon.png` | Retrato circular da personagem (142 × 142 PNG), [IconRoleCircle13.png no ZZZ-Assets](https://github.com/m4urlclo0/ZZZ-Assets/blob/main/Assets/UI/IconRoleCircle13.png). Arte do jogo © HoYoverse. O acervo está arquivado e não declara licença de redistribuição. | Decodificação: validação automatizada prevista |
| Remielle Dan · `zzz-remielle` | Covenant of Dayat · Bardo · Eiradaan | `assets/card-art/zzz-remielle.webp` | WebP de 383 × 680 já adotado pelo projeto. A autoria original não consta no histórico da imagem. [Commit de origem](https://github.com/felipegoncales05-pixel/T20-Guia-das-Fichas/commit/fcf0303) | Decodificou em V1, V2 e Lista sem rede externa |

O inventário em execução encontrou dois registros de ZZZ e nenhuma variante cadastrada para eles. Classe e raça foram lidas de `info.className` e `info.race`. Os IDs e links são os mesmos do roteador. As facções são metadados de exibição vinculados ao ID, confirmados no [catálogo oficial de Zenless Zone Zero](https://zenless.hoyoverse.com/en-us/main).

O acervo ZZZ-Assets está arquivado e sem licença declarada. Foram examinados os 29 ícones circulares e os nomes de modelos da árvore. O arquivo `IconRoleCircle13.png` foi conferido visualmente como retrato de Hoshimi Miyabi, embora o nome da personagem não conste no próprio arquivo. A fotografia de cosplay foi substituída por esse ícone na branch do PR. **A reprodução de arte do jogo não recebe licença automaticamente porque o arquivo está publicamente disponível**; o acervo permanece sem licença de redistribuição declarada. É necessária revisão de direitos antes da publicação definitiva. [ZZZ-Assets](https://github.com/m4urlclo0/ZZZ-Assets) · [Guia de criações de fãs](https://www.hoyolab.com/article/30075725?lang=en-us)

## Comparação visual

| Modo | Desktop | Celular |
| --- | --- | --- |
| Disco Lateral V2 · Atlas anterior, referência e implementação | [1440 px](disco-1440.webp) | [390 px](disco-390.webp) |
| Anel Integrado V1 · Referência e implementação | [1440 px](anel-1440.webp) | [390 px](anel-390.webp) |

**Aviso:** as quatro capturas listadas acima foram produzidas antes da substituição da fotografia de cosplay pelo ícone original de Miyabi; precisam ser regeneradas para refletir a versão atual. A comparação funcional usa o recurso existente do Atlas.

## Arquitetura e validação

- `atlas-zzz.css` e `atlas-zzz.js` apresentam as duas composições e as facções. `atlas.js`, `atlas-themes.js` e `index.html` ligam o módulo ao Atlas e reutilizam busca, filtros, paginação, comparação e rotas.
- `app.js` encaminha os dois retratos locais ao renderizador compartilhado na rota do Atlas. `assets/card-art/sources.json` registra a origem dos dois arquivos e `scripts/build-site.cjs` inclui os créditos licenciados no bundle regenerado.
- `tests/atlas-zzz-browser.cjs` cobre 360, 390, 768, 1024 e 1440 px. Exercita os dois layouts, Galeria/Lista, busca com foco, filtros, comparação, os dois links de ficha, volta pelo histórico, rota direta, falha de mídia e reserva de espaço sob carregamento lento.
- Passaram os 13 testes Node e `node scripts/build-site.cjs --check`. A auditoria `node scripts/audit-atlas-phase2.cjs 7ba1e1d` confirmou os mesmos 421 dossiês, 42 universos e 119 formas adicionais, com os hashes de dados e regras idênticos à base.
