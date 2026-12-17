# Revisão dos dioramas da Mesa do Mestre

[Abrir o comparador local](index.html) · [Estudo de relevo](../depth/README.md) · [Acessos e continuidade](../continuity/README.md) · [Escala, apoio e oclusão](../../review/grounding/README.md)

## Como ler as comparações

Use o controle deslizante do comparador ou abra os pares abaixo. As primeiras doze cenas mantêm a mesma partida salva para isolar a renderização. O catálogo repete a geração para mostrar também as mudanças nas posições. As imagens vêm do Chromium na Mesa real, em 1600 × 1040, com movimento reduzido. O estado inicial corresponde a `fe41b769`. Usei a rua nevada do gerador como referência porque os anexos do objetivo descrevem a cena sem incluir um arquivo de imagem separado.

| Série | Antes | Depois |
| --- | --- | --- |
| Terraços, ponte e fosso | [100%](depth-before.jpg) | [100%](depth-after.jpg) |
| Área urbana nevada | [100%](snowStreet-before.jpg) | [100%](snowStreet-after.jpg) |
| Margens do rio | [100%](crossing-before.jpg) | [100%](crossing-after.jpg) |
| Cinco ambientes com a primeira miniatura em chamas, à noite, na penumbra e durante o dia | [Luz inicial](lighting-before-1.jpg) | [Luz revista](lighting-after-1.jpg) |
| Neve, chuva e neblina simultâneas a 50% | [Mesa](gm-50.png) | [Projeção](player-50.png) |

### Critérios e escolhas

| Critério | Peso | Decisão após comparação |
| --- | --- | --- |
| Elevação e profundidade | 25% | A projeção de 25% quase apaga o degrau. A de 55% encobre o patamar de trás. Adotei 40% por nível positivo. A sombra combinada D separa a ponte do vão e dá profundidade à escavação sem projetar uma sombra para fora do buraco. |
| Apoio e sombras | 20% | A base opaca do desenho orienta os pontos de contato. O tom acompanha o terreno. O recorte da sombra projetada evita atravessar paredes e mudanças de nível. O pouso na neve exige uma sombra mais suave que na pedra. |
| Composição | 15% | Priorizei a aproximação às portas e bancas. O segundo passe preserva longas ligações de trilhos mesmo com a câmera afastada. |
| Transições | 10% | A primeira margem tinha faixas paralelas em ângulo reto. O segundo passe arredonda a água rasa, fragmenta os reflexos e intercala solo úmido nas bordas. A neve ocupa pequenas áreas do calçamento. |
| Luz e clima | 10% | Aumentei o alcance visual das janelas quentes e suavizei a noite. As chamas usam luz decorativa e a cobertura tática segue o cálculo anterior. O clima acompanha a área visível, inclusive além das casas jogáveis. |
| Coerência artística | 10% | Reaproveitei placas ilustradas, variações de material e desgaste. A borda do mapa perde contraste mais lentamente. |
| Leitura tática | 10% | Mantive o desenho inteiro do primeiro plano. Ele fica temporariamente translúcido ao selecionar ou inspecionar alguém encoberto. Os nomes, a barra de vida e as células de seleção permanecem independentes. |

Os pesos orientam a prioridade da revisão visual. A principal limitação é a projeção em uma só camada de jogo. Uma ponte sobre um buraco não cria um segundo piso transitável. Em buracos de uma casa, o rebaixo visual é comprimido para preservar a leitura do chão. A sombra ambiente do terreno tem direção fixa e usa a paleta geral. As sombras de peças levam em conta o piso local. Em cenas com sobreposição completa, uma miniatura pode ficar escondida até a seleção. As provas de multidão documentam essa revisão separadamente.

## Catálogo

O roteiro lê `gmEnvironmentPresets` e inclui barco de pesca, acampamento nevado e o ensaio de relevo. Cada entrada abaixo foi conferida nas sementes 32, 49 e 81, gerando 225 imagens por rodada. As receitas de interiores preservam a grade arquitetônica existente. O comparador mostra as imagens em ordem alfabética. As pranchas de zoom usam 32 e 81 a 50%, 65%, 100% e 150%, com e sem grade e rótulos, totalizando 192 capturas por versão. A ordem numérica das sementes nas pranchas do catálogo é 32, 49, 81.

| Prancha | Catálogo anterior | Catálogo revisto | Zoom anterior | Zoom revisto |
| --- | --- | --- | --- | --- |
| 1 | [Ver](contact-before-1.jpg) | [Ver](contact-after-1.jpg) | [Ver](zoom-before-1.jpg) | [Ver](zoom-after-1.jpg) |
| 2 | [Ver](contact-before-2.jpg) | [Ver](contact-after-2.jpg) | [Ver](zoom-before-2.jpg) | [Ver](zoom-after-2.jpg) |
| 3 | [Ver](contact-before-3.jpg) | [Ver](contact-after-3.jpg) | [Ver](zoom-before-3.jpg) | [Ver](zoom-after-3.jpg) |
| 4 | [Ver](contact-before-4.jpg) | [Ver](contact-after-4.jpg) | [Ver](zoom-before-4.jpg) | [Ver](zoom-after-4.jpg) |
| 5 | [Ver](contact-before-5.jpg) | [Ver](contact-after-5.jpg) | [Ver](zoom-before-5.jpg) | [Ver](zoom-after-5.jpg) |
| 6 | [Ver](contact-before-6.jpg) | [Ver](contact-after-6.jpg) | [Ver](zoom-before-6.jpg) | [Ver](zoom-after-6.jpg) |
| 7 | [Ver](contact-before-7.jpg) | [Ver](contact-after-7.jpg) | — | — |

### Lista de verificação

Cada grupo registra o problema mais visível, o ajuste aplicado e o limite observado nas três sementes. A lista inclui ambientes que receberam somente as correções compartilhadas.

| Conferido | Ambientes | Problema observado | Correção | Limite |
| --- | --- | --- | --- | --- |
| ✓ | `village`, `snowStreet`, `richDistrict` | Portas bloqueadas, rua terminando em linha reta | Faixa de aproximação livre, fachadas ao fundo, trilhas gastas e neve nas bordas | Casas da mesma série ainda se repetem |
| ✓ | `emberMarket`, `caravan`, `circus` | Bancas competiam com a circulação e o tablado parecia plano | Vãos entre bancas do mercado, apoio e degraus nos tablados, sombras na base das carroças | A pista do circo mantém o contorno regular |
| ✓ | `tavern`, `unicornSpring`, `hearthTemple` | Mesas pareciam suspensas e o fogo perdia contraste | Contato nas pernas, luz nas tábuas e queda mais suave nas janelas | A planta da sala fechada continua visível |
| ✓ | `shopWorkshop`, `alchemyLab`, `sweetWorkshop`, `industrialWorks` | Bancadas e lajes tinham a mesma leitura de altura | Degraus unidos, faces de alvenaria e sombra de mobília | Objetos pequenos perdem detalhe a 50% |
| ✓ | `warehouseHall`, `university`, `castleHall` | Fileiras de caixas e carteiras pareciam soltas | Apoio no patamar, sombras de madeira e pedra, vinheta mais leve | As fileiras funcionais seguem regulares |
| ✓ | `room`, `hall`, `corridor`, `connectedRooms`, `irregularRoom`, `columns` | Pilares e paredes se confundiam com o piso | Contato de bases e redução da sombra ao mudar de piso | Corredores retos preservam cantos ortogonais |
| ✓ | `railStation`, `railCarriage` | Trilhos e estrados desapareciam a distância | Preservação dos trilhos no zoom e continuidade das extremidades | O vagão tem contorno fechado |
| ✓ | `field`, `clearing`, `woods`, `forest`, `woodlandCamp`, `woodlandCamp-snow` | Limite retangular escuro e transição rígida do caminho | Mata mais densa no fundo, bordas irregulares e desgaste com neve | Copas próximas ainda podem esconder pés |
| ✓ | `road`, `stormRoad` | Estradas pareciam faixas e o fundo cortava a travessia | Contorno compartilhado com o piso adjacente, margem úmida e extensão dos caminhos | A largura segue a passagem tática |
| ✓ | `swamp`, `islands`, `bank`, `crossing` | Água dividida em faixas, ponte colada à margem | Contorno sinuoso, reflexos curtos, umidade, apoio e sombra sob a madeira | Alguns canais estreitos ainda denunciam as curvas da grade |
| ✓ | `flooded`, `partialFlood` | Sombra terrestre em água e lavagem azul forte | Contato aquático menor, luz refletida e margem menos uniforme | Movimento e profundidade continuam por casa |
| ✓ | `sailingShip`, `sailingShip-fishing`, `frozenDocks` | Cais e convés pareciam uma única superfície | Faces, vigas, sombras no piso inferior e continuidade marítima | O casco se mantém em uma camada |
| ✓ | `frozenCoast`, `snowyLight`, `lightRoom`, `seaCave` | Distância escura e gelo sem separação do mar | Cristas frias, sombra interna, reflexo na água e neve acumulada | A costa segue a placa ilustrada em trechos retos |
| ✓ | `cave`, `tunnel`, `naturalChamber`, `choke`, `connectedCaves`, `iceCave` | Buracos escuros e galeria terminando na borda do mapa | Face interna, patamares, continuidade rochosa e reflexão no gelo | Uma garganta estreita mantém pouco espaço lateral |
| ✓ | `desert`, `mountainPass`, `rocky` | Acesso lateral curto e pedra sem peso | Rampa contínua, talude ilustrado e sombra que acompanha a cota | Uma rampa vista de frente encurta pela projeção |
| ✓ | `ruins`, `ruinedKeep`, `continentalRuins`, `magicalRuins`, `cemetery`, `dungeon` | Muro, calçada e cripta pouco diferenciados | Lábio iluminado, sombras projetadas, fundação e desgaste da pedra | Os trechos de muro usam módulos repetidos |
| ✓ | `temple`, `oneTemple`, `seerTemple`, `fiveTemple`, `sevenTemple` | Bases de colunas e altar sem leitura vertical clara | Patamares, sombra de contato e contraste local nas luminárias | A composição ritual mantém simetria |
| ✓ | `oneShrine`, `seerShrine`, `fiveShrine`, `sevenShrine`, `hearthShrine` | Transição abrupta entre o altar e o caminho | Bordas quebradas no piso, margem no rio e sombra sob o altar | Os entalhes finos se perdem no zoom mínimo |
| ✓ | `lostTemple`, `strayTemple`, `lostShrine`, `strayShrine` | Mato sobre pedra e figuras disputando a silhueta das ruínas | Solo fragmentado, vegetação periférica e realce temporário por seleção | Personagens atrás de árvores podem ficar parcialmente ocultos |
| ✓ | `depth` | Altura e escavação tinham a mesma silhueta | Comparação cruzada de materiais, escadas, rampas, sombra exterior e oclusão interior | O teste de cota isola geometria e não mede a distribuição de mobiliário |

### Como repetir

Use o Node do projeto, um servidor de prévia da aplicação compilada e o Chromium do Playwright. Cada execução deve usar uma pasta vazia para não reaproveitar capturas. Execute o gerador sem `--all` para a série de zoom ou com `--light` para o estudo da iluminação. No capturador, o filtro, a escala e os indicadores são opcionais. Por padrão ele usa as quatro escalas e os dois estados de grade. Para comparar a renderização entre versões, preserve os mesmos JSON de entrada.

```sh
node --import tsx scripts/review-hillclimb.ts test-results/boards --all
node scripts/review-hillclimb.mjs http://127.0.0.1:4173 test-results/boards test-results/images . 100 off
node scripts/review-contact-sheets.mjs test-results/sheets test-results/images
```

O teste `gm-atmosphere.spec.ts` usa o primeiro mapa da expedição, com neve, chuva e neblina simultâneas para evidenciar qualquer corte. Confere a dimensão da camada, a presença de partículas nas quatro bordas a 50%, o deslocamento a 150%, a troca de tamanho de janela, a preferência de movimento reduzido e a tela cheia pública. Os arquivos das duas janelas estão em [Mesa](gm-50.png) e [projeção](player-50.png).
