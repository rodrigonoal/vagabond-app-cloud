# Revisão das miniaturas de jogadores

[Galeria local](gallery.html) · [42 visuais iniciais](review/catalog/west-accents.png) · [Acabamentos antes e depois](review/catalog/compare-accents.png) · [Cinco viajantes na mesa](review/travelers/travelers.png) · [Registro das 21 ancestralidades](manifest.json)

A galeria permite alternar a orientação, a ancestralidade e a escala. Para conferir um encaixe, abra a mesma prancha nas duas orientações. Em **Antes e depois**, a prancha **Visuais iniciais** mostra cada dupla anterior à esquerda e a nova à direita. Nas pranchas de redesenho, a primeira linha de cada par mostra a versão `1ce387f` e a segunda mostra a revisão na mesma escala. As colunas seguem a ordem dos itens em cada versão.

| Peças | Antes e depois | Oeste | Leste |
| --- | --- | --- | --- |
| Cabeças | [Comparar](review/catalog/compare-heads.png) | [Oeste](review/catalog/west-heads.png) | [Leste](review/catalog/east-heads.png) |
| Roupas | [Comparar](review/catalog/compare-outfits.png) | [Oeste](review/catalog/west-outfits.png) | [Leste](review/catalog/east-outfits.png) |
| Armaduras | [Comparar](review/catalog/compare-armor.png) | [Oeste](review/catalog/west-armor.png) | [Leste](review/catalog/east-armor.png) |
| Barbas | [Comparar](review/catalog/compare-beards.png) | [Oeste](review/catalog/west-beards.png) | [Leste](review/catalog/east-beards.png) |

## O que mudou na produção

A [investigação](provenance.md) rastreou as 21 imagens transparentes originais até as saídas do ImageGen. O conversor recuperado reproduz as 336 peças originais. A [comparação das peças isoladas](source-comparison.html) mostra a perda de qualidade antes da montagem. Scripts posteriores repetiam fivelas em 120 das 126 armaduras e construíam cachos e barbas com formas repetidas. Além disso, dois índices inválidos apagavam 1.276 pixels em 27 armaduras.

O [fluxo recuperado](workflow.md) usa as ilustrações aprovadas como referência. O [agente de direção de arte](../../../.codex/agents/vagabond_art_director.toml) orienta a comparação com os Anões e Orcs, a revisão de cada anatomia e a preservação de peças bem resolvidas. Cada [nova ilustração](illustrated/) tem o pedido de produção e as referências ao lado do PNG. Os scripts extraem, registram e validam as peças.

As 126 armaduras são trajes completos. Continuam cosméticas. Há 96 peças de barba e bigode para seis ancestralidades, desenhadas para o respectivo maxilar. Os Anões têm 24 cabeças masculinas com barba ou bigode integrados, além das quatro opções sem barba. As mechas que caem atrás dos ombros ficam separadas das que passam sobre o rosto ou a gola.

## Seleções iniciais e personalização

A revisão manteve as roupas e os traços dos 42 visuais iniciais. Em 34 deles, mudou a cor de um detalhe da roupa. [Oeste](review/catalog/west-accents.png) e [leste](review/catalog/east-accents.png) mostram o resultado ao criar o personagem ou restaurar o padrão.

O acabamento varia conforme a roupa. Nos [lenços de Kobolds e humanos](review/catalog/scarves.png), a cor acompanha as dobras e as pontas, enquanto a fivela continua dourada. As colunas mostram carmesim, gelo, jade e ameixa. Outros trajes usam a capa, a gola, a faixa ou o bordado. A opção **Original** recupera as cores ilustradas da peça e mantém as outras escolhas. Fichas com uma cor de acabamento salva usam essa cor na nova área. Fichas anteriores ao seletor mantêm as cores originais. As demais pranchas e capturas documentam a revisão original.

Usei 32 das referências como 16 pares iniciais. As cores foram aproximadas visualmente com a paleta do jogo. Orc, Kobold, Centauro, Harpia e Slime mantiveram suas escolhas padrão. A última Raijin com mecha branca é uma opção adicional. Os cinco [viajantes](../../../tests/fixtures/travelers.ts) podem ser montados no editor comum. As combinações iniciais dos jogadores ficam separadas das escolhas do bestiário e das aparências personalizadas já salvas.

- [Infernais](review/catalog/west-horns.png) têm três formatos de chifre para cada penteado. A cor dos chifres é independente, e a cauda acompanha a pele. O [recorte antigo](review/fiend/selector-before.png) cortava as pontas dos três formatos. O [novo enquadramento](review/fiend/feminine-editor.png) deixa a cabeça inteira visível.
- [Ifrites](review/flame-kindled/all.png) têm novas cristas e encaixes de cabeça. [Raijin](review/spark-kindled/all.png) têm silhuetas mais leves e trajes inspirados em tempestades. A [mecha branca](review/travelers/spark-kindled.png) preserva a curva sobre o rosto, com olho e faíscas redesenhados. Há 11 cores de raio.
- Os olhos têm 15 opções, incluindo preto. O acabamento tem 14 cores e a opção Original. As [bordas dos casacos](review/fiend/edging-after.png) mudam por inteiro. As [garras das Harpias](review/harpy/talons-after.png) mantêm a cor. Os [espinhos da cauda do Draconato](review/draken/spines.png) têm controle próprio.
- O retrato do cabeçalho abre a imagem e a edição da miniatura. Na ausência de uma foto, o cabeçalho mostra a miniatura. A mesa mantém cada orientação salva e inicia novos monstros a oeste e novos heróis, aliados e invocações a leste.

## Verificação

A revisão considerou 111.947 configurações em cada direção, incluindo pelo menos 256 combinações com sementes fixas por ancestralidade e base. A verificação de cor executou 274.988 renderizações. Esses números incluem as matrizes programáticas. A inspeção visual usou pranchas de comparação, ampliações e capturas do aplicativo. Cada pasta em [review](review/) traz os parâmetros em `config.json.gz`, as duas capturas do editor e a mesa.

Na revisão conjunta, a [ponta solta da capa](review/spark-kindled/cloak-before.png) levou à inclusão de um [forro ilustrado](review/spark-kindled/cloak-after.png). As máscaras das garras e das bordas foram ajustadas. Depois da correção dos botões de chifres, as passagens [oeste](review/catalog/west.json) e [leste](review/catalog/east.json) da revisão `243bff6` cobriram 1.167 figuras cada. As 18 pranchas coincidiram com os arquivos de referência e as duas revisões consecutivas terminaram sem novos defeitos reproduzíveis.

| Validação | Resultado |
| --- | --- |
| Compilação, tipos e API | Passou. Vite avisou sobre pacotes acima de 500 kB. |
| Vitest | 3.635 testes em 52 arquivos |
| Fontes, máscaras e arquivos de revisão | 50 testes |
| Playwright | 39 cenários de miniaturas e mesa, 21 revisões no editor e na mesa, 1 fluxo de retrato local e nuvem |

## Reprodução em PowerShell

Use Node 24, as dependências do projeto, o Chromium do Playwright e a [instalação das ferramentas de arte](workflow.md). Execute os comandos na raiz do repositório. A comparação histórica precisa do commit `1ce387f`. A variável `ART_REVIEW` direciona as novas pranchas para uma pasta de trabalho.

```powershell
npm run build
node_modules/.bin/vitest run --exclude "tests/e2e/**" --maxWorkers=3 --testTimeout=60000 --hookTimeout=60000
npm --prefix scripts/player-art test
node scripts/player-art/illustrated.mjs fiend --check
$env:ART_REVIEW = 'test-results-art/production/final'
$env:EXPANDED_REVIEW = '1'
node scripts/registration-review.mjs
node scripts/composition-colors.mjs
node scripts/player-art/catalog.mjs compare
node scripts/player-art/catalog.mjs west
node scripts/player-art/catalog.mjs east
Remove-Item Env:EXPANDED_REVIEW
node_modules/.bin/playwright test pixel-art.spec.ts gm-encounter-generation.spec.ts gm-tactical-assistance.spec.ts --workers=1 --timeout=120000
node_modules/.bin/playwright test cloud-library.spec.ts -g 'frames and keeps a local portrait' --workers=1 --timeout=120000
$env:VAGABOND_ART_CASE = (Get-Content -Raw docs/sprite-studies/production/review/catalog/west.json | ConvertFrom-Json).order -join ','
node_modules/.bin/playwright test pixel-art.spec.ts -g 'ancestry art review' --workers=1 --timeout=120000
Remove-Item Env:VAGABOND_ART_CASE
```

O [registro](manifest.json) relaciona cada ancestralidade às decisões visuais e às assinaturas dos arquivos. Para reproduzir uma célula da galeria, descompacte o JSON correspondente em `review/catalog`. Escolha a prancha, a linha e a coluna em `cells`. Cada entrada guarda a seleção e o equipamento usados por [catalog.mjs](../../../scripts/player-art/catalog.mjs).
