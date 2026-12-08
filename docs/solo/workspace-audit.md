# Auditoria do workspace integrado

## Baseline anterior à revisão

A captura fornecida e a reprodução local em 1920 × 940 mostram botões de campanha com 63 px de altura junto a campos de 44 px. Em Jogar, a navegação e o calendário saem da área visível ao rolar. Em 390 px, o mapa compete com a decisão atual. O encontro apresenta a ficha do Bestiário, seguida de um formulário geral de desfecho.

A reprodução local foi registrada em `test-results-solo-workspace-before`. Os cinco cenários de navegador da Mesa Solo passaram na revisão anterior, incluindo viagem, retomada, importação, remoção de membro e exclusão. A referência fornecida coloca a sala atual, o mapa descoberto, as escolhas do encontro e a próxima regra no mesmo campo visual.

| Área | Componente disponível | Lacuna da baseline |
| --- | --- | --- |
| Jogar | `PlayArea`, `CampaignPanels`, `ContextGuide` e diálogos da ficha | Concentrar a situação, as decisões, a companhia e as regras da etapa no mesmo fluxo. |
| Personagens | Ficha de jogo, `currentResources`, `trackedStatistics`, inventário e condições | A ficha local abre para consulta. O backup ligado é editável na Mesa. XP e ajustes contextuais precisam de integração explícita. |
| Encontros | Bestiário, perfis, `GmEnemies`, `GmMap`, `addProfileEnemies` e `changeEnemyHp` | Há perfil sugerido e registro de desfecho. Falta integrar a condução tática e os testes do encontro à campanha. |
| Dados | Rolador flutuante, `rollQuickDice`, histórico de procedimentos no Diário | A Mesa tem rolagem direta. O histórico de rolagens por tipo ainda precisa ser avaliado. |
| Mundo | Grade e geometria reutilizadas da Mesa do Mestre, mapa de rotas e visualizador de Icemark | Os pontos da campanha são esquemáticos. Faltam exploração pelo mapa, cenários e mapas próprios. |
| Dungeon | Estados persistidos de entrada, salas reveladas e desfechos | O motor inicial resolve uma sequência de salas. Visita, posição, investigação e perigo ainda não têm estados independentes. |
| Assentamentos, missões e diário | Catálogos originais, missões com progresso, diário inclusive mecânico | Faltam estabelecimentos funcionais, distinção de abandono, auditoria dos efeitos da reputação e navegação da crônica. |

A auditoria mecânica anterior registra as fontes e limitações conhecidas de cada procedimento. [Guia contextual](guidance.md)


## Revisão de interface e integração inicial

- Os controles da biblioteca foram medidos novamente em 44 px. A referência visual foi aplicada à hierarquia de Jogar, com cena, escolhas com descrições curtas, companhia com barra de PV e guia que começa pela ação atual.
- A planta desenha entrada, salas reveladas e a passagem ainda desconhecida. A posição é reconstruída pelos comandos de entrada, exploração e retirada. A planta da campanha continua a representar a sequência original de salas.
- Mundo usa a grade regional como painel principal. Consultar um ponto abre as informações conhecidas e o planejamento é acionado separadamente. A campanha pode ocultar o fundo de Icemark pela aba Mundo.
- O botão Rolar registra os dados diretamente no procedimento, conforme solicitado no chat. O rolador flutuante atende às rolagens livres e a consequência do procedimento depende de confirmação.
- O Diário agrupa registros por dia, sessão e local, com horários nas entradas. O jogador marca o início de uma nova sessão no Diário. O registro mecânico inclui tempo transcorrido e a referência do procedimento. Os modos Crônica e Registro mecânico consultam as mesmas entradas. A edição altera apenas anotações manuais, por meio de um comando registrado.
- No primeiro teste cego de exploração sem missão, o jogador chegou às Ruínas do Caminho. A sugestão de descanso precedia a entrada e a prévia do mapa ocupava a primeira vista no celular. A entrada passou a receber prioridade nesse contexto. O mapa móvel passou para o painel recolhível de companhia e viagem, e o guia do assentamento apresenta a exploração livre. No reteste a 390 × 664, a cena e a primeira ação ficaram visíveis no início. O jogador resolveu uma tempestade, entrou no Arquivo das Correntes, contornou o obstáculo na Entrada de serviço, confirmou o avanço de dez minutos e viu a sala e a passagem na planta com a aba Missões vazia.

Ainda requerem desenvolvimento e teste a exploração com portas, obstáculos e retornos independentes, a gestão de cenários e mapas próprios em Mundo, a expansão dos estabelecimentos e a resolução mecânica de recursos. Os testes cegos percorreram exploração livre, combate em dungeon, investigação, retirada com recuperação e escolta em campanhas distintas.


## Assentamento

Em Jogar, o posto recebe e entrega contratos, a praça oferece contato e o abrigo abre o Descanso. O Mercado abre o catálogo de preços e a operação de compra da ficha vinculada, com saldo e carga do personagem selecionado. A compra ocorre no mesmo inventário salvo da ficha.

## Investigação e missões

No teste cego, a companhia encontrou o objetivo de Medidas para a comporta, mas o jogador precisou improvisar a posição das marcas. A última sala agora revela elementos observáveis e uma ação pertinente a cada contrato. O jogador registra o que a companhia conseguiu fazer e confirma a consequência. Os elementos específicos só aparecem ao descobrir a sala. A partida chegou à Ponte da Bruma no Dia 2, às 19h, e confirmou entrega, reputação e saldo após recarregar. Os ajustes por mais e menos agora aguardam Salvar na ficha aberta pela Mesa Solo. Na Companhia, o bloqueio de vínculo leva de volta ao procedimento pendente. Perder o objetivo e abandonar a missão agora geram estados distintos, com o ajuste de reputação já usado pela campanha. [Auditoria de reputação e recompensas](guidance.md#reputação-e-recompensas)

Na campanha cega de escolta, a companhia encontrou o mensageiro, levou-o ao posto de contratos e confirmou a entrega no Dia 2, às 07:10. Uma falha de Furtividade preservou o lobo na segunda sala. Um perigo na volta exigiu Reflexos antes da entrega. A reputação subiu para 1 e o jogador registrou as 20 pratas na ficha. A conclusão persistiu ao recarregar e a companhia aceitou outro contrato.

## Retirada e recuperação

Em uma campanha cega distinta, Hazel abandonou a sala ao encontrar um lobo, declarou fracasso com −1 de reputação, consumiu uma ração e reduziu Fadiga pela ficha. O descanso avançou de 00:40 a 06:40. A campanha preservou o fracasso e a recuperação ao recarregar e permitiu voltar ao assentamento e aceitar outro contrato. O procedimento agora abre os recursos e permite consumir uma ração no mesmo diálogo. O jogador ainda ajusta a recuperação pela ficha. A descrição do clima agora acompanha a rolagem em curso quando o dado passa para Cd4.

## Encontro e tabuleiro

- Os quadros de distância e reação consultam as tabelas nativas de Vagabond, pp. 12–13. O jogador aciona cada rolagem somente quando a ficção ainda não estabeleceu a resposta. Para surpresa, o guia orienta os testes de Detecção. A atuação e qualquer turno perdido são marcados pelo jogador.
- A preparação do confronto apresenta a criatura, a Ameaça publicada e a quantidade do perfil quando disponível. O jogador escolhe a quantidade inicial. A primeira abertura do tabuleiro posiciona os inimigos em células distintas e deixa a companhia disponível para posicionamento. As posições iniciais podem ser ajustadas e ficam salvas com o encontro. O Bestiário e os controles de PV, ações e condições são os da Mesa do Mestre.
- Tabuleiro, rodada, posição, condições e PV dos inimigos pertencem ao acontecimento pendente. Um retorno a uma sala ainda aberta conserva o tabuleiro. Os marcadores da companhia são reassociados às fichas que continuarem vinculadas.
- Avançar rodada no mapa reinicia as marcas de atuação. O tempo da campanha segue a consequência do procedimento. A cena de exploração continua custando dez minutos e não se soma novamente a cada mudança da rodada tática.
- Vitória, derrota, rendição aceita, rendição da companhia, fuga e outra resolução são escolhas explícitas. Revisar e confirmar finalizam o procedimento. O diário registra as rolagens iniciais, o fim do combate, a rodada e os PV finais, além das alterações de PV de inimigos na rodada em que foram registradas.
- No teste cego de combate, o jogador posicionou Hazel e a Aranha Gigante, editou PV e recuperou as posições, a rodada e o relógio após recarregar. Registrou um desfecho e retomou a exploração. O formulário de fim de combate estava abaixo da área visível com o foco perdido. Agora ele assume o painel central, recebe foco no desfecho e orienta a revisão no Guia de jogo. Voltar ao tabuleiro conserva a rodada e as posições.
- Os controles da ficha completa e de progressão podem ser abertos pelo tabuleiro. O ajuste de uma ficha local disponível usa o próprio editor local de Vagabond. A ficha importada segue ligada ao registro importado, inclusive após sair do mapa. Ações inimigas, aplicação de dano e decisões de Moral são conduzidas pelo jogador. [Regras de encontro e Moral](../../packages/rulebook/src/gm-rules.ts)

