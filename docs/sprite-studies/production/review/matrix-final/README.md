# Mãos, mangas e armas de Briga

[Abrir as comparações](index.html) · [Matriz por roupa](matrix.csv) · [Cores por roupa](colors.csv) · [Itens e pegadas](equipment.csv) · [Pares legais](pairs.txt) · [Alertas](flags.csv)

## O que foi medido

A varredura usa `catalog`, `handChoices`, `heldProp`, `miniature` e `pixels` do jogo. O inventário de diagnóstico contém duas cópias por item e Cartomancia. A escolha seguinte passa pelo seletor de mãos da ficha. O catálogo forneceu 186 itens, 204 modos de empunhar e 21 representações visuais. A matriz agrupa itens de desenho e pegada idênticos. Nas chaves de pares, a mão esquerda vem antes da direita. Um traço indica mão vazia. O prefixo `2h` indica as duas mãos.

| Conjunto | Total |
|---|---:|
| 21 ancestralidades, 42 bases corporais, trajes civis e as três armaduras | 383 linhas |
| 447 distribuições de mãos por linha, com a aparência padrão do corpo e o traje selecionado | 171.201 |
| 52 poses vazias, isoladas ou de duas mãos em quatro configurações de cor por linha | 79.664 |
| 256 sementes por base corporal, com acessórios, variação da aparência e espelhamento de todos os pixels | 10.752 |
| Total da inspeção estática automatizada | 261.617 |

Em `colors.csv`, cada célula segue a ordem pele, tecido, acabamento e cor secundária quando disponível. As quatro variações combinam pele clara e roupa escura, pele escura e roupa clara, pele saturada com cores opostas de roupa e, por fim, pele e tecido com os tons médios mais próximos. As luzes passam também pelos estados quente, frio e apagado. Para cada combinação de duas peças independentes, a matriz usa a paleta padrão. Os contrastes adicionais usam cada peça isolada e cada pegada de duas mãos.

A medição de contato conta os pixels de manga que cobrem a camada de corpo ou têm vizinhança ortogonal com ela, antes de pintar dedos e acessórios. A análise registra separadamente a presença de empunhaduras, o tamanho de cada manga e o recorte de equipamento nos limites da tela. A coluna `minDrawnPixels` conta operações de pintura, incluindo sobreposição. Um valor de contato positivo pode incluir tecido, plumagem ou capa. Não basta para julgar anatomia ou qualidade do contorno.

## Inspeção e evidência

- Na primeira rodada, 71 de 1.532 casos de luz isolada ficaram sem contato direto com o corpo. Os exemplos incluíam a Raijin com `wraps` na mão esquerda, o Goblin com `habit` e o Kobold de armadura leve. O problema aparecia no registro do braço estendido durante a composição. O desenho do tronco sem equipamento estava íntegro.
- Após corrigir a luz, a triagem isolou 17 costuras sem contato em lanças, cajados, escudo grande ou arcos, entre elas o Goblin de `laurewind` e a Lepus de colete. A rodada após os ajustes registrou zero alertas e um mínimo de oito pixels no Kobold masculino de `laurewind`. A inclinação final da tocha em relação ao rosto passou por revisão de luz separada.
- Para Briga, cada linha da galeria compara a mesma miniatura nas duas orientações. Os trajes seguem a ordem de `matrix.csv` dentro da ancestralidade, primeiro a base masculina e depois a feminina. As primeiras quatro colunas mostram a pose natural, o cesto de combate à esquerda, à direita e nas duas mãos. Seguem a adaga de punho (katar) nos mesmos três arranjos, dois pares mistos e o escudo sozinho, com cesto e com katar.
- O cesto de combate preservou cada pixel de repouso, inclusive com a lâmina ou o escudo na outra mão. A Harpia continuou voando com duas manoplas e pousou quando o katar apareceu. No Anão, a barba permaneceu à frente da gola. No Centauro, as lâminas ficaram junto ao tronco humano. Nos corpos menores a guarda e o punho usam poucos pixels. As 42 folhas permitem comparar de perto a arte nativa e o espelhamento em 2× e 3×.

As referências são o [estudo C](../../../v2/assets/C-art.png), os [originais](../../source/manifest.json), as ilustrações de [Anão](../../illustrated/dwarf-clans.png) e [Orc](../../illustrated/orc-clan.png) e a [galeria aprovada](../../gallery.html). As folhas foram capturadas do compositor. Esta verificação não produziu ilustrações novas.

## Reproduzir

Na raiz do projeto com Node 24 e as dependências de `scripts/player-art` instaladas, os comandos abaixo gravam os resultados em `test-results-art/arms`. A variável `ARM_REVIEW` permite outra pasta. Para isolar um caso, acrescente o identificador da ancestralidade, por exemplo `spark-kindled`.

```sh
node scripts/player-art/arm-matrix.mjs --items
node scripts/player-art/arm-matrix.mjs --audit
node scripts/player-art/arm-matrix.mjs --brawl
npm test -- tests/arm-attachment.test.ts
```

As comparações de Briga e as sementes verificam a reflexão integral de oeste para leste. Os testes de contato usam coordenadas nativas antes do espelhamento. A cobertura descrita aqui é da postura estática. As animações, a emissão da chama e a inspeção dentro das telas de jogo têm registros próprios.
