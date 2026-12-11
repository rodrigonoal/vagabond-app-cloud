# Levantamento cartográfico de Icemark v1.4

O levantamento usa o PDF colorido fornecido pelo usuário. A primeira página mede 1190,640 × 1683,840 pt e tem a origem no canto superior esquerdo. A comparação por redução das duas imagens confirmou correlação 0,9980 com o WebP usado na Mesa. O mapa original já inclui a grade hexagonal e os endereços impressos. O procedimento de direção da p. 231 é consistente com hexágonos de topo plano. [Dados calibrados e pontos de controle](icemark-calibration.json)

A Mesa usa uma renderização de 4.961 × 7.016 px a 300 dpi do PDF colorido. A imagem, a grade, os contornos, as rotas e os cliques usam a proporção da página calibrada. Nas prévias, a imagem e a grade vivem no mesmo SVG e recebem o mesmo recorte.

## Mapa de campanha

Jogar, Mundo e o mapa ampliado renderizam a mesma cena SVG em pontos da página. A seleção do hexágono acompanha a campanha ao trocar de aba. A imagem, as rotas da Jornada, a posição da companhia, os destinos, as descobertas e os hexágonos visitados usam as coordenadas impressas.

Em **Jogar**, a prévia aproxima a companhia e os quatro primeiros passos da rota restante. O próximo hexágono aparece com realce e endereço. No mapa ampliado, **Ver rota** enquadra o trajeto inteiro a partir da posição atual.

Em uma campanha antiga, abra **Mundo → Posicionar campanha em Icemark**. O formulário exige um endereço impresso distinto para cada local, inclusive o assentamento inicial e o local da missão. A confirmação registra todas as posições de uma vez. A próxima viagem usa a grade de Icemark. O diário conserva as entradas anteriores e os locais posicionados conservam as visitas e áreas exploradas.

O mapa ampliado oferece **Calibração da grade** em desenvolvimento. A sobreposição mostra as bordas, os centros, os endereços, a origem 01:01 e as dimensões medidas. As células das colunas pares nos extremos norte e sul terminam no recorte horizontal da arte em y = 34,92 pt e y = 1674,12 pt. Seus centros e endereços continuam disponíveis.

A conferência do PDF fornecido mediu 15.744 arestas em 16 regiões e nas três orientações. O maior deslocamento médio por região e orientação foi de 0,086 pixel a 300 dpi. As capturas de verificação cobrem a página inteira a 100%, o centro, os quatro cantos e as quatro bordas a 1.200%, além da vista móvel e de uma rota de campanha a 600%.

## Calibração e controles

O avaliador renderizou o PDF original a quatro pixels por ponto. A detecção de bordas por Canny e Hough forneceu a calibração inicial. O refinamento ajustou a origem e os passos diretamente às bordas do WebP servido pela Mesa, usando amostras horizontais e diagonais em 64 recortes. Os centros de controle gravados no JSON são estimativas anteriores. Os símbolos podem estar deslocados dentro da célula impressa.

O centro de 01:01 fica em (45,59457, 49,32810) pt. O passo entre colunas é 17,44985 pt. Cada linha avança 20,36546 pt. As colunas pares sobem meia linha. Existem 64 colunas. As ímpares têm linhas 1 a 80 e as pares têm linhas 1 a 81. As primeiras e últimas células pares nas bordas podem aparecer recortadas. Existência geométrica e possibilidade de atravessar o terreno são informações distintas.

Doze controles representativos no JSON cobrem noroeste, nordeste, centro, extremos leste, oeste e sul. O livro usa Moridriel em 05:73 e o PDF imprime Morildriel no mesmo hexágono. Em 64:24, o PDF confirma o endereço, enquanto o portão de Ushorthium permanece em revisão. As fontes consultadas não forneceram controle de ilha.

A calibração inicial usou Canny (40, 120) e Hough probabilística (rho 1 px, theta π/360, limiar 35, comprimento mínimo 25 px, lacuna máxima 4 px). No refinamento, os contornos foram amostrados perpendicularmente na imagem original. O deslocamento da linha impressa em relação à linha calculada caiu de 0,84 para 0,04 pixel na mediana dos grupos amostrados. O maior deslocamento entre esses grupos caiu de 1,80 para 0,18 pixel.

A verificação percorre 5.152 células, 15.168 adjacências bidirecionais e 15.744 arestas únicas. Norte e sul alteram apenas a linha. Entre colunas, uma coluna ímpar tem vizinhos diagonais na linha atual e na seguinte. Uma coluna par tem vizinhos nas linhas anterior e atual. A comparação independente com o PDF rasterizado a 300 dpi encontrou um deslocamento máximo de 0,10 pixel no perfil médio por combinação de região e orientação. O teste no Chromium compara a grade renderizada com os pixels do WebP em 16 regiões e nas três orientações das linhas. Também verifica os sete níveis de zoom, os cliques nas bordas e os controles de camada em desktop e celular.

A conferência da prévia e do mapa ampliado mediu 204.672 pontos ao longo das arestas em cada imagem. Nas 48 combinações de região e orientação, o maior desvio do centro do perfil foi de 0,091 pixel no PDF a 300 dpi, 0,090 no WebP ampliado e 0,135 no WebP da prévia. O ajuste a 100% mostra a página inteira em janelas de 320, 390 e 1.916 pixels de largura. A grade diminui junto com a imagem para preservar a leitura da arte e ganha um traço mais visível quando o fundo está oculto.

## Locais de campanha

O avaliador confirmou os cinco locais de artefatos da p. 267 no PDF colorido pelas coordenadas da p. 31. Também verificou três possíveis inícios anões da p. 67 próximos entre si. O levantamento registra floresta em Thulad Deep e Imgorad e montanha em Anvulane, mantendo superfície e tipo de local em campos distintos. Os dados estão disponíveis para a integração de viagem e missões. [Locais, artefatos e terrenos](icemark-locations.json)

A legenda da p. 30 identifica a Cabana pelo símbolo de pedra circular com teto de palha. A comparação desse símbolo em várias escalas com a imagem original encontrou 35 ocorrências confirmadas por inspeção visual. Os endereços foram lidos nas células impressas e registrados em `mappedHuts`. De Imgorarg (35:33), a cabana mais próxima é 38:37 pela distância geométrica da grade. Em caso de empate, a Mesa usa a menor coordenada. [Coordenadas das cabanas](icemark-locations.json)

Para SM5, a auditoria abriu as células ao redor dos 19 emissores anões no PDF colorido. As inspeções seguiram anéis de distância na grade calibrada e distinguiram os cumes de rochas isoladas, florestas e colinas. A sobreposição do contorno confirmou que o cume cai no hexágono registrado, mesmo onde a ilustração se estende para células vizinhas. O resultado de Imgorarg é 34:32, o de Glormane é 26:41 e o de Gludreon é 64:38. A Guarda informa a montanha, e o registro da campanha destaca terreno difícil a partir desse momento. O registro condicionado conserva o custo gravado nas rotas de campanhas antigas. [Destinos verificados](icemark-locations.json)

Para SM15, a mesma grade foi sobreposta ao anel de cinco hexágonos dos 19 emissores anões. Cada emissor tem pelo menos um cume confirmado nessa distância, a menor que a missão permite. O levantamento associa 135 opções aos respectivos emissores e deixa de fora símbolos cuja posição permanece ambígua. Em jogo, a escolha persiste na missão e só o cume escolhido aparece como montanha e terreno difícil. [Opções verificadas por emissor](icemark-locations.json)

Para SM18, o levantamento comparou as sequências de arcos baixos que representam colinas e revisou os anéis ao redor dos 19 emissores. A distância aos destinos confirmados varia entre um e oito hexágonos. Imgorarg aponta para 37:33 e Gloruk para 30:41. A Guarda registra a colina selecionada da missão na campanha. [Colinas verificadas por emissor](icemark-locations.json)

Para SM6, a auditoria traçou as seis direções de dez hexágonos a partir de cada um dos 19 assentamentos anões. Seis direções ficaram fora da grade. Foram conferidos os 108 pontos restantes e os símbolos nos hexágonos vizinhos. Dez endereços adicionais de cidade ou fortaleza foram registrados em `warbandSurveySettlements`. Ao nordeste de Imgorarg, 45:28 toca a fortaleza de 46:29 e exige outra rolagem. Ao sul, 35:43 é elegível. [Dados do levantamento](icemark-locations.json)

A legenda da p. 30 também permite distinguir Cavernas e Ruínas. A comparação mascarada em várias escalas na imagem do PDF encontrou 23 cavernas e 23 ruínas. Cada ocorrência foi conferida contra o símbolo e o número impresso na célula. As cavernas abrem a exploração procedural da T31 e T36 quando a companhia chega. As ruínas usam a T33 e T38. As coordenadas também determinam o destino mais próximo do emissor na SM7 e na SM8. [Cavernas e ruínas verificadas](icemark-locations.json)

Na p. 31, o Palácio tem um frontão triangular sobre colunas. A comparação mascarada em várias escalas produziu 29 candidatos no PDF colorido. A inspeção do símbolo e da célula impressa confirmou 27 palácios e descartou duas manchas de vegetação. De Imgorarg, a SM16 aponta para 33:35. Todos os palácios verificados aceitam exploração comum com T32 e T37. [Palácios verificados](icemark-locations.json)

Na mesma legenda, o Templo aparece como uma pirâmide baixa. A comparação mascarada em várias escalas retornou 135 candidatos. A inspeção dos recortes e da numeração impressa confirmou 34 templos e distinguiu os picos e as manchas de terreno. Pela distância geométrica, o templo mais próximo de Imgorarg é 40:35. As coordenadas determinam o destino da SM19. Templos podem ser explorados fora da missão pelas tabelas T34 e T40. [Templos verificados](icemark-locations.json)

As Pedras Desgastadas aparecem na p. 31 como um grupo de quatro monólitos irregulares. Comparei o símbolo mascarado, em 16 escalas, com a imagem calibrada do mapa. A inspeção dos 190 melhores recortes confirmou 102 ocorrências com coordenadas legíveis. O ponto mais próximo é calculado pela distância na grade, com desempate pela coordenada. Cada um dos 19 emissores anões tem um destino confirmado. A Guarda de Imgorarg aponta para 35:31, a dois hexágonos. [Pedras verificadas](icemark-locations.json)

A Fonte aparece na p. 31 como uma coluna de água sobre uma base retangular. A comparação do símbolo em 14 escalas com o PDF produziu 220 recortes para inspeção. A fonte e o número impresso na célula foram confirmados em 54 coordenadas, entre elas 09:01 na borda norte e 41:78 no sul. [Fontes verificadas](icemark-locations.json)

A Torre comum tem o topo ameado e sem telhado na legenda da p. 30. A comparação em 14 escalas com a imagem calibrada e a leitura das células no PDF produziram 128 ocorrências verificadas. Tarilane, na célula 11:22, continua entre os locais especiais. O marco de Rimehorn em 54:50 coincide com uma Torre comum. [Torres verificadas](icemark-locations.json)

Na SM23, o mapa identifica os 32 endereços de portões das pp. 192–195 e mostra as 34 conexões com suas durações. O mapa impresso mostra 31 símbolos. Ushorthium usa a coordenada 64:24 do livro, na borda arborizada, onde o símbolo permanece em revisão. A rede preserva os tempos publicados em cada sentido, com 2 dias de Malorthia a Ushortharg e 4 dias de Ushortharg a Malorthia. Thangriel (51:43) e Thangril (59:35) são portões distintos.

Para SM24, comparei os anéis de hexágonos em torno dos 19 assentamentos anões no PDF colorido calibrado. A Guarda de Imgorarg aponta para 37:34, na borda da Floresta de Gorangrum a dois hexágonos. A de Glormane aponta para o bosque a norte em 30:42. O destino escolhido fica gravado com terreno Floresta e aparece no mapa como terreno difícil. A cobertura de florestas em outras áreas do mapa é parcial. [Destinos florestais da SM24](icemark-locations.json)

Na SM25, o sorteio da trilha usa as coordenadas de cidades e fortalezas das tabelas de origem das pp. 66–72, junto aos assentamentos anteriormente conferidos no mapa. A Mesa recusa o hexágono se ele é um desses assentamentos ou se fica fora da grade. A trilha conserva o último resultado em hexágono válido. [Índice de assentamentos](icemark-locations.json)

Para SM29, tracei as seis direções de dois a doze hexágonos para cada um dos 19 emissores anões. A triagem da textura em recortes do PDF calibrado e a revisão visual dos contornos identificaram 203 planícies elegíveis. O conjunto exclui locais cartografados incompatíveis, relevo ou vegetação dominante e recortes ambíguos. A Mesa sorteia combinações válidas de dois dados de distância e um de direção, com o mesmo peso que teriam após repetir os resultados inválidos. A planície escolhida fica gravada na campanha. [Planícies verificadas](icemark-locations.json)

## Escala

A p. 21 de Icemark indica cerca de 2 milhas ou 3 km por hexágono. O guia de Vagabond usa 6 milhas como referência para o hexágono de viagem. No aplicativo, cada unidade interna de viagem corresponde a 2 km na apresentação. A conversão aplicada usa 3 km por hexágono de Icemark, equivalentes a 1,5 unidade de viagem, e preserva velocidades, ritmos, tempo e a rede esquemática das campanhas anteriores. A medição e a execução de viagens em campanhas iniciadas em Icemark usam 3 km por hexágono. O avanço de cada Jornada usa a Velocidade de Vagabond, é ajustado pelo ritmo e pode cruzar várias células. Floresta, montanha e tempestade registradas dobram o custo dos trechos afetados. A opção de terreno difícil vale para a Jornada inteira. A continuidade entre Jornadas conserva a fração do trecho, e a desorientação pode reverter o avanço da última Jornada.

## Primeira correção

O visualizador usa a página calibrada para localizar pelos endereços impressos e selecionar por clique. Os pontos de controle mostram nome e página. A referência em revisão é identificada separadamente. A seleção e o destaque dos vizinhos usam a mesma transformação com zoom ou mapa oculto. A medição calcula a menor distância geométrica em hexágonos. O itinerário da campanha permanece esquemático até a integração de viagem.

O reteste independente obteve **73/100** com os pesos da avaliação inicial. Em 1366 × 900 e 320 × 800, confirmou Imgarorn, Anvulane, Gludreon, Anvortheon e o endereço recortado 64:81. Também rejeitou 63:81 e marcou 64:24 para revisão. A medida de 01:01 a 02:01 apresentou um hexágono de 3 km. Zoom entre 100% e 600% e imagem oculta mantiveram seleção e geometria.

## Primeira campanha sobre a grade

A Mesa permite escolher um dos três assentamentos confirmados e iniciar com o endereço impresso. A rota proposta usa adjacência e menor distância geométrica, exibe posição, destino e avanço previsto e registra as células atravessadas. Os cinco dungeons verificados usam o nome e a coordenada no mapa. Os primeiros contratos usam esses locais como destinos. O interior é gerado pelo procedimento atual da Mesa, e os artefatos e objetivos épicos ainda aguardam implementação.

O teste cego por interface partiu de Imgorarg (35:33) e selecionou Dwarven Mines of Anvulane (36:30). A distância exibida foi de quatro hexágonos e 12 km. A primeira Jornada avançou 11,5 km, chegou à posição 35:30 e revelou uma tempestade natural (1 + 5). A recarga preservou o avanço e a complicação pendente. Após resolvê-la, a segunda Jornada chegou a 36:30. O jogador entrou no dungeon e retomou a mesma sala e criatura após recarregar novamente. As capturas e o registro foram salvos em `test-results-hillclimb-icemark-blind`.

A travessia é calculada geometricamente. A cobertura de terrenos está limitada aos três controles de superfície verificados. Os demais aparecem sem classificação. A distinção entre terra, água e bloqueios e a validação de rotas em toda a extensão do mapa permanecem em aberto.

## Destinos das missões avançadas

A auditoria independente confirmou oito endereços no livro e no PDF colorido. Os sete assentamentos também coincidem com o nome e o símbolo impressos no contorno calibrado.

| Local | Hexágono | Livro |
| --- | --- | --- |
| Fangrorn | 52:35 | p. 71 |
| Glormarg | 47:27 | p. 72 |
| Thigrim | 29:09 | p. 72 |
| Carorthad | 62:04 | p. 72 |
| Thormand | 30:57 | p. 68 |
| Imgormand | 43:60 | p. 69 |
| Glormane | 30:43 | pp. 67, 126 |
| Planícies de Thoriel | 30:56 | p. 264 |

As divisas pontilhadas do mapa fornecido delimitam cinco domínios. O traçado usado pela Mesa acompanha as sete partes da divisa na imagem calibrada. O centro de cada hexágono indica o reino fora da faixa de incerteza de oito pixels na referência de 1.350 pixels de altura. A consulta mantém sem rótulo os hexágonos cujo centro cai nessa faixa, salvo Thoriel 30:56, conferido como destino Fey. A aproximação atende a encontros territoriais. Missões continuam usando seus destinos publicados.

Glormane e Glormarg são assentamentos distintos. Thoriel é um rótulo regional. O hexágono 30:56 tem planície junto à divisa pontilhada sobre a borda norte. A Mesa usa esse ponto como destino no território Fey e registra o terreno como planície, com custo regular de Jornada. O Passo de Malorthim 48:36, da p. 264, usa terreno montanhoso.

## Resultado da baseline

**41/100 em fidelidade cartográfica.** A consulta da imagem, o zoom e o controle de fundo funcionam. O visualizador aplica uma sobreposição de 25 × 41 hexágonos pontudos, diferente da geometria impressa. O mapa de campanha é uma rede esquemática sem endereços de Icemark. A cartografia levantada ainda precisa ser ligada à seleção, aos terrenos, às rotas e às missões no aplicativo. A validade dos pontos de controle do levantamento é distinta da validação de uma posição pela interface.
