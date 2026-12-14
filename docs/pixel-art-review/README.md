# Pixel art na mesa do mestre

![Encontro após os ajustes](afterlight0.png)

## Comparação

A mesma formação tem 18 personagens e 6 inimigos. As colunas mostram humano, elfo, anão, goblin, grimalkin e ifrite. As fileiras mostram uma base masculina sem armas, uma feminina com armadura pesada, espada e escudo e uma terceira com mantos e equipamentos variados. Abaixo estão goblin, esqueleto, lobo, slime, dragão e crocodilo gigante. O crocodilo já havia sido corrigido antes deste estudo. Sua área de 4×2 serve de controle.

As imagens são capturas do Chromium na mesa local. Para os estudos, desenhei cada alternativa nos canvases da mesma cena com a mesma escala visual, sem alterar a grade ou os dados. As capturas inicial e final usam o renderizador da aplicação. Usei a prancha de personagens enviada e o goblin do próprio jogo como referências disponíveis. A imagem separada do goblin mencionada no pedido não estava disponível para comparação direta.

| Versão | Leitura no mapa |
|---|---|
| ![Inicial](beforelight0.png) | A base inicial tem postura frontal repetida. Os braços ficam rígidos e o lobo perde o focinho. |
| ![32](trial32light0.png) | **32×32**. Cabeças arredondadas e cores luminosas dão expressão aos rostos. Sobra pouco espaço entre o punho e o cabo. |
| ![48](trial48light0.png) | **48×48**. A postura em três quartos, as sombras violetas e os ombros assimétricos separam braços e tronco. O arco ainda cruza o rosto do anão. |
| ![64](trial64light0.png) | **64×64**. Volumes arredondados e transições suaves funcionam no slime. Os contornos dos olhos parecem óculos em escala de jogo. O contraste entre braço e torso diminui. |

## Avaliação visual

Notas subjetivas de 0 a 10. Zero indica que o aspecto falha, cinco que funciona com ambiguidades, oito que permanece claro no zoom normal e dez que se mantém claro mesmo nas situações mais difíceis. A média ponderada usa os pesos do pedido.

| Versão | Personalidade 25% | Equipamento 25% | Leitura 20% | Ancestralidade 15% | Coesão 10% | Modularidade 5% | Média |
|---|---:|---:|---:|---:|---:|---:|---:|
| Inicial | 5 | 4 | 6 | 6 | 5 | 9 | 5,30 |
| 32 | 7 | 5 | 7 | 6 | 6 | 8 | 6,30 |
| 48 | 8 | 8 | 8 | 8 | 7 | 9 | 7,95 |
| 64 | 7 | 7 | 6 | 7 | 6 | 7 | 6,70 |
| Final | 9 | 8,5 | 8,5 | 9 | 8 | 9 | 8,68 |

Na [primeira aplicação](iter1light0.png), o arco invadia o rosto e os cabos escondiam os dedos. Ajustei o ângulo do arco, as mãos e a ordem de desenho. Na [segunda revisão](iter2light0.png), a mão dianteira ainda avançava sobre a lâmina longa. Corrigi o encaixe e revisei as silhuetas dos inimigos, incluindo costelas do esqueleto, focinho do lobo e asas do dragão. A versão final mantém 48×48 para os personagens, 48×24 para crocodilos e 32×32 ou 48×48 para outras criaturas.

## Validação em jogo

| Cenário | Antes | Depois |
|---|---|---|
| Grade clara, zoom reduzido | ![Antes](beforelight-2.png) | ![Depois](afterlight-2.png) |
| Tema escuro, piso quadriculado, 150% | ![Antes](beforedark2.png) | ![Depois](afterdark2.png) |
| Celular, 390 px de largura | ![Antes](beforemobile-desk.png) | ![Depois](aftermobile-desk.png) |

No celular e com zoom reduzido, silhuetas e cores permanecem mais fáceis de distinguir que dedos ou expressões. A ampliação de 150% mostra uma parte do mapa. O indicador de direção continua acima da cabeça nas peças voltadas para cima.

[As 21 ancestralidades em duas bases](new-preview.png) · [Amostra de inimigos](monsters.png)

Dos 315 perfis verificados, 246 usam arte específica ou compartilhada por arquétipo. Os outros 69 usam um selo arcano. Os testes cobrem a renderização de todos os perfis, troca de equipamento, edição de ficha antiga, exportação e compartilhamento com a mesa. A validação de nuvem usa respostas HTTP simuladas e o validador de dados do servidor.
