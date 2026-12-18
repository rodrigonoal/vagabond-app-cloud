# Relevo da Mesa do Mestre

[Comparar as cenas em escala de jogo](index.html) · [Materiais](materials.png) · [Escalas](zoom.png)

## Leitura e altura

A cena de referência usa 19 × 16 casas. O topo reúne madeira, pedra em três cotas e gelo. No centro, uma passarela cruza o fosso entre a encosta irregular e a escavação de areia. A fileira inferior isola cada material. A segunda cena repete quatro pátios de 5 × 4 casas com escadas nas quatro direções e personagens em três alturas. A terceira separa dois cais por canais, com uma travessia em cada eixo. São encontros de teste editáveis em `tests/fixtures/gm-depth-study.ts`.

A [versão inicial](before.png) tinha paredes baixas, escadas desligadas do patamar e um tabuleiro de ponte sem separação do fundo. A câmera ortográfica foi mantida. Comparei o deslocamento vertical por nível em três capturas do mesmo lugar.

| Fração da largura de uma casa | Leitura |
| --- | --- |
| [25%](rise-25.png) | A altura do primeiro degrau se perde junto à madeira. |
| [40%](rise-40.png) | A alvenaria mostra fiadas distintas e a figura na cota mais alta permanece no quadro. |
| [55%](rise-55.png) | A figura mais alta ultrapassa o quadro e o terraço cobre terreno demais atrás dele. |

A aplicação usa 40% por nível positivo. A borda frontal das escavações oculta parte do fundo. O rebaixo visual fica em 0,42 e 0,69 da altura de uma linha, para manter visível o piso mesmo em fossos de uma casa. A altura mecânica, a ocupação e os custos de movimento continuam iguais. O clique identifica primeiro o piso visível ou a face que cobre o terreno atrás dele.

## Comparação de sombras

Cada linha mantém a posição das peças e o zoom de 100% na Mesa do Mestre, sem grade nem rótulos. A é o estado após a revisão de altura, antes da revisão de sombras. B, C e D conservam a separação física da ponte. As variantes foram ensaiadas no módulo de desenvolvimento, sem acrescentar opções à mesa.

| Cena | A · Anterior | B · Contato e oclusão | C · Projeção | D · Combinada |
| --- | --- | --- | --- | --- |
| Terraços e fosso | [A](a-0.png) | [B](b-0.png) | [C](c-0.png) | [D](d-0.png) |
| Pátios e escavações | [A](a-10.png) | [B](b-10.png) | [C](c-10.png) | [D](d-10.png) |
| Cais e pontes | [A](a-11.png) | [B](b-11.png) | [C](c-11.png) | [D](d-11.png) |

B fixa as bases, mas quase não distingue pela sombra os pilares de alturas diferentes. C diferencia essas alturas e deixa as fundações claras demais. D mantém ambos os sinais com 32% de contato, 22% de projeção e 8% de luz na borda. A sombra avança para sudeste a 32°, em proporção à altura exposta. O tom acompanha a superfície geral do encontro, com azul violeta na neve, verde no gramado e castanho nas tábuas. Os rebaixos recebem sombra dentro da borda. A segunda passagem corrigiu linhas claras nas emendas diagonais e a repetição do brilho da crista nas paredes altas.

## Arte e limites

A composição reutiliza as ilustrações `cutTimber`, `cutStone`, `cutEarth`, `cutSand`, `cutIce` e `cutRock`. Os pisos usam madeira, lajes, rocha, barro, pasto, neve, gelo e areia já instalados. As escadas frontais altas repetem apenas os degraus centrais de `stairs` e `stoneSteps`. As vistas laterais usam as respectivas ilustrações de perfil, espelhadas conforme o patamar. As escadas no lado oposto ficam parcialmente escondidas pela crista. A travessia estreita usa as cordas de `footbridge`. Os apoios do cais vêm de `wharf`.

A ponte só prolonga um fosso visualmente quando encontra margens opostas com o mesmo nível, material e transitabilidade. Isso não cria uma segunda camada de movimento. A base de sombra do relevo representa luz ambiente fixa, separada dos emissores móveis. Uma única imagem recortada ao conjunto do relevo evita emendas entre regiões. Se uma placa não carregar, permanece a renderização CSS. Não foi necessário criar novas ilustrações.

## Verificação

- Em Chromium, `tests/e2e/gm-depth-study.spec.ts` compara amostras de pixels nas janelas do mestre e dos jogadores, conta as escadas, confere os apoios e registra 12 cenas. A galeria mostra, por linha, o conjunto misto, tábuas e calçamento, depois rocha, terra e pasto, depois neve, gelo e areia, por fim pontes de madeira, pátios e cais.
- A sequência de zoom usa 50%, 65%, 75%, 100% e 150%, sem e com a sobreposição de elevação. A escala maior exige deslocar a câmera para percorrer o mapa.
- Os dez testes de navegador em `gm-depth-study.spec.ts` e `gm-relief.spec.ts` passaram. Os 27 testes de `gm-cutaway`, `gm-surface`, `gm-relief` e `gm-travel` também passaram. A comparação interativa abriu localmente com todas as 16 capturas em resolução original.
