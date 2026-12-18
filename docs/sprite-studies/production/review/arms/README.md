# Braços e empunhaduras

## Origem do problema

Na composição de armas, `carry.ts` selecionava a manga pela postura e pelo tamanho do corpo. Uma mesma peça servia para anatomias diferentes. O punho podia desaparecer sob o queixo do Orc e o braço de apoio de um arco podia apontar para o lado oposto ao ombro. A animação deslocava essa mesma imagem. A cabeça, a roupa de repouso e a arma original estavam corretas.

## Desenhos

As três pranchas usam o [estudo C](../../../v2/assets/C-art.png), os originais em [source](../../source/) e os figurinos ilustrados dos clãs Anão e Orc como referências. Cada linha contém quatro braços completos. As colunas mostram a guarda com o punho à esquerda e à direita, seguida das duas empunhaduras baixas.

| Mestre | Instrução original | Linhas de cima para baixo |
| --- | --- | --- |
| [1](../../illustrated/arms-1.png) | [Prompt 1](../../illustrated/arms-1.md) | Orc, Goblin, Elf, Human, Dwarf, Harpy, Centaur |
| [2](../../illustrated/arms-2.png) | [Prompt 2](../../illustrated/arms-2.md) | Halfling, Lepus, Grimalkin, Fiend, Draken, Kobold, Air Kindled |
| [3](../../illustrated/arms-3.png) | [Prompt 3](../../illustrated/arms-3.md) | Acid Kindled, Spark Kindled, Frost Kindled, Flame Kindled, Water Kindled, Changeling, Golem |

O empacotador reduz cada desenho uma vez na proporção original. A mancha verde da mão determina o centro da empunhadura. A manga acompanha o material da roupa, as penas seguem a cor das asas e as luvas acompanham a armadura. A arma fica entre a palma e os dedos. Em armas de duas mãos a direção do braço de apoio depende da posição do punho em relação ao ombro. O arco da Harpia usa a manga de penas mais larga para alcançar a corda e manter a cor das asas visível.

O livro de Foco, as luzes e o transporte de personagens mantêm seus encaixes próprios. As mãos livres para socos e cartas continuam usando o punho do próprio figurino. Não houve mudanças de tempo, trajetória ou alcance das ações.

## Comparação

[Antes](baseline.png), [depois para oeste](west.png) e [depois para leste](east.png) usam a mesma escala nativa e a ordem das pranchas acima. Da esquerda para a direita aparecem espada e escudo, espada na esquerda, machado a duas mãos, arco, besta, pistola, cajado e adaga na esquerda.

[Gestos para oeste](action-west.png) e [gestos para leste](action-east.png) mostram duas linhas por ancestralidade, masculina e feminina. As colunas mostram golpe de espada à direita, golpe à esquerda, machado a duas mãos, bloqueio, pancada de escudo, arco, besta, pistola, conjuração com cajado, conjuração com Foco, soltura da adaga, gesto de carta e soco. A captura contém as camadas do personagem no instante da ação. Os projéteis pertencem ao mapa.

## Reprodução

- `node scripts/player-art/arms.mjs` confere os três mestres, os índices de cor, as 84 peças e os encaixes contra o atlas instalado. A opção `--install` grava o atlas.
- `node scripts/player-art/check-arms.mjs http://127.0.0.1:5192/mesa-local/ficha --record` usa o servidor Vite local. O teste recompõe cada imagem de repouso e executa o gesto real em Chromium antes de capturar a ação. São 1.092 casos em duas orientações.
- A revisão de ancestralidade em `tests/e2e/pixel-art.spec.ts` verifica o editor e a mesa para as 21 ancestralidades. Nos padrões com armadura pesada, a troca final para armadura leve garante que a imagem salva difere da inicial. Os oito casos em `tests/e2e/gm-grapple-catalog.spec.ts` conferem os dois tipos de transporte nas duas orientações, com Goblin e com outro herói.

Durante a verificação, as assinaturas de dois textos antigos da Harpia divergiram do manifesto. Os bytes de `harpy-updraft.md` e `harpy-tailwind.md` em Git no próprio commit de origem `6630c7c4` conferem com os textos atuais após normalizar as quebras de linha. Apenas as duas assinaturas de texto foram corrigidas no registro da Harpia. Os PNGs e as placas históricas foram preservados.
