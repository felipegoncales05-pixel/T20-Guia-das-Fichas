# Atlas de Genshin Impact

O menu em `#/atlas/genshin-impact` segue o HTML V1 autorizado como referência de design. A `main` de base é `d79eaebbe563997e51ec42675c1b25fb6c290321`, que já contém Chaldea. O Atlas seleciona os registros de Genshin por universo e usa a API dos dossiês para resolução de variantes, imagens e valores de nível. O elenco atual tem **Raiden Shogun** e **Xiao**, sem formas adicionais. Furina e Nahida aparecem na referência visual e ficam fora do elenco integrado enquanto não houver fichas.

## V1 e integração lado a lado

| Captura do Chromium | 390 px | 1440 px |
| --- | --- | --- |
| Protótipo V1 e menu integrado | [Comparar](capturas/390-comparativo.webp) | [Comparar](capturas/1440-comparativo.webp) |
| Atributos de Raiden | [Ver](capturas/390-raiden.webp) | [Ver](capturas/1440-raiden.webp) |
| Atributos de Xiao | [Ver](capturas/390-xiao.webp) | [Ver](capturas/1440-xiao.webp) |
| Arma | [Ver](capturas/390-arma.webp) | [Ver](capturas/1440-arma.webp) |
| Artefatos | [Ver](capturas/390-artefatos.webp) | [Ver](capturas/1440-artefatos.webp) |
| Constelação | [Ver](capturas/390-constelacao.webp) | [Ver](capturas/1440-constelacao.webp) |
| Talentos | [Ver](capturas/390-talentos.webp) | [Ver](capturas/1440-talentos.webp) |
| Perfil | [Ver](capturas/390-perfil.webp) | [Ver](capturas/1440-perfil.webp) |
| Busca por Anemo | [Ver](capturas/390-busca.webp) | [Ver](capturas/1440-busca.webp) |
| Reserva após falha de arte | [Ver](capturas/390-erro-arte.webp) | [Ver](capturas/1440-erro-arte.webp) |

- Permanecem o roster circular horizontal, a hierarquia Noto Sans e Noto Serif, as seis abas, o sigilo de fundo, as cores por elemento e os três eixos do desktop. Em telas estreitas, as abas rolam horizontalmente acima da arte e do painel.
- As adaptações incluem valores e links reais, área de consultação do painel, seletor de nível, modal nativo com retorno de foco, reforço de contraste no painel e reserva editorial identificada. O rodapé de projeto e os comandos de saída do V1 assumem a navegação dentro do menu.
- Para comparar a geometria, as capturas do V1 selecionam a própria Raiden do protótipo. Os arquivos de arte remotos foram bloqueados nas capturas do V1 para publicar a comparação com a reserva da referência. As fontes abertas usadas na integração estão em `assets/fonts/` com as licenças OFL.

## Mapa dos campos

| Aba | Campos de produção | Lacunas ou distinções |
| --- | --- | --- |
| Atributos | `info`, `attrs`, `statFor`, `attrDelta` e `excerpt` | Os valores de nível são os mesmos subtotais da ficha de Tormenta20. A origem ainda a escolher de Xiao continua identificada. |
| Arma | Tipo de arma da HoYoverse, `attacks[0]` e equipamento correspondente de `gear` | Raiden usa lança em Genshin e tem espada longa registrada no T20. Proficiências e despesas só aparecem quando registradas como parte da ficha. |
| Artefatos | Cinco posições da composição V1 e lista real `gear` | As cinco posições são visuais. Os itens T20 aparecem separadamente, com quantidade, descrição e regra registradas. |
| Constelação | Seis nós do V1, linha de `progression` do nível selecionado e link para o guia | O catálogo não liga os nós de Genshin a poderes de Tormenta20. |
| Talentos | `initial`, `techniques`, `progression` e link ao guia | O menu conserva os rótulos editoriais, custos, requisitos e efeitos conforme a ficha. Nenhuma magia ou habilidade é concedida pela interface. |
| Perfil | `name`, `universe`, `info`, `summary`, `sources` e fontes oficiais para elemento, nação, arma e raridade | As referências da franquia e de regras ficam em grupos separados. |

[Informações oficiais de Raiden](https://genshin.hoyoverse.com/en/news/detail/104016) · [Informações oficiais de Xiao](https://genshin.hoyoverse.com/en/news/detail/8642)

O hash interno guarda o personagem, a chave da forma, a aba e o nível. Voltar e avançar usa o histórico do navegador. O link Atlas dentro do dossiê restaura a última posição daquele personagem na sessão.

## Auditoria de imagens

| Resultado | Total |
| --- | ---: |
| Ilustrações reais exibidas no Atlas | **2** |
| Ilustrações com permissão de uso verificada | **0** |
| Imagens fornecidas pelo usuário | **2** |
| Pôsteres editoriais de reserva ainda disponíveis | **2** |
| Personagens com licença de redistribuição pendente | **2** |

Os dois WebPs entregues pelo usuário foram integrados localmente: Raiden (252 × 396) e Xiao (262 × 380). Eles são usados pelo mesmo manifesto no palco, no avatar e na capa principal dos dossiês. Os arquivos são transparentes, conservam as dimensões originais e têm fallback editorial nos casos de falha real.

As imagens antigas continuam documentadas na auditoria externa, mas já não são requisitadas para esses retratos. **Receber um arquivo do usuário não comprova licença de redistribuição do titular da obra.** Por isso, os créditos distinguem procedência do arquivo, direitos dos personagens e a pendência de licença, sem atribuir Creative Commons ou autorização oficial. [Auditoria atualizada](media-audit.json).

As capturas versionadas neste diretório foram geradas antes das duas artes serem incorporadas. As novas capturas de palco, avatar e dossiê são disponibilizadas como artefatos do workflow Chromium da atualização do PR.

## Validação

- O Chromium exercita 360, 390, 768, 1024 e 1440 px, os seis painéis, as duas fichas, foco, Escape, Tab, histórico, preferências de movimento e os subtotais de Tormenta20 nos níveis 1–12.
- Os **421 dossiês**, **42 universos** e **119 formas adicionais** preservaram os hashes da base. A auditoria compara 41 scripts de conteúdo e os registros materializados. Os casos de regressão exercitam o Atlas central, Chaldea, New Eridu, JoJo, SIGNALIS, Tracen e o Laboratório.
- O workflow envia as capturas para o artefato **responsivo-capturas**. A publicação em GitHub Pages continua vinculada à integração da branch principal.

```sh
node scripts/build-site.cjs --check
node scripts/audit-atlas-phase2.cjs d79eaeb
node tests/atlas.cjs
T20_GENSHIN_SCREENSHOTS=/tmp/capturas-genshin node tests/atlas-genshin-browser.cjs
node tests/atlas-browser.cjs
node tests/atlas-fate-browser.cjs
node tests/atlas-zzz-browser.cjs
node tests/atlas-phase2-browser.cjs
node tests/portraits-browser.cjs
node tests/responsive-browser.cjs
```

Com `T20_GENSHIN_V1` apontando para o HTML anexo, a suíte também gera as imagens de referência do comparativo.
