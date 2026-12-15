# Leitura das miniaturas no mapa

Abra a [galeria](../gallery.html#halfling), escolha a ancestralidade, selecione **Antes e depois · escala do mapa** e use **1×**. Cada par mantém a mesma ficha, o mesmo fundo e a mesma direção. À esquerda fica a versão `4cb074a`, à direita a revisão da arte `7d4e97c`. O empacotamento final `8ddf629` omitiu dois estudos sem uso e reproduziu as duas pranchas completas com as mesmas assinaturas.

As 2.658 comparações usam células de 56 × 70 pixels, uma aproximação do tamanho da miniatura no mapa tático com o zoom inicial. As células alternam entre paletas claras e escuras. As pastas guardam os parâmetros em `pairs.json.gz`, a imagem e a assinatura em `readability.json`. A escala interna permanece em 96 × 120. Os 42 padrões iniciais e as escolhas de personagens salvos mantêm os mesmos identificadores.

## O que conferir

| Caso | Original e instrução | Comparação na escala do mapa | Critério de encaixe |
| --- | --- | --- | --- |
| Hobbit | [Prancha](../illustrated/halfling-jaws.png) · [instrução](../illustrated/halfling-jaws.md) | [124 pares](halfling/pairs.png) | Os cortes curtos deixam o sorriso inteiro visível. O bigode cobre a boca sem tocar o olho. |
| Infernal | [Prancha](../illustrated/fiend-jaws.png) · [instrução](../illustrated/fiend-jaws.md) | [316 pares](fiend/pairs.png) | Os 16 desenhos acompanham a presa e a boca nas 48 combinações de barba, cabelo e chifres. |
| Centauro | [Prancha](../illustrated/centaur-jaws.png) · [instrução](../illustrated/centaur-jaws.md) | [124 pares](centaur/pairs.png) | A linha curta da face distante e a inclinação do bigode acompanham cada mandíbula. |
| Marcas | [Prancha](../illustrated/hill-tokens.png) · [instrução](../illustrated/hill-tokens.md) | [Raijin](spark-kindled/pairs.png) · [Golem](golem/pairs.png) · [Orc](orc/pairs.png) | O rosto selecionado determina a posição da marca. A tinta respeita a pele visível. Acessórios acompanham a orelha, a mecha ou a têmpora. |

As quatro ilustrações novas foram produzidas com o ImageGen integrado. Os originais transparentes e as instruções ficam em `illustrated/`. As receitas medem a posição da boca e o tamanho de cada recorte. O empacotador extrai a arte e corrige índices de cor em trechos registrados. Ele mantém o contorno e os pixels transparentes. Os Anões conservam as [barbas integradas](dwarf/pairs.png). Nos demais conjuntos conferimos também a [Harpia](harpy/pairs.png), o [Dúplice](changeling/pairs.png) e o [Humano](human/pairs.png).

As orelhas de [Lepus](lepus/pairs.png) e Centauros, as [listras do Grimalkin](grimalkin/pairs.png) e as [escamas do Kobold](kobold/pairs.png) usam regiões da ilustração original. Nas Harpias, **Igual ao cabelo** reproduz o comportamento das fichas antigas. Uma [cor de asa escolhida](../precision/harpy/feminine-wings.png) continua independente do cabelo e das garras.

No [inventário de máscaras](../precision/README.md), confira tecidos, couro, metal e partes fixas antes da montagem. A sombra do couro e os reflexos do aço usam os limites de cada peça. A inspeção final detectou quatro amostras isoladas na gola do Golem depois do ajuste de contraste. Restringimos o brilho à placa inferior e conferimos novamente os 14 trajes. Nenhuma das 314 peças apresentou pixels de tecido ou acabamento sem vizinhos do mesmo canal.

## Validação

- Cada [registro individual](../manifest.json) aponta para originais, máscaras, observações e comparações. O inventário inclui 693 peças nas 21 ancestralidades. Os testes cobrem 134.445 combinações em cada direção, 325.040 renderizações de paleta e 131.880 combinações de tecido e acabamento.
- A revisão [oeste](../refinement/catalog/west.json) e a [leste](../refinement/catalog/east.json) incluem 1.194 exemplos cada. As duas passaram sem defeito novo. A segunda verifica também cores contrastantes, mãos levantadas e equipamento. Confira os [padrões](../refinement/catalog/west-defaults.png), os [acabamentos](../refinement/catalog/west-trim.png) e as [barbas com equipamento](../refinement/catalog/east-beards.png).
- O navegador conferiu o editor e os mesmos personagens nas duas orientações da mesa tática. O editor apresenta a vista oeste. O teste desfaz o espelhamento da vista leste para comparar os pixels. Veja o [editor Raijin](../precision/spark-kindled/feminine-editor.png) e os [nove penteados na mesa](../precision/spark-kindled/gm.png).
- O diorama foi testado em uma cópia isolada de `gm-table-diorama` na revisão `0a243fd`, com a arte e a aparência desta versão. As capturas de [taverna](harpy/tavern.png), [neve](harpy/field.png) e [caverna escura](harpy/cave.png) mostram amostras por ancestralidade. O teste compara as telas das miniaturas antes e depois da troca de modo. A funcionalidade de diorama permanece na branch de origem.
- A contagem mínima de oito pixels nativos modificados por marca sinaliza falhas de encaixe. A aprovação visual exige também legibilidade na escala do mapa, com as duas paletas. Os testes reconstroem a metade revista de cada par diretamente da arte em uso.

## Reproduzir

Com Node 24 e as dependências da raiz e de `scripts/player-art` instaladas, execute na raiz em PowerShell. Use uma ancestralidade por vez. Guarde os resultados em uma pasta temporária até a aprovação.

```powershell
$id = 'halfling'
$env:ART_REVIEW = 'test-results-art/readability/replay'
$env:ART_BASELINE = 'test-results-art/readability/baseline'
$env:ART_BASELINE_REVISION = '4cb074a'
New-Item -ItemType Directory -Force -Path $env:ART_BASELINE
git archive -o "$env:ART_BASELINE/previous.tar" $env:ART_BASELINE_REVISION apps/web/src/art packages/domain/src/appearance.ts
tar -xf "$env:ART_BASELINE/previous.tar" -C $env:ART_BASELINE
node scripts/player-art/illustrated.mjs $id --check
node scripts/player-art/masks.mjs $id
node scripts/player-art/readability.mjs $id
node scripts/player-art/catalog.mjs west
node scripts/player-art/catalog.mjs east
npm --prefix scripts/player-art test
```

Siga também a [inspeção do editor e da mesa](../precision/README.md). Para o Raijin, defina `$env:VAGABOND_PATCH_REVIEW = '1'`. Para repetir a verificação de iluminação, prepare uma cópia descartável em `test-results-art/readability/diorama` com as dependências instaladas. Preserve o código do mapa nessa cópia.

```powershell
$dir = 'test-results-art/readability/diorama'
Copy-Item -Recurse -Force -Path 'apps/web/src/art/*' -Destination "$dir/apps/web/src/art/"
Copy-Item -Force packages/domain/src/appearance.ts "$dir/packages/domain/src/appearance.ts"
Copy-Item -Force scripts/player-art/environment.spec.ts.in "$dir/tests/e2e/environment.spec.ts"
$env:VAGABOND_FACE_REVIEW = $id
$env:VAGABOND_E2E_PORT = 4327
& "$dir/node_modules/.bin/playwright" test environment.spec.ts --config="$dir/playwright.config.ts" --workers=1 --timeout=110000
```
