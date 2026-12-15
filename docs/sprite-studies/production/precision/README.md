# Inspeção das miniaturas

Cada pasta contém um registro `inspection.json` com as peças conferidas, a assinatura dos pixels de origem e da máscara, observações visuais e os resultados das verificações. A presença de uma pasta de trabalho ou de imagens geradas pelo teste não aprova a peça. O [registro principal](../manifest.json) aponta para as revisões concluídas.

Nas pranchas `*-masks.png`, cada linha mostra quatro peças isoladas e as mesmas quatro máscaras à direita. A ampliação é de 2×, com blocos inteiros. A célula zero é a primeira da primeira linha. Cada peça fica centralizada na própria célula. As coordenadas de pontos destacados em `detached` e `holes` são locais à peça original. Esses campos indicam onde conferir penas, franjas, aberturas e outras áreas isoladas. A ferramenta não preenche essas áreas.

| Cor na máscara | Material |
| --- | --- |
| Azul-marinho | Contorno |
| Cinza | Material fixo |
| Ciano | Tecido |
| Rosa | Acabamento |
| Laranja | Pele |
| Verde-claro | Cabelo, pelo ou penas |
| Vermelho | Íris |
| Verde-azulado | Cauda independente |
| Violeta | Chifres |
| Azul | Espinhos |
| Amarelo | Raios |

Em `contrast.png` cada linha segue uma roupa. As quatro primeiras colunas mostram a aplicação do acabamento Original, verde-limão, gelo e carmesim. As quatro seguintes repetem as cores com os braços levantados. A última coluna de cada grupo olha para o outro lado. Em `all.png` cada linha mantém o penteado enquanto as colunas percorrem as roupas.

## Cobertura da revisão

O inventário registra 232 cabeças, 314 trajes e variantes de corpo, 96 barbas, 17 acessórios específicos, [14 marcas e adornos](halfling/accessories-masks.png) e 20 peças comuns. As peças comuns aparecem uma vez, em [Humano](human/shared-masks.png). O verificador confere as assinaturas das peças e exige que cada posição dos arquivos de jogador apareça uma única vez. Os arquivos de criaturas têm um [registro próprio](../../../bestiary/manifest.json).

Em cada pasta, `all.png` percorre penteados e trajes. Nas pastas de Infernal e Draconato, as pranchas de chifres mostram também as variações de cada rosto. As combinações completas com cores, poses e equipamento são verificadas por programa. As capturas do editor e da mesa reproduzem exemplos selecionados. Na mesa, confira as duas direções.

As ilustrações novas têm referências e instruções junto aos originais de [Harpia](../illustrated/harpy-aegis.md), [Infernal](../illustrated/fiend-crowns.md) e Draconato com chifres [enrolados](../illustrated/draken-ram.md) ou [bifurcados](../illustrated/draken-fork.md). As correções de cor ficam nas receitas de cada ancestralidade e nos limites do acabamento. O [relatório](../review.md) reúne as comparações.

## Capturas do editor

Os dois visuais iniciais de Goblin.

![goblin first](goblin/editor-first.png) ![goblin second](goblin/editor-second.png)

A sequência de Infernais mostra o cabelo preso com cada par de chifres e a crista masculina com os chifres para trás.

![fiend tied0](fiend/editor-tied0.png) ![fiend tied1](fiend/editor-tied1.png) ![fiend tied2](fiend/editor-tied2.png) ![fiend crest](fiend/editor-crest.png)

Os cinco penteados femininos de Raijin com pele Areia, olhos Sol e tapa-olho. A [prancha de controle](spark-kindled/patch.png) mostra os nove penteados com e sem tapa-olho, incluindo a vista espelhada.

![spark-kindled patch0](spark-kindled/editor-patch0.png) ![spark-kindled patch1](spark-kindled/editor-patch1.png) ![spark-kindled patch2](spark-kindled/editor-patch2.png) ![spark-kindled patch3](spark-kindled/editor-patch3.png) ![spark-kindled patch4](spark-kindled/editor-patch4.png)

## Reproduzir uma revisão

```powershell
$env:ART_REVIEW = 'test-results-art/precision/current'
$id = 'harpy'
node scripts/player-art/illustrated.mjs $id --check
if ($id -eq 'human') {
    node scripts/player-art/precision.mjs $id --shared
} else {
    node scripts/player-art/precision.mjs $id
}
node scripts/atelier.mjs $id
node scripts/composition-colors.mjs $id
$env:FAST_REVIEW = 1
$env:EXPANDED_REVIEW = 1
node scripts/registration-review.mjs $id
$env:VAGABOND_FACE_REVIEW = $id
$env:VAGABOND_SUIT_REVIEW = '1'
node_modules/.bin/playwright test miniature-review.spec.ts --workers=1 --timeout=110000
```

O teste de interação combina cada tecido com Original e todos os acabamentos. Para cada pixel, prevê a cor a partir das duas seleções isoladas e confere o resultado composto. A inspeção visual compara as regiões com a ilustração antes de aceitar as máscaras. O teste de navegador coloca na mesa os mesmos personagens selecionados no editor e compara os pixels das duas orientações.
