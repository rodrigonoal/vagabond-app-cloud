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

## Reproduzir uma revisão

```powershell
$env:ART_REVIEW = 'test-results-art/precision/current'
$id = 'harpy'
node scripts/player-art/illustrated.mjs $id --check
node scripts/player-art/precision.mjs $id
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
