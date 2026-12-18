# Mãos e equipamento das miniaturas

[Abrir as pranchas](index.html) · [Briga](../matrix-final/index.html) · [Matriz de trajes](../matrix-final/matrix.csv) · [Equipamentos](../matrix-final/equipment.csv) · [Gestos](../gestures-final/README.md) · [Filme da Mesa](../gestures-final/mesa.webm) · [Cinco telas do jogo](../surfaces-final/README.md)

A comparação usa o compositor da versão full-stack, a partir de `e373a0d9`. O seletor **Antes / Depois** mantém a escala e a disposição dos personagens. Em **Trajes** e **Equipamentos**, clique em uma miniatura para identificar a roupa ou os itens. O zoom de 1× mantém o tamanho da prancha. Os recortes de ombros e de acessórios já vêm ampliados em 2×.

## O que mudou

- O tarô entrava como espada ao usar Cartomancia e como livro ao usar um foco. O inventário agora identifica o baralho antes de escolher uma arma genérica. A carta parte da mão do baralho e a outra mão mantém a adaga. A Mesa recupera o desenho em arquivos com equipamento identificado. Uma ficha antiga sem esse vínculo pode exigir reequipar o item.
- Varinhas receberam uma ilustração própria. Frascos alquímicos usam a garrafa ilustrada. Os três pares da Raijin mostram tarô como arma, tarô como foco e varinha com frasco, cada par com as mãos trocadas. [Antes](accessories-before.png) · [Depois](accessories-final.png)
- A manga genérica de luz deixava uma fresta entre o tecido e o corpo em 71 de 1.532 casos de luz isolada. A mão agora usa a articulação ilustrada da ancestralidade e os materiais do traje. O encaixe do ombro também limita o alcance do arco e do escudo e guia o punho de armas longas. [Antes](seams-before.png) · [Primeiro ajuste](seams-after.png) · [Depois](seams-final.png)
- Com o braço dobrado, a tocha vertical chegava perto demais da face. A vista inclinada preserva o contorno dos cabelos e mantém a chama de pé. [Antes](lights-before.png) · [Vertical](lights-after.png) · [Inclinada](lights-final.png)
- O giro das lâminas recupera a parte escondida pelo cabelo. A luz acompanha o item em movimento. A capa pode ocultar a mão em repouso, mas o soco usa o braço correspondente. A máscara da manopla do Golem cobre os nós dos dedos. [Comparação dos gestos](../gestures-final/comparison.png) · [Golem](../gestures-final/golem.png)
- Em Briga, o cesto de combate preserva a mão natural. O katar compartilha a lâmina curta. As [pranchas](../matrix-final/README.md) comparam as mãos vazias, uma ou duas armas e a combinação com escudo.

## Cobertura e critérios

As 21 ancestralidades têm 42 bases corporais e 383 combinações de corpo e traje, incluindo as três categorias de armadura. Há 186 itens, 204 opções de empunhadura e 447 arranjos visuais de mãos. A [varredura estática](../matrix-final/README.md) soma 261.617 casos, incluindo quatro contrastes por traje e aparências geradas por semente. A galeria completa renderiza os 171.201 pares de traje e configuração e compara a reflexão pixel a pixel. O arquivo guarda apenas uma orientação de cada par. A [matriz de movimento](../gestures-final/matrix.csv) contém 44.200 execuções, incluindo as aparências iniciais e as duas direções.

A revisão prioriza anatomia (25%), integração de roupa e armadura (20%), empunhadura (20%), continuidade da animação (15%), cores (10%) e acabamento de pixel (10%). Um ombro solto ou um punho duplicado exige correção independentemente dos demais critérios. O contato de pixels é uma triagem. As pranchas por traje, os recortes ampliados e as capturas na escala da Mesa permitem julgar o contorno e a sobreposição.

A inspeção visual cobre os trajes e as famílias de itens, com revisão individual dos casos sinalizados. A validação de cada par e dos quadros em todos os trajes é automatizada. Itens com arte e pegada idênticas compartilham um caso. Os contrastes adicionais usam peças isoladas e pegadas de duas mãos. Não há uma gravação de cada permutação de cor, gesto e acessório. Nenhuma regra de combate ou opção de personagem foi alterada.

## Referências e reprodução

[Estudo C](../../../v2/assets/C-art.png) · [Originais](../../source/manifest.json) · [Anão](../../illustrated/dwarf-clans.png) · [Orc](../../illustrated/orc-clan.png) · [Galeria aprovada](../../gallery.html) · [Braços](../arms/README.md)

As novas ilustrações foram geradas com ImageGen e processadas pelo empacotador local. [Cartas](cards.png) · [Instruções para as cartas](cards-prompt.md) · [Varinha](wand.png) · [Instruções para a varinha](wand-prompt.md)

Na raiz do repositório, com Node 24 e as dependências de `scripts/player-art` instaladas, estes comandos verificam as ilustrações e geram as pranchas. A galeria completa fica em `test-results-art/held-catalog/index.html`. Filtre por `cards.knife` ou `knife.cards` para alternar a mão do baralho. Os identificadores indicam esquerda e direita nessa ordem.

```powershell
node scripts/player-art/cards.mjs
node scripts/player-art/arms.mjs
node scripts/player-art/held-catalog.mjs
$env:ART_REVIEW = 'docs/sprite-studies/production/review/arms-final'
node scripts/player-art/arm-comparison.mjs
$env:ART_REVIEW += '/wardrobe'
node scripts/player-art/wardrobe-review.mjs
Remove-Item Env:ART_REVIEW
```

Para reproduzir as capturas anteriores, execute a comparação com `ART_SOURCE` apontando para a pasta de arte extraída da revisão inicial. As instruções das matrizes e dos testes em navegador ficam nas seções de Briga, gestos e telas acima.
