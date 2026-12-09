import { dungeonDiscovery } from './icemark-world'
import { gmRules } from '@vagabond/rulebook/gm-rules'
import { playerGuide } from '@vagabond/rulebook/player-guide'
import { englishPlayerGuide } from '@vagabond/rulebook/player-guide-en'
import { coreRules } from '@vagabond/domain/character'
import { englishCoreRules } from '@vagabond/rulebook/locale'
import { distanceText } from '@vagabond/domain/distance'
import { useLanguage, useT } from '../sheet/language'
import { procedures } from './catalog'
import type { ProcedureId, Text } from './catalog'
import { attackCritical, attackHits } from './hero-attack'
import { activeMission, awaitingSiegeReward, chamberRobbery, currentPickpocketAttempt, dungeonDanger, dungeonRoll, expeditionCamp, foragedHerb, hasRoomForRecruit, inSecretRoom, locationFor, needsNamedIceguard, willingContact, procedureDice, procedureOutcome, preview, prompt, isTunnelProcedure, tunnelDice, tunnelEventAt, nextWoodSave, woodDice, redSearchPath, namedMountainLeaderFled, ulrokReturnHindered, wildernessResult, hasNightEncounter, hasMistBattle, hasTerritorialEncounter, territorialPatrolHere } from './engine'
import { isGatheringEvent, wildernessGatheringEvents } from './icemark-wilderness'
import { miningDice } from './engine'
import { merchantChestBite, merchantChestDie } from './icemark-merchant-chest'
import { isTreantHand } from './icemark-treant-hand'
import { hasWildernessConflictBattle, localWolfMenace, packLossScene, reviewsWildernessVictory, wildernessCaveChoice, wildernessConflictDice, wildernessConflictOutcome, wildernessConflictSpec, wildernessConflictTransfer, wildernessHazardSpec, wildernessSupplyDice, wildernessSupplyReview, wildernessSupplySpec } from './engine'
import { miningSaveKind } from './mining'
import type { SoloState } from './engine'
import { settlementEventAt } from './icemark-settlement-events'
import { arrestResult, pickpocketEnds } from './icemark-urban'
import { hazardReady, nextHazardActor } from './hazards'
import { bloodTrailNeedsDie, isBloodTrail } from './icemark-blood-trails'
import { isRoadsideBlackMarket, merchantDice } from './icemark-commerce'
import { specialRoomSource } from './icemark-dungeons'
import { checkPassed } from './checks'
import { roomFind } from './icemark-room-search'
import { isSecretTrap } from './icemark-traps'
import { secretEventNumber } from './icemark-secret-events'
import { complications, npcReaction, paces } from './travel'

const guidance: Record<ProcedureId, { why: Text; steps: Text[]; next: Text }> = {
  lostPetOffer: { why: ['Um animal desapareceu nos esgotos.', 'A pet went missing in the sewers.'],
    steps: [['Role d6 para identificar o animal e confirme o contrato.', 'Roll a d6 to identify the pet and confirm the contract.'],
      ['Explore os esgotos até a última sala e acompanhe o animal de volta à saída.', 'Explore the sewers to the final room and escort the pet back to the exit.']],
    next: ['Desça aos esgotos da cidade indicada.', 'Enter the sewers in the indicated city.'] },
  missingInquiry: { why: ['As notícias estão na cidade aliada indicada.', 'The answers are in the marked friendly city.'],
    steps: [['Passe um dia inteiro consultando a Guarda, a taverna e os registros.', 'Spend a full day checking the guardhouse, tavern, and records.']],
    next: ['Depois de 24 horas, role o resultado.', 'After 24 hours, roll the outcome.'] },
  missingReport: { why: ['A companhia concluiu as perguntas na cidade.', 'The company finished asking around the city.'],
    steps: [['Role d6. Em 1–3, a pessoa nunca chegou. Em 4–6, ela pede escolta para voltar.', 'Roll d6. On 1–3, the person never arrived. On 4–6, they ask for an escort home.']],
    next: ['Leve as notícias ao assentamento que enviou a companhia.', 'Take the news to the settlement that sent the company.'] },
  mediationOpening: { why: ['Uma autoridade da fortaleza está ofendida.', 'A fortress official has taken offense.'],
    steps: [['Role um d6 para a autoridade e outro para a perícia. Escolha um porta-voz e teste Influência.',
      'Roll one d6 for the official and another for skill. Choose a spokesperson and check Influence.']],
    next: ['A abertura dá Vantagem se passar e Desvantagem se falhar na próxima etapa.', 'The opening grants Favor on a pass and Hinder on a fail in the next stage.'] },
  mediationDispute: { why: ['A companhia precisa propor um acordo antes do anoitecer.', 'The company needs to propose an agreement before nightfall.'],
    steps: [['Use Influência para uma concessão comercial ou um argumento histórico. A concessão custa 5 pratas e dá Vantagem. Intimidar usa Liderança.',
      'Use Influence for a trade concession or a historical argument. A concession costs 5 silver and grants Favor. Intimidation uses Leadership.']],
    next: ['Resolva a proposta e passe a noite descansando na fortaleza.', 'Resolve the proposal, then spend the night resting at the fortress.'] },
  xry: { why: ['Uma mesa de Xry está disponível na taverna.', 'A Xry table is available at the tavern.'],
    steps: [['Cada lado rola 2d6 em ordem, dezena e unidade. O maior resultado vence, mas 21 bate qualquer outro par.',
      'Each side rolls 2d6 in order, tens and ones. The higher result wins, but 21 beats every other pair.']],
    next: ['A primeira partida consome uma Jornada. Em caso de empate, a aposta fica na mesa para a próxima rolagem.',
      'The first match takes one Shift. On a tie, the stake stays on the table for the next roll.'] },
  rimehornBattle: { why: ['O rebanho defende o território.', 'The herd defends its territory.'],
    steps: [['Os Rimehorns investem quando podem e ignoram Caído e Atordoado.', 'Rimehorns charge when they can and ignore Prone and Dazed.']],
    next: ['Derrote o rebanho e recolha os despojos.', 'Defeat the herd and collect trophies.'] },
  rimehornSpoils: { why: ['A caça deixou despojos no campo.', 'The hunt left trophies in the field.'],
    steps: [['Role um d6 por Rimehorn abatido. De 4 a 6, recolha um chifre. De 1 a 3, recolha Couro da Geada.',
      'Roll a d6 per Rimehorn defeated. On a 4–6 collect a horn. On a 1–3 collect Frosthide.']],
    next: ['Volte com dois chifres ou siga os rastros de outro rebanho.', 'Return with two horns or track another herd.'] },
  rimehornTrail: { why: ['O curandeiro ainda precisa de chifres.', 'The healer still needs horns.'],
    steps: [['Escolha um hexágono vizinho para procurar outro rebanho.', 'Choose a neighboring hex to look for another herd.']],
    next: ['Viaje ao hexágono marcado.', 'Travel to the marked hex.'] },
  iceMawOffer: { why: ['As patrulhas viram Fauces de Gelo nas planícies.', 'Patrols spotted Ice Maws in the plains.'],
    steps: [['Escolha uma planície a cerca de cinco hexágonos do assentamento.', 'Choose a plains hex about five hexes from the settlement.']],
    next: ['Viaje ao hexágono escolhido. A companhia poderá enfrentar o bando assim que chegar.',
      'Travel to the chosen hex. Be ready to fight the group when you arrive.'] },
  iceMawBattle: { why: ['As Fauces de Gelo estão emergindo sob a companhia.', 'The Ice Maws are erupting from under the company.'],
    steps: [['A Mesa define a composição do bando. Ao emergir, uma Fauce pode derrubar quem estiver adjacente.',
      'The table determines the roster. When an Ice Maw emerges, it can knock down anyone adjacent.']],
    next: ['Derrote todas as Fauces e volte à Guarda de origem.', 'Defeat every Ice Maw and return to the original guardhouse.'] },
  weaponsPickup: { why: ['A Guarda separou um saco de armas para levar ao templo.', 'The guardhouse set aside a sack of weapons for the temple.'],
    steps: [['Escolha um portador com 2 espaços livres na carga.', 'Choose a bearer with two open inventory slots.']],
    next: ['Chegue a um altar do templo e leve o saco consagrado de volta à Guarda de origem.',
      'Reach an altar in the temple and return the consecrated sack to the original guardhouse.'] },
  relicPickup: { why: ['A Guarda mantém a relíquia apreendida.', 'The guardhouse holds the seized relic.'],
    steps: [['Escolha quem vai carregá-la. A relíquia ocupa 1 espaço na carga.', 'Choose who will carry it. The relic occupies one inventory slot.']],
    next: ['Leve a relíquia ao templo indicado.', 'Carry the relic to the marked temple.'] },
  relicDeposit: { why: ['A companhia chegou a um altar do templo.', 'The company has reached an altar in the temple.'],
    steps: [['Deixe a relíquia junto ao altar para retirá-la da carga do portador.', 'Leave the relic beside the altar to remove it from the bearer’s pack.']],
    next: ['Volte pelo caminho conhecido. Qualquer assentamento aliado pode pagar a recompensa.', 'Return along the known path. Any friendly settlement can pay the reward.'] },
  ulrokRescueBattle: { why: ['Os Ulroks mantêm um caçador preso ou perseguem a companhia.', 'The Ulroks hold a hunter captive or are pursuing the company.'],
    steps: [['Resolva o confronto no tabuleiro. O caçador tem seus próprios PV e fica fora dos turnos.', 'Resolve the encounter on the board. The hunter has his own HP and stays out of combat turns.']],
    next: ['Leve o caçador vivo a um assentamento aliado. Na montanha, uma falha de Sobrevivência deixa rastros que os Ulroks seguem.',
      'Take the hunter alive to a friendly settlement. In the mountains, a failed Survival check leaves tracks the Ulroks follow.'] },
  ulrokSpoils: { why: ['A Guarda paga pelos brincos Ulrok.', 'The guardhouse pays for Ulrok earrings.'],
    steps: [['Role d10 para cada Ulrok comum abatido. De 1 a 3, recolha um brinco. Os nomeados rendem uma rolagem na T29.',
      'Roll one d10 per defeated regular Ulrok. On 1–3, collect an earring. Named Ulroks grant one roll on T29.']],
    next: ['Na entrega, cada brinco rende d6 pratas.', 'At delivery, each earring pays d6 silver.'] },
  fallenMountainOffer: { why: ['Os trolls ficaram com o campo de batalha.', 'The trolls held the battlefield.'],
    steps: [['Escolha uma montanha a pelo menos dez hexágonos do assentamento.', 'Choose a mountain at least ten hexes from the settlement.']],
    next: ['Viaje até a montanha escolhida.', 'Travel to the chosen mountain.'] },
  fallenWarriorBattle: { why: ['O líder dos trolls defende o local.', 'The Ice Troll leader defends the site.'],
    steps: [['Identifique o líder com d10 e sorteie os demais trolls. Derrote o bando e abata o nomeado.', 'Identify the leader with a d10 and roll the remaining trolls. Defeat the warband and slay the named leader.']],
    next: ['Recolha o corpo do guerreiro depois do confronto.', 'Recover the warrior’s body after the encounter.'] },
  fallenWarriorRecover: { why: ['O corpo foi encontrado depois da vitória.', 'The body was found after the victory.'],
    steps: [['Confirme a recuperação do corpo.', 'Confirm that you recovered the body.']],
    next: ['Volte à Guarda de origem para o sepultamento.', 'Return to the original guardhouse for the burial.'] },
  cursedOffer: { why: ['A Guarda quer investigar uma perturbação fora do assentamento.', 'The guardhouse wants a disturbance outside the settlement investigated.'],
    steps: [['Role d6 para saber o que aconteceu, 2d6 para a distância e d6 para a direção.', 'Roll a d6 for the disturbance, 2d6 for distance, and a d6 for direction.']],
    next: ['Marque o destino e viaje até o local.', 'Mark the destination and travel to the site.'] },
  cursedBattle: { why: ['A companhia encontrou a origem da perturbação.', 'The company has found the source of the disturbance.'],
    steps: [['Resolva o encontro no tabuleiro.', 'Resolve the encounter on the board.']],
    next: ['Volte para relatar à Guarda que enviou a companhia.', 'Report to the guardhouse that sent the company.'] },
  mountainBountyBattle: { why: ['A Guarda quer eliminar o procurado e derrotar seu bando.', 'The guardhouse wants the wanted bandit slain and the gang defeated.'],
    steps: [['Identifique um procurado ainda desconhecido, sorteie os demais bandidos e enfrente-os no tabuleiro.', 'Identify a fugitive the company has never met, roll the rest of the gang, and confront them on the board.']],
    next: ['Depois de eliminar o procurado e derrotar o bando, relate a qualquer assentamento aliado.', 'After slaying the fugitive and defeating the gang, report to any friendly settlement.'] },
  corruptedOffer: { why: ['Uma matilha corrompida ataca viajantes.', 'A corrupted pack is attacking travelers.'],
    steps: [['A Mesa sorteia a distância e a direção até um hexágono terrestre.', 'The table rolls the distance and direction to a land hex.']],
    next: ['Marque o território e viaje até lá.', 'Mark the territory and travel there.'] },
  corruptedBattle: { why: ['A companhia chegou ao território da matilha.', 'The company has reached the pack’s territory.'],
    steps: [['Role d6 para identificar as feras e um d10 por vaga para compor a matilha.',
      'Roll a d6 to identify the beasts and a d10 per place to form the pack.']],
    next: ['Derrote a matilha e recolha os despojos.', 'Defeat the pack and collect the spoils.'] },
  corruptedSpoils: { why: ['Assentamentos aliados pagam pelos troféus da caçada.', 'Friendly settlements pay for hunting trophies.'],
    steps: [['Role d6 por fera abatida.', 'Roll a d6 per beast slain.']],
    next: ['Leve os troféus a um assentamento aliado para receber 1d6 pratas por troféu.', 'Take the trophies to a friendly settlement for 1d6 silver per trophy.'] },
  wagonOffer: { why: ['Uma remessa de cerveja desapareceu na estrada.', 'An ale shipment went missing on the road.'],
    steps: [['Escolha um trecho aproximadamente no meio da rota até a cidade.', 'Choose a waypoint around the midpoint of the route to the city.']],
    next: ['Marque o trecho e siga até ele.', 'Mark the waypoint and travel there.'] },
  wagonSearch: { why: ['A companhia chegou ao trecho da busca.', 'The company has reached the search waypoint.'],
    steps: [['Role d6 para descobrir quem está junto à carroça.', 'Roll a d6 to find out who is by the wagon.']],
    next: ['Confira se é preciso lutar antes de recuperar a carga.', 'Check whether you need to fight before recovering the cargo.'] },
  wagonBattle: { why: ['O caminho até a carroça está bloqueado.', 'The way to the wagon is blocked.'],
    steps: [['Role a composição do grupo. Resolva o encontro no tabuleiro.', 'Roll the group’s composition. Resolve the encounter on the battlemap.']],
    next: ['Quando a carroça estiver livre, prepare o retorno.', 'When the wagon is free, prepare to return.'] },
  wagonRecovery: { why: ['A companhia pode recuperar a remessa.', 'The company can recover the shipment.'],
    steps: [['Confirme para trazer a carroça e a cerveja.', 'Confirm to bring the wagon and ale.']],
    next: ['Retorne ao assentamento de origem.', 'Return to the original settlement.'] },
  caravanOffer: { why: ['O mercador procura uma caravana desaparecida nas planícies.', 'The merchant is looking for a caravan lost in the plains.'],
    steps: [['A Mesa usa 2d6 para a distância e d6 para a direção e a causa. Só entram no sorteio rotas que terminam em planície verificada.',
      'The table uses 2d6 for distance and a d6 each for direction and cause. Eligible routes end in verified plains.']],
    next: ['Marque o destino e chegue até o fim do dia seguinte para resgatar os trabalhadores.', 'Mark the destination and arrive by the end of the following day to rescue the workers.'] },
  caravanBattle: { why: ['O bando que atacou a caravana ainda ocupa o local.', 'The warband that attacked the caravan still occupies the site.'],
    steps: [['Role um d10 por vaga do bando. Repita líderes ou nomeados excedentes e resolva o encontro no tabuleiro.',
      'Roll a d10 for each place in the warband. Reroll extra leaders or named enemies and resolve the encounter on the board.']],
    next: ['Após o confronto, recolha a carga e acompanhe quem sobreviveu.', 'After the encounter, recover the cargo and accompany any survivors.'] },
  caravanRecovery: { why: ['A companhia pode voltar com a carga.', 'The company can return with the cargo.'],
    steps: [['Se houver sobreviventes, eles acompanham a companhia na volta e rendem 1d10 pratas adicionais.',
      'Any survivors travel back with the company and earn an extra d10 silver.']],
    next: ['Volte ao mercador que pediu o resgate.', 'Return to the merchant who asked for help.'] },
  fugitiveOffer: { why: ['A Guarda quer o fugitivo vivo.', 'The guardhouse wants the fugitive alive.'],
    steps: [['Role d10 para saber em que terreno ele se escondeu.', 'Roll d10 to learn where he took cover.']],
    next: ['Marque o esconderijo e viaje até ele.', 'Mark the hideout and travel there.'] },
  fugitiveSearch: { why: ['A companhia alcançou o ponto indicado.', 'The company has reached the indicated hex.'],
    steps: [['Role d6. Em 1–3 o fugitivo tenta escapar. Teste Detecção para localizá-lo a tempo.', 'Roll d6. On 1–3 the fugitive runs. Make a Detect Check to find him in time.']],
    next: ['Se a Detecção falhar, escolha o hexágono vizinho para onde ele fugiu.', 'On a failed Detect Check, choose the neighboring hex he fled to.'] },
  fugitiveBattle: { why: ['O fugitivo é o chefe do bando.', 'The fugitive leads the gang.'],
    steps: [['Derrube ou incapacite os demais inimigos. O chefe vivo se rende quando fica sozinho.', 'Defeat or incapacitate the other enemies. The living chief surrenders once left alone.']],
    next: ['Registre a captura e leve o chefe a um assentamento aliado.', 'Record the capture and take the chief to a friendly settlement.'] },
  redDragonTrail: { why: ['Os rastros indicam para onde o bando foi.', 'The tracks show where the group went.'],
    steps: [['Role a direção e a distância. Repita se o destino cair num assentamento ou fora do mapa.',
      'Roll direction and distance. Repeat if the result lands on a settlement or off the map.']],
    next: ['Marque o destino e siga pela superfície.', 'Mark the destination and proceed overland.'] },
  redDragonBattle: { why: ['O bando está no hexágono alcançado pela trilha.', 'The group is at the hex the trail led to.'],
    steps: [['Os dragões vermelhos exalam fogo e são imunes a ele. O tabuleiro mostra o perfil e as regras do sopro.',
      'Red dragons breathe fire and are immune to it. The board shows the profile and breath rules.']],
    next: ['Abra o tabuleiro para enfrentar o bando.', 'Open the board to face the group.'] },
  woodcut: { why: ['Cortar madeira exige uma Jornada na floresta e um machado de lenhador na carga.',
    'Cutting wood takes one Shift in a forest and requires a carried Lumber Axe.'],
    steps: [['Teste Sobrevivência. Em êxito, role o tipo e a quantidade. Um crítico dobra a quantidade.',
      'Make a Survival Check. On success, roll type and quantity. A critical doubles the yield.'],
    ['Na falha, você pode gastar Sorte antes de rolar o incidente.', 'On failure, you can spend Luck before rolling for trouble.']],
    next: ['Conclua o corte para registrar o tempo e as mudanças na ficha.', 'Finish cutting to record the time and sheet changes.'] },
  mine: { why: ['A mineração leva uma Jornada. Cada participante precisa de uma picareta.',
    'Mining takes one Shift. Every participant needs a pickaxe.'],
    steps: [['Teste Sobrevivência. Em êxito, role d100 para o metal e d6 para a quantidade. Um crítico dobra a quantidade.',
      'Make a Survival Check. On success, roll d100 for metal and d6 for the amount. A critical doubles the yield.'],
    ['Em caso de falha, gaste Sorte para tentar de novo ou role d10 para o incidente.',
      'On failure, spend Luck to reroll or roll d10 for mining trouble.']],
    next: ['Confirme a mineração para registrar o tempo e a consequência.', 'Confirm mining to record the time and outcome.'] },
  enterTunnel: { why: ['Os portões levam à rede subterrânea.', 'The gates lead into the underground network.'],
    steps: [['Escolha um portão conectado e prepare iluminação para quem precisar.', 'Choose a connected gate and arrange light for those who need it.']],
    next: ['Confirme a descida para começar a travessia.', 'Confirm the descent to start the crossing.'] },
  tunnelTravel: { why: ['A companhia avança uma Jornada por vez.', 'The company advances one Shift at a time.'],
    steps: [['Role d6. Em 1–3, resolva o evento da T15. Em 4–6, avance sem incidente.', 'Roll a d6. On 1–3, resolve the T15 event. On 4–6, advance without incident.'],
      ['Se precisar fugir de um combate, volte pelo túnel até o portão de entrada.', 'If you flee a fight, retrace the tunnel to its entrance gate.']],
    next: ['Confirme a Jornada depois de resolver a passagem.', 'Confirm the Shift after resolving the passage.'] },
  tunnelCamp: { why: ['A companhia precisa acampar ao fim do dia.', 'The company camps at the end of the day.'],
    steps: [['Teste Sobrevivência para proteger o local. Na falha, role d10 na T51.', 'Make a Survival Check to secure the camp. On a failure roll d10 on T51.']],
    next: ['Confira alimentação e recuperação antes de seguir viagem.', 'Review food and recovery before traveling onward.'] },
  turnTunnel: { why: ['A companhia pode voltar ao portão de entrada.', 'The company can return to the entrance gate.'],
    steps: [['O caminho de volta conserva o avanço já feito.', 'The return route is based on the distance already traveled.']],
    next: ['Confirme a volta ou cancele para continuar.', 'Confirm the turn back or cancel to continue.'] },
  exitTunnel: { why: ['A companhia alcançou um portão.', 'The company reached a gate.'],
    steps: [['Confirme para voltar à superfície.', 'Confirm to surface at the gate.']],
    next: ['Prossiga pela superfície ou escolha outro trecho subterrâneo.', 'Continue overland or choose another section of tunnel.'] },
  loseTunnel: { why: ['A companhia ficou sem integrantes vivos.', 'The company has no living members.'],
    steps: [['Registre a perda da expedição e o último portão conhecido.', 'Record the lost expedition and its last known gate.']],
    next: ['Confirme para fechar a travessia.', 'Confirm to close the crossing.'] },
  herbOffer: { why: ['O alquimista indicou uma área de coleta em segredo.', 'The alchemist points out a confidential gathering area.'],
    steps: [['Role a distância, com mínimo de dois hexágonos, e a direção a partir do assentamento.',
      'Roll the distance, with a minimum of two hexes, and the direction from the settlement.']],
    next: ['Vá ao hexágono indicado ou a um vizinho e escolha Coletar recursos.', 'Reach the marked hex or a neighbor and choose Forage.'] },
  forage: { why: ['Uma Jornada de busca pode render alimento, materiais ou as ervas da missão.',
    'A Shift of searching may yield food, materials, or the mission’s herbs.'],
    steps: [['Escolha o que procurar e faça um teste de Sobrevivência.', 'Choose what to look for and make a Survival Check.'],
      ['No êxito, role d6 para a quantidade. Um crítico dobra o achado e dá 1 Sorte.',
        'On a success, roll d6 for the amount. A Critical doubles the find and gives 1 Luck.']],
    next: ['Conclua a coleta para avançar uma Jornada e registrar o resultado.', 'Finish foraging to advance one Shift and record the result.'] },
  graveyardBattle: { why: ['Mortos-vivos emergem dos túmulos do assentamento.', 'Undead rise from the settlement’s graves.'],
    steps: [['Role um d10 por vaga do bando. Se sair um inimigo nomeado, identifique-o na segunda rolagem.', 'Roll a d10 per slot in the warband. If a named enemy appears, identify them with the second roll.'],
      ['Abra o tabuleiro. Consulte as imunidades e fraquezas dos perfis para escolher as armas.', 'Open the board. Check each profile’s immunities and weaknesses when choosing weapons.'],
      ['Destrua todos os mortos-vivos. Um bando que recua continua a ocupar o cemitério.', 'Destroy all the Undead. A warband that retreats still occupies the graveyard.']],
    next: ['Depois de liberar o cemitério, relate o resultado à Guarda local.', 'After clearing the graveyard, report the result to the local guardhouse.'] },
  graveyardWait: { why: ['O cemitério é investigado ao anoitecer.', 'The graveyard is investigated in the evening.'],
    steps: [['Confirme a espera até as 18:00 ou use o tempo para se preparar.', 'Confirm waiting until 6 p.m., or use the time to prepare.']],
    next: ['Ao anoitecer, investigue o cemitério no assentamento.', 'In the evening, investigate the graveyard in this settlement.'] },
  stonesBattle: { why: ['Mortos-vivos emergem na chegada às Pedras Desgastadas.', 'Undead emerge on arrival at the Weathered Stones.'],
    steps: [['Role a composição do bando e identifique o inimigo nomeado se aparecer.',
      'Roll for the warband and identify the named enemy if one appears.'],
      ['Consulte as imunidades dos perfis no tabuleiro. Recuar conserva os inimigos sobreviventes.',
        'Check profile immunities on the tactical board. A retreat preserves surviving enemies.']],
    next: ['Resolva o encontro. Abata o bando para limpar as Pedras.', 'Resolve the encounter. Slay the warband to clear the Stones.'] },
  stonesSpoils: { why: ['O bando deixou despojos entre as Pedras.', 'The warband left spoils among the Stones.'],
    steps: [['Resolva os despojos dos mortos-vivos comuns em d10 e, se houver, do nomeado na T29.',
      'Resolve the regular Undead’s spoils using d10s and the named enemy’s on T29, if present.']],
    next: ['Confirme o registro e volte a um assentamento aliado.', 'Confirm the record and return to a friendly settlement.'] },
  settle: { why: ['A companhia precisa de um lugar para começar e de um caminho para sair.', 'The company needs a home base and a way out.'],
    steps: [['Role 1d6 para descobrir onde a companhia começa.', 'Roll 1d6 to discover where the company begins.'],
      ['Leia o local revelado e confirme para marcá-lo no mapa. Nenhum tempo passa.', 'Read the revealed location and confirm to mark it on the map. No time passes.']],
    next: ['Vincule uma ficha na Companhia ou procure uma missão no assentamento.', 'Link a sheet in Company or ask about a mission at the settlement.'] },
  pickpocket: { why: ['Uma praça movimentada oferece oportunidade de furto.', 'The busy public plaza offers a chance to pick pockets.'],
    steps: [['Escolha um integrante para até três testes de Acuidade na mesma Jornada.', 'Choose one member for up to three Finesse checks in one Shift.'],
      ['Role o resultado de cada tentativa. Confira os efeitos antes de registrar.', 'Roll each attempt’s outcome. Review its effects before applying it.']],
    next: ['Confira os resultados ou encerre a Jornada quando estiver pronto.', 'Review the outcomes or end the Shift when ready.'] },
  treatBleeding: { why: ['Uma ferida aberta causa perda de PV pela manhã.', 'An open wound costs HP each morning.'],
    steps: [['Use uma bandagem com um teste de Medicina bem-sucedido ou uma Folha de Chama Doce.',
      'Use a bandage with a successful Medicine check or a Sweetflame Leaf.']],
    next: ['Confira o Sangramento na Companhia.', 'Check Bleeding in Company.'] },
  settlementEvent: { why: ['A chegada à cidade ou fortaleza pode trazer um acontecimento da T12.', 'Arrival at a city or fortress can bring a T12 event.'],
    steps: [['Role d100 e veja o que acontece antes de usar os serviços do assentamento.', 'Roll d100 before using settlement services.']],
    next: ['Resolva o acontecimento da chegada.', 'Resolve the arrival event.'] },
  stonesVisit: { why: ['As Pedras Desgastadas podem alterar a hora deste dia.', 'Weathered Stones can change the time of this day.'],
    steps: [['Na entrada, role d6 para descobrir o efeito das Pedras.', 'On entry, roll d6 to discover the effect of the Stones.']],
    next: ['Role o evento das Pedras Desgastadas.', 'Roll the Weathered Stones event.'] },
  fountainVisit: { why: ['A Fonte oferece um abrigo seguro. A água pode curar a companhia ou causar Fadiga.', 'The Fountain offers safe shelter. Its water can heal the company or cause Fatigue.'],
    steps: [['Role d6 na entrada. Você pode descansar na Fonte antes de sair.', 'Roll d6 on entry. You can rest at the Fountain before leaving.']],
    next: ['Role o evento da Fonte.', 'Roll the Fountain event.'] },
  fountainLeave: { why: ['A viagem pode ser retomada ao sair do abrigo.', 'Travel can resume after leaving the shelter.'],
    steps: [], next: ['Volte para o terreno aberto.', 'Return to open ground.'] },
  towerVisit: { why: ['O d10 da T14 revela como a Torre recebe a companhia.', 'The T14 d10 reveals how the Tower receives the company.'],
    steps: [['Se a Torre aceitar a entrada, a bênção e a pista ficam no Diário.', 'If the Tower admits the company, the blessing and clue appear in the Journal.']],
    next: ['Role o evento da Torre.', 'Roll the Tower event.'] },
  towerLeave: { why: ['Sair da Torre ocupa uma Jornada.', 'Leaving the Tower takes one Shift.'],
    steps: [], next: ['Confirme a saída para voltar ao terreno aberto.', 'Confirm departure to return to open ground.'] },
  settlementSkirmish: { why: ['Os bandidos entraram em confronto com a companhia.', 'The bandits have confronted the company.'],
    steps: [['Complete o bando, se solicitado, e jogue os turnos no tabuleiro.', 'Fill the warband roster if prompted and play the turns on the board.']],
    next: ['Abra o tabuleiro ou conclua o combate em andamento.', 'Open the board or finish the ongoing combat.'] },
  settlementMerchant: { why: ['O vendedor tem uma oferta para a companhia.', 'The merchant has an offer for the company.'],
    steps: [['Sorteie a oferta e escolha uma ficha para comprar, se quiser.', 'Draw the offer and choose a character to buy it if you wish.']],
    next: ['Confira a mercadoria, o saldo e o espaço na carga.', 'Check the goods, funds, and available inventory space.'] },
  repayMarketDebt: { why: ['A companhia pode pagar o credor neste local.', 'The company can repay the lender here.'],
    steps: [['Confira o valor atual e escolha quem paga.', 'Check the current amount and choose who pays.']],
    next: ['Registre o pagamento da dívida.', 'Record the debt repayment.'] },
  settlementBail: { why: ['Os guardas ainda mantêm uma pessoa da companhia presa por engano.', 'The guards are still holding a company member by mistake.'],
    steps: [['Escolha quem vai pagar as 10 pratas para a soltura.', 'Choose who will pay the 10 silver to release them.']],
    next: ['Escolha quem será solto e quem paga.', 'Choose the prisoner and the payer.'] },
  waitDetention: { why: ['Uma pessoa da companhia aguarda soltura neste assentamento.', 'A company member is awaiting release at this settlement.'],
    steps: [['Confira o tempo de espera e confirme quando estiver pronto.', 'Review the wait and confirm when ready.']],
    next: ['Consulte a Companhia depois da soltura.', 'Check the company after release.'] },
  surveySettlement: { why: ['É a primeira vez que a companhia registra este assentamento.', 'The company is recording this settlement for the first time.'],
    steps: [['Role 6d10 numa cidade ou 4d6 numa fortaleza. A Mesa repete os resultados duplicados.',
      'Roll 6d10 in a city or 4d6 in a fortress. The table rerolls duplicates for you.'],
      ['Confira os serviços e confirme. O registro fica disponível em Mundo em todas as visitas.',
        'Review the services and confirm. The record stays available in World on each visit.']],
    next: ['Escolha o que fazer no assentamento.', 'Choose what to do in the settlement.'] },
  mission: { why: ['Um contratante no assentamento tem trabalho para a companhia.', 'A contact at the settlement has work for the company.'],
    steps: [['Role 1d6 para receber uma proposta local.', 'Roll 1d6 to receive a local offer.'],
      ['Confira o objetivo, o destino e a recompensa antes de aceitar. Você pode viajar para outros locais.', 'Review the objective, destination, and reward before accepting. You can travel to other places.']],
    next: ['Consulte o destino no mapa e decida se quer viajar, conversar ou se preparar.', 'Review the destination and choose whether to travel, talk, or prepare.'] },
  guardhouse: { why: ['A Casa da Guarda distribui contratos ao grupo.', 'The guardhouse assigns contracts to the company.'],
    steps: [['Role d100. A Mesa conserva o resultado para este assentamento.', 'Roll d100. The table keeps the result for this settlement.']],
    next: ['Consulte o destino e o prazo em Missões.', 'Check the destination and deadline in Missions.'] },
  dragonBattle: { why: ['Dragões negros bloqueiam a chegada.', 'Black dragons block the party’s arrival.'],
    steps: [['Abra o tabuleiro. Quando um dragão prepara o sopro, a faixa no mapa mostra onde ele vai exalar no próximo turno.', 'Open the board. When a dragon prepares its breath, the marked line shows where it will strike on its next turn.'],
      ['Os dragões precisam cair ou fugir para registrar vitória. Role o saque da p. 339 para cada dragão que cair e escolha quem recolhe os espólios.', 'The dragons must fall or flee for a victory. Roll spoils from p. 339 for each dragon that fell and choose who collects them.']],
    next: ['Volte ao assentamento se a batalha foi na colina. Se libertou o assentamento, receba a recompensa.', 'Return to the settlement if the battle was at the hill. If you freed the settlement, claim the reward.'] },
  dragonClaim: { why: ['O assentamento pode pagar pela derrota dos dragões.', 'The settlement can pay for defeating the dragons.'],
    steps: [['Role um d6 por escama recuperada para acrescentar pratas à recompensa padrão.', 'Roll one d6 per recovered scale to add silver to the standard reward.']],
    next: ['Confirme e receba os valores em Companhia.', 'Confirm and collect the amounts in Company.'] },
  dispatch: { why: ['A Casa da Guarda tem uma encomenda para outro assentamento anão.', 'The guardhouse has a parcel for another dwarven settlement.'],
    steps: [['Role 2d6. O primeiro dado determina o volume. O segundo determina a cidade ou fortaleza.', 'Roll 2d6. The first determines the parcel. The second determines the city or fortress.'],
      ['Confirme a missão e leve a encomenda lacrada ao destino.', 'Confirm the mission and bring the sealed parcel to its destination.']],
    next: ['Planeje a Jornada ou prepare a companhia.', 'Plan the Shift or prepare the company.'] },
  dispatchAmbush: { why: ['No terceiro dia, a encomenda pode atrair bandidos.', 'On the third day, the parcel may draw bandits.'],
    steps: [['Role 1d6. Com 1 ou 2, ninguém aborda a companhia. De 3 a 6, bandidos exigem o volume.', 'Roll 1d6. On 1 or 2, nobody approaches. On 3–6, bandits demand the parcel.'],
      ['Entregue o volume ou resolva o combate pelas regras de Vagabond.', 'Hand the parcel over or resolve the fight using Vagabond rules.']],
    next: ['Retome a Jornada e confira a situação da missão.', 'Continue the Shift and check the mission status.'] },
  epicAudience: { why: ['Glormane recebe companhias com reputação 50 e as duas primeiras missões principais concluídas.', 'Glormane receives companies with reputation 50 and the first two main missions complete.'],
    steps: [['Confira os cinco locais e aceite a busca junto ao soberano.', 'Review the five locations and accept the sovereign’s quest.'],
      ['Explore os locais, enfrente os guardiões e volte a Glormane com os cinco artefatos.', 'Explore the sites, face their guardians, and return to Glormane with all five artifacts.']],
    next: ['Selecione um dos destinos em Mundo e planeje a viagem.', 'Select one of the destinations in World and plan the journey.'] },
  recoveryOffer: { why: ['A Guarda indicou a cabana mais próxima.', 'The guardhouse marked the nearest hut.'],
    steps: [['Role d6 para identificar os portadores e confirme o destino no mapa.', 'Roll d6 to identify the holders and confirm the destination on the map.']],
    next: ['Planeje a rota até a cabana.', 'Plan the route to the hut.'] },
  recoveryBattle: { why: ['O bando está na cabana. O último inimigo abatido carrega o objeto.', 'The gang is at the hut. The last enemy slain carries the item.'],
    steps: [['Inicie o combate com um adversário por integrante vivo na chegada.', 'Start the fight with one opponent per living member on arrival.'],
      ['Se recuar, os sobreviventes ficam registrados. Se o bando fugir com o objeto, registre o fracasso.', 'If you withdraw, the survivors are recorded. If the gang flees with the item, record failure.']],
    next: ['Confirme a vitória quando todos os portadores caírem.', 'Confirm victory once all the holders are down.'] },
  infestationOffer: { why: ['A Guarda pediu que a companhia liberte uma região ocupada.', 'The guardhouse asked the company to clear an occupied region.'],
    steps: [['Role d6 e siga a direção indicada por dez hexágonos em linha reta.', 'Roll d6 and follow the direction ten hexes in a straight line.'],
      ['Repita o dado se sair do mapa ou se o alvo contiver ou tocar uma cidade ou fortaleza.', 'Reroll if the ray leaves the map or the target contains or touches a city or fortress.']],
    next: ['Confirme a região e planeje a viagem.', 'Confirm the region and plan the journey.'] },
  infestationBattle: { why: ['Um bando ocupa este hexágono e precisa ser derrotado.', 'A warband occupies this hex and must be defeated.'],
    steps: [['Role d6 para identificar o povo do bando. O líder ocupa uma vaga, e cada vaga restante usa d10. Repita líderes ou nomeados excedentes.',
      'Roll d6 to identify the warband. The leader fills one slot, and each remaining slot uses d10. Reroll extra leaders or named enemies.'],
      ['Use o combate de Vagabond. A vitória, a dispersão por Moral ou a rendição do bando libertam a região.',
        'Use Vagabond combat. Victory, a Morale rout, or the warband’s surrender clears the region.'],
      ['Entre os Ulroks, retire do tabuleiro o lobo cujo mestre caiu. Se só restarem lobos sem mestre, você pode registrar a vitória.',
        'Remove an Ulrok beastmaster’s wolf from the board when its master falls. If only masterless wolves remain, you can record victory.']],
    next: ['Depois de libertar a região, volte à Guarda de partida.', 'Once the region is cleared, return to the original guardhouse.'] },
  dungeonContractBattle: { why: ['O líder protege a câmara final.', 'The leader guards the final chamber.'],
    steps: [['O líder ocupa uma vaga. Role d10 para cada vaga restante da composição.', 'The leader fills one slot. Roll d10 for each remaining slot in the roster.'],
      ['Resolva o encontro no mapa tático. Um recuo deixa os sobreviventes na câmara.', 'Resolve the encounter on the tactical map. A retreat leaves survivors in the chamber.']],
    next: ['Depois do confronto, confira o objetivo da missão e os despojos.', 'After combat, review the mission objective and spoils.'] },
  dungeonContractSpoils: { why: ['Os inimigos derrotados podem carregar despojos.', 'Defeated enemies may leave spoils.'],
    steps: [['Role a tabela de saque dos inimigos derrotados na câmara.', 'Roll on the loot table for the enemies defeated in the chamber.']],
    next: ['Confira os despojos antes de sair.', 'Review the spoils before leaving.'] },
  releasePrisoners: { why: ['Os prisioneiros continuam amarrados.', 'The prisoners are still bound.'],
    steps: [['Solte-os para que acompanhem a companhia.', 'Free them so they can travel with the company.']],
    next: ['Leve o grupo a um assentamento aliado.', 'Take the group to a friendly settlement.'] },
  recoverPlunder: { why: ['O saque está na câmara final.', 'The plunder is in the final chamber.'],
    steps: [['Escolha quem vai carregá-lo. Reserve um espaço na mochila.', 'Choose a bearer. Set aside one slot in their pack.']],
    next: ['Volte ao assentamento que enviou a companhia.', 'Return to the settlement that sent the company.'] },
  recoverPriest: { why: ['O sacerdote precisa de socorro imediato.', 'The priest needs immediate aid.'],
    steps: [['Use uma bandagem e role Medicina. A bandagem é gasta mesmo se o teste falhar.',
      'Use a bandage and make a Medicine Check. The bandage is spent even if the check fails.']],
    next: ['Volte ao assentamento de origem. Se o sacerdote sobreviver, receba mais 1d6 pratas.',
      'Return to the issuing settlement. Receive an extra 1d6 silver if the priest survives.'] },
  recoverChild: { why: ['A criança precisa de socorro imediato.', 'The child needs immediate aid.'],
    steps: [['Um integrante com bandagem faz um teste de Medicina. A bandagem é gasta mesmo se o teste falhar.',
      'A member carrying a bandage makes a Medicine Check. The bandage is spent even if the check fails.'],
      ['Se a criança sobreviver, a entrega rende mais 1d6 pratas.', 'If the child survives, the delivery earns an extra 1d6 silver.']],
    next: ['Depois do resgate, vá até qualquer assentamento aliado.', 'After recovering the child, head to any friendly settlement.'] },
  cavernOccupants: { why: ['A Guarda pediu que a companhia explorasse toda a caverna.', 'The guardhouse tasked the company with exploring the entire cavern.'],
    steps: [['Role d6. Em 1, bandidos. Em 2, aranhas. Em 3, skulkrins. Em 4, trolls. Em 5, skraeth’khar. Em 6, lobos.',
      'Roll a d6. On 1, bandits. On 2, spiders. On 3, Skulkrins. On 4, trolls. On 5, Skraeth’khar. On 6, wolves.'],
      ['Abata os inimigos que encontrar. Se a caverna estiver vazia, conclua a exploração e relate o que encontrou.',
      'Defeat any enemies you encounter. If the cavern is empty, finish exploring and report what you found.']],
    next: ['Entre na caverna. Cada troféu entregue rende 1d6 pratas.', 'Enter the cavern. Each trophy you deliver earns 1d6 silver.'] },
  palaceOccupants: { why: ['A Guarda pediu que a companhia derrotasse os ocupantes do palácio.', 'The guardhouse tasked the company with defeating the palace occupants.'],
    steps: [['Role d6. Em 1, skraeth’khar. Em 2–3, bandidos. Em 4–5, skulkrins. Em 6, trolls do gelo.',
      'Roll d6. On 1, Skraeth’khar. On 2–3, bandits. On 4–5, Skulkrins. On 6, Ice Trolls.']],
    next: ['Explore o palácio. Se o líder não aparecer antes, ele estará na câmara final.', 'Explore the palace. If the leader has not appeared earlier, they will be in the final chamber.'] },
  relicAssailants: { why: ['A relíquia está em poder do líder do bando.', 'The gang’s leader holds the relic.'],
    steps: [['Role d6. Em 1–2, bandidos. Em 3–4, skulkrins. Em 5–6, skraeth’khar.', 'Roll d6. On 1–2, bandits. On 3–4, Skulkrins. On 5–6, Skraeth’khar.']],
    next: ['Entre nas ruínas e siga a planta até encontrar o líder.', 'Enter the ruins and explore until you find the leader.'] },
  recoverRelic: { why: ['A relíquia foi encontrada na câmara do líder.', 'The relic was found in the leader’s chamber.'],
    steps: [['Recolha a relíquia e registre os troféus que deseja entregar.', 'Recover the relic and record the trophies you want to deliver.']],
    next: ['Volte à Guarda que enviou a companhia.', 'Return to the guardhouse that sent the company.'] },
  secureBandit: { why: ['A companhia deteve o procurado na câmara.', 'The company secured the wanted bandit in the chamber.'],
    steps: [['Leve o bandido vivo ou o corpo a um assentamento aliado.', 'Take the bandit alive or bring their body to a friendly settlement.']],
    next: ['Entregue o procurado e as faixas recolhidas.', 'Deliver the wanted bandit and any sashes collected.'] },
  justiceOffer: { why: ['A Guarda expediu uma ordem para eliminar um criminoso.', 'The guardhouse issued a warrant to eliminate a criminal.'],
    steps: [['Use quatro d10 para gerar o nome e a acusação.', 'Use four d10 to generate the name and charge.']],
    next: ['Depois de aceitar, siga para a cabana mais próxima.', 'After accepting, travel to the nearest hut.'] },
  justiceBattle: { why: ['O alvo e o bando atacam quando a companhia chega à cabana.', 'The target and the gang attack when the company reaches the hut.'],
    steps: [['O alvo ocupa a vaga de chefe. Repita 9 e 10 na composição dos demais bandidos.',
      'The target occupies the chief’s slot. Reroll 9 and 10 when composing the rest of the gang.'],
      ['Abata todo o bando. Se recuar, os sobreviventes permanecem na cabana.', 'Slay the entire gang. If you withdraw, the survivors remain at the hut.']],
    next: ['Relate o resultado em qualquer assentamento aliado.', 'Report the result at any friendly settlement.'] },
  trollMountainOffer: { why: ['Os trolls se refugiaram nas montanhas.', 'The trolls have taken refuge in the mountains.'],
    steps: [['Escolha um dos cumes a cinco hexágonos da Guarda.', 'Choose one of the peaks five hexes from the guardhouse.']],
    next: ['Confirme a montanha para marcar a rota no mapa.', 'Confirm the mountain to mark your route on the map.'] },
  wolfBattle: { why: ['Uma matilha ocupa a colina e ataca quem se aproxima.', 'A wolf pack occupies the hill and attacks intruders.'],
    steps: [['Role d10 por integrante ativo. Um 9 gera o alfa e um 10 gera o lobo atroz. Repita se um deles já fizer parte da matilha.',
      'Roll a d10 per active member. A 9 adds the leader and a 10 adds the dire wolf. Reroll if that wolf is already in the pack.']],
    next: ['Depois do confronto, confira os despojos e retorne a um assentamento aliado.', 'After combat, review the spoils and return to a friendly settlement.'] },
  wolfSpoils: { why: ['Cada presa de lobo entregue vale 1d6 pratas.', 'Each wolf fang delivered pays 1d6 silver.'],
    steps: [['Role d6 por lobo abatido. Em 3 ou 4, recolha uma presa.', 'Roll a d6 per wolf slain. A 3 or 4 yields a fang.']],
    next: ['Leve as presas a qualquer assentamento aliado.', 'Bring the fangs to any friendly settlement.'] },
  iceTrollBattle: { why: ['O bando ataca na chegada à montanha.', 'The warband attacks on arrival at the mountain.'],
    steps: [['Role um d10 por integrante apto da companhia. Cada chefe ou nomeado ocupa uma vaga, se sair na tabela.',
      'Roll one d10 per active company member. A chieftain or named troll occupies a slot if rolled.'],
      ['Os perfis de troll têm Fraqueza a Ácido e Fogo. Confira a Regeneração e a luz solar no Bestiário.',
        'Troll profiles are Weak to Acid and Fire. Review Regeneration and sunlight in the Bestiary.']],
    next: ['Depois do confronto, confira os despojos e volte à Guarda de partida.', 'After combat, review the spoils and return to the original guardhouse.'] },
  iceTrollSpoils: { why: ['A Guarda oferece 1d6 pratas por fragmento de presa entregue.', 'The guardhouse offers 1d6 silver per tusk fragment delivered.'],
    steps: [['Role d10 para cada troll comum abatido.', 'Roll a d10 for each defeated regular troll.']],
    next: ['Confirme a coleta e volte à Guarda de partida.', 'Confirm the spoils and return to the original guardhouse.'] },
  purgeBattle: { why: ['Os caçadores desapareceram nesta montanha. As feras atacam quando a companhia chega.', 'Hunters disappeared on this mountain. The beasts attack when the company arrives.'],
    steps: [['Role d6. Em 1–2, aparecem dragões vermelhos. Em 3–4, gigantes de pedra. Em 5–6, fauces de gelo.',
      'Roll d6. On 1–2, Red Dragons appear. On 3–4, Mountain Stone Giants. On 5–6, Ice Maws.'],
      ['Abata todas as feras para liberar a entrega. Se a companhia recuar, os sobreviventes ficam registrados.',
        'Slay all beasts to unlock delivery. If the party retreats, survivors are recorded.']],
    next: ['Depois da vitória, volte à Guarda que enviou a companhia.', 'After victory, return to the guardhouse that sent the party.'] },
  recoveryLoot: { why: ['O objeto caiu do último inimigo abatido.', 'The last enemy slain dropped the item.'],
    steps: [['Recolha o objeto para levá-lo à Guarda de partida.', 'Collect the item to bring it back to the original guardhouse.']],
    next: ['Planeje a viagem de retorno ao contratante.', 'Plan the journey back to the contact.'] },
  expeditionOffer: { why: ['A Guarda pediu que a companhia explore uma região onde pessoas desapareceram.', 'The guardhouse asked the company to explore a region where people disappeared.'],
    steps: [['Role d6. Conte seis hexágonos em linha reta na direção indicada.', 'Roll d6. Count six hexes in a straight line in the indicated direction.'],
      ['Se chegar à borda antes do sexto hexágono, ou se o destino tocar uma cidade ou fortaleza, role novamente.',
        'If you reach the map edge before the sixth hex, or if the destination touches a city or fortress, roll again.']],
    next: ['Confirme a região e siga a rota indicada no mapa.', 'Confirm the region and follow the route marked on the map.'] },
  waitCamp: { why: ['A companhia chegou ao hexágono da missão durante o dia.', 'The company reached the mission hex during the day.'],
    steps: [['Aguarde no local até as 18:00. A espera não recupera recursos.', 'Wait here until 18:00. Waiting does not recover resources.']],
    next: ['Ao anoitecer, escolha Acampar para a missão.', 'At nightfall, choose Camp for the mission.'] },
  herdCare: { why: ['É hora de conferir se o rebanho se manteve junto.', 'It is time to check whether the herd stayed together.'],
    steps: [['Escolha um integrante para testar Sobrevivência. Uma falha dispersa 10% dos animais que restam.',
      'Choose a company member to make a Survival Check. On a failure, 10% of the remaining animals scatter.']],
    next: ['Depois de conferir o rebanho, siga viagem com os animais restantes.', 'After checking the herd, continue the journey with the surviving animals.'] },
  herdArrival: { why: ['A companhia chegou ao assentamento que espera o rebanho.', 'The company has reached the settlement expecting the herd.'],
    steps: [['Entregue os animais. A missão exige ao menos metade do rebanho original.', 'Deliver the animals. The mission requires at least half the original herd.']],
    next: ['Receba a recompensa aqui ou no assentamento de partida.', 'Claim the reward here or at the starting settlement.'] },
  escortArrival: { why: ['A companhia chegou à cidade com a pessoa que escoltou.', 'The company has reached the city with the traveler it escorted.'],
    steps: [['Revise os acontecimentos da rota e confirme se a pessoa chegou viva e ilesa.', 'Review what happened on the road and confirm that the traveler arrived alive and unharmed.'],
      ['Se a pessoa se feriu ou morreu, cancele e use Declarar missão fracassada.', 'If the traveler was injured or died, cancel and use Declare mission failed.']],
    next: ['Receba a recompensa aqui ou no assentamento de partida.', 'Collect the reward here or at your starting settlement.'] },
  fieldObjective: { why: ['Você chegou a uma sala a partir da qual pode buscar o objetivo do contrato.', 'You reached a room from which you can pursue the contract objective.'],
    steps: [['Leia o que a companhia encontrou. Se houver risco, use a perícia que corresponda à abordagem escolhida.',
      'Read what the company found. If there is a risk, use the Skill that matches your approach.'],
    ['Registre o desfecho. A tentativa custa uma Cena.', 'Record the outcome. The attempt costs one Scene.']],
    next: ['Se tiver êxito, volte pelo caminho conhecido para concluir a missão com o contratante.',
      'On success, follow the known route back and complete the mission with the contact.'] },
  dungeonRest: { why: ['Uma sala assegurada permite o Descanso de Vagabond durante a exploração.', 'A secured room allows a Vagabond Rest during exploration.'],
    steps: [['Teste Sobrevivência para assegurar a sala. Perigo Alto impõe Desvantagem.', 'Make a Survival Check to secure the room. High Danger imposes Hinder.'],
      ['Em êxito, confira as rações e recupere recursos após uma Jornada. Uma falha custa uma Cena e avança a Tensão.', 'On success, review rations and recover resources after a Shift. Failure costs a Scene and advances Tension.']],
    next: ['Escolha quem vai testar Sobrevivência.', 'Choose who will make the Survival Check.'] },
  dungeonCamp: { why: ['Ao anoitecer, a companhia pode assegurar a sala e fazer um Acampamento.', 'At dusk, the company can secure the room and camp.'],
    steps: [['Teste Sobrevivência para assegurar a sala. Perigo Alto impõe Desvantagem.', 'Make a Survival Check to secure the room. High Danger imposes Hinder.'],
      ['Confira as rações. Em caso de falha, a Jornada é de vigília, sem recuperação, e a Tensão avança.', 'Review rations. On failure, spend the Shift on watch without recovery and increase Tension.']],
    next: ['Escolha quem vai testar Sobrevivência.', 'Choose who will make the Survival Check.'] },
  lockpick: { why: ['Uma gazua na carga permite tentar abrir a porta trancada.', 'A carried lockpick lets the company attempt to open the locked door.'],
    steps: [['Escolha quem usa a gazua e teste Acuidade. A tentativa custa um minuto.', 'Choose who holds the lockpick and make a Finesse Check. The attempt takes one minute.'],
      ['Em êxito, a porta abre na planta. A falha faz barulho e quebra a gazua, salvo com Mestre arrombador.', 'On success, the floor plan shows the open door. Failure makes noise and breaks the pick, unless Master Breaker protects it.']],
    next: ['Escolha quem vai testar Acuidade.', 'Choose who will make the Finesse Check.'] },
  roomSearch: { why: ['Uma sala segura pode guardar suprimentos, armadilhas ou passagens ocultas.', 'A secure room may hold supplies, traps or hidden passages.'],
    steps: [['Escolha um integrante para testar Detecção. Uma falha avança a Tensão.', 'Choose a member to make a Detect Check. A failure advances Tension.'],
      ['Em êxito, some 2d10 na T49. A busca consome uma Cena e fica registrada na sala.',
        'On success, add 2d10 on T49. The search takes one Scene and is recorded in the room.']],
    next: ['Escolha quem vai vasculhar a sala.', 'Choose who will search the room.'] },
  dungeonTension: { why: ['O ruído chamou os habitantes até a companhia.', 'The noise brought the inhabitants to the company.'],
    steps: [['Ao completar o relógio, o Perigo sobe um nível até Alto. Cada integrante de pé ganha 1 Fadiga de Vagabond.',
      'When the clock fills, Danger rises one level up to High. Each standing member gains 1 Vagabond Fatigue.'],
      ['Role d6 para a quantidade de habitantes, com um mínimo de três. Use as regras de encontro de Vagabond.',
        'Roll d6 for the number of inhabitants, with a minimum of three. Use the Vagabond encounter rules.']],
    next: ['Resolva o encontro antes de retomar a exploração.', 'Resolve the encounter before resuming exploration.'] },
  artifactBattle: { why: ['Uma câmara guardada encerra a exploração do local.', 'A guarded chamber lies at the end of the site.'],
    steps: [['Abra o tabuleiro e resolva o combate com as regras de Vagabond.', 'Open the tactical board and resolve combat using Vagabond rules.'],
      ['Registre a vitória para recuperar o artefato. Uma retirada conserva o encontro.', 'Record victory to recover the artifact. Withdrawal preserves the encounter.']],
    next: ['Confira seu progresso em Missões.', 'Check your progress in Missions.'] },
  audience: { why: ['O governante confia uma missão principal à companhia quando ela chega a 50 de reputação.', 'The ruler entrusts the party with a main mission when it reaches 50 reputation.'],
    steps: [['Revise o objetivo, o endereço e a recompensa antes de aceitar.', 'Review the objective, location, and reward before accepting.'],
      ['Confira os objetivos em Missões e prepare a companhia.', 'Review the objectives in Missions and prepare the company.']],
    next: ['Viaje até um dos destinos marcados.', 'Travel to one of the marked destinations.'] },
  borderBattle: { why: ['A patrulha inimiga bloqueia a fronteira.', 'The enemy patrol blocks the border.'],
    steps: [['Abra o tabuleiro para enfrentar a força inimiga.', 'Open the tactical board to face the opposing force.'],
      ['Posicione a companhia, resolva os turnos de Vagabond e registre o fim do combate.', 'Place the party, resolve turns with Vagabond rules, and record how the battle ended.']],
    next: ['Após a vitória, confira se restam objetivos. Em derrota ou fuga, recupere reputação 50 para recomeçar.', 'After victory, check whether any objectives remain. After defeat or escape, recover to 50 reputation to start again.'] },
  prepare: { why: ['Escolha quem vai guiar a companhia e confira os recursos antes de sair.', 'Choose who will lead the company and check supplies before leaving.'],
    steps: [['Na ficha de cada personagem, confira rações, água, luz e ferramentas.', 'Check rations, water, light, and tools on each character’s sheet.'],
      ['Escolha o navegador. Use a Velocidade e a Sobrevivência da ficha dele.', 'Choose the navigator. Use that character’s Speed and Survival.']],
    next: ['Escolha um destino adjacente e um ritmo em Viajar.', 'Choose an adjacent destination and a pace in Travel.'] },
  travel: { why: ['Cada deslocamento planejado consome uma Jornada de seis horas.', 'Each planned move spends a six-hour Shift.'],
    steps: [['Escolha o navegador, o destino e o ritmo. A prévia calcula a distância da Jornada.', 'Choose the navigator, destination, and pace. The preview calculates the Shift’s distance.'],
      ['Confira o progresso e eventuais efeitos na Ficha antes de confirmar.', 'Review progress and any effects on the Sheet before confirming.'],
      ['Verifique a complicação da Jornada. O mapa mostra rotas conhecidas à medida que a companhia avança.', 'Check the Shift for complications. The map shows known routes as the company advances.']],
    next: ['Verifique as complicações antes de iniciar outra Jornada.', 'Check complications before starting another Shift.'] },
  countdown: { why: ['Passou uma Jornada com um efeito de clima ativo.', 'A Shift passed with an active weather effect.'],
    steps: [['A Mesa verifica a duração automaticamente. Um 1 no Cd6 muda para Cd4 e um 1 no Cd4 encerra o efeito.',
      'The table checks the duration automatically. A 1 on Cd6 changes to Cd4 and a 1 on Cd4 ends the effect.']],
    next: ['Confira os dados no Registro mecânico do Diário.', 'Review the dice in the Journal’s mechanical log.'] },
  checkTravel: { why: ['A companhia concluiu uma Jornada de viagem. O ritmo determina os dados da complicação.', 'The company has finished a travel Shift. The pace determines the complication dice.'],
    steps: [['Leia os dois dados mantidos como dezenas e unidades, sem somá-los.', 'Read the kept dice as tens and units, without adding them.'],
      ['Confirme a consulta à tabela. Só resultados de 11 a 16 criam uma complicação.', 'Confirm the table result. Only results from 11 to 16 create a complication.']],
    next: ['Resolva a complicação revelada ou escolha a próxima ação da rota.', 'Resolve the revealed complication or choose the next action on the route.'] },
  event: { why: ['Uma situação interrompeu o deslocamento da companhia.', 'A situation interrupted the company’s travel.'],
    steps: [['Leia o efeito e escolha a reação dos personagens.', 'Read the effect and choose how the characters react.'],
      ['Use a ficha para aplicar a resistência ou perícia indicada. Registre o desfecho antes de confirmar.', 'Use the Sheet to resolve the indicated Save or Skill. Record the outcome before confirming.']],
    next: ['Verifique o local atual e decida se vai continuar, mudar de rumo ou descansar.', 'Check the current location and decide whether to continue, change course, or rest.'] },
  recruit: { why: ['É possível contratar um aliado na taverna.', 'You can recruit an ally at the tavern.'],
    steps: [['A busca por uma pessoa consome uma Jornada de seis horas.', 'Searching for one candidate takes a six-hour Shift.'],
      ['Confira a ficha e a taxa, então aceite ou recuse. Uma nova busca ocupa outra Jornada.', 'Review the sheet and fee, then accept or decline. Another search takes another Shift.']],
    next: ['Consulte a ficha do novo aliado em Companhia.', 'Find the new ally’s sheet in Company.'] },
  contact: { why: ['A companhia quer conversar com alguém no assentamento.', 'The company wants to talk to someone at the settlement.'],
    steps: [['Leia a reação inicial. Ela descreve a atitude do NPC e não decide a conversa.', 'Read the initial reaction. It describes the NPC’s attitude without deciding the conversation.'],
      ['Faça uma pergunta, ofereça ajuda ou encerre o contato. Se houver risco, consulte Influência na Ficha e use Rolar teste.', 'Ask a question, offer help, or end the contact. If the outcome is uncertain, consult Influence on the Sheet and use Roll check.']],
    next: ['Use a informação obtida para escolher a próxima ação.', 'Use what you learned to choose the next action.'] },
  enter: { why: ['A companhia chegou a um local que pode explorar.', 'The company has reached a site it can explore.'],
    steps: [['Descubra a entrada se for a primeira visita. Em uma revisita, use o mapa já revelado.', 'Discover the entrance on your first visit. On a return visit, use the map you already revealed.'],
      ['Confirme a entrada. Você pode explorar ou sair.', 'Confirm entering. You can explore or leave.']],
    next: ['Escolha Explorar uma sala quando estiver pronto.', 'Choose Explore a room when you are ready.'] },
  explore: { why: ['A companhia está dentro de um local e encontrou uma passagem investigável.', 'The company is inside a site with a passage it can investigate.'],
    steps: [['Revele a situação e diga como a companhia reage. Investigar uma área custa uma Cena.', 'Reveal the situation and decide how the company responds. Investigating an area costs one Scene.'],
      ['Se houver uma ameaça, use a ficha do oponente e o rolador. Você pode negociar, lutar, contornar ou recuar.', 'If there is a threat, use the opponent’s stat block and dice roller. You can negotiate, fight, bypass it, or retreat.'],
      ['Registre o desfecho. Uma retirada conserva a sala e leva a companhia para fora.', 'Record the outcome. Withdrawal preserves the room and takes the party outside.']],
    next: ['Explore a próxima passagem ou saia pelo caminho já registrado.', 'Explore the next passage or exit along the recorded route.'] },
  leave: { why: ['A companhia pode voltar à entrada e conservar o mapa descoberto.', 'The company can return to the entrance and keep the discovered map.'],
    steps: [['Confirme a saída. Registre mudanças nas fichas antes de seguir viagem.', 'Confirm leaving. Record changes on the Sheets before traveling onward.']],
    next: ['Escolha seguir viagem, descansar ou voltar a explorar.', 'Choose to travel, rest, or return to exploring.'] },
  success: { why: ['O objetivo já foi alcançado e a companhia voltou ao contratante.', 'The objective was achieved and the company returned to its contact.'],
    steps: [['Confira a recompensa e a reputação antes de entregar.', 'Review the reward and reputation before turning it in.'],
      ['Confirme a entrega para dividir as pratas entre as fichas da companhia.', 'Confirm delivery to split the silver between the company’s sheets.']],
    next: ['Procure outro trabalho ou siga explorando livremente.', 'Look for another job or keep exploring freely.'] },
  failure: { why: ['O objetivo da missão se tornou impossível.', 'The mission objective became impossible.'],
    steps: [['Confira a perda de reputação antes de declarar o fracasso.', 'Review the reputation loss before declaring failure.']],
    next: ['Volte ao assentamento quando quiser procurar outra missão.', 'Return to the settlement when you want to look for another mission.'] },
  abandon: { why: ['A companhia decidiu encerrar a missão.', 'The company has decided to end the mission.'],
    steps: [['Confira a perda de reputação antes de confirmar a desistência.', 'Review the reputation loss before confirming abandonment.']],
    next: ['Escolha o que fazer no local atual ou volte ao assentamento para procurar outra missão.',
      'Choose what to do at the current location or return to the settlement to look for another mission.'] },
  hunt: { why: ['Procure caça para obter alimento ou materiais.', 'Look for game to obtain food or materials.'],
    steps: [['Escolha quem procura e role Sobrevivência. A busca leva uma Jornada.', 'Choose who searches and roll Survival. Searching takes one Shift.'],
      ['No êxito, role d100 para encontrar a caça. Com 20 natural, escolha a presa.', 'On success, roll d100 for game. On a natural 20, choose the animal.'],
      ['Depois de abater a caça, escolha rações ou materiais. A coleta leva uma Cena.', 'After bringing down the game, choose rations or materials. Harvesting takes one Scene.']],
    next: ['Escolha o terreno e quem vai procurar.', 'Choose the habitat and who will search.'] },
  breather: { why: ['Uma Pausa leva uma Cena e ajuda a recuperar PV durante a exploração.', 'A Breather takes one Scene and helps recover HP during exploration.'],
    steps: [['Escolha quem vai comer uma ração e beber água. Cada integrante pode fazer isso uma vez por Jornada.',
      'Choose who will eat a ration and drink water. Each member can do this once per Shift.'],
      ['A ficha recupera PV até o máximo, de acordo com a Força de cada integrante.',
        'Each sheet recovers HP up to its maximum according to that member’s Might.']],
    next: ['Depois de dez minutos, retome a exploração.', 'After ten minutes, resume exploration.'] },
  rest: { why: ['A companhia pode passar uma Jornada recuperando recursos e se preparando para voltar a viajar.', 'The company can spend a Shift recovering resources and preparing to travel again.'],
    steps: [['Ao ar livre, a primeira refeição de descanso do dia usa uma ração de cada ficha.', 'Outdoors, the first Rest meal of the day uses one ration from each sheet.'],
      ['Com PV cheios, o Descanso remove 1 de Fadiga. Confira os efeitos e confirme.', 'With full HP, Rest removes 1 Fatigue. Review the effects and confirm.']],
    next: ['Confira os recursos e escolha o que fazer na próxima Jornada.', 'Check resources and choose what to do next Shift.'] },
  free: { why: ['Você pode agir no mundo sem seguir a missão ativa.', 'You can act in the world independently of the active mission.'],
    steps: [['Descreva a ação. Use um teste de Vagabond apenas se o resultado for incerto e tiver consequência.', 'Describe the action. Use a Vagabond check only if the result is uncertain and consequential.'],
      ['Registre o desfecho e o tempo gasto. Uma Cena equivale a dez minutos.', 'Record the result and time spent. A Scene is ten minutes.']],
    next: ['Confirme e escolha outra ação no mesmo contexto.', 'Confirm and choose another action within the same situation.'] },
}

export function procedureContext(id: ProcedureId, state: SoloState): Text {
  if (id === 'rest' && expeditionCamp(state)?.waitMinutes === 0)
    return ['Passe uma Jornada no hexágono marcado. Use a alimentação e a recuperação de Vagabond antes de confirmar.',
      'Spend one Shift at the marked hex. Review food and recovery using Vagabond rules before confirming.']
  if (id === 'success' && activeMission(state)?.kind === 'dispatch')
    return ['A encomenda chegou intacta ao contato no destino.', 'The parcel reached the contact intact.']
  return guidance[id].why
}

export function nextStep(state: SoloState, id: ProcedureId | undefined, t: ReturnType<typeof useT>, closingCombat = false) {
  const p = state.pending
  if (p) {
    const mission = activeMission(state)
    if (awaitingSiegeReward(state)) return t('Role d10 para saber quantas pratas a companhia recebe.', 'Roll d10 for the company’s silver reward.')
    if (p.id === 'settlementEvent' && settlementEventAt(state)?.id === 'thieves') return t(
      'Registre o roubo para descontar as pratas das fichas e revelar o esconderijo.',
      'Record the theft to deduct silver from the sheets and reveal the hideout.')
    const robbery = chamberRobbery(state)
    if (robbery && p.resolution?.ending === 'victory') return t('Confirme a vitória para devolver as pratas a quem as perdeu.',
      'Confirm victory to return the silver to its owners.')
    if (robbery && !p.tactical && !p.resolution) return t('Enfrente o bando no tabuleiro ou recue pela passagem conhecida.',
      'Face the gang on the board or withdraw through the known passage.')
    if (p.id === 'travel' && !p.redSearch && redSearchPath(state).length) return t('Procure rastros nos novos hexágonos antes de confirmar a Jornada.',
      'Search the new hexes for tracks before confirming the Shift.')
    if (p.id === 'redDragonTrail') return p.target ? t(...guidance.redDragonTrail.next)
      : t('Role a direção e a distância do bando.', 'Roll the direction and distance of the group.')
    if (isTunnelProcedure(p.id)) {
      if (p.id === 'tunnelCamp' && !p.check) return t('Escolha quem protege o acampamento e role Sobrevivência.', 'Choose who secures the camp and roll Survival.')
      if (p.luckReroll) return t('Conclua o registro da Sorte.', 'Finish recording Luck.')
      const dice = tunnelDice(state)
      if (dice?.kind === 'advance') return t('Verifique se a passagem tem um evento.', 'Check whether this Shift has an event.')
      if (dice?.kind === 'event') return t('Role d100 na T15.', 'Roll d100 on T15.')
      if (dice?.kind === 'camp') return t('Role a consequência do acampamento na T51.', 'Roll for camp trouble on T51.')
      const event = tunnelEventAt(state)
      if (event && !preview(state)) return t(...event.guide)
      if (preview(state)) return t(...(p.id === 'tunnelCamp' ? guidance.tunnelCamp.next : guidance.tunnelTravel.next))
    }
    if (p.id === 'herbOffer') return p.target ? t('Registre a área para marcá-la no mapa.', 'Record the area to mark it on the map.')
      : p.expeditionRolls?.length ? t('Role a direção a partir do assentamento.', 'Roll the direction from the settlement.')
        : t('Role a distância de coleta.', 'Roll the foraging distance.')
    if (p.id === 'mine' && !prompt(state)?.encounter) {
      if (!p.check) return t('Escolha quem leva a picareta e teste Sobrevivência.', 'Choose a miner carrying a pickaxe and roll Survival.')
      if (p.luckReroll) return t('Conclua o registro da Sorte.', 'Finish recording Luck.')
      const step = miningDice(state)?.kind
      if (step === 'ore') return t('Role d100 para identificar o metal.', 'Roll d100 to find the metal.')
      if (step === 'quantity') return t('Role d6 para determinar a quantidade.', 'Roll d6 to determine the amount.')
      if (step === 'trouble') return t('Gaste Sorte para rerrolar ou role d10 para o incidente.', 'Spend Luck to reroll or roll d10 for trouble.')
      if (step === 'ambush') return t('Role d6 para saber se as aranhas atacam.', 'Roll d6 to see whether spiders attack.')
      if (step === 'damage') return t('Revele quanto dano o perigo causa.', 'Reveal how much damage the hazard deals.')
      if (!p.mining?.save && miningSaveKind(p.face)) return p.face === 2 ? t('Role Vontade contra os vapores.', 'Roll Will against the fumes.')
        : t('Role Reflexos para evitar o dano revelado.', 'Roll Reflex to avoid the announced damage.')
      return t(...guidance.mine.next)
    }
    if (!p.packLoss && packLossScene(state)) return t('Confira a mochila para descobrir o que sumiu.', 'Check the pack to find what went missing.')
    if (p.id === 'forage') {
      if (!p.check) return t('Escolha quem faz o teste de Sobrevivência.', 'Choose who makes the Survival Check.')
      if (p.luckReroll) return t('Conclua o registro da Sorte.', 'Finish recording Luck.')
      if (preview(state)) return t(...guidance.forage.next)
      if (!checkPassed(p.check)) return p.face === undefined ? t('Gaste Sorte para rerrolar ou role a dificuldade da coleta.',
        'Spend Luck to reroll or roll foraging trouble.') : t('Aplique a consequência e registre o que aconteceu.', 'Apply the consequence and record what happened.')
      if (p.target === 'herbs' && !foragedHerb(state)) return t('Role d100 na T17 para identificar a erva.', 'Roll d100 on T17 to identify the herb.')
      return t('Role d6 para determinar a quantidade.', 'Roll d6 to determine the amount.')
    }
    if (p.id === 'herdCare') return p.check ? t('Confira o resultado e confirme o estado do rebanho.', 'Review the result and confirm the herd’s condition.')
      : t('Escolha o responsável pelo rebanho e role Sobrevivência.', 'Choose who checks the herd and roll Survival.')
    if (p.id === 'woodcut' && p.face !== 1) {
      if (!p.check) return t('Escolha quem vai cortar e role Sobrevivência.', 'Choose the woodcutter and roll Survival.')
      if (p.luckReroll) return t('Conclua o registro da Sorte.', 'Finish recording Luck.')
      if (nextWoodSave(state)) return t('Resolva a resistência de quem foi exposto.', 'Resolve the exposed member’s Save.')
      const step = woodDice(state)?.kind
      if (step === 'type') return t('Role d100 para identificar a madeira.', 'Roll d100 to identify the wood.')
      if (step === 'yield') return t('Role d6 para determinar a quantidade.', 'Roll d6 to determine the yield.')
      if (step === 'trouble') return t('Gaste Sorte para rerrolar ou role o incidente.', 'Spend Luck to reroll, or roll for trouble.')
      if (step === 'damage') return t('Role o dado de dano do incidente.', 'Roll the damage die for the incident.')
      return t(...guidance.woodcut.next)
    }
    if (p.id === 'escortArrival') return mission?.kind === 'escort' && mission.sacred
      ? t('Revise o que aconteceu na rota e confirme a entrega da relíquia em segurança.', 'Review what happened on the road and confirm that the relic was delivered safely.')
      : t(...guidance.escortArrival.steps[0]!)
    if (p.id === 'success' && mission?.kind === 'provisions') return t('Confira a carne na carga e escolha quem vai entregar as 20 peças.',
      'Check the meat carried and choose who will turn in the 20 pieces.')
    if (p.id === 'success' && mission?.kind === 'wood') return t('Escolha quem vai entregar as 20 peças de madeira.',
      'Choose who will turn in the 20 pieces of wood.')
    if (p.id === 'hunt' && p.contractHunt && !p.check) return t('Escolha quem leva um arco equipado e role Sobrevivência.',
      'Choose a hunter with an equipped bow and roll Survival.')
    if ((p.id === 'mediationOpening' || p.id === 'mediationDispute') && p.luckReroll)
      return t('Conclua o registro da Sorte.', 'Finish recording Luck.')
    if (p.id === 'event' && ulrokReturnHindered(state)) return t('Oriente-se e cubra os rastros com Sobrevivência e Desvantagem. Uma falha atrai os Ulroks.',
      'Navigate and cover the tracks with Hindered Survival. A failure draws the Ulroks.')
    if (p.id === 'mediationOpening') return p.check ? t('Revise o resultado da abertura e passe à discussão.',
      'Review the opening result and continue to the dispute.') : p.faces
      ? t('Escolha o porta-voz e role Influência.', 'Choose a spokesperson and roll Influence.') : t('Role a autoridade e sua perícia.', 'Roll the official and their skill.')
    if (p.id === 'mediationDispute') return p.check ? t('Revise a decisão da autoridade e encerre a conversa ao anoitecer.',
      'Review the official’s decision and conclude the talks at nightfall.') : p.mediationTerms
      ? t('Role o teste do porta-voz para resolver a proposta.', 'Roll the spokesperson’s check to resolve the proposal.')
      : t('Escolha uma abordagem para a disputa.', 'Choose an approach to the dispute.')
    if (p.id === 'weaponsPickup' || p.id === 'relicPickup' || p.id === 'relicDeposit' || p.id === 'recoverPlunder') return t(...guidance[p.id].steps[0]!)
    if (p.id === 'breather') return p.breatherReview ? t('Conclua o registro da Pausa nas fichas.', 'Finish recording the Breather on the sheets.')
      : t('Escolha os participantes, distribua as rações e confirme que há água.', 'Choose the participants, assign the rations, and confirm there is water.')
    if (p.id === 'dungeonRest' || p.id === 'dungeonCamp') {
      if (!p.check) return t(...guidance[p.id].next)
      if (p.luckReroll) return t('Conclua o registro da Sorte.', 'Finish recording Luck.')
      if (p.id === 'dungeonRest' && !checkPassed(p.check)) return t('Confira a Tensão e registre a tentativa.', 'Review Tension and record the attempt.')
      return t('Confira as rações e confirme a Jornada.', 'Review rations and confirm the Shift.')
    }
    if (p.id === 'lockpick') {
      if (!p.check) return t(...guidance.lockpick.next)
      if (p.luckReroll) return t('Conclua o registro da Sorte.', 'Finish recording Luck.')
      return t('Confira a consequência e registre a tentativa.', 'Review the consequence and record the attempt.')
    }
    if (p.id === 'roomSearch') {
      if (!p.check) return t('Escolha quem testa Detecção. Considere Vantagem se houver ajuda efetiva.', 'Choose who makes a Detect Check. Consider Favor for effective assistance.')
      if (!checkPassed(p.check)) return t('Confirme a falha para gastar uma Cena e avançar a Tensão.', 'Confirm the failure to spend one Scene and advance Tension.')
      const secret = inSecretRoom(state)
      const special = p.roomSearch?.special
      const found = roomFind(p.roomSearch?.dice, secret, special)
      if (!found) return special ? t('Role d100 na T29 para revelar o tesouro da câmara final.', 'Roll d100 on T29 to reveal the final chamber’s treasure.')
        : secret ? t('Some 2d10 na T50 para revelar o achado.', 'Add 2d10 on T50 to reveal the find.')
        : t('Some 2d10 na T49 para revelar o achado.', 'Add 2d10 on T49 to reveal the find.')
      if (found.quantity && !p.roomSearch?.quantity) return t('Role o dado indicado para completar a descoberta.', 'Roll the indicated die to complete the find.')
      if (found.guided) return t('Resolva as resistências e registre as consequências antes de continuar.', 'Resolve the Saves and record the consequences before continuing.')
      return t('Confira a descoberta e registre a busca antes de prosseguir.', 'Review the discovery and record the search before proceeding.')
    }
    if (isSecretTrap(p.survey?.secretEvent) && !p.hazard) {
      if (p.luckReroll) return t('Conclua o registro da Sorte.', 'Finish recording Luck.')
      if (!p.check) return t('Escolha quem vai testar Acuidade para desarmar a armadilha.', 'Choose who makes a Finesse Check to disarm the trap.')
      if (!p.survey?.trap && !checkPassed(p.check)) return t('Revele a armadilha com d10 na T48.', 'Reveal the trap with a d10 on T48.')
      return t('Confira a consequência e confirme a entrada.', 'Review the consequence and confirm entry.')
    }
    if (secretEventNumber(p.survey?.secretEvent) === 8) return p.survey?.sleeper
      ? t('Confira a Tensão e confirme a chegada à sala.', 'Review Tension and confirm entry to the room.')
      : t('Escolha se a companhia acorda a pessoa ou a deixa dormir.', 'Choose whether the company wakes the sleeper or lets them rest.')
    if (p.tensionWear) return t('Confira a Fadiga registrada antes de rolar o encontro.', 'Review the recorded Fatigue before rolling the encounter.')
    const dungeonStep = dungeonRoll(state, p)
    if (dungeonStep?.key === 'overview') {
      const table = p.survey?.overviewTable ?? 'T31'
      return p.survey?.repopulate
        ? t('Role d10 na ', 'Roll d10 on ') + table + t(' para conferir os habitantes desta visita.', ' for inhabitants on this visit.')
        : t('Role d10 na ', 'Roll d10 on ') + table + t(' para definir a entrada, o tamanho, os habitantes e o perigo.', ' to determine the entrance, size, inhabitants, and danger.')
    }
    if (dungeonStep?.key === 'face') return t('Role d10 na tabela de salas deste local para descobrir a próxima sala e suas passagens.',
      'Roll d10 on this location’s room table to discover the next room and its passages.')
    if (dungeonStep?.key === 'size') return t('Role os dados de tamanho. Cada 1 ou 2 sai da reserva.', 'Roll the Size dice. Every 1 or 2 leaves the pool.')
    if (dungeonStep?.key === 'danger') {
      if (dungeonStep.count === 2) return t('Role d100. Só o resultado 1 revela habitantes errantes.', 'Roll d100. Only a 1 reveals wandering enemies.')
      const danger = dungeonDanger(locationFor(state, state.current), p.survey)
      const range = danger === 1 ? '1' : '1–' + danger
      return t('Role d10. Um resultado de ', 'Roll d10. A result of ') + range + t(' revela um encontro.', ' reveals an encounter.')
    }
    if (dungeonStep?.key === 'count' && p.survey?.tension) return t('Role d6 para os habitantes atraídos pelo ruído. O mínimo é três.',
      'Roll d6 for the inhabitants drawn by the noise. At least three arrive.')
    if (dungeonStep?.key === 'count') return p.survey?.known !== undefined
      ? t('Role d6 para saber quantos habitantes errantes estão na sala.', 'Roll d6 to count the wandering inhabitants in this room.')
      : t('Role d6 para contar os habitantes. Em uma sala nova, o mínimo é o número de integrantes da companhia.',
        'Roll d6 to count the inhabitants. In a new room, the minimum is the number of company members.')
    if (dungeonStep?.key === 'sewerEncounter') return t('Role d10 na T5 para descobrir quem está nos esgotos.', 'Roll a d10 on T5 to discover who is in the sewers.')
    if (dungeonStep?.key === 'warbandName') return t('Role um d', 'Roll a d') + dungeonStep.sides
      + t(' para identificar o inimigo nomeado.', ' to identify the named enemy.')
    if (dungeonStep?.key === 'secretEvent') return t('Some 2d10 na T47 para revelar o evento da sala secreta.', 'Add 2d10 on T47 to reveal the secret-room event.')
    if (dungeonStep?.key === 'eventCheck') return t('Role d6. Um resultado de 1 ou 2 indica um evento nesta sala.', 'Roll d6. A result of 1 or 2 triggers an event in this room.')
    if (dungeonStep?.key === 'event') return t('Role d100 na T46 para identificar o acontecimento.', 'Roll d100 on T46 to identify what takes place.')
    if (hasTerritorialEncounter(p) && !prompt(state)?.encounter) return p.face === undefined
      ? t('Role o tamanho do bando local.', 'Roll the size of the local warband.')
      : t('Complete o bando na tabela do território.', 'Finish the roster using the territory’s table.')
    if (hasNightEncounter(p) && !prompt(state)?.encounter) return p.face === undefined
      ? t('Role d10 na coluna Noite.', 'Roll a d10 on the Night column.')
      : t('Complete as vagas do grupo sorteado.', 'Fill the remaining places in the drawn group.')
    if (p.id === 'event' && p.target === 'wilderness' && !p.hazard && !hasMistBattle(state) && (!hasWildernessConflictBattle(state)
      || p.resolution?.ending === 'victory' && reviewsWildernessVictory(state))) {
      const event = wildernessResult(state)
      if (event?.number === 114 && !p.trialChampion)
        return t('Escolha qual integrante enfrenta o jovem Ulrok sozinho.', 'Choose who faces the young Ulrok alone.')
      if (event?.number === 112 && !p.wildernessConflict)
        return t('Recue com cautela ou derrube os totens e enfrente os Ulroks.', 'Withdraw cautiously or tear down the totems and face the Ulroks.')
      if (event?.number === 109 && !p.wolfMenaceKey) return localWolfMenace(state)
        ? t('Converse com os pastores e retome a rota.', 'Speak to the herders and resume traveling.')
        : p.check ? t('Confira a rolagem antes de registrar o rastreamento.', 'Review the roll before recording the tracking result.')
          : t('Teste Sobrevivência para seguir os rastros ou continue viagem.', 'Check Survival to follow the tracks or continue traveling.')
      if (isTreantHand(event?.number) && !p.treantHand) return t('Veja quem o Treant salvou e continue a conversa.',
        'See whom the Treant saved and continue the conversation.')
      if (event?.number === 54 && !p.wildernessConflict) return t('Escolha o duelo da liderança ou o combate do grupo contra o bando.', 'Choose the captain’s duel or fight the gang as a company.')
      if (event?.number === 70) {
        const mire = p.hungryMire
        if (!mire) return t('Sorteie quem cai no lamaçal.', 'Draw who falls into the mire.')
        if (mire.failure) return t('Role o dano dos espinhos contra quem está preso.', 'Roll thorn damage against the trapped member.')
        if (p.check) return t('Confira o teste de Força e registre a tentativa.', 'Review the Might check and record the attempt.')
        return t('Escolha quem ajuda e role Força para escapar.', 'Choose who helps and roll Might to break free.')
      }
      if (event?.number === 68) {
        if (p.animalRescue?.handling) return t('Adote o cão. Se quiser, sorteie um nome na T25.', 'Adopt the hound. You can draw a name on T25.')
        if (p.check) return t('Revise o resultado e registre o teste.', 'Review the result and record the check.')
        if (p.animalRescue?.taming) return t('Teste Sobrevivência para ganhar a confiança do cão.', 'Check Survival to earn the hound’s trust.')
        return t('Ofereça uma ração ao cão ou siga viagem.', 'Offer the hound one ration or continue traveling.')
      }
      if (event?.number === 44) {
        if (wildernessHazardSpec(state)?.victim) return t('Role o dano da mordida de quem abriu a armadilha.', 'Roll bite damage for the character who opened the trap.')
        if (p.check) return t('Revise o resultado e registre o teste.', 'Review the result and record the check.')
        if (p.animalRescue?.taming) return t('Teste Sobrevivência para conquistar o lobo.', 'Check Survival to win the wolf over.')
        if (p.animalRescue?.strength) return t('Ofereça uma ração ou deixe o lobo partir.', 'Offer a ration or let the wolf go.')
        if (p.animalRescue) return t('Teste Força para abrir a armadilha.', 'Check Might to open the trap.')
        return t('Escolha se alguém tenta libertar o lobo ou se a companhia segue viagem.', 'Choose who tries to free the wolf or continue traveling.')
      }
      if (isBloodTrail(event?.number) && !p.wildernessConflict) {
        const die = bloodTrailNeedsDie(event?.number, p.bloodTrail)
        if (die) return die === 'crows' ? t('Descubra se os corvos se aproximam.', 'Find out whether the crows approach.')
          : t('Role quantas pratas estão na bolsa.', 'Roll how much silver is in the purse.')
        if (p.check) return t('Confira o teste de Medicina e registre o tratamento.', 'Review the Medicine check and record the treatment.')
        return p.bloodTrail ? t('Use uma bandagem para testar Medicina ou siga viagem.', 'Use a bandage to check Medicine or continue traveling.')
          : event?.number === 93 ? t('Use uma bandagem e teste Medicina ou siga viagem.', 'Use a bandage and check Medicine or continue traveling.')
            : t('Siga os rastros de sangue ou continue viagem.', 'Follow the blood trail or continue traveling.')
      }
      if (event?.number === 55) return t('Aceite o pedido para sortear o acampamento ou siga viagem.', 'Accept the request to roll for the camp, or continue traveling.')
      if (event?.number === 51) return t('Escolte a criança até o assentamento aliado mais próximo ou siga viagem com a perda de Reputação indicada.',
        'Escort the child to the nearest allied settlement or continue at the stated Reputation cost.')
      if (event?.number === 30) return t('Leve o bilhete para a capital em até cinco dias ou siga viagem.', 'Take the dispatch to the capital within five days or continue traveling.')
      if (event?.number === 75 && !p.merchantRaidKey) return t('Ajude a família a recuperar os bens ou siga viagem.', 'Help the family recover their goods or continue traveling.')
      if (event?.number === 104) return p.beggarRisk === undefined
        ? t('Escolha se a companhia vai doar rações.', 'Decide whether the company will donate rations.')
        : t('Confira o resultado e conclua o encontro.', 'Review the result and finish the encounter.')
      if (event?.number === 101) return t('Venda as escamas que estiverem na carga por 20 pratas cada ou siga viagem.',
        'Sell any carried scales for 20 silver each or continue traveling.')
      if (event?.number === 103) {
        const tree = p.hollowTree
        if (!tree) return t('Escolha se alguém investiga a abertura.', 'Decide whether anyone searches the opening.')
        if (tree.face === 6) return t('Escolha quem pôs a mão no tronco para registrar a ferroada.', 'Choose who reached into the trunk to record the sting.')
        if (tree.silver !== undefined) return t('Recolha as moedas na ficha escolhida ou deixe a caixa.', 'Collect the coins on the selected sheet or leave the box.')
        return tree.face === undefined ? t('Role a busca no tronco.', 'Roll to search the trunk.')
          : t('Role quantas pratas estão na caixa.', 'Roll how much silver is in the box.')
      }
      if (event?.number === 95) return t('Pague 5 pratas ou aceite uma ocorrência a cada entrada em hexágono aberto até o fim do turno do dia.',
        'Pay 5 silver or face an incident on each open hex entered until the end of the quarter.')
      if (event?.number === 94) return !p.merchantStock
        ? t('Confira a mercadoria ou siga viagem.', 'Inspect the goods or continue traveling.')
        : merchantDice(p.merchantStock) ? t('Role d100 na T28 para revelar o pó.', 'Roll d100 on T28 to reveal the dust.')
          : t('Compre o pó por 5 pratas ou siga viagem.', 'Buy the dust for 5 silver or continue traveling.')
      if (event?.number === 57) {
        if (isRoadsideBlackMarket(state)) {
          const draw = merchantDice(p.merchantStock)?.table
          return draw ? t('Role d100 na ' + draw + '.', 'Roll d100 on ' + draw + '.')
            : t('Confira a oferta ou siga viagem.', 'Review the offer or continue traveling.')
        }
        if (!p.wildernessConflict) return t('Escolha se quer conversar, seguir viagem ou enfrentar os peregrinos.', 'Choose whether to talk, continue traveling, or fight the pilgrims.')
        if (wildernessConflictDice(state)?.step === 'risk') return t('Role d6 para saber como os peregrinos reagem.', 'Roll a d6 to see how the pilgrims react.')
      }
      if (event?.number === 62) {
        const chest = p.merchantChest
        if (!chest) return t('Escolha quem abre o baú ou siga viagem.', 'Choose who opens the chest or continue traveling.')
        if (merchantChestBite(chest)) return t('Role o dano da cobra contra quem abriu o baú.', 'Roll snake damage against whoever opened the chest.')
        if (chest.face === undefined) return t('Role d6 para revelar o conteúdo.', 'Roll d6 to reveal the contents.')
        const die = merchantChestDie(chest)
        if (die === 10) return t('Role d10 na T26 para revelar a poção.', 'Roll a d10 on T26 to reveal the potion.')
        if (die === 6) return t('Role d6 para saber quantas pratas estão no baú.', 'Roll a d6 to find the silver in the chest.')
        return t('Escolha quem leva o conteúdo ou deixe-o para trás.', 'Choose who carries the contents or leave them behind.')
      }
      if (event?.number === 56) return t('Escolha um lote para comprar ou siga viagem.', 'Choose a lot to buy or continue traveling.')
      if (event?.number === 34) return p.roadMarketQuote
        ? t('Confira o preço antes de vender o item.', 'Review the offer before selling the item.')
        : t('Compre mercadorias, venda algo da carga ou siga viagem.', 'Buy goods, sell something from your inventory, or continue traveling.')
      if (event?.number === 15 && p.wildernessSupply?.searchRoll === 6)
        return t('Escolha quem recebe o golpe e role o dano da faca.', 'Choose who takes the hit and roll knife damage.')
      if (wildernessHazardSpec(state)?.exposesSearchParty)
        return t('Revele o dano do desabamento e role Reflexos para cada integrante.', 'Reveal the collapse damage and roll Reflex for each company member.')
      if (event?.number === 15 && !p.wildernessSupply)
        return t('Vasculhe o campo de batalha ou siga viagem.', 'Search the battlefield or continue traveling.')
      if (event?.number === 18 && !p.wildernessConflict) return state.baraldakOutcome
        ? t('Retome a viagem.', 'Resume traveling.')
        : p.baraldakSeen ? t('Escolha se quer ajudar Baraldak ou seguir viagem.', 'Choose whether to help Baraldak or continue traveling.')
          : t('Aproxime-se dos gritos ou siga viagem.', 'Approach the cries or continue traveling.')
      if (event?.number === 120) return p.silentHut
        ? t('Role d6 para revelar o interior.', 'Roll a d6 to reveal what is inside.')
        : t('Entre na cabana ou siga viagem.', 'Enter the hut or continue traveling.')
      const cave = wildernessCaveChoice(state)
      if (event?.number === 80 && cave) return t('Escolha se quer acampar, explorar ou seguir viagem.', 'Choose whether to camp, explore, or continue traveling.')
      if (cave) return cave.found ? t('Escolha se quer entrar na caverna ou seguir viagem.', 'Choose whether to enter the cave or continue traveling.')
        : t('Saia da gruta e retome a rota.', 'Leave the grotto and resume the route.')
      const conflict = wildernessConflictSpec(state)
      if (conflict) {
        const dice = wildernessConflictDice(state)
        const outcome = wildernessConflictOutcome(state)
        if (dice) return dice.step === 'name' ? t('Identifique o inimigo nomeado.', 'Identify the named enemy.')
          : dice.step === 'risk' ? event?.number === 80 ? t('Descubra quem vive na caverna.', 'Find out who lives in the cave.')
            : conflict.family === 'wolves' ? t('Verifique se os lobos aparecem.', 'Check whether wolves appear.')
            : conflict.toll === 'rider' ? t('Descubra se há uma emboscada.', 'Check whether there is an ambush.')
            : t('Descubra se os caçadores voltam.', 'Check whether the hunters return.')
          : dice.step === 'search' ? t('Vasculhe o campo de batalha.', 'Search the battlefield.')
          : dice.step === 'reward' ? conflict.family === 'skeletonWarriors'
            ? t('Role d10 para saber quantas rações encontrou.', 'Roll d10 for the number of rations you found.')
            : t('Role a recompensa do encontro.', 'Roll the encounter reward.')
          : t('Role os integrantes restantes do bando.', 'Roll the remaining places in the warband.')
        const transfer = wildernessConflictTransfer(state)
        if (conflict.family === 'redDragons') return outcome === 'pass'
          ? t('Confirme a espera até o amanhecer.', 'Confirm the wait until dawn.')
          : t('Ataque os dragões ou aguarde no esconderijo.', 'Attack the dragons or wait in hiding.')
        if (outcome === 'retreat') return t('Confirme a volta pelo caminho de chegada.', 'Confirm that the company is turning back the way it came.')
        if (transfer?.amount !== undefined) return transfer.amount < 0
          ? conflict.toll === 'bridge' ? t('Pague pela travessia ou escolha lutar ou voltar.', 'Pay to cross, fight, or turn back.')
            : t('Escolha quem paga ou recuse o pedágio.', 'Choose who pays or refuse the toll.')
          : t('Escolha quem recolhe a recompensa.', 'Choose who collects the reward.')
        if (p.resolution?.ending === 'victory') return t('Registre a vitória e siga viagem.', 'Record the victory and continue traveling.')
        if (outcome === 'fight' && conflict.family === 'skeletonWarriors')
          return t('Abra o combate. Os guerreiros ganham Armadura quando ficam juntos.', 'Start combat. The warriors gain Armor when they stand together.')
        if (outcome) return t('Registre a passagem da companhia.', 'Record the company’s passage.')
        if (p.check) return t('Confira a rolagem antes de registrar o teste.', 'Review the roll before recording the check.')
        if (conflict.family === 'skeletonWarriors') return p.wildernessConflict
          ? t('Role Detecção para vasculhar os destroços.', 'Roll Detect to search the wreckage.')
          : t('Escolha entre investigar os destroços e seguir viagem.', 'Choose whether to investigate the wreckage or continue traveling.')
        if (p.wildernessConflict) return t('Faça o teste do próximo integrante.', 'Make the next member’s check.')
        return t('Escolha como a companhia reage.', 'Choose how the company reacts.')
      }
      const supply = wildernessSupplySpec(state)
      if (supply) {
        if (p.wildernessSupply?.stoneRecovery) return t('Espere os integrantes recobrarem a consciência antes de seguir.', 'Wait for the company members to regain consciousness before moving on.')
        if (p.wildernessSupply?.review) return t('Conclua o registro salvo.', 'Finish the saved result.')
        if (wildernessSupplyReview(state)) return t('Revise e aplique a consequência.', 'Review and apply the result.')
        if (wildernessSupplyDice(state).length) return t('Role os dados da consequência.', 'Roll the consequence dice.')
        if (p.check) return t('Confira a rolagem antes de registrar o teste.', 'Review the roll before recording the check.')
        if (p.wildernessSupply) return t('Faça o teste indicado.', 'Make the requested check.')
        if (supply.taste === 'water') return t('Escolha quem bebe da água ou siga viagem.', 'Choose who drinks the water or keep traveling.')
        if (supply.singleWound) return t('Veja quem precisa de tratamento.', 'See who needs treatment.')
        if (supply.winterClothes) return t('Quem estiver sem roupas de inverno testa Vontade.', 'Anyone without winter clothes makes a Will Save.')
        if (supply.feyForest === 'thicket') return t('Atravesse a mata fechada com a companhia.', 'Lead the company across the thicket.')
        if (supply.feyForest === 'embrace') return t('Prossiga pela floresta.', 'Continue through the forest.')
      }
      if (event && isGatheringEvent(event.number)) return t('Fique neste hexágono para aproveitar a próxima Jornada ou siga viagem.',
        'Stay in this hex to gather during the next Shift or continue traveling.')
      return p.faces ? t('Resolva o encontro registrado na tabela de Icemark.', 'Resolve the encounter drawn from the Icemark table.')
        : t('Role d66 para descobrir o encontro deste terreno.', 'Roll d66 to discover this terrain’s encounter.')
    }
    if (p.hazard?.directHit) return p.hazard.faces
      ? t('Confira os PV e confirme o desfecho.', 'Review HP and confirm the outcome.')
      : t('Role o dano da faca.', 'Roll knife damage.')
    if (p.hazard) return nextHazardActor(p.hazard) ? t('Role Reflexos para o próximo integrante.', 'Roll Reflex for the next member.')
      : !hazardReady(p.hazard) ? t('Role o dano uma vez para as falhas.', 'Roll damage once for failed saves.')
        : t('Confira os PV e confirme o desfecho.', 'Review HP and confirm the outcome.')
    if (needsNamedIceguard(state)) return t('Role d6 para identificar quem comanda a patrulha. Um nome já derrotado fica fora da seleção.',
      'Roll d6 to identify who commands the patrol. A defeated individual stays out of the selection.')
    if (p.recruit && 'kind' in p.recruit) return t('Resolva a conversa com Baraldak para retomar a viagem.', 'Finish speaking with Baraldak to resume traveling.')
    if (p.recruit) return t('Confira a ficha do candidato e decida se ele entra na companhia.', 'Review the candidate’s sheet and decide whether to invite them.')
    if (p.id === 'recruit') return t('Busque um candidato na taverna. Isso consome uma Jornada.', 'Search the tavern for a candidate. This spends one Shift.')
    if (willingContact(state) && hasRoomForRecruit(state)) return t('O contato está disposto a se aliar. Veja quem ele é ou encerre a conversa.', 'The contact is willing to ally. Meet them or end the conversation.')
    if (p.id === 'pickpocket') {
      if (p.pickpocketing?.review) return t('Conclua o registro salvo.', 'Finish the saved result.')
      const attempt = currentPickpocketAttempt(state)
      if (attempt) return arrestResult(attempt)
        ? t('Escolha se paga o suborno ou aceita a detenção.', 'Choose whether to pay the bribe or accept detention.')
        : t('Confira a consequência da tentativa antes de registrar.', 'Review the attempt’s consequence before recording it.')
      if (p.luckReroll) return t('Conclua o registro da Sorte.', 'Finish recording Luck.')
      if (p.check) return checkPassed(p.check) === false
        ? t('Se tiver Sorte, rerrole um dado ou role a consequência.', 'If you have Luck, reroll one die or roll the consequence.')
        : t('Role a consequência do teste.', 'Roll the outcome of the check.')
      const attempts = p.pickpocketing?.attempts ?? []
      const latest = attempts.at(-1)
      return attempts.length === 3 || latest && pickpocketEnds(latest)
        ? t('Encerre a Jornada.', 'End the Shift.')
        : t('Role Acuidade para a próxima tentativa ou encerre a Jornada após registrar o resultado.',
          'Roll Finesse for the next attempt or end the Shift after recording the result.')
    }
    if (p.id === 'recoverChild' || p.id === 'recoverPriest') return p.luckReroll ? t('Conclua o registro da Sorte.', 'Finish recording Luck.')
      : p.check || p.childWithoutAid ? t('Confira o desfecho e confirme para seguir viagem.', 'Review the result and confirm before leaving.')
        : t('Escolha quem vai prestar socorro e role Medicina.', 'Choose who gives first aid and roll Medicine.')
    if (p.id === 'hunt') {
      if (!p.check) return t('Role Sobrevivência para procurar caça. A busca leva seis horas.', 'Roll Survival to look for game. Searching takes six hours.')
      if (p.check.d20 === 20 && !p.game) return t('Escolha a caça que a companhia encontrou.', 'Choose the game the company found.')
      if (p.resolution?.ending === 'victory') return t('Escolha rações ou materiais e quem vai carregar a coleta.', 'Choose rations or materials and who will carry the harvest.')
    }
    if ((p.id === 'cursedOffer' || p.id === 'cursedBattle' || p.id === 'mountainBountyBattle' || p.id === 'fallenWarriorBattle' || p.id === 'ulrokRescueBattle') && procedureDice(state, p)) return t(...prompt(state)!.detail!)
    if ((p.id === 'infestationBattle' || p.id === 'dungeonContractBattle' || p.id === 'justiceBattle' || p.id === 'iceTrollBattle' || p.id === 'wolfBattle' || p.id === 'stonesBattle' || p.id === 'caravanBattle' || p.id === 'graveyardBattle') && procedureDice(state, p)) return t(...prompt(state)!.detail!)
    if (p.id === 'wagonBattle' && procedureDice(state, p)) return t('Role os dados da composição do bando.', 'Roll the dice for the group’s composition.')
    if (p.id === 'wagonOffer' && !p.target) return t(...guidance.wagonOffer.steps[0]!)
    if (p.id === 'dungeonContractSpoils' && activeMission(state)?.kind === 'frostRatPurge' && procedureDice(state, p))
      return t('Role d6 por rato abatido. Em 1–3 sobra uma cauda. Em 4–6 sobra uma pele.', 'Roll a d6 per rat. On 1–3 find a tail. On 4–6 find a pelt.')
    if (p.id === 'iceMawBattle' && procedureDice(state, p)) return t(...prompt(state)!.detail!)
    if (p.id === 'purgeBattle' && procedureDice(state, p)) return p.face === undefined
      ? t('Role d6 para revelar as feras da montanha.', 'Roll d6 to reveal the mountain beasts.')
      : t('Role um d10 por vaga de Fauce de Gelo ainda em aberto.', 'Roll a d10 for each remaining Ice Maw slot.')
    if (p.chamberRolls && procedureDice(state, p)) return t('Role um d10 para cada defensor ainda sem identificação.', 'Roll one d10 for each unidentified defender.')
    if (p.id === 'countdown') return t('A duração do clima está sendo verificada automaticamente.', 'Weather duration is checked automatically.')
    if (procedureDice(state, p) && p.face === undefined && !p.faces) return t('Role os dados do procedimento e confira o resultado.', 'Roll the procedure dice and check the result.')
    if (preview(state)) return t('Confira a consequência e confirme quando estiver pronto.', 'Review the consequence and confirm when ready.')
    if (closingCombat) return t('Escolha o desfecho do combate e revise a consequência.', 'Choose the combat outcome and review the consequence.')
    if (p.spellCast) return t('Confira a rolagem, os alvos e o custo. Confirme a conjuração no tabuleiro.', 'Review the roll, targets, and cost. Confirm the cast on the board.')
    if (p.attack) {
      if (p.attack.damage || !attackHits(p.attack)) return t('Confira os efeitos e confirme o ataque.', 'Review the effects and confirm the attack.')
      if (attackCritical(p.attack)) return t('Escolha o benefício do crítico e role o dano.', 'Choose the critical benefit and roll damage.')
      return t('O ataque acertou. Role o dano e confira a Armadura do alvo.', 'The attack hit. Roll damage and check the target’s Armor.')
    }
    const opposition = p.opposition?.turn
    if (opposition?.reaction !== undefined) return t('Faça a ação concedida pelo crítico e indique quando terminou.',
      'Take the action granted by the critical save, then indicate when done.')
    if (opposition?.incoming) return opposition.incoming.roll
      ? t('Confira os dados, a Armadura e o efeito nos recursos antes de registrar a defesa.',
        'Review the dice, Armor, and effect on resources before recording the defense.')
      : t('Role Reflexos ou escolha Defesa se a ficha tiver uma arma compatível. Confira o efeito antes de aplicar.',
        'Roll Reflex or choose Defense if the sheet has an eligible weapon. Review the effect before applying it.')
    if (namedMountainLeaderFled(state)) return t('Registre a fuga do líder. A companhia poderá enfrentá-lo novamente.',
      'Record the leader’s escape. The company can face him again.')
    if (p.opposition?.routed) return t('Se deixar os inimigos partir, registre a vitória.',
      'If you let the enemies go, record the victory.')
    if (opposition) return t('Siga a próxima ação ou teste de Moral no painel do turno dos inimigos.',
      'Follow the next action or Morale check in the enemy-turn panel.')
    if (p.tactical) return t('Mova os heróis e resolva suas ações. Quando terminarem, passe para o turno dos inimigos.',
      'Move the heroes and resolve their actions. When they are done, move to the enemy turn.')
    if (p.id === 'artifactBattle') return t('Escolha Iniciar combate e abra o tabuleiro com a composição registrada.',
      'Choose Start combat and open the board with the recorded lineup.')
    const situation = prompt(state)
    if (situation?.dungeonEvent) return t('Resolva o evento apresentado. Use a ficha e as ferramentas da Mesa e registre a consequência.',
      'Resolve the event shown. Use the sheet and table tools, then record the outcome.')
    const objective = situation?.objective
    if (objective) return t(objective.step[0], objective.step[1])
    if (procedureOutcome(state, p)) return t('Escolha a reação da companhia e registre o desfecho.', 'Choose how the party reacts and record the outcome.')
    if (p.id === 'free') return t('Descreva a ação, indique o tempo e revise a consequência.', 'Describe the action, enter the time, and review the consequence.')
  }
  if (!id) return t('Escolha uma ação disponível para ver como resolvê-la.', 'Choose an available action to see how to resolve it.')
  if (id === 'mission' && state.party.length) return t('Procure uma missão no assentamento ou viaje para explorar por conta própria.',
    'Ask for work at the settlement or travel to explore on your own.')
  if (state.travelCheck?.warned) return t('Resolva a ocorrência disparada neste hexágono.', 'Resolve the incident triggered in this hex.')
  if (id === 'travel' && state.travel?.warnedShift) return t('Retome a rota com o movimento restante da Jornada.', 'Resume the route with the remaining movement for this Shift.')
  if (id === 'checkTravel') return t('Abra a verificação de complicações da Jornada.', 'Open the Shift’s complication check.')
  return t(...guidance[id].steps[0]!)
}

export function ContextGuide({ state, id, closingCombat, inline = false }: { state: SoloState; id?: ProcedureId; closingCombat: boolean; inline?: boolean }) {
  const t = useT()
  const english = useLanguage() === 'en'
  const localize = (value: Text) => t(...value)
  if (!id) return <p>{nextStep(state, id, t)}</p>
  const mission = activeMission(state)
  const floorPlan = state.inside && (id === 'explore' || id === 'leave') && locationFor(state, state.current)?.dungeon?.special
  const sacred = id === 'escortArrival' && mission?.kind === 'escort' && mission.sacred
  const night = hasNightEncounter(state.pending)
  const territorial = hasTerritorialEncounter(state.pending)
  const fogBattle = hasMistBattle(state)
  const fogWeather = state.pending?.trackMist === true
  const wilderness = state.pending?.id === 'event' && state.pending.target === 'wilderness'
  const outdoorEvent = wilderness ? wildernessResult(state) : undefined
  const recruit = state.pending?.recruit
  const rescueOffer = recruit && 'kind' in recruit
  const gathering = outdoorEvent && isGatheringEvent(outdoorEvent.number) ? wildernessGatheringEvents[outdoorEvent.number] : undefined
  const conflict = wildernessConflictSpec(state)
  const thieves = state.pending?.id === 'settlementEvent' && settlementEventAt(state)?.id === 'thieves'
  const robbery = chamberRobbery(state)
  const siege = state.pending?.settlementSkirmish?.cause === 'siege'
    || state.pending?.id === 'settlementEvent' && settlementEventAt(state)?.id === 'siege'
  const copy = rescueOffer ? { ...guidance.contact, steps: [
    ['Se Baraldak puder entrar na companhia, o convite é gratuito e a ficha conserva seus PV após o combate.',
      'If Baraldak can join the company, the invitation is free and the sheet keeps his post-combat HP.'],
  ] as Text[] } : outdoorEvent?.number === 68 ? { ...guidance.event, steps: [
    ['Ofereça uma ração e teste Sobrevivência com dificuldade reduzida em 2.', 'Offer a ration and make a Survival Check at difficulty reduced by 2.'],
    ['Em êxito, adote o cão. A T25 pode sugerir um nome.', 'On success, adopt the hound. T25 can suggest a name.'],
  ] as Text[] } : outdoorEvent?.number === 62 ? { ...guidance.event, steps: [
    ['Escolha quem abre o baú ou siga viagem. A abertura usa d6.', 'Choose who opens the chest or continue traveling. Opening uses a d6.'],
    ['Se houver uma mordida, resolva o dano e o veneno antes de recolher o conteúdo.', 'If there is a bite, resolve its damage and venom before collecting the contents.'],
  ] as Text[] } : outdoorEvent?.number === 57 ? { ...guidance.event, steps: [
    ['Use Influência para negociar. Um êxito abre o sortimento da T20.', 'Use Influence to negotiate. A success opens the T20 selection.'],
    ['Em fracasso, role d6. Em 1–3, os peregrinos atacam.', 'On failure, roll a d6. On 1–3, the pilgrims attack.'],
    ['Uma dívida vencida transforma a oferta do mercado em um encontro com cobradores.', 'An overdue debt turns a black-market offer into an encounter with collectors.'],
  ] as Text[] } : outdoorEvent?.number === 56 ? { ...guidance.event, steps: [
    ['Escolha quem paga e carrega o lote. Os anões vendem provisões e ferramentas.', 'Choose who pays for and carries the lot. The dwarves sell supplies and tools.'],
    ['A primeira compra dá à companhia a hospitalidade dos mercadores. As compras seguintes usam o mesmo sortimento.',
      'The first purchase earns the company the merchants’ hospitality. Further purchases use the same selection.'],
  ] as Text[] } : outdoorEvent?.number === 75 ? { ...guidance.event, steps: [
    ['Aceite ajudar para sortear a distância e a direção do acampamento. A família segue com a companhia.',
      'Agree to help to roll for the distance and direction of the camp. The family follows the company.'],
    ['Vença o bando no acampamento para devolver os bens. A família oferece 2d6 pratas.',
      'Defeat the bandits in camp to return the goods. The family offers 2d6 silver.'],
  ] as Text[] } : outdoorEvent?.number === 114 ? { ...guidance.event, steps: [
    ['Escolha uma ficha da companhia para o duelo. Só essa pessoa e o jovem Ulrok entram no tabuleiro.',
      'Choose a company sheet for the duel. Only that character and the young Ulrok enter the board.'],
    ['O duelo acaba quando um dos dois chega a 0 PV. A vitória rende +2 de Reputação e passagem pelo território Ulrok.',
      'The duel ends when either fighter reaches 0 HP. Victory earns +2 Reputation and passage through Ulrok territory.'],
  ] as Text[] } : outdoorEvent?.number === 112 ? { ...guidance.event, steps: [
    ['Recue com cautela para passar despercebido ou derrube os totens.', 'Withdraw cautiously to go unnoticed or tear down the totems.'],
    ['Se derrubar os totens, enfrente o bando dos Ulroks. A vitória rende +2 de Reputação.',
      'If you tear down the totems, face the Ulrok warband. Victory earns +2 Reputation.'],
  ] as Text[] } : outdoorEvent?.number === 109 ? { ...guidance.event, steps: [
    ['Teste Sobrevivência. Em êxito, a Mesa aponta a montanha mais próxima.', 'Check Survival. On success, the table identifies the nearest mountain.'],
    ['Vença a matilha nessa montanha e volte ao hexágono dos pastores para receber 15 pratas.',
      'Defeat the pack on that mountain and return to the herders’ hex to collect 15 silver.'],
  ] as Text[] } : outdoorEvent?.number === 94 ? { ...guidance.event, steps: [
    ['Sorteie o tipo de pó na T28 e confira a oferta. Cada oferta custa 5 pratas.',
      'Draw the dust type on T28 and review the offer. Each offer costs 5 silver.'],
  ] as Text[] } : outdoorEvent?.number === 93 ? { ...guidance.event, steps: [
    ['Gaste uma bandagem para testar Medicina ou siga viagem.', 'Use one bandage to make a Medicine Check or continue traveling.'],
    ['Em êxito, a pessoa ferida oferece um amuleto que ajuda em Furtividade.', 'On success, the wounded traveler offers a charm that helps with Sneak.'],
  ] as Text[] } : isBloodTrail(outdoorEvent?.number) && !conflict ? { ...guidance.event, steps: [
    ['Siga os rastros para encontrar o viajante ou continue viagem.', 'Follow the tracks to find the traveler or continue traveling.'],
    ['Use uma bandagem da companhia para testar Medicina.', 'Use one of the company’s bandages to make a Medicine check.'],
  ] as Text[] } : outdoorEvent?.number === 44 ? { ...guidance.event, steps: [
    ['Teste Força para abrir a armadilha. Em caso de falha, quem fez o teste sofre d3 de dano da mordida.',
      'Check Might to open the trap. On a failure, the character making the check takes d3 bite damage.'],
    ['Se libertar o lobo, deixe-o partir ou ofereça uma ração e teste Sobrevivência com +3 na dificuldade.',
      'If you free the wolf, let it go or offer a ration and check Survival at +3 difficulty.'],
    ['Em caso de êxito em Sobrevivência, o lobo entra na companhia e age no fim do turno aliado.',
      'On a successful Survival check, the wolf joins the company and acts at the end of its turn.'],
  ] as Text[] } : outdoorEvent?.number === 18 ? { ...guidance.event, steps: state.pending?.baraldakSeen ? [
    ['Intervenha para ajudar Baraldak ou siga viagem.', 'Intervene to help Baraldak or continue traveling.'],
    ['Baraldak luta ao lado da companhia. Os lobos agem antes dos heróis.', 'Baraldak fights alongside the company. The wolves act before the heroes.'],
  ] as Text[] : [['Aproxime-se para investigar de onde vêm os gritos ou siga viagem.',
    'Approach to investigate the cries or continue traveling.']] as Text[] } : siege ? { ...guidance.settlementSkirmish,
    why: ['A muralha norte foi atacada.', 'The north wall is under attack.'] as Text,
    steps: [
      ['Forme o bando de seis atacantes pelo Bestiário de Icemark.', 'Draw the group of six attackers from the Icemark Bestiary.'],
      ['Três guerreiros aliados agem ao fim do turno da companhia. Os confrontos entre criaturas são resolvidos sem rolagens.',
        'Three allied warriors act at the end of the company’s turn. Clashes between creatures resolve without rolls.'],
      ['A vitória rende +2 de Reputação e d10 pratas.', 'Victory earns +2 Reputation and d10 silver.'],
    ] as Text[] } : thieves ? { ...guidance.settlementEvent, steps: [
    ['Registre as moedas de prata levadas. As outras moedas ficam nas fichas.', 'Record the silver coins stolen. Other coins stay on the sheets.'],
    ['Procure o bando na câmara final dos esgotos da cidade indicada.', 'Find the gang in the final sewer chamber of the indicated city.'],
  ] as Text[] } : robbery ? { ...guidance[id], steps: [
    ['Posicione a companhia e enfrente o chefe e os capangas.', 'Place the company and face the chief and the thugs.'],
    ['Ao confirmar a vitória, cada ficha recebe de volta a prata que perdeu.', 'On confirming victory, each sheet gets back the silver it lost.'],
  ] as Text[] } : fogBattle ? { ...guidance.event, steps: [
    ['A Névoa impõe Desvantagem em testes de perícia. A Guarda do Gelo e os Sangues da Névoa são imunes.',
      'Mist imposes Hinder on Skill Checks. Iceguard and Mistbloods are immune.'],
    ['Os Sangues da Névoa regeneram 1 PV por turno e sofrem metade do dano após a Armadura. Armas consagradas causam dano integral e o bônus contra mortos-vivos.',
      'Mistbloods regenerate 1 HP per turn and take half damage after Armor. Consecrated weapons deal full damage and their bonus against Undead.'],
  ] as Text[] } : territorial ? { ...guidance.event, steps: territorialPatrolHere(state) ? [
    ['Os sobreviventes recuperaram PV e condições. Prepare o reencontro no tabuleiro.', 'The survivors recovered HP and cleared their conditions. Set up the rematch on the board.'],
  ] as Text[] : [
    ['Role d6. O número de adversários é pelo menos igual ao de integrantes da companhia.', 'Roll d6. The number of foes is at least the number of party members.'],
    ['Complete o bando pelo Bestiário de Icemark e resolva o combate no tabuleiro.', 'Fill the roster using the Icemark Bestiary and resolve combat on the board.'],
  ] as Text[] } : night ? { ...guidance.event, steps: [
    ['Role d10 na coluna Noite da T2. N vale o número de integrantes em condições de viajar, com mínimo de três.',
      'Roll a d10 on T2’s Night column. N is the number of traveling company members, with a minimum of three.'],
    ['Complete o grupo e resolva o encontro no tabuleiro.', 'Finish composing the group and resolve the encounter on the board.'],
  ] as Text[] } : conflict ? { ...guidance.event, steps: conflict.family === 'skeletonWarriors' ? [
    ['Para investigar os destroços, escolha um integrante e role Detecção.', 'To investigate the wreckage, choose a company member and roll Detect.'],
    ['Em êxito, role d10 para determinar quantas rações a companhia encontrou.', 'On success, roll d10 to determine how many rations the company found.'],
    ['Se o teste falhar ao entardecer ou à noite, um Guerreiro Esqueleto por integrante ataca a companhia.',
      'If the check fails in the evening or at night, one Skeleton Warrior per company member attacks.'],
  ] as Text[] : [conflict.description] }
    : gathering ? { ...guidance.event, steps: [gathering.hint] } : wilderness ? { ...guidance.event, steps: [
    ['Leia o d66 como dezena e unidade e consulte a coluna do terreno atual.', 'Read the d66 as tens and units and look up the current terrain column.'],
    ['Resolva o encontro. A Mesa guarda o resultado e as decisões no Diário.', 'Resolve the encounter. The table keeps the result and decisions in the Journal.'],
  ] as Text[] } : sacred ? { ...guidance.escortArrival,
    why: ['Os sacerdotes chegaram à cidade da cerimônia.', 'The priests reached the city where the ceremony is to be held.'] as Text,
    steps: [['Confirme a entrega se a relíquia chegou em segurança. Se ela foi perdida, declare a missão fracassada.',
      'Confirm delivery if the relic arrived safely. If it was lost, declare the mission failed.']] as Text[],
  } : state.pending?.survey?.secretRoom ? { ...guidance[id], steps: [
    ['Na primeira entrada, verifique encontros contra o Perigo como nas salas comuns.', 'On first entry, check encounters against Danger as in ordinary rooms.'],
    ['Sem encontro, some 2d10 na T47. Ao vasculhar, use a T50. A sala secreta conserva o tamanho da masmorra.', 'Without an encounter, add 2d10 on T47. Search using T50. A secret room preserves dungeon Size.'],
  ] as Text[] } : id === 'roomSearch' && state.pending?.roomSearch?.special ? { ...guidance[id], steps: [
    ['Teste Detecção. Em êxito, role d100 na T29 e escolha quem recolhe o tesouro.', 'Make a Detect Check. On success, roll d100 on T29 and choose who collects the treasure.'],
    ['A busca custa uma Cena. Uma falha avança a Tensão.', 'Searching takes one Scene. Failure increases Tension.'],
  ] as Text[] } : id === 'roomSearch' && inSecretRoom(state) ? { ...guidance[id], steps: [
    ['Faça um teste de Detecção. Em êxito, some 2d10 na T50 e siga o resultado.', 'Make a Detect Check. On success, add 2d10 on T50 and follow the result.'],
    ['A busca custa uma Cena. Uma falha avança a Tensão.', 'Searching takes one Scene. Failure increases Tension.'],
  ] as Text[] } : state.pending?.survey || floorPlan ? { ...guidance[id], steps: [
    ['Role d10 para revelar a sala nova. A planta registra as saídas pela tabela do sítio.', 'Roll d10 to reveal a new room. The floor plan records exits from the site table.'],
    ['Retire 1 e 2 dos dados de tamanho. Quando a reserva se esgotar, a câmara guardada fica disponível.', 'Remove 1 and 2 from the Size dice. When the pool runs out, the guarded chamber becomes available.'],
    ['Em sala já visitada, role d100 para errantes. Uma ameaça já registrada retoma do ponto salvo. Ao recuar, volte pelo caminho por onde passou.', 'In a visited room, roll d100 for wanderers. A previously recorded threat resumes from the saved state. If you withdraw, go back the way you came.'],
  ] as Text[] } : id === 'hunt' && mission?.kind === 'provisions' ? { ...guidance.hunt, steps: [
    ['Equipe um arco no caçador e role Sobrevivência para procurar a presa.', 'Equip the hunter with a bow and roll Survival to find prey.'],
    ['Abata a caça e escolha carne na coleta. Leve 20 peças de volta à Guarda.', 'Bring down the game and choose meat at harvest. Take 20 pieces back to the guardhouse.'],
  ] as Text[] } : id === 'success' && state.icemarkReputation ? { ...guidance.success,
    why: procedureContext(id, state),
  } : id === 'artifactBattle' && state.pending?.chamberRolls
    ? { ...guidance.artifactBattle, steps: [
      ['Role um d10 para cada acompanhante. Se o Chefe Ulrok ou a Sanguessuga Alfa aparecer outra vez, rerrole aquela vaga.',
        'Roll one d10 per defender. If the Ulrok Chieftain or the Nightleech Alpha appears again, reroll that slot.'] as Text,
      ...guidance.artifactBattle.steps,
    ] } : id === 'rest' && expeditionCamp(state)?.waitMinutes === 0 ? { ...guidance.rest,
      why: procedureContext(id, state), next: ['Depois de acampar, volte à Guarda.', 'After camping, return to the guardhouse.'] as Text,
    } : guidance[id]
  const code = state.travelCheck?.code
  const complication = id === 'event' && code !== undefined && !wilderness && !night && !fogBattle && !territorial
  const encounter = state.pending && prompt(state)?.encounter
  const travel = id === 'travel' || id === 'checkTravel'
  const table = id === 'checkTravel' || complication ? complications : id === 'contact' && !rescueOffer ? npcReaction : undefined
  const topicId = travel ? 'viajar' : id === 'explore' ? 'investigar' : undefined
  const topic = (english ? englishPlayerGuide : playerGuide).flatMap(category => category.topics).find(topic => topic.id === topicId)
  const core = english ? englishCoreRules : coreRules
  const checks = Boolean(encounter) || id === 'contact' || id === 'free' || id === 'event' || id === 'explore' || id === 'hunt'
  const recommendation = nextStep(state, id, t, closingCombat)
  const source = rescueOffer ? 'Icemark · T16 #18 · pp. 277–278' : siege ? 'Icemark · p. 447 (T12) / Vagabond · pp. 12–15, 192'
    : thieves || robbery ? 'Icemark · p. 446 (T12) / Vagabond · pp. 12–15'
    : fogBattle ? 'Icemark · pp. 95, 119, 321, 379' + (outdoorEvent ? ' / T16 · p. ' + outdoorEvent.page : '')
    : outdoorEvent?.number === 75 ? 'Icemark · T16 #75 · p. 298'
    : outdoorEvent?.number === 95 || state.travelCheck?.warned ? 'Icemark · T16 #95 · p. 304 / Viagem · p. 119'
    : outdoorEvent?.number === 94 ? 'Icemark · T16 #94 · p. 304 / T28 · p. 469'
    : outdoorEvent?.number === 70 ? 'Icemark · T16 #70 · pp. 296–297'
    : outdoorEvent?.number === 68 ? 'Icemark · T16 #68 · pp. 295–296 / T25 · p. 467'
    : outdoorEvent?.number === 62 ? 'Icemark · T16 #62 · pp. 293–294 / T26 · pp. 467–468'
    : outdoorEvent?.number === 57 ? 'Icemark · T16 #57 · pp. 291–292 / T20 · pp. 460–461'
    : territorial ? 'Icemark · pp. 119, 160 / Vagabond · p. 18'
    : fogWeather ? 'Icemark · p. 95 / Vagabond · p. 18' : night ? 'Icemark · T2 · pp. 426–427 / Vagabond · p. 18' : wilderness ? 'Icemark · T16 · ' + (outdoorEvent ? 'p. ' + outdoorEvent.page : 'pp. 456–457') + ' / Vagabond · p. 18'
    : id === 'rest' && expeditionCamp(state)?.waitMinutes === 0 ? 'Icemark · pp. 94, 231 / Vagabond · p. 10'
    : id === 'roomSearch' && state.pending?.roomSearch?.special ? 'Icemark · pp. 174–175 e T29 / Vagabond · pp. 7–8'
    : id === 'roomSearch' && inSecretRoom(state) ? 'Icemark · p. 175 e T50 / Vagabond · pp. 7–8'
    : isSecretTrap(state.pending?.survey?.secretEvent) ? 'Icemark · T47 (10), T48 / Vagabond · pp. 16–17'
    : state.pending?.survey?.secretRoom ? 'Icemark · pp. 170, 174 e T47'
    : complication ? 'Vagabond · p. 18'
    : id === 'contact' ? 'Vagabond · p. 12 / Icemark · pp. 428–434'
      : state.pending?.survey && id !== 'dungeonTension' && state.current ? 'Icemark · pp. 169–176 / ' + specialRoomSource(state.current, dungeonDiscovery(locationFor(state))) : sacred ? 'Icemark · p. 250' : procedures[id].source
  return <div className="solo-guide-content">
    {!inline && <div className="solo-next"><h4>{t('O que fazer agora', 'What to do now')}</h4><p>{recommendation}</p>
      {state.pending && id !== 'hunt' && preview(state) && <p className="quiet">{t(...copy.next)}</p>}
    </div>}
    <div className="solo-guide-topic"><h3>{rescueOffer ? t('Baraldak após o resgate', 'Baraldak after the rescue') : fogBattle || fogWeather ? t('Névoa de Icemark', 'Icemark Mist') : night ? t('Encontro noturno', 'Night encounter') : wilderness ? t('Encontro nas terras selvagens', 'Wilderness encounter') : complication ? t('Complicação da viagem', 'Travel complication') : sacred ? t('Entrega da relíquia', 'Relic delivery') : localize(procedures[id].label)}</h3><small>{source}</small></div>
    {!state.pending && <p>{t(...copy.why)}</p>}
    <details className="solo-guide-details" open={inline || !state.pending || undefined}>
      <summary>{t('Como resolver', 'How to resolve')}</summary>
      <ol>{copy.steps.map((step, index) => <li key={index}>{t(...step)}</li>)}</ol>
    </details>
    {travel && <div>
      <h4>{t('Ritmo de viagem', 'Travel pace')}</h4>
      <table className="solo-guide-table"><thead><tr><th>{t('Ritmo', 'Pace')}</th><th>{t('Distância', 'Distance')}</th><th>{t('Complicação', 'Complication')}</th></tr></thead>
        <tbody>{Object.values(paces).map(({ label, multiplier, count, keep }) =>
          <tr key={multiplier}><td>{localize(label)}</td><td>×{multiplier}</td><td>{count}d6 · {localize(keep)}</td></tr>)}</tbody></table>
    </div>}
    {topic && <details className="solo-guide-details">
      <summary>{topic.title} · {t('pp.', 'pp.')} {topic.pages.join(', ')}</summary>
      {topic.paragraphs.slice(0, 3).map((part, i) => <p key={i}>
        {distanceText(typeof part === 'string' ? part : part.text, english)}</p>)}
    </details>}
    {id === 'rest' && <p>{core[2]?.text}</p>}
    {complication && code >= 13 && <p>{t(
      'Confirme para destacar a área afetada no mapa. A Mesa verifica a duração a cada Jornada. Um 1 no Cd6 reduz para Cd4. Um 1 no Cd4 encerra o efeito.',
      'Confirm to highlight the affected area on the map. The table checks the duration each Shift. A 1 on Cd6 reduces it to Cd4. A 1 on Cd4 ends the effect.')}</p>}
    {checks && <div>
      <details className="solo-guide-details"><summary>{t('Regras dos testes', 'Check rules')} · Vagabond pp. 5, 7–8</summary>
        <p>{core[0]?.text}</p><p>{core[1]?.text}</p>
      </details>
      {encounter && <details className="solo-guide-details"><summary>{t('Conduzir o confronto', 'Run the encounter')} · Vagabond pp. 12–15</summary>
          <p>{t('Use os ataques e resistências da Ficha e as ações da criatura.', 'Use the Sheet’s attacks and saves and the creature’s actions.')}</p>
          <p>{core[3]?.text}</p>
          {gmRules.filter(rule => rule.id === 'encontro-reacao' || rule.id === 'conduzir-inimigos')
            .flatMap(rule => rule.paragraphs).map((part, i) => <p key={i}>{t(...part)}</p>)}
        </details>}
    </div>}
    {table && <details className="solo-guide-details"><summary>{t(...table.title)} · p. {table.page}</summary>
      <table className="solo-guide-table"><tbody>{table.rows.map(row => <tr key={row.first}>
        <th scope="row">{row.first === row.last ? row.first : row.last === Infinity ? row.first + '+' : row.first + '–' + row.last}</th>
        <td>{t(...row.result)}</td>
      </tr>)}</tbody></table>
    </details>}
    {id === 'enter' && mission && <small>{t('Somente a entrada e os espaços já revelados aparecem no mapa.', 'Only the entrance and revealed spaces appear on the map.')}</small>}
  </div>
}

