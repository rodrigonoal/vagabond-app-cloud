import { lazy, Suspense, useEffect, useId, useRef, useState } from 'react'
import { Backpack, Bed, BookOpen, ChevronRight, CloudSun, Compass, Dices, Eye, Footprints, MessageCircle, PencilLine, Skull, Store, Swords, Undo2 } from 'lucide-react'
import useMediaQuery from '@mui/material/useMediaQuery'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import type { GmCondition, GmHero } from '@vagabond/domain/gm-table'
import { gmRuleTables } from '@vagabond/rulebook/gm-rule-tables'
import { gmRules } from '@vagabond/rulebook/gm-rules'
import { formatTravelDistance } from '@vagabond/domain/distance'
import { gmCreatureById } from '@vagabond/rulebook/gm-creatures'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { skills } from '@vagabond/rulebook/character-rules'
import { englishSkillDescriptions } from '@vagabond/rulebook/locale'
import { CreatureReference } from '../sheet/CreatureReference'
import { ForageProcedure, ForageSetup, HerbOffer } from './ForageProcedure'
import { GatheringToolShop, WoodcutProcedure } from './WoodcutProcedure'
import { RedDragonTrail, RedTracksSearch } from './RedDragonTrail'
import { MediationProcedure, RelicProcedure } from './DiplomacyProcedure'
import { XryProcedure } from './XryProcedure'
import { altarRelicCount, ulrokHunterSetup, ulrokOrdinaryLootAt, ulrokReturnHindered } from './engine'
import { MissingPersonReport } from './MissingPersonReport'
import { shatteredMonolith } from './cursed-site'
import { rollCaravanSurvey } from './caravan'
import { wagonRoad } from './frostcrown'
import { rollCorruptedSurvey } from './icemark-hunts'
import { FugitiveProcedure, FugitiveRelocation, FugitiveSurrender } from './FugitiveProcedure'
import { escortingTraveler, escortTravelSpeed, fugitiveGangFled, fugitiveSurrenderReady, fugitiveTarget, namedMountainLeaderFled, sacredArrivalTitle, rimehornTrailChoices, trollOfferMountains, wagonFoesHindered } from './engine'
import { woodQuota } from './woodcutting'
import { shakenInForest } from './engine'
import { TunnelNotice, TunnelProcedure, TunnelSetup } from './TunnelProcedure'
import { forageMissionAt, isTunnelProcedure, tunnelClearanceCombat, tunnelClearanceVictory } from './engine'
import { beastSize } from '../sheet/BeastReference'
import { DungeonMap, Scene } from './Scene'
import { displayName, useLanguage, useT } from '../sheet/language'
import { encounterSource, procedures } from './catalog'
import type { ProcedureId, Text } from './catalog'
import { LuckReroll } from './LuckReroll'
import { RoomSearchProcedure } from './RoomSearchProcedure'
import type { FinishRoomSearch } from './RoomSearchProcedure'
import type { RerollLuck } from './LuckReroll'
import { activeMission, available, canPickpocket, consecratedWeaponsFor, dueHerdCare, escortingHerd, dungeonClearanceCombat, dungeonClearanceVictory, dueWeather, dungeonBacktrackTitle, dungeonDanger, dungeonRoll, encounterEndings, huntingTerrain, isEncounterEnding, isContractBattle, isDungeonMission, isSlayingBattle, infestationVictory, locationFor, outcomeLabels, outcomes, patrolNeedsTravel, preview, procedureDice, procedureDieSides, procedureOutcome, slayingVictory, retreatDestinations, usesDungeonBacktrack, usesNativeTrollCombat,
  currentGuardhouseVersion, currentMissionGoal, expeditionCamp, hasRoomForRecruit, huntGame, investigationFoe, needsNamedIceguard, willingContact, forecastIcemarkShift, geographicRoute, missionTitle, prompt, routeDestinations, shiftMinutes, stormAffectsRoute, travelDistance, templeAltarAt, wantedBanditFled, wantedBattleTitle, warBattleTitle } from './engine'
import type { Command, EncounterEnding, Outcome, SoloState } from './engine'
import { isConsecratableWeapon } from './hero-attack'
import type { AttackSelection, WeaponOption } from './hero-attack'
import { CampaignSidebar, MissionBrief } from './CampaignPanels'
import { RegionalMap, routeTo } from './CampaignMap'
import { CheckDice } from './CheckDice'
import { RecruitOffer } from './RecruitOffer'
import type { AcceptRecruit } from './RecruitOffer'
import { checkPassed, checkTotal } from './checks'
import type { CheckRoll } from './checks'
import { iceMawPlains, icemarkLegUnits, icemarkLocationHex, ordinaryDungeonType } from './icemark-world'
import { icemarkDistance, icemarkHexLabel } from './icemark-geometry'
import { rollSettlement } from './icemark-settlements'
import { gameIn, harvestYield, huntTerrainNames, isHuntingBow, isWildGame, meatQuota, wildGame } from './hunting'
import type { Harvest, HarvestKind, HuntTerrain, MeatDelivery, MeatShare, WildGame } from './hunting'
import { dragonProfile, dragonTreasure, rollDragonSpoils } from './dragon-occupation'
import { icemarkChamber, rollPercentile } from './icemark-missions'
import { DungeonTrapProcedure } from './DungeonTrapProcedure'
import { isSecretTrap } from './icemark-traps'
import { secretEventNumber } from './icemark-secret-events'
import { DungeonPassages, LockpickProcedure, PhysicalDungeonDice, surveyLabel, surveyResults } from './DungeonPassages'
import { ContextGuide, nextStep, procedureContext } from './Guidance'
import { complicationResult, paces } from './travel'
import type { Pace } from './travel'
import { breatherUsed, failedDungeonCamp, innPrices, innTotal, isDungeonRest } from './journey'
import { BreatherProcedure } from './BreatherProcedure'
import type { ConfirmBreather } from './BreatherProcedure'
import type { InnPurchase, InnService, JourneyEffect } from './journey'
import { coin } from '@vagabond/domain/choices'
import { PickpocketProcedure, PickpocketSetup } from './PickpocketProcedure'
import type { ConfirmPickpocket } from './PickpocketProcedure'
import { ChildAid } from './ChildAid'
import { WoundCareProcedure, WoundCareSetup } from './WoundCare'
import type { BeginWoundCare } from './WoundCare'
import { canFight } from './opposition'
import { sewerKin, sewerTollSilver } from './icemark-sewers'
import { sewerBattle, sewerDecision, sewerVictory } from './engine'
import { HazardPreparation, HazardProcedure } from './HazardProcedure'
import type { ConfirmHazard } from './HazardProcedure'

import type { Character } from '@vagabond/domain/character'
import type { CastingResources } from '@vagabond/domain/spell-calculator'
import type { CastDraft } from './spell-cast'

export type HeroLink = { id: string; name: string; rewardReceipts?: string[]; combatReceipts?: string[]; usesDestiny?: boolean; currency?: number; speed: number | null; level: number; hp: number | null; maxHp: number | null;
  fatigue: number; mana: number | null; luck: number | null; meat?: number; wood?: number; lumberAxe?: boolean; sickle?: boolean; survivalTrained?: boolean; detect?: number | null; mightTest?: number | null; survival?: number | null; influence?: number | null; leadership?: number | null; sneak?: number | null; finesse?: number | null; medicine?: number | null
  woundSupplies?: { bandage: number; leaf: number }
  breather?: { hp: number; nextHp: number }; rations?: number; lockpicks?: number
  tunnelLight?: boolean
  casting?: { sheet: Character; resources: CastingResources; focus?: string }
  weapons?: WeaponOption[]; small?: boolean; skirmisher?: boolean; restrained?: boolean; steadyAim?: boolean; naturalHazardFavor?: boolean; poisonSaveFavor?: boolean;
  treadsLightly?: boolean; climb?: boolean; swim?: boolean; rushBlockedByLoad?: boolean; ignoresFatigueForRush?: boolean;
  armor?: number; conditions?: Text[]; ancestry?: string; heroClass?: string; saves?: GmHero['saves']; conditionIds?: GmCondition[] }
type Send = (command: Command) => Promise<boolean>
export type JourneyActions = {
  journeyPreview: (lodging: boolean, share: boolean, firstMeal?: string) => JourneyEffect[] | undefined
  confirmJourney: (lodging: boolean, share: boolean, firstMeal?: string, inn?: InnPurchase) => Promise<boolean>
  confirmHarvest: (hero: string, kind: HarvestKind, quantity?: number) => Promise<boolean>
}
export type HeroAttackActions = {
  startAttack: (selection: AttackSelection) => Promise<boolean>
  finishAttack: (key: string, acted: boolean, sunlight?: boolean) => Promise<boolean>
  startCast: (selection: CastDraft) => Promise<boolean>
  finishCast: (key: string) => Promise<boolean>
}
export type SaveTactical = (command: Extract<Command, { type: 'tactical' }>, effect?: import('./opposition').CombatEffect) => Promise<boolean>
const SoloTactics = lazy(() => import('./SoloTactics'))
const distanceTable = gmRuleTables.find(table => table.id === 'distancia-npc')!
const reactionTable = gmRuleTables.find(table => table.id === 'reacao')!
const encounterRules = gmRules.find(rule => rule.id === 'encontro-reacao')!

const ordinaryDungeonEntrances: Record<NonNullable<ReturnType<typeof ordinaryDungeonType>>, Text> = {
  sewer: ['Descer aos esgotos', 'Enter the sewers'],
  cavern: ['Há uma entrada de caverna neste hexágono.', 'There is a cavern entrance in this hex.'],
  palace: ['Há uma entrada de palácio neste hexágono.', 'There is a palace entrance in this hex.'],
  ruin: ['Há uma entrada para as ruínas neste hexágono.', 'There is a ruin entrance in this hex.'],
  temple: ['Há uma entrada de templo neste hexágono.', 'There is a temple entrance in this hex.'],
}

const actionHints: Partial<Record<ProcedureId, Text>> = {
  missingInquiry: ['Passe 24 horas buscando informações na cidade.', 'Spend 24 hours gathering information in the city.'],
  fugitiveSearch: ['Revele se o fugitivo tenta escapar ou está escondido.', 'Find out whether the fugitive tries to escape or is hiding.'],
  mediationOpening: ['Identifique a autoridade e inicie a conversa.', 'Identify the official and begin the conversation.'],
  mediationDispute: ['Escolha os termos e tente chegar a um acordo.', 'Choose the terms and try to reach an agreement.'],
  xry: ['Role os dados contra um adversário na taverna.', 'Roll against an opponent at the tavern.'],
  weaponsPickup: ['Escolha quem leva o saco de armas ao templo.', 'Choose who carries the sack to the temple.'],
  relicPickup: ['Escolha quem leva a relíquia ao templo.', 'Choose who carries the relic to the temple.'],
  relicDeposit: ['Retire a relíquia da carga e deixe-a no altar.', 'Remove the relic from the pack and leave it at the altar.'],
  ulrokRescueBattle: ['Resgate o caçador e enfrente o bando.', 'Rescue the hunter and confront the warband.'],
  ulrokSpoils: ['Role os despojos dos Ulroks comuns abatidos.', 'Roll spoils for defeated ordinary Ulroks.'],
  fallenWarriorBattle: ['Derrote o líder nomeado e seu bando.', 'Defeat the named leader and the warband.'],
  fallenWarriorRecover: ['Recolha o corpo para o sepultamento na origem.', 'Recover the body for burial at the settlement of origin.'],
  cursedBattle: ['Investigue a perturbação e enfrente os inimigos no local.', 'Investigate the disturbance and confront the enemies at the site.'],
  mountainBountyBattle: ['Elimine o procurado e derrote seu bando.', 'Eliminate the wanted bandit and defeat the gang.'],
  wagonSearch: ['Descobrir o que aconteceu com o cocheiro e a cerveja.', 'Find out what happened to the wagoner and ale.'],
  wagonBattle: ['Libere a carroça e a carga de cerveja.', 'Secure the wagon and its ale cargo.'],
  wagonRecovery: ['Prepare a carroça para voltar ao assentamento de origem.', 'Prepare the wagon to return to the settlement of origin.'],
  caravanBattle: ['Recupere a carga e verifique os trabalhadores.', 'Recover the cargo and check for workers.'],
  caravanRecovery: ['Leve a carga e os sobreviventes de volta ao mercador.', 'Bring the cargo and survivors back to the merchant.'],
  fugitiveBattle: ['Derrube o bando e preserve a vida do chefe.', 'Defeat the gang and keep the chief alive.'],
  redDragonTrail: ['Descobrir a direção e a distância do bando.', 'Find the group’s direction and distance.'],
  redDragonBattle: ['Enfrentar o bando no hexágono indicado pela trilha.', 'Face the group in the hex indicated by the trail.'],
  woodcut: ['Teste Sobrevivência com um machado de lenhador na carga.', 'Make a Survival Check with a carried Lumber Axe.'],
  settle: ['Descobrir onde começa a jornada.', 'Discover where the journey begins.'],
  pickpocket: ['Uma Jornada e até três testes de Acuidade.', 'One Shift and up to three Finesse checks.'],
  treatBleeding: ['Usar Medicina e bandagem ou Folha de Chama Doce.', 'Use Medicine and a bandage or a Sweetflame Leaf.'],
  waitDetention: ['Passar o tempo até a soltura de um integrante.', 'Wait until a member is released.'],
  surveySettlement: ['Descobrir os estabelecimentos e quais serviços estão disponíveis.', 'Discover the establishments and available services.'],
  travel: ['Escolher trecho e ritmo.', 'Choose the leg and pace.'],
  prepare: ['Conferir as provisões.', 'Check the supplies.'],
  herdCare: ['Fazer o teste de Sobrevivência do dia.', 'Make the daily Survival Check.'],
  herdArrival: ['Entregar os animais que chegaram ao destino.', 'Hand over the animals that arrived.'],
  escortArrival: ['Confirmar que a pessoa chegou viva e ilesa.', 'Confirm that the traveler arrived alive and unharmed.'],
  recoveryBattle: ['Enfrentar os portadores do objeto.', 'Face the holders of the stolen item.'],
  infestationBattle: ['Revelar o bando e libertar a região.', 'Reveal the warband and clear the region.'],
  dungeonContractBattle: ['Resolver o confronto na câmara final.', 'Resolve the fight in the final chamber.'],
  dungeonContractSpoils: ['Conferir os troféus encontrados.', 'Check the trophies found.'],
  releasePrisoners: ['Soltar os prisioneiros e levá-los a um assentamento aliado.', 'Free the prisoners and take them to a friendly settlement.'],
  recoverPlunder: ['Escolha quem vai guardar o saque na carga.', 'Choose who will carry the plunder.'],
  recoverPriest: ['Prestar socorro ao sacerdote ferido.', 'Give first aid to the wounded priest.'],
  recoverChild: ['Libertar a criança das teias e cuidar dos ferimentos.', 'Free the child from the webs and tend their wounds.'],
  cavernOccupants: ['Descobrir quem ocupa a caverna.', 'Find out who occupies the cavern.'],
  palaceOccupants: ['Descobrir quem ocupa o palácio.', 'Find out who occupies the palace.'],
  relicAssailants: ['Descobrir quem tomou a relíquia.', 'Find out who took the relic.'],
  recoverRelic: ['Levar a relíquia de volta ao assentamento contratante.', 'Return the relic to the settlement that hired the company.'],
  secureBandit: ['Levar o procurado a um assentamento aliado.', 'Take the wanted bandit to a friendly settlement.'],
  justiceBattle: ['Enfrentar o alvo e os demais bandidos.', 'Face the target and the rest of the gang.'],
  corruptedBattle: ['Identificar as feras e enfrentar a matilha.', 'Identify the beasts and face the pack.'],
  corruptedSpoils: ['Recolher os troféus e conferir os despojos.', 'Collect the trophies and review the spoils.'],
  wolfBattle: ['Enfrentar os lobos na colina.', 'Face the wolves on the hill.'],
  stonesBattle: ['Enfrentar o bando que emergiu nas Pedras.', 'Face the warband that emerged at the Stones.'],
  graveyardBattle: ['Entrar no cemitério e destruir os mortos-vivos.', 'Enter the graveyard and destroy the Undead.'],
  graveyardWait: ['Esperar até as 18:00 para entrar no cemitério.', 'Wait until 6 p.m. to enter the graveyard.'],
  wolfSpoils: ['Conferir as presas e os demais despojos.', 'Review the fangs and other spoils.'],
  iceTrollBattle: ['Enfrentar o bando na montanha.', 'Face the warband on the mountain.'],
  iceTrollSpoils: ['Recolher fragmentos de presa e outros despojos.', 'Collect tusk fragments and other spoils.'],
  purgeBattle: ['Descobrir as feras que atacam na montanha.', 'Identify the beasts attacking on the mountain.'],
  recoveryLoot: ['Levar o objeto à Guarda que deu a missão.', 'Return the object to the guardhouse that gave the mission.'],
  guardhouse: ['Rolar d100 na tabela de missões padrão de Icemark.', 'Roll d100 on the Icemark standard mission table.'],
  dragonBattle: ['Resolver o confronto que interrompeu a rota.', 'Resolve the encounter that interrupted the route.'],
  dragonClaim: ['Registrar a recompensa pelas escamas recuperadas.', 'Record the reward for the recovered scales.'],
  recruit: ['Passar uma Jornada procurando quem possa acompanhar a companhia.', 'Spend a Shift looking for someone to join the company.'],
  contact: ['Descobrir como alguém reage à companhia.', 'Find out how someone responds to the company.'],
  waitCamp: ['Ficar no local até 18:00. A espera não recupera recursos.', 'Stay here until 18:00. Waiting does not recover resources.'],
  dungeonRest: ['Teste Sobrevivência para assegurar a sala antes de descansar.', 'Make a Survival Check to secure the room before resting.'],
  dungeonCamp: ['Teste Sobrevivência antes de passar a noite na sala.', 'Make a Survival Check before spending the night in the room.'],
  breather: ['Uma Cena, com ração e água, para recuperar PV.', 'One Scene with rations and water to recover HP.'],
  rest: ['Passar uma Jornada e conferir a recuperação.', 'Spend a Shift and check recovery.'],
  hunt: ['Procurar caça para obter rações ou materiais.', 'Find game for rations or materials.'],
  enter: ['Descobrir a entrada do local.', 'Discover the entrance to the site.'],
  fieldObjective: ['Buscar o objetivo do contrato a partir desta sala.', 'Pursue the contract objective from this room.'],
  explore: ['Investigar a passagem adiante.', 'Investigate the passage ahead.'],
  leave: ['Voltar pela entrada conhecida.', 'Return to the known entrance.'],
  free: ['Descrever sua própria ação.', 'Describe your own action.'],
}
const settlementServices: Partial<Record<ProcedureId, Text>> = {
  guardhouse: ['Casa da Guarda', 'Guardhouse'],
  dragonClaim: ['Casa da Guarda', 'Guardhouse'],
  mission: ['Posto de contratos', 'Contract office'],
  success: ['Posto de contratos', 'Contract office'],
  recruit: ['Taverna', 'Tavern'],
  contact: ['Praça pública', 'Public square'],
  rest: ['Abrigo', 'Shelter'],
}
const actionIcons = { travel: Footprints, prepare: Backpack, contact: MessageCircle, rest: Bed, dungeonRest: Bed, dungeonCamp: Bed, breather: Bed, free: PencilLine,
  settle: Compass, checkTravel: Dices, event: Dices, countdown: CloudSun, mission: BookOpen, enter: Compass, explore: Compass } as const

export function PlayArea({ state, heroes, send, saveTactical, acceptRecruit, startAttack, finishAttack, startCast, finishCast, requestedDestination, onPlanDestination, onCompany, onWorld, onInspect, onMarket, journeyPreview, confirmJourney, confirmBreather, confirmHarvest, confirmMeat, buyGatheringTool, confirmPickpocket, finishRoomSearch, settleTension, rerollLuck, beginWoundCare, confirmHazard }: JourneyActions & HeroAttackActions & {
  confirmMeat: (shares: MeatShare[]) => Promise<boolean>
  buyGatheringTool: (hero: string, type: 'woodAxe' | 'forageSickle') => Promise<boolean>; confirmBreather: ConfirmBreather
  state: SoloState; heroes: HeroLink[]; send: Send; saveTactical: SaveTactical; acceptRecruit: AcceptRecruit; confirmPickpocket: ConfirmPickpocket; finishRoomSearch: FinishRoomSearch; settleTension: () => Promise<void>; rerollLuck: RerollLuck; beginWoundCare: BeginWoundCare; confirmHazard: ConfirmHazard; requestedDestination?: string; onPlanDestination?: (id?: string) => void
  onCompany: () => void; onWorld: () => void; onInspect: (id: string, context?: 'rest') => void; onMarket?: () => void
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const localize = (value: Text) => t(...value)
  const mobile = useMediaQuery('(max-width: 47rem)')
  const headingId = useId()
  const [navigator, setNavigator] = useState('')
  const [closingCombat, setClosingCombat] = useState(false)
  const [destination, setDestination] = useState(requestedDestination ?? '')
  const [pace, setPace] = useState<Pace>('normal')
  const [difficult, setDifficult] = useState(false)
  const [setup, setSetup] = useState<'prepare' | 'travel' | 'hunt' | 'forage' | 'explore' | 'pickpocket' | 'treatBleeding' | 'event' | 'enterTunnel' | undefined>(requestedDestination ? 'travel' : undefined)
  const focusRoute = useRef(Boolean(requestedDestination))
  const routeSelect = useRef<HTMLSelectElement>(null)
  useEffect(() => {
    if (setup === 'travel' && focusRoute.current) {
      routeSelect.current?.focus()
      focusRoute.current = false
    }
  }, [setup, destination])
  const mission = activeMission(state)
  const dungeonType = ordinaryDungeonType(state.current)
  const camp = expeditionCamp(state, mission)
  const present = heroes.filter(hero => state.party.includes(hero.id))
  const canBreathe = present.some(hero => hero.breather && !breatherUsed(state, hero.id))
  const living = present.filter(hero => (hero.hp ?? 0) > 0)
  const woodStock = living.reduce((sum, hero) => sum + (hero.wood ?? 0), 0)
  const needsWood = mission?.kind === 'wood' && woodStock < woodQuota
  const altar = templeAltarAt(state)
  const unconsecrated = altar ? living.flatMap(hero => {
    const known = consecratedWeaponsFor(state, hero.id)
    return [...new Set(hero.weapons?.map(option => option.id))].filter(weapon => isConsecratableWeapon(weapon) && !known.includes(weapon))
      .map(weapon => ({ hero: hero.id, weapon }))
  }) : []
  const actions = available(state).filter(action => action !== 'countdown' && (action !== 'breather' || canBreathe)
    && (action !== 'fugitiveSearch' && !(action === 'enter' && dungeonType === 'sewer') || living.length > 0)
    && (action !== 'xry' || living.some(canFight))
    && (action !== 'success' || !needsWood)
    && (action !== 'herdCare' && action !== 'forage' || living.some(hero => canFight(hero) && hero.survival != null))
    && (action === 'loseTunnel' ? !living.length : !state.tunnel || living.length > 0)
    && (!isTunnelProcedure(action) || living.some(hero => canFight(hero) && (action !== 'tunnelCamp' || hero.survival != null)))
    && ((mission?.kind !== 'recovery' && mission?.kind !== 'purge' && mission?.kind !== 'infestation' && mission?.kind !== 'justice' && mission?.kind !== 'iceTrolls' && mission?.kind !== 'wolves' && mission?.kind !== 'redDragons' && mission?.kind !== 'fugitive' && mission?.kind !== 'missingPerson' && mission?.kind !== 'caravan' && mission?.kind !== 'lostPet' && mission?.kind !== 'graveyard' && mission?.kind !== 'mediation' && mission?.kind !== 'forbiddenRelic' && mission?.kind !== 'cursedSite' && mission?.kind !== 'fallenWarrior' && mission?.kind !== 'ulrokRescue' && mission?.kind !== 'mountainBounty' && !isDungeonMission(mission)) || living.length > 0
      || !['recoveryLoot', 'caravanRecovery', 'wagonRecovery', 'wolfSpoils', 'corruptedSpoils', 'success', 'dungeonContractBattle', 'dungeonContractSpoils', 'releasePrisoners', 'recoverChild', 'recoverPriest', 'recoverPlunder', 'relicAssailants', 'palaceOccupants', 'cavernOccupants', 'recoverRelic', 'secureBandit'].includes(action) && !isContractBattle(action)))
  const party = living.filter(hero => (hero.speed ?? 0) > 0)
  const selectedNavigator = party.some(hero => hero.id === navigator) ? navigator
    : party.find(hero => hero.id === state.navigator)?.id ?? party[0]?.id ?? ''
  const lead = party.find(hero => hero.id === selectedNavigator)
  const escorting = escortingTraveler(state, mission)
  const herd = escortingHerd(state, mission)
  const sacredEscort = escorting && mission?.kind === 'escort' && mission.sacred
  const walkingSpeed = (escorting || herd) && party.length ? Math.min(...party.map(hero => hero.speed!)) : lead?.speed
  const speed = walkingSpeed == null ? walkingSpeed : escortTravelSpeed(state, walkingSpeed)
  const goal = mission?.kind === 'wood' ? needsWood ? mission.destination : mission.issuer : currentMissionGoal(state, mission)
  const neighbors = routeDestinations(state)
  const choices = state.geographicHome ? [...new Set([state.travel?.target, destination, goal,
    ...neighbors.map(place => place.id), ...state.locations.filter(place => place.kind !== 'outdoors').map(place => place.id)])]
    .flatMap(id => {
      const place = id !== state.current ? locationFor(state, id) : undefined
      return place ? [place] : []
    }) : neighbors
  const destinations = choices.filter(place => !state.travel || state.travel.target === place.id)
  const suggestedDestination = state.geographicHome ? state.travel?.target ?? goal : routeTo(state, goal)[1]
  const selectedDestination = destinations.some(place => place.id === destination) ? destination
    : destinations.find(place => place.id === suggestedDestination)?.id ?? (state.geographicHome ? '' : destinations[0]?.id ?? '')
  const route = state.geographicHome ? geographicRoute(state, selectedDestination) : undefined
  const forecast = speed && route && route.length > 1 ? forecastIcemarkShift(state, route, speed, pace, difficult) : undefined
  const pending = state.pending
  useEffect(() => {
    if (pending?.id === 'dungeonTension') setSetup(undefined)
  }, [pending?.id])
  const previousProcedure = useRef(pending?.id)
  useEffect(() => {
    if (previousProcedure.current === pending?.id) return
    previousProcedure.current = pending?.id
    document.getElementById(headingId)?.focus()
  }, [headingId, pending?.id])
  const needsDice = pending && procedureDice(state, pending) > 0 && pending.face === undefined && !pending.faces
  const canTravel = !pending && actions.includes('travel') && party.length > 0
  const likely = mission && canTravel && goal !== state.current ? 'travel' : undefined
  const endingActions = actions.filter(id => id === 'failure' || id === 'abandon')
  const suggested = actions.find(id => ['settle', 'surveySettlement', 'waitDetention', 'checkTravel', 'event', 'waitCamp', 'graveyardWait', 'graveyardBattle', 'dispatchAmbush', 'mediationOpening', 'mediationDispute', 'weaponsPickup', 'rimehornBattle', 'rimehornSpoils', 'rimehornTrail', 'iceMawBattle', 'relicPickup', 'relicDeposit', 'fallenWarriorBattle', 'fallenWarriorRecover', 'ulrokRescueBattle', 'ulrokSpoils', 'cursedBattle', 'mountainBountyBattle', 'caravanBattle', 'caravanRecovery', 'wagonSearch', 'wagonBattle', 'wagonRecovery', 'missingInquiry', 'missingReport', 'fugitiveSearch', 'fugitiveBattle', 'redDragonTrail', 'redDragonBattle', 'dragonBattle', 'dragonClaim', 'recoveryBattle', 'purgeBattle', 'infestationBattle', 'justiceBattle', 'iceTrollBattle', 'iceTrollSpoils', 'wolfBattle', 'wolfSpoils', 'corruptedBattle', 'corruptedSpoils', 'relicAssailants', 'palaceOccupants', 'cavernOccupants', 'dungeonContractBattle', 'releasePrisoners', 'recoverChild', 'recoverPriest', 'recoverPlunder', 'recoverRelic', 'secureBandit', 'dungeonContractSpoils', 'recoveryLoot', 'herdCare', 'herdArrival', 'escortArrival', 'success', 'borderBattle', 'fieldObjective', 'artifactBattle', 'enter', 'explore', 'epicAudience', 'audience'].includes(id))
    ?? (mission?.kind === 'xryTournament' && mission.destination === state.current && actions.includes('xry') ? 'xry'
      : camp?.waitMinutes === 0 && actions.includes('rest') ? 'rest' : forageMissionAt(state) && actions.includes('forage') ? 'forage'
      : needsWood && mission.destination === state.current && actions.includes('woodcut') ? 'woodcut' : likely ?? actions[0])
  const guideId = pending?.id ?? setup ?? suggested
  const last = state.journal.findLast(entry => entry.id !== 'countdown')
  const target = locationFor(state, selectedDestination)
  const terrain = !!(locationFor(state, state.current)?.hazardous || target?.hazardous)
  const storm = !!state.current && stormAffectsRoute(state, state.current, selectedDestination)
  const difficultTravel = state.geographicHome ? difficult : terrain || storm || difficult
  const members = living.length
  const sendStart = (id: ProcedureId) => {
    if (id === 'explore' && place?.dungeon?.special) { setSetup('explore'); return }
    if (id === 'event' && state.travelCheck?.code === 11) { setSetup('event'); return }
    if (id === 'travel' || id === 'prepare' || id === 'hunt' || id === 'forage' || id === 'pickpocket' || id === 'treatBleeding' || id === 'enterTunnel') {
      if (id === 'travel') { setDestination(''); onPlanDestination?.() }
      setSetup(id)
      return
    }
    send({ type: 'begin', id, guided: true, trackWeather: id === 'event' ? true : undefined,
      sourceWorld: id === 'borderBattle' || id === 'artifactBattle' || id === 'guardhouse' || id === 'enter' && (icemarkChamber(state.current) || ordinaryDungeonType(state.current)) ? true : undefined,
      guardhouseVersion: id === 'guardhouse' ? currentGuardhouseVersion : undefined,
      companySize: (id === 'enter' || id === 'explore' && (mission?.kind === 'palacePurge' || mission?.kind === 'cavernPurge' || mission?.kind === 'templePurge' || mission?.kind === 'nightleechPurge' || mission?.kind === 'frostRatPurge') || id === 'leave' && mission?.kind === 'frostRatPurge' || id === 'dungeonContractBattle' || isContractBattle(id) || isTunnelProcedure(id) || id === 'woodcut') && members ? members : undefined, patrolMarch: id === 'borderBattle' && mission?.kind === 'reprisal' ? true : undefined,
      managedJourney: id === 'rest' || isDungeonRest(id) || isTunnelProcedure(id) ? true : undefined,
      geographicRetreat: retreatDestinations(state, id).length ? true : undefined,
      dungeonBacktrack: usesDungeonBacktrack(state, id) ? true : undefined })
  }
  const travelBlocked = !state.current ? undefined
    : pending ? t('Conclua o procedimento em Jogar para seguir viagem.', 'Finish the procedure in Play to travel.')
      : dueWeather(state) ? t('Atualizando a duração do clima.', 'Updating weather duration.')
        : state.travelCheck || state.eventDue ? t('Resolva a verificação de viagem antes de seguir.', 'Resolve the travel check before continuing.')
        : dueHerdCare(state, mission) ? t('Confira o rebanho antes de continuar a viagem.', 'Check the herd before continuing the journey.')
        : state.inside ? t('Saia do local para voltar à rota.', 'Leave the site to travel again.')
          : !party.length ? t('Vincule uma ficha com velocidade de viagem para partir.', 'Link a sheet with travel speed to depart.') : undefined
  const place = locationFor(state, state.current)
  const atSettlement = place?.kind === 'settlement' && !state.travel
  const waitingForRelease = actions.includes('waitDetention')
  const canShop = atSettlement && actions.includes('contact') && (!place.settlement || place.settlement.establishments.includes('market'))
  const map = (state.inside || pending?.survey) && place?.dungeon ? <DungeonMap place={place} state={state} /> : <RegionalMap state={state} selected={setup === 'travel' ? selectedDestination : undefined} mobile={mobile}
    blocked={travelBlocked}
    action={state.current && !party.length && !pending && !state.inside && !waitingForRelease &&
      <button type="button" className="text-button" onClick={onCompany}>{t('Vincular ficha para viajar', 'Link a sheet to travel')}</button>}
    onTravel={canTravel ? id => {
      if (setup === 'travel' && id === destination) routeSelect.current?.focus()
      else { focusRoute.current = true; setDestination(id); setSetup('travel'); onPlanDestination?.(id) }
    } : undefined} />
  const statePanel = <CampaignSidebar state={state} heroes={heroes} context={guideId} map={mobile ? undefined : map}
    onCompany={onCompany} onWorld={onWorld} onInspect={onInspect} />
  const guide = <ContextGuide state={state} id={guideId} closingCombat={closingCombat} inline={mobile} />
  const missionCard = mission && <section className="solo-card solo-mission" aria-label={t('Missão ativa', 'Active mission')}>
    <h2>{t('Missão ativa', 'Active mission')}</h2><MissionBrief state={state} mission={mission} />
    {mission.kind === 'provisions' && <p>{t('Carne na carga', 'Meat carried')} · {heroes.reduce((sum, hero) =>
      sum + (state.party.includes(hero.id) && (hero.hp ?? 0) > 0 ? hero.meat ?? 0 : 0), 0)}/{meatQuota}</p>}
    {mission.kind === 'wood' && <p>{t('Madeira na carga', 'Wood carried')} · {woodStock}/{woodQuota}</p>}
    {mission.kind === 'wood' && state.current === mission.issuer && !pending && !state.travel && !state.tunnel &&
      <GatheringToolShop heroes={living} buy={buyGatheringTool} tool="woodAxe" />}
    {mission.kind === 'ale' && !mission.objectiveDone && atSettlement && !pending && place.realm === 'dwarven' && !living.some(hero => hero.sickle)
      && <GatheringToolShop heroes={living} buy={buyGatheringTool} tool="forageSickle" />}
    {!pending && endingActions.length > 0 && <div className="solo-actions solo-mission-actions">
      {endingActions.map(action => <button key={action} type="button" className="text-button solo-cancel"
        onClick={() => sendStart(action)}>{localize(procedures[action].label)}</button>)}
    </div>}
  </section>

  return <div className="solo-play-grid">
    <div className="solo-gameplay">
      <section className="solo-card solo-game-card" aria-labelledby={headingId} data-pending={Boolean(pending)}>
        {pending?.hazard ? <HazardProcedure state={state} heroes={heroes} headingId={headingId} send={send} confirm={confirmHazard} rerollLuck={rerollLuck} />
          : pending?.id === 'pickpocket' ? <PickpocketProcedure state={state} heroes={heroes} headingId={headingId} send={send} confirm={confirmPickpocket} rerollLuck={rerollLuck} />
          : isSecretTrap(pending?.survey?.secretEvent) ? <DungeonTrapProcedure state={state} heroes={heroes} headingId={headingId} send={send} rerollLuck={rerollLuck} />
          : pending?.id === 'breather' ? <BreatherProcedure state={state} heroes={heroes} headingId={headingId}
            confirm={confirmBreather} cancel={() => void send({ type: 'cancel' })} />
          : pending?.id === 'roomSearch' ? <RoomSearchProcedure state={state} heroes={heroes} headingId={headingId}
            send={send} finish={finishRoomSearch} reroll={rerollLuck} inspect={onInspect} />
          : pending?.id === 'lockpick' ? <LockpickProcedure state={state} heroes={heroes} headingId={headingId} send={send} rerollLuck={rerollLuck} />
          : pending && isDungeonRest(pending.id) ? <DungeonRecovery key={pending.id} state={state} heroes={heroes}
            headingId={headingId} send={send} rerollLuck={rerollLuck} journeyPreview={journeyPreview} confirmJourney={confirmJourney} />
          : pending?.tensionWear ? <div className="solo-procedure">
            <h2 id={headingId}>{t(...procedures.dungeonTension.label)}</h2>
            <p role="status">{t('Registrando a Fadiga antes da chegada dos habitantes.', 'Recording Fatigue before the inhabitants arrive.')}</p>
            <button type="button" className="button" onClick={() => void settleTension()}>{t('Tentar registrar Fadiga', 'Retry recording Fatigue')}</button>
          </div>
          : (pending?.id === 'recoverChild' || pending?.id === 'recoverPriest') ? <ChildAid state={state} heroes={heroes} headingId={headingId} send={send} rerollLuck={rerollLuck} />
          : pending?.id === 'herbOffer' ? <HerbOffer state={state} headingId={headingId} send={send} />
          : pending?.id === 'forage' ? <ForageProcedure state={state} heroes={heroes} headingId={headingId} send={send} reroll={rerollLuck} inspect={onInspect} />
          : pending?.id === 'mediationOpening' || pending?.id === 'mediationDispute'
            ? <MediationProcedure key={pending.id} state={state} heroes={living} headingId={headingId} send={send} reroll={rerollLuck} />
          : pending?.id === 'xry' ? <XryProcedure state={state} heroes={present} headingId={headingId} send={send} />
          : pending?.id === 'weaponsPickup' || pending?.id === 'relicPickup' || pending?.id === 'relicDeposit' || pending?.id === 'recoverPlunder'
            ? <RelicProcedure key={pending.id} state={state} heroes={heroes.filter(hero => state.party.includes(hero.id))} headingId={headingId} send={send} />
          : pending?.id === 'missingReport' ? <MissingPersonReport state={state} headingId={headingId} send={send} />
          : pending?.id === 'fugitiveOffer' || pending?.id === 'fugitiveSearch' ? <FugitiveProcedure state={state}
            heroes={heroes} headingId={headingId} send={send} reroll={rerollLuck} />
          : pending?.id === 'redDragonTrail' ? <RedDragonTrail state={state} headingId={headingId} send={send} />
          : pending?.id === 'woodcut' && !prompt(state)?.encounter ? <WoodcutProcedure state={state} heroes={heroes}
            headingId={headingId} send={send} reroll={rerollLuck} />
          : pending && isTunnelProcedure(pending.id) && !prompt(state)?.encounter ? <TunnelProcedure key={pending.id} state={state}
            heroes={heroes} headingId={headingId} send={send} reroll={rerollLuck} inspect={lead ? () => onInspect(lead.id) : undefined}
            journey={<JourneyConfirmation state={state} heroes={heroes} journeyPreview={journeyPreview} confirmJourney={confirmJourney} />} />
          : pending?.id === 'treatBleeding' ? <WoundCareProcedure state={state} heroes={heroes} headingId={headingId} send={send} />
          : pending?.id === 'success' && (mission?.kind === 'provisions' || mission?.kind === 'wood') ? <DeliverSupplies state={state}
            kind={mission.kind === 'wood' ? 'wood' : 'meat'} heroes={heroes} headingId={headingId} saved={pending.meatDelivery} confirm={confirmMeat} cancel={() => send({ type: 'cancel' })} />
          : pending ? <Procedure key={pending.id} state={state} send={send} saveTactical={saveTactical} acceptRecruit={acceptRecruit} startAttack={startAttack} finishAttack={finishAttack} startCast={startCast} finishCast={finishCast} headingId={headingId} journeyPreview={journeyPreview} confirmJourney={confirmJourney} confirmHarvest={confirmHarvest} onClosingCombat={setClosingCombat}
          heroes={heroes.map(hero => shownForestHero(state, hero))} onInspectHero={onInspect} rerollLuck={rerollLuck}
          survival={heroes.find(hero => hero.id === state.navigator)?.survival}
          inspect={lead ? () => onInspect(lead.id) : undefined} /> : <>
          {state.current && !setup && (state.tunnel ? <TunnelNotice state={state} /> : <Scene state={state} />)}
          {!setup && !state.inside && !state.travel && locationFor(state, state.current)?.destroyedMonolith &&
            <p className="solo-consequence">{t(...shatteredMonolith)}</p>}
          {altar && !setup && altarRelicCount(state) > 0 &&
            <p className="quiet">{t('Há uma relíquia deixada junto ao altar.', 'A relic has been left beside the altar.')}</p>}
          {altar && !setup && <div className="solo-inline">
            <p>{t('Armas consagradas neste altar causam +1 de dano contra mortos-vivos.', 'Weapons consecrated at this altar deal +1 damage against Undead.')}</p>
            {!!unconsecrated.length && <button className="button" type="button" onClick={() => void send({ type: 'consecrateWeapons', weapons: unconsecrated })}>
              {t('Consagrar armas equipadas', 'Consecrate equipped weapons')}</button>}
          </div>}
          {!setup && dueHerdCare(state, mission) && !actions.includes('herdCare') && <p>{t('Vincule uma ficha apta a testar Sobrevivência para conferir o rebanho.',
            'Link an available sheet with a Survival score to check the herd.')}</p>}
          {!!dueWeather(state) && <p role="status">{t('Atualizando a duração do clima.', 'Updating weather duration.')}</p>}
          {!setup && !state.inside && !state.travel && dungeonType && <p>{t(...ordinaryDungeonEntrances[dungeonType])}</p>}
          {!setup && patrolNeedsTravel(state, mission) && <p className="quiet">{t('Percorra outro hexágono antes de procurar mais inimigos neste ponto.',
            'Travel through another hex before looking for more enemies here.')}</p>}
          {mobile && state.current && !party.length && !state.inside && !setup && !waitingForRelease &&
            <button type="button" className="text-button" onClick={onCompany}>{t('Vincular ficha para viajar', 'Link a sheet to travel')}</button>}
          <h2 id={headingId} tabIndex={-1}>{setup === 'travel' ? t('Planejar viagem', 'Plan travel')
            : setup === 'prepare' ? t('Preparar a jornada', 'Prepare for travel') : setup === 'hunt' ? t('Preparar a caçada', 'Plan the hunt')
            : setup === 'pickpocket' ? t('Furtar na Praça Pública', 'Pick pockets in the Public Plaza')
            : setup === 'forage' ? t(...procedures.forage.label)
            : setup === 'enterTunnel' ? t(...procedures.enterTunnel.label)
            : setup === 'treatBleeding' ? t('Tratar Sangramento', 'Treat Bleeding')
            : setup === 'event' ? t('Preparar resolução do perigo', 'Set up the hazard')
              : setup === 'explore' ? t('Escolher passagem', 'Choose a passage')
              : t('O que você quer fazer?', 'What do you want to do?')}</h2>
          {!state.current && <p>{t('Descubra o assentamento onde a companhia vai se reunir.', 'Discover the place where the company will gather.')}</p>}
          {setup === 'explore' ? <DungeonPassages state={state} heroes={heroes} members={members} send={send} close={() => setSetup(undefined)} />
            : setup === 'event' ? <HazardPreparation state={state} heroes={heroes} send={send} close={() => setSetup(undefined)} />
            : setup === 'pickpocket' ? <PickpocketSetup state={state} heroes={heroes} send={send} close={() => setSetup(undefined)} />
            : setup === 'forage' ? <ForageSetup state={state} heroes={present} send={send} close={() => setSetup(undefined)} />
            : setup === 'enterTunnel' ? <TunnelSetup state={state} heroes={heroes} send={send} close={() => setSetup(undefined)} />
            : setup === 'treatBleeding' ? <WoundCareSetup state={state} heroes={heroes} begin={beginWoundCare} close={() => setSetup(undefined)} />
            : setup === 'hunt' ? <HuntSetup state={state} heroes={heroes} send={send} onClose={() => setSetup(undefined)} /> : setup ? <form className="solo-route-form" onSubmit={event => {
            event.preventDefault()
            if (setup === 'prepare') send({ type: 'begin', id: 'prepare', target: selectedNavigator, guided: true })
            else if (speed) send({ type: 'begin', id: 'travel', target: selectedDestination, speed, pace, difficult: difficult ? true : undefined, navigator: selectedNavigator, guided: true, route, managedJourney: true })
            setDifficult(false)
            setSetup(undefined)
          }}>
            <label className="field">{t('Navegador', 'Navigator')}
              <select value={selectedNavigator} onChange={event => setNavigator(event.currentTarget.value)}>
                {!party.length && <option value="">{t('Nenhuma ficha disponível', 'No sheet available')}</option>}
                {party.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
              </select>
            </label>
            {setup === 'prepare' && <p>{t('Confira rações, água, luz e ferramentas na ficha antes de confirmar.', 'Check rations, water, light, and tools on the sheet before confirming.')}
              {selectedNavigator && <>{' '}<button type="button" className="text-button" onClick={() => onInspect(selectedNavigator)}>
                {t('Consultar ficha', 'View sheet')}</button></>}</p>}
            {setup === 'travel' && <>
              <label className="field">{t('Destino', 'Destination')}
                <select ref={routeSelect} value={selectedDestination} onChange={event => { setDestination(event.currentTarget.value); onPlanDestination?.(event.currentTarget.value) }}>
                  {state.geographicHome && !state.travel && <option value="" disabled>{t('Escolha um destino', 'Choose a destination')}</option>}
                  {destinations.map(place => <option key={place.id} value={place.id}>{t(...place.name)}</option>)}
                </select>
              </label>
              <label className="field">{t('Ritmo', 'Pace')}
                <select value={pace} onChange={event => setPace(event.currentTarget.value as Pace)}>
                  {Object.entries(paces).map(([id, details]) => <option key={id} value={id}>{localize(details.label)} · ×{details.multiplier}</option>)}
                </select>
              </label>
              {(state.geographicHome || !terrain && !storm) && <label className="solo-terrain">
                <input type="checkbox" checked={difficult} onChange={event => setDifficult(event.currentTarget.checked)} />
                {t('Terreno difícil nesta Jornada', 'Difficult terrain this Shift')}
              </label>}
              {escorting && <p className="quiet">{sacredEscort || mission?.kind === 'priestRescue'
                ? t('A velocidade da escolta segue o ritmo de quem viaja mais devagar, incluindo os sacerdotes.', 'The escort travels at the slowest traveler’s speed, including the priests.')
                : t('A escolta segue a velocidade do integrante mais lento.', 'The escort travels at the slowest member’s speed.')}</p>}
              {herd && <p className="quiet">{t('O rebanho avança até 3 km por Jornada, no ritmo do integrante mais lento.', 'The herd travels up to 3 km per Shift at the slowest member’s speed.')}</p>}
              {route && route.length > 1 && <p className="solo-route-distance">{route.length - 1} {t('hex · cerca de', 'hexes · approximately')} {formatTravelDistance((route.length - 1) * icemarkLegUnits, english)}.{' '}
                {t('Floresta, montanha e tempestades registradas reduzem o avanço nos trechos afetados.', 'Recorded forest, mountains, and storms slow travel through affected legs.')}</p>}
              {forecast ? <p><strong>{t('Avanço previsto', 'Expected progress')}</strong> · {formatTravelDistance(forecast.distance - (state.travel?.distance ?? 0), english)}
                {' · '}{t(...locationFor(state, forecast.current)!.name)}</p>
                : speed ? <p>{formatTravelDistance(travelDistance(speed, difficultTravel, pace), english)}{' '}{t('por Jornada', 'per Shift')}
                  {difficultTravel && ' · ' + t('Terreno difícil (×0,5)', 'Difficult terrain (×0.5)')}
                  {storm && ' · ' + t('Tempestade', 'Storm')}</p>
                : <p>{t('Escolha um navegador com Velocidade acima de zero.', 'Choose a navigator with positive Speed.')}</p>}
            </>}
            <div className="solo-actions">
              <button className="button solo-primary" disabled={!selectedNavigator || setup === 'travel' && (!speed || !selectedDestination || !!route && route.length < 2)}>
                {setup === 'travel' ? t('Revisar viagem', 'Review journey') : t('Revisar preparo', 'Review preparation')}
              </button>
              <button type="button" className="button" onClick={() => { if (setup === 'travel') onPlanDestination?.(); setSetup(undefined) }}>{t('Voltar às opções', 'Back to options')}</button>
            </div>
          </form> : <div className="solo-action-list">
            {actions.filter(action => action !== 'failure' && action !== 'abandon'
              && (action !== 'pickpocket' || heroes.some(hero => (hero.hp ?? 0) > 0 && hero.finesse != null && canPickpocket(state, hero.id))) && (party.length || action !== 'travel' && action !== 'prepare'))
              .sort((a, b) => Number(b === suggested) - Number(a === suggested) || Number(b === 'travel') - Number(a === 'travel')).map(action => {
              const Icon = action in actionIcons ? actionIcons[action as keyof typeof actionIcons] : Compass
              const title = action === 'event' ? investigationFoe(state) && !state.travelCheck ? t('Voltar à ameaça na estrada', 'Return to the threat on the road') : t('Resolver complicação', 'Resolve complication')
                : action === 'leave' && usesDungeonBacktrack(state, action) && state.room !== undefined ? localize(dungeonBacktrackTitle)
                  : action === 'enter' && dungeonType === 'sewer' ? localize(ordinaryDungeonEntrances.sewer)
                  : action === 'escortArrival' && sacredEscort ? localize(sacredArrivalTitle)
                  : action === 'rest' && camp?.waitMinutes === 0 ? t('Acampar para a missão', 'Camp for the mission')
                  : action === 'tunnelCamp' && !state.tunnel?.campDue ? t('Descansar no túnel', 'Rest in the tunnel')
                  : action === 'success' && mission?.kind === 'wood' ? t('Entregar madeira', 'Deliver wood')
                  : action === 'success' && mission?.kind === 'provisions' ? t('Entregar carne', 'Deliver meat')
                  : action === 'dungeonContractBattle' && mission?.kind === 'wantedBandit' ? localize(wantedBattleTitle)
                  : localize(action === 'borderBattle' ? warBattleTitle(state) : procedures[action].label)
              const unresolved = action === 'explore' && !place?.dungeon?.special && place?.dungeon?.rooms.find(room => !room.cleared)
              const hint: Text | undefined = action === 'rest' && camp?.waitMinutes === 0
                ? ['Passe a noite aqui para concluir o objetivo.', 'Spend the night here to complete the objective.'] : unresolved ? ['Retomar o encontro nesta sala.', 'Resume the encounter in this room.']
                  : action === 'escortArrival' && sacredEscort ? ['Confirmar que a relíquia chegou em segurança.', 'Confirm that the relic arrived safely.']
                    : actionHints[action]
              const service = atSettlement && (state.geographicHome && action === 'contact' && !place.settlement?.establishments.includes('plaza')
                ? settlementServices.recruit : settlementServices[action])
              return <button key={action} type="button" className="button solo-action-tile" data-recommended={action === suggested}
                aria-label={title} aria-description={hint && localize(hint)} onClick={() => sendStart(action)}>
                <Icon size={17} aria-hidden="true" />
                <span><strong>{title}</strong>{service ? <small>{localize(service)}</small> : hint && <small>{localize(hint)}</small>}</span>
                <ChevronRight className="solo-action-chevron" size={16} aria-hidden="true" />
              </button>
            })}
            {!state.current && <button type="button" className="button solo-action-tile" aria-label={t('Começar em Icemark', 'Start in Icemark')} onClick={onWorld}>
              <Compass size={17} aria-hidden="true" />
              <span><strong>{t('Começar em Icemark', 'Start in Icemark')}</strong><small>{t('Escolher um assentamento no mapa.', 'Choose a settlement on the map.')}</small></span>
              <ChevronRight className="solo-action-chevron" size={16} aria-hidden="true" />
            </button>}
            {canShop && <button type="button" className="button solo-action-tile"
              aria-label={t('Mercado', 'Market')} aria-haspopup={onMarket ? 'dialog' : undefined} onClick={onMarket ?? onCompany}>
              <Store size={17} aria-hidden="true" />
              <span><strong>{t('Mercado', 'Market')}</strong><small>{onMarket
                ? t('Comprar provisões.', 'Buy supplies.')
                : t('Vincule uma ficha para fazer compras.', 'Link a character sheet to shop.')}</small></span>
              <ChevronRight className="solo-action-chevron" size={16} aria-hidden="true" />
            </button>}
            {state.travelCheck?.code !== undefined && <button type="button" className="button"
              onClick={() => send({ type: 'begin', id: 'event', target: 'encounter', guided: true,
                geographicRetreat: retreatDestinations(state, 'event').length ? true : undefined })}>
              {t('Usar um encontro no lugar', 'Use an encounter instead')}
            </button>}
          </div>}
        </>}
        {mobile && pending && !needsDice && <p className="solo-mobile-next"><strong>{t('Próximo passo', 'Next step')}</strong> {nextStep(state, guideId, t, closingCombat)}</p>}
        {mobile && <details className="solo-inline-guide">
          <summary>{t('Guia de jogo', 'Game guide')}</summary>{guide}
        </details>}
      </section>
      {mobile ? mission && <details className="solo-disclosure solo-mission-disclosure">
        <summary>{t('Missão ativa', 'Active mission')} · {localize(missionTitle(mission))}</summary>{missionCard}
      </details> : missionCard}
      {last && <section className="solo-card solo-latest">
        <h2>{t('Último acontecimento', 'Latest event')}</h2>
        <p><strong>{t(...last.title)}</strong>{last.detail && ' · ' + t(...last.detail)}</p>
        {last.note && <p>{last.note}</p>}
        {last.check?.kind === 'hunting' && <p className="quiet">{t('Sobrevivência', 'Survival')} · {checkTotal(last.check)}
          {' / '}{t('Dificuldade', 'Difficulty')} {last.check.difficulty}</p>}
      </section>}
    </div>
    <aside className="solo-state-column" aria-label={t('Mapa e companhia', 'Map and company')}>
      {mobile ? <details className="solo-disclosure"><summary>{t('Companhia e viagem', 'Company and travel')}</summary>
        <div className="solo-card">{map}</div>{statePanel}</details> : statePanel}
    </aside>
    {!mobile && <aside className="solo-guide-column" aria-label={t('Guia de jogo', 'Game guide')}>
      <section className="solo-card solo-guide"><h2><BookOpen size={16} aria-hidden="true" />{t('Guia de jogo', 'Game guide')}</h2>{guide}</section>
    </aside>}
  </div>
}


function EncounterContext({ distance, reaction, send }: { distance?: number[]; reaction?: number[]; send: Send }) {
  const t = useT()
  const [rolling, setRolling] = useState(false)
  const roll = async (check: 'distance' | 'reaction', count: number) => {
    setRolling(true)
    try {
      const faces = rollQuickDice([{ sides: 6, count }]).groups[0]!.dice.map(chain => chain[0]!)
      await send({ type: 'encounterRoll', check, faces })
    } finally { setRolling(false) }
  }
  return <details className="solo-guide-details">
    <summary>{t('Distância, reação e surpresa', 'Distance, reaction, and surprise')}</summary>
    <p>{t('Role se a situação ainda não determinou a distância ou a disposição da criatura.',
      'Roll when the situation has not already established the creature’s distance or attitude.')}</p>
    <div className="solo-actions">
      {([{ table: distanceTable, faces: distance, check: 'distance', count: 1 },
        { table: reactionTable, faces: reaction, check: 'reaction', count: 2 }] as const).map(({ table, faces, check, count }) => {
        if (!faces) return <button className="button" type="button" key={check} disabled={rolling}
          onClick={() => void roll(check, count)}>{check === 'distance' ? t('Rolar distância · d6', 'Roll distance · d6')
            : t('Rolar reação · 2d6', 'Roll reaction · 2d6')}</button>
        const total = faces.reduce((sum, face) => sum + face, 0)
        const entry = table.rows.find(row => total >= row.first && total <= row.last)
        return <p key={check}><strong>{t(...table.title)}</strong> · {faces.join(' + ')} · {entry && t(...entry.result)}</p>
      })}
    </div>
    <p>{t(...encounterRules.paragraphs[1]!)}</p>
    <small>Vagabond · pp. 12–13</small>
  </details>
}

function HuntSetup({ state, heroes, send, onClose }: { state: SoloState; heroes: HeroLink[]; send: Send; onClose: () => void }) {
  const t = useT()
  const habitat = huntingTerrain(state)
  const contract = activeMission(state)?.kind === 'provisions'
  const [forMeat, setForMeat] = useState(contract)
  const eligible = !forMeat || heroes.some(hero => state.party.includes(hero.id) && canHuntMeat(hero))
  return <form className="solo-inline" onSubmit={async event => {
    event.preventDefault()
    if (habitat && eligible && await send({ type: 'begin', id: 'hunt', habitat, guided: true, contractHunt: forMeat ? true : undefined,
      geographicRetreat: retreatDestinations(state, 'hunt').length ? true : undefined })) onClose()
  }}>
    <p>{habitat ? t('Terreno da caçada', 'Hunting terrain') + ' · ' + t(huntTerrainNames[habitat][0], huntTerrainNames[habitat][1])
      : t('Esta área de gelo não oferece terreno de caça.', 'This ice field offers no hunting terrain.')}</p>
    {contract && <label className="solo-check-label"><input type="checkbox" checked={forMeat} onChange={event => setForMeat(event.currentTarget.checked)} />
      {t('Caçar para o contrato de carne', 'Hunt for the meat contract')}</label>}
    {!eligible && <p>{t('Equipe um arco curto ou longo na ficha de quem vai caçar para a Guarda.', 'Equip the hunter with a shortbow or longbow for the guardhouse contract.')}</p>}
    <div className="solo-actions">
      <button className="button solo-primary" disabled={!habitat || !eligible}>{t('Procurar caça', 'Look for game')}</button>
      <button className="button" type="button" onClick={onClose}>{t('Voltar às opções', 'Back to options')}</button>
    </div>
  </form>
}

const canHuntMeat = (hero: HeroLink) => (hero.hp ?? 0) > 0 && hero.survival != null && !!hero.weapons?.some(weapon => isHuntingBow(weapon.id))

function HuntSurvival({ heroes, roll, send }: { heroes: HeroLink[]; roll?: CheckRoll; send: Send }) {
  const t = useT()
  const actors = heroes.flatMap(hero => hero.survival != null && (hero.hp ?? 0) > 0
    ? [{ id: hero.id, name: hero.name, difficulty: hero.survival }] : [])
  return actors.length || roll ? <CheckDice kind="hunting" actors={actors} roll={roll} label={t('Rolar Sobrevivência', 'Roll Survival')}
    onRoll={roll => send({ type: 'checkRoll', roll })} /> :
    <p>{t('Vincule uma ficha apta a fazer o teste de Sobrevivência.', 'Link a character able to make a Survival check.')}</p>
}

function HuntChoice({ habitat, send }: { habitat: HuntTerrain; send: Send }) {
  const t = useT()
  const [game, setGame] = useState<WildGame | ''>('')
  return <form className="solo-inline" onSubmit={event => {
    event.preventDefault()
    if (game) void send({ type: 'huntSelect', game })
  }}>
    <label className="field">{t('20 natural · Escolha da caça', 'Natural 20 · Choose the game')}
      <select value={game} required onChange={event => {
        const value = event.currentTarget.value
        setGame(isWildGame(value) ? value : '')
      }}>
        <option value="">{t('Selecione', 'Select')}</option>
        {gameIn(habitat).map(option => <option value={option} key={option}>{t(wildGame[option].name[0], wildGame[option].name[1])}</option>)}
      </select>
    </label>
    <button className="button solo-primary" disabled={!game}>{t('Seguir os rastros', 'Follow the tracks')}</button>
  </form>
}

function HuntHarvest({ game, heroes, saved, contractHunt, confirmHarvest }: Pick<JourneyActions, 'confirmHarvest'> & {
  game: WildGame; heroes: HeroLink[]; saved?: Harvest; contractHunt?: true
}) {
  const t = useT()
  const [hero, setHero] = useState(saved?.hero ?? heroes[0]?.id ?? '')
  const [kind, setKind] = useState<HarvestKind>(saved?.kind ?? (contractHunt ? 'meat' : 'rations'))
  const [quantity, setQuantity] = useState(saved?.quantity ?? Math.min(meatQuota, harvestYield(game, 'meat')))
  const [saving, setSaving] = useState(false)
  const rations = harvestYield(game, 'rations')
  const materials = harvestYield(game, 'materials')
  return <form className="solo-inline" onSubmit={async event => {
    event.preventDefault()
    if (!hero || saving) return
    setSaving(true)
    try { await confirmHarvest(hero, kind, kind === 'meat' ? quantity : undefined) } finally { setSaving(false) }
  }}>
    <label className="field">{t('Coleta', 'Harvest')}
      <select value={kind} disabled={Boolean(saved) || saving} onChange={event => setKind(event.currentTarget.value as HarvestKind)}>
        <option value="rations">{rations} {t('rações', 'rations')}</option>
        <option value="materials">{t('Materiais no valor de', 'Materials worth')} {materials} {t('pratas', 'silver')}</option>
        {contractHunt && <option value="meat">{t('Carne para a Guarda', 'Meat for the guardhouse')}</option>}
      </select>
    </label>
    {kind === 'meat' && <label className="field">{t('Peças de carne a levar', 'Pieces of meat to carry')}
      <input type="number" min={1} max={rations} value={quantity || ''} disabled={Boolean(saved) || saving} required
        onChange={event => setQuantity(Number(event.currentTarget.value))} />
      <small>{t('Disponíveis', 'Available')} · {rations}</small>
    </label>}
    <label className="field">{t('Guardar na ficha de', 'Add to the sheet of')}
      <select value={hero} disabled={Boolean(saved) || saving} onChange={event => setHero(event.currentTarget.value)}>
        {heroes.map(member => <option key={member.id} value={member.id}>{member.name}</option>)}
      </select>
    </label>
    <button className="button solo-primary" disabled={!hero || saving}>{t('Colher · 10 min', 'Harvest · 10 min')}</button>
  </form>
}

function shownForestHero(state: SoloState, hero: HeroLink): HeroLink {
  if (!shakenInForest(state, hero.id)) return hero
  return { ...hero, conditionIds: [...hero.conditionIds ?? [], 'incapacitated'],
    conditions: [...hero.conditions ?? [], ['Abalado pela árvore sussurrante', 'Unnerved by the whispering tree']] }
}

function DeliverSupplies({ state, kind, heroes, headingId, saved, confirm, cancel }: {
  state: SoloState; kind: 'meat' | 'wood'; heroes: HeroLink[]; headingId: string; saved?: MeatDelivery
  confirm: (shares: MeatShare[]) => Promise<boolean>; cancel: () => Promise<boolean>
}) {
  const t = useT()
  const [selected, setSelected] = useState<Record<string, number>>({})
  const [saving, setSaving] = useState(false)
  const quota = kind === 'wood' ? woodQuota : meatQuota
  const carriers = heroes.filter(hero => state.party.includes(hero.id) && (hero.hp ?? 0) > 0 && (hero[kind] ?? 0) > 0)
  const shares = saved?.shares ?? carriers.flatMap(hero => {
    const quantity = selected[hero.id] ?? 0
    return quantity > 0 ? [{ hero: hero.id, quantity }] : []
  })
  const total = shares.reduce((sum, share) => sum + share.quantity, 0)
  const stock = carriers.reduce((sum, carrier) => sum + (carrier[kind] ?? 0), 0)
  return <form className="solo-procedure" onSubmit={async event => {
    event.preventDefault()
    if (total !== quota || saving) return
    setSaving(true)
    try { await confirm(shares) } finally { setSaving(false) }
  }}>
    <h2 id={headingId} tabIndex={-1}>{kind === 'wood' ? t('Entregar madeira', 'Deliver wood') : t('Entregar carne', 'Deliver meat')}</h2>
    <p>{t('A Guarda recebe 20 peças. Escolha quanto cada integrante vai entregar.', 'The guardhouse takes 20 pieces. Choose how much each member will turn in.')}</p>
    {!saved && stock < quota && <p>{t('Na carga', 'Carried')} · {stock}/{quota}. {kind === 'wood'
      ? t('Corte mais madeira antes de entregar.', 'Cut more wood before turning it in.') : t('Cace mais antes de entregar.', 'Hunt for more before turning it in.')}</p>}
    {saved ? <ul className="solo-records">{shares.map(share => <li key={share.hero}>
      {heroes.find(hero => hero.id === share.hero)?.name ?? share.hero} · {share.quantity}
    </li>)}</ul> : <div className="solo-inline">{carriers.map(hero => <label key={hero.id} className="field">{hero.name} · {hero[kind]} {t('na carga', 'carried')}
      <input type="number" min={0} max={Math.min(hero[kind] ?? 0, quota)} value={selected[hero.id] ?? 0} disabled={saving}
        onChange={event => {
          const quantity = Number(event.currentTarget.value)
          setSelected(values => ({ ...values, [hero.id]: quantity }))
        }} />
    </label>)}</div>}
    <output>{total}/{quota} {t('peças para entregar', 'pieces to deliver')}</output>
    <div className="solo-actions">
      <button className="button solo-primary" disabled={saving || total !== quota}>{t('Confirmar entrega', 'Confirm delivery')}</button>
      {!saved && <button type="button" className="text-button solo-cancel" disabled={saving} onClick={() => void cancel()}>{t('Voltar às opções', 'Back to options')}</button>}
    </div>
  </form>
}

function DungeonRecovery({ state, heroes, headingId, send, rerollLuck, journeyPreview, confirmJourney }:
  Pick<JourneyActions, 'journeyPreview' | 'confirmJourney'> & {
    state: SoloState; heroes: HeroLink[]; headingId: string; send: Send; rerollLuck: RerollLuck
  }) {
  const t = useT()
  const pending = state.pending!
  const [saving, setSaving] = useState(false)
  const camp = pending.id === 'dungeonCamp'
  const [titlePt, titleEn] = procedures[camp ? 'dungeonCamp' : 'dungeonRest'].label
  const high = dungeonDanger(locationFor(state, state.current)) === 3
  const actors = heroes.flatMap(hero => state.party.includes(hero.id) && hero.survival != null
    && (hero.id === pending.check?.actor || (hero.hp ?? 0) > 0
      && !hero.conditionIds?.some(condition => ['incapacitated', 'unconscious', 'paralyzed'].includes(condition)))
    ? [{ id: hero.id, name: hero.name, difficulty: hero.survival }] : [])
  const plan = preview(state)

  return <div className="solo-procedure">
    <h2 id={headingId} tabIndex={-1}>{t(titlePt, titleEn)}</h2>
    {!pending.check && <p>{camp
      ? t('O Acampamento leva uma Jornada de 6 h. Se o teste falhar, a companhia passa a Jornada em vigília.',
        'Camping takes one six-hour Shift. If the check fails, the company spends the Shift on watch.')
      : t('Assegure a sala para descansar por uma Jornada de 6 h. Uma tentativa malsucedida leva uma Cena.',
        'Secure the room to rest for one six-hour Shift. A failed attempt takes one Scene.')}</p>}
    {!pending.check && high && <p className="quiet">{t('Perigo Alto impõe Desvantagem. Vantagem e Desvantagem se cancelam na proporção de uma para uma.',
      'High Danger imposes Hinder. Favor and Hinder cancel one for one.')}</p>}
    {actors.length || pending.check ? <CheckDice kind="dungeonRest" actors={actors} roll={pending.check}
      label={t('Rolar Sobrevivência', 'Roll Survival')} initialMode={high ? 'hinder' : 'normal'} baseHinder={high}
      physical onRoll={roll => send({ type: 'checkRoll', roll })} />
      : <p>{t('Escolha um integrante em condições de testar Sobrevivência.', 'A member able to make a Survival Check is required.')}</p>}
    <LuckReroll state={state} heroes={heroes} reroll={rerollLuck} />
    {!pending.luckReroll && plan && <>
      <div className="solo-skill-context" aria-live="polite">
        {plan.detail && <p>{t(...plan.detail)}</p>}
        {plan.reminder && <p><strong>{t(...plan.reminder)}</strong></p>}
      </div>
      {camp || pending.check && checkPassed(pending.check)
        ? <JourneyConfirmation state={state} heroes={heroes} journeyPreview={journeyPreview} confirmJourney={confirmJourney} />
        : <div className="solo-actions"><button className="button solo-primary" type="button" disabled={saving} onClick={async () => {
          setSaving(true)
          try { await send({ type: 'confirm' }) } finally { setSaving(false) }
        }}>{t('Registrar tentativa', 'Record attempt')}</button></div>}
    </>}
    {!pending.check && <button className="text-button solo-cancel" type="button" onClick={() => void send({ type: 'cancel' })}>
      {t('Voltar às opções', 'Back to options')}</button>}
  </div>
}

function SewerChoices({ state, heroes, send, rerollLuck }: { state: SoloState; heroes: HeroLink[]; send: Send; rerollLuck: RerollLuck }) {
  const t = useT()
  const check = state.pending?.check
  const decision = sewerDecision(state)
  const members = heroes.filter(hero => state.party.includes(hero.id) && canFight(hero))
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const payer = members.find(hero => hero.id === name) ?? members.find(hero => (hero.currency ?? 0) >= sewerTollSilver * coin.silver) ?? members[0]
  const act = async (command: Command) => {
    setBusy(true)
    try { await send(command) } finally { setBusy(false) }
  }
  if (decision === 'influence') {
    const actors = members.flatMap(hero => hero.influence != null ? [{ id: hero.id, name: hero.name, difficulty: hero.influence }] : [])
    return <div className="solo-review">
      {actors.length > 0 && <CheckDice kind="sewerInfluence" actors={actors} roll={check}
        label={t('Rolar Influência', 'Roll Influence')} physical onRoll={roll => send({ type: 'checkRoll', roll: { ...roll,
          kin: sewerKin(members.find(hero => hero.id === roll.actor)?.ancestry) } })} />}
      {!check && <button className="button" disabled={busy || !members.length} type="button"
        onClick={() => void act({ type: 'sewerChoice', choice: 'fight', kin: sewerKin(members[0]?.ancestry) })}>{t('Enfrentar o grupo', 'Fight the group')}</button>}
      {check && !state.pending?.survey?.count && <LuckReroll state={state} heroes={heroes} reroll={rerollLuck} />}
    </div>
  }
  if (decision !== 'toll') return null
  return <div className="solo-review">
    <label className="field">{t('Quem paga o pedágio?', 'Who pays the toll?')}
      <select value={payer?.id ?? ''} disabled={busy} onChange={event => setName(event.currentTarget.value)}>
        {members.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
      </select>
    </label>
    <div className="solo-actions">
      <button className="button solo-primary" type="button" disabled={busy || !payer || (payer.currency ?? 0) < sewerTollSilver * coin.silver}
        onClick={() => void act({ type: 'sewerChoice', choice: 'paid', payer: payer?.id })}>{t('Pagar 10 pratas', 'Pay 10 silver')}</button>
      <button className="button" type="button" disabled={busy}
        onClick={() => void act({ type: 'sewerChoice', choice: 'withdraw' })}>{t('Voltar à sala anterior', 'Return to the previous room')}</button>
      <button className="button" type="button" disabled={busy || !members.length}
        onClick={() => void act({ type: 'sewerChoice', choice: 'fight' })}>{t('Enfrentar os bandidos', 'Fight the bandits')}</button>
    </div>
  </div>
}

function JourneyConfirmation({ state, heroes, journeyPreview, confirmJourney }: Pick<JourneyActions, 'journeyPreview' | 'confirmJourney'> & {
  state: SoloState; heroes: HeroLink[]
}) {
  const t = useT()
  const saved = state.pending?.journeyReview
  const rest = state.pending?.id === 'rest' || state.pending?.id === 'tunnelCamp' || isDungeonRest(state.pending?.id)
  const vigil = failedDungeonCamp(state.pending)
  const [service, setService] = useState<InnService | ''>(saved?.inn?.service ?? (saved?.lodging ? 'meal' : ''))
  const [selectedPayer, setPayer] = useState(saved?.inn?.payer ?? '')
  const lodging = service !== ''
  const prices = state.pending?.id === 'rest' ? innPrices(state) : undefined
  const [share, setShare] = useState(saved ? saved.effects.some(effect => effect.rationFrom) : true)
  const [saving, setSaving] = useState(false)
  const [firstMeal, setFirstMeal] = useState('')
  const effects = journeyPreview(lodging, share, firstMeal || undefined)
  const total = saved?.inn?.total ?? (effects && service ? innTotal(state, effects, service) : undefined)
  const payers = heroes.filter(hero => state.party.includes(hero.id) && (hero.hp ?? 0) > 0)
  const payer = payers.find(hero => hero.id === selectedPayer) ?? payers.find(hero => (hero.currency ?? 0) >= (total ?? 0)) ?? payers[0]
  const canPay = !lodging || Boolean(saved) || total !== undefined && !!payer && (payer.currency ?? 0) >= total
  const money = (amount: number) => amount / coin.silver + ' ' + t('pratas', 'silver')
  const limited = effects?.some(effect => effect.rationFrom) && effects.some(effect => effect.result === 'hungry')
  const priorityOptions = effects?.filter(effect => effect.rationFrom || effect.result === 'hungry') ?? []
  const affected = effects?.filter(effect => rest || effect.fatigue !== 0)

  return <div className="solo-journey-review" data-rest={rest || undefined}>
    {rest && <h3><Bed size={17} aria-hidden="true" />{vigil ? t('Alimentação na vigília', 'Food on watch') : t('Alimentação e recuperação', 'Food and recovery')}</h3>}
    {prices && <div className="solo-route-form">
      <label className="field">{t('Como a companhia descansa?', 'How does the company rest?')}
        <select value={service} disabled={saving || !!saved} onChange={event => {
          const choice = event.currentTarget.value
          setService(choice === 'meal' || choice === 'room' ? choice : '')
        }}>
          <option value="">{t('Consumir as próprias rações', 'Use carried rations')}</option>
          <option value="meal">{t('Refeição na taverna', 'Tavern meal')} · {money(prices.meal)} {t('por pessoa', 'per person')}</option>
          <option value="room">{t('Estalagem com refeição', 'Inn with a meal')} · {money(prices.room)} {t('por quarto ao dia', 'per room per day')} + {money(prices.meal)} {t('pela refeição', 'for the meal')}</option>
        </select>
      </label>
      {lodging && total !== undefined && <>
        <strong>{t('Total da companhia', 'Party total')} · {money(total)}</strong>
        {total > 0 && <label className="field">{t('Quem paga?', 'Who pays?')}
          <select value={payer?.id ?? ''} disabled={saving || !!saved} onChange={event => setPayer(event.currentTarget.value)}>
            {payers.map(hero => <option value={hero.id} key={hero.id}>{hero.name} · {money(hero.currency ?? 0)}</option>)}
          </select>
        </label>}
        {!canPay && <p role="status">{t('A ficha escolhida precisa ter saldo para pagar o total.', 'The selected sheet needs enough money to cover the total.')}</p>}
      </>}
    </div>}
    {rest && state.party.length > 1 && !lodging && <label className="solo-check-label">
      <input type="checkbox" checked={share} disabled={saving || Boolean(saved)}
        onChange={event => setShare(event.currentTarget.checked)} />
      {t('Compartilhar rações da companhia', 'Share the company’s rations')}
    </label>}
    {rest && limited && !saved && <label className="field">
      {t('Dar prioridade da ração a', 'Give ration priority to')}
      <select value={firstMeal} disabled={saving} onChange={event => setFirstMeal(event.currentTarget.value)}>
        <option value="">{t('Ordem da companhia', 'Company order')}</option>
        {priorityOptions.map(({ hero }) => <option value={hero} key={hero}>{heroes.find(member => member.id === hero)?.name ?? hero}</option>)}
      </select>
    </label>}
    {!effects && <p role="status">{t('Confira as fichas vinculadas antes de confirmar.', 'Check the linked sheets before confirming.')}</p>}
    {!!affected?.length && <ul className="solo-records" aria-label={t('Efeitos na companhia', 'Effects on the company')}>
      {affected.map(effect => {
        const member = heroes.find(hero => hero.id === effect.hero)
        const name = member?.name || effect.hero
        const restore = member?.mana == null ? t('Repõe Sorte', 'Resets Luck') : t('Repõe Mana e Sorte', 'Refills Mana and resets Luck')
        const consequence = effect.result === 'travel' ? (effect.fatigue > 0 ? '+' : '') + effect.fatigue + ' ' + t('Fadiga', 'Fatigue')
          : effect.result === 'fallen' ? t('Com 0 PV. Sem recuperação.', 'At 0 HP. No recovery.')
            : effect.result === 'hungry' ? t('Sem ração na carga. Sem recuperação.', 'No carried rations. No recovery.')
            : effect.result === 'vigil' ? t('Vigília. Sem recuperação.', 'On watch. No recovery.')
            : effect.result === 'recover' ? t('Recupera PV', 'Recovers HP') + ' · ' + restore
              : effect.fatigue === -1 ? t('−1 Fadiga', '−1 Fatigue') + ' · ' + restore : restore
        const donor = heroes.find(hero => hero.id === effect.rationFrom)?.name || effect.rationFrom
        const food = effect.food === 'ration' ? donor ? t('Usa 1 ração de ', 'Uses 1 ration from ') + donor : t('Consome 1 ração', 'Uses 1 ration')
          : effect.food === 'earlier' ? t('Já se alimentou hoje', 'Already fed today') : undefined
        return <li key={effect.hero} data-result={effect.result}><strong>{name}</strong>
          <span>{consequence}</span>{food && <small>{food}</small>}</li>
      })}
    </ul>}
    <button className="button solo-primary" type="button" disabled={saving || !effects || !canPay} onClick={async () => {
      setSaving(true)
      const inn = service && payer && total !== undefined ? { service, payer: payer.id, total } : undefined
      try { await confirmJourney(lodging, share, firstMeal || undefined, inn) } finally { setSaving(false) }
    }}>{saved && isDungeonRest(state.pending?.id) ? t('Concluir registro', 'Finish recording') : t('Confirmar', 'Confirm')}</button>
  </div>
}

function Procedure({ state, send, saveTactical, acceptRecruit, startAttack, finishAttack, startCast, finishCast, headingId, survival, inspect, onClosingCombat, heroes, onInspectHero, journeyPreview, confirmJourney, confirmHarvest, rerollLuck }: JourneyActions & HeroAttackActions & {
  state: SoloState; send: Send; saveTactical: SaveTactical; acceptRecruit: AcceptRecruit; headingId: string; onClosingCombat: (closing: boolean) => void; survival?: number | null; inspect?: () => void
  heroes: HeroLink[]; onInspectHero: (id: string, context?: 'rest') => void; rerollLuck: RerollLuck
}) {
  const t = useT()
  const language = useLanguage()
  const p = state.pending!
  const info = prompt(state)!
  const plan = preview(state)
  const [outcome, setOutcome] = useState<Outcome | ''>(p.resolution?.outcome ?? '')
  const [ending, setEnding] = useState<EncounterEnding | ''>(p.resolution?.ending ?? '')
  const destinations = retreatDestinations(state, p.id)
  const entry = state.enteredFrom ?? state.previous
  const [destination, setDestination] = useState(p.resolution?.retreatTo ?? (destinations.some(place => place.id === entry) ? entry! : ''))
  const chooseRetreat = p.tactical && ending === 'escape' && destinations.length > 0
  const retreatTo = chooseRetreat && destination ? destination : undefined
  const [approach, setApproach] = useState<'observe' | 'bypass' | 'withdraw' | 'record' | 'combat' | undefined>(
    p.tactical ? (p.resolution ? 'record' : 'combat')
      : p.check?.kind === 'sneak' && (!p.resolution || p.resolution.result === checkTotal(p.check)) ? 'bypass'
        : p.resolution ? 'record' : undefined)
  const endSelect = useRef<HTMLSelectElement>(null)
  const closingCombat = Boolean(p.tactical && approach === 'record')
  useEffect(() => {
    onClosingCombat(closingCombat)
    if (closingCombat) endSelect.current?.focus()
    return () => onClosingCombat(false)
  }, [closingCombat, onClosingCombat])
  const [note, setNote] = useState(p.resolution?.note ?? '')
  const [scenes, setScenes] = useState(p.resolution?.scenes ?? 0)
  const rollInFlight = useRef(false)
  const rollOutput = useRef<HTMLOutputElement>(null)
  const surveying = p.id === 'surveySettlement'
  const surveyRoll = dungeonRoll(state)
  const surveyOutput = p.survey && surveyResults(p.survey, t)
  const hasRoll = p.face !== undefined || Boolean(p.faces || p.settlementRolls || p.chamberRolls?.length || p.mawRolls?.length || p.warband?.followers.length || p.warband?.names?.length || surveyOutput)
  const previousRoll = useRef(hasRoll)
  useEffect(() => {
    if (hasRoll && !previousRoll.current) rollOutput.current?.focus()
    previousRoll.current = hasRoll
  }, [hasRoll])
  const [rolling, setRolling] = useState(false)
  const dice = procedureDice(state, p)
  const sides = procedureDieSides(state, p)
  const purge = p.id === 'purgeBattle'
  const fugitive = p.id === 'fugitiveBattle'
  const fugitiveAlive = (fugitiveTarget(state)?.hp ?? 0) > 0
  const canTakePrisoner = heroes.some(hero => state.party.includes(hero.id) && (hero.hp ?? 0) > 0)
  const fugitiveConclusion = canTakePrisoner && fugitiveSurrenderReady(state) ? <FugitiveSurrender send={send} />
    : canTakePrisoner && fugitiveGangFled(state) ? <FugitiveRelocation state={state} send={send} /> : undefined
  const mountainFugitiveEscaped = namedMountainLeaderFled(state)
  const fieldWarband = p.id === 'cursedBattle' || p.id === 'mountainBountyBattle' || p.id === 'fallenWarriorBattle' || p.id === 'ulrokRescueBattle'
  const hunter = ulrokHunterSetup(state)
  const warband = fieldWarband || p.id === 'infestationBattle' || p.id === 'dungeonContractBattle' || p.id === 'iceTrollBattle' || p.id === 'stonesBattle' || p.id === 'caravanBattle' || p.id === 'wagonBattle' || p.id === 'graveyardBattle'
  const composing = purge || p.id === 'iceMawBattle' || warband || fugitive || p.id === 'justiceBattle' || p.id === 'wolfBattle' || p.id === 'corruptedBattle'
  const missionForSpoils = p.id === 'stonesSpoils' ? activeMission(state) : undefined
  const independentD10s = p.id === 'dungeonContractSpoils' || p.id === 'iceTrollSpoils' || p.id === 'ulrokSpoils' && ulrokOrdinaryLootAt(state) > 0 || p.id === 'justiceOffer'
    || missionForSpoils?.kind === 'stones' && !!missionForSpoils.lootDue || p.id === 'success' && activeMission(state)?.kind === 'caravan'
  const expression = p.id === 'countdown' ? 'Cd' + sides : sides === 10 && (!surveying && !composing && !p.chamberRolls && !p.survey && !independentD10s
    || surveyRoll?.key === 'event' || surveyRoll?.key === 'danger' && dice === 2) ? 'd100' : (dice === 1 ? '' : dice) + 'd' + sides
  const identifyIceguard = needsNamedIceguard(state)
  const tavern = p.id === 'recruit'
  const canInvite = willingContact(state) && hasRoomForRecruit(state)
  const showRecruit = tavern || canInvite || Boolean(p.recruit)
  const sleeperChoice = secretEventNumber(p.survey?.secretEvent) === 8 && !p.survey?.sleeper
  const waitForRoll = dice > 0 && (p.face === undefined || composing || p.id === 'cursedOffer') && !p.faces
  const enterResult = procedureOutcome(state, p)
  const manual = p.id === 'free'
  const profile = info.encounter && gmCreatureById.get(info.encounter.profile)
  const profileName = profile ? displayName(language, profile) : ''
  const creatureFacts = profile && gmReferenceProfileById.get(profile.id)
  const threat = creatureFacts?.threat
  const lost = p.id === 'event' && state.travelCheck?.code === 12 && p.target !== 'encounter'
  const navigator = lost && survival != null ? heroes.find(hero => hero.id === state.navigator) : undefined
  const sneaking = approach === 'bypass'
  const tracks = lost && ulrokReturnHindered(state)
  const checkKind = sneaking ? 'sneak' : navigator ? tracks ? 'ulrokTracks' : 'survival' : 'general'
  const actors = sneaking ? heroes.flatMap(hero => state.party.includes(hero.id) && ((hero.hp ?? 0) > 0 || p.check?.actor === hero.id) && hero.sneak != null
    ? [{ id: hero.id, name: hero.name, difficulty: hero.sneak }] : [])
    : navigator && survival != null ? [{ id: navigator.id, name: navigator.name, difficulty: survival }] : []
  const check = p.check?.kind === checkKind ? p.check : undefined
  const result = check ? checkTotal(check) : p.check ? undefined : p.resolution?.result
  const passed = check && checkPassed(check)
  const guidedCheck = checkKind !== 'general' && (!p.check || !!check)
  const reviewedOutcome = guidedCheck && passed !== undefined ? (passed ? sneaking ? 'bypass' : 'success' : 'failure') : outcome
  const cleanNote = note.trim()
  const revised = (enterResult || manual) && (reviewedOutcome !== (p.resolution?.outcome ?? '') || result !== p.resolution?.result
    || cleanNote !== (p.resolution?.note ?? '') || scenes !== (p.resolution?.scenes ?? 0)
    || ending !== (p.resolution?.ending ?? '') || retreatTo !== p.resolution?.retreatTo || chooseRetreat && !retreatTo)
  const ready = plan && !revised && approach !== 'combat' && (!p.dragonSpoils || p.dragonLoot)
  const offer = (p.id === 'mission' || p.id === 'dispatch' || p.id === 'audience' || p.id === 'epicAudience' || p.id === 'guardhouse' || p.id === 'expeditionOffer' || p.id === 'infestationOffer' || p.id === 'recoveryOffer' || p.id === 'justiceOffer' || p.id === 'trollMountainOffer' || p.id === 'fallenMountainOffer' || p.id === 'iceMawOffer' || p.id === 'lostPetOffer' || p.id === 'cursedOffer') && plan && activeMission(plan.state)
  const campaignMission = activeMission(state)
  const sacredEscort = campaignMission?.kind === 'escort' && campaignMission.sacred && !campaignMission.objectiveDone
  const fixedRoster = info.encounter?.roster
  const clearingDungeon = dungeonClearanceCombat(state)
  const clearingTunnel = tunnelClearanceCombat(state)
  const dragonBreath = info.encounter?.profile === dragonProfile
    ? p.id === 'dragonBattle' ? 'black' : activeMission(state)?.kind === 'templePurge' || p.id === 'redDragonBattle' ? 'red' : undefined
    : undefined
  const sewerFight = sewerBattle(state)
  const forcedBattle = fixedRoster && (!p.survey || clearingDungeon && p.survey.tension || sewerFight)
  const intercept = p.id === 'dispatchAmbush'
  const dragon = p.id === 'dragonBattle'
  const mustSlay = isSlayingBattle(p.id) || clearingDungeon || clearingTunnel
  const allSlain = clearingDungeon ? dungeonClearanceVictory(state) : clearingTunnel ? tunnelClearanceVictory(state) : mustSlay && slayingVictory(state)
  const dispersed = warband && infestationVictory(state) || sewerFight && sewerVictory(state)
  const chamberContract = p.id === 'dungeonContractBattle' ? activeMission(state) : undefined
  const spiders = chamberContract?.kind === 'iceWidow'
  const relicAlternative = chamberContract?.kind === 'ruinRelic' && !chamberContract.objectiveDone
  const captureAlternative = chamberContract?.kind === 'wantedBandit' && !chamberContract.objectiveDone
  const guidedAlternative = relicAlternative || captureAlternative
  const describeRelic = relicAlternative && ending === 'alternative'
  const describeCapture = captureAlternative && ending === 'alternative'
  const wantedFled = wantedBanditFled(state)
  const describeSurrender = (warband || sewerFight) && ending === 'enemySurrender'
  const foesFled = mustSlay && p.opposition?.routed && !allSlain
  const hunting = p.id === 'hunt'
  const game = huntGame(p)
  const harvestable = hunting && game && p.resolution?.ending === 'victory' && ready
  const fallen = p.tactical?.enemies.filter(enemy => enemy.profileId === dragonProfile && enemy.hp === 0).length ?? 0
  const battleWon = dragon && (p.opposition?.routed || fallen === p.dragonCount)
  const spoilsDue = dragon && p.resolution?.ending === 'victory' && battleWon && fallen > 0 && !p.dragonSpoils
  const treasure = p.dragonSpoils && dragonTreasure(p.dragonSpoils)
  const situation = info.detail && t(...info.detail)
  const consequence = plan?.detail && t(...plan.detail)
  const duration = plan?.minutes === 1440 ? t('+1 dia (24 h)', '+1 day (24 h)') : plan?.minutes === shiftMinutes ? t('+1 Jornada (6 h)', '+1 Shift (6 h)') : '+' + plan?.minutes + ' min'
  const pickSleeper = async (face?: number) => {
    if (rollInFlight.current) return
    rollInFlight.current = true
    setRolling(true)
    try { await send({ type: 'secretSleeper', face }) }
    finally { rollInFlight.current = false; setRolling(false) }
  }
  const roll = async (physicalFaces?: number[]) => {
    if (!waitForRoll || rollInFlight.current) return
    rollInFlight.current = true
    setRolling(true)
    try {
      const faces = p.id === 'caravanOffer' ? rollCaravanSurvey(state.current)
        : p.id === 'corruptedOffer' ? rollCorruptedSurvey(state.current) : physicalFaces ?? (surveying ? rollSettlement(locationFor(state, state.current)!, p.settlementRolls ?? [])
        : rollQuickDice([{ sides, count: dice }]).groups[0]!.dice.map(chain => chain[0]!))
      if (faces) await send(faces.length === 1 ? { type: 'roll', face: faces[0]! } : { type: 'rollPool', faces })
    } finally {
      rollInFlight.current = false
      setRolling(false)
    }
  }
  if (p.luckReroll) return <div className="solo-procedure">
    <h2 id={headingId}>{t(...info.title)}</h2>
    <LuckReroll state={state} heroes={heroes} reroll={rerollLuck} />
  </div>
  return <div className="solo-procedure">
    <div className="solo-procedure-header">
      <h2 id={headingId} tabIndex={-1}>{offer ? t('Proposta de missão', 'Mission offer') : t(...info.title)}</h2>
      {hasRoll && <output ref={rollOutput} tabIndex={-1} aria-label={t('Resultado de procedimento', 'Procedure die result')}>
        {surveyOutput || (surveying ? 'd' + sides + ' · ' + p.settlementRolls?.join(' + ')
          : p.id === 'cursedOffer' ? 'd6 · ' + p.face + (p.cursedRoute ? ' · ' + t('Distância', 'Distance') + ' ' + p.cursedRoute.slice(0, 2).join(' + ')
            + ' · ' + t('Direção', 'Direction') + ' ' + p.cursedRoute[2] : '')
          : (p.id === 'caravanOffer' || p.id === 'corruptedOffer') && p.faces ? t('Distância', 'Distance') + ' ' + p.faces.slice(0, 2).join(' + ')
            + ' · ' + t('Direção', 'Direction') + ' ' + p.faces[2] + (p.id === 'caravanOffer' ? ' · ' + t('Causa', 'Cause') + ' ' + p.faces[3] : '')
          : composing && (p.face || p.warband) ? [p.face && 'd6 · ' + p.face,
            (p.mawRolls ?? p.warband?.followers)?.length && 'd10 · ' + (p.mawRolls ?? p.warband?.followers)!.join(', '),
            p.warband?.names?.length && 'd' + (p.warband.nameSides ?? 6) + ' · ' + p.warband.names.join(', ')].filter(Boolean).join(' · ')
          : p.chamberRolls ? 'd10 · ' + p.chamberRolls.join(', ')
            : <>{expression} · {p.faces && sides === 10 && !independentD10s ? rollPercentile(p.faces) : p.faces ? p.faces.join(' + ') : p.face}</>)}
        {p.id === 'checkTravel' && p.faces && ' → ' + complicationResult(p.faces, state.travelCheck!.pace)}
      </output>}
    </div>
    {p.id === 'checkTravel' && <LuckReroll state={state} heroes={heroes} reroll={rerollLuck} />}
    {p.expeditionRolls && p.expeditionRolls.length > (p.face ? 1 : 0) && <p className="quiet">
      {t('Direções descartadas', 'Rejected directions')} · {p.expeditionRolls.slice(0, p.face ? -1 : undefined).join(', ')}</p>}
    {p.guardhouseNumber && <p className="quiet">{t('Resultado já registrado na Guarda', 'Previously recorded guardhouse result')} · SM{p.guardhouseNumber}</p>}
    {offer && plan ? <div className="solo-offer">
      <MissionBrief mission={offer} state={plan.state} />
    </div> : <p>{situation ?? t(...procedureContext(p.id, state))}</p>}
    {p.id === 'rimehornTrail' && <label className="field">{t('Próximo rebanho', 'Next herd')}
      <select value={p.target ?? ''} onChange={event => void send({ type: 'selectRimehornHex', site: event.currentTarget.value })}>
        <option value="" disabled>{t('Escolha um hexágono', 'Choose a hex')}</option>
        {rimehornTrailChoices(state).map(id => <option key={id} value={id}>{icemarkHexLabel(icemarkLocationHex(id)!)}</option>)}
      </select>
    </label>}
    {p.id === 'iceMawOffer' && <label className="field">{t('Planície da missão', 'Mission plains')}
      <select value={p.target ?? ''} onChange={event => void send({ type: 'selectMawPlain', site: event.currentTarget.value })}>
        <option value="" disabled>{t('Escolha um hexágono', 'Choose a hex')}</option>
        {iceMawPlains(state.current).map(({ id, distance }) => <option key={id} value={id}>
          {icemarkHexLabel(icemarkLocationHex(id)!)} · {distance} {t('hexágonos', 'hexes')}
        </option>)}
      </select>
    </label>}
    {p.id === 'wagonOffer' && <label className="field">{t('Trecho da busca', 'Search waypoint')}
      <select value={p.target ?? ''} onChange={event => void send({ type: 'selectWagonHex', site: event.currentTarget.value })}>
        <option value="" disabled>{t('Escolha um hexágono', 'Choose a hex')}</option>
        {wagonRoad(state.current)?.sites.map(id => <option key={id} value={id}>
          {t(...locationFor(state, id)!.name)} · {icemarkDistance(icemarkLocationHex(state.current)!, icemarkLocationHex(id)!)} {t('hexágonos', 'hexes')}
        </option>)}
      </select>
    </label>}
    {(p.id === 'trollMountainOffer' || p.id === 'fallenMountainOffer') && <label className="field">{t('Montanha da missão', 'Mission mountain')}
      <select value={p.target ?? ''} onChange={event => void send({ type: 'selectTrollMountain', site: event.currentTarget.value })}>
        <option value="" disabled>{t('Escolha um hexágono', 'Choose a hex')}</option>
        {trollOfferMountains(state).map(id => <option key={id} value={id}>
          {t('Montanha', 'Mountain')} · {icemarkHexLabel(icemarkLocationHex(id)!)}
          {p.id === 'fallenMountainOffer' && ' · ' + icemarkDistance(icemarkLocationHex(state.current)!, icemarkLocationHex(id)!) + ' ' + t('hexágonos', 'hexes')}
        </option>)}
      </select>
    </label>}
    {sleeperChoice && <div className="solo-review">
      <div className="solo-actions">
        <button type="button" className="button solo-primary" disabled={rolling} onClick={() => void pickSleeper()}>
          {t('Deixar dormir', 'Let them sleep')}</button>
        <button type="button" className="button" disabled={rolling} onClick={() => void pickSleeper(rollQuickDice([{ sides: 6, count: 1 }]).groups[0]!.dice[0]![0]!)}>
          <Dices size={16} aria-hidden="true" />{t('Acordar a pessoa · d6', 'Wake the sleeper · d6')}</button>
      </div>
      <PhysicalDungeonDice count={1} sides={6} busy={rolling} expression="d6" record={faces => pickSleeper(faces[0])} />
    </div>}
    {p.survey?.sewerEncounter && !info.encounter && <SewerChoices state={state} heroes={heroes} send={send} rerollLuck={rerollLuck} />}
    {p.id === 'herdCare' && <>
      <CheckDice kind="herdCare" actors={heroes.flatMap(hero => state.party.includes(hero.id) && canFight(hero) && hero.survival != null
        ? [{ id: hero.id, name: hero.name, difficulty: hero.survival }] : [])} label={t('Rolar Sobrevivência', 'Roll Survival')}
        roll={p.check} onRoll={roll => send({ type: 'checkRoll', roll })} />
      <LuckReroll state={state} heroes={heroes} reroll={rerollLuck} />
    </>}
    {p.id === 'fieldObjective' && info.objective && <p>{t(info.objective.step[0], info.objective.step[1])}</p>}

    {hunting && !p.tactical && <HuntSurvival heroes={heroes.filter(hero => state.party.includes(hero.id)
      && (!p.contractHunt || p.check?.actor === hero.id || canHuntMeat(hero)))} roll={p.check} send={send} />}
    {hunting && p.check?.d20 === 20 && !game && p.habitat && <HuntChoice habitat={p.habitat} send={send} />}
    {hunting && p.check && !p.tactical && <button className="text-button" type="button"
      onClick={() => send({ type: 'huntLeave' })}>{t('Encerrar caçada', 'End hunt')}</button>}
    {harvestable && <HuntHarvest game={game} heroes={heroes.filter(hero => state.party.includes(hero.id) && (hero.hp ?? 0) > 0)}
      saved={p.harvest} contractHunt={p.contractHunt} confirmHarvest={confirmHarvest} />}

    {identifyIceguard && <div className="solo-recruit-search">
      {state.journal.at(-1)?.title[0] === 'Inimigo nomeado já derrotado' && <p role="status">{t('O dado indicou alguém já derrotado. Role novamente.', 'The die picked a defeated enemy. Roll again.')}</p>}
      <button className="button solo-primary" type="button" disabled={rolling} onClick={async () => {
        if (rollInFlight.current) return
        rollInFlight.current = true
        setRolling(true)
        try {
          const face = rollQuickDice([{ sides: 6, count: 1 }]).groups[0]!.dice[0]![0]!
          await send({ type: 'namedIceguard', face })
        } finally { rollInFlight.current = false; setRolling(false) }
      }}>
        <Dices size={16} aria-hidden="true" />{t('Identificar comandante · d6', 'Identify commander · d6')}
      </button>
    </div>}
    {showRecruit && <RecruitOffer offer={p.recruit} captain={state.party.map(id => heroes.find(hero => hero.id === id)).find(hero => hero && hero.hp !== 0)}
      party={heroes.filter(hero => state.party.includes(hero.id))} reputation={state.reputation} tavern={tavern} send={send} accept={acceptRecruit} />}

    {fugitive && p.tactical && !fugitiveAlive && <p className="solo-consequence" role="status">{t('O fugitivo morreu. Resolva o restante do confronto.', 'The fugitive died. Resolve the rest of the encounter.')}</p>}
    {hunter && p.tactical?.enemies.some(enemy => enemy.namedId === hunter.namedId && enemy.hp === 0) &&
      <p className="solo-consequence" role="status">{t('O caçador morreu. Registre o fim do combate para encerrar a missão.', 'The hunter died. Record the end of combat to close the mission.')}</p>}
    {sacredEscort && info.encounter && <p className="quiet">{t('Os sacerdotes mantêm a relíquia consigo e ficam fora do combate.', 'The priests keep the relic with them and stay out of combat.')}</p>}
    {profile && info.encounter && approach === 'combat' && <Suspense fallback={<p role="status">{t('Carregando o tabuleiro…', 'Loading the tactical board…')}</p>}>
      <SoloTactics board={p.tactical} movement={p.movement} opposition={p.opposition} attack={p.attack} attacks={p.attacks} spellCast={p.spellCast} send={send}
        nativeTrolls={usesNativeTrollCombat(state)} dragonBreath={dragonBreath} enemiesHindered={wagonFoesHindered(state)} conclusion={fugitiveConclusion}
        startAttack={startAttack} finishAttack={finishAttack} startCast={startCast} finishCast={finishCast} suggestion={{ profileId: profile.id, name: p.id === 'graveyardBattle' ? t('Cemitério', 'Graveyard') : profileName, appearing: creatureFacts?.stats['# Appearing'],
        roster: fixedRoster?.map(group => ({ ...group, profileId: group.profile, name: t(...group.name) })),
         guest: hunter && { ...hunter, name: t(...hunter.name) } }}
        members={state.party.map(id => ({ id, hero: heroes.find(hero => hero.id === id) }))}
        save={(board, opposition, effect) => saveTactical({ type: 'tactical', board, opposition }, effect)} onBack={() => setApproach(undefined)}
        onRecord={suggested => {
          if (foesFled) { setEnding('alternative'); setOutcome(clearingDungeon ? 'withdraw' : 'failure') }
          else if (mountainFugitiveEscaped) { setEnding('alternative'); setOutcome('withdraw') }
          else if (wantedFled) { setEnding('defeat'); setOutcome('failure') }
          else if (suggested) { setEnding(suggested); setOutcome(encounterEndings[suggested].outcome ?? '') }
          setApproach('record')
        }} onInspectHero={onInspectHero} />
    </Suspense>}
    {profile && info.encounter && approach !== 'combat' && !closingCombat && !harvestable && <div className="solo-encounter">
      <div className="solo-creature-card">
        <span className="solo-creature-icon"><Skull size={28} aria-hidden="true" /></span>
        {fixedRoster ? <ul>{fixedRoster.map(group => <li key={group.name[0]}>{group.count} × {t(group.name[0], group.name[1])}</li>)}</ul> : <div><h3>{info.encounter.count > 1 && info.encounter.count + ' × '}{profileName}</h3>
          <p>{beastSize(profile.size, language === 'en')}{profile.armor !== null && ' · ' + t('Armadura', 'Armor') + ' ' + profile.armor}</p>
          <strong>{profile.hp} {t('PV', 'HP')}</strong>{threat != null && <small>{t('Nível de Ameaça', 'Threat Level')} {threat}</small>}</div>}
      </div>
      <h3>{hunting ? t('Abater a caça', 'Bring down the game') : forcedBattle && !intercept ? t('Preparar combate', 'Prepare for combat') : t('Como você reage?', 'How do you react?')}</h3>
      <div className="solo-action-list solo-encounter-choices">
        {([
          { id: 'observe', icon: Eye, label: t('Observar', 'Observe'), hint: t('Consultar o perfil e avaliar o perigo.', 'Consult the stat block and assess the threat.') },
          { id: 'bypass', icon: Footprints, label: t('Tentar passar despercebido', 'Try to slip past'), hint: t('Usar Furtividade para evitar o encontro.', 'Use Sneak to avoid the encounter.') },
          { id: 'combat', icon: Swords, label: p.tactical ? t('Reabrir tabuleiro', 'Reopen tactical board') : t('Iniciar combate', 'Start combat'),
            hint: t('Posicionar participantes e acompanhar inimigos.', 'Place participants and track enemies.') },
          { id: 'withdraw', icon: Undo2, label: intercept ? t('Entregar a encomenda aos bandidos', 'Hand the parcel to the bandits') : t('Preparar retirada', 'Prepare to withdraw'),
            hint: intercept ? t('A companhia segue em segurança e perde a recompensa da missão.', 'The party continues safely and forfeits the mission reward.')
              : t('Voltar pelo caminho conhecido. Revise as consequências antes de confirmar.', 'Return along the known way. Review consequences before confirming.') },
          { id: 'record', icon: PencilLine, label: t('Registrar desfecho', 'Record outcome'), hint: t('Registrar combate, negociação ou outra solução já jogada.', 'Record combat, negotiation, or another resolution you played.') },
        ] as const).filter(action => (!forcedBattle || action.id === 'combat' || intercept && action.id === 'withdraw' && !p.tactical)
          && (!clearingDungeon || action.id !== 'record')).map(({ id, icon: Icon, label, hint }) => <button key={id} type="button" className="button solo-action-tile"
          aria-pressed={approach === id} aria-label={label} aria-description={hint} onClick={() => {
            if (id === 'withdraw') { setOutcome('withdraw'); if (p.tactical) setEnding('escape') }
            else if (!p.resolution) { setOutcome(''); setEnding('') }
            setApproach(id)
          }}><Icon size={17} aria-hidden="true" /><span><strong>{label}</strong><small>{hint}</small></span>
          <ChevronRight className="solo-action-chevron" size={16} aria-hidden="true" />
        </button>)}
      </div>
      {approach === 'bypass' && <div className="solo-skill-context">
        <h4>{t('Teste de Furtividade', 'Sneak check')}</h4>
        <p>{t(skills.sneak.text, englishSkillDescriptions.sneak)}</p>
        {!actors.length && <p>{t('Vincule uma ficha na Companhia para testar Furtividade.', 'Link a sheet in Company to test Sneak.')}</p>}
      </div>}
      <details className="solo-creature" open={approach === 'observe' || undefined}>
        <summary>{t('Ver ficha da criatura', 'View creature stat block')}</summary>
        <div><CreatureReference use="summon" profile={profile} /></div>
      </details>
      {!forcedBattle && <EncounterContext distance={p.distance} reaction={p.reaction} send={send} />}
      <small>{fixedRoster ? procedures[p.id].source : encounterSource}</small>
    </div>}
    {!p.harvest && !identifyIceguard && !p.recruit && !waitForRoll && approach !== 'combat' && (manual || enterResult && (!profile || approach && approach !== 'observe')) && <form className="solo-review" onSubmit={event => {
      event.preventDefault()
      send({ type: 'review', resolution: { outcome: reviewedOutcome || undefined, result,
        note: cleanNote, scenes: manual ? scenes : undefined, ending: ending || undefined, retreatTo } })
    }}>
      {p.tactical && <label className="field solo-notes">{t('Fim do combate', 'End of combat')}
        <select ref={endSelect} required value={ending} onChange={event => {
          const value = event.currentTarget.value
          setEnding(isEncounterEnding(value) ? value : '')
          setOutcome(value === 'alternative' && mountainFugitiveEscaped ? 'withdraw' : value === 'alternative' && guidedAlternative ? 'success' : mustSlay && value === 'alternative' ? clearingDungeon ? 'withdraw' : 'failure'
            : isEncounterEnding(value) ? encounterEndings[value].outcome ?? '' : '')
        }}>
          <option value="">{t('Escolha o desfecho tático', 'Choose the tactical outcome')}</option>
          {Object.entries(encounterEndings).filter(([id]) => dragon ? (id === 'victory' && battleWon || fallen < (p.dragonCount ?? 0) && (id === 'defeat' || id === 'escape'))
            : fugitive ? ['defeat', 'escape', 'partySurrender'].includes(id) || id === 'victory' && !fugitiveAlive && (p.opposition?.routed
              || p.tactical?.enemies.every(enemy => enemy.kind === 'npc' || enemy.hp === 0 || enemy.conditions.some(condition => ['incapacitated', 'unconscious', 'paralyzed'].includes(condition))))
            : fieldWarband ? mountainFugitiveEscaped ? id === 'alternative' : id === 'victory' ? dispersed : ['defeat', 'escape', 'partySurrender'].includes(id)
            : mustSlay ? foesFled ? id === 'alternative' : id === 'defeat' || id === 'escape' || id === 'partySurrender' && clearingTunnel || id === 'victory' && allSlain
              : warband || sewerFight ? id === 'victory' ? dispersed : id === 'alternative' ? guidedAlternative : wantedFled ? id === 'defeat' : !spiders || id !== 'enemySurrender'
              : hunting ? (id === 'victory' ? p.tactical?.enemies[0]?.hp === 0 : id === 'defeat' || id === 'escape') : !forcedBattle || id !== 'alternative' && (intercept || id !== 'enemySurrender'))
            .map(([id, entry]) => <option key={id} value={id}>{mustSlay && id === 'alternative'
              ? clearingTunnel ? t('Os inimigos se dispersaram pelo túnel', 'The enemies scattered through the tunnel')
                : clearingDungeon ? t('Os inimigos recuaram pelo local', 'The enemies retreated farther inside')
                : purge ? t('As feras fugiram', 'The beasts fled') : p.id === 'justiceBattle' ? t('O bando escapou', 'The gang escaped')
                  : p.id === 'wolfBattle' ? t('A matilha se dispersou pela colina', 'The pack scattered across the hill')
                    : p.id === 'stonesBattle' ? t('Os mortos-vivos se dispersaram entre as Pedras', 'The Undead scattered among the Stones')
                      : p.id === 'graveyardBattle' ? t('Os mortos-vivos recuaram pelo cemitério', 'The Undead retreated through the graveyard')
                : t('O bando fugiu com o objeto', 'The gang fled with the object')
              : mountainFugitiveEscaped && id === 'alternative' ? p.id === 'fallenWarriorBattle'
                 ? t('O líder escapou', 'The leader escaped') : t('O procurado escapou', 'The wanted bandit escaped')
               : relicAlternative && id === 'alternative' ? t('Recuar com a relíquia', 'Withdraw with the relic')
                : captureAlternative && id === 'alternative' ? t('Recuar com o procurado', 'Withdraw with the wanted bandit')
                  : wantedFled && id === 'defeat' ? t('O procurado escapou', 'The wanted bandit escaped') : t(entry.label[0], entry.label[1])}</option>)}
        </select>
      </label>}
      {chooseRetreat && <p className="quiet solo-notes">{t('Gaste Ação e Movimento para fugir pela borda de entrada. Ao fim da rodada, se ninguém perseguir a companhia, escolha para onde ela recua.',
        'Spend Action and Move to flee through the entry edge. At the end of the round, if no one pursues the party, choose where it retreats.')}</p>}
      {chooseRetreat && <label className="field solo-notes">{t('Hexágono de retirada', 'Retreat hex')}
        <select required value={destination} onChange={event => setDestination(event.currentTarget.value)}>
          <option value="">{t('Escolha um hexágono vizinho', 'Choose a neighboring hex')}</option>
          {destinations.map(place => <option key={place.id} value={place.id}>{t(...place.name)}
            {place.id === entry ? t(' · por onde você chegou', ' · where you entered') : ''}</option>)}
        </select>
      </label>}
      {enterResult && !((intercept || clearingDungeon) && approach === 'withdraw') && !guidedCheck && (!p.tactical || ending === 'alternative' && !mustSlay && !guidedAlternative) && <label className="field">{t('Desfecho', 'Outcome')}
        <select required value={outcome} onChange={event => setOutcome(event.currentTarget.value as Outcome | '')}>
          <option value="">{t('Escolha o desfecho', 'Choose the outcome')}</option>
          {outcomes.map(value => <option value={value} key={value}>{t(...(value === 'success' && info.objective
            ? info.objective.success : outcomeLabels[value]))}</option>)}
        </select>
      </label>}
      {enterResult && !intercept && !(clearingDungeon && approach === 'withdraw') && !closingCombat && (!p.check || check) && (actors.length > 0 || !guidedCheck) &&
        <CheckDice key={checkKind} kind={checkKind} actors={actors} roll={check} initial={result} fixedMode={tracks ? 'hinder' : undefined}
          label={sneaking ? t('Rolar Furtividade', 'Roll Sneak') : navigator ? t('Rolar Sobrevivência', 'Roll Survival') : undefined}
          onRoll={roll => send({ type: 'checkRoll', roll })} />}
      {(checkKind === 'survival' || checkKind === 'ulrokTracks') && <LuckReroll state={state} heroes={heroes} reroll={rerollLuck} />}
      {manual && <label className="field">{t('Cenas de tempo', 'Scenes elapsed')}
        <input required type="number" min={0} max={144} step={1} value={scenes} onChange={event => setScenes(Number(event.currentTarget.value))} />
      </label>}
      <label className="field solo-notes">{describeRelic ? t('Como a companhia obteve a relíquia?', 'How did the company obtain the relic?')
        : describeCapture ? t('Como a companhia dominou o procurado?', 'How did the company secure the wanted bandit?')
        : describeSurrender ? t('Como o bando se rendeu?', 'How did the warband surrender?')
        : manual || info.dungeonEvent ? t('Ação e consequência', 'Action and consequence') : t('O que aconteceu?', 'What happened?')}
        <textarea required={manual || describeSurrender || describeRelic || describeCapture} maxLength={1500} rows={2} value={note} onChange={event => setNote(event.currentTarget.value)} />
      </label>
      <div className="solo-actions solo-notes">
        <button className="button solo-primary" disabled={(manual || info.dungeonEvent || describeSurrender || describeRelic || describeCapture) && !cleanNote || closingCombat && !ending || guidedCheck && !check || chooseRetreat && !retreatTo}>{t('Revisar consequência', 'Review consequence')}</button>
        {closingCombat && <button className="button" type="button" onClick={() => setApproach('combat')}>
          {t('Voltar ao tabuleiro', 'Back to tactical board')}</button>}
        {inspect && !closingCombat && <button type="button" className="button" onClick={inspect}>{t('Consultar a Ficha', 'Open the Sheet')}</button>}
      </div>
    </form>}
    {spoilsDue && !revised && <div className="solo-actions">
      <button type="button" className="button solo-primary" disabled={rolling} onClick={async () => {
        if (rollInFlight.current) return
        rollInFlight.current = true
        setRolling(true)
        try { await send({ type: 'dragonSpoils', draws: rollDragonSpoils(fallen), pack: true }) }
        finally { rollInFlight.current = false; setRolling(false) }
      }}><Dices size={16} aria-hidden="true" />{t('Rolar espólios dos dragões', 'Roll dragon spoils')}</button>
    </div>}
    {treasure && <p role="status">{t('Espólios', 'Spoils')} · {treasure.ashes} {t('porções de cinza', 'portions of ash')}
      {' · '}{treasure.scales} {t('escamas', 'scales')}{' · '}{treasure.silver} {t('pratas', 'silver')}</p>}
    {treasure && <label className="field">
      {t('Quem recolhe os espólios?', 'Who collects the spoils?')}
      <select value={p.dragonLoot ? p.dragonLoot.hero ? 'hero:' + p.dragonLoot.hero : 'leave' : ''} disabled={rolling}
        onChange={event => {
          const value = event.currentTarget.value
          void send({ type: 'dragonLoot', hero: value === 'leave' ? undefined : value.slice(5) })
        }}>
        <option value="" disabled>{t('Escolha', 'Choose')}</option>
        {heroes.filter(hero => state.party.includes(hero.id) && canFight(hero)).map(hero =>
          <option key={hero.id} value={'hero:' + hero.id}>{hero.name}</option>)}
        <option value="leave">{t('Deixar no local', 'Leave behind')}</option>
      </select>
    </label>}
    {ready && <div className="solo-consequence" role="status">
      <strong>{t('Ao confirmar', 'On confirmation')}</strong>
      {consequence && consequence !== situation && <p>{consequence}</p>}
      {plan.reminder && <p>{t(...plan.reminder)}</p>}
      {p.resolution?.ending && <p>{t(encounterEndings[p.resolution.ending].label[0], encounterEndings[p.resolution.ending].label[1])}</p>}
      {p.resolution?.note && <p>{p.resolution.note}</p>}
      <p>{plan.minutes ? t('Tempo', 'Time') + ' ' + duration : t('Sem avanço de tempo', 'No time advances')}</p>
    </div>}
    {p.id === 'travel' && <RedTracksSearch state={state} send={send} />}
    {p.managedJourney && ready && <JourneyConfirmation state={state} heroes={heroes} journeyPreview={journeyPreview} confirmJourney={confirmJourney} />}
    {p.id === 'rest' && !p.managedJourney && state.party.length > 0 && <section className="solo-rest-roster">
      <h3><Bed size={17} aria-hidden="true" />{t('Preparar descanso', 'Prepare rest')}</h3>
      <ul className="solo-records">
        {heroes.filter(hero => state.party.includes(hero.id)).map(hero => <li key={hero.id}>
          <div>
            <strong>{hero.name}</strong>
            <small><Backpack size={14} aria-hidden="true" />{t('Rações na carga', 'Carried rations')} <strong>{hero.rations ?? 0}</strong></small>
          </div>
          <button type="button" className="button" onClick={() => onInspectHero(hero.id, 'rest')}
            aria-label={t('Preparar descanso de ', 'Prepare rest for ') + hero.name}>{t('Preparar', 'Prepare')}</button>
        </li>)}
      </ul>
    </section>}
    <div className="solo-actions">
      {inspect && !enterResult && (p.id === 'prepare' || p.id === 'event') &&
        <button type="button" className="button" onClick={inspect}>{t('Consultar a Ficha', 'Open the Sheet')}</button>}
      {ready && !p.managedJourney && !p.harvest && <button type="button" className={harvestable ? 'button' : 'button solo-primary'}
        onClick={() => send({ type: 'confirm' })}>{p.id === 'guardhouse' && (plan.state.pending?.id === 'expeditionOffer' || plan.state.pending?.id === 'infestationOffer')
          ? t('Sortear direção da missão', 'Roll for the mission direction') : p.id === 'guardhouse' && plan.state.pending?.id === 'recoveryOffer'
          ? t('Identificar o bando', 'Identify the gang') : p.id === 'guardhouse' && plan.state.pending?.id === 'justiceOffer'
          ? t('Identificar o alvo', 'Identify the target') : p.id === 'guardhouse' && (plan.state.pending?.id === 'trollMountainOffer' || plan.state.pending?.id === 'fallenMountainOffer' || plan.state.pending?.id === 'iceMawOffer')
          ? t('Escolher o destino', 'Choose the destination') : p.id === 'guardhouse' && plan.state.pending?.id === 'herbOffer'
          ? t('Localizar a área de coleta', 'Locate the foraging area') : p.id === 'guardhouse' && plan.state.pending?.id === 'fugitiveOffer'
          ? t('Localizar o fugitivo', 'Locate the fugitive') : p.id === 'guardhouse' && plan.state.pending?.id === 'cursedOffer'
           ? t('Localizar a perturbação', 'Locate the disturbance') : p.id === 'cursedOffer'
           ? t('Marcar o lugar amaldiçoado', 'Mark the cursed site') : p.id === 'guardhouse' && plan.state.pending?.id === 'wagonOffer'
          ? t('Planejar a busca', 'Plan the search') : p.id === 'wagonOffer' ? t('Marcar o trecho', 'Mark the waypoint')
          : p.id === 'guardhouse' && plan.state.pending?.id === 'caravanOffer'
          ? t('Localizar a caravana', 'Locate the caravan') : p.id === 'guardhouse' && plan.state.pending?.id === 'corruptedOffer'
          ? t('Localizar as feras', 'Locate the beasts') : p.id === 'corruptedOffer' ? t('Marcar o território', 'Mark the territory') : p.id === 'caravanOffer' ? t('Marcar o local da caravana', 'Mark the caravan site') : p.id === 'escortArrival' ? sacredEscort ? t('Confirmar a entrega da relíquia', 'Confirm the relic delivery') : t('Confirmar chegada ilesa', 'Confirm safe arrival') : harvestable ? t('Encerrar sem colher', 'Finish without harvesting') : t('Confirmar', 'Confirm')}</button>}
      {offer && p.id === 'mission' && <button type="button" className="button" onClick={() => send({ type: 'decline' })}>
        {t('Recusar proposta', 'Decline offer')}</button>}
      {waitForRoll && <button type="button" className="button solo-primary" disabled={rolling} onClick={() => void roll()}>
        <Dices size={18} aria-hidden="true" />{rolling ? t('Rolando…', 'Rolling…') : p.id === 'caravanOffer' ? t('Rolar localização e causa', 'Roll location and cause') : p.id === 'corruptedOffer' ? t('Rolar distância e direção', 'Roll distance and direction') : surveyRoll ? t('Rolar', 'Roll') + ' ' + t(...surveyLabel(surveyRoll.key, p.survey)) + ' · ' + expression : t('Rolar', 'Roll') + ' ' + expression}
      </button>}
      {p.id !== 'dungeonTension' && !p.fromGuardhouse && !p.journeyReview && !p.redSearch && !p.harvest && !(hunting && (p.tactical || p.check)) && !(dragon && p.tactical) && !p.named && !p.recruit && p.face === undefined && !p.faces && !p.settlementRolls && !p.chamberRolls?.length && !p.warband?.followers.length && !p.warband?.names?.length && !surveyOutput && (!fixedRoster || !p.tactical) && <button type="button" className="text-button solo-cancel" disabled={rolling}
        onClick={() => send({ type: 'cancel' })}>{t('Cancelar', 'Cancel')}</button>}
    </div>
    {waitForRoll && (p.id === 'guardhouse' || p.id === 'expeditionOffer' || p.id === 'infestationOffer' || p.id === 'recoveryOffer' || p.id === 'dungeonContractSpoils' || composing && p.id !== 'wagonBattle' || surveyRoll && (p.id === 'dungeonTension' || p.survey?.secretRoom || ordinaryDungeonType(state.current))) && <PhysicalDungeonDice
      count={dice} sides={sides} busy={rolling} expression={expression} record={roll} />}
  </div>
}




