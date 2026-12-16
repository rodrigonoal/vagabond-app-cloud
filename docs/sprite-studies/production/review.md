# Revisão das miniaturas de jogadores

[Galeria local](gallery.html) · [42 visuais iniciais](refinement/catalog/west-defaults.png) · [Acabamentos antes e depois](refinement/catalog/compare-accents.png) · [Cinco viajantes na mesa](refinement/travelers/travelers.png) · [Registro das 21 ancestralidades](manifest.json)

## Seleção de visuais iniciais

A revisão `be561fdc` aplica as 22 referências no primeiro acesso e em **Restaurar padrão**. A base feminina de gelo já correspondia à referência. Os 21 novos padrões usam peças existentes. As escolhas anteriores fixadas em [poses/looks.json](poses/looks.json) mantêm as provas de encaixe reproduzíveis. Conferimos o editor e 44 miniaturas da mesa, com as duas direções de cada referência. Na Lepus feminina de orelhas eretas, a mecha cobre a ponta do lenço e deixa a gola visível. Veja os [42 padrões](refinement/catalog/west-defaults.png) e a [vista oposta](refinement/catalog/east-defaults.png).

## Poses, rostos e cores

A [galeria das 21 ancestralidades](gallery.html#human) abre os retratos salvos no editor. Selecione **Poses · mapa nas duas direções** para ver os mesmos personagens na mesa. As poses são estáticas. A Harpia continua ocupando o mesmo espaço no mapa.

| Revisão | Comparações |
| --- | --- |
| Mãos, mangas e equipamento | [Humano](poses/human/fitting.png), [Anão](poses/dwarf/fitting.png), [Centauro](poses/centaur/fitting.png) e [Harpia](poses/harpy/fitting.png) |
| Harpia | [Oito penteados ao lado dos Silfos](poses/harpy/glide.png) e [56 encaixes com roupas e armaduras](poses/harpy/all.png) |
| Infernal | [Antes, depois e controle no editor](poses/fiend/horns/editor.png) e [no mapa](poses/fiend/horns/map.png) para o cabelo preso com os três pares de chifres |
| Slime | [Proporções ao lado dos Ondinos](poses/acid-kindled/pilot.png), [cores e trajes](poses/acid-kindled/suits.png) e [retratos](poses/acid-kindled/editor.png) |
| Kobold | [Comparação das duas bases](poses/kobold/pair.png) e [marcas no focinho](poses/kobold/after.png) |

O [guia de reprodução](poses/README.md) separa a verificação de 100.763 poses por direção da inspeção adicional de 10.460 combinações de rosto e traje, em repouso e com equipamento. Revimos 1.473 variações de rosto e 1.492 encaixes de cabelo e gola. As manchas opcionais ganharam contraste em pelagem de pedra, escamas de bronze e rosa e rostos de gel. A mudança mantém o contorno das marcas e vale para as duas bases. As duas passagens finais pelo catálogo cobriram 1.194 exemplos em cada direção na revisão `dd419317`.

## Arquivo da revisão de anatomia e cor

A [galeria](gallery.html) reúne as 21 ancestralidades. Selecione **Antes e depois · escala do mapa** em **1×** para comparar a mesma ficha em `4cb074a` à esquerda e na versão refinada à direita. O [relatório de leitura no mapa](readability/README.md) inclui as pranchas, os originais, as máscaras e a reprodução dos testes. A opção **Arquivo · anatomia e cor** mantém as comparações da etapa anterior.

Conferimos 693 peças e suas máscaras nas 21 ancestralidades. Os testes cobriram 134.445 combinações em cada direção, 325.040 renderizações de paleta e 131.880 combinações de tecido e acabamento. As duas revisões visuais finais incluíram 1.194 exemplos em cada direção. A [guia de inspeção](precision/README.md) explica a diferença entre as verificações de pixels e as pranchas selecionadas para inspeção visual.

| Conferência | Evidência |
| --- | --- |
| Harpia | [Seis armaduras](illustrated/harpy-aegis.png) desenhadas a partir da [postura civil](illustrated/harpy-aerie.png), [56 combinações](precision/harpy/all.png) e [asas com equipamento](precision/harpy/flight-test.png). |
| Infernal | [Os 24 rostos](precision/fiend/crowns.png) incluem a nova crista masculina e os três pares de chifres atrás do cabelo preso. |
| Raijin | [O tapa-olho](precision/spark-kindled/patch.png) acompanha quatro penteados masculinos e cinco femininos. O teste verifica a íris próxima, a íris distante quando visível e a franja, nas 15 cores de olhos e em todos os trajes. |
| Draconato | [Três tipos de chifre](precision/draken/all-crowns.png) e [15 trajes sem cauda](precision/draken/absent.png). A cauda visível mantém cores próprias para as escamas e os espinhos. |
| Kobold | [As caudas](precision/kobold/tails.png) seguem a pele nas cinco paletas. A leitura de aparências antigas ignora a escolha anterior de cor da cauda. |
| Goblin | [Capuz ameixa e bolsa](precision/goblin/masculine-editor.png) e [rabo de cavalo dourado com manto cobre](precision/goblin/feminine-editor.png). |

Ao trocar ancestralidade ou gênero, a ficha usa o padrão da nova combinação na primeira visita. Se voltar à combinação durante a edição, recupera as escolhas feitas para ela. A ficha salva somente a aparência ativa. **Restaurar padrão** aplica o padrão daquela combinação.

## Padrões de Orcs, Centauros e Harpias

Os [seis visuais escolhidos](refinement/catalog/selected.png) aparecem na criação e em **Restaurar padrão**. A prancha segue a ordem das capturas escolhidas, com o par de Orcs à esquerda na primeira linha e o par de Harpias à direita na segunda. As escolhas já salvas e os padrões do bestiário continuam disponíveis.

Na [comparação da juba e da trança](refinement/orc/collars.png), cada par mostra o encaixe anterior à esquerda e o atual à direita. As pontas passam atrás da gola, da correia e do ombro. As placas de cabelo, rosto e roupa permanecem intactas. O teste de regressão compara a gola e o ombro com os mesmos trechos do Orc sem cabelo, nos oito trajes e nas duas orientações.

A revisão `aaae213` cobre 18.708 combinações por orientação nas três ancestralidades. Os 4.860 casos históricos mantiveram os mesmos pixels. A galeria completa inclui os padrões novos nas vistas [oeste](refinement/catalog/west-defaults.png) e [leste](refinement/catalog/east-defaults.png).

## Refinamento de rostos e encaixes

Na [galeria](gallery.html#changeling), as pranchas de arquivo desta etapa comparam a base `ea9886a` com a revisão `1d771d5`. **Ver anterior** e **Ver atual** alternam as duas versões dessa etapa na mesma escala, mantendo a posição da imagem.

| Ancestralidade | Comparação | O que conferir |
| --- | --- | --- |
| Dúplice | [Antes](refinement/changeling/before.png) · [Agora](refinement/changeling/beards.png) | O limite superior das barbas acompanha a curva sob a máscara. Veja também [carvão](refinement/changeling/coal.png) e [jade](refinement/changeling/jade.png). |
| Humano | [Antes](refinement/human/before.png) · [Agora](refinement/human/beards.png) | Quatro cortes por mandíbula, incluindo bigodes curtos e assimétricos. |
| Infernal | [Antes](refinement/fiend/before.png) · [Agora](refinement/fiend/beards.png) | As barbas curtas mostram a presa inteira. Confira também os chifres [altos](refinement/fiend/upright.png) e [para trás](refinement/fiend/swept.png). |
| Centauro | [Cabeças](refinement/centaur/faces.png) · [Barbas anteriores](refinement/centaur/beards-before.png) · [Barbas atuais](refinement/centaur/beards.png) | Oito cabeças novas com um par de orelhas equinas. Os corpos e as armaduras continuam iguais. |
| Orc | [Antes](refinement/orc/before.png) · [Pares na mesma paleta](refinement/orc/kin.png) | Examine a mandíbula e as duas presas nas [tranças](refinement/orc/braids.png), na [crista](refinement/orc/crest.png), no [corte curto](refinement/orc/crop.png) e no [cabelo preso](refinement/orc/tied.png). |
| Harpia | [Antes](refinement/harpy/before.png) · [Agora](refinement/harpy/all.png) · [Punhos e asas](refinement/harpy/flight-test.png) | Seis cabeças e oito corpos com roupas civis novos. Mantivemos o cabelo curto feminino, as tranças, as armaduras e as barbas. |
| Elfo | [Antes](refinement/elf/before.png) · [Agora](refinement/elf/faces.png) | Dois cortes longos em nova escala. Lyria conserva cabelo e traje. |
| Boreal | [Antes](refinement/frost-kindled/before.png) · [Agora](refinement/frost-kindled/faces.png) | As duas últimas cabeças antigas ganharam olhos e sorrisos desenhados na ilustração. |
| Hobbit | [Antes](refinement/halfling/before.png) · [Agora](refinement/halfling/faces.png) | Corte curto e trança, com as [barbas existentes](refinement/halfling/beards.png). |
| Draconato | [Antes](refinement/draken/tails-before.png) · [Agora](refinement/draken/tails.png) | Presas e chifres, cauda sob o punho erguido e acabamento separado das unhas. |
| Kobold | [Antes](refinement/kobold/eyes-before.png) · [Agora](refinement/kobold/eyes.png) | Íris pretas e claras, bordas das cristas e cores do focinho. |

Na [comparação das peças e dos casos](refinement/scope.json), 24.101 dos 34.088 casos de referência mantiveram os mesmos pixels nas duas orientações. Os 9.987 restantes pertencem aos conjuntos revisados. Nenhuma das dez ancestralidades preservadas mudou. Os 804 casos masculinos de Orc e os rostos sem barba de Humanos, Infernais e Dúplices também permaneceram intactos.

A matriz ampliada cobriu **123.307 configurações por orientação** e a verificação de cores fez **274.988 renderizações**. Os testes conferem contato com a mandíbula, olhos livres, posição das presas, roupas, equipamento e simetria entre as duas direções. As duas passagens visuais cobriram 1.167 miniaturas cada, incluindo os [visuais iniciais](refinement/catalog/west-defaults.png), as [barbas em repouso](refinement/catalog/west-beards.png) e [com equipamento](refinement/catalog/east-beards.png). O [registro](manifest.json) identifica a entrada e as assinaturas de cada combinação. As imagens do editor e da mesa ficam em cada pasta revisada.

Na cópia isolada de `1d771d5`, o aplicativo compilou com o aviso de tamanho dos pacotes do Vite. Os 3.639 testes em 52 arquivos passaram. A verificação das fontes, das peças e da galeria passou nos 51 testes. No navegador, 236 seleções do editor coincidiram com os pixels das 472 miniaturas correspondentes na mesa. O teste de barbas também compara os 64 desenhos sem as margens transparentes para identificar a reutilização de uma peça em outro rosto.

| Peças | Estudo histórico | Oeste | Leste |
| --- | --- | --- | --- |
| Cabeças | [Comparar](review/catalog/compare-heads.png) | [Oeste](refinement/catalog/west-heads.png) | [Leste](refinement/catalog/east-heads.png) |
| Roupas | [Comparar](review/catalog/compare-outfits.png) | [Oeste](refinement/catalog/west-outfits.png) | [Leste](refinement/catalog/east-outfits.png) |
| Armaduras | [Comparar](review/catalog/compare-armor.png) | [Oeste](refinement/catalog/west-armor.png) | [Leste](refinement/catalog/east-armor.png) |
| Barbas | [Comparar](review/catalog/compare-beards.png) | [Oeste](refinement/catalog/west-beards.png) | [Leste](refinement/catalog/east-beards.png) |

## O que mudou na produção

A [investigação](provenance.md) rastreou as 21 imagens transparentes originais até as saídas do ImageGen. O conversor recuperado reproduz as 336 peças originais. A [comparação das peças isoladas](source-comparison.html) mostra a perda de qualidade antes da montagem. Scripts posteriores repetiam fivelas em 120 das 126 armaduras e construíam cachos e barbas com formas repetidas. Além disso, dois índices inválidos apagavam 1.276 pixels em 27 armaduras.

O [fluxo recuperado](workflow.md) usa as ilustrações aprovadas como referência. O [agente de direção de arte](../../../.codex/agents/vagabond_art_director.toml) orienta a comparação com os Anões e Orcs, a revisão de cada anatomia e a preservação de peças bem resolvidas. Cada [nova ilustração](illustrated/) tem o pedido de produção e as referências ao lado do PNG. Os scripts extraem, registram e validam as peças.

As 126 armaduras são trajes completos. Continuam cosméticas. Há 96 peças de barba e bigode para seis ancestralidades, desenhadas para o respectivo maxilar. Os Anões têm 24 cabeças masculinas com barba ou bigode integrados, além das quatro opções sem barba. As mechas que caem atrás dos ombros ficam separadas das que passam sobre o rosto ou a gola.

## Histórico das seleções iniciais e da personalização

Na [comparação dos acabamentos](refinement/catalog/compare-accents.png), cada grupo de quatro mostra a dupla com os pigmentos originais à esquerda e com o acabamento escolhido à direita. A cor muda em 34 dos 42 visuais. As primeiras pranchas [oeste](review/catalog/west-accents.png) e [leste](review/catalog/east-accents.png) ficam no arquivo histórico.

O acabamento varia conforme a roupa. Nos [lenços de Kobolds e humanos](review/catalog/scarves.png), a cor acompanha as dobras e as pontas, enquanto a fivela continua dourada. As colunas mostram carmesim, gelo, jade e ameixa. Outros trajes usam a capa, a gola, a faixa ou o bordado. A opção **Original** recupera as cores ilustradas da peça e mantém as outras escolhas. Fichas com uma cor de acabamento salva usam essa cor na nova área. Fichas anteriores ao seletor mantêm as cores originais. As demais pranchas e capturas documentam a revisão original.

Usei 32 das referências como 16 pares iniciais. As cores foram aproximadas visualmente com a paleta do jogo. Orc, Kobold, Centauro, Harpia e Slime mantiveram suas escolhas padrão. A última Raijin com mecha branca é uma opção adicional. Os cinco [viajantes](../../../tests/fixtures/travelers.ts) podem ser montados no editor comum. As combinações iniciais dos jogadores ficam separadas das escolhas do bestiário e das aparências personalizadas já salvas.

- [Infernais](review/catalog/west-horns.png) têm três formatos de chifre para cada penteado. A cor dos chifres é independente, e a cauda acompanha a pele. O [recorte antigo](review/fiend/selector-before.png) cortava as pontas dos três formatos. O [novo enquadramento](review/fiend/feminine-editor.png) deixa a cabeça inteira visível.
- [Ifrites](review/flame-kindled/all.png) têm novas cristas e encaixes de cabeça. [Raijin](review/spark-kindled/all.png) têm silhuetas mais leves e trajes inspirados em tempestades. A [mecha branca](review/travelers/spark-kindled.png) preserva a curva sobre o rosto, com olho e faíscas redesenhados. Há 11 cores de raio.
- Os olhos têm 15 opções, incluindo preto. O acabamento tem 14 cores e a opção Original. As [bordas dos casacos](review/fiend/edging-after.png) mudam por inteiro. As [garras das Harpias](review/harpy/talons-after.png) mantêm a cor. Os [espinhos da cauda do Draconato](review/draken/spines.png) têm controle próprio.
- O retrato do cabeçalho abre a imagem e a edição da miniatura. Na ausência de uma foto, o cabeçalho mostra a miniatura. A mesa mantém cada orientação salva e inicia novos monstros a oeste e novos heróis, aliados e invocações a leste.

## Histórico da primeira verificação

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
$env:ART_REVIEW = 'test-results-art/production/legacy'
$env:FAST_REVIEW = '1'
node scripts/registration-review.mjs
$env:ART_REVIEW = 'test-results-art/production/final'
$env:EXPANDED_REVIEW = '1'
node scripts/registration-review.mjs
node scripts/composition-colors.mjs
node scripts/player-art/catalog.mjs compare
node scripts/player-art/catalog.mjs west
node scripts/player-art/catalog.mjs east
Remove-Item Env:EXPANDED_REVIEW
Remove-Item Env:FAST_REVIEW
node scripts/player-art/orc-review.mjs
node scripts/player-art/flight.mjs
node scripts/player-art/tails.mjs draken
node scripts/player-art/tails.mjs kobold
$env:VAGABOND_FACE_REVIEW = 'human,changeling,fiend,centaur,frost-kindled,elf,halfling,orc,harpy,draken,kobold'
node_modules/.bin/playwright test miniature-review.spec.ts --workers=1 --timeout=120000
$env:VAGABOND_FACE_REVIEW = 'fiend'
foreach ($shape in 'swept','upright') {
    $env:VAGABOND_HORN_REVIEW = $shape
    node_modules/.bin/playwright test miniature-review.spec.ts --workers=1 --timeout=120000
}
Remove-Item Env:VAGABOND_FACE_REVIEW
Remove-Item Env:VAGABOND_HORN_REVIEW
node_modules/.bin/playwright test pixel-art.spec.ts gm-encounter-generation.spec.ts gm-tactical-assistance.spec.ts --workers=1 --timeout=120000
node_modules/.bin/playwright test cloud-library.spec.ts -g 'frames and keeps a local portrait' --workers=1 --timeout=120000
$env:VAGABOND_ART_CASE = (Get-Content -Raw docs/sprite-studies/production/review/catalog/west.json | ConvertFrom-Json).order -join ','
node_modules/.bin/playwright test pixel-art.spec.ts -g 'ancestry art review' --workers=1 --timeout=120000
Remove-Item Env:VAGABOND_ART_CASE
```

O [registro](manifest.json) relaciona cada ancestralidade às decisões visuais e às assinaturas dos arquivos. Para reproduzir uma célula da galeria, descompacte `west.json.gz`, `east.json.gz` ou `compare.json.gz` em `refinement/catalog`. Escolha a prancha, a linha e a coluna em `cells`. Cada entrada guarda a seleção e o equipamento usados por [catalog.mjs](../../../scripts/player-art/catalog.mjs). A pasta `review/catalog` preserva a primeira revisão.
