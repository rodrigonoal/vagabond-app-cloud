import { towerSource } from './icemark-towers'

export type Text = readonly [pt: string, en: string]

export const catalogVersion = 'solo-1'
const ice = 'Icemark v1.4'
const vagabond = 'Vagabond'
export const procedures = {
  settle: { label: ['Gerar assentamento inicial', 'Generate starting settlement'], source: ice + ' · pp. 88–90, 120–122', dice: true },
  surveySettlement: { label: ['Conhecer o assentamento', 'Discover the settlement'], source: ice + ' · pp. 104, 120–122', dice: true },
  pickpocket: { label: ['Furtar na Praça Pública', 'Pick pockets in the Public Plaza'], source: ice + ' · pp. 130–131 / Vagabond · p. 21', dice: false },
  treatBleeding: { label: ['Tratar Sangramento', 'Treat Bleeding'], source: ice + ' · p. 96 / Vagabond · p. 21', dice: false },
  settlementEvent: { label: ['Ver chegada ao assentamento', 'Check the settlement arrival'], source: ice + ' · pp. 104, 444–447 (T12)', dice: true },
  stonesVisit: { label: ['Entrar nas Pedras Desgastadas', 'Enter the Weathered Stones'], source: ice + ' · pp. 103, 105, 447–448 (T13)', dice: false },
  fountainVisit: { label: ['Entrar na Fonte', 'Enter the Fountain'], source: ice + ' · pp. 103, 105, 447–448 (T13)', dice: false },
  fountainLeave: { label: ['Sair da Fonte', 'Leave the Fountain'], source: ice + ' · pp. 103, 105', dice: false },
  towerVisit: { label: ['Entrar na Torre', 'Enter the Tower'], source: towerSource, dice: false },
  towerLeave: { label: ['Sair da Torre', 'Leave the Tower'], source: towerSource, dice: false },
  settlementSkirmish: { label: ['Enfrentar os bandidos', 'Fight the bandits'], source: ice + ' · pp. 324–327, 446 (T12)', dice: true },
  settlementMerchant: { label: ['Consultar o alquimista', 'Visit the alchemist'], source: ice + ' · pp. 445, 447, 460–461, 467–469', dice: true },
  repayMarketDebt: { label: ['Quitar dívida do mercado clandestino', 'Repay the black-market debt'], source: ice + ' · p. 461', dice: false },
  settlementBail: { label: ['Pagar pela soltura', 'Pay for release'], source: ice + ' · p. 446 (T12)', dice: false },
  waitDetention: { label: ['Aguardar soltura', 'Wait for release'], source: ice + ' · p. 131', dice: false },
  mission: { label: ['Obter uma missão', 'Get a mission'], source: ice + ' · pp. 228–263', dice: true },
  woodcut: { label: ['Cortar madeira', 'Cut wood'], source: ice + ' · pp. 106, 112–113, 245', dice: false },
  mine: { label: ['Minerar', 'Mine'], source: ice + ' · pp. 106, 110–111, 316–317', dice: false },
  redDragonTrail: { label: ['Seguir rastros dos dragões', 'Follow the dragon tracks'], source: ice + ' · pp. 245–246', dice: false },
  redDragonBattle: { label: ['Enfrentar os dragões vermelhos', 'Face the red dragons'], source: ice + ' · pp. 245–246, 336 / Vagabond · p. 139', dice: false },
  fugitiveOffer: { label: ['Localizar o fugitivo', 'Locate the fugitive'], source: ice + ' · p. 246', dice: true },
  fugitiveSearch: { label: ['Procurar o fugitivo', 'Search for the fugitive'], source: ice + ' · pp. 246–247', dice: true },
  lostPetOffer: { label: ['Identificar o animal perdido', 'Identify the missing pet'], source: ice + ' · p. 249', dice: true },
  mediationOpening: { label: ['Abrir a negociação', 'Open negotiations'], source: ice + ' · pp. 253–254', dice: true },
  mediationDispute: { label: ['Resolver a disputa', 'Resolve the dispute'], source: ice + ' · p. 254', dice: false },
  xry: { label: ['Jogar Xry na taverna', 'Play Xry at the tavern'], source: ice + ' · pp. 129–130, 257', dice: true },
  rimehornBattle: { label: ['Caçar o rebanho de Rimehorns', 'Hunt the Rimehorn herd'], source: ice + ' · pp. 259, 389', dice: false },
  rimehornSpoils: { label: ['Recolher despojos dos Rimehorns', 'Collect Rimehorn trophies'], source: ice + ' · p. 389', dice: true },
  rimehornTrail: { label: ['Seguir rastros de outro rebanho', 'Track another herd'], source: ice + ' · p. 259', dice: false },
  iceMawOffer: { label: ['Escolher a planície do ataque', 'Choose the plains for the attack'], source: ice + ' · p. 258', dice: false },
  iceMawBattle: { label: ['Enfrentar as Fauces de Gelo', 'Fight the Ice Maws'], source: ice + ' · pp. 258 e 369–370', dice: true },
  weaponsPickup: { label: ['Receber o saco de armas', 'Take the sack of weapons'], source: ice + ' · p. 256', dice: false },
  relicPickup: { label: ['Receber a relíquia proibida', 'Take the forbidden relic'], source: ice + ' · pp. 254–255', dice: false },
  relicDeposit: { label: ['Deixar a relíquia no altar', 'Leave the relic at the altar'], source: ice + ' · p. 255', dice: false },
  ulrokRescueBattle: { label: ['Enfrentar os Ulroks', 'Confront the Ulroks'], source: ice + ' · pp. 255–256, 417–419', dice: true },
  ulrokSpoils: { label: ['Recolher despojos dos Ulroks', 'Collect Ulrok spoils'], source: ice + ' · pp. 256, 419', dice: true },
  fallenMountainOffer: { label: ['Escolher a montanha distante', 'Choose the distant mountain'], source: ice + ' · p. 255', dice: false },
  fallenWarriorBattle: { label: ['Enfrentar o líder dos trolls do gelo', 'Confront the Ice Troll leader'], source: ice + ' · pp. 255, 374–377', dice: true },
  fallenWarriorRecover: { label: ['Recolher o corpo do guerreiro', 'Recover the warrior’s body'], source: ice + ' · p. 255', dice: false },
  cursedOffer: { label: ['Localizar a perturbação', 'Locate the disturbance'], source: ice + ' · pp. 251–252', dice: true },
  cursedBattle: { label: ['Investigar o lugar amaldiçoado', 'Investigate the cursed site'], source: ice + ' · pp. 251–252', dice: true },
  mountainBountyBattle: { label: ['Enfrentar o bandido procurado', 'Confront the wanted bandit'], source: ice + ' · pp. 253, 326–327', dice: true },
  wagonOffer: { label: ['Marcar a busca pela carroça', 'Mark the wagon search'], source: ice + ' · pp. 261–262', dice: false },
  wagonSearch: { label: ['Procurar a carroça', 'Search for the wagon'], source: ice + ' · pp. 261–262', dice: true },
  wagonBattle: { label: ['Enfrentar quem cerca a carroça', 'Face the enemies at the wagon'], source: ice + ' · p. 262', dice: true },
  wagonRecovery: { label: ['Recuperar a carroça', 'Recover the wagon'], source: ice + ' · p. 262', dice: false },
  caravanOffer: { label: ['Localizar a caravana', 'Locate the caravan'], source: ice + ' · pp. 248–249', dice: true },
  caravanBattle: { label: ['Enfrentar o bando na caravana', 'Confront the warband at the caravan'], source: ice + ' · pp. 248–249, 320', dice: true },
  caravanRecovery: { label: ['Recolher a carga da caravana', 'Recover the caravan cargo'], source: ice + ' · p. 249', dice: false },
  fugitiveBattle: { label: ['Enfrentar o fugitivo e o bando', 'Face the fugitive and the gang'], source: ice + ' · pp. 246–247, 324–327', dice: false },
  missingInquiry: { label: ['Investigar o desaparecimento', 'Investigate the disappearance'], source: ice + ' · p. 247', dice: false },
  missingReport: { label: ['Descobrir o que aconteceu', 'Find out what happened'], source: ice + ' · p. 247', dice: true },
  guardhouse: { label: ['Consultar missões na Casa da Guarda', 'Ask at the guardhouse'], source: ice + ' · pp. 228–230', dice: true },
  dragonBattle: { label: ['Enfrentar os dragões negros', 'Face the black dragons'], source: ice + ' · pp. 263, 339 / Vagabond · pp. 12–14, 139', dice: false },
  dragonClaim: { label: ['Receber recompensa pelos dragões', 'Claim the dragon reward'], source: ice + ' · pp. 228–229, 263', dice: false },
  recoveryOffer: { label: ['Identificar o bando da cabana', 'Identify the gang at the hut'], source: ice + ' · pp. 229, 231–232', dice: true },
  recoveryBattle: { label: ['Enfrentar o bando na cabana', 'Confront the gang at the hut'], source: ice + ' · p. 232 / Vagabond · pp. 13–16', dice: false },
  infestationOffer: { label: ['Sortear a região ocupada', 'Roll for the occupied region'], source: ice + ' · pp. 229, 234', dice: true },
  infestationBattle: { label: ['Enfrentar o bando na região ocupada', 'Confront the warband in the occupied region'], source: ice + ' · pp. 234, 320, 324–418 / Vagabond · pp. 13–16', dice: true },
  dungeonContractBattle: { label: ['Enfrentar o líder na câmara final', 'Face the leader in the final chamber'], source: ice + ' · pp. 174, 235–241, 320 / Vagabond · pp. 13–16', dice: true },
  dungeonContractSpoils: { label: ['Recolher despojos', 'Collect spoils'], source: ice + ' · pp. 327, 377, 387, 395, 399, 403, 420', dice: true },
  releasePrisoners: { label: ['Libertar os prisioneiros', 'Free the prisoners'], source: ice + ' · pp. 235–236', dice: false },
  recoverPlunder: { label: ['Recolher o saque', 'Collect the plunder'], source: ice + ' · p. 261', dice: false },
  recoverPriest: { label: ['Socorrer o sacerdote', 'Aid the priest'], source: ice + ' · pp. 260–261 / Vagabond · pp. 7–8', dice: false },
  recoverChild: { label: ['Socorrer a criança', 'Aid the child'], source: ice + ' · p. 236 / Vagabond · pp. 7–8', dice: false },
  cavernOccupants: { label: ['Identificar os ocupantes da caverna', 'Identify the cavern occupants'], source: ice + ' · pp. 241–242', dice: true },
  palaceOccupants: { label: ['Identificar os ocupantes do palácio', 'Identify the palace occupants'], source: ice + ' · pp. 240–241', dice: true },
  relicAssailants: { label: ['Identificar o bando nas ruínas', 'Identify the gang in the ruins'], source: ice + ' · pp. 236–237', dice: true },
  recoverRelic: { label: ['Recolher a relíquia', 'Recover the relic'], source: ice + ' · pp. 236–237', dice: false },
  secureBandit: { label: ['Levar o bandido procurado', 'Take the wanted bandit'], source: ice + ' · pp. 238, 325–327', dice: false },
  justiceOffer: { label: ['Identificar o alvo da Guarda', 'Identify the guardhouse’s target'], source: ice + ' · pp. 239–240', dice: true },
  justiceBattle: { label: ['Enfrentar o bando na cabana', 'Face the gang at the hut'], source: ice + ' · pp. 239–240, 324–325 / Vagabond · pp. 13–16', dice: true },
  trollMountainOffer: { label: ['Escolher a montanha', 'Choose the mountain'], source: ice + ' · p. 240', dice: false },
  corruptedOffer: { label: ['Localizar as feras corrompidas', 'Locate the corrupted beasts'], source: ice + ' · pp. 259–260', dice: true },
  corruptedBattle: { label: ['Enfrentar as feras corrompidas', 'Face the corrupted beasts'], source: ice + ' · pp. 259–260, 334, 353, 420', dice: true },
  corruptedSpoils: { label: ['Recolher despojos da matilha', 'Collect the pack’s spoils'], source: ice + ' · pp. 260, 334, 353, 420', dice: true },
  wolfBattle: { label: ['Enfrentar a matilha', 'Confront the wolf pack'], source: ice + ' · pp. 242, 420 / Vagabond · pp. 13–16', dice: true },
  wolfSpoils: { label: ['Recolher despojos dos lobos', 'Collect the wolves’ spoils'], source: ice + ' · pp. 242, 420', dice: true },
  stonesBattle: { label: ['Enfrentar os mortos-vivos', 'Face the Undead'], source: ice + ' · pp. 244, 320, 405–409 / Vagabond · pp. 13–16', dice: true },
  stonesSpoils: { label: ['Recolher despojos das Pedras', 'Collect spoils at the Stones'], source: ice + ' · p. 409 e T29', dice: true },
  enterTunnel: { label: ['Entrar nos túneis', 'Enter the tunnels'], source: ice + ' · pp. 192–196, 244–245', dice: false },
  tunnelTravel: { label: ['Avançar pelo túnel', 'Advance through the tunnel'], source: ice + ' · pp. 195–196, T15 / Vagabond · pp. 17–18', dice: false },
  tunnelCamp: { label: ['Acampar no túnel', 'Camp in the tunnel'], source: ice + ' · p. 196, T51 / Vagabond · pp. 8, 10–11', dice: false },
  turnTunnel: { label: ['Voltar pelo túnel', 'Turn back through the tunnel'], source: ice + ' · p. 196', dice: false },
  exitTunnel: { label: ['Emergir pelo portão', 'Emerge at the gate'], source: ice + ' · pp. 195–196, 245', dice: false },
  loseTunnel: { label: ['Registrar perda da expedição', 'Record the lost expedition'], source: 'Vagabond · pp. 8, 10 / ' + ice + ' · pp. 195–196', dice: false },
  iceTrollBattle: { label: ['Enfrentar os trolls do gelo', 'Confront the Ice Trolls'], source: ice + ' · pp. 240, 374–377 / Vagabond · pp. 13–16', dice: true },
  iceTrollSpoils: { label: ['Recolher despojos dos trolls', 'Collect the trolls’ spoils'], source: ice + ' · pp. 240, 377', dice: true },
  purgeBattle: { label: ['Enfrentar as feras na montanha', 'Confront the beasts on the mountain'], source: ice + ' · pp. 233–234, 320, 370 / Vagabond · pp. 13–16', dice: true },
  recoveryLoot: { label: ['Recolher o objeto roubado', 'Collect the stolen item'], source: ice + ' · p. 232', dice: false },
  expeditionOffer: { label: ['Sortear região da missão', 'Roll for the mission region'], source: ice + ' · pp. 228–231', dice: true },
  waitCamp: { label: ['Aguardar o anoitecer', 'Wait for nightfall'], source: ice + ' · pp. 94, 231 / ' + vagabond + ' · p. 10', dice: false },
  herdCare: { label: ['Conferir o rebanho', 'Check the herd'], source: ice + ' · p. 243 / Vagabond · pp. 5, 68', dice: false },
  herdArrival: { label: ['Entregar o rebanho', 'Deliver the herd'], source: ice + ' · p. 243', dice: false },
  herbOffer: { label: ['Localizar a área de coleta', 'Locate the foraging area'], source: ice + ' · pp. 243–244', dice: false },
  graveyardWait: { label: ['Aguardar o anoitecer no assentamento', 'Wait for evening in the settlement'], source: ice + ' · p. 250', dice: false },
  graveyardBattle: { label: ['Investigar o cemitério', 'Investigate the graveyard'], source: ice + ' · pp. 250, 405–409', dice: true },
  escortArrival: { label: ['Registrar chegada da pessoa escoltada', 'Record the escorted traveler’s arrival'], source: ice + ' · p. 231', dice: false },
  dispatch: { label: ['Aceitar entrega na Casa da Guarda', 'Take a delivery at the guardhouse'], source: ice + ' · pp. 228–229, 232–233', dice: true },
  dispatchAmbush: { label: ['Verificar interceptação da encomenda', 'Check for interception'], source: ice + ' · pp. 232–233', dice: true },
  audience: { label: ['Pedir audiência com o governante', 'Request an audience with the ruler'], source: ice + ' · pp. 130, 264–265', dice: false },
  epicAudience: { label: ['Pedir audiência com o soberano', 'Request an audience with the sovereign'], source: ice + ' · pp. 130, 266–267', dice: false },
  dungeonRest: { label: ['Descansar na masmorra', 'Rest in the dungeon'], source: ice + ' · pp. 167, 175–176 / Vagabond · pp. 8, 10', dice: false },
  dungeonCamp: { label: ['Acampar na masmorra', 'Camp in the dungeon'], source: ice + ' · pp. 167, 175–176 / Vagabond · pp. 8, 10', dice: false },
  lockpick: { label: ['Abrir fechadura com gazua', 'Pick the lock'], source: ice + ' · pp. 171–172 / Vagabond · pp. 8, 10, 16, 70', dice: false },
  roomSearch: { label: ['Vasculhar sala', 'Search the room'], source: ice + ' · pp. 174–175, T49 / Vagabond · pp. 7–8', dice: false },
  fieldObjective: { label: ['Investigar o objetivo da missão', 'Investigate the mission objective'], source: vagabond + ' · pp. 7–8, 17', dice: false },
  dungeonTension: { label: ['Encontro de Tensão', 'Tension encounter'], source: ice + ' · pp. 168–169 / Vagabond · pp. 12–16', dice: false },
  artifactBattle: { label: ['Investigar a câmara guardada', 'Investigate the guarded chamber'], source: ice + ' · pp. 176–189 / Vagabond · pp. 13–16', dice: false },
  borderBattle: { label: ['Enfrentar a patrulha da fronteira', 'Face the border patrol'], source: ice + ' · pp. 264–265 / Vagabond · pp. 13–16', dice: false },
  prepare: { label: ['Preparar a jornada', 'Prepare for travel'], source: ice + ' · pp. 94–99', dice: false },
  travel: { label: ['Viajar', 'Travel'], source: 'Vagabond · pp. 17–18 / Icemark v1.4 · pp. 94–99', dice: false },
  countdown: { label: ['Verificar duração do clima', 'Check weather duration'], source: vagabond + ' · pp. 5, 18', dice: true },
  checkTravel: { label: ['Verificar complicações da viagem', 'Check travel complications'], source: vagabond + ' · pp. 17–18', dice: true },
  event: { label: ['Resolver evento', 'Resolve an event'], source: ice + ' · pp. 272–317, T12–T16', dice: true },
  recruit: { label: ['Recrutar na taverna', 'Recruit at the tavern'], source: ice + ' · pp. 64, 83, 121, 131–132, T21–T23 / Vagabond · p. 193', dice: false },
  contact: { label: ['Encontrar um NPC', 'Meet an NPC'], source: ice + ' · T4, pp. 428–434', dice: true },
  enter: { label: ['Entrar no local', 'Enter the site'], source: ice + ' · pp. 103–105, 166–176, T31–T45', dice: false },
  explore: { label: ['Explorar uma sala', 'Explore a room'], source: ice + ' · pp. 166–176, T46–T50', dice: true },
  leave: { label: ['Sair do local', 'Leave the site'], source: ice + ' · p. 176', dice: false },
  success: { label: ['Entregar a missão', 'Turn in the mission'], source: ice + ' · pp. 84, 130, 228–229, 264–267', dice: false },
  failure: { label: ['Declarar missão fracassada', 'Declare mission failed'], source: ice + ' · pp. 228–229', dice: false },
  abandon: { label: ['Abandonar missão', 'Abandon mission'], source: ice + ' · pp. 228–229', dice: false },
  hunt: { label: ['Caçar', 'Hunt'], source: vagabond + ' · p. 19 / Icemark v1.4 · p. 109', dice: false },
  forage: { label: ['Coletar recursos', 'Forage'], source: vagabond + ' · p. 19 / Icemark v1.4 · pp. 106–108, T17', dice: false },
  breather: { label: ['Fazer uma Pausa', 'Take a Breather'], source: vagabond + ' · pp. 10–11', dice: false },
  rest: { label: ['Descansar uma Jornada', 'Rest for one Shift'], source: vagabond + ' · pp. 10–11', dice: false },
  free: { label: ['Ação livre', 'Free action'], source: vagabond + ' · pp. 5, 7–8, 10', dice: false },
} as const satisfies Record<string, { label: Text; source: string; dice: boolean }>
export type ProcedureId = keyof typeof procedures

export const encounterSource = ice + ' · T2, T3, T5, pp. 426–435'

export const settlements = [
  { name: ['Ponte da Bruma', 'Mistbridge'], feature: ['Um posto de travessia recebe viajantes e publica pedidos de ajuda.', 'A crossing station shelters travelers and posts requests for help.'] },
  { name: ['Sino de Chumbo', 'Leadbell'], feature: ['A praça do mercado reúne guias e pessoas que procuram companhia.', 'The market square draws guides and people seeking company.'] },
  { name: ['Vigília do Sal', 'Saltwatch'], feature: ['A casa de guarda mantém avisos sobre as rotas da região.', 'The guardhouse keeps notices about local routes.'] },
] as const satisfies readonly { name: Text; feature: Text }[]

export const assignments = [
  { title: ['Sinal para a travessia', 'A Signal for the Crossing'], destination: ['Trilha da Lanterna', 'Lantern Trail'],
    objective: ['Recupere a lanterna de sinalização no local indicado e entregue-a ao contato no assentamento.', 'Recover the signal lantern at the indicated site and deliver it to the contact at the settlement.'],
    discovery: {
      detail: ['A lanterna de sinalização está pendurada num gancho acima de pedras soltas. O vidro está intacto.',
        'The signal lantern hangs from a hook above loose stones. Its glass is intact.'],
      step: ['Decida como alcançar o gancho. Registre a lanterna recuperada quando ela estiver com a companhia.',
        'Decide how to reach the hook. Record the lantern as recovered once the company has it.'],
      success: ['Recuperamos a lanterna', 'We recovered the lantern'], challenge: 'lantern',
    }, reward: 10 },
  { title: ['Medidas para a comporta', 'Measurements for the Sluice'], destination: ['Caminho da Comporta', 'Sluice Path'],
    objective: ['Registre as marcas de nível no local indicado e leve a medição de volta ao contato.', 'Record the waterline marks at the indicated site and bring the measurements back to the contact.'],
    discovery: {
      detail: ['Três riscos na parede indicam os níveis da água. O risco mais baixo está coberto de lodo, mas há espaço para examiná-lo da parte seca do piso.',
        'Three marks on the wall indicate water levels. Silt covers the lowest mark, but it can be examined from the dry floor.'],
      step: ['Examine o risco coberto, compare as três marcas e registre as medições para o contratante.',
        'Examine the covered mark, compare all three, and record the measurements for the contact.'],
      success: ['Registramos as medidas', 'We recorded the measurements'], challenge: 'sluice',
    }, reward: 15 },
  { title: ['O mensageiro da ponte', 'The Bridge Courier'], destination: ['Rota do Mensageiro', 'Courier Route'],
    objective: ['Encontre o mensageiro no local indicado e acompanhe-o até o contato no assentamento.', 'Find the courier at the indicated site and escort them back to the contact at the settlement.'],
    discovery: {
      detail: ['O mensageiro está abrigado atrás de um trecho instável. Ele tem a bolsa de despachos e quer saber por onde vocês entraram.',
        'The courier is sheltering beyond an unstable stretch. He has the dispatch bag and asks which way you came in.'],
      step: ['Converse com o mensageiro e combine a saída. A escolta termina quando ele voltar com a companhia ao contratante.',
        'Speak with the courier and agree on a way out. The escort ends when he returns to the contact with the company.'],
      success: ['O mensageiro veio com a companhia', 'The courier joined the company'], challenge: 'courier',
    }, reward: 20 },
] as const satisfies readonly { title: Text; destination: Text; objective: Text; reward: number
  discovery: { detail: Text; step: Text; success: Text; challenge: 'lantern' | 'sluice' | 'courier' } }[]

export const roadEvents = [
  { title: ['Pegadas na margem', 'Tracks on the Bank'], detail: ['As marcas se dividem perto da água. Escolha um caminho ou use Sobrevivência para confirmar a rota. Em falha, volte ao local anterior.', 'Tracks split by the water. Choose a way through or use Survival to confirm the route. On failure, return to the previous location.'] },
  { title: ['Uma passagem disputada', 'A Contested Crossing'], detail: ['Um grupo já ocupa a passagem. Decida se conversa, espera, evita ou enfrenta o grupo.', 'A group already occupies the crossing. Choose to talk, wait, avoid them, or fight.'] },
  { title: ['Marco soterrado', 'A Buried Waymark'], detail: ['A chuva expôs parte de um marco antigo. Decida o que a companhia investiga ou deixe o lugar para trás.', 'Rain exposed part of an old waymark. Choose what to investigate or leave it behind.'] },
] as const satisfies readonly { title: Text; detail: Text }[]

export const townEvents = [
  { title: ['Aviso da guarda', 'Watch Notice'], detail: ['A guarda procura quem tenha visto luzes na estrada. Decida se oferece informação, faz perguntas ou segue viagem.', 'The watch asks who has seen lights on the road. Decide whether to share information, ask questions, or move on.'] },
  { title: ['Carga extraviada', 'Misplaced Cargo'], detail: ['Dois carregadores discordam sobre para onde levar uma caixa. Teste Influência se a companhia tentar mediar a conversa.', 'Two porters disagree about where a crate belongs. Use an Influence Check if the company tries to mediate.'] },
  { title: ['Recado atrasado', 'Late Message'], detail: ['Um aviso chegou depois da partida de seu destinatário. Decida se a companhia procura quem possa encaminhá-lo.', 'A notice arrived after its recipient left. Decide whether the company looks for someone who can forward it.'] },
] as const satisfies readonly { title: Text; detail: Text }[]

export const siteEvents = [
  { title: ['A entrada cedeu', 'The Entrance Shifted'], detail: ['Pedras se soltaram junto à entrada. Use a Ficha para decidir como examinar a passagem ou procure outro acesso.', 'Stones slipped at the entrance. Use the Sheet to decide how to inspect it or look for another way in.'] },
  { title: ['Passagem recente', 'Recent Passage'], detail: ['Cinzas ainda mornas cercam a entrada. Decida se observa o lugar ou deixa um aviso.', 'Warm ashes surround the entrance. Decide whether to watch the site or leave a warning.'] },
  { title: ['Fenda iluminada', 'Lit Crevice'], detail: ['Um reflexo marca uma fenda próxima. Se a companhia a investigar em segurança, registre o que fez.', 'A reflection marks a nearby crevice. If the company investigates it safely, record what they did.'] },
] as const satisfies readonly { title: Text; detail: Text }[]

export const contacts = [
  ['Uma mensageira que conhece os caminhos da região se aproxima.', 'A messenger who knows the region’s routes approaches.'],
  ['Um guarda acompanha a chegada da companhia.', 'A guard watches the company arrive.'],
  ['Um barqueiro está terminando de amarrar a embarcação.', 'A ferryman is finishing tying up the boat.'],
] as const satisfies readonly Text[]

export const sites = [
  { name: ['Reservatório das Agulhas', 'Needle Reservoir'], rooms: [['Rampa fissurada', 'Cracked Ramp'], ['Câmara das válvulas', 'Valve Chamber'], ['Mirante submerso', 'Submerged Overlook']] },
  { name: ['Arquivo das Correntes', 'Chain Archive'], rooms: [['Entrada de serviço', 'Service Entrance'], ['Galeria de correntes', 'Chain Gallery'], ['Arquivo interno', 'Inner Archive']] },
  { name: ['Pilar do Eco', 'Echo Pillar'], rooms: [['Escada de pedra', 'Stone Stair'], ['Poço dos ecos', 'Echo Well'], ['Nicho lacrado', 'Sealed Alcove']] },
] as const satisfies readonly { name: Text; rooms: readonly Text[] }[]

export const roomSituations = [
  ['Uma passagem estreita separa duas superfícies instáveis. Informe como a companhia atravessa.', 'A narrow passage divides two unstable surfaces. Decide how the company crosses it.'],
  ['Um som no escuro denuncia movimento. Decida se observa, negocia, se retira ou combate.', 'A sound in the dark reveals movement. Choose to observe, negotiate, withdraw, or fight.'],
  ['Há vestígios recentes no chão. Decida o que investigar e registre o que encontrou.', 'There are fresh traces on the floor. Choose what to investigate and record what you found.'],
] as const satisfies readonly Text[]

export const encounterProfiles = ['goblin', 'spider-giant', 'wolf'] as const
export const pick = <T>(entries: readonly T[], face: number): T => entries[(face - 1) % entries.length]!

