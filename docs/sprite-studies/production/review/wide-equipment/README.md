# Equipamento em repouso e em movimento

[Comparar A, B, C e D](../wide-comparison/index.html) · [Ver os ataques](../wide-gestures/index.html) · [Conferir a Harpia](../harpy-flight/README.md)

A arma e a mão se posicionam em relação ao punho e ao ombro da ilustração. A moldura de um personagem armado pode passar de 96 para 128 pixels de largura, com os mesmos pés, altura e escala de antes. A Harpia voando usa ao menos 120 pixels. Na Orc com arma de duas mãos, o tronco cobre a manga de apoio quando o punho cruza o corpo. Só os dedos passam à frente do cabo.

As pranchas usam os originais já ilustrados. Não houve geração de imagem. As referências, as variantes descartadas e a comparação específica da Orc estão no [estudo de composição](../wide-comparison/README.md).

## Pranchas em escala nativa

Cada prancha de equipamento traz 60 posições por base. A outra coluna mostra o encaixe em cada traje, com peles, cores, mãos e direções alternadas. A [legenda](wardrobe/labels.js) lista as combinações na ordem exibida.

| Base | Silhueta inteira | Punhos e roupa |
| --- | --- | --- |
| acid-kindled | [Equipamento](wardrobe/acid-kindled-gear.png) | [Trajes](wardrobe/acid-kindled.png) |
| air-kindled | [Equipamento](wardrobe/air-kindled-gear.png) | [Trajes](wardrobe/air-kindled.png) |
| centaur | [Equipamento](wardrobe/centaur-gear.png) | [Trajes](wardrobe/centaur.png) |
| changeling | [Equipamento](wardrobe/changeling-gear.png) | [Trajes](wardrobe/changeling.png) |
| draken | [Equipamento](wardrobe/draken-gear.png) | [Trajes](wardrobe/draken.png) |
| dwarf | [Equipamento](wardrobe/dwarf-gear.png) | [Trajes](wardrobe/dwarf.png) |
| elf | [Equipamento](wardrobe/elf-gear.png) | [Trajes](wardrobe/elf.png) |
| fiend | [Equipamento](wardrobe/fiend-gear.png) | [Trajes](wardrobe/fiend.png) |
| flame-kindled | [Equipamento](wardrobe/flame-kindled-gear.png) | [Trajes](wardrobe/flame-kindled.png) |
| frost-kindled | [Equipamento](wardrobe/frost-kindled-gear.png) | [Trajes](wardrobe/frost-kindled.png) |
| goblin | [Equipamento](wardrobe/goblin-gear.png) | [Trajes](wardrobe/goblin.png) |
| golem | [Equipamento](wardrobe/golem-gear.png) | [Trajes](wardrobe/golem.png) |
| grimalkin | [Equipamento](wardrobe/grimalkin-gear.png) | [Trajes](wardrobe/grimalkin.png) |
| halfling | [Equipamento](wardrobe/halfling-gear.png) | [Trajes](wardrobe/halfling.png) |
| harpy | [Equipamento](wardrobe/harpy-gear.png) | [Trajes](wardrobe/harpy.png) |
| human | [Equipamento](wardrobe/human-gear.png) | [Trajes](wardrobe/human.png) |
| kobold | [Equipamento](wardrobe/kobold-gear.png) | [Trajes](wardrobe/kobold.png) |
| lepus | [Equipamento](wardrobe/lepus-gear.png) | [Trajes](wardrobe/lepus.png) |
| orc | [Equipamento](wardrobe/orc-gear.png) | [Trajes](wardrobe/orc.png) |
| spark-kindled | [Equipamento](wardrobe/spark-kindled-gear.png) | [Trajes](wardrobe/spark-kindled.png) |
| water-kindled | [Equipamento](wardrobe/water-kindled-gear.png) | [Trajes](wardrobe/water-kindled.png) |

## Verificação

A [matriz](matrix.csv) abrange 383 trajes das 42 bases, 447 combinações de mãos por traje, quatro paletas de contraste e 256 sorteios por base. Foram 261.617 casos computados. Nenhuma manga visível perdeu contato com o corpo e nenhum pixel de equipamento ou manga saiu do quadro. A medição de contato se aplica às mangas que a pose desenha. A avaliação do rosto e da sobreposição dos dedos foi visual por amostragem.

[Itens](equipment.csv) · [Pares](pairs.txt) · [Cores](colors.csv) · [Ocorrências](flags.csv)

Para reproduzir com Node 24 a partir da raiz do projeto, use as dependências locais de `scripts/player-art` e rode

```powershell
$env:ART_REVIEW='docs/sprite-studies/production/review/wide-equipment/wardrobe'
node scripts/player-art/wardrobe-review.mjs
$env:ARM_REVIEW='docs/sprite-studies/production/review/wide-equipment'
node scripts/player-art/arm-matrix.mjs --audit
```
