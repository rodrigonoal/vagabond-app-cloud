# Aprovação da direção de arte

[Abrir galeria local](index.html) · [Atual](original-sheet.png) · [A](A-sheet.png) · [B](B-sheet.png) · [C](C-sheet.png)

![Goblin nas quatro versões](goblin.png)

Os seletores da galeria mostram cada figura ampliada, as versões com e sem arma do humano, da elfa e do anão e o par humano masculino e feminino. O botão de textura alterna entre a arte ampliada e a imagem usada no marcador. As referências disponíveis eram a prancha anterior de personagens e a captura da mesa. A descrição escrita guiou a interpretação das miniaturas compactas. Faltou confirmar a semelhança com o segundo exemplo artístico mencionado.

## Leitura visual

| Critério | A · Pixel clássico | B · Miniaturas | C · Fantasia detalhada |
|---|---|---|---|
| Acabamento · 25% | Mechas e metal em blocos de luz. A lâmina fina perde regularidade ao reduzir. | Contorno escuro contínuo e áreas largas de luz. O dragão perde nitidez ao ampliar duas casas. | Melhor acabamento do metal, tramas e couro no retrato. |
| Personalidade · 25% | O sorriso do humano e a inclinação do esqueleto funcionam bem. | O sorriso torto do goblin, os olhos do slime e as mãos abertas vendem o gesto mesmo sem arma. | A expressão do anão resiste melhor à redução que os rostos menores da elfa e da guerreira com machado. |
| Silhueta e pose · 15% | Pernas mais longas e capas afastadas do corpo. | Botas grandes e centro de gravidade baixo. A cabeça do lobo se separa da cauda pela faixa clara. | A diagonal do cavaleiro é marcante, mas a espada cruza a roupa. |
| Equipamento · 15% | Martelo e arco têm boa separação do tronco. | Manoplas envolvem os cabos. A linha da flecha liga o punho ao arco e o escudo cobre o antebraço. | Punhos convincentes, com mais sobreposição na arma de duas mãos. |
| Leitura tática · 10% | Bordas nítidas em uma casa. A ponta do cajado fica pequena. | Melhor separação entre cabeça, tronco e arma em formação fechada. | Em 50% detalhes de armadura e barba se fundem nas sombras. |
| Personalização · 10% | Blocos simples facilitam separar cor e peça. | Cachos, mãos e ombreiras exigem máscaras de oclusão distintas. | Há mais continuidade entre luz, dobras e acessórios, o que torna as trocas mais trabalhosas. |

Recomendo **B** pela clareza das expressões e das mãos no espaço de uma casa. A possibilidade de separar camadas é uma avaliação visual preliminar. Os desenhos são estudos completos. Os rostos, roupas e proporções ainda variam entre versões equipadas e desarmadas. A aprovação antecede a produção de peças intercambiáveis.

## Conferência na mesa

| Cena | Atual | A | B | C |
|---|---|---|---|---|
| Grade · 90% | [Abrir](mesa/originallight0.png) | [Abrir](mesa/Alight0.png) | [Abrir](mesa/Blight0.png) | [Abrir](mesa/Clight0.png) |
| Grade · 50% | [Abrir](mesa/originallight-2.png) | [Abrir](mesa/Alight-2.png) | [Abrir](mesa/Blight-2.png) | [Abrir](mesa/Clight-2.png) |
| Grade · 150% | [Abrir](mesa/originallight2.png) | [Abrir](mesa/Alight2.png) | [Abrir](mesa/Blight2.png) | [Abrir](mesa/Clight2.png) |
| Piso · 90% | [Abrir](mesa/originaldark0.png) | [Abrir](mesa/Adark0.png) | [Abrir](mesa/Bdark0.png) | [Abrir](mesa/Cdark0.png) |
| Piso · 50% | [Abrir](mesa/originaldark-2.png) | [Abrir](mesa/Adark-2.png) | [Abrir](mesa/Bdark-2.png) | [Abrir](mesa/Cdark-2.png) |
| Piso · 150% | [Abrir](mesa/originaldark2.png) | [Abrir](mesa/Adark2.png) | [Abrir](mesa/Bdark2.png) | [Abrir](mesa/Cdark2.png) |
| Celular · 99% | [Abrir](mesa/originalmobile-desk.png) | [Abrir](mesa/Amobile-desk.png) | [Abrir](mesa/Bmobile-desk.png) | [Abrir](mesa/Cmobile-desk.png) |

O renderizador atual constrói o corpo, os acessórios e as armas por coordenadas, polígonos e pequenas máscaras em tempo de execução. Os [novos estudos](prompts.md) partem de ilustrações raster separadas por transparência e preparadas fora do aplicativo. As texturas de teste têm células de 48, 64 e 96 px respectivamente. São reduções das ilustrações maiores. A usa cores quantizadas e bordas recortadas. B e C mantêm transparência parcial nos contornos.

A mesa foi carregada no Chromium com uma cópia local de encontro. Só nos estudos, o navegador desenhou as texturas nos canvases dos marcadores existentes. A primeira passagem encostava no indicador de direção. As três alternativas passaram a usar 91% da área visual com legenda. Mantive as mesmas posições, áreas de ocupação, barras, orientação e condições. As telas completas estão na galeria. A aplicação em uso continua com a arte original.

## Curadoria para a próxima etapa

O [livro](../../packages/rulebook/src/people.ts) fundamenta os traços descritos na primeira coluna. Cortes, materiais, paletas e convenções de aparência nas demais colunas são propostas visuais. A escolha de classe não participa delas.

| Povo e referência | Anatomia e postura | Cabelo, rosto e tons | Cortes e acabamento |
|---|---|---|---|
| Humanos · diversidade e adaptação | Passo aberto, quadril em contrapeso. Base masculina com mandíbula marcada e tronco anguloso. Feminina com maçãs mais altas, queixo arredondado e apoio lateral. | Pele de areia a ébano. Mecha, cachos, nó alto ou curto repartido. Castanho, preto, cobre, trigo e prata. Sardas ou cicatriz. Barba rente, bigode ou rosto limpo na base masculina. | Jaqueta curta compartilhada, casaco de viagem com gola assimétrica, colete cruzado ou gibão de festa. Sarja, couro e fivelas. |
| Elfos · altos e etéreos | Eixo alto, pés leves e pescoço visível. Rosto mais comprido e testa alta na base masculina, maçãs altas e maxilar afilado na feminina. Orelhas prolongam a linha das sobrancelhas. | Tons de areia, mel, bronze e umbra. Curto geométrico, trança baixa, mecha lateral ou liso preso. Prata, ouro fosco, castanho ou ébano. Sem barba. Argola fina ou diadema. | Capa de folha, casaco de abas sobrepostas ou traje formal de gola alta. Linho e bordados finos com motivos de nervura. |
| Anões · resistentes, ligados às montanhas e à mineração | Tronco largo apoiado em pernas curtas. Nariz forte, queixo quadrado e antebraços pesados na base masculina. Rosto largo com bochechas salientes, braços compactos e apoio firme na feminina. | Pele areia, mel, bronze ou umbra. Tranças, laterais raspadas, rolos ou coque baixo em cobre, carvão, mel ou prata. Base masculina com barba curta, trançada, bigode ou sem barba. | Colete de couro grosso, sobretudo fendado e traje de cerimônia com barras geométricas. Punhos reforçados e presilhas de metal. Martelo junto ao corpo. |
| Goblins · pequenos, engenhosos e caóticos | Tronco inclinado, joelhos dobrados e mão livre baixa. Base masculina com nariz adunco e maxilar saliente. Feminina com focinho curto, testa alta e bochechas angulosas. | Verde, amarelo, cinza ou azul. Crista, topete irregular, tufos ou cabeça raspada. Carvão, musgo, cobre e roxo. Orelhas assimétricas, argola ou remendo. Sem barba. | Capuz de retalhos, jaqueta curta de bolsos ou manto amarrado num ombro. Lona, corda e latão. Aberturas para orelhas. |

Depois da aprovação, começar pelos humanos. Validar bases, roupas, variações de cabelo, encaixes de mãos, equipamentos e sorteios na mesa antes de iniciar os elfos. Repetir para anões e goblins. Preservar escolhas compatíveis de fichas antigas e bloquear barba incompatível no editor, no sorteio e na leitura dos dados.
