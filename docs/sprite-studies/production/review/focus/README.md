# Livro de foco

O livro usa a ilustração existente da posição 16 em `apps/web/src/art/carry.ts`. A segunda passagem dos dedos cobria a estrela e parte da encadernação. O compositor agora desenha o livro sobre a empunhadura. A capa desce cinco pixels nativos em relação à pegada, até o limite dos pés, e se aproxima três pixels do corpo nas poses laterais. As roupas, a anatomia e as figuras do bestiário continuam nas posições originais. A mudança aproveita a arte existente, sem novos desenhos ou prompts.

## Goblin masculino

As colunas mostram a mão direita, a esquerda, a esquerda com adaga na direita e o foco maior. Cada linha mostra uma orientação da mesma miniatura. Todas as capturas usam a mesma escala de dois pixels por pixel nativo.

![Antes](before.png)

![Depois](after.png)

## Conjuração

Os pares mostram o repouso e a elevação do livro, primeiro na mão direita e depois na esquerda. A origem da magia acompanha a estrela da capa.

![Repouso e conjuração](cast.png)

## Altura da Raijin

A altura calculada a partir do ombro deixava a capa na linha do queixo da Raijin. A empunhadura agora acompanha a altura do punho em repouso e mantém espaço sob a mandíbula. Na Raijin feminina com a roupa padrão, a primeira linha da capa passou de 47 para 51 na grade nativa, três pixels abaixo do queixo. A comparação do Goblin nas oito poses acima manteve o mesmo arquivo PNG, byte por byte.

![Raijin nas duas orientações](raijin.png)

As pranchas em escala nativa mostram as 21 ancestralidades. A Raijin aparece no início da sexta linha. Cada grupo reúne os dois corpos, com o livro na mão direita e depois na esquerda.

[Altura anterior](height-before.png) · [Altura revisada](height-after.png)

O teste `tests/focus-cover.test.ts` compara a altura e a cobertura dos pixels do livro nas duas orientações. A revisão no Chromium também recompôs as camadas de gesto em 252 combinações de ancestralidade, gênero, orientação e empunhadura. Todas reproduziram a pose de repouso e apontaram para um pixel visível da capa.
