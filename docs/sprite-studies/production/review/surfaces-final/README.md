# Equipamento da Raijin nas cinco telas

O [teste de integração](../../../../../tests/e2e/equipment-surfaces.spec.ts) cria quatro fichas válidas de maga com Cartomancia e testa as mãos pelas escolhas de inventário. A configuração feminina de `spark-kindled` mantém o cabelo padrão com mecha branca e faíscas. O [original](../../source/spark-kindled.png), os [braços](../../illustrated/arms-3.png) e o [estudo do leque](../arms-final/cards-after.png) serviram de referência. Esta verificação usa a arte integrada, sem novos desenhos.

A tabela indica as mãos anatômicas. A terceira coluna usa a prévia invertida do editor. A ficha em jogo tem uma orientação fixa.

| Esquerda e direita | Editor oeste | Editor leste | Jogar |
| --- | --- | --- | --- |
| Tarô e adaga | ![Cartas e adaga](editor-0-west.png) | ![Cartas e adaga](editor-0-east.png) | ![Cartas e adaga](play-0.png) |
| Adaga e tocha | ![Adaga e tocha](editor-1-west.png) | ![Adaga e tocha](editor-1-east.png) | ![Adaga e tocha](play-1.png) |
| Duas manoplas | ![Manoplas](editor-2-west.png) | ![Manoplas](editor-2-east.png) | ![Manoplas](play-2.png) |
| Tocha e katar | ![Tocha e katar](editor-3-west.png) | ![Tocha e katar](editor-3-east.png) | ![Tocha e katar](play-3.png) |

Nos mapas, cada coluna corresponde a uma das quatro fichas na ordem acima. A linha de cima olha para oeste e a de baixo olha para leste. Os três mapas mostram a tocha acesa. Os retratos mostram a tocha apagada.

## Mesa do Mestre
![Mesa](gm.png)

## Projeção dos jogadores
![Projeção](player.png)

## Liga Ruinosa
![Liga](league.png)

## Escopo

O teste compara os pixels nativos do editor nas duas direções, a ficha de jogo com o editor e os oito participantes da Mesa com a projeção e a Liga. Nos mapas, a comparação das tochas acesas usa a silhueta pixel a pixel, pois o brilho pode alterar as cores. Os demais itens exigem a mesma imagem completa. Com a tocha acesa, a comparação entre retrato e mapa exige uma diferença. A posição da chama e o encaixe da manga foram conferidos visualmente. As capturas registram a pose em repouso, com animações desativadas para a captura. A análise dos golpes é separada.

Para repetir, use Node 24 e execute `npm exec -- playwright test tests/e2e/equipment-surfaces.spec.ts`. As imagens ficam na pasta de saída do teste.
