import { moveGmToken, removeGmEnemy } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmEnemy } from '@vagabond/domain/gm-table'
import { sessionCriteria } from '@vagabond/rulebook/session-xp'
import type { SessionCriterion } from '@vagabond/rulebook/session-xp'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { combatStep, combatTerrain, movementSpentAction } from './combat-movement'
import type { CombatDestination, CombatDisplacement, CombatMovement, CombatStep, Terrain } from './combat-movement'
import { applyAttackToBoard, attackHits, attackSummary, isAttackCheck, isConsecratableWeapon, luckSpent, undeadTarget, validAttackDamage } from './hero-attack'
import type { AttackCheck, AttackLog } from './hero-attack'
import { applyCastToBoard, castLuckSpent, castRequiresReview, castSummary, isCastDamage, isTacticalCast, validCastDamage, validCastTargets } from './spell-cast'
import type { CastDamage, TacticalCast } from './spell-cast'
import { feetPerSquare, formatTravelDistance } from '@vagabond/domain/distance'
import { assignments, contacts, encounterProfiles, pick, procedures, roadEvents, roomSituations, settlements, siteEvents, sites, townEvents } from './catalog'
import type { ProcedureId, Text } from './catalog'
import { complicationResult, complicationText, isStorm, isWeatherCode, npcReaction, paces, weatherNames } from './travel'
import type { Pace, WeatherCode } from './travel'
import { checkPassed, checkTotal, isCheckRoll } from './checks'
import type { CheckRoll } from './checks'
import { activeEnemy, canTakeHeroAction, finishCriticalAction, recordRelentless, relentlessDice, swiftTurnDue } from './opposition'
import type { Opposition as OppositionTurn } from './opposition'
import { borderPass, borderPatrol, dispatchCargo, dispatchDestination, dispatchTitle, dwarvenCapital, enemyRealms, enemyRealmName, epicTitle, escortTitle, sacredEscortTitle, graveyardTitle, expeditionDestination, expeditionPossible, expeditionTitle, explorationDirections,
  chamberDefenders, dungeonDefenders, hostileRoster, icemarkChamber, investigationTitle, mainOrder, mainRecoveryReputation, mainReputation, mainTitles, missingPersonTitle, nearestAlliedCity, nearestAlliedFortress, nearestAlliedSettlement, nearestHut, nearestStones, provisionsTitle, iceMawRoster, iceMawTitle, purgeMawDice, purgeRoster, purgeTitle, recoveryEnemy, recoveryTitle, rollPercentile, warTargets } from './icemark-missions'
import type { EnemyGroup, MainKind, Opposition } from './icemark-missions'
import type { Realm } from './icemark-world'
import { isSewerKin, lostPetTitle, sewerEncounter, sewerEnemy, sewerPet, sewerRoomEvent, sewerTollSilver } from './icemark-sewers'
import type { SewerKin } from './icemark-sewers'
import { wagonBandits, wagonIncident, wagonRoad, wagonTerrain, wagonTitle } from './frostcrown'
import { canLocateCaravan, caravanIncident, caravanLastDay, caravanSite, caravanTitle, caravanWorkersAlive } from './caravan'
import { availableWarbandName, iceTrollTitle, infestationFamily, infestationRoster, infestationTitle, namedWarbandEnemy, warbandLeaderFace, warbandLeaderName, warbandName } from './icemark-warband'
import type { WarbandDraw, WarbandSightings } from './icemark-warband'
import { icemarkDistance, icemarkHexLabel } from './icemark-geometry'
import { settlementDice, settlementLayout, structureNames } from './icemark-settlements'
import type { Settlement } from './icemark-settlements'
import { doorId, ordinaryOverviewFor, passageIndex, secretPassage, sizeDiceLeft, specialRoom, tensionSegments } from './icemark-dungeons'
import type { SpecialDungeon, SpecialRoomPath, SpecialSurvey } from './icemark-dungeons'
import { cavernFamilyOn, cavernPurgeTrophy, dungeonContract, dungeonContractLoot, dungeonContractOffer, dungeonContractTrophy, dungeonLootSides, isDungeonContract, nightleechWarband, palaceFamilyOn, relicFamilyOn } from './icemark-dungeon-contracts'
import type { CavernFamily, DungeonContractKind, DungeonFamily, PalaceFamily, RelicFamily } from './icemark-dungeon-contracts'
import { canLocateCorrupted, corruptedFamily, corruptedGround, corruptedPack, corruptedSpoils, corruptedTitle, frosthide, frostRatRoster, nearbyRimehornGround, rimehornGround, rimehornHorn, rimehornName, rimehornQuota, rimehornTitle } from './icemark-hunts'
import { wolfHuntTitle, wolfPack } from './icemark-wolves'
import { stonesTitle, undeadSpoils } from './icemark-stones'
import { specialLoot } from './icemark-special-loot'
import { nearestTunnelGate, tunnelClearanceTitle, tunnelExit, tunnelMissionTitle, tunnelRoutes } from './icemark-tunnels'
import type { TunnelTransit } from './icemark-tunnels'
import { tunnelCampEvent, tunnelEvent } from './icemark-tunnel-events'
import type { TunnelFight } from './icemark-tunnel-events'
import { templeDragon } from './icemark-temples'
import { dayMinutes, firstHerdCheck, herdPercentage, herdRemaining, livestockTitle } from './livestock'
import { addQuestHerbs, aleTitle, forageTrouble, frostberryQuota, reservedHerbQuantity, hasAllHerbs, herbArea, herbAtRoll, herbDestination, herbMissionTitle, herbName, isForageKind } from './foraging'
import type { Herb, HerbStock } from './foraging'
import { justiceTitle, justiceWarrant } from './icemark-justice'
import { dungeonTrap, isSecretTrap } from './icemark-traps'
import { secretEventNumber, secretRoomEvent } from './icemark-secret-events'
import { doublesDungeonTension, specialRoomEvent } from './icemark-dungeon-events'
import { carriesRoomFind, roomFind } from './icemark-room-search'
import type { RoomSearch, RoomSearchReview } from './icemark-room-search'
import { hazardFailures, hazardJournal, hazardReady, hazardSummary, isHazardActors, isHazardSetup, nextHazardActor } from './hazards'
import type { Hazard, HazardActor, HazardSetup } from './hazards'
import { arrestResult, bribeSilver, detentionRelease, morningAfter, pickpocketBlocked, pickpocketEnds, pickpocketLabel, pickpocketQuantityDie, urbanDay } from './icemark-urban'
import type { BleedingDue, Detention, PickpocketAttempt, Pickpocketing, PickpocketReview, UrbanHistory, WoundTreatment } from './icemark-urban'
import { gameFromRoll, gameIn, harvestYield, isHuntTerrain, meatQuota, wildGame } from './hunting'
import type { Harvest, HuntTerrain, MeatDelivery, WildGame } from './hunting'
import { advanceBreather, advanceJourney, atLodging, innTotal, breatherUsed, failedDungeonCamp, isDungeonRest, shiftMinutes, untilNightfall } from './journey'
import type { BreatherReview, JourneyEffect, JourneyReview, JourneyStatus } from './journey'
import { allNamedIceguardDefeated, findIceguard, iceguardOn } from './icemark-people'
import type { NamedIceguard, NamedSightings } from './icemark-people'
import { courtPatron, recordAudience } from './icemark-patrons'
import type { SoloStatePatrons } from './icemark-patrons'
import type { DragonLootWave, DragonSpoil } from './dragon-occupation'
import { blackDragons, dragonHill, dragonDeadlineMinutes, dragonName, dragonProfile, dragonTitle, recoveredDragonScales } from './dragon-occupation'
import { recruitFee, recruitName } from './recruits'
import type { RecruitDraw, RecruitOffer } from './recruits'
import { advanceIcemarkRoute, distantTrollMountains, ordinaryDungeonType, icemarkAdjacent, icemarkLegUnits, icemarkBountyMountainBySettlement, icemarkHuntingTerrain, icemarkMountainBySettlement, icemarkLocationHex, icemarkOrigins, icemarkPlace, icemarkRoute, icemarkSites, iceMawPlains, icemarkTerrain, isIcemarkRoute, knownIcemarkPlaces, nearestMountainRegion, verifiedMountainHexes, verifiedRimehornTerrain, trollMountainsFrom, wolfHillBySettlement, woodForestFrom } from './icemark-world'

import { dustAt, woodAt, woodMissionTitle, woodQuota, woodTrouble } from './woodcutting'
import { leadFromTrail, redDragonGroup, redDragonTitle, trailSettlement } from './red-dragon-trail'
import type { TrailDraw } from './red-dragon-trail'
import { xryCity, blessedSackName, weaponBlessingTitle, weaponSackName, forbiddenRelicName, forbiddenRelicTitle, forbiddenTemple, plunderName, isMediationApproach, mediationApproaches, mediationFortress, mediationModifier, mediationRoles, mediationTitle, mediatorSkill } from './icemark-diplomacy'
import type { MediationApproach } from './icemark-diplomacy'
import { cursedFamily, cursedFixedRoster, cursedIncident, cursedSite, cursedTitle, mountainBountyTitle, shatteredMonolith } from './cursed-site'
import { fugitiveName, fugitiveSite, fugitiveTerrain, fugitiveTitle } from './fugitive'

export const sceneMinutes = 10
export { shiftMinutes } from './journey'
export const outcomes = ['success', 'failure', 'withdraw', 'bypass'] as const
export type Outcome = typeof outcomes[number]
export const outcomeLabels: Record<Outcome, Text> = {
  success: ['Êxito', 'Success'], failure: ['Fracasso', 'Failure'],
  withdraw: ['Retirada', 'Withdrawal'], bypass: ['Contornado', 'Bypassed'],
}

export const encounterEndings = {
  victory: { label: ['Vitória', 'Victory'], outcome: 'success' },
  defeat: { label: ['Derrota', 'Defeat'], outcome: 'failure' },
  enemySurrender: { label: ['Rendição aceita dos inimigos', 'Enemy surrender accepted'], outcome: 'success' },
  partySurrender: { label: ['Rendição da companhia', 'Party surrender'], outcome: 'failure' },
  escape: { label: ['Fuga da companhia', 'Party escape'], outcome: 'withdraw' },
  alternative: { label: ['Outra resolução', 'Other resolution'], outcome: undefined },
} as const satisfies Record<string, { label: Text; outcome?: Outcome }>
export type EncounterEnding = keyof typeof encounterEndings
export const isEncounterEnding = (value: unknown): value is EncounterEnding =>
  typeof value === 'string' && Object.hasOwn(encounterEndings, value)

type Resolution = { outcome?: Outcome; result?: number; note: string; scenes?: number; ending?: EncounterEnding; retreatTo?: string }
const xryTitle: Text = ['Vencer o torneio de Xry', 'Win the Xry tournament']
const xryAdvance = 25
export const xryStakes = [10, 15, 20] as const
const xryPrize = Math.floor(xryStakes.reduce((total, stake) => total + stake, 0) / 2)
export const isXryBet = (silver: number) => Number.isInteger(silver) && silver >= 5 && silver <= 20

export function xryMatch(faces?: readonly number[]) {
  if (faces?.length !== 4 || faces.some(face => !Number.isInteger(face) || face < 1 || face > 6)) return
  const player = faces[0]! * 10 + faces[1]!
  const opponent = faces[2]! * 10 + faces[3]!
  const rank = (value: number) => value === 21 ? 67 : value
  const result = player === opponent ? 'tie' : rank(player) > rank(opponent) ? 'win' : 'loss'
  return { player, opponent, result } as const
}

type Start = { type: 'begin'; id: ProcedureId; target?: string; speed?: number; navigator?: string; pace?: Pace; difficult?: true; guided?: true; trackWeather?: true; sourceWorld?: true; route?: string[]; managedJourney?: true; habitat?: HuntTerrain; geographicRetreat?: true; dungeonBacktrack?: true; patrolMarch?: true; companySize?: number; contractHunt?: true; escortContract?: true; guardhouseVersion?: GuardhouseVersion }
export type Command = Start | { type: 'startIcemark'; site: string; urbanSettlements?: true } | { type: 'roll'; face: number } | { type: 'rollPool'; faces: number[] } | { type: 'review'; resolution: Resolution }
  | { type: 'tunnelChoice'; payer?: string; key?: string }
  | { type: 'sewerChoice'; choice: 'fight' | 'withdraw' | 'paid'; payer?: string; key?: string; kin?: SewerKin }
  | { type: 'herbSurvey'; face: number }
  | { type: 'missingEscort'; escort: boolean }
  | { type: 'fugitiveRelocate'; site: string }
  | { type: 'redSearch'; faces: number[] }
  | { type: 'redDirection'; direction: number; distance: number }
  | { type: 'woodCheck'; roll: CheckRoll; assistants: string[] }
  | { type: 'woodSave'; roll: CheckRoll }
  | { type: 'woodReview'; key: string; dust: number }
  | { type: 'forageSickle'; hero: string; key: string }
  | { type: 'woodAxe'; hero: string; key: string }
  | { type: 'forageHerb'; faces: number[] }
  | { type: 'forageTrouble'; face: number }
  | { type: 'forageNote'; note: string }
  | { type: 'forageYield'; key: string; face: number; dust?: number }
  | { type: 'openDungeonPassage'; passage: number; note: string }
  | { type: 'mediationTerms'; approach: MediationApproach; payer?: string }
  | { type: 'xryBet'; hero: string; silver: number; key?: string }
  | { type: 'weaponCargo'; action: 'take' | 'bless'; hero: string; key?: string }
  | { type: 'selectWagonHex'; site: string }
  | { type: 'plunderCargo'; hero: string; key?: string }
  | { type: 'relicCustody'; action: 'take' | 'deposit'; hero: string; key?: string }
  | { type: 'consecrateWeapons'; weapons: { hero: string; weapon: string }[] }
  | { type: 'beginLockpick'; passage: number; key?: string }
  | { type: 'doorCheck'; passage: number; attempts: number; roll: CheckRoll; pressureKey?: string }
  | { type: 'tensionReview'; key: string; effects: TensionEffect[] }
  | { type: 'tensionApply'; key: string }
  | { type: 'dungeonTrap'; face: number; actors: HazardActor[] }
  | { type: 'secretSleeper'; face?: number; key?: string }
  | { type: 'roomSearchDice'; faces: number[] }
  | { type: 'roomSearchQuantity'; face: number }
  | { type: 'roomSearchReview'; review: RoomSearchReview }
  | { type: 'beginHazard'; hazard: HazardSetup }
  | { type: 'hazardHarm'; faces: number[] }
  | { type: 'hazardReview'; key: string; survive: string[]; luck?: { hero: string; value: number }[] }
  | { type: 'beginTreatment'; treatment: WoundTreatment }
  | { type: 'childMedicine'; roll: CheckRoll; key: string }
  | { type: 'childWithoutAid' }
  | { type: 'selectTrollMountain' | 'selectMawPlain' | 'selectRimehornHex'; site: string }
  | { type: 'bleedingApply'; key: string; hpLost: number; fallen?: true }
  | { type: 'pickpocketDraw'; face: number; quantity?: number }
  | { type: 'pickpocketQuantity'; face: number }
  | { type: 'pickpocketReview'; review: PickpocketReview }
  | { type: 'pickpocketApply'; key: string; fallen?: true; fatigue?: true }
  | { type: 'link' | 'unlink'; hero: string } | { type: 'note'; text: string } | { type: 'editNote'; index: number; text: string }
  | { type: 'mapBackground'; icemark: boolean } | { type: 'clock'; name: string; segments: number } | { type: 'tick'; index: number; filled: number }
  | { type: 'combatMove'; step: CombatDestination } | { type: 'combatRush'; step: CombatStep }
  | { type: 'combatTerrain'; point: GmPoint; terrain?: Terrain } | { type: 'combatDisplace'; move: CombatDisplacement }
  | { type: 'tactical'; board: GmEncounter; health?: CombatHealthEntry[]; opposition?: OppositionTurn }
  | { type: 'spellCheck'; cast: TacticalCast }
  | { type: 'spellReroll'; key: string; face: number }
  | { type: 'spellDamage'; key: string; damage: CastDamage }
  | { type: 'spellApply'; key: string }
  | { type: 'attackCheck'; attack: AttackCheck }
  | { type: 'attackReroll'; key: string; face: number }
  | { type: 'attackDamage'; key: string; damage: NonNullable<AttackCheck['damage']> }
  | { type: 'attackApply'; key: string; acted: boolean; zombie?: 'protect' | 'sunlight'; relentless?: number[] }
  | { type: 'checkRoll'; roll: CheckRoll; pressureKey?: string; spareLockpick?: true; forageAssistants?: string[] }
  | { type: 'recruitSearch'; draw: RecruitDraw }
  | { type: 'namedIceguard'; face: number }
  | { type: 'dragonSpoils'; draws: DragonSpoil[]; pack?: true }
  | { type: 'dragonLoot'; hero?: string }
  | { type: 'recruitAccept'; offer: string; hero: string }
  | { type: 'recruitDecline'; offer: string }
  | { type: 'encounterRoll'; check: 'distance' | 'reaction'; faces: number[] }
  | { type: 'journeyReview'; review: JourneyReview }
  | { type: 'breatherReview'; review: BreatherReview }
  | { type: 'huntSelect'; game: WildGame }
  | { type: 'huntLeave' }
  | { type: 'huntHarvest'; harvest: Harvest }
  | { type: 'meatDelivery' | 'woodDelivery'; delivery: MeatDelivery }
  | { type: 'confirm'; rewardId?: string; sessionXp?: true; tensionEvent?: true }
  | { type: 'weatherRolls'; faces: number[] }
  | { type: 'luckRoll'; key: string; face: number; die?: number; actor?: string }
  | { type: 'luckApply'; key: string }
  | { type: 'closeSession'; key: string; session: number; answers: SessionCriterion[]; party: string[] }
  | { type: 'cancel' | 'decline' | 'beginSession' }

export type TensionEffect = { hero: string; fatigue: number }
type TensionWear = { key: string; effects?: TensionEffect[] }

type CombatHealthEntry = { name: string; round: number; before: number; after: number }
type EncounterRolls = { distance?: number[]; reaction?: number[] }
type HeldEncounter = EncounterRolls & { movement?: CombatMovement; tactical?: GmEncounter; tacticalParty?: string[]; chamberRolls?: number[]; mawRolls?: number[]; warband?: WarbandDraw }
type TunnelThreat = HeldEncounter & { id: number; position: number; roster: EnemyGroup[]; moraleChecks?: string[] }
type TunnelClearance = { exit?: string; threats: TunnelThreat[]; cleared: number }
type Pending = Omit<Start, 'type'> & HeldEncounter & { tunnelThreat?: number; forageAssistants?: string[]; xryWager?: { hero: string; silver: number; key: string }; xryOpened?: true; mediationTerms?: MediationApproach; missingEscort?: boolean; redSearch?: TrailDraw[]; wood?: { assistants: string[]; saves?: CheckRoll[]; yield?: number; damage?: number; key?: string; dust?: number }; tunnelRoll?: number; tunnelChoice?: 'paid' | 'declined'; dungeonTrap?: { key: string; alarmCount?: number }; lockpick?: { passage: number; key: string; spare?: true }; restPressure?: string; roomSearch?: Omit<RoomSearch, 'check'> & { review?: RoomSearchReview }; tensionWear?: TensionWear; luckReroll?: { key: string; face: number; die?: number; actor?: string }; face?: number; faces?: number[]; settlementRolls?: number[]; survey?: SpecialSurvey; hazard?: Hazard; pickpocketing?: Pickpocketing; treatment?: WoundTreatment; childAid?: { key: string; healer: string; supply: 'bandage' }; childWithoutAid?: true; resolution?: Resolution; check?: CheckRoll; health?: CombatHealthEntry[]; opposition?: OppositionTurn; recruit?: RecruitOffer; named?: NamedIceguard['id']; dragonCount?: number; dragonSpoils?: DragonSpoil[]; dragonSpoilsPack?: true; dragonLoot?: { hero?: string }; fromGuardhouse?: true; journeyReview?: JourneyReview; breatherReview?: BreatherReview; expeditionRolls?: number[]; cursedRoute?: number[]; game?: WildGame; harvest?: Harvest; guardhouseNumber?: number; meatDelivery?: MeatDelivery; attack?: AttackCheck; attacks?: AttackLog[]; spellCast?: TacticalCast }
type Room = HeldEncounter & { altar?: true; depositedRelics?: string[]; face: number; outcome: Outcome; cleared: boolean; path?: SpecialRoomPath; survey?: SpecialSurvey; search?: RoomSearch; heldRoster?: EnemyGroup[] }
type Dungeon = { style: number; rooms: Room[]; special?: SpecialDungeon; entranceRoom?: Room }
export type Location = {
  id: string; name: Text; approach?: Text; description: Text; kind: 'settlement' | 'outdoors' | 'site'
  visited: boolean; destroyedMonolith?: true; hazardous?: boolean; terrain?: HuntTerrain; dungeon?: Dungeon; realm?: Realm; settlementType?: 'city' | 'fortress'; settlement?: Settlement
}
type MissionReward = { silver: number; reputation: number }
type FieldWarbandContract = { issuer: string; destination: string; guardCount?: number; hideout?: HeldEncounter; lootDue?: number; trophies?: number; reward: MissionReward }
type MissionRecord = { id: string; patron?: string; objectiveFound?: boolean; objectiveDone: boolean; status: 'active' | 'succeeded' | 'failed' | 'abandoned'; reputation?: number; paidSilver?: number;
  rewardId?: string; rewardParty?: string[]; rewardXp?: number; rewardPlace?: Text }
export type Mission = MissionRecord & (
  { kind?: undefined; assignment: number; fieldRoom?: number; reward?: MissionReward }
  | { kind: 'provisions'; issuer: string; reward: MissionReward }
  | { kind: 'investigation'; issuer: string; destination: string; discovery?: { site: string; at: number }; foes?: { site: string; face: number; held?: HeldEncounter }[]; reward: MissionReward }
  | { kind: 'recovery'; issuer: string; destination: string; foe: number; guardCount?: number; hideout?: HeldEncounter; reward: MissionReward }
  | { kind: 'purge'; issuer: string; destination: string; foe?: number; guardCount?: number; hideout?: HeldEncounter; reward: MissionReward }
  | { kind: 'infestation'; issuer: string; destination: string; direction: number; foe?: number; guardCount?: number; hideout?: HeldEncounter; fullTrollNames?: true; reward: MissionReward }
  | ({ kind: 'iceTrolls' } | { kind: 'wolves' } | { kind: 'graveyard' } | { kind: 'stones'; namedSpoils?: true }) & FieldWarbandContract
  | { kind: 'justice'; issuer: string; destination: string; warrant: NonNullable<ReturnType<typeof justiceWarrant>>;
      guardCount?: number; hideout?: HeldEncounter; reward: MissionReward }
  | { kind: DungeonContractKind; issuer: string; destination: string; guardCount?: number; hideout?: HeldEncounter;
      defeated?: true; lootDue?: number; trophies?: number; queenCarapace?: true; child?: 'saved' | 'dead'; priest?: 'saved' | 'dead'; plunder?: { hero: string; key: string }; relicFamily?: RelicFamily; palaceFamily?: PalaceFamily; cavernFamily?: CavernFamily; purgeRooms?: number[];
      wanted?: { id: string; name: string; alive: boolean }; reward: MissionReward }
  | { kind: 'expedition'; issuer: string; destination: string; direction: number; campedAt?: number; reward: MissionReward }
  | ({ kind: 'corruptedBeasts'; foe?: number } & FieldWarbandContract)
  | { kind: 'escort'; issuer: string; destination: string; sacred?: true; reward: MissionReward }
  | { kind: 'livestock'; issuer: string; destination: string; herdLosses: number; herdNextCheck: number; reward: MissionReward }
  | { kind: 'herbs'; issuer: string; destination: string; stock: HerbStock; reward: MissionReward }
  | ({ kind: 'frostcrown'; city: string; incident?: number } & FieldWarbandContract)
  | { kind: 'caravan'; issuer: string; destination: string; incident: number; acceptedAt: number; arrivedAt?: number;
      guardCount?: number; fight?: HeldEncounter; reward: MissionReward }
  | { kind: 'mediation'; issuer: string; destination: string; reward: MissionReward; mediator?: [number, number];
      opening?: CheckRoll; dispute?: { approach: MediationApproach; check: CheckRoll }; restedAt?: number }
  | { kind: 'xryTournament'; issuer: string; destination: string; purse: number; wins: number; returnedSilver?: number; reward: MissionReward }
  | { kind: 'weaponBlessing'; issuer: string; destination: string; reward: MissionReward;
      cargo?: { hero: string; key: string }; altarRoom?: number }
  | { kind: 'forbiddenRelic'; issuer: string; destination: string; reward: MissionReward;
      relic?: { hero: string; key: string }; altarRoom?: number }
  | { kind: 'ulrokRescue'; issuer: string; range: string[]; trail: string[]; destination?: string; reward: MissionReward;
      hideout?: HeldEncounter; guardCount?: number; hunterHp?: number; pursuit?: string;
      trophies?: number; drops?: Record<string, number>; namedDrops?: Record<string, number> }
  | ({ kind: 'cursedSite'; incident: number } | { kind: 'mountainBounty' } | { kind: 'fallenWarrior'; recoveredAt?: number }) & FieldWarbandContract
  | { kind: 'lostPet'; issuer: string; destination: string; pet: number; petRoom?: number; reward: MissionReward }
  | { kind: 'missingPerson'; issuer: string; destination: string; investigatedAt?: number; result?: 'absent' | 'found'; escort?: true; reward: MissionReward }
  | { kind: 'fugitive'; issuer: string; destination: string; phase: 'search' | 'confront' | 'custody'; guardCount?: number; fight?: HeldEncounter;
      prisoner?: { site: string; hp: number }; reward: MissionReward }
  | { kind: 'redDragons'; issuer: string; searched: string[]; clue?: string; destination?: string; guardCount?: number; fight?: HeldEncounter; reward: MissionReward }
  | { kind: 'ale'; issuer: string; berries: number; reward: MissionReward }
  | ({ kind: 'rimehornHunt'; hunted: string[]; horns: number; hides: number }) & FieldWarbandContract
  | { kind: 'iceMawAttack'; issuer: string; destination: string; guardCount?: number; hideout?: HeldEncounter; reward: MissionReward }
  | { kind: 'wood'; issuer: string; destination: string; cut: number; reward: MissionReward }
  | { kind: 'tunnels'; issuer: string; destination: string; crossedTo?: string; clearance?: TunnelClearance; reward: MissionReward }
  | { kind: 'dispatch'; issuer: string; destination: string; cargo: number; acceptedAt: number; ambushChecked?: true; reward: MissionReward }
  | { kind: 'dragon'; issuer: string; destination: string; deadline: number; reward: MissionReward;
      troops?: number; occupiedAt?: number; witnessedAt?: number; securedAt?: number;
      loot?: DragonLootWave[] }
  | { kind: 'border'; issuer: string; destination: string; emblems?: number; reward: MissionReward }
  | { kind: 'reprisal' | 'strongholds'; issuer: string; marks: Record<Opposition, number>; emblems: number;
      watch?: { site: string; day: number }; patrolSite?: string; reward: MissionReward }
  | { kind: 'epic'; issuer: string; reward: MissionReward }
)
type FugitiveMission = Extract<Mission, { kind: 'fugitive' }>
type CaravanMission = Extract<Mission, { kind: 'caravan' }>
type ClearanceMission = Extract<Mission, { kind: 'tunnels' }> & { clearance: TunnelClearance }
type Weather = { code: WeatherCode; origin: string; affected: string[]; sides: 4 | 6; next: number }
export { sessionCriteria }
export type { SessionCriterion }
type SessionAward = { key: string; session: number; answers: SessionCriterion[]; party: string[]; place?: Text }
export type JournalEntry = { at: number; session: number; elapsed?: number; countdown?: 4 | 6; place?: Text; faces?: number[]; settlementDice?: 6 | 10; rewardDie?: 10; lootDie?: 6 | 10; chamberRolls?: number[]; mawRolls?: number[]; survey?: SpecialSurvey; percentile?: number; code?: number; title: Text; detail?: Text; reminder?: Text; id?: ProcedureId; face?: number; result?: number; outcome?: Outcome; ending?: EncounterEnding; check?: CheckRoll; encounterRolls?: EncounterRolls
  redSearch?: TrailDraw[]; forageAssistants?: string[]; wood?: { yield?: number; damage?: number; saves?: CheckRoll[]; assistants: string[] }; roomSearch?: RoomSearch; expeditionRolls?: number[]; warband?: WarbandDraw; breather?: BreatherReview['effects']; tensionEffects?: TensionEffect[]; luckReroll?: { sides: 6 | 20; before: number; after: number }; questAward?: 'legacy' | 'session'; hazard?: { name: string; sides: number; faces?: number[]; members: ReturnType<typeof hazardJournal> }; patron?: string; actor?: string; effectKey?: string; recruit?: RecruitOffer; dragonSpoils?: DragonSpoil[]; journeyEffects?: JourneyEffect[]; tactical?: { rounds: number; enemies: { name: string; hp: number; maxHp: number }[]; health?: CombatHealthEntry[]; attacks?: AttackLog[]; opposition?: OppositionTurn['log'] }; note?: string; editable?: true }
type Travel = { target: string; distance: number; route?: string[] }
export type SoloState = {
  minute: number; session: number; locations: Location[]; current?: string; previous?: string; enteredFrom?: string; inside: boolean; room?: number; eventDue: boolean
  travelCheck?: { from: string; pace: Pace; code?: number; previousTravel?: Travel; newVisits?: string[]; enteredFrom?: string; redSearch?: TrailDraw[]; ulrokTrail?: string[]; ulrokMountains?: true }
  party: string[]; navigator?: string; travel?: Travel; travelShifts: number; journey?: Record<string, JourneyStatus>
  tunnel?: TunnelTransit
  woodShaken?: Record<string, number>
  missions: Mission[]; reputation: number; pending?: Pending; journal: JournalEntry[]; icemark?: boolean; geographicHome?: string; icemarkReputation?: true; urbanSettlements?: true
  sessionAwards?: SessionAward[]
  clocks: { name: string; segments: number; filled: number }[]; weather: Weather[]
  urbanHistory?: UrbanHistory; detentions?: Record<string, Detention>; bleedingDue?: BleedingDue[]
  guardhouseDraws?: Record<string, number>
  patrons?: SoloStatePatrons; namedIceguards?: NamedSightings; frontierGuard?: NamedIceguard['id']; namedWarbands?: WarbandSightings
  frontierSurvivors?: { site: string; roster: EnemyGroup[] }
  artifacts?: string[]; artifactBattles?: Record<string, HeldEncounter>
  consecrations?: Record<string, string[]>
}

export function sessionQuestAlreadyRewarded(state: SoloState) {
  const completed = state.journal.filter(entry => entry.session === state.session && entry.questAward)
  return completed.some(entry => entry.questAward === 'legacy') && !completed.some(entry => entry.questAward === 'session')
}

const hub = 'home'
const crossing = 'crossing'
const text = (pt: string, en: string): Text => [pt, en]
export const initialState = (icemarkReputation?: true): SoloState => ({
  minute: shiftMinutes, session: 1, locations: [], inside: false, eventDue: false,
  party: [], travelShifts: 0, missions: [], reputation: 0, journal: [], clocks: [], weather: [], icemarkReputation,
})
export const locationFor = (state: SoloState, id?: string) => state.locations.find(location => location.id === id) ?? (state.geographicHome ? icemarkPlace(id) : undefined)
export const terrainAt = (state: SoloState, id = state.current) => locationFor(state, id)?.terrain ?? icemarkTerrain(id)
export function huntingTerrain(state: SoloState, id = state.current): HuntTerrain | undefined {
  if (!id) return
  const known = terrainAt(state, id)
  if (isHuntTerrain(known)) return known
  if (state.geographicHome) return icemarkHuntingTerrain(id) || undefined
  const mission = state.missions.find(entry => entry.kind === undefined && entry.id === id)
  const habitat: readonly HuntTerrain[] = ['plains', 'forest', 'hill', 'plains', 'forest', 'hill']
  return mission?.kind === undefined && mission ? habitat[mission.assignment] ?? 'plains' : 'plains'
}
export const hasGeographicRetreat = (id: ProcedureId) =>
  id === 'borderBattle' || id === 'dragonBattle' || id === 'dispatchAmbush' || id !== 'graveyardBattle' && isContractBattle(id) || id === 'event' || id === 'hunt' || id === 'woodcut'

export function usesDungeonBacktrack(state: SoloState, id: ProcedureId) {
  return !!state.geographicHome && state.inside && (id === 'explore' || id === 'artifactBattle' || id === 'dungeonContractBattle' || id === 'leave')
}

export const dungeonBacktrackTitle = text('Voltar à entrada', 'Return to the entrance')
export const wantedBattleTitle = text('Enfrentar o bandido procurado', 'Face the wanted bandit')

export function retreatDestinations(state: SoloState, id?: ProcedureId) {
  if (!state.geographicHome || state.inside || !id || !hasGeographicRetreat(id)) return []
  const neighbors = icemarkAdjacent(state.current)
  const entry = state.enteredFrom ?? state.previous
  return [...neighbors.filter(place => place === entry), ...neighbors.filter(place => place !== entry)]
    .map(place => locationFor(state, place)!)
}

export const missionHub = (state: SoloState) => state.geographicHome ?? hub
export const activeMission = (state: SoloState) => state.missions.find(mission => mission.status === 'active')
type DungeonContractMission = Extract<Mission, { kind: DungeonContractKind }>
export const isDungeonMission = (mission?: Mission): mission is DungeonContractMission =>
  isDungeonContract(mission?.kind)
export function dungeonMissionFamily(mission: DungeonContractMission): DungeonFamily | undefined {
  if (mission.kind === 'ruinRelic') return mission.relicFamily
  if (mission.kind === 'palacePurge') return mission.palaceFamily
  if (mission.kind === 'cavernPurge') return mission.cavernFamily
  const contract = dungeonContract(mission.kind)
  if ('family' in contract) return contract.family
}

const requiresDungeonClearance = (mission: DungeonContractMission) =>
  mission.kind === 'cavernPurge' || mission.kind === 'templePurge' || mission.kind === 'nightleechPurge' || mission.kind === 'frostRatPurge'

function dungeonClearanceAt(state: SoloState, mission = activeMission(state)) {
  if (isDungeonMission(mission) && requiresDungeonClearance(mission) && state.current === mission.destination
    && (mission.kind !== 'cavernPurge' || mission.cavernFamily)) return mission
}

function sewerPlagueAt(state: SoloState) {
  const mission = dungeonClearanceAt(state)
  return mission?.kind === 'frostRatPurge' ? mission : undefined
}

function heldRoomEncounter(room: Room | undefined, survey: SpecialSurvey) {
  if (room && !room.cleared && (!survey.plague || room.survey?.plague === survey.plague)) return room
}

function dungeonMissionAt(state: SoloState, mission = activeMission(state)) {
  return state.inside ? dungeonClearanceAt(state, mission) ?? leaderMissionAt(state, mission) : undefined
}

function leaderMissionAt(state: SoloState, mission = activeMission(state)) {
  if (state.inside && isDungeonMission(mission) && !isLastChamberRecovery(mission) && !requiresDungeonClearance(mission) && state.current === mission.destination
    && currentLocation(state)?.dungeon?.special?.final === (state.room ?? -1)) return mission
}
type MainMission = Extract<Mission, { kind: MainKind }>
type TheaterMission = Extract<Mission, { kind: 'reprisal' | 'strongholds' }>
const isMainMission = (mission?: Mission): mission is MainMission =>
  Boolean(mission?.kind && mainOrder.includes(mission.kind as MainKind))
export const warQuota = (mission: TheaterMission) => mission.kind === 'reprisal' ? 5 : 1
export const missionIssuer = (state: SoloState, mission?: Mission) => mission?.kind ? mission.issuer : missionHub(state)
export function fieldObjectiveAt(state: SoloState, mission = activeMission(state)) {
  if (!state.inside || !mission || mission.kind || mission.objectiveDone || mission.id !== state.current) return
  const dungeon = currentLocation(state)?.dungeon
  const room = state.room === undefined ? undefined : dungeon?.rooms[state.room]
  if (dungeon?.special && room?.cleared && (mission.fieldRoom === undefined || mission.fieldRoom === state.room)) return mission
}

const isRescueAid = (id?: ProcedureId) => id === 'recoverChild' || id === 'recoverPriest'

function isLastChamberRecovery(mission?: Mission): mission is DungeonContractMission & { kind: 'priestRescue' | 'palacePlunder' } {
  return mission?.kind === 'priestRescue' || mission?.kind === 'palacePlunder'
}

function lastChamberMissionAt(state: SoloState, site = currentLocation(state), mission = activeMission(state)) {
  if (site && isLastChamberRecovery(mission) && !mission.objectiveDone && mission.destination === site.id) return mission
}

function lastChamberRecovery(state: SoloState) {
  const dungeon = currentLocation(state)?.dungeon
  const room = state.room === undefined || state.room === -1 ? dungeon?.entranceRoom : dungeon?.rooms[state.room]
  if (state.inside && dungeon?.special?.final === (state.room ?? -1) && room?.cleared && !room.heldRoster) {
    return lastChamberMissionAt(state)
  }
}

function canAidPatient(state: SoloState, id?: ProcedureId) {
  if (id === 'recoverPriest') return lastChamberRecovery(state)?.kind === 'priestRescue'
  const mission = id === 'recoverChild' ? dungeonMissionAt(state) : undefined
  return Boolean(mission?.kind === 'iceWidow' && mission.defeated && !mission.objectiveDone)
}

function awaitingChamberContract(state: SoloState, site: Location, index?: number) {
  const mission = activeMission(state)
  return isDungeonMission(mission) && !isLastChamberRecovery(mission) && !requiresDungeonClearance(mission) && !mission.defeated && mission.destination === site.id
    && index !== undefined && site.dungeon?.special?.final === index
}

function dungeonDeliveryDice(mission: DungeonContractMission) {
  if (mission.kind === 'palacePurge' || mission.kind === 'templePurge' || mission.kind === 'palacePlunder') return 0
  if (mission.kind === 'priestRescue') return Number(mission.priest === 'saved')
  return mission.kind === 'iceWidow' ? Number(mission.child === 'saved') : mission.trophies ?? 0
}

function friendlyMissionTargets(state: SoloState, issuer: string) {
  return [...new Set([issuer, ...knownIcemarkPlaces.filter(site => friendlySettlement(locationFor(state, site.id))).map(site => site.id)])]
}

export const missionTitle = (mission: Mission) => !mission.kind ? assignments[mission.assignment]!.title
  : mission.kind === 'expedition' ? expeditionTitle
  : mission.kind === 'recovery' ? recoveryTitle : mission.kind === 'purge' ? purgeTitle : mission.kind === 'infestation' ? infestationTitle
    : mission.kind === 'justice' ? justiceTitle
    : mission.kind === 'iceTrolls' ? iceTrollTitle
    : mission.kind === 'wolves' ? wolfHuntTitle
    : mission.kind === 'corruptedBeasts' ? corruptedTitle
    : mission.kind === 'frostcrown' ? wagonTitle
    : mission.kind === 'stones' ? stonesTitle
    : isDungeonMission(mission) ? dungeonContract(mission.kind).title
    : mission.kind === 'escort' ? mission.sacred ? sacredEscortTitle : escortTitle
    : mission.kind === 'graveyard' ? graveyardTitle
    : mission.kind === 'livestock' ? livestockTitle
    : mission.kind === 'herbs' ? herbMissionTitle
    : mission.kind === 'missingPerson' ? missingPersonTitle
    : mission.kind === 'lostPet' ? lostPetTitle
    : mission.kind === 'caravan' ? caravanTitle
    : mission.kind === 'mediation' ? mediationTitle
    : mission.kind === 'ale' ? aleTitle
    : mission.kind === 'iceMawAttack' ? iceMawTitle
    : mission.kind === 'rimehornHunt' ? rimehornTitle
    : mission.kind === 'xryTournament' ? xryTitle
    : mission.kind === 'weaponBlessing' ? weaponBlessingTitle
    : mission.kind === 'forbiddenRelic' ? forbiddenRelicTitle
    : mission.kind === 'cursedSite' ? cursedTitle
    : mission.kind === 'mountainBounty' ? mountainBountyTitle
    : mission.kind === 'ulrokRescue' ? text('Resgatar o caçador dos Ulroks', 'Rescue the hunter from the Ulroks')
    : mission.kind === 'fallenWarrior' ? text('Recuperar o corpo do guerreiro', 'Recover the warrior’s body')
    : mission.kind === 'fugitive' ? fugitiveTitle
    : mission.kind === 'redDragons' ? redDragonTitle
    : mission.kind === 'wood' ? woodMissionTitle
    : mission.kind === 'tunnels' ? mission.clearance ? tunnelClearanceTitle : tunnelMissionTitle
    : mission.kind === 'dispatch' ? dispatchTitle : mission.kind === 'provisions' ? provisionsTitle
    : mission.kind === 'investigation' ? investigationTitle : mission.kind === 'epic' ? epicTitle : mission.kind === 'dragon' ? dragonTitle : mainTitles[mission.kind]
export function missionTargets(state: SoloState, mission?: Mission) {
  if (!mission) return []
  if (isDungeonMission(mission)) return !mission.objectiveDone ? [mission.destination]
    : mission.kind === 'ruinRelic' || isLastChamberRecovery(mission) ? [mission.issuer]
      : mission.kind === 'frostRatPurge' ? [mission.destination] : friendlyMissionTargets(state, mission.issuer)
  if (mission.kind === 'frostcrown') return [mission.objectiveDone ? mission.issuer : mission.destination]
  if (mission.kind === 'corruptedBeasts') return mission.objectiveDone && !mission.lootDue ? friendlyMissionTargets(state, mission.issuer) : [mission.destination]
  if (mission.kind === 'justice' || mission.kind === 'wolves' || mission.kind === 'iceTrolls' || mission.kind === 'stones') {
    if (!mission.objectiveDone) return [mission.destination]
    return mission.kind === 'iceTrolls' ? [mission.issuer] : friendlyMissionTargets(state, mission.issuer)
  }
  if (mission.kind === 'livestock' || mission.kind === 'escort') return mission.objectiveDone ? [mission.destination, mission.issuer] : [mission.destination]
  if (mission.kind === 'missingPerson') return [mission.result ? mission.issuer : mission.destination]
  if (mission.kind === 'mediation') return [mission.objectiveDone ? mission.issuer : mission.destination]
  if (mission.kind === 'ale') return mission.objectiveDone ? [mission.issuer] : []
  if (mission.kind === 'rimehornHunt') return [mission.objectiveDone ? mission.issuer : mission.destination]
  if (mission.kind === 'iceMawAttack') return [mission.objectiveDone ? mission.issuer : mission.destination]
  if (mission.kind === 'xryTournament') return [mission.destination]
  if (mission.kind === 'weaponBlessing') return [mission.cargo && !mission.objectiveDone ? mission.destination : mission.issuer]
  if (mission.kind === 'forbiddenRelic') return mission.objectiveDone ? friendlyMissionTargets(state, mission.issuer)
    : [mission.relic ? mission.destination : mission.issuer]
  if (mission.kind === 'ulrokRescue') return mission.pursuit ? [mission.pursuit]
    : mission.objectiveDone ? friendlyMissionTargets(state, mission.issuer)
      : mission.destination ? [mission.destination] : nextUlrokMountains(state, mission)
  if (mission.kind === 'cursedSite' || mission.kind === 'fallenWarrior') return [mission.objectiveDone ? mission.issuer : mission.destination]
  if (mission.kind === 'mountainBounty') return mission.objectiveDone ? friendlyMissionTargets(state, mission.issuer) : [mission.destination]
  if (mission.kind === 'lostPet' || mission.kind === 'graveyard') return [mission.destination]
  if (mission.kind === 'fugitive') return mission.phase === 'custody'
    ? friendlyMissionTargets(state, mission.issuer).filter(id => locationFor(state, id)?.realm === 'dwarven') : [mission.destination]
  if (mission.kind === 'redDragons') return mission.objectiveDone ? friendlyMissionTargets(state, mission.issuer)
    : mission.destination ? [mission.destination] : mission.clue ? [mission.clue] : []
  if (mission.kind === 'wood') return mission.cut >= woodQuota ? [mission.issuer] : [mission.destination]
  if (mission.kind === 'herbs' || mission.kind === 'tunnels') return mission.objectiveDone ? [mission.issuer] : [mission.destination]
  if (mission.objectiveDone) return [missionIssuer(state, mission)]
  if (!mission.kind) return [mission.id]
  if (mission.kind === 'provisions') return [mission.issuer]
  if (mission.kind === 'investigation') return mission.foes?.length ? mission.foes.map(foe => foe.site) : [mission.destination]
  if (mission.kind === 'border' || mission.kind === 'dispatch' || mission.kind === 'dragon' || mission.kind === 'expedition' || mission.kind === 'recovery' || mission.kind === 'purge' || mission.kind === 'infestation' || mission.kind === 'caravan') return [mission.destination]
  if (mission.kind === 'epic') return icemarkSites.filter(site => !state.artifacts?.includes(site))
  const sites = warTargets[mission.kind]
  return enemyRealms.flatMap(realm => mission.marks[realm] >= warQuota(mission) ? [] : sites[realm])
}

export function expeditionCamp(state: SoloState, mission = activeMission(state)) {
  if (mission?.kind !== 'expedition' || mission.objectiveDone || state.current !== mission.destination || state.inside || state.travel) return
  // Icemark assigns camp to the final quarter. The Solo calendar starts it at 18:00.
  return { mission, waitMinutes: untilNightfall(state.minute) }
}

export function patrolNeedsTravel(state: SoloState, mission = activeMission(state)) {
  return mission?.kind === 'reprisal' && !!mission.patrolSite && mission.patrolSite === state.current
}

export function investigationFoe(state: SoloState, mission = activeMission(state)) {
  return mission?.kind === 'investigation' ? mission.foes?.find(foe => foe.site === state.current) : undefined
}

export function currentMissionGoal(state: SoloState, mission?: Mission) {
  if ((mission?.kind === 'herbs' || mission?.kind === 'ale') && forageMissionAt(state)?.id === mission.id) return state.current
  return missionTargets(state, mission).filter(id => id !== state.current || !patrolNeedsTravel(state, mission)).sort((a, b) => icemarkRoute(state.current, a).length - icemarkRoute(state.current, b).length)[0]
}

export function mainStage(state: SoloState) {
  let stage = 0
  for (const mission of state.missions) {
    if (!isMainMission(mission)) continue
    if (mission.status === 'failed' || mission.status === 'abandoned') stage = 0
    if (mission.status === 'succeeded') stage = mainOrder.indexOf(mission.kind) + 1
  }
  return stage
}

export const borderCompleted = (state: SoloState) => mainStage(state) >= 1
export const epicCompleted = (state: SoloState) => state.missions.some(mission => mission.kind === 'epic' && mission.status === 'succeeded')
export const standardMissionReward = (reputation: number) => reputation < 6
  ? { silver: 20, reputation: 1 } : reputation < 16 ? { silver: 25, reputation: 2 } : { silver: 30, reputation: 3 }

const reputationLabel = (change: number) => change > 0 ? '+' + change : change < 0 ? '−' + -change : '0'
const nextReputation = (state: SoloState, change: number) =>
  state.icemarkReputation ? Math.max(0, state.reputation + change) : state.reputation + change

type DragonMission = Extract<Mission, { kind: 'dragon' }>
const isDragon = (mission?: Mission): mission is DragonMission => mission?.kind === 'dragon'
export function occupiedByDragons(state: SoloState, site?: string): DragonMission | undefined {
  return state.missions.find((mission): mission is DragonMission => isDragon(mission) && mission.issuer === site
    && mission.occupiedAt !== undefined && mission.securedAt === undefined)
}
export function dragonBattleAt(state: SoloState) {
  if (state.travel || state.tunnel) return
  const occupied = occupiedByDragons(state, state.current)
  const mission = activeMission(state)
  return occupied ?? (isDragon(mission) && !mission.objectiveDone && state.current === mission.destination ? mission : undefined)
}
const guardhouseMission = (faces?: number[]) => faces && Math.ceil(rollPercentile(faces) / 2)
const guardhouseVersions = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36] as const
type GuardhouseVersion = typeof guardhouseVersions[number]
export const isGuardhouseVersion = (value: unknown): value is GuardhouseVersion =>
  typeof value === 'number' && guardhouseVersions.some(version => version === value)
export const currentGuardhouseVersion = guardhouseVersions.at(-1)!
const contractVersion = (value: Pick<Start, 'escortContract' | 'guardhouseVersion'>) => value.guardhouseVersion ?? (value.escortContract ? 1 : 0)
const restoredContract = (state: SoloState, version: number = currentGuardhouseVersion) => {
  const number = state.guardhouseDraws?.[state.current!]
  return number === 13 || number === 11 && nearestAlliedFortress(state.current!, state.locations)
    || number === 1 && version >= 1 && nearestAlliedCity(state.current!, state.locations)
    || number === 2 && version >= 2 && expeditionPossible(state.current)
    || number === 3 && version >= 3 && nearestHut(state.current)
    || number === 5 && version >= 4 && icemarkMountainBySettlement.has(state.current!)
    || number === 6 && version >= 5 && expeditionPossible(state.current, 10)
    || dungeonContractOffer(number, state.current, version)
    || number === 14 && version >= 10 && nearestHut(state.current)
    || number === 15 && version >= 11 && trollMountainsFrom(state.current).length
    || number === 18 && version >= 14 && wolfHillBySettlement.has(state.current!)
    || number === 20 && version >= 16 && nearestAlliedSettlement(state.current!, state.locations)
    || number === 21 && version >= 17 || number === 22 && version >= 18 && nearestStones(state.current)
    || (number === 23 && version >= 19 || number === 49 && version >= 36) && nearestTunnelGate(state.current)
    || number === 24 && version >= 20 && woodForestFrom(state.current)
    || number === 25 && version >= 21
    || number === 26 && version >= 22 && fugitiveSite(state.current!, 1)
    || number === 27 && version >= 23 && nearestAlliedCity(state.current!, state.locations)
    || number === 45 && version >= 34 && canLocateCorrupted(state.current)
    || number === 48 && version >= 35 && wagonRoad(state.current)
    || number === 29 && version >= 25 && canLocateCaravan(state.current)
    || number === 30 && version >= 26 && lostPetCity(state)
    || number === 31 && version >= 27 && nearestAlliedCity(state.current!, state.locations)
    || number === 32 && version >= 27
    || number === 33 && version >= 28
    || number === 34 && version >= 28 && icemarkBountyMountainBySettlement.has(state.current!)
    || number === 35 && version >= 29 && mediationFortress(state.current)
    || number === 36 && version >= 29 && forbiddenTemple(state.current)
    || number === 37 && version >= 30 && distantTrollMountains(state.current).length
    || number === 38 && version >= 30 && nearestMountainRegion(state.current).length
    || number === 39 && version >= 31 && forbiddenTemple(state.current)
    || number === 40 && version >= 31 && xryCity(state.current)
    || number === 41 && version >= 32
    || number === 42 && version >= 32 && iceMawPlains(state.current).length
    || number === 44 && version >= 33 && rimehornGround(state.current)
    || number === 50 && version >= 36 && dragonHill(state.current, true) ? number : undefined
}

function lostPetCity(state: SoloState) {
  const place = currentLocation(state)
  return place?.settlementType === 'city' && friendlySettlement(place) ? place
    : state.current && nearestAlliedCity(state.current, state.locations)
}

function dragonClaimAt(state: SoloState) {
  return state.missions.find((mission): mission is DragonMission => isDragon(mission) && mission.issuer === state.current
    && mission.securedAt !== undefined && mission.status !== 'succeeded')
}
const currentLocation = (state: SoloState) => locationFor(state, state.current)
function roomIndex(dungeon: Dungeon) {
  const unresolved = dungeon.rooms.findIndex(room => !room.cleared)
  return unresolved < 0 ? dungeon.rooms.length : unresolved
}
export function dungeonPassages(state: SoloState) {
  const place = currentLocation(state)
  const dungeon = place?.dungeon
  const special = dungeon?.special
  if (!special || !place || !state.inside) return []
  const current = state.room === undefined ? undefined : dungeon.rooms[state.room]
  const opened = current?.path?.opened ?? (current ? undefined : special.entranceOpened)
  const paths = specialRoom(place.id, current?.face ?? special.entrance, current?.path?.passage).passages
    .map((kind, index) => ({ kind, index }))
  const search = (current ?? dungeon.entranceRoom)?.search
  if (roomFind(search?.dice, search?.secret)?.revealsSecret) paths.push({ kind: 'locked', index: secretPassage })
  return paths.map(({ kind, index }) => {
    const link = dungeon.rooms.findIndex(room => room.path?.parent === state.room && room.path?.passage === index)
    return { kind, index, room: link === -1 ? undefined : link, open: kind === 'open' || link !== -1 || !!opened?.includes(index),
      attempt: special.attempts?.[doorId(state.room, index)] }
  }).filter(passage => special.final === undefined || passage.room !== undefined || passage.index === secretPassage)
}

function altarRoomAt(state: SoloState, allowBypass = false) {
  if (!state.inside || ordinaryDungeonType(state.current) !== 'temple') return
  const site = currentLocation(state)
  const dungeon = site?.dungeon
  const room = state.room === undefined ? dungeon?.entranceRoom : dungeon?.rooms[state.room]
  const accessible = (room: Room | undefined) => room && (room.cleared || room.altar) && (allowBypass || room.outcome !== 'bypass' || room.altar)
  if (!site || !dungeon || !room || !allowBypass && !accessible(room)) return
  const hasAltar = (room: Room | undefined) => room && accessible(room)
    && (room.altar || specialRoom(site.id, room.face, room.path?.passage).altar)
  const mission = activeMission(state)
  const blessing = mission?.kind === 'weaponBlessing' && mission.destination === site.id && !mission.objectiveDone
  const finalAltar = (blessing || mission?.kind === 'forbiddenRelic' && mission.destination === site.id && !mission.objectiveDone)
    && dungeon.special?.final === (state.room ?? -1) && ![dungeon.entranceRoom, ...dungeon.rooms].some(hasAltar)
  if (hasAltar(room) || allowBypass && specialRoom(site.id, room.face, room.path?.passage).altar || finalAltar) return room
}

export function xryTournamentAt(state: SoloState) {
  const mission = activeMission(state)
  if (mission?.kind === 'xryTournament' && mission.destination === state.current && !state.inside && !state.travel) return mission
}

export function willCompleteXry(state: SoloState) {
  const tournament = xryTournamentAt(state)
  return state.pending?.id === 'xry' && !!tournament && tournament.wins === xryStakes.length - 1
    && xryMatch(state.pending.faces)?.result === 'win'
}

export function weaponBlessingAt(state: SoloState) {
  const mission = activeMission(state)
  if (mission?.kind === 'weaponBlessing' && mission.cargo && !mission.objectiveDone && state.party.includes(mission.cargo.hero)
    && mission.destination === state.current && altarRoomAt(state, true)) return mission.cargo
}

export function templeAltarAt(state: SoloState) {
  return !state.pending && Boolean(altarRoomAt(state))
}

export const altarRelicCount = (state: SoloState) => altarRoomAt(state)?.depositedRelics?.length ?? 0

function recordAltar(state: SoloState, room: Room) {
  const site = currentLocation(state)!
  const dungeon = site.dungeon!
  return updateLocation(state, { ...site, dungeon: state.room === undefined ? { ...dungeon, entranceRoom: room }
    : { ...dungeon, rooms: dungeon.rooms.map((entry, index) => index === state.room ? room : entry) } })
}

export function consecratedWeaponsFor(state: SoloState, hero: string): readonly string[] {
  return state.consecrations && Object.hasOwn(state.consecrations, hero) ? state.consecrations[hero]! : []
}

export function inSecretRoom(state: SoloState) {
  return state.inside && state.room !== undefined
    && currentLocation(state)?.dungeon?.rooms[state.room]?.path?.passage === secretPassage
}

function openDungeonPath(dungeon: Dungeon, room: number | undefined, passage: number) {
  const special = { ...dungeon.special! }
  if (room === undefined) return { ...dungeon, special: { ...special, entranceOpened: [...(special.entranceOpened ?? []), passage] } }
  const rooms = [...dungeon.rooms]
  const current = rooms[room]!
  rooms[room] = { ...current, path: { ...current.path!, opened: [...(current.path?.opened ?? []), passage] } }
  return { ...dungeon, rooms, special }
}

function ordinaryDungeon(site?: Location) {
  const type = ordinaryDungeonType(site?.id)
  return type && site?.dungeon?.special?.[type]
}

function ordinaryPopulation(site: Location, survey: SpecialSurvey) {
  if (ordinaryDungeonType(site.id) === 'sewer') return
  return survey.inhabitants ?? survey.overview ?? ordinaryDungeon(site)?.inhabitants
}

function relicRaiders(state: SoloState, site: Location, mission = activeMission(state)) {
  if (mission?.kind === 'ruinRelic' && mission.destination === site.id) return mission.relicFamily
}

function earlyContract(state: SoloState, site: Location, survey: SpecialSurvey) {
  const mission = activeMission(state)
  if (!isDungeonMission(mission) || requiresDungeonClearance(mission) || mission.defeated || mission.destination !== site.id
    || site.dungeon?.special?.final !== undefined || survey.secretRoom || survey.tension) return
  const family = dungeonMissionFamily(mission)
  if (!family || family === 'wolf' || family === 'nightleech' || family === 'frostRat') return
  if (mission.kind === 'ruinRelic' || mission.kind === 'palacePurge') return { mission, family }
  const population = ordinaryPopulation(site, survey)
  if (!population) return
  const profile = ordinaryOverviewFor(site.id, population).inhabitants?.profile
  const inhabitant = { bandit: 'bandit', skulkrin: 'goblin', spider: 'spider-giant', skraeth: 'brigand', troll: 'troll' }[family]
  if (profile === inhabitant) return { mission, family }
}

function dungeonSurveyFamily(state: SoloState, site: Location, survey: SpecialSurvey) {
  if (survey.plague) return 'frostRat'
  if (survey.sewerEncounter) return sewerEnemy(survey.sewerEncounter, survey.sewerKin, site.realm === 'iceguard')
  const clearance = dungeonClearanceAt(state)
  const inhabitants = clearance && dungeonMissionFamily(clearance)
  return survey.warband?.family ?? inhabitants ?? relicRaiders(state, site) ?? earlyContract(state, site, survey)?.family
}

function surveyRoster(state: SoloState, site: Location, survey: SpecialSurvey, count: number, previouslyRevealed = false) {
  const family = previouslyRevealed && !survey.sewerEncounter && !survey.plague ? survey.warband?.family : dungeonSurveyFamily(state, site, survey)
  if (survey.plague) return frostRatRoster(count, survey.warband?.followers ?? [])
  if (family === 'wolf') return { ...wolfPack(count, survey.warband?.followers ?? []), leader: false, namedSlot: false, needsName: false }
  if (family === 'nightleech') return { ...nightleechWarband(count, survey.warband?.followers ?? []), leader: false, namedSlot: false, needsName: false }
  if (family === 'brigand') return { remaining: 0, roster: [{ profile: 'brigand', name: text('Dissidente', 'Dissident'), count }],
    leader: false, namedSlot: false, needsName: false }
  if (family) return infestationRoster(family, count, survey.warband ?? { followers: [], ...(family === 'troll' && { nameSides: 10 }) },
    family === 'iceguard' ? state.namedIceguards : state.namedWarbands, 'none')
  const mission = activeMission(state)
  if (!previouslyRevealed && mission?.kind === 'palacePurge' && mission.destination === site.id && mission.palaceFamily && !mission.defeated) {
    const roster = infestationRoster(mission.palaceFamily, count, { followers: Array<number>(count).fill(1) }, state.namedWarbands, 'none')
    return roster
  }
  const population = ordinaryPopulation(site, survey)
  const inhabitants = population ? ordinaryOverviewFor(site.id, population).inhabitants : undefined
  const group = inhabitants ? { remaining: 0, roster: [{ ...inhabitants, count }] }
    : dungeonDefenders(site.id, survey.defenders ?? [], count)
  return { ...group, leader: false, namedSlot: false, needsName: false }
}

function earlyContractTarget(state: SoloState, site: Location, survey: SpecialSurvey) {
  const contract = earlyContract(state, site, survey)
  if (!contract || !survey.count || !survey.warband) return
  const { leader, namedSlot } = surveyRoster(state, site, survey, surveyingCompany(survey, state))
  if (contract.mission.kind === 'wantedBandit' ? namedSlot : leader) return contract
}

export function dungeonDanger(site?: Location, survey?: SpecialSurvey): 1 | 2 | 3 {
  const special = site?.dungeon?.special
  const overview = ordinaryDungeon(site)?.overview ?? survey?.overview
  return special?.tension?.danger ?? (site && overview ? ordinaryOverviewFor(site.id, overview).danger : 3)
}

function raiseDungeonTension(site: Location, special: SpecialDungeon, key: string | undefined, segments = 1) {
  if (!key) return { special }
  const danger = dungeonDanger(site)
  const filled = (special.tension?.filled ?? 0) + segments * (special.tension?.doubleNext ? 2 : 1)
  const limit = tensionSegments(danger)
  if (filled < limit) return { special: { ...special, tension: { danger, filled } },
    reminder: text('Tensão ' + filled + '/' + limit + '.', 'Tension ' + filled + '/' + limit + '.') }
  const pending: Pending = { id: 'dungeonTension', survey: { tension: true }, guided: true, tensionWear: { key } }
  const nextDanger: 2 | 3 = danger === 1 ? 2 : 3
  return { special: { ...special, tension: { danger: nextDanger, filled: 0 } }, pending,
    reminder: text('A Tensão chegou a ' + limit + '/' + limit + '. O encontro começa agora.', 'Tension reached ' + limit + '/' + limit + '. The encounter begins now.') }
}

function surveyingCompany(survey: SpecialSurvey, state: SoloState) {
  const rolled = survey.count!
  if (survey.plague) return Math.max(1, survey.members ?? state.party.length) + (rolled === 1 ? 0 : rolled === 6 ? 2 : 1)
  if (survey.tension) return Math.max(3, rolled)
  if (survey.sewerEncounter) return Math.max(rolled, survey.members ?? state.party.length)
  return survey.known !== undefined ? rolled : Math.max(rolled, survey.members ?? state.party.length)
}

function finalSurveyRoom(site: Location, survey: SpecialSurvey) {
  const dungeon = site.dungeon
  if (!survey.size || survey.secretRoom || dungeon?.special?.final !== undefined) return false
  if (!sizeDiceLeft(survey.size)) return true
  if (!ordinaryDungeonType(site.id)) return false
  const existing = (dungeon?.rooms ?? []).filter(room => room.path?.passage !== secretPassage)
  const faces = [dungeon?.entranceRoom?.face, ...existing.map(room => room.face), survey.face]
  const exits = faces.reduce<number>((total, face) => total + (face ? specialRoom(site.id, face).passages.length : 0), 0)
  return exits <= existing.length + Number(!survey.entrance)
}

function templeDragonEncounter(state: SoloState, site: Location, survey: SpecialSurvey) {
  const mission = dungeonClearanceAt(state)
  if (mission?.kind !== 'templePurge' || mission.defeated || survey.tension || survey.secretRoom) return false
  if (survey.known === undefined) return finalSurveyRoom(site, survey)
  const dungeon = site.dungeon
  if (dungeon?.special?.final !== survey.known) return false
  const room = survey.known === -1 ? dungeon.entranceRoom : dungeon.rooms[survey.known]
  return room?.cleared || room?.heldRoster?.some(group => group.profile === templeDragon.profile && group.name[1] === templeDragon.name[1])
}

export function sewerDecision(state: SoloState) {
  const p = state.pending
  if (!p?.survey || p.tensionWear || p.survey.sewerChoice) return
  return sewerEncounter(p.survey.sewerEncounter)?.decision
}

type DungeonDice = { key: 'overview' | 'face' | 'size' | 'danger' | 'count' | 'defenders' | 'warbandName' | 'sewerEncounter' | 'eventCheck' | 'event' | 'secretEvent'; count: number; sides: 6 | 10 }

function sewerHostile(pending: Pending) {
  const survey = pending.survey!
  const encounter = sewerEncounter(survey.sewerEncounter)
  if (!encounter) return false
  if (encounter.decision === 'toll') return survey.sewerChoice === 'fight'
  if (encounter.decision === 'influence') return survey.sewerChoice === 'fight' || pending.check && checkPassed(pending.check) === false
  return true
}

function dungeonEnemiesRoll(state: SoloState, pending: Pending, site: Location): DungeonDice | undefined {
  const survey = pending.survey!
  if (ordinaryDungeonType(site.id) === 'sewer' && !survey.plague) {
    if (!survey.sewerEncounter) return { key: 'sewerEncounter', count: 1, sides: 10 }
    if (!sewerHostile(pending)) return
  }
  if (!survey.count) return { key: 'count', count: 1, sides: 6 }
  if (!survey.tension && earlyContractTarget(state, site, survey)) return
  const { remaining, needsName } = surveyRoster(state, site, survey, surveyingCompany(survey, state))
  if (remaining) return { key: 'defenders', count: remaining, sides: 10 }
  if (needsName) return { key: 'warbandName', count: 1, sides: survey.warband?.nameSides ?? 6 }
}

export function dungeonRoll(state: SoloState, pending = state.pending): DungeonDice | undefined {
  const survey = pending?.survey
  if (!survey) return
  const site = currentLocation(state)!
  const dungeon = site.dungeon
  if (survey.tension) return pending.tensionWear ? undefined : dungeonEnemiesRoll(state, pending, site)
  if (survey.sewerEncounter) return dungeonEnemiesRoll(state, pending, site)
  const revisit = survey.known !== undefined
  const room = revisit ? (survey.known === -1 ? dungeon!.entranceRoom : dungeon!.rooms[survey.known!]) : undefined
  if (heldRoomEncounter(room, survey)) return
  const mission = activeMission(state)
  const objective = isDungeonMission(mission) && !requiresDungeonClearance(mission) && !mission.defeated && (!isLastChamberRecovery(mission) || !mission.objectiveDone) && mission.destination === site.id
  if (revisit && (objective && dungeon?.special?.final === survey.known || templeDragonEncounter(state, site, survey))) return
  const ordinary = ordinaryDungeonType(site.id)
  if (ordinary && (survey.entrance || survey.repopulate) && !survey.overview) return { key: 'overview', count: 1, sides: 10 }
  const ordinaryNewRoom = !revisit && !survey.secretRoom
  if (ordinaryNewRoom && !survey.face) return { key: 'face', count: 1, sides: 10 }
  if (ordinaryNewRoom && !survey.size) return { key: 'size', count: survey.entrance ? survey.overview ? ordinaryOverviewFor(site.id, survey.overview).size : 10 : dungeon!.special!.dice, sides: 6 }
  if (!ordinary && ordinaryNewRoom && !sizeDiceLeft(survey.size!)) return
  if (objective && finalSurveyRoom(site, survey) || templeDragonEncounter(state, site, survey)) return
  if (!survey.danger) return { key: 'danger', count: revisit ? 2 : 1, sides: 10 }
  const encounter = revisit ? rollPercentile(survey.danger) === 1 : survey.danger[0]! <= dungeonDanger(site, survey)
  if (encounter) return dungeonEnemiesRoll(state, pending, site)
  if (revisit) return
  if (survey.secretRoom) return survey.secretEvent ? undefined : { key: 'secretEvent', count: 2, sides: 10 }
  if (!survey.eventCheck) return { key: 'eventCheck', count: 1, sides: 6 }
  if (survey.eventCheck <= 2 && !survey.event) return { key: 'event', count: 2, sides: 10 }
}

const updateLocation = (state: SoloState, next: Location) => state.locations.map(location => location.id === next.id ? next : location)
function revealTerrain(state: SoloState, id: string, terrain: 'hill' | 'mountain' | 'forest' | 'plains') {
  const place = locationFor(state, id)!
  const label = icemarkHexLabel(icemarkLocationHex(id)!)
  const [pt, en] = terrain === 'hill' ? text('Colina', 'Hill') : terrain === 'forest' ? text('Floresta', 'Forest')
    : terrain === 'mountain' ? text('Montanha', 'Mountains') : text('Planície', 'Plains')
  const revealed = { ...place, hazardous: terrain === 'forest' || terrain === 'mountain' || place.hazardous, terrain,
    description: text(label + ' · ' + pt, label + ' · ' + en) }
  return state.locations.some(location => location.id === id) ? updateLocation(state, revealed) : [...state.locations, revealed]
}
const eventTable = (location?: Location): readonly { title: Text; detail: Text }[] => location?.kind === 'settlement' ? townEvents
  : location?.kind === 'site' ? siteEvents : roadEvents

export function routeDestinations(state: SoloState, from = state.current): Location[] {
  if (state.geographicHome) return icemarkAdjacent(from).map(id => locationFor(state, id)!)
  return state.locations.filter(location => from === crossing
    ? location.id !== crossing : from !== undefined && location.id === crossing)
}

export function rimehornTrailChoices(state: SoloState, mission = activeMission(state)) {
  return mission?.kind === 'rimehornHunt' ? nearbyRimehornGround(mission.destination, mission.hunted) : []
}

export function trollOfferMountains(state: SoloState) {
  return state.pending?.id === 'fallenMountainOffer' ? distantTrollMountains(state.current).map(place => place.id) : trollMountainsFrom(state.current)
}

export function geographicRoute(state: SoloState, to?: string) {
  return state.travel?.route && state.travel.target === to ? state.travel.route : icemarkRoute(state.current, to)
}

export function forecastIcemarkShift(state: SoloState, route: readonly string[], speed: number, pace: Pace, difficult: boolean) {
  const path = routeBeforeBattle(state, route)
  const travelBudget = travelDistance(escortTravelSpeed(state, speed), false, pace)
  const budget = escortingHerd(state) ? Math.min(travelBudget, icemarkLegUnits) : travelBudget
  const mountainSearch = activeMission(state)?.kind === 'ulrokRescue'
  return advanceIcemarkRoute(path, state.travel?.distance ?? 0, budget,
    (from, to) => !!(difficult || locationFor(state, from)?.hazardous || locationFor(state, to)?.hazardous
      || mountainSearch && (verifiedMountainHexes.includes(from) || verifiedMountainHexes.includes(to))
      || stormAffectsRoute(state, from, to)))
}

export function redSearchPath(state: SoloState) {
  const p = state.pending
  const mission = activeMission(state)
  if (p?.id !== 'travel' || !p.route || !p.speed || !p.pace || mission?.kind !== 'redDragons' || mission.clue || mission.objectiveDone) return []
  const searched = new Set(mission.searched)
  return forecastIcemarkShift(state, p.route, p.speed, p.pace, Boolean(p.difficult)).visited
    .filter(site => !trailSettlement(site) && !searched.has(site))
}

type UlrokRescue = Extract<Mission, { kind: 'ulrokRescue' }>

function nextUlrokMountains(state: SoloState, mission: UlrokRescue) {
  const origin = icemarkLocationHex(state.current)
  if (!origin) return []
  const surveyed = new Set(mission.trail)
  return mission.range.filter(id => id !== state.current && !surveyed.has(id))
    .map(id => ({ id, distance: icemarkDistance(origin, icemarkLocationHex(id)!) }))
    .sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id)).map(place => place.id)
}

function ulrokMountainEntries(mission: UlrokRescue, sites: readonly string[]) {
  if (mission.destination) return []
  return [...new Set(sites.filter(site => mission.range.includes(site) && !mission.trail.includes(site)))].slice(0, 3 - mission.trail.length)
}

export function ulrokReturnHindered(state: SoloState) {
  const mission = activeMission(state)
  return mission?.kind === 'ulrokRescue' && mission.objectiveDone && state.travelCheck?.code === 12 && !!state.travelCheck.ulrokMountains
}

export function ulrokOrdinaryLootAt(state: SoloState) {
  const mission = activeMission(state)
  return mission?.kind === 'ulrokRescue' ? mission.drops?.[state.current!] ?? 0 : 0
}

const ulrokHunterId = 'ulrok-prisoner'
export const ulrokHunterName: Text = ['Caçador prisioneiro', 'Captured hunter']
const ulrokHunter = (pending?: Pending) => pending?.tactical?.enemies.find(enemy => enemy.kind === 'npc' && enemy.namedId === ulrokHunterId)

export function ulrokHunterSetup(state: SoloState) {
  const mission = activeMission(state)
  if (mission?.kind === 'ulrokRescue' && state.pending?.id === 'ulrokRescueBattle')
    return { profileId: 'archer', name: ulrokHunterName, namedId: ulrokHunterId, hp: mission.hunterHp }
}

function routeBeforeBattle(state: SoloState, route: readonly string[]) {
  const mission = activeMission(state)
  const targets = (isMainMission(mission) || isDragon(mission) || mission?.kind === 'purge' || mission?.kind === 'infestation'
    || mission?.kind === 'justice' || mission?.kind === 'iceTrolls' || mission?.kind === 'wolves' || mission?.kind === 'corruptedBeasts' || mission?.kind === 'stones' || mission?.kind === 'wood' && mission.cut < woodQuota || mission?.kind === 'redDragons' && !!mission.destination || mission?.kind === 'fugitive' || mission?.kind === 'missingPerson' || mission?.kind === 'caravan' || mission?.kind === 'frostcrown' || mission?.kind === 'cursedSite' || mission?.kind === 'mountainBounty' || mission?.kind === 'fallenWarrior' || mission?.kind === 'iceMawAttack' || mission?.kind === 'rimehornHunt')
    && !mission.objectiveDone ? missionTargets(state, mission) : []
  const expiring = isDragon(mission) && mission.securedAt === undefined && mission.deadline <= state.minute + shiftMinutes ? mission.issuer : undefined
  const search = mission?.kind === 'ulrokRescue' && !mission.destination
    ? ulrokMountainEntries(mission, route.slice(route.indexOf(state.current!) + 1)) : []
  const rescue = mission?.kind === 'ulrokRescue' && mission.trail.length + search.length === 3 ? search.at(-1) : undefined
  const battle = route.findIndex((id, index) => index > 0 && (id === rescue || targets.includes(id) || id === expiring || !!occupiedByDragons(state, id)))
  return battle >= 0 ? route.slice(0, battle + 1) : route
}

function activeWarFront(state: SoloState, mission?: Mission) {
  if (!state.current || !isMainMission(mission)) return
  const targets = missionTargets(state, mission)
  if (mission.kind === 'border') return !mission.objectiveDone && targets.includes(state.current)
    ? { roster: borderPatrol, reinforcement: false, realm: undefined } : undefined
  const reinforcement = mission.watch?.site === state.current && Math.floor(state.minute / 1440) >= mission.watch.day
  if (!reinforcement && (mission.objectiveDone || !targets.includes(state.current))) return
  const realm = locationFor(state, state.current)?.realm
  if (realm === 'iceguard' || realm === 'fey') return { realm, reinforcement, roster: hostileRoster(realm, mission.kind === 'strongholds', reinforcement) }
}

export function needsNamedIceguard(state: SoloState) {
  const pending = state.pending
  return !!(pending?.id === 'borderBattle' && pending.sourceWorld && activeMission(state)?.kind === 'border'
    && state.frontierSurvivors?.site !== state.current && !pending.named && !allNamedIceguardDefeated(state.namedIceguards))
}

function recordNamedEncounter(state: SoloState, enemy: NamedIceguard, face?: number): SoloState {
  const prior = state.namedIceguards?.[enemy.id]
  return { ...state, frontierGuard: enemy.id, namedIceguards: { ...state.namedIceguards, [enemy.id]: {
    at: state.minute, site: state.current!, sightings: (prior?.sightings ?? 0) + 1,
  } }, pending: { ...state.pending!, named: enemy.id }, journal: [...state.journal, {
    at: state.minute, session: state.session, place: currentLocation(state)?.name, title: text('Inimigo nomeado identificado', 'Named enemy identified'),
    detail: text(enemy.name + ' · Guarda do Gelo', enemy.name + ' · Iceguard'), id: 'borderBattle', face,
  }] }
}

export function warBattleTitle(state: SoloState) {
  const mission = activeMission(state)
  const front = activeWarFront(state, mission)
  if (front?.reinforcement) return text('Enfrentar os reforços', 'Face the reinforcements')
  if (mission?.kind === 'strongholds') return text('Enfrentar a guarnição', 'Face the garrison')
  return procedures.borderBattle.label
}

const geographicMissionSite = (state: SoloState) => icemarkSites
  .filter(id => !state.missions.some(mission => mission.id === id) && !locationFor(state, id)?.dungeon)
  .sort((a, b) => icemarkRoute(state.current, a).length - icemarkRoute(state.current, b).length)[0]

const dueDispatchAmbush = (state: SoloState, mission?: Mission) =>
  mission?.kind === 'dispatch' && !mission.ambushChecked
  && (state.travel || state.travelCheck || currentLocation(state)?.kind !== 'settlement')
  && state.minute >= (Math.floor(mission.acceptedAt / 1440) + 2) * 1440 + shiftMinutes

export const dueWeather = (state: SoloState) => state.weather.find(effect => effect.next <= state.minute)

export function applyWeatherRoll(state: SoloState, face: number) {
  const effect = dueWeather(state)
  if (!effect || !Number.isInteger(face) || face < 1 || face > effect.sides) return
  const lower = face === 1
  const ended = lower && effect.sides === 4
  const weather = state.weather.flatMap(entry => entry !== effect ? [entry] : ended ? []
    : [{ ...entry, sides: lower ? 4 as const : entry.sides, next: entry.next + shiftMinutes }])
  const detail = ended ? text('O efeito do clima acabou.', 'The weather effect ended.')
    : lower ? text('O efeito continua. O próximo dado será Cd4.', 'The effect continues. The next die will be Cd4.')
      : text('O efeito continua com o mesmo dado na próxima Jornada.', 'The effect continues with the same die next Shift.')
  return { weather, effect, detail }
}

export function caravanSurvivors(mission: CaravanMission) {
  return mission.arrivedAt !== undefined && caravanWorkersAlive(mission.acceptedAt, mission.arrivedAt)
}

export function escortingTraveler(state: SoloState, mission = activeMission(state)) {
  return mission?.kind === 'escort' && !mission.objectiveDone || mission?.kind === 'missingPerson' && mission.escort === true
    || mission?.kind === 'caravan' && mission.objectiveDone && caravanSurvivors(mission)
    || mission?.kind === 'ulrokRescue' && mission.objectiveDone || mission?.kind === 'priestRescue' && mission.priest === 'saved' || mission?.kind === 'frostcrown' && mission.objectiveDone
}

export const sacredArrivalTitle = text('Registrar a entrega da relíquia', 'Record the relic delivery')

export function escortTravelSpeed(state: SoloState, speed: number) {
  const mission = activeMission(state)
  // Priests walk at the native Acolyte profile's 30-foot Speed.
  return (mission?.kind === 'escort' && mission.sacred && !mission.objectiveDone || mission?.kind === 'ulrokRescue' && mission.objectiveDone
    || mission?.kind === 'priestRescue' && mission.priest === 'saved')
    ? Math.min(speed, 30) : speed
}

export function escortingHerd(state: SoloState, mission = activeMission(state)) {
  return mission?.kind === 'livestock' && !mission.objectiveDone ? mission : undefined
}

export function dueHerdCare(state: SoloState, mission = activeMission(state)) {
  const herd = escortingHerd(state, mission)
  return herd && !state.inside && !state.travelCheck && !state.eventDue && state.minute >= herd.herdNextCheck ? herd : undefined
}

export function forageMissionAt(state: SoloState) {
  const mission = activeMission(state)
  if (mission?.kind === 'herbs' && !mission.objectiveDone && state.current && herbArea(mission.destination).includes(state.current)) return mission
  const location = currentLocation(state)
  if (mission?.kind === 'ale' && !mission.objectiveDone && !state.inside && !state.travel && !state.tunnel && location
    && (location.kind === 'outdoors' || location.kind === 'site')) return mission
}

export function reservedForageQuantity(mission: NonNullable<ReturnType<typeof forageMissionAt>>, herb: Herb, quantity: number) {
  return mission.kind === 'ale' ? herb === 'frostberry' ? Math.min(quantity, frostberryQuota - mission.berries) : 0
    : reservedHerbQuantity(mission.stock, herb, quantity)
}

export function foragedHerb(state: SoloState) {
  const p = state.pending
  return p?.id === 'forage' && p.target === 'herbs' && p.faces ? herbAtRoll(rollPercentile(p.faces), state.minute) : undefined
}

export function woodcutters(state: SoloState) {
  const pending = state.pending
  return pending?.id === 'woodcut' && pending.check?.actor ? [pending.check.actor, ...pending.wood?.assistants ?? []] : []
}

export function nextWoodSave(state: SoloState) {
  const p = state.pending
  if (p?.id !== 'woodcut' || p.face !== 3 && p.face !== 4) return
  const count = p.wood?.saves?.length ?? 0
  return p.face === 4 && count > 0 ? undefined : woodcutters(state)[count]
}

export function woodDice(state: SoloState) {
  const p = state.pending
  if (p?.id !== 'woodcut' || !p.check || !p.wood || p.luckReroll) return
  if (checkPassed(p.check)) {
    if (!p.faces) return { kind: 'type', count: 2, sides: 10 } as const
    if (!p.wood.yield) return { kind: 'yield', count: 1, sides: 6 } as const
  } else {
    if (!p.face) return { kind: 'trouble', count: 1, sides: 6 } as const
    if (!p.wood.damage && (p.face === 2 || p.face === 3 && !nextWoodSave(state) && p.wood.saves?.some(roll => !checkPassed(roll)))) {
      return { kind: 'damage', count: 1, sides: 6 } as const
    }
  }
}

export const woodGathered = (state: SoloState) => (state.pending?.wood?.yield ?? 0) * (state.pending?.check?.d20 === 20 ? 2 : 1)

export function woodCanReview(state: SoloState) {
  const p = state.pending
  return p?.id === 'woodcut' && !!p.wood && !p.wood.key && !p.luckReroll && (p.face !== undefined || woodGathered(state) > 0)
    && p.face !== 1 && !nextWoodSave(state) && !woodDice(state)
}

export function shakenInForest(state: SoloState, hero: string) {
  return !state.inside && terrainAt(state) === 'forest' && state.woodShaken?.[hero] === urbanDay(state.minute)
}

export function luckRollTarget(state: SoloState, die?: number, actor?: string) {
  const p = state.pending
  if (!p) return
  if (actor) {
    if (p.id === 'woodcut') {
      const save = p.wood?.saves?.find(roll => roll.actor === actor)
      if (!save || p.wood?.key || p.wood?.damage || checkPassed(save) !== false) return
      if (die === undefined) return { hero: actor, before: save.d20, sides: 20 as const }
      if (die === 1 && save.adjustment) return { hero: actor, before: Math.abs(save.adjustment), sides: 6 as const }
      return
    }
    const hazard = p.hazard
    const roll = hazard?.saves.find(save => save.actor === actor)
    if (!hazard || hazard.faces && !hazard.announcedDamage || hazard.review || !roll || checkPassed(roll) !== false) return
    const before = die === undefined ? !roll.d20s ? roll.d20 : undefined : roll.d20s?.[die]
    if (before !== undefined) return { hero: actor, before, sides: 20 as const }
    return
  }
  if (p.id === 'checkTravel' && state.navigator && p.faces && die !== undefined) {
    const before = p.faces[die]
    if (before !== undefined && complicationResult(p.faces, state.travelCheck!.pace) < 21) return { hero: state.navigator, before, sides: 6 as const }
  }
  const roll = p.check
  if ((p.id === 'woodcut' && p.face === undefined || p.id === 'fugitiveSearch' && !p.target
    || roll?.kind === 'sewerInfluence' && !p.survey?.count || roll?.kind === 'mediation') && roll?.actor && checkPassed(roll) === false) {
    if (die === undefined) return { hero: roll.actor, before: roll.d20, sides: 20 as const }
    if (die === 1 && roll.adjustment) return { hero: roll.actor, before: Math.abs(roll.adjustment), sides: 6 as const }
  }
  if ((roll?.kind === 'foraging' || roll?.kind === 'tunnelCamp') && roll.actor && p.face === undefined && checkPassed(roll) === false) {
    if (die === undefined) return { hero: roll.actor, before: roll.d20, sides: 20 as const }
    if (die === 1 && roll.adjustment) return { hero: roll.actor, before: Math.abs(roll.adjustment), sides: 6 as const }
  }
  if (roll?.actor && (roll.kind === 'disarm' && !p.survey?.trap || roll.kind === 'survival' || roll.kind === 'ulrokTracks' || roll.kind === 'herdCare' || roll.kind === 'roomSearch' && !p.roomSearch?.review || roll.kind === 'dungeonRest' && !p.journeyReview || roll.kind === 'lockpick' || roll.kind === 'pickpocket' && !p.face || roll.kind === 'childMedicine')
    && checkPassed(roll) === false) {
    if (die === undefined) return { hero: roll.actor, before: roll.d20, sides: 20 as const }
    if (die === 1 && roll.adjustment) return { hero: roll.actor, before: Math.abs(roll.adjustment), sides: 6 as const }
  }
}
export const stormAffectsRoute = (state: SoloState, from: string, to: string) =>
  state.weather.some(effect => isStorm(effect.code) && (effect.affected.includes(from) || effect.affected.includes(to)))

export const hasRoomForRecruit = (state: SoloState) => state.party.length > 0 && state.party.length < (state.icemarkReputation ? 6 : 12)
export const willingContact = (state: SoloState) => state.pending?.id === 'contact' && state.pending.faces?.length === 2
  && state.pending.faces.reduce((total, face) => total + face, 0) >= 12

export function canPickpocket(state: SoloState, actor: string) {
  const place = currentLocation(state)
  return !!place?.settlement?.establishments.includes('plaza') && !state.travel && !state.inside && state.party.includes(actor)
    && !state.detentions?.[actor] && !pickpocketBlocked(state.urbanHistory?.[actor], place.id, state.minute)
}

const nextDetentionRelease = (state: SoloState) => Object.values(state.detentions ?? {})
  .filter(entry => entry.site === state.current && entry.releaseAt > state.minute).sort((a, b) => a.releaseAt - b.releaseAt)[0]?.releaseAt

export function currentPickpocketAttempt(state: SoloState): PickpocketAttempt | undefined {
  const pending = state.pending
  if (pending?.id === 'pickpocket' && pending.check && pending.face && pending.pickpocketing) {
    return { check: pending.check, face: pending.face, quantity: pending.pickpocketing.quantity,
      bribe: pending.pickpocketing.review?.bribe }
  }
}

const friendlySettlement = (place?: Location) => place?.kind === 'settlement' && (!place.realm || place.realm === 'dwarven')

export function available(state: SoloState): ProcedureId[] {
  if (state.bleedingDue?.length) return []
  if (dragonBattleAt(state)) return state.party.length ? ['dragonBattle'] : []
  if (dueWeather(state)) return ['countdown']
  if (state.tunnel) {
    if (tunnelExit(state.tunnel) && !tunnelThreatAhead(state)) return ['exitTunnel', 'loseTunnel']
    if (!state.party.length) return ['loseTunnel']
    if (state.tunnel.campDue) return ['tunnelCamp', 'loseTunnel']
    return state.tunnel.returning ? ['tunnelTravel', 'tunnelCamp', 'loseTunnel'] : ['tunnelTravel', 'tunnelCamp', 'turnTunnel', 'loseTunnel']
  }
  if (!state.current) return ['settle', 'free']
  const actions: ProcedureId[] = []
  const mission = activeMission(state)
  const current = currentLocation(state)
  const canBreathe = state.party.some(hero => !breatherUsed(state, hero))
  if (dueHerdCare(state, mission)) return state.party.length ? ['herdCare', 'failure', 'abandon'] : ['failure', 'abandon']
  if (!state.inside && !state.travelCheck && !state.eventDue && investigationFoe(state, mission))
    return state.party.length ? ['event', 'failure', 'abandon'] : ['failure', 'abandon']
  if (!state.inside && !state.eventDue && dueDispatchAmbush(state, mission)) return ['dispatchAmbush']
  if (!state.inside && !state.travelCheck && !state.eventDue && mission?.kind === 'ulrokRescue' && state.current === mission.pursuit)
    return state.party.length ? ['ulrokRescueBattle', 'failure', 'abandon'] : ['failure', 'abandon']
  if (!state.inside && !state.travel && !state.travelCheck && !state.eventDue) {
    if (mission?.kind === 'weaponBlessing' && !mission.cargo && state.current === mission.issuer && state.party.length) actions.push('weaponsPickup')
    if (mission?.kind === 'forbiddenRelic' && !mission.relic && state.current === mission.issuer && state.party.length) actions.push('relicPickup')
    if (mission?.kind === 'mediation' && state.current === mission.destination && !mission.restedAt) {
      if (mission.dispute) return ['rest']
      return state.party.length ? [mission.opening ? 'mediationDispute' : 'mediationOpening', 'failure', 'abandon'] : ['failure', 'abandon']
    }
  }
  if (state.inside) {
    const lastChamber = lastChamberRecovery(state)
    if (lastChamber?.kind === 'priestRescue') return ['recoverPriest']
    if (lastChamber?.kind === 'palacePlunder' && state.party.length) actions.push('recoverPlunder')
    if (mission?.kind === 'forbiddenRelic' && mission.relic && !mission.objectiveDone && state.current === mission.destination
      && state.party.includes(mission.relic.hero) && altarRoomAt(state)) actions.push('relicDeposit')
    if (current?.dungeon?.special) {
      const dungeon = current.dungeon
      const room = state.room === undefined ? dungeon.entranceRoom : dungeon.rooms[state.room]
      const contract = dungeonMissionAt(state, mission)
      if (contract && !requiresDungeonClearance(contract) && !contract.defeated) return state.party.length ? ['dungeonContractBattle', 'leave'] : ['leave']
      if (contract?.lootDue && state.party.length) actions.push('dungeonContractSpoils')
      if (contract?.kind === 'prisonerRescue' && !contract.objectiveDone && state.party.length) actions.push('releasePrisoners')
      if (contract?.kind === 'iceWidow' && !contract.objectiveDone && state.party.length) actions.push('recoverChild')
      if (contract?.kind === 'ruinRelic' && !contract.objectiveDone && state.party.length) actions.push('recoverRelic')
      if (contract?.kind === 'wantedBandit' && !contract.objectiveDone && state.party.length) actions.push('secureBandit')
      if (state.party.length && room?.cleared && !room.search && (room.outcome !== 'bypass' || !room.survey?.count)
        && (state.room ?? -1) !== dungeon.special?.final) actions.push('roomSearch')
      if (state.party.length && fieldObjectiveAt(state, mission)) actions.push('fieldObjective')
      if (dungeonPassages(state).length) actions.push('explore')
      if ((state.room ?? -1) === current.dungeon.special.final && !ordinaryDungeonType(current.id) && !state.artifacts?.includes(current.id) && state.party.length) actions.push('artifactBattle')
    } else if (current?.dungeon && roomIndex(current.dungeon) < sites[current.dungeon.style]!.rooms.length) actions.push('explore')
    else if (state.geographicHome && current && icemarkChamber(current.id) && !state.artifacts?.includes(current.id) && state.party.length) actions.push('artifactBattle')
    const dungeon = current?.dungeon
    const room = state.room === undefined ? dungeon?.entranceRoom : dungeon?.rooms[state.room]
    const secure = !actions.includes('artifactBattle') && (!room || room.cleared && (room.outcome !== 'bypass' || !room.survey?.count))
    if (canBreathe && secure) actions.push('breather')
    if (state.party.length && dungeon?.special && room?.cleared && secure) actions.push(untilNightfall(state.minute) ? 'dungeonRest' : 'dungeonCamp')
    actions.push('leave')
  } else if (state.travelCheck?.code === undefined && state.travelCheck) {
    actions.push('checkTravel')
  } else if (state.eventDue) {
    actions.push('event')
  } else {
    if (mission?.kind === 'fugitive' && mission.phase !== 'custody' && mission.destination === state.current && !state.travel) {
      return state.party.length ? [mission.phase === 'search' ? 'fugitiveSearch' : 'fugitiveBattle', 'failure', 'abandon'] : ['failure', 'abandon']
    }
    if (mission?.kind === 'redDragons' && !mission.objectiveDone) {
      if (!mission.destination && mission.clue === state.current) return ['redDragonTrail', 'abandon']
      if (mission.destination === state.current) return state.party.length ? ['redDragonBattle', 'failure', 'abandon'] : ['failure', 'abandon']
    }
    if (!state.travel && mission?.kind === 'ulrokRescue' && mission.destination === state.current && !mission.objectiveDone)
      return state.party.length ? ['ulrokRescueBattle', 'failure', 'abandon'] : ['failure', 'abandon']
    if (mission?.kind === 'ulrokRescue' && (mission.drops?.[state.current!] || mission.namedDrops?.[state.current!]) && state.party.length) actions.push('ulrokSpoils')
    if (!state.travel && mission?.kind === 'fallenWarrior' && mission.destination === state.current && !mission.objectiveDone) {
      return state.party.length ? [mission.objectiveFound ? 'fallenWarriorRecover' : 'fallenWarriorBattle', 'failure', 'abandon'] : ['failure', 'abandon']
    }
    if (!state.travel && (mission?.kind === 'cursedSite' || mission?.kind === 'mountainBounty')
      && mission.destination === state.current && !mission.objectiveDone) {
      return state.party.length ? [mission.kind === 'cursedSite' ? 'cursedBattle' : 'mountainBountyBattle', 'failure', 'abandon'] : ['failure', 'abandon']
    }
    if (!state.travel && mission?.kind === 'frostcrown' && mission.destination === state.current && !mission.objectiveDone) {
      if (!state.party.length) return ['failure', 'abandon']
      return [mission.incident ? mission.objectiveFound ? 'wagonRecovery' : 'wagonBattle' : 'wagonSearch', 'failure', 'abandon']
    }
    if (!state.travel && mission?.kind === 'caravan' && mission.destination === state.current && !mission.objectiveDone && mission.arrivedAt !== undefined) {
      return state.party.length ? [mission.objectiveFound ? 'caravanRecovery' : 'caravanBattle', 'failure', 'abandon'] : ['failure', 'abandon']
    }
    if (!state.travel && mission?.kind === 'missingPerson' && !mission.result && state.current === mission.destination && state.party.length) {
      actions.push(mission.investigatedAt === undefined ? 'missingInquiry' : 'missingReport')
    }
    if (!state.travel && mission?.kind === 'ruinRelic' && state.current === mission.destination && !mission.relicFamily)
      return state.party.length ? ['relicAssailants', 'failure', 'abandon'] : ['failure', 'abandon']
    if (!state.travel && mission?.kind === 'palacePurge' && state.current === mission.destination && !mission.palaceFamily)
      return state.party.length ? ['palaceOccupants', 'failure', 'abandon'] : ['failure', 'abandon']
    if (!state.travel && mission?.kind === 'cavernPurge' && state.current === mission.destination && !mission.cavernFamily)
      return state.party.length ? ['cavernOccupants', 'failure', 'abandon'] : ['failure', 'abandon']
    if (!state.travel && mission?.kind === 'recovery' && state.current === mission.destination && !mission.objectiveDone) {
      if (!mission.objectiveFound) return state.party.length ? ['recoveryBattle', 'failure', 'abandon'] : ['failure', 'abandon']
      if (state.party.length) actions.push('recoveryLoot')
    }
    if (!state.travel && mission?.kind === 'rimehornHunt' && state.current === mission.destination && !mission.objectiveDone && state.party.length) {
      if (mission.lootDue) return ['rimehornSpoils', 'failure', 'abandon']
      if (mission.hunted.includes(mission.destination)) actions.push('rimehornTrail')
      else return ['rimehornBattle', 'failure', 'abandon']
    }
    if (!state.travel && mission?.kind === 'iceMawAttack' && state.current === mission.destination && !mission.objectiveDone)
      return state.party.length ? ['iceMawBattle', 'failure', 'abandon'] : ['failure', 'abandon']
    if (!state.travel && mission?.kind === 'purge' && state.current === mission.destination && !mission.objectiveDone)
      return state.party.length ? ['purgeBattle', 'failure', 'abandon'] : ['failure', 'abandon']
    if (!state.travel && mission?.kind === 'infestation' && state.current === mission.destination && !mission.objectiveDone)
      return state.party.length ? ['infestationBattle', 'failure', 'abandon'] : ['failure', 'abandon']
    if (!state.travel && mission?.kind === 'justice' && state.current === mission.destination && !mission.objectiveDone)
      return state.party.length ? ['justiceBattle', 'failure', 'abandon'] : ['failure', 'abandon']
    if (!state.travel && mission?.kind === 'iceTrolls' && state.current === mission.destination) {
      if (!mission.objectiveDone) return state.party.length ? ['iceTrollBattle', 'failure', 'abandon'] : ['failure', 'abandon']
      if (state.party.length && mission.lootDue) actions.push('iceTrollSpoils')
    }
    if (!state.travel && mission?.kind === 'corruptedBeasts' && state.current === mission.destination) {
      if (!mission.objectiveDone) return state.party.length ? ['corruptedBattle', 'failure', 'abandon'] : ['failure', 'abandon']
      if (mission.lootDue && state.party.length) actions.push('corruptedSpoils')
    }
    if (!state.travel && mission?.kind === 'wolves' && state.current === mission.destination) {
      if (!mission.objectiveDone) return state.party.length ? ['wolfBattle', 'failure', 'abandon'] : ['failure', 'abandon']
      if (state.party.length && mission.lootDue) actions.push('wolfSpoils')
    }
    if (!state.travel && mission?.kind === 'stones' && state.current === mission.destination) {
      if (!mission.objectiveDone) return state.party.length ? ['stonesBattle', 'failure', 'abandon'] : ['failure', 'abandon']
      if (state.party.length && (mission.lootDue || mission.namedSpoils)) actions.push('stonesSpoils')
    }
    if (activeWarFront(state, mission) && !patrolNeedsTravel(state, mission)) return state.party.length ? ['borderBattle', 'abandon'] : ['abandon']
    const survey = state.geographicHome && current?.settlementType && !current.settlement && friendlySettlement(current)
    if (!state.travel && survey) actions.push('surveySettlement')
    if (!state.travel && nextDetentionRelease(state)) actions.push('waitDetention')
    if (!state.travel && state.party.some(hero => state.urbanHistory?.[hero]?.wounds)) actions.push('treatBleeding')
    if (!state.travel && !(survey && state.urbanSettlements)) {
      if (!mission && state.current === missionHub(state) && (!state.geographicHome || geographicMissionSite(state))) actions.push('mission')
      if (!mission && state.geographicHome && current?.realm === 'dwarven' && state.party.length) {
        actions.push('dispatch')
        if (state.reputation >= mainReputation) {
          const stage = mainStage(state)
          if (stage < mainOrder.length) actions.push('audience')
          if (stage >= 2 && state.current === dwarvenCapital && !epicCompleted(state)) actions.push('epicAudience')
        }
      }
      if (dragonClaimAt(state)) actions.push('dragonClaim')
      if (!mission && state.geographicHome && current?.realm === 'dwarven' && state.party.length && (!state.guardhouseDraws?.[current.id] || restoredContract(state))) actions.push('guardhouse')
      if (mission?.kind === 'escort') {
        if (mission.objectiveDone && (state.current === mission.destination || state.current === mission.issuer)) actions.push('success')
        else if (!mission.objectiveDone && state.current === mission.destination && state.party.length) actions.push('escortArrival')
      } else if (mission?.kind === 'livestock') {
        if (mission.objectiveDone && (state.current === mission.destination || state.current === mission.issuer)) actions.push('success')
        else if (!mission.objectiveDone && state.current === mission.destination && state.party.length) actions.push('herdArrival')
      } else if (mission?.kind === 'graveyard' && state.current === mission.destination && state.party.length) {
        if (mission.objectiveDone) actions.push('success')
        else actions.push(untilNightfall(state.minute) ? 'graveyardWait' : 'graveyardBattle')
      } else if (mission?.kind === 'lostPet') {
        if (mission.objectiveDone && state.current === mission.destination && state.party.length) actions.push('success')
      } else if (mission?.kind === 'frostRatPurge') {
        if (state.current === mission.destination && state.party.length) {
          if (mission.lootDue) actions.push('dungeonContractSpoils')
          else if (mission.objectiveDone) actions.push('success')
        }
      } else if (mission?.kind === 'corruptedBeasts') {
        if (mission.objectiveDone && !mission.lootDue && friendlySettlement(current)) actions.push('success')
      } else if (mission?.kind === 'ale' || mission?.kind === 'iceMawAttack' || mission?.kind === 'rimehornHunt') {
        if (mission.objectiveDone && state.current === mission.issuer) actions.push('success')
      } else if (mission?.kind === 'weaponBlessing') {
        if (mission.objectiveDone && mission.cargo && state.party.includes(mission.cargo.hero) && state.current === mission.issuer) actions.push('success')
      } else if (mission?.kind === 'fugitive') {
        if (mission.phase === 'custody' && mission.prisoner && current?.realm === 'dwarven') actions.push('success')
      } else if (mission?.kind === 'palacePlunder') {
        if (mission.objectiveDone && state.current === mission.issuer && mission.plunder && state.party.includes(mission.plunder.hero)) actions.push('success')
      } else if (isDungeonMission(mission) || mission?.kind === 'justice' || mission?.kind === 'wolves' || mission?.kind === 'stones' || mission?.kind === 'redDragons' || mission?.kind === 'mountainBounty' || mission?.kind === 'forbiddenRelic' || mission?.kind === 'ulrokRescue') {
        if (mission.objectiveDone && (mission.kind === 'ruinRelic' || mission.kind === 'priestRescue' ? state.current === mission.issuer : friendlySettlement(current))) actions.push('success')
      } else if (mission && !isDragon(mission) && (mission.kind === 'dispatch' ? state.current === mission.destination
        : (mission.kind === 'provisions' || mission.kind === 'wood' || mission.objectiveDone) && state.current === missionIssuer(state, mission))) actions.push('success')
      if (current?.kind === 'settlement' && (state.geographicHome ? current.realm === undefined || current.realm === 'dwarven' : state.current === hub)) {
        actions.push('contact')
        if (state.party.some(actor => canPickpocket(state, actor))) actions.push('pickpocket')
        if (state.icemarkReputation && hasRoomForRecruit(state)) actions.push('recruit')
      }
    }
    if (!(survey && state.urbanSettlements) && state.geographicHome && state.party.length
      && (xryTournamentAt(state) || friendlySettlement(current) && atLodging(state))) actions.push('xry')
    const dungeonType = state.geographicHome ? ordinaryDungeonType(state.current) : undefined
    if (!state.travel && (dungeonType === 'sewer' ? (friendlySettlement(current) || !!sewerPlagueAt(state)) && state.party.length && !(survey && state.urbanSettlements)
      : current?.kind === 'site' || dungeonType)) actions.push('enter')
    if (!state.travel && state.party.length && availableTunnelRoutes(state).length) actions.push('enterTunnel')
    if (state.party.length && expeditionCamp(state, mission)?.waitMinutes) actions.push('waitCamp')
    if (state.party.length && routeDestinations(state).length) {
      actions.push('travel', 'prepare')
    }
    if (canBreathe) actions.push('breather')
    actions.push('rest')
    if (state.party.length && (state.travel || current?.kind === 'outdoors' || current?.kind === 'site')) actions.push('hunt')
    if (state.party.length && !state.travel && (current?.kind === 'outdoors' || current?.kind === 'site')) actions.push('forage')
    if (state.party.length && !state.travel && terrainAt(state) === 'forest') actions.push('woodcut')
  }
  if (mission && (!isDragon(mission) || mission.securedAt === undefined)) actions.push('failure', 'abandon')
  return [...actions, 'free']
}

export function canRemoveMember(state: SoloState, hero: string) {
  const { pending } = state
  return state.party.includes(hero) && !state.tunnel && pending?.id !== 'dungeonTension' && !isSecretTrap(pending?.survey?.secretEvent) && pending?.id !== 'roomSearch' && pending?.id !== 'lockpick' && !isDungeonRest(pending?.id) && !pending?.breatherReview
    && pending?.xryWager?.hero !== hero && pending?.id !== 'woodcut' && !(pending?.id === 'prepare' && pending.target === hero)
    && !(pending?.id === 'travel' && (pending.navigator ?? state.navigator) === hero)
    && !(state.travelCheck && state.navigator === hero)
    && pending?.childAid?.healer !== hero && !(pending?.id === 'forage' && pending.check?.actor === hero)
    && !(pending?.id === 'recruit' || pending?.recruit || pending?.journeyReview || pending?.harvest || pending?.id === 'hunt')
    && !(pending && (isContractBattle(pending.id) || pending.id === 'dungeonContractBattle' || prompt(state)?.encounter))
}

function resumeMovement(movement: CombatMovement | undefined, previous: readonly string[], party: readonly string[]) {
  if (!movement) return
  const spent = Object.fromEntries(party.flatMap((id, index) => {
    const entry = movement.spent[previous.indexOf(id) + 1]
    return entry ? [[index + 1, entry]] : []
  }))
  return { ...movement, spent }
}

function resumeTacticalBoard(board: GmEncounter, oldParty: readonly string[], party: readonly string[]): GmEncounter {
  const match = (id: number) => party.indexOf(oldParty[id - 1]!) + 1
  const tokens = board.tokens.flatMap(token => {
    if (token.heroId === undefined) return [token]
    const heroId = match(token.heroId)
    return heroId ? [{ ...token, heroId }] : []
  })
  return { ...board, tokens, heroIds: party.map((_, index) => index + 1),
    acted: board.acted && { ...board.acted, heroIds: board.acted.heroIds.map(match).filter(Boolean) } }
}

export function huntGame(pending?: Pending) {
  if (pending?.id !== 'hunt' || !pending.habitat) return
  return pending.game ?? (pending.faces && gameFromRoll(pending.habitat, pending.faces))
}

export function needsRoll(state: SoloState, pending: Pending) {
  const dungeon = currentLocation(state)?.dungeon
  const mission = activeMission(state)
  if (pending.survey) return !!dungeonRoll(state, pending)
  if (pending.id === 'xry') return !!pending.xryWager && !pending.faces
  if (pending.id === 'guardhouse' && pending.guardhouseNumber) return false
  if (pending.id === 'cursedOffer' || pending.id === 'mediationOpening') return !pending.faces
  if (pending.id === 'pickpocket') return !!pending.check && pending.face === undefined
  if (pending.id === 'surveySettlement') return settlementLayout(currentLocation(state)!, pending.settlementRolls ?? []).remaining > 0
  if (pending.chamberRolls) return chamberDefenders(state.current!, pending.chamberRolls).remaining > 0
  if (pending.id === 'iceMawBattle') return iceMawDefendersDue(state, pending) > 0
  if (pending.id === 'purgeBattle') return pending.face === undefined || purgeDefendersDue(state, pending) > 0
  if (pending.id === 'infestationBattle') return pending.face === undefined || !!warbandDice(state, pending)
  if (pending.id === 'dungeonContractBattle' || pending.id === 'justiceBattle' || pending.id === 'iceTrollBattle' || pending.id === 'stonesBattle' || pending.id === 'fugitiveBattle' || pending.id === 'caravanBattle' || pending.id === 'graveyardBattle' || isFieldWarbandBattle(pending.id)) return !!warbandDice(state, pending)
  if (pending.id === 'corruptedBattle') return pending.face === undefined || Boolean(corruptedBattlePack(state, pending)?.remaining)
  if (pending.id === 'wagonBattle') return Boolean(wagonWolfPack(state, pending)?.remaining || warbandDice(state, pending))
  if (pending.id === 'wolfBattle') return Boolean(wolfBattlePack(state, pending)?.remaining)
  if (pending.id === 'hunt') return pending.check?.d20 !== 20 && Boolean(pending.check && checkPassed(pending.check))
  if (pending.id === 'dragonClaim') return recoveredDragonScales(dragonClaimAt(state)?.loot) > 0
  if (pending.id === 'success' && mission?.kind === 'epic') return true
  if (pending.id === 'success' && mission?.kind === 'caravan') return caravanSurvivors(mission)
  if (pending.id === 'success' && isDungeonMission(mission)) return dungeonDeliveryDice(mission) > 0
  if (pending.id === 'success' && (mission?.kind === 'corruptedBeasts' || mission?.kind === 'iceTrolls' || mission?.kind === 'wolves' || mission?.kind === 'ulrokRescue')) return Boolean(mission.trophies)
  if (pending.id === 'success' && isMainMission(mission)) return Boolean(mission.emblems)
  if (pending.id === 'event' && state.travelCheck?.code !== undefined) return pending.target === 'encounter'
  if (pending.id === 'enter') return !dungeon
  if (pending.id === 'explore' && dungeon) return !dungeon.rooms[roomIndex(dungeon)]
  return procedures[pending.id].dice
}

export function isSlayingBattle(id: ProcedureId) {
  return id === 'recoveryBattle' || id === 'purgeBattle' || id === 'iceMawBattle' || id === 'rimehornBattle' || id === 'justiceBattle' || id === 'wolfBattle' || id === 'corruptedBattle' || id === 'stonesBattle' || id === 'redDragonBattle' || id === 'graveyardBattle'
}

const isFieldWarbandBattle = (id: ProcedureId) => id === 'cursedBattle' || id === 'mountainBountyBattle' || id === 'fallenWarriorBattle' || id === 'ulrokRescueBattle'
const requiresNamedLeader = (id: ProcedureId) => id === 'mountainBountyBattle' || id === 'fallenWarriorBattle'
export const isContractBattle = (id: ProcedureId) => isFieldWarbandBattle(id) || isSlayingBattle(id) || id === 'infestationBattle' || id === 'iceTrollBattle' || id === 'fugitiveBattle' || id === 'caravanBattle' || id === 'wagonBattle'
export const isTunnelProcedure = (id?: ProcedureId) => id === 'tunnelTravel' || id === 'tunnelCamp'
export const usesCompanySize = (id: ProcedureId) => isContractBattle(id) || isTunnelProcedure(id) || id === 'enter' || id === 'explore' || id === 'leave' || id === 'dungeonContractBattle' || id === 'woodcut'
const directedOffer = (id: ProcedureId) => id === 'expeditionOffer' || id === 'infestationOffer'
const directionDistance = (id: ProcedureId) => id === 'infestationOffer' ? 10 : 6

export const needsOutcome = (id: ProcedureId) => id === 'fieldObjective' || id === 'event' || id === 'contact' || id === 'explore' || id === 'borderBattle' || id === 'artifactBattle' || id === 'dragonBattle' || id === 'dungeonContractBattle' || isContractBattle(id)
export function procedureOutcome(state: SoloState, pending: Pending) {
  const code = state.travelCheck?.code
  if (pending.hazard) return false
  if (pending.survey) return !dungeonRoll(state, pending) && Boolean(prompt(state)?.dungeonEvent || prompt(state)?.encounter)
  if (pending.id === 'hunt') return Boolean(huntGame(pending))
  if (pending.id === 'woodcut') return pending.face === 1
  if (isTunnelProcedure(pending.id)) return pending.tunnelThreat !== undefined || Boolean(tunnelFight(pending))
  if (pending.id === 'dispatchAmbush') return (pending.face ?? 0) >= 3
  return needsOutcome(pending.id) && (pending.id !== 'event' || code === undefined || code <= 12 || pending.target === 'encounter')
}
function iceMawDefendersDue(state: SoloState, pending: Pending) {
  const mission = activeMission(state)
  return mission?.kind === 'iceMawAttack' ? purgeMawDice(mission.guardCount ?? pending.companySize!, pending.mawRolls ?? []) : 0
}

function purgeDefendersDue(state: SoloState, pending: Pending) {
  if ((pending.face ?? 0) < 5) return 0
  const mission = activeMission(state)
  const members = (mission?.kind === 'purge' ? mission.guardCount : undefined) ?? pending.companySize!
  return purgeMawDice(members, pending.mawRolls ?? [])
}

function corruptedBattlePack(state: SoloState, pending: Pending) {
  const mission = activeMission(state)
  if (mission?.kind === 'corruptedBeasts' && pending.face !== undefined) {
    return corruptedPack(pending.face, mission.guardCount ?? pending.companySize!, pending.warband?.followers ?? [])
  }
}

function wolfBattlePack(state: SoloState, pending: Pending) {
  const mission = activeMission(state)
  if (mission?.kind === 'wolves') return wolfPack(mission.guardCount ?? pending.companySize!, pending.warband?.followers ?? [])
}

export function wagonFoesHindered(state: SoloState) {
  const mission = activeMission(state)
  return state.pending?.id === 'wagonBattle' && mission?.kind === 'frostcrown' && (mission.incident === 2 || mission.incident === 3)
}

function wagonWolfPack(state: SoloState, pending: Pending) {
  const mission = activeMission(state)
  if (pending.id === 'wagonBattle' && mission?.kind === 'frostcrown' && mission.incident === 1) {
    return wolfPack(mission.guardCount ?? pending.companySize!, pending.warband?.followers ?? [])
  }
}

function currentWarband(state: SoloState, pending: Pending) {
  const mission = activeMission(state)
  if (isTunnelProcedure(pending.id) && tunnelFight(pending) === 'undead') {
    const draw = pending.warband ?? { followers: [] }
    return { family: 'undead' as const, draw, ...infestationRoster('undead', Math.max(3, pending.companySize!), draw, state.namedWarbands, 'none') }
  }
  if (pending.id === 'ulrokRescueBattle' && mission?.kind === 'ulrokRescue') {
    const draw = pending.warband ?? { followers: [] }
    return { family: 'ulrok' as const, draw, ...infestationRoster('ulrok', mission.guardCount ?? pending.companySize!, draw, state.namedWarbands, 'none') }
  }
  if (pending.id === 'wagonBattle' && mission?.kind === 'frostcrown' && mission.incident && mission.incident >= 2 && mission.incident <= 4) {
    const family = mission.incident === 4 ? 'bandit' : 'skulkrin'
    const draw = pending.warband ?? { followers: [] }
    const group = infestationRoster(family, mission.guardCount ?? pending.companySize!, draw, state.namedWarbands, 'none')
    return { family, draw, ...group, roster: family === 'bandit' ? wagonBandits(group.roster) : group.roster } as const
  }
  const justice = pending.id === 'justiceBattle' && mission?.kind === 'justice' ? mission : undefined
  const fugitive = pending.id === 'fugitiveBattle' && mission?.kind === 'fugitive' ? mission : undefined
  const caravan = pending.id === 'caravanBattle' && mission?.kind === 'caravan' ? mission : undefined
  if (pending.id === 'cursedBattle' && mission?.kind === 'cursedSite') {
    const family = cursedFamily(mission.incident)
    if (!family) return
    const draw = pending.warband ?? { followers: [] }
    return { family, draw, ...infestationRoster(family, mission.guardCount ?? pending.companySize!, draw, state.namedWarbands, 'none') }
  }
  if (pending.id === 'mountainBountyBattle' && mission?.kind === 'mountainBounty' || pending.id === 'fallenWarriorBattle' && mission?.kind === 'fallenWarrior') {
    const family = mission.kind === 'mountainBounty' ? 'bandit' : 'troll'
    const draw: WarbandDraw = pending.warband ?? { followers: [], ...(family === 'troll' && { nameSides: 10 }) }
    return { family, draw, ...infestationRoster(family, mission.guardCount ?? pending.companySize!, draw, state.namedWarbands, 'named') } as const
  }
  const family = caravan ? caravanIncident(caravan.incident)?.family
    : pending.id === 'dungeonContractBattle' && isDungeonMission(mission) ? dungeonMissionFamily(mission)
    : pending.id === 'infestationBattle' && mission?.kind === 'infestation' ? infestationFamily(pending.face)
      : justice || fugitive ? 'bandit' : pending.id === 'iceTrollBattle' && mission?.kind === 'iceTrolls' ? 'troll'
        : (pending.id === 'stonesBattle' && mission?.kind === 'stones' || pending.id === 'graveyardBattle' && mission?.kind === 'graveyard') ? 'undead' : undefined
  if (!family || family === 'wolf' || family === 'nightleech' || !(mission?.kind === 'infestation' || mission?.kind === 'justice'
    || mission?.kind === 'iceTrolls' || mission?.kind === 'stones' || mission?.kind === 'fugitive' || mission?.kind === 'caravan' || mission?.kind === 'graveyard' || isDungeonMission(mission))) return
  const fullTrollNames = family === 'troll' && (mission.kind === 'iceTrolls' || mission.kind === 'palacePurge' || mission.kind === 'caravan' || mission.kind === 'infestation' && mission.fullTrollNames)
  const draw: WarbandDraw = pending.warband ?? { followers: [], ...(fullTrollNames && { nameSides: 10 }) }
  const reserve = mission.kind === 'wantedBandit' ? 'named' : justice ? 'leaderOnly' : mission.kind === 'iceTrolls' || mission.kind === 'stones' || mission.kind === 'caravan' || mission.kind === 'graveyard' ? 'none' : 'leader'
  const companySize = mission.kind === 'stones' || mission.kind === 'fugitive' || mission.kind === 'caravan' ? Math.max(3, pending.companySize!) : pending.companySize!
  const group = infestationRoster(family, mission.guardCount ?? companySize, draw, state.namedWarbands, reserve)
  if (fugitive) {
    const [leader, ...followers] = group.roster
    return { family, draw, ...group, roster: [{ ...leader!, name: fugitiveName, namedId: fugitive.id }, ...followers] }
  }
  if (justice) {
    const [leader, ...followers] = group.roster
    const name = justice.warrant.name
    return { family, draw, ...group, roster: [{ ...leader!, name: text(name, name) }, ...followers] }
  }
  return { family, draw, ...group }
}

export function usesNativeTrollCombat(state: SoloState) {
  const pending = state.pending
  return pending?.id === 'iceTrollBattle' || pending?.id === 'fallenWarriorBattle' || pending?.id === 'caravanBattle' && currentWarband(state, pending)?.family === 'troll' || pending?.survey?.warband?.family === 'troll'
    || pending?.id === 'dungeonContractBattle' && activeMission(state)?.kind === 'palacePurge' && currentWarband(state, pending)?.family === 'troll'
}

function warbandDice(state: SoloState, pending: Pending): { sides: 6 | 10; count: number } | undefined {
  const group = currentWarband(state, pending)
  if (requiresNamedLeader(pending.id) && group?.needsName) return { sides: group.draw.nameSides ?? 6, count: 1 }
  if (group?.remaining) return { sides: 10, count: group.remaining }
  if (group?.needsName) return { sides: group.draw.nameSides ?? 6, count: 1 }
}

function isClearanceMission(mission?: Mission): mission is ClearanceMission {
  return mission?.kind === 'tunnels' && Boolean(mission.clearance)
}

function tunnelClearanceAt(state: SoloState, mission = activeMission(state)) {
  const transit = state.tunnel
  if (!transit || !isClearanceMission(mission)) return
  const exit = mission.clearance.exit
  if (transit.entrance === mission.destination && transit.exit === exit
    || transit.entrance === exit && transit.exit === mission.destination) return mission
}

export function availableTunnelRoutes(state: SoloState) {
  const routes = tunnelRoutes(state.current)
  const mission = activeMission(state)
  if (isClearanceMission(mission) && state.current === mission.destination && mission.clearance.exit && !mission.objectiveDone) {
    return routes.filter(route => route.exit === mission.clearance.exit)
  }
  return routes
}

function nextTunnelProgress(transit: TunnelTransit) {
  return transit.delay ? transit.progress
    : Math.max(0, Math.min(transit.shifts, transit.progress + (transit.returning ? -1 : 1)))
}

function positionInTunnel(transit: TunnelTransit, mission: ClearanceMission, progress = transit.progress) {
  const position = progress / transit.shifts
  return transit.entrance === mission.destination ? position : 1 - position
}

function tunnelThreatAhead(state: SoloState, mission = tunnelClearanceAt(state)) {
  if (!mission || !state.tunnel) return
  const transit = state.tunnel
  const here = positionInTunnel(transit, mission)
  const next = positionInTunnel(transit, mission, nextTunnelProgress(transit))
  return mission.clearance.threats.filter(threat => threat.id !== transit.evaded
    && threat.position >= Math.min(here, next) && threat.position <= Math.max(here, next))
    .sort((a, b) => Math.abs(a.position - here) - Math.abs(b.position - here) || a.id - b.id)[0]
}

function pendingTunnelThreat(state: SoloState, pending: Pending) {
  return pending.tunnelThreat === undefined ? undefined
    : tunnelClearanceAt(state)?.clearance.threats.find(threat => threat.id === pending.tunnelThreat)
}

export function tunnelClearanceCombat(state: SoloState) {
  const pending = state.pending
  return Boolean(pending && isTunnelProcedure(pending.id) && tunnelClearanceAt(state) && tunnelRoster(state, pending))
}

export function tunnelClearanceVictory(state: SoloState) {
  const pending = state.pending
  const roster = pending && tunnelRoster(state, pending)
  const enemies = pending?.tactical?.enemies.filter(enemy => enemy.kind !== 'npc')
  return Boolean(roster && enemies && enemies.every(enemy => enemy.hp === 0) && matchesRoster(enemies, roster))
}

function legalClearanceEnding(state: SoloState, resolution?: Resolution) {
  const pending = state.pending!
  const ending = resolution?.ending
  if (!pending.tactical || !ending) return false
  if (ending === 'victory') return tunnelClearanceVictory(state)
  if (ending === 'alternative') return pending.opposition?.routed === true && !tunnelClearanceVictory(state)
    && resolution.outcome === 'failure'
  return ending === 'escape' || ending === 'defeat' || ending === 'partySurrender'
}

function tunnelClearanceStep(state: SoloState, mission: ClearanceMission, shelter: TunnelTransit['shelter'], campDue: TunnelTransit['campDue']) {
  const transit = state.tunnel!
  const pending = state.pending!
  const ending = pending.resolution?.ending
  const travelling = pending.id === 'tunnelTravel'
  const original = pendingTunnelThreat(state, pending)
  const roster = tunnelRoster(state, pending)
  const flight = ending === 'escape' || ending === 'defeat' || ending === 'partySurrender'
  const regrouped = roster && ending !== 'victory' ? regroupAfterFlee(pending, state.party) : undefined
  const next = travelling ? nextTunnelProgress(transit) : transit.progress
  const position = (positionInTunnel(transit, mission) + positionInTunnel(transit, mission, next)) / 2
  const threat: TunnelThreat | undefined = regrouped && roster ? {
    ...regrouped, ...(ending === 'alternative' && { tactical: { ...regrouped.tactical!, enemies: pending.tactical!.enemies } }),
    id: original?.id ?? state.journal.length, position: original?.position ?? position, roster,
    moraleChecks: ending === 'alternative' ? pending.opposition?.checked.filter(key => !key.startsWith('round-')) : undefined,
  } : undefined
  const cleared = Boolean(roster && !threat)
  const clearance = { ...mission.clearance, cleared: mission.clearance.cleared + Number(cleared),
    threats: [...mission.clearance.threats.filter(item => item.id !== original?.id), ...(threat ? [threat] : [])] }
  const missions = roster ? state.missions.map(entry => entry.id === mission.id
    ? { ...mission, clearance, objectiveDone: !!mission.crossedTo && !clearance.threats.length } : entry) : state.missions
  const blocked = original && cleared && tunnelThreatAhead(state, { ...mission, clearance })
  const progress = threat || blocked ? transit.progress : next
  const delay = Math.max(0, (transit.delay ?? 0) - Number(travelling && !threat)) + (tunnelEventAt(state)?.delay ?? 0)
  const tunnel: TunnelTransit = { ...transit, progress, shelter, campDue, delay: delay || undefined,
    returning: flight ? transit.returning ? undefined : true : transit.returning,
    evaded: flight && threat ? threat.id : progress !== transit.progress ? undefined : transit.evaded }
  const detail = flight && threat ? text('A companhia mudou de direção. O bando sobrevivente continua no trecho.',
    'The company reversed direction. The surviving group remains in the tunnel.')
    : threat ? text('Os inimigos se dispersaram pelo túnel. A companhia pode avançar para retomar o confronto.',
      'The enemies scattered through the tunnel. Advancing will resume the encounter.')
      : cleared ? text('A companhia eliminou a ameaça no túnel.', 'The company eliminated the threat in the tunnel.') : undefined
  return { tunnel, missions, detail }
}

export function tunnelEventAt(state: SoloState) {
  const pending = state.pending
  if (pending?.id === 'tunnelTravel' && pending.faces) return tunnelEvent(rollPercentile(pending.faces))
  if (pending?.id === 'tunnelCamp' && pending.face) return tunnelCampEvent(pending.face, !!state.tunnel?.campDue)
}

export function tunnelEventNeedsNote(state: SoloState) {
  return !!state.pending && !tunnelFight(state.pending) && !!tunnelEventAt(state)?.guided
}

export function tunnelFatigue(state: SoloState) {
  const event = tunnelEventAt(state)
  return event?.toll === 5 && state.pending?.tunnelChoice === 'paid' ? -1 : event?.fatigue ?? 0
}

function tunnelFight(pending: Pending): TunnelFight | undefined {
  if (pending.id === 'tunnelCamp') return pending.face ? tunnelCampEvent(pending.face, true).fight : undefined
  if (!pending.faces) return
  const result = rollPercentile(pending.faces)
  const event = tunnelEvent(result)
  if (event?.toll === 10 && pending.tunnelChoice === 'declined') return 'necromancer'
  if (Math.ceil(result / 2) === 20 && (pending.tunnelRoll ?? 0) >= 4) return 'nightleeches'
  if (Math.ceil(result / 2) === 45 && pending.tunnelRoll === 6) return 'undead'
  return event?.fight
}

export function tunnelDice(state: SoloState, pending = state.pending) {
  if (!pending || !isTunnelProcedure(pending.id) || pending.tunnelThreat !== undefined) return
  if (pending.id === 'tunnelTravel') {
    if (pending.face === undefined) return { kind: 'advance', count: 1, sides: 6 } as const
    if (pending.face <= 3 && !state.tunnel?.shelter && !pending.faces) return { kind: 'event', count: 2, sides: 10 } as const
  } else if (pending.check && !checkPassed(pending.check) && pending.face === undefined) {
    return { kind: 'camp', count: 1, sides: 10 } as const
  }
  if (tunnelEventAt(state)?.roll && pending.tunnelRoll === undefined) return { kind: 'detail', count: 1, sides: 6 } as const
  if (tunnelFight(pending) === 'undead') {
    const dice = warbandDice(state, pending)
    if (dice) return { kind: 'warband' as const, ...dice }
  }
}

function tunnelRoster(state: SoloState, pending: Pending): EnemyGroup[] | undefined {
  const rematch = pendingTunnelThreat(state, pending)
  if (rematch) return rematch.roster
  const fight = tunnelFight(pending)
  if (!fight || tunnelDice(state, pending)) return
  if (fight === 'undead') return currentWarband(state, pending)?.roster
  const count = Math.max(3, pending.companySize!)
  if (fight === 'necromancer') return [
    { profile: 'necromancer', name: text('Necromante', 'Necromancer'), count: 1, undead: true },
    { profile: 'skeleton', name: text('Servo Esqueleto', 'Skeleton Servant'), count: count - 1 },
  ]
  if (fight === 'frostRats') return [{ profile: 'rat-giant', name: text('Rato da Geada', 'Frost Rat'), count: pending.tunnelRoll! + 2 }]
  if (fight === 'nightleeches') return [{ profile: 'leech-giant', name: text('Sanguessuga Noturna', 'Nightleech'), count }]
  return [{ profile: 'wolf-dire', name: text('Lobo-sombra', 'Wolfshadow'), count }]
}

function wantedTarget(pending?: Pending) {
  const named = pending?.warband?.namedId
  if (named) return pending?.tactical?.enemies.find(enemy => enemy.namedId === named)
}

export function namedMountainLeaderFled(state: SoloState) {
  return Boolean(state.pending && requiresNamedLeader(state.pending.id) && state.pending.opposition?.routed)
    && (wantedTarget(state.pending)?.hp ?? 0) > 0
}

export function wantedBanditFled(state: SoloState) {
  return state.pending?.id === 'dungeonContractBattle' && activeMission(state)?.kind === 'wantedBandit'
    && Boolean(state.pending.opposition?.routed) && (wantedTarget(state.pending)?.hp ?? 0) > 0
}

export function fugitiveTarget(state: SoloState) {
  const pending = state.pending
  const mission = activeMission(state)
  if (pending?.id === 'fugitiveBattle' && mission?.kind === 'fugitive') {
    return pending.tactical?.enemies.find(enemy => enemy.namedId === mission.id)
  }
}

export function fugitiveSurrenderReady(state: SoloState) {
  const target = fugitiveTarget(state)
  const pending = state.pending
  return !!target && target.hp > 0 && !pending?.attack && !pending?.opposition?.turn?.incoming
    && !!pending?.tactical?.enemies.every(enemy => enemy.id === target.id || enemy.kind === 'npc' || !activeEnemy(enemy))
}

export function fugitiveGangFled(state: SoloState) {
  return Boolean(state.pending?.opposition?.routed && (fugitiveTarget(state)?.hp ?? 0) > 0 && !fugitiveSurrenderReady(state))
}

function chooseWarbandName(state: SoloState, family: Parameters<typeof namedWarbandEnemy>[0], draw: WarbandDraw, face: number) {
  const person = namedWarbandEnemy(family, face)!
  const prior = state.namedWarbands?.[person.id]
  const names = [...(draw.names ?? []), face]
  if (prior?.defeatedAt !== undefined || state.pending?.id === 'mountainBountyBattle' && prior) return { draw: { ...draw, names }, namedWarbands: state.namedWarbands }
  return { draw: { ...draw, names, namedId: person.id }, namedWarbands: {
    ...state.namedWarbands, [person.id]: { at: state.minute, site: state.current!, sightings: (prior?.sightings ?? 0) + 1 },
  } }
}

function dungeonNamedDeaths(state: SoloState, namedId?: string, board?: GmEncounter) {
  const iceguard = findIceguard(namedId)
  const prior = iceguard && state.namedIceguards?.[iceguard.id]
  if (iceguard && prior && prior.defeatedAt === undefined && board?.enemies.some(enemy => enemy.namedId === namedId && enemy.hp === 0)) {
    return { namedIceguards: { ...state.namedIceguards, [iceguard.id]: { ...prior, defeatedAt: state.minute + sceneMinutes } } }
  }
  return { namedWarbands: warbandDeaths(state, namedId, board) }
}

function warbandDeaths(state: SoloState, namedId?: string, board?: GmEncounter, captured?: true) {
  const prior = namedId && state.namedWarbands?.[namedId]
  if (namedId && prior && prior.defeatedAt === undefined && (captured || board?.enemies.some(enemy => enemy.namedId === namedId && enemy.hp === 0))) {
    return { ...state.namedWarbands, [namedId]: { ...prior, defeatedAt: state.minute + sceneMinutes, ...(captured && { captured }) } }
  }
  return state.namedWarbands
}

export function procedureDice(state: SoloState, pending: Pending) {
  if (pending.survey) return dungeonRoll(state, pending)?.count ?? 0
  if (!needsRoll(state, pending)) return 0
  if (pending.id === 'cursedOffer') return pending.face ? 3 : 1
  if (pending.id === 'xry') return 4
  if (pending.id === 'mediationOpening') return 2
  if (isFieldWarbandBattle(pending.id)) return warbandDice(state, pending)?.count ?? 0
  if (pending.id === 'surveySettlement') return settlementLayout(currentLocation(state)!, pending.settlementRolls ?? []).remaining
  if (pending.chamberRolls) return chamberDefenders(state.current!, pending.chamberRolls).remaining
  if (pending.id === 'iceMawBattle') return iceMawDefendersDue(state, pending)
  if (pending.id === 'purgeBattle' && pending.face !== undefined) return purgeDefendersDue(state, pending)
  if (pending.id === 'infestationBattle' && pending.face !== undefined) return warbandDice(state, pending)?.count ?? 0
  if (pending.id === 'dungeonContractBattle') return warbandDice(state, pending)?.count ?? 0
  if (pending.id === 'fugitiveBattle' || pending.id === 'caravanBattle' || pending.id === 'justiceBattle') return warbandDice(state, pending)?.count ?? 0
  if (pending.id === 'iceTrollBattle' || pending.id === 'stonesBattle' || pending.id === 'graveyardBattle') return warbandDice(state, pending)?.count ?? 0
  if (pending.id === 'wagonBattle') return wagonWolfPack(state, pending)?.remaining ?? warbandDice(state, pending)?.count ?? 0
  if (pending.id === 'corruptedOffer') return 3
  if (pending.id === 'corruptedBattle') return pending.face === undefined ? 1 : corruptedBattlePack(state, pending)?.remaining ?? 0
  if (pending.id === 'corruptedSpoils') {
    const mission = activeMission(state)
    return mission?.kind === 'corruptedBeasts' ? mission.lootDue ?? 0 : 0
  }
  if (pending.id === 'wolfBattle') return wolfBattlePack(state, pending)?.remaining ?? 0
  if (pending.id === 'wolfSpoils') {
    const mission = activeMission(state)
    return mission?.kind === 'wolves' ? mission.lootDue ?? 0 : 0
  }
  if (pending.id === 'ulrokSpoils') {
    const mission = activeMission(state)
    return mission?.kind === 'ulrokRescue' ? ulrokOrdinaryLootAt(state) || (mission.namedDrops?.[state.current!] ? 2 : 0) : 0
  }
  if (pending.id === 'iceTrollSpoils') {
    const mission = activeMission(state)
    return mission?.kind === 'iceTrolls' ? mission.lootDue ?? 0 : 0
  }
  if (pending.id === 'stonesSpoils') {
    const mission = activeMission(state)
    return mission?.kind === 'stones' ? mission.lootDue || (mission.namedSpoils ? 2 : 0) : 0
  }
  if (pending.id === 'justiceOffer' || pending.id === 'caravanOffer') return 4
  if (pending.id === 'rimehornSpoils') {
    const mission = activeMission(state)
    return mission?.kind === 'rimehornHunt' ? mission.lootDue ?? 0 : 0
  }
  if (pending.id === 'dungeonContractSpoils') return (sewerPlagueAt(state) ?? dungeonMissionAt(state))?.lootDue ?? 0
  if (pending.id === 'checkTravel') return paces[state.travelCheck!.pace].count
  if (pending.id === 'dispatch' || pending.id === 'guardhouse' || pending.id === 'hunt') return 2
  if (pending.id === 'dragonClaim') return recoveredDragonScales(dragonClaimAt(state)?.loot)
  if (pending.id === 'success') {
    const mission = activeMission(state)
    if (mission?.kind === 'epic') return 2
    if (isDungeonMission(mission)) return dungeonDeliveryDice(mission)
    if (mission?.kind === 'corruptedBeasts' || mission?.kind === 'iceTrolls' || mission?.kind === 'wolves' || mission?.kind === 'ulrokRescue') return mission.trophies ?? 0
    if (isMainMission(mission)) return mission.emblems ?? 0
  }
  return pending.id === 'contact' && pending.guided ? 2 : 1
}

export function procedureDieSides(state: SoloState, pending: Pending): 4 | 6 | 10 {
  if (pending.survey) return dungeonRoll(state, pending)?.sides ?? 6
  if (pending.id === 'surveySettlement') return settlementDice(currentLocation(state)!).sides
  if (pending.id === 'wagonBattle') return wagonWolfPack(state, pending) ? 10 : warbandDice(state, pending)?.sides ?? 10
  if (pending.id === 'corruptedBattle') return pending.face === undefined ? 6 : 10
  if (pending.id === 'iceMawBattle' || pending.id === 'wolfBattle' || pending.id === 'fugitiveOffer') return 10
  if (pending.id === 'guardhouse' || pending.id === 'justiceOffer' || pending.id === 'hunt' || pending.chamberRolls || pending.id === 'purgeBattle' && (pending.face ?? 0) >= 5) return 10
  if (pending.id === 'infestationBattle' || pending.id === 'dungeonContractBattle' || pending.id === 'justiceBattle' || pending.id === 'iceTrollBattle' || pending.id === 'stonesBattle' || pending.id === 'fugitiveBattle' || pending.id === 'caravanBattle' || pending.id === 'graveyardBattle' || isFieldWarbandBattle(pending.id)) return warbandDice(state, pending)?.sides ?? 6
  if (pending.id === 'dungeonContractSpoils') {
    const contract = sewerPlagueAt(state) ?? dungeonMissionAt(state)
    return dungeonLootSides(contract && dungeonMissionFamily(contract))
  }
  if (pending.id === 'iceTrollSpoils' || pending.id === 'stonesSpoils' || pending.id === 'ulrokSpoils') return 10
  if (pending.id === 'success') {
    const kind = activeMission(state)?.kind
    if (kind === 'epic' || kind === 'caravan') return 10
  }
  return pending.id === 'countdown' ? dueWeather(state)?.sides ?? 6 : 6
}

export function travelDistance(speed: number, hazardous: boolean, pace: Pace = 'normal') {
  return speed / feetPerSquare * paces[pace].multiplier * (hazardous ? 0.5 : 1)
}

export function prompt(state: SoloState): {
  title: Text; detail?: Text; dungeonEvent?: true; objective?: typeof assignments[number]['discovery']; encounter?: { profile: string; count: number; roster?: readonly EnemyGroup[] }
} | undefined {
  const pending = state.pending
  if (!pending) return
  if (pending.id === 'woodcut' && pending.face === 1) {
    const profile = 'treant'
    const name = locationFor(state)?.realm === 'iceguard' ? text('Ente de Farorn', 'Farorn Treant') : text('Ente de Fangrim', 'Fangrim Treant')
    const count = Math.max(3, pending.companySize ?? state.party.length)
    return { title: woodTrouble[0]!.label, detail: woodTrouble[0]!.guide, encounter: { profile, count, roster: [{ profile, name, count }] } }
  }
  const current = currentLocation(state)
  const chosen = pending.face ?? pending.faces?.[0]
  const check = state.travelCheck
  if (isTunnelProcedure(pending.id)) {
    const roster = tunnelRoster(state, pending)
    const rematch = pending.tunnelThreat !== undefined
    return { title: rematch ? text('Bando sobrevivente no túnel', 'Surviving group in the tunnel') : procedures[pending.id].label,
      detail: rematch ? text('A companhia voltou a encontrar os inimigos que ficaram neste trecho.',
        'The company encountered the enemies left in this part of the tunnel.') : tunnelEventAt(state)?.guide,
      encounter: roster?.length ? makeEncounter(roster) : undefined }
  }
  if (pending.id === 'xry') return { title: xryTournamentAt(state) ? xryTitle : procedures.xry.label }
  if (pending.id === 'herbOffer') return { title: procedures.herbOffer.label, detail:
    text('O alquimista indica uma área reservada. A coleta vale no hexágono indicado e nos vizinhos.',
      'The alchemist points out a confidential area. Gather in the indicated hex or its neighbors.') }
  if (pending.id === 'surveySettlement') {
    const rolls = pending.settlementRolls ?? []
    const { remaining } = settlementLayout(current!, rolls)
    const { count } = settlementDice(current!)
    const repeated = rolls.length - count
    return { title: procedures.surveySettlement.label, detail: remaining
      ? text('Resultados aceitos ' + (count - remaining) + ' de ' + count + '. Role os dados que faltam.',
        'Accepted results ' + (count - remaining) + ' of ' + count + '. Roll the remaining dice.')
      : repeated > 0 ? text('A Mesa fez ' + repeated + ' ' + (repeated === 1 ? 'repetição' : 'repetições') + ' para completar o sorteio. Confira os estabelecimentos.',
        'The table needed ' + repeated + ' ' + (repeated === 1 ? 'reroll' : 'rerolls') + ' to complete the draw. Review the establishments.')
        : text('Confira os estabelecimentos e confirme a descoberta.', 'Review the establishments and confirm the discovery.') }
  }
  if (pending.id === 'countdown') {
    const weather = dueWeather(state)!
    const [pt, en] = complicationText(weather.code)
    const die = 'Cd' + weather.sides
    return { title: weatherNames[weather.code], detail: text(pt.replace('Cd6', die), en.replace('Cd6', die)) }
  }
  if (pending.id === 'checkTravel' && pending.faces) {
    const code = complicationResult(pending.faces, check!.pace)
    return { title: procedures.checkTravel.label, detail: complicationText(code) }
  }
  if (pending.id === 'event' && check?.code !== undefined && pending.target !== 'encounter') {
    return { title: ['Complicação da viagem', 'Travel complication'], detail: complicationText(check.code) }
  }
  const encounter = (face: number) => ({ profile: pick(encounterProfiles, face), count: Math.max(1, Math.min(4, state.party.length)) })
  if (pending.id === 'settle' && chosen) {
    const settlement = pick(settlements, chosen)
    return { title: settlement.name, detail: settlement.feature }
  }
  if (pending.id === 'guardhouse') {
    const number = pending.guardhouseNumber ?? guardhouseMission(pending.faces)
    if (!number) return { title: procedures.guardhouse.label,
      detail: text('A Casa da Guarda usa a tabela de missões padrão de Icemark.', 'The guardhouse uses the Icemark standard mission table.') }
    if (number === 1 && contractVersion(pending) >= 1 && nearestAlliedCity(state.current!, state.locations)) return { title: escortTitle,
      detail: text('Acompanhe uma pessoa até a cidade anã mais próxima. Ela carrega as próprias rações e fica fora dos combates.',
        'Escort a traveler to the nearest dwarven city. They carry their own rations and stay out of combat.') }
    if (number === 2 && contractVersion(pending) >= 2 && expeditionPossible(state.current)) return { title: expeditionTitle,
      detail: text('Várias pessoas desapareceram na região. Confirme o contrato para sortear a direção a partir deste assentamento.',
        'Several people have disappeared in the region. Confirm the contract to roll a direction from this settlement.') }
    if (number === 3 && contractVersion(pending) >= 3 && nearestHut(state.current)) return { title: recoveryTitle,
      detail: text('Uma figura importante quer recuperar um objeto roubado. Os portadores estão na cabana mais próxima. Confirme para identificar o bando.',
        'An important figure wants a stolen object recovered. Its holders are at the nearest hut. Confirm to identify the gang.') }
    if (number === 5 && contractVersion(pending) >= 4 && icemarkMountainBySettlement.has(state.current!)) return { title: purgeTitle,
      detail: text('Caçadores desapareceram. Procure as feras na montanha mais próxima e volte à Guarda depois de abater todas.',
        'Hunters have gone missing. Find the beasts on the nearest mountain and return to the guardhouse after slaying them all.') }
    if (number === 6 && contractVersion(pending) >= 5 && expeditionPossible(state.current, 10)) return { title: infestationTitle,
      detail: text('Invasores tomaram a região. Confirme o contrato e sorteie a direção do hexágono ocupado.',
        'Invaders seized the region. Confirm the contract and roll a direction for the occupied hex.') }
    if (number === 14 && contractVersion(pending) >= 10 && nearestHut(state.current)) return { title: justiceTitle,
      detail: text('A Guarda quer eliminar um criminoso e seu bando. Confirme para sortear a identidade e a acusação.',
        'The guardhouse seeks the elimination of a criminal and their gang. Confirm to draw the identity and charge.') }
    if (number === 15 && contractVersion(pending) >= 11 && trollMountainsFrom(state.current).length) return { title: iceTrollTitle,
      detail: text('Trolls do gelo atacam a região. Escolha um dos cumes próximos que ficam a pelo menos cinco hexágonos.',
        'Ice Trolls raid the region. Choose one of the nearest mountain hexes at least five hexes away.') }
    if (number === 20 && contractVersion(pending) >= 16 && nearestAlliedSettlement(state.current!, state.locations)) return { title: livestockTitle,
      detail: text('Conduza o rebanho ao assentamento aliado mais próximo. Viaje até um hexágono por Jornada e entregue ao menos metade dos animais.',
        'Guide the herd to the nearest friendly settlement. Travel up to one hex per Shift and deliver at least half the animals.') }
    if (number === 18 && contractVersion(pending) >= 14 && wolfHillBySettlement.has(state.current!)) return { title: wolfHuntTitle,
      detail: text('Vá à colina mais próxima e derrote a matilha. Leve as presas recolhidas a qualquer assentamento aliado.',
        'Reach the nearest hill and defeat the pack. Bring any recovered fangs to a friendly settlement.') }
    if (number === 21 && contractVersion(pending) >= 17) return { title: herbMissionTitle,
      detail: text('O alquimista pede cinco Raízes da Geada, três Raízes de Teixo e uma Pétala Lunar. Mantenha a área de coleta em segredo.',
        'The alchemist asks for five Frostbite Roots, three Yew Roots, and one Moonpetal. Keep the gathering area secret.') }
    if (number === 22 && contractVersion(pending) >= 18 && nearestStones(state.current)) return { title: stonesTitle,
      detail: text('Luzes e vozes estranhas surgem nas Pedras Desgastadas mais próximas. Investigue o local e volte a um assentamento aliado.',
        'Strange lights and voices come from the nearest Weathered Stones. Investigate and report to a friendly settlement.') }
    if (number === 49 && contractVersion(pending) >= 36 && nearestTunnelGate(state.current)) return { title: tunnelClearanceTitle,
      detail: text('Entre pelo portão mais próximo. Escolha um trecho inteiro, elimine as ameaças que encontrar e volte ao assentamento de origem.',
        'Enter through the nearest gate. Choose a full section, eliminate any threats you find, and return to the settlement of origin.') }
    if (number === 23 && contractVersion(pending) >= 19 && nearestTunnelGate(state.current)) return { title: tunnelMissionTitle,
      detail: text('Entre pelo portão mais próximo, percorra um trecho inteiro da rede e volte para relatar o que encontrou.',
        'Enter through the nearest gate, traverse one full section of the network, and come back to report what you found.') }
    if (number === 24 && contractVersion(pending) >= 20 && woodForestFrom(state.current)) return { title: woodMissionTitle,
      detail: text('O assentamento precisa de combustível. Leve um machado de lenhador à floresta indicada e traga 20 peças de qualquer madeira.',
        'The settlement needs fuel. Take a Lumber Axe to the marked forest and bring back 20 pieces of any wood.') }
    if (number === 25 && contractVersion(pending) >= 21) return { title: redDragonTitle,
      detail: text('Procure rastros a cada novo hexágono depois de sair do assentamento. Siga os rastros, abata o grupo e relate a qualquer assentamento aliado.',
        'Search for tracks in each new hex after leaving the settlement. Follow them, slay the group, and report to any friendly settlement.') }
    if (number === 26 && contractVersion(pending) >= 22 && fugitiveSite(state.current!, 1)) return { title: fugitiveTitle,
      detail: text('O fugitivo se escondeu fora do assentamento. Determine o terreno, detenha o chefe vivo e leve-o a uma Guarda aliada.',
        'The fugitive fled the settlement. Determine the terrain, capture the chief alive, and take him to a friendly guardhouse.') }
    if (number === 27 && contractVersion(pending) >= 23 && nearestAlliedCity(state.current!, state.locations)) return { title: missingPersonTitle,
      detail: text('Uma pessoa desapareceu a caminho da cidade aliada mais próxima. Investigue por um dia e leve as notícias ao assentamento de partida.',
        'A person disappeared on the way to the nearest friendly city. Investigate for a full day and report to the original settlement.') }
    if (number === 48 && contractVersion(pending) >= 35 && wagonRoad(state.current)) return { title: wagonTitle,
      detail: text('A última remessa de cerveja da Coroa da Geada desapareceu. Procure a carroça a meio caminho da cidade mais próxima e traga a carga de volta.',
        'The last shipment of Frostcrown Ale went missing. Search for the wagon halfway to the nearest city and bring the cargo back.') }
    if (number === 45 && contractVersion(pending) >= 34 && canLocateCorrupted(state.current)) return { title: corruptedTitle,
      detail: text('Uma matilha corrompida ataca viajantes. Localize seu território e derrote-a. Assentamentos aliados pagam pelos troféus da caçada.',
        'A corrupted pack is attacking travelers. Locate its territory and defeat it. Friendly settlements pay for hunting trophies.') }
    if (number === 29 && contractVersion(pending) >= 25 && canLocateCaravan(state.current)) return { title: caravanTitle,
      detail: text('O mercador pede ajuda para recuperar a carga e encontrar os trabalhadores. Chegue até o fim do dia seguinte para encontrá-los vivos.',
        'The merchant asks you to recover the cargo and find the workers. Reach the wreck by the end of the following day to find them alive.') }
    if (number === 30 && contractVersion(pending) >= 26 && lostPetCity(state)) return { title: lostPetTitle,
      detail: text('Um animal de estimação fugiu para os esgotos. Encontre-o e leve-o de volta à superfície.',
        'A pet escaped into the city sewers. Find it and bring it back above ground.') }
    if (number === 31 && contractVersion(pending) >= 27 && nearestAlliedCity(state.current!, state.locations)) return { title: sacredEscortTitle,
      detail: text('Sacerdotes precisam levar uma relíquia à cidade aliada mais próxima para uma cerimônia. Eles viajam a pé e ficam fora dos combates.',
        'Priests need to carry a relic to the nearest allied city for a ceremony. They travel on foot and stay out of combat.') }
    if (number === 32 && contractVersion(pending) >= 27) return { title: graveyardTitle,
      detail: text('Gritos e aparições afastaram os moradores do cemitério. Entre ao anoitecer e prepare armas capazes de ferir mortos-vivos.',
        'Screams and apparitions have driven people away from the graveyard. Enter in the evening with weapons that can harm Undead.') }
    if (number === 38 && contractVersion(pending) >= 30 && nearestMountainRegion(state.current).length) return {
      title: text('Resgatar o caçador dos Ulroks', 'Rescue the hunter from the Ulroks'),
      detail: text('Atravesse as montanhas mais próximas. No terceiro hexágono de montanha, encontre os Ulroks e resgate o caçador.',
        'Cross the nearest mountains. On the third mountain hex, find the Ulroks and rescue the hunter.') }
    if (number === 37 && contractVersion(pending) >= 30 && distantTrollMountains(state.current).length) return availableWarbandName('troll', state.namedWarbands)
      ? { title: text('Recuperar o corpo do guerreiro', 'Recover the warrior’s body'),
        detail: text('Escolha uma montanha a pelo menos dez hexágonos. Derrote o líder nomeado e seu bando e traga o corpo de volta para o sepultamento.',
          'Choose a mountain at least ten hexes away. Defeat the named leader and the warband, then bring the body back for burial.') }
      : { title: procedures.guardhouse.label, detail: text('Todos os trolls nomeados já foram derrotados. A Guarda pode sortear outro contrato.',
        'All named trolls have been defeated. The guardhouse can draw another contract.') }
    if (number === 35 && contractVersion(pending) >= 29 && mediationFortress(state.current)) return { title: mediationTitle,
      detail: text('Vá à fortaleza mais próxima, negocie com a autoridade ofendida e passe a noite ali. Se houver acordo, leve a notícia de volta à Guarda.',
        'Travel to the nearest fortress, negotiate with the offended official, and stay the night. If there is a deal, report back to the guardhouse.') }
    if (number === 41 && contractVersion(pending) >= 32) return { title: aleTitle,
      detail: text('A taverna precisa de 10 Frutas do Gelo para preparar cerveja. Procure com uma foice em qualquer hexágono ao ar livre e volte aqui para entregar.',
        'The tavern needs ten Frostberries to brew ale. Forage with a sickle in any outdoor hex and bring them back here.') }
    if (number === 44 && contractVersion(pending) >= 33 && rimehornGround(state.current)) return { title: rimehornTitle,
      detail: text('O curandeiro pede dois chifres. Siga ao primeiro rebanho indicado e procure em hexágonos vizinhos se ainda faltar algum.',
        'The healer needs two horns. Reach the marked herd and check neighboring hexes if you still need any horns.') }
    if (number === 42 && contractVersion(pending) >= 32 && iceMawPlains(state.current).length) return { title: iceMawTitle,
      detail: text('Escolha uma planície a cerca de cinco hexágonos. As Fauces de Gelo atacarão assim que a companhia chegar.',
        'Choose a plains hex about five hexes away. The Ice Maws strike when the company arrives.') }
    if (number === 40 && contractVersion(pending) >= 31 && xryCity(state.current)) return { title: xryTitle,
      detail: text('A Guarda adianta 25 pratas. Na taverna da cidade indicada, vença três partidas seguidas com apostas de 10, 15 e 20 pratas.',
        'The guardhouse advances 25 silver. At the marked city tavern, win three consecutive matches with stakes of 10, 15 and 20 silver.') }
    if (number === 39 && contractVersion(pending) >= 31 && forbiddenTemple(state.current)) return { title: weaponBlessingTitle,
      detail: text('Receba o saco de armas da Guarda. Chegue a um altar no templo mais próximo e leve o saco consagrado de volta ao assentamento de origem.',
        'Collect the sack of weapons from the guardhouse. Reach an altar in the nearest temple and return the consecrated sack to the original settlement.') }
    if (number === 36 && contractVersion(pending) >= 29 && forbiddenTemple(state.current)) return { title: forbiddenRelicTitle,
      detail: text('A Guarda apreendeu uma relíquia. Leve-a ao templo mais próximo e deixe-a ao lado de um altar.',
        'The guardhouse seized a relic. Carry it to the nearest temple and leave it beside an altar.') }
    if (number === 33 && contractVersion(pending) >= 28) return { title: cursedTitle,
      detail: text('A Guarda quer que você investigue uma perturbação, vença o confronto e volte para relatar o que encontrou.',
        'The guardhouse asks you to investigate a disturbance, win the encounter, and return with a report.') }
    if (number === 34 && contractVersion(pending) >= 28 && icemarkBountyMountainBySettlement.has(state.current!)) return availableWarbandName('bandit', state.namedWarbands, true)
      ? { title: mountainBountyTitle, detail: text('Um bandido procurado se esconde na montanha. Elimine-o, derrote seu bando e relate a qualquer assentamento aliado.',
        'A wanted bandit is hiding in the mountains. Eliminate him, defeat his gang, and report to any friendly settlement.') }
      : { title: procedures.guardhouse.label, detail: text('A companhia já encontrou todos os bandidos da lista. A Guarda pode sortear outro contrato.',
        'The company has already encountered every bandit on the list. The guardhouse can draw another contract.') }
    const contract = dungeonContractOffer(number, state.current, contractVersion(pending))
    if (contract?.kind === 'wantedBandit' && !availableWarbandName('bandit', state.namedWarbands)) return {
      title: procedures.guardhouse.label,
      detail: text('A companhia já derrotou todos os bandidos da lista. A Guarda pode sortear outro contrato.',
        'The company has defeated every bandit on the list. The guardhouse can draw another contract.'),
    }
    if (contract) return { title: dungeonContract(contract.kind).title,
      detail: contract.kind === 'banditStronghold'
        ? text('Explore as ruínas mais próximas, derrote o chefe e informe qualquer assentamento aliado.',
          'Explore the nearest ruins, defeat the chief, and report to any friendly settlement.')
        : contract.kind === 'prisonerRescue'
          ? text('Explore a caverna mais próxima, derrote o patriarca e leve os prisioneiros a qualquer assentamento aliado.',
            'Explore the nearest cavern, defeat the patriarch, and bring the prisoners to any friendly settlement.')
          : contract.kind === 'iceWidow'
            ? text('Na caverna mais próxima, derrote as aranhas e procure a criança. Leve uma bandagem para tentar salvá-la.',
              'Defeat the spiders in the nearest cavern and find the child. Bring a bandage to attempt to save them.')
            : contract.kind === 'ruinRelic'
              ? text('O líder do bando nas ruínas mais próximas carrega a relíquia. Devolva-a a esta Guarda.',
                'The leader in the nearest ruins carries the relic. Return it to this guardhouse.')
              : contract.kind === 'palacePurge'
                ? text('Vá ao palácio mais próximo, identifique os ocupantes e derrote o líder com seu bando. Relate a vitória em um assentamento aliado.',
                  'Reach the nearest palace, identify the occupants, and defeat their leader and warband. Report the victory at a friendly settlement.')
                : contract.kind === 'cavernPurge'
                  ? text('Explore toda a caverna mais próxima e abata os inimigos que encontrar. Entregue os troféus em qualquer assentamento aliado.',
                    'Explore the entire nearest cavern and defeat any enemies you find. Deliver trophies to any friendly settlement.')
                  : contract.kind === 'templePurge'
                    ? text('Limpe o templo mais próximo. Aranhas ocupam as salas e um dragão vermelho guarda a câmara final. Relate a vitória em um assentamento aliado.',
                      'Clear the nearest temple. Spiders occupy the rooms and a red dragon guards the final chamber. Report the victory at a friendly settlement.')
                    : contract.kind === 'frostRatPurge'
                      ? text('Percorra todos os esgotos da cidade marcada e abata os Ratos da Geada. As caudas valem d6 pratas cada na entrega.',
                        'Explore all the sewers in the marked city and slay the Frost Rats. Each tail is worth d6 silver on delivery.')
                    : contract.kind === 'nightleechPurge'
                      ? text('Explore as ruínas mais próximas e abata as sanguessugas que encontrar. Entregue as presas em qualquer assentamento aliado.',
                        'Explore the nearest ruins and slay any nightleeches you find. Deliver the fangs to any friendly settlement.')
                      : contract.kind === 'priestRescue'
                        ? text('Explore o templo mais próximo até a câmara final. Leve uma bandagem e traga o sacerdote de volta a este assentamento.',
                          'Explore the nearest temple through its final chamber. Bring a bandage and return the priest to this settlement.')
                      : contract.kind === 'palacePlunder'
                        ? text('Explore o palácio mais próximo até a câmara final. Traga o saque escondido de volta a este assentamento.',
                          'Explore the nearest palace through its final chamber. Bring the hidden plunder back to this settlement.')
                      : text('Procure o bandido nas ruínas mais próximas e leve-o, vivo ou morto, a um assentamento aliado.',
                        'Find the wanted bandit in the nearest ruins and take them, alive or dead, to a friendly settlement.') }
    if (number === 50 && dragonHill(state.current, contractVersion(pending) >= 36)) return { title: dragonTitle,
      detail: text('As autoridades pedem que a companhia derrote os dragões na colina mais próxima e volte em até sete dias.',
        'The authorities ask the company to defeat the dragons at the nearest hill and return within seven days.') }
    if (number === 13 && pending.sourceWorld) return { title: provisionsTitle,
      detail: text('A Guarda precisa de 20 peças de carne. Cace com arco equipado e traga a coleta de volta a este assentamento. Sem prazo.',
        'The guardhouse needs 20 pieces of meat. Hunt with a bow equipped and bring your harvest back here. There is no deadline.') }
    if (number === 11 && pending.sourceWorld && nearestAlliedFortress(state.current!, state.locations)) return { title: investigationTitle,
      detail: text('Dois mercadores sumiram. Siga até a fortaleza aliada mais próxima, resolva ameaças na ida e volte para relatar o que encontrou.',
        'Two merchants went missing. Reach the nearest allied fortress, deal with threats on the way, and return to report what you found.') }
    if (number === 4) return { title: dispatchTitle,
      detail: text('A Casa da Guarda prepara uma encomenda. Confirme para sortear o volume e o destino.',
        'The guardhouse is preparing a parcel. Confirm to draw the parcel and destination.') }
    return { title: procedures.guardhouse.label, detail: text('O resultado SM' + number + ' ficará registrado neste assentamento. Este contrato ainda não é jogável na Mesa Solo.',
      'Result SM' + number + ' will stay recorded in this settlement. This contract is not yet playable in the Solo Table.') }
  }
  if (pending.id === 'recoveryOffer') {
    const foe = recoveryEnemy(chosen)
    const hideout = locationFor(state, nearestHut(state.current))
    const [pt, en] = hideout?.name ?? text('Cabana mais próxima', 'Nearest hut')
    return { title: recoveryTitle, detail: foe
      ? text(pt + ' · ' + foe.name[0] + '. A quantidade será igual à de integrantes vivos na chegada.',
        en + ' · ' + foe.name[1] + '. Their number equals the living company members on arrival.')
      : text('Destino · ' + pt + '. Role d6 para identificar os portadores do objeto.',
        'Destination · ' + en + '. Roll d6 to identify who holds the item.') }
  }
  if (pending.id === 'recoveryBattle') {
    const mission = activeMission(state)
    if (mission?.kind !== 'recovery') return
    const foe = recoveryEnemy(mission.foe)!
    const count = mission.guardCount ?? pending.companySize!
    return { title: procedures.recoveryBattle.label, detail: text('O último inimigo abatido carrega o objeto. Se o bando fugir com ele, a missão fracassa.',
      'The last enemy slain carries the item. If the gang flees with it, the mission fails.'), encounter: makeEncounter([{ ...foe, count }]) }
  }
  if (pending.id === 'rimehornTrail') return { title: procedures.rimehornTrail.label,
    detail: text('Escolha o hexágono vizinho onde seguir os rastros.', 'Choose the neighboring hex where you will follow the tracks.') }
  if (pending.id === 'rimehornBattle') {
    const mission = activeMission(state)
    if (mission?.kind !== 'rimehornHunt') return
    return { title: procedures.rimehornBattle.label, detail: text('O rebanho defende o território. Derrote os Rimehorns e role os despojos.',
      'The herd defends its territory. Defeat the Rimehorns and roll for trophies.'),
      encounter: makeEncounter([{ profile: 'rimehorn', name: rimehornName, count: mission.guardCount ?? pending.companySize! }]) }
  }
  if (pending.id === 'rimehornSpoils') return { title: procedures.rimehornSpoils.label,
    detail: text('Role d6 por Rimehorn abatido. De 1 a 3 sai Couro da Geada. De 4 a 6 sai um chifre.',
      'Roll d6 per Rimehorn defeated. A 1–3 gives Frosthide. A 4–6 gives one horn.') }
  if (pending.id === 'iceMawOffer') return { title: procedures.iceMawOffer.label,
    detail: text('Escolha uma planície verificada nos arredores indicados pela Guarda.',
      'Choose a verified plains hex in the area indicated by the guardhouse.') }
  if (pending.id === 'iceMawBattle') {
    const mission = activeMission(state)
    if (mission?.kind !== 'iceMawAttack') return
    const title = procedures.iceMawBattle.label
    if (iceMawDefendersDue(state, pending)) return { title, detail: text('O chão estremece. Role um d10 por vaga. Apenas uma Fauce pode ser ancestral.',
      'The ground trembles. Roll one d10 per slot. Only one Ice Maw can be Ancient.') }
    return { title, detail: text('As Fauces emergem e atacam. Abata todas e volte à Guarda de origem.',
      'The Ice Maws emerge and attack. Slay them all and return to the original guardhouse.'),
      encounter: makeEncounter(iceMawRoster(mission.guardCount ?? pending.companySize!, pending.mawRolls ?? [])) }
  }
  if (pending.id === 'purgeBattle') {
    const mission = activeMission(state)
    if (mission?.kind !== 'purge') return
    const title = procedures.purgeBattle.label
    if (!chosen) return { title, detail: text('A companhia chegou à montanha. Role d6 para revelar as feras.', 'The company has reached the mountain. Roll d6 to reveal the beasts.') }
    if (purgeDefendersDue(state, pending)) return { title, detail: text('Há Fauces de Gelo. Role um d10 por vaga. Apenas uma pode ser ancestral.',
      'Ice Maws are present. Roll one d10 per slot. Only one can be Ancient.') }
    const roster = purgeRoster(chosen, mission.guardCount ?? pending.companySize!, pending.mawRolls ?? [])
    const detail = chosen <= 2 ? text('O filhote vermelho prepara o sopro para o próximo turno. Cone Próximo, 2d6 de fogo, metade no êxito e Ardendo (Cd4) na falha. Recarga Cd6. É imune a fogo.',
      'The Red Hatchling prepares its breath for its next turn. Near cone, 2d6 Fire, half on a pass and Burning (Cd4) on a failure. Recharge Cd6. It is immune to Fire.')
      : text('Abata todas as feras e volte à Guarda que enviou a companhia.', 'Slay all beasts and return to the guardhouse that sent the company.')
    return { title, detail, encounter: makeEncounter(roster) }
  }
  if (pending.id === 'justiceOffer') {
    const warrant = pending.faces && justiceWarrant(pending.faces)
    if (warrant) return { title: justiceTitle, detail: warrant.crime }
    return { title: procedures.justiceOffer.label,
      detail: text('Role quatro d10 em ordem para identificar o início, o meio e o fim do nome, além da acusação.',
        'Roll four d10 in order to determine the start, middle and end of the name, then the charge.') }
  }
  if (pending.id === 'justiceBattle') {
    const group = currentWarband(state, pending)
    if (!group) return
    const title = procedures.justiceBattle.label
    if (group.remaining) return { title,
      detail: text('O alvo ocupa a vaga de chefe. Role d10 para as vagas restantes. Repita resultados 9 e 10.',
        'The target fills the chief’s slot. Roll d10 for the remaining slots. Reroll results of 9 and 10.') }
    return { title, detail: text('A Guarda exige a eliminação do alvo e de todo o bando.',
      'The guardhouse requires the defeat of the target and the entire gang.'), encounter: makeEncounter(group.roster) }
  }
  if (pending.id === 'corruptedOffer') {
    const title = procedures.corruptedOffer.label
    const target = pending.faces && corruptedGround(state.current, pending.faces)
    if (!target) return { title, detail: text('Role 2d6 para a distância e d6 para a direção. O destino fica em terra firme.',
      'Roll 2d6 for distance and a d6 for direction. The destination is on dry land.') }
    const distance = pending.faces![0]! + pending.faces![1]!
    const heading = explorationDirections[pending.faces![2]! - 1]!
    const place = locationFor(state, target.site)!.name
    return { title, detail: text(place[0] + ' · ' + distance + ' hexágonos para ' + heading[0] + '.',
      place[1] + ' · ' + distance + ' hexes to the ' + heading[1] + '.') }
  }
  if (pending.id === 'corruptedBattle') {
    const title = procedures.corruptedBattle.label
    if (pending.face === undefined) return { title, detail: text('Role d6 para identificar as feras que ocupam este território.',
      'Roll a d6 to identify the beasts occupying this territory.') }
    const pack = corruptedBattlePack(state, pending)
    const [pt, en] = corruptedFamily(pending.face).name
    return { title, detail: pack?.remaining
      ? text(pt + ' · role um d10 por vaga restante na matilha.', en + ' · roll a d10 for each remaining place in the pack.')
      : text(pt + ' · derrote a matilha para liberar o território.', en + ' · defeat the pack to free the territory.'),
      encounter: pack && !pack.remaining ? makeEncounter(pack.roster) : undefined }
  }
  const corruptHunt = pending.id === 'corruptedSpoils' ? activeMission(state) : undefined
  if (corruptHunt?.kind === 'corruptedBeasts' && corruptHunt.foe) {
    const faces = pending.faces ?? (pending.face ? [pending.face] : [])
    const trophy = corruptedFamily(corruptHunt.foe).trophy
    return { title: procedures.corruptedSpoils.label, detail: faces.length ? corruptedSpoils(corruptHunt.foe, faces).results
      : text('Role d6 por fera abatida. Cada ' + trophy[0] + ' rende 1d6 pratas.',
        'Roll a d6 per beast slain. Each ' + trophy[1] + ' is worth 1d6 silver.') }
  }
  if (pending.id === 'wolfBattle') {
    const pack = wolfBattlePack(state, pending)
    if (!pack) return
    return { title: procedures.wolfBattle.label, detail: pack.remaining
      ? text('Role d10 por vaga. A matilha pode ter um lobo alfa e um lobo atroz. Repita os resultados duplicados.',
        'Roll a d10 per slot. The pack may have one leader and one dire wolf. Reroll duplicates.')
      : text('Abata os lobos. Recolha as presas e relate o resultado em qualquer assentamento aliado.',
        'Slay the wolves. Collect the fangs and report the result at a friendly settlement.'),
      encounter: pack.remaining ? undefined : makeEncounter(pack.roster) }
  }
  if (pending.id === 'wolfSpoils') {
    const rolled = pending.faces ?? (pending.face ? [pending.face] : [])
    return { title: procedures.wolfSpoils.label, detail: rolled.length ? dungeonContractLoot('wolf', rolled).results
      : text('Role d6 por lobo abatido. Cada presa entregue rende 1d6 pratas.', 'Roll a d6 per wolf slain. Each fang you deliver pays 1d6 silver.') }
  }
  if (pending.id === 'stonesBattle' || pending.id === 'graveyardBattle') {
    const group = currentWarband(state, pending)
    if (!group) return
    const detail = group.remaining ? text('Role d10 por vaga. Necromante, Lorde Espectral e morto-vivo nomeado ocupam uma vaga cada. Repita os resultados duplicados.',
      'Roll d10 per slot. The Necromancer, Spectre Lord, and a named Undead each occupy one slot. Reroll duplicate roles.')
      : group.needsName ? text('Role d6 para identificar o morto-vivo nomeado. Se ele já caiu na campanha, repita o dado.',
        'Roll d6 to identify the named Undead. Reroll a foe already defeated in this campaign.')
        : pending.id === 'graveyardBattle' ? text('Risadas ecoam entre os túmulos. Mortos-vivos erguem-se da terra. Destrua todos para liberar o cemitério.',
          'Laughter echoes between the graves. Undead rise from the earth. Destroy them all to clear the graveyard.')
        : text('Os mortos-vivos emergem entre as pedras. Use os perfis de Vagabond e elimine o bando.',
          'Undead emerge among the stones. Use the Vagabond profiles and defeat the warband.')
    return { title: procedures.stonesBattle.label, detail,
      encounter: group.remaining || group.needsName ? undefined : makeEncounter(group.roster) }
  }
  if (pending.id === 'stonesSpoils') {
    const mission = activeMission(state)
    if (mission?.kind !== 'stones') return
    const faces = pending.faces ?? (pending.face ? [pending.face] : [])
    const detail = faces.length ? stonesLootResult(faces, !!mission.lootDue) : mission.lootDue
      ? text('Role d10 para cada morto-vivo comum abatido.', 'Roll d10 for each regular Undead slain.')
      : text('Role d100 na T29 para o inimigo nomeado.', 'Roll d100 on T29 for the named enemy.')
    return { title: procedures.stonesSpoils.label, detail }
  }
  if (pending.id === 'herdCare') {
    const herd = dueHerdCare(state)
    if (!herd) return
    return { title: procedures.herdCare.label,
      detail: text('Confira o rebanho ao fim do dia. Faça um teste de Sobrevivência. Em caso de falha, perde-se 10% dos animais que restam.',
        'Check the herd at the end of the day. Make a Survival Check. On a failure, 10% of the remaining animals are lost.') }
  }
  if (pending.id === 'herdArrival') return { title: procedures.herdArrival.label,
    detail: text('Entregue o rebanho ao comerciante. A recompensa pode ser recebida aqui ou no assentamento de partida.',
      'Deliver the herd to the merchant. Claim the reward here or at the starting settlement.') }
  if (pending.id === 'recoveryLoot') return { title: procedures.recoveryLoot.label,
    detail: text('O objeto caiu do último inimigo abatido. Recolha-o e leve-o à Guarda que enviou a companhia.',
      'The last enemy slain dropped the object. Collect it and return it to the guardhouse that sent the company.') }
  if (pending.id === 'trollMountainOffer') return { title: procedures.trollMountainOffer.label,
    detail: text('Escolha o destino entre as montanhas verificadas a cinco hexágonos da Guarda.',
      'Choose a destination among the verified mountains five hexes from the guardhouse.') }
  if (pending.id === 'iceTrollSpoils') {
    const title = procedures.iceTrollSpoils.label
    const rolled = pending.faces ?? (pending.face ? [pending.face] : [])
    return { title, detail: rolled.length ? dungeonContractLoot('troll', rolled).results
      : text('Role d10 para cada troll comum abatido. Cada fragmento de presa rende 1d6 pratas na entrega.',
        'Roll a d10 per defeated regular troll. Each tusk fragment pays 1d6 silver when delivered.') }
  }
  if (pending.id === 'infestationBattle' || pending.id === 'dungeonContractBattle' || pending.id === 'iceTrollBattle') {
    const wanted = pending.id === 'dungeonContractBattle' && activeMission(state)?.kind === 'wantedBandit'
    const trolls = pending.id === 'iceTrollBattle'
    const title = wanted ? wantedBattleTitle : procedures[pending.id].label
    const group = currentWarband(state, pending)
    if (!group) return { title, detail: text('A companhia chegou à região ocupada. Role d6 para revelar o bando.', 'The company has reached the occupied region. Roll d6 to reveal the warband.') }
    const [pt, en] = warbandName(group.family)
    if (group.remaining) return { title, detail: trolls
      ? text('Role um d10 por vaga. O chefe e um nomeado podem aparecer uma vez cada.',
        'Roll one d10 per slot. The chieftain and one named troll may appear once each.')
      : pending.id === 'dungeonContractBattle'
      ? wanted ? text('Uma vaga é do bandido procurado. Role um d10 para cada vaga restante do bando.',
        'One slot belongs to the wanted bandit. Roll one d10 for each remaining slot in the gang.')
        : text('O líder está confirmado. Role um d10 para cada vaga restante.', 'The leader is confirmed. Roll one d10 for each remaining slot.')
      : text(pt + ' ocupam a região. O líder está confirmado. Role um d10 para cada vaga restante.',
        en + ' occupy the region. The leader is confirmed. Roll one d10 for each remaining slot.') }
    if (group.needsName) return { title, detail: group.draw.names?.length
      ? text('O resultado indicou um inimigo já derrotado. Repita o dado.', 'The result named an enemy already defeated. Reroll the die.')
      : wanted ? text('Role d6 na tabela de Bandidos Nomeados para identificar o procurado.',
        'Roll a d6 on the Named Bandits table to identify the wanted bandit.')
        : group.draw.nameSides === 10 ? text('Role d10 na tabela de Trolls do Gelo Nomeados.', 'Roll a d10 on the Named Ice Trolls table.')
        : text('Um inimigo nomeado acompanha o bando. Role d6 para descobrir quem é.', 'A named enemy accompanies the warband. Roll d6 to determine who it is.') }
    return { title, detail: trolls
      ? text('Derrote o bando e volte à Guarda de partida. Consulte as Fraquezas e a Regeneração dos perfis no tabuleiro.',
        'Defeat the warband and return to the original guardhouse. Review profile Weaknesses and Regeneration on the board.')
      : pending.id === 'dungeonContractBattle'
      ? text('Resolva o confronto na planta tática.', 'Resolve the fight on the tactical map.')
      : text('Derrote ou disperse o bando e volte à Guarda de partida.', 'Defeat or rout the warband and return to the original guardhouse.'),
      encounter: makeEncounter(group.roster) }
  }
  if (pending.id === 'dungeonContractSpoils') {
    const contract = sewerPlagueAt(state) ?? dungeonMissionAt(state)
    if (!contract) return
    const family = dungeonMissionFamily(contract)
    if (!family) return
    const title = procedures.dungeonContractSpoils.label
    const rolled = pending.faces ?? (pending.face ? [pending.face] : [])
    if (rolled.length) return { title, detail: dungeonContractLoot(family, rolled, contract.queenCarapace, contract.kind === 'cavernPurge').results }
    if (contract.kind === 'cavernPurge') {
      const [pt, en] = cavernPurgeTrophy(family)
      return { title, detail: text('Role d' + dungeonLootSides(family) + ' por inimigo comum abatido. Troféu da missão · ' + pt + '. Cada um vale 1d6 pratas.',
        'Roll a d' + dungeonLootSides(family) + ' per defeated regular enemy. Mission trophy · ' + en + '. Each pays 1d6 silver.') }
    }
    const trophy = dungeonContractTrophy(family)
    if (!trophy) return { title, detail: text('Role um d10 por aranha derrotada e confira os materiais da p. 403.',
      'Roll one d10 per defeated spider and review the materials on p. 403.') }
    if (contract.kind === 'palacePurge') return { title, detail: text('Role um d10 por inimigo comum derrotado e confira os despojos.',
      'Roll one d10 per defeated regular enemy and review the loot.') }
    const [pt, en] = trophy
    const die = 'd' + dungeonLootSides(family)
    return { title, detail: text('Role um ' + die + ' por inimigo comum derrotado. ' + pt + ' vale 1d6 pratas na entrega.',
      'Roll one ' + die + ' per defeated regular enemy. Each ' + en + ' is worth 1d6 silver when delivered.') }
  }
  if (pending.id === 'releasePrisoners') return { title: procedures.releasePrisoners.label,
    detail: text('Os prisioneiros estão vivos. Liberte-os e acompanhe-os a um assentamento aliado.',
      'The prisoners are alive. Free them and escort them to a friendly settlement.') }
  if (pending.id === 'recoverPriest') return { title: procedures.recoverPriest.label,
    detail: text('O sacerdote está gravemente ferido. Faça um teste de Medicina agora e gaste uma bandagem. Se ele morrer, leve o corpo ao assentamento que enviou a missão.',
      'The priest is badly injured. Make a Medicine Check now and spend a bandage. If he dies, return his body to the settlement that gave the mission.') }
  if (pending.id === 'recoverChild') return { title: procedures.recoverChild.label,
    detail: text('A criança está viva, presa nas teias e gravemente ferida. Um teste de Medicina consome uma bandagem.',
      'The child is alive, bound in webs and badly injured. A Medicine Check consumes one bandage.') }
  if (pending.id === 'cavernOccupants') {
    const family = cavernFamilyOn(pending.face)
    const title = procedures.cavernOccupants.label
    if (!family) return { title, detail: text('Role d6 para identificar os habitantes e o troféu da missão.',
      'Roll a d6 to identify the inhabitants and the mission trophy.') }
    const [pt, en] = family === 'wolf' ? text('Lobos', 'Wolves') : warbandName(family)
    const [trophyPt, trophyEn] = cavernPurgeTrophy(family)
    return { title, detail: text(pt + ' ocupam a caverna. Troféu da missão · ' + trophyPt + '.',
      en + ' occupy the cavern. Mission trophy · ' + trophyEn + '.') }
  }
  if (pending.id === 'palaceOccupants') {
    const family = palaceFamilyOn(pending.face)
    const title = procedures.palaceOccupants.label
    if (!family) return { title, detail: text('Role d6 para identificar os ocupantes e o líder que deve ser derrotado.',
      'Roll a d6 to identify the occupants and the leader to defeat.') }
    const [pt, en] = warbandName(family)
    const [leaderPt, leaderEn] = warbandLeaderName(family)
    return { title, detail: text(pt + ' ocupam o palácio. Encontre e derrote ' + leaderPt + ' e seu bando.',
      en + ' occupy the palace. Find and defeat the ' + leaderEn + ' and their warband.') }
  }
  if (pending.id === 'relicAssailants') {
    const family = relicFamilyOn(pending.face)
    const title = procedures.relicAssailants.label
    if (!family) return { title, detail: text('Role d6 para identificar os habitantes e o líder que carrega a relíquia.',
      'Roll d6 to identify the inhabitants and the leader carrying the relic.') }
    const [pt, en] = warbandName(family)
    return { title, detail: text(pt + ' tomaram as ruínas. Procure a relíquia com o líder.', en + ' took over the ruins. Look for the relic with their leader.') }
  }
  if (pending.id === 'recoverRelic') return { title: procedures.recoverRelic.label,
    detail: text('A relíquia estava com o líder. Leve-a de volta à Guarda que enviou a companhia.',
      'The leader held the relic. Return it to the guardhouse that sent the company.') }
  if (pending.id === 'secureBandit') {
    const wanted = dungeonMissionAt(state)?.wanted
    return { title: procedures.secureBandit.label, detail: wanted?.alive
      ? text('Leve ' + wanted.name + ' sob custódia até um assentamento aliado.', 'Take ' + wanted.name + ' into custody and head to a friendly settlement.')
      : text('Leve o corpo de ' + wanted?.name + ' até um assentamento aliado.', 'Take the body of ' + wanted?.name + ' to a friendly settlement.') }
  }
  if (directedOffer(pending.id)) {
    const distance = directionDistance(pending.id)
    const title = procedures[pending.id].label
    const face = pending.expeditionRolls?.at(-1)
    const result = face === undefined ? undefined : expeditionDestination(state.current, face, distance)
    if (face === undefined || !result || 'site' in result) return { title, detail: distance === 6
      ? text('Role d6 para determinar a direção da região, a seis hexágonos da Guarda.', 'Roll d6 to locate the region six hexes from the guardhouse.')
      : text('Role d6 para localizar a região ocupada a dez hexágonos da Guarda.', 'Roll d6 to locate the occupied region ten hexes from the guardhouse.') }
    const [pt, en] = explorationDirections[face - 1]!
    return { title, detail: result.blocked === 'edge' ? text(pt + ' sai do mapa antes do ' + (distance === 6 ? 'sexto' : 'décimo') + ' hexágono. Role novamente.',
      en + ' leaves the map before the ' + (distance === 6 ? 'sixth' : 'tenth') + ' hex. Roll again.')
      : text(pt + ' aponta para uma cidade, uma fortaleza ou um hexágono adjacente. Role novamente.',
        en + ' leads to a city, a fortress, or an adjacent hex. Roll again.') }
  }
  if (pending.id === 'rest' && expeditionCamp(state)?.waitMinutes === 0) return { title: text('Acampamento da missão', 'Mission camp') }
  if (pending.id === 'missingInquiry') return { title: procedures.missingInquiry.label,
    detail: text('A companhia passa um dia perguntando na taverna e à Guarda, consultando registros e seguindo rumores.',
      'The company spends a day talking to people at the tavern and guardhouse, checking records, and following rumors.') }
  if (pending.id === 'escortArrival') {
    const mission = activeMission(state)
    if (mission?.kind === 'escort' && mission.sacred) return { title: sacredArrivalTitle,
      detail: text('Confirme se os sacerdotes entregaram a relíquia em segurança. Se ela foi perdida durante a viagem, cancele e declare a missão fracassada.',
        'Confirm that the priests delivered the relic safely. If it was lost along the way, cancel and declare the mission failed.') }
    return { title: procedures.escortArrival.label,
    detail: text('A pessoa chegou com vida e ilesa? Confirme a chegada se as duas condições foram cumpridas. Se ela se feriu ou morreu, registre o fracasso da escolta.',
      'Did the traveler arrive alive and unharmed? Confirm the arrival if both conditions are met. If they were injured or died, record the escort as failed.') }
  }
  if (pending.id === 'hunt') {
    const found = huntGame(pending)
    const game = found && wildGame[found]
    return { title: game ? game.name : procedures.hunt.label, encounter: game ? makeEncounter([{ ...game, count: 1 }]) : undefined }
  }
  if (pending.id === 'redDragonBattle') {
    const mission = activeMission(state)
    if (mission?.kind === 'redDragons') return { title: procedures.redDragonBattle.label,
      detail: text('A trilha chegou ao bando. Abata todos os dragões para concluir a caçada.', 'The trail led to the group. Slay every dragon to complete the hunt.'),
      encounter: makeEncounter([redDragonGroup(mission.guardCount ?? pending.companySize!)]) }
  }
  if (pending.id === 'lostPetOffer') {
    const pet = sewerPet(pending.face)
    const city = lostPetCity(state)
    return { title: procedures.lostPetOffer.label, detail: city && pet
      ? text(pet[0] + ' · Esgotos de ' + city.name[0] + '.', pet[1] + ' · Sewers of ' + city.name[1] + '.')
      : text('Role d6 para saber qual animal desapareceu.', 'Roll a d6 to identify the missing animal.') }
  }
  if (pending.id === 'mediationOpening' || pending.id === 'mediationDispute') return { title: procedures[pending.id].label,
    detail: pending.id === 'mediationOpening' ? text('Identifique a autoridade e teste Influência para iniciar a conversa.',
      'Identify the official and check Influence to begin the discussion.')
      : text('Escolha como resolver a disputa. A conversa termina ao anoitecer.', 'Choose how to resolve the dispute. The talks end at nightfall.') }
  if (pending.id === 'cursedOffer') {
    const title = procedures.cursedOffer.label
    const rumor = cursedIncident(pending.face)?.rumor
    if (!rumor) return { title, detail: text('Role d6 para descobrir o motivo da investigação.', 'Roll a d6 to discover the reason for the investigation.') }
    const site = locationFor(state, cursedSite(state.current, pending.faces ?? []))
    const instructions = site ? site.name : pending.cursedRoute
      ? text('O resultado não aponta para um local válido. Role a distância e a direção novamente.',
        'The result does not point to a valid site. Roll distance and direction again.')
      : text('Role 2d6 para a distância e d6 para a direção.', 'Roll 2d6 for distance and a d6 for direction.')
    return { title, detail: text(rumor[0] + ' ' + instructions[0], rumor[1] + ' ' + instructions[1]) }
  }
  if (pending.id === 'ulrokSpoils') {
    const faces = pending.faces ?? (pending.face ? [pending.face] : [])
    const regular = ulrokOrdinaryLootAt(state) > 0
    return { title: procedures.ulrokSpoils.label, detail: faces.length ? regular ? ulrokSpoilsResult(faces) : stonesLootResult(faces, false)
      : regular ? text('Role d10 por Ulrok comum abatido. Cada brinco vale 1d6 pratas na entrega.',
        'Roll a d10 per defeated regular Ulrok. Each earring pays 1d6 silver when delivered.')
        : text('Role d100 na T29 pelos bens do Ulrok nomeado.', 'Roll a d100 on T29 for the named Ulrok’s possessions.') }
  }
  if (pending.id === 'fallenMountainOffer' || pending.id === 'fallenWarriorRecover') return { title: procedures[pending.id].label,
    detail: pending.id === 'fallenMountainOffer' ? text('Escolha um hexágono de montanha a pelo menos dez hexágonos do assentamento.',
      'Choose a mountain hex at least ten hexes from the settlement.')
      : text('O corpo está no campo de batalha. Recolha-o e leve-o à Guarda que pediu o sepultamento.',
        'The body lies on the battlefield. Recover it and take it to the guardhouse that requested the burial.') }
  if (isFieldWarbandBattle(pending.id)) {
    const title = procedures[pending.id].label
    const mission = activeMission(state)
    const group = currentWarband(state, pending)
    const incident = mission?.kind === 'cursedSite' ? cursedIncident(mission.incident) : undefined
    const detail = incident?.arrival ?? (pending.id === 'ulrokRescueBattle'
      ? mission?.kind === 'ulrokRescue' && mission.pursuit
        ? text('Os Ulroks seguiram os rastros da companhia. Proteja o caçador e rompa a perseguição.',
          'The Ulroks followed the company’s tracks. Protect the hunter and break the pursuit.')
        : text('O caçador está preso junto ao bando. Ele está no tabuleiro e fica fora dos turnos de combate.',
          'The hunter is held by the warband. He is on the map and stays out of combat turns.')
      : pending.id === 'fallenWarriorBattle'
      ? text('O líder dos trolls do gelo e seu bando defendem o campo de batalha.', 'The Ice Troll leader and the warband defend the battlefield.')
      : text('O bandido procurado e seu bando defendem o esconderijo na montanha.',
        'The wanted bandit and the gang defend their mountain hideout.'))
    if (pending.id === 'mountainBountyBattle' && group?.needsName) return { title, detail: group.draw.names?.length
      ? text('A companhia já encontrou esse bandido. Role novamente para identificar o procurado.',
        'The company has already encountered this bandit. Roll again to identify the fugitive.')
      : text('Role d6 para identificar um bandido que a companhia ainda não enfrentou.',
        'Roll a d6 to identify a bandit the company has never faced.') }
    if (pending.id === 'fallenWarriorBattle' && group?.needsName) return { title, detail: group.draw.names?.length
      ? text('Esse troll nomeado já foi derrotado. Repita o d10.', 'That named troll was already defeated. Reroll the d10.')
      : text('Role d10 para identificar o líder na tabela de Trolls do Gelo Nomeados.', 'Roll a d10 to identify the leader on the Named Ice Trolls table.') }
    if (group?.remaining) return { title, detail: text(detail[0] + ' Role o elenco do bando.', detail[1] + ' Roll the warband roster.') }
    if (group?.needsName) return { title, detail: text(detail[0] + ' Identifique o inimigo nomeado.', detail[1] + ' Identify the named enemy.') }
    const roster = group?.roster ?? (mission?.kind === 'cursedSite' ? cursedFixedRoster(mission.incident, mission.guardCount ?? pending.companySize!) : undefined)
    return { title, detail, encounter: roster && makeEncounter(roster) }
  }
  if (pending.id === 'wagonOffer') {
    const road = wagonRoad(state.current)
    const city = road && locationFor(state, road.city)?.name
    return { title: procedures.wagonOffer.label, detail: city && text('A cerveja vinha de ' + city[0] + '. Escolha onde procurar no meio da rota.',
      'The ale was coming from ' + city[1] + '. Pick where to look along the midpoint of the route.') }
  }
  if (pending.id === 'wagonSearch') return { title: procedures.wagonSearch.label,
    detail: wagonIncident(pending.face) ?? text('Role d6 para descobrir o que houve com a carroça.', 'Roll a d6 to find out what happened to the wagon.') }
  if (pending.id === 'wagonBattle') {
    const mission = activeMission(state)
    const detail = mission?.kind === 'frostcrown' ? wagonIncident(mission.incident) : undefined
    const foes = wagonWolfPack(state, pending) ?? currentWarband(state, pending)
    const encounter = foes && !procedureDice(state, pending) ? makeEncounter(foes.roster) : undefined
    return { title: procedures.wagonBattle.label, detail, encounter }
  }
  if (pending.id === 'wagonRecovery') return { title: procedures.wagonRecovery.label,
    detail: text('A carroça e a cerveja restante estão livres. Escolte a carga de volta ao assentamento que enviou a missão.',
      'The wagon and remaining ale are secured. Escort the cargo back to the settlement that gave the mission.') }
  if (pending.id === 'caravanOffer') {
    const title = procedures.caravanOffer.label
    const [first, second, direction, incident] = pending.faces ?? []
    const site = first && second && direction ? caravanSite(state.current, first, second, direction) : undefined
    if (!site || !incident) return { title, detail: text('Role 2d6 para a distância e d6 para a direção. A Mesa só aceita destinos em planície.',
      'Roll 2d6 for distance and a d6 for direction. The table only accepts plains destinations.') }
    const place = locationFor(state, site)!
    const heading = explorationDirections[direction! - 1]!
    const cause = caravanIncident(incident)!.detail
    const distance = first! + second!
    return { title, detail: text(place.name[0] + ' · ' + distance + ' hexágonos para ' + heading[0] + '. ' + cause[0],
      place.name[1] + ' · ' + distance + ' hexes to the ' + heading[1] + '. ' + cause[1]) }
  }
  if (pending.id === 'caravanBattle') {
    const title = procedures.caravanBattle.label
    const mission = activeMission(state)
    if (mission?.kind !== 'caravan') return { title }
    const group = currentWarband(state, pending)
    const cause = caravanIncident(mission.incident)!.detail
    if (!group || group.remaining || group.needsName) return { title, detail: group?.needsName
      ? text('Identifique o inimigo nomeado que acompanha o bando.', 'Identify the named enemy traveling with the warband.') : cause }
    const workers = caravanSurvivors(mission) ? text('Há trabalhadores vivos. Recupere a carga e escolte-os depois de resolver o confronto.',
      'Some workers are alive. Recover the cargo and escort them after resolving the encounter.')
      : text('Os trabalhadores morreram. A carga ainda pode ser recuperada.', 'The workers are dead. The cargo can still be recovered.')
    return { title, detail: text(cause[0] + ' ' + workers[0], cause[1] + ' ' + workers[1]), encounter: makeEncounter(group.roster) }
  }
  if (pending.id === 'caravanRecovery') {
    const mission = activeMission(state)
    return { title: procedures.caravanRecovery.label, detail: mission?.kind === 'caravan' && caravanSurvivors(mission)
      ? text('Recolha as mercadorias e acompanhe os trabalhadores de volta ao mercador.', 'Collect the goods and accompany the workers back to the merchant.')
      : text('Recolha as mercadorias e volte ao mercador com as notícias.', 'Collect the goods and report back to the merchant.') }
  }
  if (pending.id === 'fugitiveBattle') {
    const title = procedures.fugitiveBattle.label
    const group = currentWarband(state, pending)
    if (!group || group.remaining || group.needsName) return { title,
      detail: group?.needsName ? text('Identifique o bandido nomeado que acompanha o chefe.', 'Identify the named bandit accompanying the chief.')
        : text('O fugitivo ocupa a vaga de chefe. Role um d10 para cada integrante restante do bando.',
          'The fugitive fills the chief’s slot. Roll one d10 per remaining bandit.') }
    return { title, detail: text('Abata ou incapacite os demais bandidos. O chefe se rende quando fica sozinho.',
      'Slay or incapacitate the other bandits. The chief surrenders once left alone.'), encounter: makeEncounter(group.roster) }
  }
  if (pending.id === 'dragonBattle') return { title: procedures.dragonBattle.label,
    detail: occupiedByDragons(state, state.current)
      ? text('O assentamento foi evacuado. Os dragões ocupam o lugar e confrontam a companhia na chegada.',
        'The settlement was evacuated. The occupying dragons confront the company on arrival.')
      : text('Os dragões negros estão na colina. Derrote-os e volte ao assentamento antes do prazo.',
        'The black dragons are on the hill. Defeat them and return to the settlement before the deadline.'),
    encounter: makeEncounter([{ profile: dragonProfile, name: dragonName, count: pending.dragonCount! }]) }
  if (pending.id === 'dispatch') return { title: dispatchTitle, detail: text('O encarregado confia um volume lacrado à companhia. Confira a encomenda e o destino.',
    'The guardhouse entrusts the party with a sealed parcel. Review the cargo and destination.') }
  if (pending.id === 'dispatchAmbush' && chosen !== undefined) {
    if (chosen < 3) return { title: procedures.dispatchAmbush.label, detail: text('A companhia se sente observada, mas passa em segurança.',
      'The company feels watched but passes safely.') }
    const bandits = Math.max(1, state.party.length)
    const roster: EnemyGroup[] = [
      { profile: 'bandit', count: 1, name: text('Chefe dos bandidos', 'Bandit chief') },
      ...(bandits > 1 ? [{ profile: 'bandit', count: bandits - 1, name: text('Bandido', 'Bandit') }] : []),
    ]
    return { title: text('Emboscada pela encomenda', 'Ambush for the parcel'),
      detail: text('Os bandidos exigem a encomenda. Entregue-a para seguir em segurança ou lute para conservá-la.',
        'The bandits demand the parcel. Hand it over to travel safely or fight to keep it.'),
      encounter: { profile: 'bandit', count: bandits, roster } }
  }
  if (pending.id === 'audience' || pending.id === 'epicAudience') {
    const patron = courtPatron(state.current!)
    const title = pending.id === 'audience' ? mainTitles[mainOrder[mainStage(state)]!] : epicTitle
    return { title, detail: patron.name }
  }
  if (pending.id === 'borderBattle') {
    if (needsNamedIceguard(state)) return { title: warBattleTitle(state),
      detail: text('A patrulha fechou a passagem. Identifique quem a comanda.', 'The patrol has closed the pass. Identify who commands it.') }
    const front = activeWarFront(state, activeMission(state))!
    const name = front.realm && enemyRealmName[front.realm]
    const named = findIceguard(pending.named)
    const returning = activeMission(state)?.kind === 'border' && state.frontierSurvivors?.site === state.current
      ? state.frontierSurvivors : undefined
    return { title: warBattleTitle(state),
      detail: returning ? text('Os sobreviventes da patrulha estão de volta com PV e condições recuperados.',
        'The surviving patrol has returned with its HP and conditions restored.') : name ? text('A companhia enfrenta a força de ' + name[0] + '.', 'The party faces a force from ' + name[1] + '.')
        : text('Cinco guardas e um capitão bloqueiam a passagem. Em caso de derrota ou fuga, a reputação volta a 40.',
          'Five guards and a captain block the pass. On defeat or escape, reputation returns to 40.'),
      encounter: makeEncounter(returning?.roster ?? (named
        ? [...front.roster.slice(0, -1), { ...front.roster.at(-1)!, profile: named.profile, name: text(named.name, named.name) }]
        : front.roster)) }
  }
  if (pending.survey) {
    const site = current!
    const survey = pending.survey
    const dungeon = site.dungeon
    const sewer = sewerEncounter(survey.sewerEncounter)
    if (sewer && !pending.tensionWear) {
      const title = text('Encontro nos esgotos', 'Sewer encounter')
      const room = survey.known === undefined ? undefined : survey.known === -1 ? dungeon?.entranceRoom : dungeon?.rooms[survey.known]
      const roster = sewerHostile(pending) && survey.count && !dungeonRoll(state, pending)
        ? room?.heldRoster ?? surveyRoster(state, site, survey, surveyingCompany(survey, state)).roster : undefined
      return { title, detail: sewer.detail, encounter: roster?.length ? makeEncounter(roster) : undefined }
    }
    if (survey.tension) {
      const title = procedures.dungeonTension.label
      const detail = survey.alarm && !pending.tensionWear
        ? text('O sino chamou os habitantes da masmorra.', 'The bell summoned the dungeon’s inhabitants.')
        : pending.tensionWear
        ? text('O ruído atraiu os habitantes. A companhia perde energia antes do encontro.', 'The noise drew the inhabitants. The company grows weary before the encounter.')
        : text('Habitantes atraídos pelo ruído chegam à posição da companhia.', 'Inhabitants drawn by the noise reach the company’s position.')
      const encounter = !pending.tensionWear && survey.count && !dungeonRoll(state, pending) ? makeEncounter(surveyRoster(state, site, survey, surveyingCompany(survey, state)).roster) : undefined
      return { title, detail, encounter: encounter || undefined }
    }
    const room = survey.known === -1 ? dungeon!.entranceRoom : survey.known === undefined ? undefined : dungeon!.rooms[survey.known]
    const face = survey.face ?? room?.face ?? dungeon?.special?.entrance
    const entry = survey.secretRoom ? secretPassage : room?.path?.passage
    const shape = face === undefined ? undefined : specialRoom(site.id, face, entry)
    const overview = survey.overview ? ordinaryOverviewFor(site.id, survey.overview) : undefined
    const title = shape?.title ?? overview?.title ?? site.name
    const phase = dungeonRoll(state, pending)
    const description = shape?.description ?? overview?.entrance
    if (phase) return { title, detail: description }
    if (templeDragonEncounter(state, site, survey)) return { title,
      detail: text('O dragão vermelho guarda a câmara final. Seu sopro de fogo atinge um cone Próximo. Use Reflexo, com metade do dano se passar.',
        'A red dragon guards the final chamber. Its fire breath hits a Near cone. Use Reflex, taking half damage on a pass.'),
      encounter: makeEncounter([templeDragon]) }
    if (room?.heldRoster && heldRoomEncounter(room, survey)) {
      if (awaitingChamberContract(state, site, survey.known)) return { title, detail: description }
      return { title, detail: text('O bando que ficou na câmara ainda está aqui.', 'The gang that remained in the chamber is still here.'),
        encounter: makeEncounter(room.heldRoster) }
    }
    const target = earlyContractTarget(state, site, survey)
    if (target) return { title, detail: target.mission.kind === 'wantedBandit'
      ? text('O bandido procurado está nesta sala. Identifique-o antes do confronto.', 'The wanted bandit is in this room. Identify them before the encounter.')
      : text('O líder está nesta sala. A companhia encontrou a câmara da missão.', 'The leader is in this room. The company found the mission chamber.') }
    const knownSurvey = heldRoomEncounter(room, survey)?.survey
    const defenders = knownSurvey ?? survey
    if (defenders.count) {
      const count = surveyingCompany(defenders, state)
      const enemies = surveyRoster(state, site, defenders, count, Boolean(knownSurvey)).roster
      return { title, detail: dungeonClearanceAt(state)
        ? text('Para concluir a missão, abata este bando. Se a companhia passar despercebida ou recuar, os inimigos ficam na sala.',
          'Defeat this warband to complete the mission. If the company sneaks past or withdraws, the enemies stay in this room.')
        : text('Há habitantes nesta sala. Escolha como reagir.', 'The room is occupied. Decide how to react.'), encounter: makeEncounter(enemies) }
    }
    const recovery = lastChamberMissionAt(state, site)
    if (recovery && (finalSurveyRoom(site, survey) || survey.known !== undefined && dungeon?.special?.final === survey.known)) {
      return { title, detail: recovery.kind === 'priestRescue'
        ? text('O sacerdote está caído na câmara final. Ainda respira e precisa de socorro imediato.',
          'The priest lies in the final chamber. He is still breathing and needs immediate aid.')
        : text('O saque escondido pelos bandidos está na câmara final.', 'The plunder hidden by the bandits is in the final chamber.') }
    }
    const secretEvent = survey.secretEvent ?? knownSurvey?.secretEvent
    if (secretEvent) return { title, dungeonEvent: secretEventNumber(secretEvent) === 8 || isSecretTrap(survey.secretEvent) ? undefined : true, detail: secretRoomEvent(secretEvent) }
    const event = survey.event ?? knownSurvey?.event
    if (event) {
      const rolled = rollPercentile(event)
      return { title, dungeonEvent: true, detail: (ordinaryDungeonType(site.id) === 'sewer' && sewerRoomEvent(rolled)) || specialRoomEvent(rolled) }
    }
    return { title, detail: description ?? (survey.size && !sizeDiceLeft(survey.size)
      ? text('Os dados de tamanho se esgotaram nesta sala. Registre a chegada e investigue a câmara guardada.',
        'The Size dice ran out in this room. Record the arrival and investigate the guarded chamber.')
      : text('Nenhum encontro interrompe a entrada. Registre a posição para seguir pela planta.',
        'No encounter interrupts the entry. Record your position to continue through the floor plan.')) }
  }
  if (pending.id === 'artifactBattle') {
    const chamber = icemarkChamber(state.current)!
    const title = text('Câmara de ' + chamber.guardian, 'Chamber of ' + chamber.guardian)
    const defenders = pending.chamberRolls && chamberDefenders(chamber.id, pending.chamberRolls)
    if (defenders?.remaining) return { title, detail: pending.chamberRolls?.length
      ? text('Esta figura aparece uma vez por grupo. Role novamente apenas para as vagas restantes.',
        'This defender appears once per group. Roll again for the remaining places.')
      : text('O guardião tem cinco defensores. Role um d10 para cada um na tabela deste local.',
        'The guardian has five defenders. Roll one d10 per defender on this site’s table.') }
    return { title, detail: text('Derrote o guardião para registrar o artefato. Uma retirada conserva o encontro.',
      'Defeat the guardian to recover the artifact. Withdrawal preserves the encounter.'),
      encounter: makeEncounter(defenders?.roster ?? chamber.enemies) }
  }
  if (pending.id === 'mission' && chosen) {
    const assignment = pick(assignments, chosen)
    return { title: assignment.title, detail: assignment.objective }
  }
  if (pending.id === 'event' && chosen) {
    const mission = activeMission(state)
    const event = pending.target === 'encounter' || investigationFoe(state, mission)
      ? roadEvents[1] : pick(eventTable(current), chosen)
    const discovery = event === roadEvents[1] && mission?.kind === 'investigation' && !mission.objectiveDone && !mission.discovery
    return { title: event.title, detail: discovery ? text(event.detail[0] + ' Há destroços de caravanas saqueadas nas imediações.',
      event.detail[1] + ' Wreckage from raided caravans lies nearby.') : event.detail,
      encounter: event === roadEvents[1] ? encounter(chosen) : undefined }
  }
  if (pending.id === 'recruit') return { title: procedures.recruit.label,
    detail: text('A taverna recebe viajantes dispostos a acompanhar a companhia.', 'Travelers at the tavern are looking for a company to join.') }
  if (pending.id === 'contact' && chosen) {
    const context = pick(contacts, chosen)
    if (!pending.faces) return { title: procedures.contact.label, detail: context }
    const value = pending.faces.reduce((sum, face) => sum + face, 0)
    const reaction = npcReaction.rows.find(row => value >= row.first && value <= row.last)!.result
    return { title: procedures.contact.label, detail: [context[0] + ' ' + reaction[0], context[1] + ' ' + reaction[1]] }
  }
  if (pending.id === 'enter' && (chosen || current?.dungeon)) {
    const style = current?.dungeon?.style ?? sites.indexOf(pick(sites, chosen!))
    return { title: current && (current.dungeon || state.geographicHome) ? current.name : siteName(state, style), detail: text('Registre a entrada e escolha se quer explorar ou voltar.', 'Record the entrance and choose whether to explore or turn back.') }
  }
  if (pending.id === 'success') {
    const mission = activeMission(state)
    if (mission?.kind === 'caravan') return { title: procedures.success.label, detail: caravanSurvivors(mission)
      ? text('Entregue a carga e os trabalhadores ao mercador. Role d10 para o adicional pelo resgate.',
        'Return the cargo and workers to the merchant. Roll a d10 for the rescue bonus.')
      : text('Entregue a carga ao mercador e relate o que aconteceu.', 'Return the cargo to the merchant and report what happened.') }
  }
  if (pending.id === 'fieldObjective') {
    const mission = fieldObjectiveAt(state)!
    const objective = assignments[mission.assignment]!.discovery
    return { title: procedures.fieldObjective.label, detail: objective.detail, objective }
  }
  if (pending.id === 'explore' && current?.dungeon) {
    const index = roomIndex(current.dungeon)
    const face = current.dungeon.rooms[index]?.face ?? chosen
    if (face) {
      const room = sites[current.dungeon.style]!.rooms[index]!
      const mission = activeMission(state)
      const objective = index === 2 && mission && !mission.kind && mission.id === current.id ? assignments[mission.assignment]?.discovery : undefined
      return {
        title: room, objective,
        detail: objective?.detail ?? pick(roomSituations, face),
        encounter: index === 1 || index === 0 && pick(roomSituations, face) === roomSituations[1] ? encounter(face) : undefined,
      }
    }
  }
  if (pending.id === 'leave' && pending.dungeonBacktrack && state.room !== undefined) return { title: dungeonBacktrackTitle }
  if (pending.id === 'prepare') return { title: procedures.prepare.label,
    detail: text('Escolha o navegador, confira rações, água, luz e ferramentas na Ficha e revise o percurso antes de partir.',
      'Choose the navigator, check rations, water, light, and tools on the Sheet, and review the route before leaving.') }
  return { title: procedures[pending.id].label }
}

const ulrokLoot: readonly Text[] = [
  ['Brinco Ulrok', 'Ulrok earring'], ['d6 rações', 'd6 rations'], ['d6 raízes da geada', 'd6 Frostbite Roots'],
  ['Poção da T26', 'Potion from T26'], ['Coleira de lobo', 'Wolf collar'], ['Escudo Ulrok', 'Ulrok shield'], ['Machado de duas mãos Ulrok', 'Ulrok two-handed axe'],
]
function ulrokSpoilsResult(faces: readonly number[]) {
  const loot = faces.map(face => ulrokLoot[face <= 3 ? 0 : face === 4 ? 1 : face <= 6 ? 2 : face - 4]!)
  return text(loot.map(item => item[0]).join(' · '), loot.map(item => item[1]).join(' · '))
}

function makeEncounter(roster: readonly EnemyGroup[]) {
  return { profile: roster.at(-1)!.profile, count: roster.reduce((total, item) => total + item.count, 0), roster }
}

export function sewerBattle(state: SoloState) {
  return !!state.pending?.survey?.sewerEncounter && !!prompt(state)?.encounter
}

export function sewerVictory(state: SoloState) {
  const roster = prompt(state)?.encounter?.roster
  const pending = state.pending
  const enemies = pending?.tactical?.enemies.filter(enemy => enemy.kind !== 'npc')
  return Boolean(roster && enemies && matchesRoster(enemies, roster)
    && (pending?.opposition?.routed || enemies.every(enemy => enemy.hp === 0)))
}

function sewerEncounterResult(pending: Pending) {
  if (pending.survey?.sewerChoice === 'paid') return text('O bando recebeu 10 pratas e deixou a companhia passar.', 'The gang took 10 silver and let the company pass.')
  if (pending.check?.kind === 'sewerInfluence' && checkPassed(pending.check)) return text('A companhia convenceu o grupo a deixá-la passar.', 'The company convinced the group to let it through.')
}

function stonesLootResult(faces: number[], regular: boolean): Text {
  if (regular) {
    const items = faces.map(undeadSpoils)
    return text(items.map(([pt]) => pt).join(' · '), items.map(([, en]) => en).join(' · '))
  }
  const { name: [pt, en], silver } = specialLoot(rollPercentile(faces))
  return text(pt + ' · avaliado em ' + silver + ' pratas', en + ' · appraised at ' + silver + ' silver')
}

function matchesRoster(enemies: readonly GmEnemy[], roster: readonly EnemyGroup[]) {
  return enemies.length === roster.reduce((total, group) => total + group.count, 0)
    && roster.every(group => {
      const matching = enemies.filter(enemy => enemy.profileId === group.profile && enemy.weapon === group.weapon && enemy.undead === group.undead)
      return matching.length === roster.filter(item => item.profile === group.profile && item.weapon === group.weapon && item.undead === group.undead)
        .reduce((total, item) => total + item.count, 0)
    })
}

function regroupAfterFlee(pending: Pending, party: string[]): HeldEncounter {
  return {
    tactical: { ...pending.tactical!, time: { ...pending.tactical!.time, round: 1 }, acted: undefined,
      enemies: pending.tactical!.enemies.map(enemy => enemy.hp > 0 ? { ...enemy, hp: enemy.maxHp, conditions: [] } : enemy) },
    tacticalParty: party, movement: pending.movement && { round: 1, spent: {}, terrain: pending.movement.terrain }, warband: pending.warband,
  }
}

function markDragonOccupation(state: SoloState, mission: DragonMission, at: number): Partial<SoloState> {
  const reputation = nextReputation(state, -2)
  return { reputation, missions: state.missions.map(entry => entry.id === mission.id ? {
    ...mission, status: 'failed', reputation: reputation - state.reputation, objectiveDone: false, occupiedAt: at,
    troops: mission.troops ?? blackDragons(state.party.length),
    witnessedAt: !state.travel && state.current === mission.issuer ? at : undefined,
  } : entry) }
}

const fallenDragons = (pending: Pending) => pending.tactical?.enemies.filter(enemy => enemy.profileId === dragonProfile && enemy.hp === 0).length ?? 0
function survivingPatrol(state: SoloState): EnemyGroup[] {
  const board = state.pending!.tactical!
  const roster = prompt(state)?.encounter?.roster ?? []
  let slot = 0
  return roster.flatMap(group => Array.from({ length: group.count }, (_, index) => {
    const id = ++slot
    const enemy = board.enemies.find(candidate => candidate.id === id)
    const suffix = index === 0 ? '' : ' ' + (index + 1)
    return enemy?.profileId === group.profile && enemy.hp > 0
      ? [{ ...group, name: text(group.name[0] + suffix, group.name[1] + suffix), count: 1 }] : []
  }).flat())
}

const dragonsDefeated = (pending: Pending) => !!pending.opposition?.routed || !!pending.dragonCount && fallenDragons(pending) === pending.dragonCount

type Plan = { state: SoloState; detail?: Text; reminder?: Text; minutes: number; report?: Text }

export function infestationVictory(state: SoloState) {
  const pending = state.pending
  if (!pending?.tactical || pending.id !== 'infestationBattle' && pending.id !== 'dungeonContractBattle' && pending.id !== 'iceTrollBattle' && pending.id !== 'caravanBattle' && pending.id !== 'wagonBattle' && !isFieldWarbandBattle(pending.id) || wantedBanditFled(state)) return false
  if (requiresNamedLeader(pending.id) && wantedTarget(pending)?.hp !== 0) return false
  const group = currentWarband(state, pending)
  const mission = activeMission(state)
  const expected = group?.roster ?? wagonWolfPack(state, pending)?.roster ?? (mission?.kind === 'cursedSite' ? cursedFixedRoster(mission.incident, mission.guardCount ?? pending.companySize!) : undefined)
  if (!expected) return false
  // Icemark p. 417. Wolves flee when their Ulrok beastmasters fall and can be removed from the board.
  const countsForVictory = ({ profileId }: { profileId?: string }) => group?.family !== 'ulrok' || profileId !== 'wolf'
  const enemies = pending.tactical.enemies.filter(enemy => enemy.kind !== 'npc' && countsForVictory(enemy))
  const roster = expected.filter(({ profile }) => countsForVictory({ profileId: profile }))
  const defeated = enemies.every(enemy => enemy.hp === 0)
  return matchesRoster(enemies, roster) && (defeated || !!pending.opposition?.routed)
}

export function dungeonClearanceCombat(state: SoloState) {
  return Boolean(state.pending?.survey && dungeonClearanceAt(state) && prompt(state)?.encounter)
}

export function dungeonClearanceVictory(state: SoloState) {
  const roster = prompt(state)?.encounter?.roster
  const enemies = state.pending?.tactical?.enemies.filter(enemy => enemy.kind !== 'npc')
  return Boolean(roster && enemies && enemies.every(enemy => enemy.hp === 0) && matchesRoster(enemies, roster))
}

function recordDungeonClearance(state: SoloState, mission: DungeonContractMission, dungeon: Dungeon, index: number, room: Room, battle: boolean, dragon = false) {
  const surveyed = new Set(mission.purgeRooms)
  if (room.cleared) surveyed.add(index)
  else surveyed.delete(index)
  const defeated = mission.defeated || (dragon && room.cleared ? true : undefined)
  const objectiveDone = (mission.kind !== 'templePurge' || !!defeated) && dungeon.special?.final !== undefined && Boolean(dungeon.entranceRoom?.cleared && surveyed.has(-1))
    && dungeon.rooms.every((entry, roomIndex) => entry.cleared && (entry.path?.passage === secretPassage || surveyed.has(roomIndex)))
  const casualties = battle && !dragon && room.cleared && (!room.survey?.warband || room.survey.warband.family === dungeonMissionFamily(mission))
    ? state.pending!.tactical!.enemies.filter(enemy => enemy.kind !== 'npc' && enemy.hp === 0) : []
  const lootDue = (mission.lootDue ?? 0) + casualties.filter(enemy => !enemy.namedId
    && (mission.kind !== 'nightleechPurge' || enemy.profileId === 'leech-giant')
    && (mission.kind !== 'frostRatPurge' || enemy.profileId === 'frost-rat' || enemy.profileId === 'frost-rat-matron')).length
  const queenCarapace = mission.queenCarapace || casualties.some(enemy => enemy.profileId === 'spider-giant-black-widow') || undefined
  return state.missions.map(entry => entry.id === mission.id
    ? { ...mission, purgeRooms: [...surveyed], objectiveFound: objectiveDone || Boolean(defeated), objectiveDone, defeated, lootDue, queenCarapace } : entry)
}

export function slayingVictory(state: SoloState) {
  const pending = state.pending
  if (!pending?.tactical || !isSlayingBattle(pending.id)) return false
  const encounter = prompt(state)?.encounter
  if (!encounter?.roster) return false
  const enemies = pending.tactical.enemies.filter(enemy => enemy.kind !== 'npc')
  return matchesRoster(enemies, encounter.roster) && (enemies.every(enemy => enemy.hp === 0)
    || pending.id === 'corruptedBattle' && pending.opposition?.routed === true)
}

export function preview(state: SoloState, sessionXp?: true): Plan | undefined {
  const p = state.pending
  const fugitiveConcluded = p?.id === 'fugitiveBattle' && (fugitiveSurrenderReady(state) || fugitiveGangFled(state))
  if (!p || p.spellCast || p.tensionWear || p.id === 'recruit' || p.id === 'hunt' && !huntGame(p) || p.recruit || (p.id === 'surveySettlement' ? procedureDice(state, p) > 0 : needsRoll(state, p) && !p.face && !p.faces) || procedureOutcome(state, p) && !p.resolution?.outcome && !fugitiveConcluded
    || p.id === 'free' && !p.resolution?.note || p.id === 'dragonBattle' && p.resolution?.ending === 'victory' && fallenDragons(p) > 0 && (!p.dragonSpoils || p.dragonSpoilsPack && !p.dragonLoot)) return
  const ending = p.resolution?.ending
  const mission = activeMission(state)
  const combatChange = state.icemarkReputation && p.id !== 'fugitiveBattle' && p.id !== 'dragonBattle' && p.id !== 'hunt' && (p.id !== 'borderBattle' || ending === 'victory')
    && (p.id !== 'dispatchAmbush' || ending === 'victory' || ending === 'enemySurrender')
    ? ending === 'victory' || ending === 'enemySurrender' ? 1 : ending === 'escape' ? -1 : 0
    : 0
  const plan = (patch: Partial<SoloState> = {}, minutes = 0, detail?: Text, reminder?: Text, report?: Text): Plan => {
    const retreat = ending === 'escape' ? locationFor(state, p.resolution?.retreatTo) : undefined
    let next = { ...state, ...patch }
    if (retreat) {
      next = { ...next, current: retreat.id, previous: state.current, enteredFrom: state.current,
        travel: undefined, travelCheck: undefined, eventDue: false,
        locations: state.locations.some(place => place.id === retreat.id)
          ? updateLocation(state, { ...retreat, visited: true }) : [...state.locations, { ...retreat, visited: true }] }
      const origin = currentLocation(state)!.name
      const movement = text('Retirada de ' + origin[0] + ' para ' + retreat.name[0] + '.',
        'Retreated from ' + origin[1] + ' to ' + retreat.name[1] + '.')
      detail = detail ? text(detail[0] + ' ' + movement[0], detail[1] + ' ' + movement[1]) : movement
      report = report && text(report[0] + ' ' + movement[0], report[1] + ' ' + movement[1])
    }
    const ulrokTrail = state.travelCheck?.ulrokTrail
    if (mission?.kind === 'ulrokRescue' && ulrokTrail?.length && !next.travelCheck && next.current === state.current && !mission.destination) {
      const trail = [...mission.trail, ...ulrokTrail]
      const destination = trail.length === 3 ? trail.at(-1) : undefined
      next = { ...next, missions: next.missions.map(entry => entry.id === mission.id ? { ...mission, trail, destination } : entry) }
      if (destination) reminder = text('A companhia entrou no terceiro hexágono de montanha e encontrou o acampamento Ulrok.',
        'The company entered the third mountain hex and found the Ulrok camp.')
    }
    const search = state.travelCheck?.redSearch
    if (mission?.kind === 'redDragons' && search?.length && !next.travelCheck && next.current === state.current) {
      const searched = [...mission.searched, ...search.map(draw => draw.site)]
      const clue = search.find(draw => draw.face <= 3)?.site
      next = { ...next, missions: state.missions.map(entry => entry.id === mission.id ? { ...mission, searched, clue } : entry) }
    }
    if (mission?.kind === 'lostPet' && mission.destination === next.current && mission.petRoom === undefined && next.inside && p.survey && !p.survey.tension) {
      const dungeon = currentLocation(next)?.dungeon
      const room = next.room ?? -1
      if (dungeon?.special?.final === room && (room === -1 ? dungeon.entranceRoom?.cleared : dungeon.rooms[room]?.cleared)) {
        next = { ...next, missions: next.missions.map(entry => entry.id === mission.id ? { ...mission, petRoom: room, objectiveFound: true } : entry) }
        const [pt, en] = sewerPet(mission.pet)!
        const found = text(pt + ' encontrado na última sala. Volte à superfície com o animal.', en + ' found in the last room. Bring the pet back to the surface.')
        reminder = reminder ? text(reminder[0] + ' ' + found[0], reminder[1] + ' ' + found[1]) : found
      }
    }
    if (mission?.kind === 'caravan' && mission.arrivedAt === undefined && next.current === mission.destination
      && !next.travel && !next.travelCheck && !next.eventDue) {
      const arrivedAt = state.minute + minutes
      const arrived = { ...mission, arrivedAt }
      next = { ...next, missions: next.missions.map(entry => entry.id === mission.id ? arrived : entry) }
      const arrival = caravanSurvivors(arrived) ? text('A companhia encontrou os trabalhadores vivos.', 'The company found the workers alive.')
        : text('A companhia chegou tarde. A carga ainda pode ser recuperada.', 'The company arrived too late. The cargo can still be recovered.')
      reminder = reminder ? text(reminder[0] + ' ' + arrival[0], reminder[1] + ' ' + arrival[1]) : arrival
    }
    if (!combatChange) return { state: next, minutes, detail, reminder, report }
    const reputation = nextReputation(state, combatChange)
    const delta = reputation - state.reputation
    const signed = reputationLabel(delta)
    const effect = text('Reputação ' + signed + '.', 'Reputation ' + signed + '.')
    const includeEffect = (label?: Text) => label ? text(label[0] + ' ' + effect[0], label[1] + ' ' + effect[1]) : effect
    return { state: { ...next, reputation }, minutes, detail: includeEffect(detail), reminder,
      report: report && includeEffect(report) }
  }
  const current = currentLocation(state)
  const sewer = p.survey && sewerEncounter(p.survey.sewerEncounter)
  const sewerWithdraw = p.survey?.sewerChoice === 'withdraw'
  if (sewerDecision(state) === 'toll' || sewerDecision(state) === 'influence' && !p.check) return
  const outcome = p.resolution?.outcome ?? (sewerWithdraw ? 'withdraw' : undefined)
  const fightingInSewer = !!sewer && sewerBattle(state)
  const sewerPass = sewerEncounterResult(p)
  const clearance = p.survey ? dungeonClearanceAt(state, mission) : undefined
  const clearanceBattle = !!clearance && dungeonClearanceCombat(state)
  const bypass = clearanceBattle && outcome === 'bypass' && p.check?.kind === 'sneak' && checkPassed(p.check)
  const withdraw = clearanceBattle && !p.survey?.tension && !p.tactical && outcome === 'withdraw'
  if (clearanceBattle && (!ending && !bypass && !withdraw || ending === 'victory' && !dungeonClearanceVictory(state))) return
  if (p.id === 'lockpick') {
    const dungeon = current?.dungeon
    const attempt = p.lockpick
    const roll = p.check
    if (!current || !dungeon?.special || !attempt || !roll) return
    if (checkPassed(roll)) {
      const updated = openDungeonPath(dungeon, state.room, attempt.passage)
      return plan({ locations: updateLocation(state, { ...current, dungeon: updated }) }, 1,
        text('A fechadura cedeu. A passagem está livre na planta.', 'The lock yielded. The passage is open on the floor plan.'))
    }
    const pressure = raiseDungeonTension(current, dungeon.special, attempt.key + '-wear')
    const detail = attempt.spare
      ? text('A porta continua trancada. Mestre arrombador preservou a gazua.', 'The door remains locked. Master Breaker preserved the lockpick.')
      : text('A porta continua trancada. Uma gazua quebrou.', 'The door remains locked. One lockpick broke.')
    return plan({ locations: updateLocation(state, { ...current, dungeon: { ...dungeon, special: pressure.special } }),
      pending: pressure.pending }, 1, detail, pressure.reminder)
  }
  if (isDungeonRest(p.id)) {
    const dungeon = current?.dungeon
    if (!current || !dungeon?.special || !p.check || !p.restPressure) return
    if (checkPassed(p.check)) return plan({ travelShifts: 0 }, shiftMinutes,
      text('A companhia assegurou a sala e passou uma Jornada em Descanso.', 'The company secured the room and spent one Shift resting.'))
    const camp = p.id === 'dungeonCamp'
    const pressure = raiseDungeonTension(current, dungeon.special, p.restPressure + '-wear', p.check.d20 === 1 ? 2 : 1)
    const site = { ...current, dungeon: { ...dungeon, special: pressure.special } }
    return plan({ locations: updateLocation(state, site), pending: pressure.pending }, camp ? shiftMinutes : sceneMinutes,
      camp ? text('A companhia passou a Jornada em vigília, sem recuperar recursos.', 'The company spent the Shift on watch without recovering resources.')
        : text('A companhia gastou uma Cena tentando assegurar a sala. A Tensão avançou.', 'The company spent one Scene trying to secure the room. Tension increased.'), pressure.reminder)
  }
  if (p.id === 'roomSearch') {
    const dungeon = current?.dungeon
    const room = state.room === undefined ? dungeon?.entranceRoom : dungeon?.rooms[state.room]
    const review = p.roomSearch?.review
    if (!current || !dungeon?.special || !room || !p.check || !review) return
    const { dice, quantity } = p.roomSearch!
    const secret = inSecretRoom(state) ? true : undefined
    const search: RoomSearch = { check: p.check, dice, quantity, note: review.note, secret }
    const searched = { ...room, search }
    const passed = checkPassed(p.check)
    const found = roomFind(dice, secret)
    const detail = found && carriesRoomFind(found) && !review.carrier
      ? text(found.detail[0] + ' A companhia deixou o achado no local.', found.detail[1] + ' The company left the find here.') : found?.detail
    const pressure = raiseDungeonTension(current, dungeon.special, passed ? undefined : review.key + '-wear')
    const visited = { ...current, dungeon: { ...dungeon, special: pressure.special,
      ...(state.room === undefined ? { entranceRoom: searched } : { rooms: dungeon.rooms.map((item, index) => index === state.room ? searched : item) }) } }
    return plan({ locations: updateLocation(state, visited), pending: pressure.pending }, sceneMinutes,
      passed ? detail : text('A companhia não encontrou nada. O ruído avançou a Tensão.', 'The company found nothing. The noise advanced Tension.'), pressure.reminder)
  }
  if (p.id === 'dungeonTension') {
    if (!outcome && !sewerPass) return
    if ((clearance && clearanceBattle || fightingInSewer || sewerWithdraw) && current?.dungeon) {
      const dungeon = current.dungeon
      const index = state.room ?? -1
      const old = index === -1 ? dungeon.entranceRoom : dungeon.rooms[index]
      if (!old || !outcome || !sewerWithdraw && !p.tactical) return
      const won = ending === 'victory'
      const stored = sewerWithdraw ? { ...p.survey!, sewerChoice: undefined } : p.survey
      const room: Room = { ...old, cleared: won, outcome, survey: stored,
        heldRoster: won ? undefined : prompt(state)?.encounter?.roster?.slice(),
        tactical: won ? undefined : p.tactical, tacticalParty: won ? undefined : [...state.party], movement: won ? undefined : p.movement }
      const next = index === -1 ? { ...dungeon, entranceRoom: room }
        : { ...dungeon, rooms: dungeon.rooms.map((entry, roomIndex) => roomIndex === index ? room : entry) }
      const missions = clearance ? recordDungeonClearance(state, clearance, next, index, room, true) : state.missions
      return plan({ locations: updateLocation(state, { ...current, dungeon: next }), missions,
        ...dungeonNamedDeaths(state, p.survey?.warband?.namedId, p.tactical),
        inside: won || index !== -1, room: won ? state.room : room.path?.parent }, sceneMinutes, won
        ? text('A companhia derrotou os inimigos atraídos pelo ruído.', 'The company defeated the enemies drawn by the noise.')
        : text('O bando que veio pelo ruído permanece na sala.', 'The enemies drawn by the noise remain in the room.'))
    }
    if (outcome === 'withdraw' || outcome === 'failure') {
      const parent = state.room === undefined ? undefined : current?.dungeon?.rooms[state.room]?.path?.parent
      return plan({ inside: state.room !== undefined, room: parent }, sceneMinutes,
        text('A companhia recuou pela ligação conhecida. O novo nível de Perigo foi mantido.', 'The company withdrew through the known connection. The new Danger level remains.'))
    }
    return plan({}, sceneMinutes, text('A companhia continua na mesma sala. O novo nível de Perigo foi mantido.',
      'The company stays in the same room. The new Danger level remains.'))
  }
  if (p.survey) {
    const site = current!
    const survey = p.survey
    if (secretEventNumber(survey.secretEvent) === 8 && !survey.sleeper) return
    const disarming = isSecretTrap(survey.secretEvent)
    const trap = dungeonTrap(survey.trap)
    if (disarming && (!p.dungeonTrap || !p.check || !checkPassed(p.check) && !trap
      || p.hazard && (!p.hazard.review || !hazardReady(p.hazard)))) return
    const entrance = survey.entrance || survey.known === -1
    const dungeon: Dungeon = site.dungeon ?? { style: 0, rooms: [] }
    const index = entrance ? -1 : survey.known ?? dungeon.rooms.length
    const old = entrance ? dungeon.entranceRoom : dungeon.rooms[index]
    const face = old?.face ?? survey.face ?? dungeon.special!.entrance
    const boss = templeDragonEncounter(state, site, survey)
    const cleared = clearanceBattle ? ending === 'victory' : !outcome || outcome === 'success' || outcome === 'bypass'
    const population = ordinaryPopulation(site, survey)
    const held = heldRoomEncounter(old, survey)
    const savedSurvey = held && !sewer ? held.survey : { ...survey,
      ...(sewerWithdraw && { sewerChoice: undefined }),
      ...(old?.survey?.secretEvent && { secretEvent: old.survey.secretEvent, sleeper: old.survey.sleeper, trap: old.survey.trap }),
      ...(population && { inhabitants: population }) }
    const stored = held?.heldRoster && (outcome === 'bypass' || !outcome && awaitingChamberContract(state, site, survey.known)) ? held : undefined
    const room: Room = stored ?? { face, search: old?.search, altar: old?.altar, depositedRelics: old?.depositedRelics, path: entrance ? undefined : old?.path ?? { parent: state.room, passage: passageIndex(p.target)! },
      outcome: outcome ?? 'success', cleared, tactical: outcome === 'withdraw' || outcome === 'failure' ? p.tactical : undefined,
      tacticalParty: p.tactical ? [...state.party] : undefined, movement: p.movement, distance: p.distance, reaction: p.reaction,
      survey: savedSurvey, heldRoster: cleared ? undefined : clearanceBattle || fightingInSewer ? held?.heldRoster ?? prompt(state)?.encounter?.roster?.slice() : held?.heldRoster }
    const special: SpecialDungeon = dungeon.special ?? { entrance: face, dice: 10 }
    const kind = ordinaryDungeonType(site.id)
    const ordinary = kind && survey.overview ? { overview: special[kind]?.overview ?? survey.overview,
      inhabitants: kind === 'sewer' ? undefined : survey.overview } : undefined
    const remaining = survey.size ? sizeDiceLeft(survey.size) : special.dice
    const rooms = [...dungeon.rooms]
    if (!entrance) rooms[index] = room
    const early = earlyContractTarget(state, site, survey)
    const final = special.final ?? (early || finalSurveyRoom(site, survey) ? index : undefined)
    const dice = kind && final !== undefined ? 0 : remaining
    const d6 = survey.sleeper?.face
    const base = { ...special, ...(kind && ordinary && { [kind]: ordinary }), dice, final }
    const tension = base.tension
    const pressure = trap ? raiseDungeonTension(site, base, p.dungeonTrap!.key + '-wear')
      : d6 && d6 <= 2 ? raiseDungeonTension(site, base, survey.sleeper!.key + '-wear') : undefined
    const nextSpecial = pressure?.special ?? (d6 && tension
      ? { ...base, tension: { ...tension, filled: Math.max(0, tension.filled - 1) } } : base)
    const visited = { ...site, dungeon: { ...dungeon, rooms, entranceRoom: entrance ? room : dungeon.entranceRoom,
      special: nextSpecial } }
    if (disarming) {
      const alarm = trap?.effect === 'alarm'
      // The alarm and a full clock draw the same inhabitants. The clock still applies its wear.
      const following: Pending | undefined = alarm ? { ...pressure?.pending, id: 'dungeonTension',
        guided: true, survey: { tension: true, alarm: true, count: p.dungeonTrap!.alarmCount! } } : pressure?.pending
      const detail = !trap ? text('A companhia desarmou a armadilha.', 'The company disarmed the trap.')
        : trap.effect === 'net' ? text('A companhia gastou uma Jornada se livrando da rede.', 'The company spent one Shift freeing itself from the net.')
          : alarm ? text('O sino convocou os habitantes da masmorra.', 'The bell summoned the dungeon’s inhabitants.') : trap.name
      return plan({ locations: updateLocation(state, visited), inside: true, room: index, pending: following },
        sceneMinutes + (trap?.effect === 'net' ? shiftMinutes : 0), detail, pressure?.reminder)
    }
    if (survey.sleeper) return plan({ locations: updateLocation(state, visited), inside: true, room: index, pending: pressure?.pending },
      sceneMinutes, !d6 ? text('A companhia deixou a pessoa dormir.', 'The company let the sleeper rest.')
        : d6 <= 2 ? text('A pessoa despertou aos gritos e fugiu.', 'The sleeper woke screaming and fled.')
          : text('A pessoa sussurrou um aviso.', 'The sleeper whispered a warning.'),
      pressure?.reminder ?? (d6 && tension && tension.filled > 0 ? text('A Tensão diminuiu um segmento.', 'Tension went down one segment.') : undefined))
    const discovered = survey.warband
    const missions = early && discovered ? state.missions.map(entry => entry.id === early.mission.id
      ? { ...early.mission, objectiveFound: true, guardCount: survey.members ?? state.party.length,
        hideout: { warband: { ...(discovered.nameSides && { nameSides: discovered.nameSides }),
          followers: discovered.followers.filter(face => face !== (early.mission.kind === 'wantedBandit' ? 10 : warbandLeaderFace(early.family))) } } } : entry) : state.missions
    const namedDeaths = dungeonNamedDeaths(state, savedSurvey?.warband?.namedId ?? old?.heldRoster?.find(group => group.namedId)?.namedId, p.tactical)
    const nextMissions = clearance ? recordDungeonClearance(state, clearance, visited.dungeon, index, room, clearanceBattle, boss === true) : missions
    const waitingForDragon = clearance?.kind === 'templePurge' && !clearance.defeated && !boss && cleared && final === index
    const recovery = cleared && !room.heldRoster && final === index ? lastChamberMissionAt(state, site, mission) : undefined
    const nextProcedure: Pending = waitingForDragon ? { id: 'explore', survey: { known: index }, guided: true }
      : recovery?.kind === 'priestRescue' ? { id: 'recoverPriest', guided: true }
        : recovery && state.party.length ? { id: 'recoverPlunder', guided: true } : p
    const discovery = recovery?.kind === 'priestRescue'
      ? text('A companhia encontrou o sacerdote ferido na câmara final.', 'The company found the wounded priest in the final chamber.')
      : recovery && text('A companhia encontrou o saque na câmara final.', 'The company found the plunder in the final chamber.')
    return plan({ locations: updateLocation(state, visited), inside: cleared || bypass || state.inside, missions: nextMissions, ...namedDeaths, pending: nextProcedure,
      room: cleared || bypass ? (entrance ? undefined : index) : state.room }, sceneMinutes, sewerPass ?? discovery ?? (bypass
      ? text('A companhia atravessou sem alertar o bando. Os inimigos permanecem na sala e ainda impedem a conclusão da missão.',
        'The company passed without alerting the warband. The enemies remain in the room and must be cleared to complete the mission.')
      : !cleared
      ? text('A companhia ficou no ponto anterior. A passagem e o estado desta sala ficam registrados.',
        'The company stayed at the previous point. The passage and this room’s state stay recorded.')
      : clearance && nextMissions.find(entry => entry.id === clearance.id)?.objectiveDone
        ? clearance.kind === 'templePurge' ? text('O templo foi limpo. Relate o resultado em um assentamento aliado.', 'The temple was cleared. Report the result at a friendly settlement.')
          : clearance.kind === 'nightleechPurge'
            ? text('As ruínas foram exploradas e limpas. Entregue as presas em um assentamento aliado.',
              'The ruins were explored and cleared. Deliver the fangs at a friendly settlement.')
            : text('A caverna foi explorada e os inimigos encontrados foram abatidos. Relate o resultado em um assentamento aliado.',
              'The cavern was explored and all enemies found were slain. Report the result at a friendly settlement.')
      : boss && cleared
        ? text('O dragão foi abatido. Verifique as salas restantes antes de voltar ao assentamento.',
          'The dragon was slain. Check the remaining rooms before returning to the settlement.')
      : final === index && isDungeonMission(mission) && !requiresDungeonClearance(mission) && mission.destination === site.id && !mission.defeated
        ? text('A companhia encontrou a câmara do líder.', 'The company found the leader’s chamber.')
      : final === index && kind
        ? text('Esta é a última câmara. Registre a posição e volte por uma passagem conhecida.',
          'This is the final chamber. Record your position and return through a known passage.')
      : final === index && !state.artifacts?.includes(site.id)
        ? text('A câmara guardada está aqui. O restante da planta continua registrado.', 'The guarded chamber is here. The rest of the floor plan remains recorded.')
        : text('A posição e as saídas foram registradas na planta.', 'Your position and the exits were recorded on the floor plan.')))
  }
  switch (p.id) {
    case 'treatBleeding': {
      const treatment = p.treatment
      if (!treatment || treatment.supply === 'bandage' && !p.check) return
      const history = state.urbanHistory?.[treatment.patient]
      if (!history?.wounds) return
      return treatment.supply === 'leaf' || !!p.check && checkPassed(p.check)
        ? plan({ urbanHistory: { ...state.urbanHistory, [treatment.patient]: { ...history, wounds: undefined } } }, sceneMinutes,
          text('O Sangramento foi tratado.', 'Bleeding was treated.'))
        : plan({}, sceneMinutes, text('O teste falhou. O Sangramento continua.', 'The check failed. Bleeding continues.'))
    }
    case 'waitDetention': {
      const releaseAt = nextDetentionRelease(state)
      if (!releaseAt) return
      return plan({}, releaseAt - state.minute, text('Aguarde a soltura em ' + calendar(releaseAt, false) + '. A espera não recupera PV.',
        'Wait for release on ' + calendar(releaseAt, true) + '. Waiting does not recover HP.'))
    }
    case 'pickpocket': {
      if (!p.pickpocketing?.attempts.length || p.check || p.face) return
      return plan({}, shiftMinutes, text('A companhia encerra o furto na praça. Passa uma Jornada.', 'The company ends pickpocketing in the plaza. One Shift passes.'))
    }
    case 'surveySettlement': {
      const rolls = p.settlementRolls!
      const { establishments } = settlementLayout(current!, rolls)
      const names = establishments.map(item => structureNames[item])
      const layout = { establishments, rolls, generatedAt: state.minute }
      return plan({ locations: updateLocation(state, { ...current!, settlement: layout }) }, 0,
        text(names.map(name => name[0]).join(' · '), names.map(name => name[1]).join(' · ')))
    }
    case 'settle': {
      const settlement = pick(settlements, p.face!)
      const road: Location = { id: crossing, name: text('Encruzilhada Baixa', 'Low Crossing'), kind: 'outdoors',
        description: text('O caminho do assentamento encontra as trilhas da região.', 'The settlement road meets the trails of the region.'), visited: false }
      const ruins: Location = { id: 'wayside-ruins', name: text('Ruínas do Caminho', 'Wayside Ruins'), kind: 'site', visited: false,
        description: text('Paredes antigas são visíveis da trilha. A companhia pode investigá-las quando quiser.',
          'Old walls are visible from the path. The company can investigate whenever it chooses.') }
      return plan({ locations: [
        { id: hub, name: settlement.name, description: settlement.feature, kind: 'settlement', visited: true }, road, ruins,
      ], current: hub }, 0, text('O assentamento e sua primeira rota serão registrados.', 'The settlement and its first route will be recorded.'), undefined, settlement.feature)
    }
    case 'mission': {
      const assignment = assignments.indexOf(pick(assignments, p.face!))
      const geographicSite = state.geographicHome ? geographicMissionSite(state) : undefined
      const id = geographicSite ?? 'site-' + (state.missions.length + 1)
      const site: Location = locationFor(state, geographicSite) ?? {
        id, name: p.guided ? missionDestination(state, assignment)
          : text('Local da missão ' + (state.missions.length + 1), 'Mission site ' + (state.missions.length + 1)),
        description: assignments[assignment]!.objective, kind: 'site', visited: false, hazardous: assignment === 1,
      }
      const reward = state.icemarkReputation ? standardMissionReward(state.reputation) : undefined
      return plan({ locations: geographicSite ? state.locations : [...state.locations, site], missions: [...state.missions, { id, assignment, objectiveDone: false, status: 'active', reward }] },
        0, text('A missão ficará ativa e o local será marcado no mapa.', 'The mission will become active and its site will appear on the map.'), undefined, assignments[assignment]!.objective)
    }
    case 'guardhouse': {
      const number = p.guardhouseNumber ?? guardhouseMission(p.faces)!
      const issuer = state.current!
      const guardhouseDraws = { ...state.guardhouseDraws }
      if (p.guardhouseNumber) delete guardhouseDraws[issuer]
      const stones = number === 22 && contractVersion(p) >= 18 ? nearestStones(issuer) : undefined
      if (stones) {
        const entry: Mission = { id: 'stones-' + (state.missions.length + 1), kind: 'stones', issuer, destination: stones,
          objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
        return plan({ guardhouseDraws, missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
      }
      const clearTunnels = number === 49 && contractVersion(p) >= 36
      const gate = number === 23 && contractVersion(p) >= 19 || clearTunnels ? nearestTunnelGate(issuer) : undefined
      if (gate) {
        const entry: Mission = { id: 'tunnels-' + (state.missions.length + 1), kind: 'tunnels', issuer, destination: gate,
          ...(clearTunnels && { clearance: { threats: [], cleared: 0 } }),
          objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
        return plan({ guardhouseDraws, missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
      }
      const forest = number === 24 && contractVersion(p) >= 20 ? woodForestFrom(issuer) : undefined
      if (forest) {
        const entry: Mission = { id: 'wood-' + (state.missions.length + 1), kind: 'wood', issuer, destination: forest,
          cut: 0, objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
        return plan({ locations: revealTerrain(state, forest, 'forest'), guardhouseDraws, missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
      }
      if (number === 25 && contractVersion(p) >= 21) {
        const entry: Mission = { id: 'red-dragons-' + (state.missions.length + 1), kind: 'redDragons', issuer,
          searched: [], objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
        return plan({ guardhouseDraws, missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
      }
      if (number === 26 && contractVersion(p) >= 22 && fugitiveSite(issuer, 1)) {
        return plan({ guardhouseDraws, pending: { id: 'fugitiveOffer', guided: true, fromGuardhouse: true } }, 0, prompt(state)?.detail)
      }
      const cityOfInquiry = number === 27 && contractVersion(p) >= 23 ? nearestAlliedCity(issuer, state.locations) : undefined
      if (cityOfInquiry) {
        const entry: Mission = { id: 'missing-person-' + (state.missions.length + 1), kind: 'missingPerson', issuer,
          destination: cityOfInquiry.id, objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
        return plan({ guardhouseDraws, missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
      }
      if (number === 48 && contractVersion(p) >= 35 && wagonRoad(issuer)) {
        return plan({ guardhouseDraws, pending: { id: 'wagonOffer', guided: true, fromGuardhouse: true } }, 0, prompt(state)?.detail)
      }
      if (number === 45 && contractVersion(p) >= 34 && canLocateCorrupted(issuer)) {
        return plan({ guardhouseDraws, pending: { id: 'corruptedOffer', guided: true, fromGuardhouse: true } }, 0, prompt(state)?.detail)
      }
      if (number === 29 && contractVersion(p) >= 25 && canLocateCaravan(issuer)) {
        return plan({ guardhouseDraws, pending: { id: 'caravanOffer', guided: true, fromGuardhouse: true } }, 0, prompt(state)?.detail)
      }
      if (number === 30 && contractVersion(p) >= 26 && lostPetCity(state)) {
        return plan({ guardhouseDraws, pending: { id: 'lostPetOffer', guided: true, fromGuardhouse: true } }, 0, prompt(state)?.detail)
      }
      if (number === 21 && contractVersion(p) >= 17) {
        return plan({ guardhouseDraws, pending: { id: 'herbOffer', guided: true, fromGuardhouse: true } }, 0, prompt(state)?.detail)
      }
      const contract = dungeonContractOffer(number, issuer, contractVersion(p))
      if (contract?.kind === 'wantedBandit' && !availableWarbandName('bandit', state.namedWarbands)) {
        return plan({ guardhouseDraws }, 0, prompt(state)?.detail)
      }
      if (contract) {
        const entry: Mission = { id: contract.kind + '-' + (state.missions.length + 1), ...contract, issuer,
          objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
        return plan({ guardhouseDraws, missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
      }
      if (number === 15 && contractVersion(p) >= 11 && trollMountainsFrom(issuer).length) {
        return plan({ guardhouseDraws, pending: { id: 'trollMountainOffer', guided: true, fromGuardhouse: true } }, 0, prompt(state)?.detail)
      }
      if (number === 14 && contractVersion(p) >= 10 && nearestHut(issuer)) {
        return plan({ guardhouseDraws, pending: { id: 'justiceOffer', guided: true, fromGuardhouse: true } }, 0, prompt(state)?.detail)
      }
      if (number === 6 && contractVersion(p) >= 5 && expeditionPossible(issuer, 10)) {
        return plan({ guardhouseDraws, pending: { id: 'infestationOffer', guided: true, fromGuardhouse: true, guardhouseVersion: p.guardhouseVersion } }, 0,
          text('A missão foi registrada. Role d6 para localizar a região ocupada.', 'The mission was recorded. Roll d6 to locate the occupied region.'))
      }
      if (number === 3 && contractVersion(p) >= 3 && nearestHut(issuer)) {
        return plan({ guardhouseDraws, pending: { id: 'recoveryOffer', guided: true, fromGuardhouse: true } }, 0,
          text('A missão foi registrada. Role d6 para saber quem guarda o objeto.', 'The mission was recorded. Roll d6 to identify the item’s guards.'))
      }
      if (number === 2 && contractVersion(p) >= 2 && expeditionPossible(issuer)) {
        return plan({ guardhouseDraws, pending: { id: 'expeditionOffer', guided: true, fromGuardhouse: true } }, 0,
          text('A missão foi registrada. Role a direção para marcar o destino no mapa.', 'The mission was recorded. Roll its direction to mark a destination on the map.'))
      }
      if (number === 38 && contractVersion(p) >= 30) {
        const range = nearestMountainRegion(issuer)
        if (range.length) {
          const entry: Mission = { id: 'ulrok-rescue-' + (state.missions.length + 1), kind: 'ulrokRescue', issuer, range, trail: [],
            objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
          return plan({ guardhouseDraws, missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
        }
      }
      if (number === 37 && contractVersion(p) >= 30 && distantTrollMountains(issuer).length) {
        if (!availableWarbandName('troll', state.namedWarbands)) {
          delete guardhouseDraws[issuer]
          return plan({ guardhouseDraws }, 0, prompt(state)?.detail)
        }
        return plan({ guardhouseDraws, pending: { id: 'fallenMountainOffer', guided: true, fromGuardhouse: true } }, 0, prompt(state)?.detail)
      }
      const herd = number === 44 && contractVersion(p) >= 33 ? rimehornGround(issuer) : undefined
      if (herd) {
        const entry: Mission = { id: 'rimehorn-hunt-' + (state.missions.length + 1), kind: 'rimehornHunt', issuer,
          destination: herd.id, hunted: [], horns: 0, hides: 0, objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
        const terrain = verifiedRimehornTerrain(herd.id)
        return plan({ guardhouseDraws, locations: terrain ? revealTerrain(state, herd.id, terrain) : state.locations, missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
      }
      if (number === 41 && contractVersion(p) >= 32) {
        const entry: Mission = { id: 'ale-' + (state.missions.length + 1), kind: 'ale', issuer, berries: 0,
          objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
        return plan({ guardhouseDraws, missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
      }
      if (number === 42 && contractVersion(p) >= 32 && iceMawPlains(issuer).length) {
        return plan({ guardhouseDraws, pending: { id: 'iceMawOffer', guided: true, fromGuardhouse: true } }, 0, prompt(state)?.detail)
      }
      const tournamentCity = number === 40 && contractVersion(p) >= 31 ? xryCity(issuer) : undefined
      if (tournamentCity) {
        const entry: Mission = { id: 'xry-tournament-' + (state.missions.length + 1), kind: 'xryTournament', issuer,
          destination: tournamentCity, purse: xryAdvance, wins: 0, objectiveDone: false, status: 'active',
          reward: { silver: xryPrize, reputation: 2 } }
        return plan({ guardhouseDraws, missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
      }
      const blessingTemple = number === 39 && contractVersion(p) >= 31 ? forbiddenTemple(issuer) : undefined
      if (blessingTemple) {
        const entry: Mission = { id: 'weapon-blessing-' + (state.missions.length + 1), kind: 'weaponBlessing',
          issuer, destination: blessingTemple, objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
        return plan({ guardhouseDraws, missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
      }
      const diplomacy = contractVersion(p) >= 29 && (number === 35 || number === 36)
      const diplomaticSite = diplomacy ? number === 35 ? mediationFortress(issuer) : forbiddenTemple(issuer) : undefined
      if (diplomaticSite) {
        const kind = number === 35 ? 'mediation' : 'forbiddenRelic'
        const entry: Mission = { id: kind + '-' + (state.missions.length + 1), kind, issuer, destination: diplomaticSite,
          objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
        return plan({ guardhouseDraws, missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
      }
      if (number === 33 && contractVersion(p) >= 28) {
        return plan({ guardhouseDraws, pending: { id: 'cursedOffer', guided: true, fromGuardhouse: true } }, 0, prompt(state)?.detail)
      }
      const bountyMountain = number === 34 && contractVersion(p) >= 28 ? icemarkBountyMountainBySettlement.get(issuer) : undefined
      if (bountyMountain) {
        if (!availableWarbandName('bandit', state.namedWarbands, true)) {
          delete guardhouseDraws[issuer]
          return plan({ guardhouseDraws }, 0, prompt(state)?.detail)
        }
        const entry: Mission = { id: 'mountain-bounty-' + (state.missions.length + 1), kind: 'mountainBounty', issuer, destination: bountyMountain,
          objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
        return plan({ locations: revealTerrain(state, bountyMountain, 'mountain'), guardhouseDraws, missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
      }
      if (number === 32 && contractVersion(p) >= 27) {
        const entry: Mission = { id: 'graveyard-' + (state.missions.length + 1), kind: 'graveyard', issuer, destination: issuer,
          objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
        return plan({ guardhouseDraws, missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
      }
      if (number === 1 && contractVersion(p) >= 1 || number === 31 && contractVersion(p) >= 27) {
        const city = nearestAlliedCity(issuer, state.locations)
        if (city) {
          const entry: Mission = { id: 'escort-' + (state.missions.length + 1), kind: 'escort', issuer, destination: city.id,
            sacred: number === 31 ? true : undefined, objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
          return plan({ guardhouseDraws, missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
        }
      }
      const merchant = number === 20 && contractVersion(p) >= 16 ? nearestAlliedSettlement(issuer, state.locations) : undefined
      if (merchant) {
        const entry: Mission = { id: 'livestock-' + (state.missions.length + 1), kind: 'livestock', issuer, destination: merchant.id,
          herdLosses: 0, herdNextCheck: firstHerdCheck(state.minute), objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
        return plan({ guardhouseDraws, missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
      }
      const wolfHill = number === 18 && contractVersion(p) >= 14 ? wolfHillBySettlement.get(issuer) : undefined
      if (wolfHill) {
        const entry: Mission = { id: 'wolves-' + (state.missions.length + 1), kind: 'wolves', issuer, destination: wolfHill,
          objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
        return plan({ locations: revealTerrain(state, wolfHill, 'hill'), guardhouseDraws, missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
      }
      const mountain = number === 5 && contractVersion(p) >= 4 ? icemarkMountainBySettlement.get(issuer) : undefined
      if (mountain) {
        const locations = revealTerrain(state, mountain, 'mountain')
        const entry: Mission = { id: 'purge-' + (state.missions.length + 1), kind: 'purge', issuer, destination: mountain,
          objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
        return plan({ locations, guardhouseDraws, missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
      }
      const dragonSite = number === 50 ? dragonHill(issuer, contractVersion(p) >= 36) : undefined
      if (dragonSite) {
        const entry: Mission = { id: 'dragon-' + (state.missions.length + 1), kind: 'dragon', issuer, destination: dragonSite,
          deadline: state.minute + dragonDeadlineMinutes, objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
        const geography = contractVersion(p) >= 36 ? { guardhouseDraws, locations: revealTerrain(state, dragonSite, 'hill') } : undefined
        return plan({ ...geography, missions: [...state.missions, entry] }, 0, text('A missão estará ativa. O prazo termina em sete dias completos.',
          'The mission will be active. It expires in seven full days.'))
      }
      if (number === 13 && p.sourceWorld) {
        const entry: Mission = { id: 'provisions-' + (state.missions.length + 1), kind: 'provisions', issuer,
          objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
        return plan({ guardhouseDraws, missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
      }
      if (number === 11 && p.sourceWorld) {
        const fortress = nearestAlliedFortress(issuer, state.locations)
        if (fortress) {
          const entry: Mission = { id: 'investigation-' + (state.missions.length + 1), kind: 'investigation', issuer, destination: fortress.id,
            objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
          return plan({ guardhouseDraws, missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
        }
      }
      if (number === 4) return plan({ pending: { id: 'dispatch', guided: true, fromGuardhouse: true } }, 0, text('Em seguida, será revelada a encomenda.', 'Next, reveal the parcel.'))
      return plan({ guardhouseDraws: { ...state.guardhouseDraws, [issuer]: number } }, 0, prompt(state)?.detail)
    }
    case 'recoveryOffer': {
      const destination = nearestHut(state.current)
      if (!destination || !p.face || !recoveryEnemy(p.face)) return
      const entry: Mission = { id: 'recovery-' + (state.missions.length + 1), kind: 'recovery', issuer: state.current!,
        destination, foe: p.face, objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
      return plan({ missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
    }
    case 'justiceOffer': {
      const destination = nearestHut(state.current)
      const warrant = p.faces && justiceWarrant(p.faces)
      if (!destination || !warrant) return
      const entry: Mission = { id: 'justice-' + (state.missions.length + 1), kind: 'justice', issuer: state.current!, destination, warrant,
        objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
      return plan({ missions: [...state.missions, entry] }, 0,
        text(warrant.name + ' · ' + warrant.crime[0], warrant.name + ' · ' + warrant.crime[1]))
    }
    case 'iceMawOffer': {
      if (!p.target || !state.current || !iceMawPlains(state.current).some(site => site.id === p.target)) return
      const entry: Mission = { id: 'ice-maw-attack-' + (state.missions.length + 1), kind: 'iceMawAttack', issuer: state.current,
        destination: p.target, objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
      return plan({ locations: revealTerrain(state, p.target, 'plains'), missions: [...state.missions, entry] }, 0,
        text('A planície foi marcada no mapa.', 'The plains have been marked on the map.'))
    }
    case 'trollMountainOffer':
    case 'fallenMountainOffer': {
      if (!p.target || !trollOfferMountains(state).includes(p.target)) return
      const kind = p.id === 'fallenMountainOffer' ? 'fallenWarrior' : 'iceTrolls'
      const entry: Mission = { id: kind + '-' + (state.missions.length + 1), kind, issuer: state.current!, destination: p.target,
        objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
      return plan({ locations: revealTerrain(state, p.target, 'mountain'), missions: [...state.missions, entry] }, 0,
        text('O destino foi registrado no mapa.', 'The destination was recorded on the map.'))
    }
    case 'fugitiveOffer': {
      if (!p.face || !state.current) return
      const destination = fugitiveSite(state.current, p.face)
      if (!destination) return
      const entry: Mission = { id: 'fugitive-' + (state.missions.length + 1), kind: 'fugitive',
        issuer: state.current, destination, phase: 'search', objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
      return plan({ locations: revealTerrain(state, destination, fugitiveTerrain(p.face)), missions: [...state.missions, entry] },
        0, text('O destino foi registrado no mapa.', 'The destination was recorded on the map.'))
    }
    case 'fugitiveSearch': {
      if (mission?.kind !== 'fugitive' || !p.face || p.luckReroll) return
      const detected = p.face >= 4 ? true : p.check && checkPassed(p.check)
      if (detected === undefined || !detected && !p.target) return
      const located: FugitiveMission = detected ? { ...mission, phase: 'confront' } : { ...mission, destination: p.target! }
      return plan({ missions: state.missions.map(entry => entry.id === mission.id ? located : entry) }, sceneMinutes,
        detected ? text('A companhia alcançou o fugitivo. O bando se prepara para lutar.', 'The company caught up with the fugitive. The gang prepares to fight.')
          : text('O fugitivo escapou para um hexágono vizinho.', 'The fugitive escaped to a neighboring hex.'))
    }
    case 'fugitiveBattle': {
      const target = fugitiveTarget(state)
      if (mission?.kind !== 'fugitive' || !p.tactical || !target || warbandDice(state, p)) return
      const replace = (updated: FugitiveMission) => state.missions.map(entry => entry.id === mission.id ? updated : entry)
      const guardCount = mission.guardCount ?? p.companySize!
      const namedWarbands = warbandDeaths(state, p.warband?.namedId, p.tactical)
      if (!ending && fugitiveSurrenderReady(state) && state.party.length) {
        return plan({ namedWarbands, missions: replace({ ...mission, guardCount, fight: undefined, phase: 'custody', objectiveFound: true,
          objectiveDone: true, prisoner: { site: state.current!, hp: target.hp } }) }, sceneMinutes,
          text('O fugitivo se rendeu e segue vivo sob custódia. Leve-o a um assentamento aliado.',
            'The fugitive surrendered and is alive in custody. Take him to a friendly settlement.'))
      }
      if (!ending && fugitiveGangFled(state) && p.target) {
        return plan({ namedWarbands, missions: replace({ ...mission, guardCount, phase: 'search', destination: p.target,
          fight: regroupAfterFlee(p, state.party) }) }, sceneMinutes,
          text('O bando debandou com o fugitivo. A perseguição continua no hexágono escolhido.',
            'The gang broke and fled with the fugitive. The pursuit continues in the chosen hex.'))
      }
      if (target.hp > 0 && ending === 'escape') {
        return plan({ namedWarbands, missions: replace({ ...mission, guardCount, fight: regroupAfterFlee(p, state.party) }) },
          sceneMinutes, text('O fugitivo e os bandidos sobreviventes ficam no local.', 'The fugitive and the surviving bandits remain in the area.'))
      }
      if (!ending) return
      const reputation = nextReputation(state, state.icemarkReputation ? -4 : -1)
      return plan({ namedWarbands, reputation, missions: replace({ ...mission, guardCount, status: 'failed', reputation: reputation - state.reputation }) },
        sceneMinutes, target.hp === 0 ? text('O fugitivo morreu. A Guarda exigia a entrega com vida.', 'The fugitive died. The guardhouse required him alive.')
          : text('O bando impediu a captura.', 'The gang thwarted the capture.'))
    }
    case 'lostPetOffer': {
      const city = lostPetCity(state)
      if (!state.current || !city || !p.face || !sewerPet(p.face)) return
      const entry: Mission = { id: 'lost-pet-' + (state.missions.length + 1), kind: 'lostPet', issuer: state.current, destination: city.id,
        pet: p.face, objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
      return plan({ missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
    }
    case 'mediationOpening': {
      if (mission?.kind !== 'mediation' || !mission.mediator || !p.check || p.luckReroll) return
      const [person, skill] = mission.mediator
      const role = mediationRoles[person - 1]!
      const med = mediatorSkill(skill)
      const result = checkPassed(p.check) ? text(' abriu espaço para um acordo.', ' was receptive to an agreement.')
        : text(' manteve sua posição.', ' stood firm.')
      const updated: Mission = { ...mission, opening: p.check }
      return plan({ missions: state.missions.map(entry => entry.id === mission.id ? updated : entry) }, 0,
        text(role[0] + ' (' + med + ')' + result[0], role[1] + ' (' + med + ')' + result[1]))
    }
    case 'mediationDispute': {
      if (mission?.kind !== 'mediation' || !p.mediationTerms || !p.check || p.luckReroll) return
      const approach = mediationApproaches[p.mediationTerms]
      const result = checkPassed(p.check) ? text('O acordo foi aceito.', 'The agreement was accepted.')
        : text('A negociação terminou sem acordo.', 'The talks ended without an agreement.')
      const dispute = { approach: p.mediationTerms, check: p.check }
      return plan({ missions: state.missions.map(entry => entry.id === mission.id ? { ...mission, dispute } : entry) },
        untilNightfall(state.minute), text(approach[0] + ' · ' + result[0], approach[1] + ' · ' + result[1]),
        text('Passe a noite na fortaleza.', 'Spend the night at the fortress.'))
    }
    case 'cursedOffer': {
      const issuer = state.current
      const destination = cursedSite(issuer, p.faces ?? [])
      if (!issuer || !destination || !cursedIncident(p.face)) return
      const entry: Mission = { id: 'cursed-site-' + (state.missions.length + 1), kind: 'cursedSite', issuer, destination, incident: p.face!,
        objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
      return plan({ missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
    }
    case 'ulrokRescueBattle': {
      if (mission?.kind !== 'ulrokRescue' || !p.tactical || !ending || warbandDice(state, p)) return
      const hunter = ulrokHunter(p)
      if (!hunter) return
      const namedWarbands = warbandDeaths(state, p.warband?.namedId, p.tactical)
      const update = (entry: UlrokRescue) => state.missions.map(record => record.id === mission.id ? entry : record)
      if (!hunter.hp || ending === 'defeat' || ending === 'partySurrender') {
        const reputation = nextReputation(state, state.icemarkReputation ? -4 : -1)
        return plan({ namedWarbands, reputation, missions: update({ ...mission, hunterHp: hunter.hp, status: 'failed',
          objectiveDone: false, reputation: reputation - state.reputation }) }, sceneMinutes,
          !hunter.hp ? text('O caçador morreu. A missão fracassou.', 'The hunter died. The mission failed.')
            : text('A companhia foi derrotada. A missão fracassou.', 'The company was defeated. The mission failed.'))
      }
      const won = ending === 'victory' && infestationVictory(state)
      if (!won && ending !== 'escape') return
      const defeated = p.tactical.enemies.filter(enemy => enemy.kind !== 'npc' && enemy.profileId !== 'wolf' && enemy.hp === 0)
      const count = defeated.filter(enemy => !enemy.namedId).length
      const namedCount = defeated.length - count
      const site = state.current!
      const escapedWithHunter = ending === 'escape' && !!mission.pursuit
      const finished = won || escapedWithHunter
      const drops = finished && count ? { ...mission.drops, [site]: (mission.drops?.[site] ?? 0) + count } : mission.drops
      const namedDrops = finished && namedCount ? { ...mission.namedDrops, [site]: (mission.namedDrops?.[site] ?? 0) + namedCount } : mission.namedDrops
      const held = !finished ? regroupAfterFlee(p, state.party) : undefined
      if (held?.tactical) held.tactical.enemies = held.tactical.enemies.map(enemy => enemy.id === hunter.id ? hunter : enemy)
      return plan({ namedWarbands, missions: update({ ...mission, guardCount: finished ? undefined : mission.guardCount ?? p.companySize,
        hideout: held, drops, namedDrops, hunterHp: finished ? hunter.hp : undefined, pursuit: undefined, objectiveFound: finished, objectiveDone: finished }) },
        sceneMinutes, won ? text('O caçador está vivo e segue com a companhia. Leve-o a um assentamento aliado.',
          'The hunter is alive and travels with the company. Take him to a friendly settlement.')
          : escapedWithHunter ? text('A companhia fugiu com o caçador.', 'The company escaped with the hunter.')
            : text('O caçador ficou com os Ulroks. A companhia pode voltar para resgatá-lo.', 'The hunter remains with the Ulroks. The company can return to rescue him.'))
    }
    case 'ulrokSpoils': {
      if (mission?.kind !== 'ulrokRescue') return
      const site = state.current!
      const faces = p.faces ?? (p.face ? [p.face] : [])
      const regular = ulrokOrdinaryLootAt(state)
      if (!regular && mission.namedDrops?.[site] && faces.length === 2) {
        const namedDrops = { ...mission.namedDrops }
        const remaining = namedDrops[site]! - 1
        if (remaining) namedDrops[site] = remaining
        else delete namedDrops[site]
        return plan({ missions: state.missions.map(entry => entry.id === mission.id ? { ...mission, namedDrops } : entry) },
          sceneMinutes, stonesLootResult(faces, false))
      }
      if (!regular || faces.length !== regular) return
      const drops = { ...mission.drops }
      delete drops[site]
      const trophies = (mission.trophies ?? 0) + faces.filter(face => face <= 3).length
      return plan({ missions: state.missions.map(entry => entry.id === mission.id ? { ...mission, drops, trophies } : entry) },
        sceneMinutes, ulrokSpoilsResult(faces))
    }
    case 'fallenWarriorRecover': {
      if (mission?.kind !== 'fallenWarrior' || mission.destination !== state.current || !mission.objectiveFound || mission.objectiveDone) return
      const recoveredAt = state.minute + sceneMinutes
      return plan({ missions: state.missions.map(entry => entry.id === mission.id
        ? { ...mission, recoveredAt, objectiveDone: true } : entry) }, sceneMinutes,
        text('O corpo está com a companhia. Leve-o à Guarda de origem para o sepultamento.',
          'The company has recovered the body. Take it to the original guardhouse for burial.'))
    }
    case 'cursedBattle':
    case 'mountainBountyBattle':
    case 'fallenWarriorBattle': {
      if (!(mission?.kind === 'cursedSite' || mission?.kind === 'mountainBounty' || mission?.kind === 'fallenWarrior') || !p.tactical || !ending) return
      const guardCount = mission.guardCount ?? p.companySize!
      const namedWarbands = warbandDeaths(state, p.warband?.namedId, p.tactical)
      const update = (entry: Mission) => state.missions.map(item => item.id === entry.id ? entry : item)
      if (ending === 'victory' && infestationVictory(state)) {
        const destroyed = mission.kind === 'cursedSite' && mission.incident === 1
        const place = locationFor(state, mission.destination)!
        const locations = !destroyed ? state.locations : state.locations.some(entry => entry.id === place.id)
          ? updateLocation(state, { ...place, destroyedMonolith: true }) : [...state.locations, { ...place, destroyedMonolith: true as const }]
        return plan({ namedWarbands, locations, missions: update({ ...mission, guardCount, ...(mission.kind === 'fallenWarrior' && { objectiveFound: true }),
          objectiveDone: mission.kind !== 'fallenWarrior', hideout: undefined }) }, sceneMinutes,
          mission.kind === 'fallenWarrior' ? text('O líder morreu e o bando foi vencido. A companhia encontrou o corpo do guerreiro.',
            'The leader is dead and the gang was defeated. The company found the warrior’s body.')
            : destroyed ? shatteredMonolith : mission.kind === 'mountainBounty'
            ? text('O procurado morreu e seu bando foi derrotado.', 'The fugitive is dead and the gang is defeated.')
            : text('A companhia derrotou os inimigos e pode relatar o ocorrido à Guarda.', 'The company defeated the enemies and can report to the guardhouse.'))
      }
      if (ending === 'escape' || ending === 'alternative' && namedMountainLeaderFled(state)) {
        return plan({ namedWarbands, missions: update({ ...mission, guardCount, hideout: regroupAfterFlee(p, state.party) }) }, sceneMinutes,
          ending === 'alternative' ? text('O líder escapou e se reagrupa com os sobreviventes.', 'The leader escaped and regroups with the survivors.')
            : text('Os inimigos sobreviventes se reagrupam no local.', 'The surviving enemies regroup at the site.'))
      }
      if (ending !== 'defeat' && ending !== 'partySurrender') return
      const reputation = nextReputation(state, state.icemarkReputation ? -4 : -1)
      return plan({ namedWarbands, reputation, missions: update({ ...mission, guardCount, status: 'failed', reputation: reputation - state.reputation }) },
        sceneMinutes, text('A companhia foi derrotada e a missão fracassou.', 'The company was defeated and the mission failed.'))
    }
    case 'wagonOffer': {
      const issuer = state.current
      const road = wagonRoad(issuer)
      const site = p.target
      if (!issuer || !road || !site || !road.sites.includes(site)) return
      const entry: Mission = { id: 'wagon-' + (state.missions.length + 1), kind: 'frostcrown', issuer, city: road.city,
        destination: site, objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
      const terrain = wagonTerrain(site)
      return plan({ missions: [...state.missions, entry], ...(terrain && { locations: revealTerrain(state, site, terrain) }) }, 0,
        text('O trecho escolhido foi marcado no mapa. Siga até ele para procurar a carroça.',
          'The waypoint is marked on the map. Head there to search for the wagon.'))
    }
    case 'wagonSearch': {
      const incident = p.face
      if (mission?.kind !== 'frostcrown' || incident === undefined || !wagonIncident(incident) || mission.incident) return
      return plan({ missions: state.missions.map(entry => entry.id === mission.id
        ? { ...mission, incident, objectiveFound: incident >= 5 } : entry) }, sceneMinutes, wagonIncident(incident))
    }
    case 'wagonBattle': {
      if (mission?.kind !== 'frostcrown' || !p.tactical || !ending) return
      const guardCount = mission.guardCount ?? p.companySize!
      const namedWarbands = warbandDeaths(state, p.warband?.namedId, p.tactical)
      const update = (entry: Mission) => state.missions.map(item => item.id === mission.id ? entry : item)
      if (ending === 'enemySurrender' || ending === 'victory' && infestationVictory(state)) {
        return plan({ namedWarbands, missions: update({ ...mission, guardCount, objectiveFound: true, hideout: undefined }) }, sceneMinutes,
          text('A companhia pode recuperar a carroça e a cerveja que restou.', 'The company can recover the wagon and remaining ale.'))
      }
      if (ending === 'escape' && p.resolution?.retreatTo) {
        return plan({ namedWarbands, missions: update({ ...mission, guardCount, hideout: regroupAfterFlee(p, state.party) }) }, sceneMinutes,
          text('As criaturas sobreviventes ainda ocupam o trecho da carroça.', 'The surviving opponents still occupy the wagon site.'))
      }
      if (ending !== 'defeat' && ending !== 'partySurrender') return
      const reputation = nextReputation(state, state.icemarkReputation ? -4 : -1)
      return plan({ reputation, namedWarbands, missions: update({ ...mission, guardCount, status: 'failed', reputation: reputation - state.reputation }) },
        sceneMinutes, text('A companhia perdeu a carroça e a remessa de cerveja.', 'The company lost the wagon and the ale shipment.'))
    }
    case 'wagonRecovery': {
      if (mission?.kind !== 'frostcrown' || !mission.objectiveFound || mission.objectiveDone) return
      return plan({ missions: state.missions.map(entry => entry.id === mission.id ? { ...mission, objectiveDone: true } : entry) }, sceneMinutes,
        prompt(state)?.detail)
    }
    case 'caravanOffer': {
      const issuer = state.current
      const [first, second, direction, incident] = p.faces ?? []
      const destination = issuer && first && second && direction ? caravanSite(issuer, first, second, direction) : undefined
      if (!issuer || !destination || !incident || !caravanIncident(incident)) return
      const entry: CaravanMission = { id: 'caravan-' + (state.missions.length + 1), kind: 'caravan', issuer, destination, incident,
        acceptedAt: state.minute, objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
      const day = caravanLastDay(entry.acceptedAt)
      return plan({ locations: revealTerrain(state, destination, 'plains'), missions: [...state.missions, entry] }, 0, prompt(state)?.detail,
        text('Chegue até o fim do Dia ' + day + ' para encontrar os trabalhadores vivos.', 'Arrive by the end of Day ' + day + ' to find the workers alive.'))
    }
    case 'caravanBattle': {
      if (mission?.kind !== 'caravan' || mission.arrivedAt === undefined || !p.tactical || !ending) return
      const guardCount = mission.guardCount ?? Math.max(3, p.companySize!)
      const namedWarbands = warbandDeaths(state, p.warband?.namedId, p.tactical)
      const update = (entry: CaravanMission) => state.missions.map(item => item.id === entry.id ? entry : item)
      if (ending === 'enemySurrender' || ending === 'victory' && infestationVictory(state)) {
        return plan({ namedWarbands, missions: update({ ...mission, guardCount, objectiveFound: true, fight: undefined }) }, sceneMinutes,
          text('O bando deixou para trás a carga da caravana.', 'The warband left the caravan cargo behind.'))
      }
      if (ending === 'escape' && p.resolution?.retreatTo) {
        return plan({ namedWarbands, missions: update({ ...mission, guardCount, fight: regroupAfterFlee(p, state.party) }) }, sceneMinutes,
          text('O bando ficou com a carga e os sobreviventes se recuperam após a retirada.', 'The warband kept the cargo and its survivors recover after the retreat.'))
      }
      if (ending !== 'defeat') return
      const reputation = nextReputation(state, state.icemarkReputation ? -4 : -1)
      return plan({ namedWarbands, reputation, missions: update({ ...mission, guardCount, status: 'failed', reputation: reputation - state.reputation }) },
        sceneMinutes, text('O bando manteve a carga e a missão fracassou.', 'The warband kept the cargo and the mission failed.'))
    }
    case 'caravanRecovery': {
      if (mission?.kind !== 'caravan' || mission.destination !== state.current || !mission.objectiveFound || mission.objectiveDone) return
      const recovered = { ...mission, objectiveDone: true }
      return plan({ missions: state.missions.map(entry => entry.id === mission.id ? recovered : entry) }, sceneMinutes, prompt(state)?.detail)
    }
    case 'missingInquiry': {
      if (mission?.kind !== 'missingPerson' || mission.destination !== state.current || mission.investigatedAt !== undefined || state.travel || !state.party.length) return
      return plan({ pending: { id: 'missingReport', guided: true }, missions: state.missions.map(entry => entry.id === mission.id
        ? { ...mission, investigatedAt: state.minute + dayMinutes } : entry) }, dayMinutes,
        text('A companhia passou um dia inteiro investigando na cidade.', 'The company spent one full day investigating in the city.'))
    }
    case 'missingReport': {
      if (mission?.kind !== 'missingPerson' || mission.destination !== state.current || mission.investigatedAt === undefined
        || mission.result || !p.face || p.face >= 4 && p.missingEscort === undefined) return
      const found = p.face >= 4
      const result: 'found' | 'absent' = found ? 'found' : 'absent'
      const escort: true | undefined = p.missingEscort ? true : undefined
      const detail = !found ? text('Os registros da cidade indicam que a pessoa nunca chegou.', 'City records show that the person never arrived.')
        : escort ? text('A pessoa foi encontrada e volta com a companhia sob escolta.', 'The person was found and travels back under the company’s escort.')
          : text('A pessoa foi encontrada e ficará na cidade. A companhia volta para dar notícias.', 'The person was found and will stay in the city. The company returns to report.')
      return plan({ missions: state.missions.map((entry): Mission => entry.id === mission.id ? { ...mission, result, escort,
        objectiveFound: true, objectiveDone: true } : entry) }, 0, detail)
    }
    case 'redDragonTrail': {
      if (mission?.kind !== 'redDragons' || !p.target) return
      const place = locationFor(state, p.target)!
      const [pt, en] = place.name
      return plan({ missions: state.missions.map(entry => entry.id === mission.id ? { ...mission, destination: p.target } : entry) },
        0, text('A trilha leva a ' + pt + '.', 'The trail leads to ' + en + '.'))
    }
    case 'redDragonBattle': {
      if (mission?.kind !== 'redDragons' || !p.tactical || !ending) return
      const replace = (updated: Mission) => state.missions.map(entry => entry.id === mission.id ? updated : entry)
      const guardCount = mission.guardCount ?? p.companySize!
      if (ending === 'victory' && slayingVictory(state)) {
        return plan({ missions: replace({ ...mission, guardCount, fight: undefined, objectiveFound: true, objectiveDone: true }) },
          sceneMinutes, text('O bando foi abatido. Relate a caçada em um assentamento aliado.',
            'The group was slain. Report the hunt at a friendly settlement.'))
      }
      if (ending === 'escape') {
        const fight = regroupAfterFlee(p, state.party)
        return plan({ missions: replace({ ...mission, guardCount, fight }) }, sceneMinutes,
          text('Os dragões sobreviventes continuam na região e se recuperam após a retirada.',
            'The surviving dragons remain in the area and recover after the retreat.'))
      }
      return plan({ missions: replace({ ...mission, status: 'failed' }) }, sceneMinutes,
        text('O bando venceu o confronto.', 'The group won the fight.'))
    }
    case 'corruptedOffer': {
      const issuer = state.current
      const target = p.faces && corruptedGround(issuer, p.faces)
      if (!issuer || !target) return
      const entry: Mission = { id: 'corrupted-' + (state.missions.length + 1), kind: 'corruptedBeasts', issuer,
        destination: target.site, objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
      return plan({ locations: revealTerrain(state, target.site, target.terrain), missions: [...state.missions, entry] }, 0, prompt(state)?.detail)
    }
    case 'corruptedBattle':
    case 'wolfBattle': {
      const corrupted = p.id === 'corruptedBattle'
      if (!p.tactical || !ending || (corrupted
        ? mission?.kind !== 'corruptedBeasts' || p.face === undefined || corruptedBattlePack(state, p)?.remaining
        : mission?.kind !== 'wolves' || wolfBattlePack(state, p)?.remaining)) return
      if (mission?.kind !== 'wolves' && mission?.kind !== 'corruptedBeasts') return
      const engaged = { ...mission, ...(corrupted && { foe: p.face }), guardCount: mission.guardCount ?? p.companySize! }
      const update = (updated: Mission) => state.missions.map(entry => entry.id === mission.id ? updated : entry)
      if (ending === 'victory' && slayingVictory(state)) {
        const lootDue = p.tactical.enemies.filter(enemy => enemy.kind !== 'npc' && enemy.hp === 0).length
        const detail = corrupted && !lootDue
          ? text('A matilha fugiu. Volte a um assentamento aliado para relatar o resultado.', 'The pack fled. Return to a friendly settlement to report the result.')
          : text('A matilha foi vencida. Confira os despojos antes de voltar a um assentamento aliado.',
            'The pack was defeated. Review the spoils before returning to a friendly settlement.')
        return plan({ missions: update({ ...engaged, hideout: undefined, lootDue, objectiveFound: true, objectiveDone: true }) }, sceneMinutes, detail)
      }
      if (ending === 'escape' || ending === 'alternative' && p.opposition?.routed) {
        const hideout = { tactical: p.tactical, tacticalParty: [...state.party], movement: p.movement, warband: p.warband }
        return plan({ missions: update({ ...engaged, hideout }) }, sceneMinutes,
          corrupted ? text('As feras sobreviventes continuam no território.', 'The surviving beasts remain in their territory.')
            : text('Os lobos sobreviventes continuam na colina.', 'The surviving wolves remain on the hill.'))
      }
      const reputation = nextReputation(state, -4)
      return plan({ reputation, missions: update({ ...engaged, status: 'failed', reputation: reputation - state.reputation }) }, sceneMinutes,
        corrupted ? text('A matilha manteve o território.', 'The pack held its territory.')
          : text('A matilha manteve a colina.', 'The pack held the hill.'))
    }
    case 'corruptedSpoils':
    case 'wolfSpoils': {
      if ((mission?.kind !== 'wolves' && mission?.kind !== 'corruptedBeasts') || state.current !== mission.destination || !mission.lootDue) return
      const faces = p.faces ?? (p.face ? [p.face] : [])
      if (faces.length !== mission.lootDue) return
      const { trophies, results } = mission.kind === 'corruptedBeasts' && mission.foe ? corruptedSpoils(mission.foe, faces) : dungeonContractLoot('wolf', faces)
      return plan({ missions: state.missions.map(entry => entry.id === mission.id
        ? { ...mission, lootDue: undefined, trophies: (mission.trophies ?? 0) + trophies } : entry) }, sceneMinutes, results)
    }
    case 'graveyardBattle': {
      if (mission?.kind !== 'graveyard' || !p.tactical || !ending || warbandDice(state, p)) return
      const guardCount = mission.guardCount ?? p.companySize!
      const namedWarbands = warbandDeaths(state, p.warband?.namedId, p.tactical)
      const updated = (entry: Mission) => state.missions.map(existing => existing.id === mission.id ? entry : existing)
      if (ending === 'victory' && slayingVictory(state)) {
        return plan({ namedWarbands, missions: updated({ ...mission, guardCount, hideout: undefined, objectiveFound: true, objectiveDone: true }) }, sceneMinutes,
          text('O cemitério está livre. Relate a vitória à Guarda do assentamento.', 'The graveyard is clear. Report the victory to the local guardhouse.'))
      }
      if (ending === 'escape' || ending === 'alternative' && p.opposition?.routed) {
        const hideout = regroupAfterFlee(p, state.party)
        return plan({ namedWarbands, missions: updated({ ...mission, guardCount, hideout }) }, sceneMinutes,
          text('Os mortos-vivos sobreviventes continuam no cemitério. Volte ao anoitecer para enfrentá-los.', 'The surviving Undead remain in the graveyard. Return in the evening to face them.'))
      }
      if (ending !== 'defeat') return
      const reputation = nextReputation(state, -4)
      return plan({ namedWarbands, reputation, missions: updated({ ...mission, status: 'failed', reputation: reputation - state.reputation }) }, sceneMinutes,
        text('Os mortos-vivos mantiveram o cemitério.', 'The Undead held the graveyard.'))
    }
    case 'stonesBattle': {
      if (mission?.kind !== 'stones' || !p.tactical || !ending || warbandDice(state, p)) return
      const guardCount = mission.guardCount ?? Math.max(3, p.companySize!)
      const engaged = { ...mission, guardCount }
      const update = (updated: Mission) => state.missions.map(entry => entry.id === mission.id ? updated : entry)
      const namedWarbands = warbandDeaths(state, p.warband?.namedId, p.tactical)
      if (ending === 'victory' && slayingVictory(state)) {
        const defeated = p.tactical.enemies.filter(enemy => enemy.kind !== 'npc' && enemy.hp === 0)
        const lootDue = defeated.filter(enemy => !enemy.namedId).length
        const namedSpoils = defeated.some(enemy => enemy.namedId) ? true as const : undefined
        return plan({ namedWarbands, missions: update({ ...engaged, hideout: undefined, lootDue, namedSpoils, objectiveFound: true, objectiveDone: true }) },
          sceneMinutes, text('As Pedras estão livres. Recolha os despojos e relate a vitória em um assentamento aliado.',
            'The Stones are clear. Collect the spoils and report victory at a friendly settlement.'))
      }
      if (ending === 'escape' || ending === 'alternative' && p.opposition?.routed) {
        const hideout = { tactical: p.tactical, tacticalParty: [...state.party], movement: p.movement, warband: p.warband }
        return plan({ namedWarbands, missions: update({ ...engaged, hideout }) }, sceneMinutes,
          text('Os mortos-vivos sobreviventes continuam nas Pedras.', 'The surviving Undead remain at the Stones.'))
      }
      if (ending !== 'defeat' && ending !== 'partySurrender') return
      const reputation = nextReputation(state, -4)
      return plan({ namedWarbands, reputation, missions: update({ ...engaged, status: 'failed', reputation: reputation - state.reputation }) },
        sceneMinutes, text('Os mortos-vivos continuam a assombrar as Pedras.', 'Undead continue haunting the Stones.'))
    }
    case 'stonesSpoils': {
      if (mission?.kind !== 'stones' || state.current !== mission.destination || !mission.lootDue && !mission.namedSpoils) return
      const faces = p.faces ?? (p.face ? [p.face] : [])
      if (faces.length !== (mission.lootDue || 2)) return
      return plan({ missions: state.missions.map(entry => entry.id === mission.id
        ? { ...mission, lootDue: undefined, namedSpoils: mission.lootDue ? mission.namedSpoils : undefined } : entry) },
      sceneMinutes, stonesLootResult(faces, !!mission.lootDue),
      text('Os despojos ficam no Diário. Registre na ficha os usos definidos pela mesa.', 'The spoils are in the Journal. Record their table-adjudicated uses on the Sheet.'))
    }
    case 'infestationBattle':
    case 'iceTrollBattle': {
      if (mission?.kind !== 'infestation' && mission?.kind !== 'iceTrolls' || !p.tactical || !ending
        || mission.kind === 'infestation' && p.face === undefined || warbandDice(state, p)) return
      const guardCount = mission.guardCount ?? p.companySize!
      const engaged: Mission = mission.kind === 'infestation' ? { ...mission, foe: p.face, guardCount } : { ...mission, guardCount }
      const namedWarbands = warbandDeaths(state, p.warband?.namedId, p.tactical)
      if (ending === 'victory' && infestationVictory(state) || ending === 'enemySurrender') {
        const lootDue = mission.kind === 'iceTrolls' ? p.tactical.enemies.filter(enemy => enemy.kind !== 'npc' && enemy.hp === 0 && !enemy.namedId).length : undefined
        return plan({ namedWarbands, missions: state.missions.map(entry => entry.id === mission.id
          ? { ...engaged, ...(lootDue !== undefined && { lootDue }), hideout: undefined, objectiveFound: true, objectiveDone: true } : entry) }, sceneMinutes,
          mission.kind === 'iceTrolls' ? text('Os trolls foram vencidos. Confira os despojos antes de voltar à Guarda.',
            'The trolls were defeated. Review the spoils before returning to the guardhouse.')
            : text('A região foi libertada. Volte à Guarda que enviou a companhia.', 'The region was cleared. Return to the guardhouse that sent the company.'))
      }
      if (ending === 'escape' && p.resolution?.retreatTo) {
        const hideout = { tactical: p.tactical, tacticalParty: [...state.party], movement: p.movement, warband: p.warband }
        return plan({ namedWarbands, missions: state.missions.map(entry => entry.id === mission.id ? { ...engaged, hideout } : entry) }, sceneMinutes,
          text('A companhia recuou. O bando e seus sobreviventes continuam no hexágono.', 'The party withdrew. The warband and its survivors remain in the hex.'))
      }
      if (ending !== 'defeat' && ending !== 'partySurrender') return
      const reputation = nextReputation(state, -4)
      return plan({ namedWarbands, reputation, missions: state.missions.map(entry => entry.id === mission.id
        ? { ...engaged, status: 'failed', reputation: reputation - state.reputation } : entry) }, sceneMinutes,
        text('O bando manteve a região sob seu controle.', 'The warband kept the region under its control.'),
        text('Reputação ' + reputationLabel(reputation - state.reputation) + '.', 'Reputation ' + reputationLabel(reputation - state.reputation) + '.'))
    }
    case 'iceTrollSpoils': {
      if (mission?.kind !== 'iceTrolls' || state.current !== mission.destination || !mission.lootDue) return
      const faces = p.faces ?? (p.face ? [p.face] : [])
      if (faces.length !== mission.lootDue) return
      const { trophies, results } = dungeonContractLoot('troll', faces)
      const updated = { ...mission, lootDue: undefined, trophies: (mission.trophies ?? 0) + trophies }
      return plan({ missions: state.missions.map(entry => entry.id === mission.id ? updated : entry) }, sceneMinutes, results,
        text('Confira os demais itens na p. 377. Trolls nomeados usam a T29.', 'Review other items on p. 377. Named trolls use T29.'))
    }
    case 'dungeonContractBattle': {
      const contract = dungeonMissionAt(state, mission)
      if (!contract || !p.tactical || !ending || warbandDice(state, p)) return
      const engaged = { ...contract, objectiveFound: true, guardCount: contract.guardCount ?? p.companySize! }
      const update = (updated: DungeonContractMission) => state.missions.map(entry => entry.id === contract.id ? updated : entry)
      const target = contract.kind === 'wantedBandit' ? wantedTarget(p) : undefined
      const captured = target?.hp && (ending === 'enemySurrender' || ending === 'alternative') ? true : undefined
      const namedWarbands = warbandDeaths(state, p.warband?.namedId, p.tactical, captured)
      const wanted = target?.namedId ? { id: target.namedId, name: target.name, alive: Boolean(captured) } : undefined
      const dungeon = current!.dungeon!
      const room = state.room === undefined ? dungeon.entranceRoom! : dungeon.rooms[state.room]!
      const saveChamber = (updated: Room) => updateLocation(state, { ...current!, dungeon: state.room === undefined
        ? { ...dungeon, entranceRoom: updated }
        : { ...dungeon, rooms: dungeon.rooms.map((record, index) => index === state.room ? updated : record) } })
      if (ending === 'victory' && infestationVictory(state) || ending === 'enemySurrender') {
        if (contract.kind === 'wantedBandit' && !wanted) return
        const lootDue = p.tactical.enemies.filter(enemy => enemy.kind !== 'npc' && enemy.hp === 0 && !enemy.namedId).length
        const queenCarapace = contract.kind === 'iceWidow' && p.tactical.enemies.some(enemy =>
          enemy.profileId === 'spider-giant-black-widow' && enemy.hp === 0) ? true : undefined
        const detail = contract.kind === 'palacePurge'
          ? text('O líder e seu bando foram vencidos. Relate a vitória em um assentamento aliado.',
            'The leader and their warband were defeated. Report the victory at a friendly settlement.')
          : contract.kind === 'iceWidow'
          ? text('As aranhas foram vencidas. A criança ainda respira sob as teias.', 'The spiders were defeated. The child still breathes beneath the webs.')
          : contract.kind === 'prisonerRescue'
            ? text('O patriarca foi derrotado. Os prisioneiros ainda estão amarrados na câmara.',
              'The patriarch was defeated. The prisoners are still bound in the chamber.')
            : contract.kind === 'ruinRelic'
              ? text('O confronto acabou. A relíquia pode ser recolhida na câmara.', 'The fight is over. The relic can be recovered in the chamber.')
              : wanted
                ? text(wanted.name + ' caiu sob o controle da companhia. Leve o procurado a um assentamento aliado.',
                  wanted.name + ' is in the company’s hands. Take the wanted bandit to a friendly settlement.')
                : text('O chefe bandido foi derrotado. Relate a vitória em um assentamento aliado.',
                  'The Bandit Chief was defeated. Report the victory at a friendly settlement.')
        const locations = room.heldRoster ? saveChamber({ ...room, heldRoster: undefined, tactical: undefined, movement: undefined,
          tacticalParty: undefined, cleared: true, outcome: 'success' }) : state.locations
        return plan({ namedWarbands, locations, missions: update({ ...engaged, defeated: true, objectiveDone: contract.objectiveDone || contract.kind === 'banditStronghold' || contract.kind === 'palacePurge',
          lootDue, queenCarapace, wanted, hideout: undefined }) }, sceneMinutes, detail)
      }
      if (ending === 'alternative' && target && wanted) {
        const remaining = currentWarband(state, p)!.roster.filter(group => group.namedId !== wanted.id)
        const board = removeGmEnemy(p.tactical, target.id)
        const held = board.enemies.some(enemy => enemy.kind !== 'npc' && enemy.hp > 0)
        const locations = saveChamber({ ...room, cleared: !held, outcome: held ? 'withdraw' : 'success',
          tactical: held ? board : undefined, tacticalParty: held ? [...state.party] : undefined, movement: held ? p.movement : undefined,
          heldRoster: held ? remaining : undefined, warband: undefined })
        return plan({ inside: state.room !== undefined, room: room.path?.parent, namedWarbands, locations,
          missions: update({ ...engaged, defeated: true, objectiveDone: true, wanted }) }, sceneMinutes,
          captured ? text('A companhia deixou a câmara com o bandido vivo.', 'The company withdrew with the bandit alive.')
            : text('A companhia deixou a câmara com o corpo do procurado.', 'The company withdrew with the wanted bandit’s body.'))
      }
      const hideout = { tactical: p.tactical, tacticalParty: [...state.party], movement: p.movement, warband: p.warband }
      const locations = saveChamber({ ...room, ...hideout, cleared: false, outcome: 'withdraw', heldRoster: currentWarband(state, p)?.roster })
      if (ending === 'escape' || ending === 'alternative' && contract.kind === 'ruinRelic') {
        const path = room.path
        if (ending === 'alternative') return plan({ inside: state.room !== undefined, room: path?.parent, namedWarbands, locations,
          missions: update({ ...engaged, objectiveDone: true, hideout }) }, sceneMinutes,
          text('A companhia recuou com a relíquia. O bando continua nas ruínas.',
            'The company withdrew with the relic. The gang remains in the ruins.'))
        const chiefFallen = contract.kind === 'banditStronghold' && p.tactical.enemies.some(enemy => enemy.id === 1 && enemy.hp === 0)
        const updated = { ...engaged, objectiveDone: chiefFallen || engaged.objectiveDone, hideout }
        return plan({ inside: state.room !== undefined, room: path?.parent, namedWarbands, locations, missions: update(updated) }, sceneMinutes,
          chiefFallen ? text('A companhia recuou. O chefe foi derrotado. A Guarda pode receber o relato.',
            'The company withdrew. The chief was defeated. The guardhouse can receive the report.')
            : text('A companhia recuou pela passagem conhecida. Os sobreviventes continuam na câmara.',
              'The company withdrew through the known passage. The survivors remain in the chamber.'))
      }
      if (ending !== 'defeat' && ending !== 'partySurrender') return
      const reputation = nextReputation(state, -4)
      if (wantedBanditFled(state)) return plan({ namedWarbands, reputation,
        locations: saveChamber({ ...room, tactical: undefined, movement: undefined, tacticalParty: undefined, heldRoster: undefined, cleared: true }),
        missions: update({ ...engaged, status: 'failed', reputation: reputation - state.reputation }) },
      sceneMinutes, text('O procurado escapou na dispersão do bando. A missão fracassou.',
        'The wanted bandit escaped as the gang scattered. The mission failed.'))
      return plan({ namedWarbands, reputation, locations, missions: update({ ...engaged, status: 'failed', reputation: reputation - state.reputation }) },
        sceneMinutes, text('A missão fracassou. O líder manteve a câmara.', 'The mission failed. The leader held the chamber.'))
    }
    case 'dungeonContractSpoils': {
      const contract = sewerPlagueAt(state) ?? dungeonMissionAt(state, mission)
      if (!contract?.lootDue) return
      const family = dungeonMissionFamily(contract)
      if (!family) return
      const faces = p.faces ?? (p.face ? [p.face] : [])
      if (faces.length !== contract.lootDue) return
      const { trophies, results } = dungeonContractLoot(family, faces, contract.queenCarapace, contract.kind === 'cavernPurge')
      const updated = { ...contract, lootDue: undefined, trophies: (contract.trophies ?? 0) + trophies,
        ...(requiresDungeonClearance(contract) && { queenCarapace: undefined }) }
      return plan({ missions: state.missions.map(entry => entry.id === contract.id ? updated : entry) }, sceneMinutes,
        results, contract.kind === 'iceWidow'
          ? text('Registre na ficha os materiais recolhidos conforme o uso orientado pela p. 403.',
            'Record the recovered materials on the sheet using the guidance on p. 403.')
          : contract.kind === 'frostRatPurge' ? text('Caudas registradas para a recompensa. Anote as peles que guardar para artesanato.',
            'Tails are registered for your reward. Record any pelts kept for crafting.')
          : contract.kind === 'nightleechPurge'
            ? text('As presas ficam registradas na missão. Anote as bolsas de icor negro guardadas para alquimia.',
              'Fangs are registered in the mission. Record any black ichor sacs kept for alchemy.')
            : text('Aplique os outros despojos conforme as tabelas citadas. Inimigos nomeados usam a T29.',
            'Resolve the other loot using the cited tables. Named enemies use T29.'))
    }
    case 'releasePrisoners': {
      const contract = dungeonMissionAt(state, mission)
      if (contract?.kind !== 'prisonerRescue' || !contract.defeated || contract.objectiveDone) return
      const updated = { ...contract, objectiveDone: true }
      return plan({ missions: state.missions.map(entry => entry.id === contract.id ? updated : entry) }, 0,
        text('Os prisioneiros acompanham a companhia até um assentamento aliado.',
          'The prisoners travel with the company to a friendly settlement.'))
    }
    case 'recoverPriest':
    case 'recoverChild': {
      if (!isDungeonMission(mission) || !canAidPatient(state, p.id) || p.luckReroll || !p.childWithoutAid && !p.check) return
      const saved = Boolean(p.check && checkPassed(p.check))
      const status = saved ? 'saved' : 'dead'
      const priest = p.id === 'recoverPriest'
      const updated: DungeonContractMission = { ...mission, ...(priest ? { priest: status } : { child: status }), objectiveDone: true }
      const detail = priest ? saved
        ? text('O sacerdote foi estabilizado. Escolte-o de volta ao assentamento que enviou a missão.',
          'The priest is stable. Escort him back to the settlement that gave the mission.')
        : text('O sacerdote morreu dos ferimentos. Leve o corpo de volta ao assentamento que enviou a missão.',
          'The priest died of his wounds. Return the body to the settlement that gave the mission.')
        : saved ? text('A criança sobreviveu. Leve-a a um assentamento aliado.',
          'The child survived. Take them to a friendly settlement.')
          : text('A criança morreu dos ferimentos. Leve o corpo a um assentamento aliado.',
            'The child died of their wounds. Take the body to a friendly settlement.')
      return plan({ missions: state.missions.map(entry => entry.id === mission.id ? updated : entry) }, p.check ? sceneMinutes : 0, detail)
    }
    case 'cavernOccupants': {
      const family = cavernFamilyOn(p.face)
      if (mission?.kind !== 'cavernPurge' || mission.destination !== state.current || mission.cavernFamily || !family) return
      return plan({ missions: state.missions.map(entry => entry.id === mission.id ? { ...mission, cavernFamily: family } : entry) },
        0, prompt(state)?.detail)
    }
    case 'palaceOccupants': {
      const family = palaceFamilyOn(p.face)
      if (mission?.kind !== 'palacePurge' || mission.destination !== state.current || mission.palaceFamily || !family) return
      return plan({ missions: state.missions.map(entry => entry.id === mission.id ? { ...mission, palaceFamily: family } : entry) },
        0, prompt(state)?.detail)
    }
    case 'relicAssailants': {
      const family = relicFamilyOn(p.face)
      if (mission?.kind !== 'ruinRelic' || mission.destination !== state.current || mission.relicFamily || !family) return
      return plan({ missions: state.missions.map(entry => entry.id === mission.id ? { ...mission, relicFamily: family } : entry) },
        0, prompt(state)?.detail)
    }
    case 'recoverRelic': {
      const contract = dungeonMissionAt(state, mission)
      if (contract?.kind !== 'ruinRelic' || !contract.defeated || contract.objectiveDone) return
      const updated = { ...contract, objectiveDone: true }
      return plan({ missions: state.missions.map(entry => entry.id === contract.id ? updated : entry) }, 0,
        text('A companhia recolheu a relíquia. Devolva-a à Guarda que enviou a missão.',
          'The company recovered the relic. Return it to the guardhouse that gave the mission.'))
    }
    case 'secureBandit': {
      const contract = dungeonMissionAt(state, mission)
      if (contract?.kind !== 'wantedBandit' || !contract.defeated || contract.objectiveDone || !contract.wanted) return
      const updated = { ...contract, objectiveDone: true }
      return plan({ missions: state.missions.map(entry => entry.id === contract.id ? updated : entry) }, 0, prompt(state)?.detail)
    }
    case 'rimehornBattle': {
      if (mission?.kind !== 'rimehornHunt' || !p.tactical || !ending) return
      const update = (entry: Mission) => state.missions.map(existing => existing.id === mission.id ? entry : existing)
      const guardCount = mission.guardCount ?? p.companySize!
      if (ending === 'victory' && slayingVictory(state)) {
        return plan({ missions: update({ ...mission, guardCount, hideout: undefined, lootDue: guardCount }) }, sceneMinutes,
          text('O rebanho caiu. Role os despojos de cada Rimehorn.', 'The herd fell. Roll for trophies from each Rimehorn.'))
      }
      if (ending === 'escape' && p.resolution?.retreatTo) {
        const hideout = { tactical: p.tactical, tacticalParty: [...state.party], movement: p.movement }
        return plan({ missions: update({ ...mission, guardCount, hideout }) }, sceneMinutes,
          text('As feras sobreviventes ficaram no local.', 'The surviving beasts stayed behind.'))
      }
      if (ending !== 'defeat') return
      const reputation = nextReputation(state, -4)
      return plan({ reputation, missions: update({ ...mission, guardCount, status: 'failed', reputation: reputation - state.reputation }) },
        sceneMinutes, text('O rebanho manteve seu território.', 'The herd defended its territory.'))
    }
    case 'rimehornSpoils': {
      const faces = p.faces ?? (p.face ? [p.face] : [])
      if (mission?.kind !== 'rimehornHunt' || !mission.lootDue || faces.length !== mission.lootDue) return
      const horns = faces.filter(face => face >= 4).length
      const hides = faces.length - horns
      const updated: Mission = { ...mission, horns: mission.horns + horns, hides: mission.hides + hides, lootDue: undefined,
        objectiveDone: mission.horns + horns >= rimehornQuota, hunted: [...new Set([...mission.hunted, mission.destination])] }
      const result = text(horns + ' × ' + rimehornHorn[0] + ' · ' + hides + ' × ' + frosthide[0],
        horns + ' × ' + rimehornHorn[1] + ' · ' + hides + ' × ' + frosthide[1])
      return plan({ missions: state.missions.map(entry => entry.id === mission.id ? updated : entry) }, sceneMinutes, result,
        updated.objectiveDone ? text('Leve os chifres ao assentamento de origem.', 'Bring the horns back to the original settlement.')
          : text('Siga os rastros de outro rebanho num hexágono vizinho.', 'Track another herd in a neighboring hex.'))
    }
    case 'rimehornTrail': {
      if (mission?.kind !== 'rimehornHunt' || !p.target || !rimehornTrailChoices(state).includes(p.target)) return
      const updated: Mission = { ...mission, destination: p.target, guardCount: undefined, hideout: undefined,
        hunted: mission.hunted.filter(id => id !== p.target) }
      const terrain = verifiedRimehornTerrain(p.target)
      return plan({ locations: terrain ? revealTerrain(state, p.target, terrain) : state.locations,
        missions: state.missions.map(entry => entry.id === mission.id ? updated : entry) }, 0,
        text('O próximo rebanho foi marcado no mapa.', 'The next herd is marked on the map.'))
    }
    case 'iceMawBattle':
    case 'purgeBattle':
    case 'justiceBattle':
    case 'recoveryBattle': {
      if (mission?.kind !== 'recovery' && mission?.kind !== 'purge' && mission?.kind !== 'justice' && mission?.kind !== 'iceMawAttack'
        || !p.tactical || !ending) return
      const purge = mission.kind === 'purge' || mission.kind === 'iceMawAttack'
      const justice = mission.kind === 'justice'
      const count = mission.guardCount ?? p.companySize!
      const engaged: Mission = mission.kind === 'purge' ? { ...mission, guardCount: count, foe: p.face } : { ...mission, guardCount: count }
      if (ending === 'victory' && slayingVictory(state)) {
        const updated = { ...engaged, hideout: undefined, objectiveFound: true, objectiveDone: purge || justice }
        return plan({ missions: state.missions.map(entry => entry.id === mission.id ? updated : entry) }, sceneMinutes,
          purge ? text('As feras foram abatidas. Volte à Guarda que enviou a companhia.', 'The beasts were slain. Return to the guardhouse that sent the company.')
            : justice ? text('O alvo e o bando foram abatidos. Relate o ocorrido a um assentamento aliado.',
              'The target and the gang were slain. Report the result at a friendly settlement.')
              : text('O último inimigo abatido deixou cair o objeto roubado.', 'The last enemy slain dropped the stolen item.'))
      }
      if (ending === 'escape' && p.resolution?.retreatTo) {
        const hideout = { tactical: p.tactical, tacticalParty: [...state.party], movement: p.movement, mawRolls: p.mawRolls, warband: p.warband }
        const updated = { ...engaged, hideout }
        return plan({ missions: state.missions.map(entry => entry.id === mission.id ? updated : entry) }, sceneMinutes,
          text('A companhia recuou. Os inimigos sobreviventes e suas posições ficam registrados.', 'The company withdrew. The surviving enemies and their positions are recorded.'))
      }
      if (ending !== 'defeat' && !(ending === 'alternative' && p.opposition?.routed && !slayingVictory(state))) return
      const reputation = nextReputation(state, -4)
      const updated: Mission = { ...engaged, status: 'failed', hideout: undefined,
        reputation: reputation - state.reputation }
      return plan({ reputation, missions: state.missions.map(entry => entry.id === mission.id ? updated : entry) }, sceneMinutes,
        purge || justice ? text('A ameaça permaneceu. A missão fracassou.', 'The threat remains. The mission failed.')
          : ending === 'alternative' ? text('O bando fugiu com o objeto. A missão fracassou.', 'The gang fled with the object. The mission failed.')
          : text('O bando manteve o objeto. A missão fracassou.', 'The gang kept the object. The mission failed.'),
        text('Reputação ' + reputationLabel(reputation - state.reputation) + '.', 'Reputation ' + reputationLabel(reputation - state.reputation) + '.'))
    }
    case 'recoveryLoot': {
      if (mission?.kind !== 'recovery' || !mission.objectiveFound || mission.objectiveDone) return
      return plan({ missions: state.missions.map(entry => entry.id === mission.id ? { ...mission, objectiveDone: true } : entry) }, 0,
        text('A companhia recolheu o objeto roubado. Volte à Guarda que deu a missão.',
          'The company collected the stolen item. Return to the guardhouse that gave the mission.'))
    }
    case 'enterTunnel': {
      const route = availableTunnelRoutes(state).find(route => route.exit === p.target)
      if (!route || !state.current) return
      const missions = isClearanceMission(mission) && state.current === mission.destination && !mission.clearance.exit
        ? state.missions.map(entry => entry.id === mission.id ? { ...mission, clearance: { ...mission.clearance, exit: route.exit } } : entry)
        : state.missions
      return plan({ missions, tunnel: { entrance: state.current, exit: route.exit, shifts: 4 * route.days, progress: 0 } }, 0,
        text('A companhia desceu ao túnel. A travessia é medida em Jornadas de seis horas.',
          'The company descended into the tunnel. The crossing is measured in six-hour Shifts.'))
    }
    case 'turnTunnel': {
      const transit = state.tunnel
      if (!transit || transit.returning) return
      return plan({ tunnel: { ...transit, returning: true } }, 0,
        text('A companhia virou de volta para o primeiro portão.', 'The company turned back towards the first gate.'))
    }
    case 'exitTunnel': {
      const transit = state.tunnel
      const gate = transit && tunnelExit(transit)
      const exit = locationFor(state, gate)
      if (!transit || !exit || tunnelThreatAhead(state)) return
      const clean = !isClearanceMission(mission) || mission.clearance.exit === exit.id && !mission.clearance.threats.length
      const completed = !transit.returning && mission?.kind === 'tunnels' && !mission.objectiveDone && mission.destination === transit.entrance && clean
      const missions = completed ? state.missions.map(entry => entry.id === mission.id
        ? { ...mission, crossedTo: exit.id, objectiveFound: true, objectiveDone: true } : entry) : state.missions
      return plan({ current: exit.id, previous: transit.entrance, enteredFrom: undefined, tunnel: undefined, missions,
        locations: updateLocation(state, { ...exit, visited: true }) }, 0,
        completed ? text('Trecho concluído. Volte por terra ou pelo túnel e relate a travessia ao contratante.',
          'Section complete. Return overland or through the tunnel and report the crossing to the contact.') : exit.name)
    }
    case 'loseTunnel': {
      if (!state.tunnel) return
      const reputation = mission?.kind === 'tunnels' ? nextReputation(state, -4) : state.reputation
      const missions = mission?.kind === 'tunnels' ? state.missions.map(entry => entry.id === mission.id
        ? { ...mission, status: 'failed' as const, reputation: reputation - state.reputation } : entry) : state.missions
      return plan({ tunnel: undefined, reputation, missions }, 0,
        text('Nenhum integrante saiu com vida. O portão de entrada fica registrado como último local conhecido.',
          'No member emerged alive. The entrance gate is recorded as their last known location.'))
    }
    case 'tunnelTravel':
    case 'tunnelCamp': {
      const transit = state.tunnel
      if (!transit || tunnelDice(state, p)) return
      const travelling = p.id === 'tunnelTravel'
      if (travelling ? p.face === undefined && p.tunnelThreat === undefined : !p.check) return
      const event = tunnelEventAt(state)
      if (event?.toll && !p.tunnelChoice) return
      if (tunnelEventNeedsNote(state) && !p.resolution?.note) return
      const clearance = tunnelClearanceAt(state, mission)
      const fight = tunnelFight(p) || p.tunnelThreat !== undefined
      if (fight && (clearance ? !legalClearanceEnding(state, p.resolution)
        : !p.tactical || !ending || ending === 'victory' && p.tactical.enemies.some(enemy => enemy.kind !== 'npc' && enemy.hp > 0) && !p.opposition?.routed)) return
      const returning = transit.returning || ending === 'escape' || ending === 'defeat' || ending === 'partySurrender' ? true : undefined
      const reversed = returning && !transit.returning
      const delay = event?.delay ?? 0
      const progress = travelling && !reversed ? transit.progress + (returning ? delay - 1 : 1) : transit.progress
      const night = travelling && Math.floor(state.minute / 1440) !== Math.floor((state.minute + shiftMinutes) / 1440)
      const bypassedEvent = travelling && transit.shelter && p.face! <= 3
      const shelter = event?.shelter || event?.toll === 5 && p.tunnelChoice === 'paid' || transit.shelter && !bypassedEvent ? true : undefined
      const strict = clearance && tunnelClearanceStep(state, clearance, shelter, night ? true : undefined)
      const tunnel: TunnelTransit = strict?.tunnel ?? { ...transit, progress, shifts: transit.shifts + (!returning ? delay : 0), returning,
        shelter, campDue: night ? true : undefined }
      const detail = strict?.detail ?? (reversed ? text('A companhia teve de voltar pelo túnel.', 'The company had to turn back through the tunnel.')
        : bypassedEvent ? text('A passagem segura evitou um evento.', 'The safe passage prevented an event.')
          : event?.label ?? (travelling ? text('A companhia avançou sem incidente.', 'The company advanced without incident.')
            : text('O acampamento foi registrado.', 'Camp was recorded.')))
      return plan({ tunnel, ...(strict && { missions: strict.missions }), namedWarbands: warbandDeaths(state, p.warband?.namedId, p.tactical) },
        travelling ? shiftMinutes : transit.campDue ? 0 : shiftMinutes, detail)
    }
    case 'herbOffer': {
      if (!p.target || !state.current) return
      const contract: Mission = { id: 'herbs-' + (state.missions.length + 1), kind: 'herbs', issuer: state.current, destination: p.target,
        status: 'active', objectiveDone: false, stock: {}, reward: standardMissionReward(state.reputation) }
      return plan({ missions: [...state.missions, contract] }, 0,
        text('Área registrada. Viaje ao hexágono indicado ou a um vizinho e colete as ervas.',
          'Area recorded. Travel to the marked hex or one of its neighbors and gather the herbs.'))
    }
    case 'woodcut': {
      if (p.face === 1) {
        if (!p.tactical || !ending || ending === 'victory' && p.tactical.enemies.some(enemy => enemy.kind !== 'npc' && enemy.hp > 0) && !p.opposition?.routed) return
        return plan({}, shiftMinutes, woodTrouble[0]!.label)
      }
      if (!p.wood?.key || !p.check) return
      const quantity = woodGathered(state)
      if (quantity && p.faces) {
        const name = woodAt(p.faces)
        const dust = dustAt(p.faces)[p.wood.dust ?? 0]
        const missions = mission?.kind === 'wood' && mission.destination === state.current
          ? state.missions.map(entry => entry.id === mission.id ? { ...mission, cut: mission.cut + quantity } : entry) : state.missions
        return plan({ missions }, shiftMinutes, text(quantity + ' × ' + name[0] + (dust ? ' · Pó de Runa de ' + dust[0] : ''),
          quantity + ' × ' + name[1] + (dust ? ' · ' + dust[1] + ' Rune Dust' : '')))
      }
      const failedWill = p.face === 4 && p.wood.saves?.some(roll => !checkPassed(roll))
      const woodShaken = failedWill && p.check.actor ? { ...state.woodShaken, [p.check.actor]: urbanDay(state.minute) } : state.woodShaken
      return plan({ woodShaken }, shiftMinutes, p.face ? woodTrouble[p.face - 1]?.label : undefined)
    }
    case 'forage': {
      if (!p.check) return
      if (!checkPassed(p.check)) {
        const brokenSickle = p.face === 7 && forageMissionAt(state)?.kind === 'ale'
        if (p.target === 'herbs' && (!p.face || p.face !== 4 && !brokenSickle && !p.resolution?.note)) return
        return plan({}, shiftMinutes,
          p.face ? forageTrouble[p.face - 1] : text('Nenhum recurso encontrado.', 'No resources found.'))
      }
      if (!p.harvest?.quantity) return
      const amount = p.harvest.quantity
      if (p.target === 'herbs') {
        const contract = forageMissionAt(state)
        const herb = foragedHerb(state)
        if (!contract || !herb) return
        const name = herbName(herb)
        let updated: Mission
        if (contract.kind === 'ale') {
          const berries = contract.berries + reservedForageQuantity(contract, herb, amount)
          updated = { ...contract, berries, objectiveDone: berries >= frostberryQuota }
        } else {
          const stock = addQuestHerbs(contract.stock, herb, amount)
          updated = { ...contract, stock, objectiveDone: hasAllHerbs(stock) }
        }
        const dust = p.harvest.dust === undefined ? undefined : dustAt(p.faces)[p.harvest.dust]
        return plan({ missions: state.missions.map(entry => entry.id === contract.id ? updated : entry) }, shiftMinutes,
          text(name[0] + ' · ' + amount + (dust ? ' · Pó de Runa de ' + dust[0] : ''),
            name[1] + ' · ' + amount + (dust ? ' · ' + dust[1] + ' Rune Dust' : '')))
      }
      return plan({}, shiftMinutes, p.target === 'rations' ? text(amount + ' rações coletadas.', amount + ' rations gathered.')
        : text('Materiais coletados · ' + amount + ' pratas.', 'Materials gathered · ' + amount + ' silver.'))
    }
    case 'hunt': {
      const game = huntGame(p)!
      if (!p.harvest) return plan({}, 0, ending === 'victory' ? text('A caça foi abatida.', 'The game was brought down.')
        : text('A companhia encerra a caçada sem colher recursos.', 'The company ends the hunt without harvesting.'))
      const { kind } = p.harvest
      const amount = p.harvest.quantity ?? harvestYield(game, kind)
      const reward = kind === 'meat' ? text(amount + ' peças de carne', amount + ' pieces of meat')
        : kind === 'rations' ? text(amount + ' rações', amount + ' rations')
        : text('Materiais no valor de ' + amount + ' pratas', 'Materials worth ' + amount + ' silver')
      return plan({}, sceneMinutes, reward)
    }
    case 'dragonBattle': {
      const dragon = dragonBattleAt(state)
      if (!dragon) return
      const relief = dragon.occupiedAt !== undefined
      if (ending === 'victory') {
        const updated = { ...dragon, objectiveFound: true, objectiveDone: true, troops: p.dragonCount,
          loot: [...(dragon.loot ?? []), { draws: p.dragonSpoils ?? [], party: [...state.party], site: state.current!, pickup: p.dragonLoot }], securedAt: relief ? state.minute + sceneMinutes : undefined }
        return plan({ missions: state.missions.map(entry => entry.id === dragon.id ? updated : entry), travelCheck: undefined, eventDue: false }, sceneMinutes, relief
          ? text('O assentamento foi libertado. Você pode receber a recompensa integral.', 'The settlement is free. You can claim the full reward.')
          : text('Dragões derrotados. Volte ao assentamento antes do prazo.', 'The dragons were defeated. Reach the settlement before the deadline.'))
      }
      const remaining = Math.max(1, (p.dragonCount ?? 1) - fallenDragons(p))
      if (relief) {
        const outside = p.resolution?.retreatTo ?? icemarkRoute(state.current, state.previous === state.current ? dragon.destination : state.previous ?? dragon.destination)[1]
        if (!outside) return
        return plan({ current: outside, previous: state.current, travel: undefined, travelCheck: undefined, eventDue: false,
          missions: state.missions.map(entry => entry.id === dragon.id ? { ...dragon, troops: remaining } : entry) }, sceneMinutes,
          text('O assentamento continua ocupado. A companhia recua para fora.', 'The settlement remains occupied. The company retreats outside.'))
      }
      return plan({ ...markDragonOccupation(state, { ...dragon, troops: remaining }, state.minute + sceneMinutes), travelCheck: undefined }, sceneMinutes,
        text('O assentamento será evacuado. A companhia perde até 2 de reputação.', 'The settlement will be evacuated. The company loses up to 2 reputation.'))
    }
    case 'dragonClaim': {
      const dragon = dragonClaimAt(state)
      if (!dragon) return
      const bonus = p.faces?.reduce((total, die) => total + die, 0) ?? p.face ?? 0
      const silver = dragon.reward.silver + bonus
      const reputation = nextReputation(state, dragon.reward.reputation)
      const rewardXp = sessionXp ? undefined : dragon.reward.reputation === 1 ? 2 : 1
      return plan({ reputation, missions: state.missions.map(entry => entry.id === dragon.id ? { ...dragon,
        status: 'succeeded', paidSilver: silver, reputation: reputation - state.reputation, rewardXp, rewardParty: [...state.party], rewardPlace: current?.name,
      } : entry) }, sceneMinutes, text(silver + ' pratas · +' + dragon.reward.reputation + ' de reputação.',
        silver + ' silver · +' + dragon.reward.reputation + ' reputation.'), text('Receba os valores em Companhia.', 'Collect the rewards in Company.'))
    }
    case 'dispatch': {
      const [cargo, place] = p.faces!
      const issuer = state.current!
      const destination = dispatchDestination(issuer, state.locations, place!)!
      const entry: Mission = { id: 'dispatch-' + (state.missions.length + 1), kind: 'dispatch', issuer, destination: destination.id,
        cargo: Math.floor((cargo! - 1) / 2), acceptedAt: state.minute, objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation) }
      return plan({ missions: [...state.missions, entry] }, 0,
        text('Leve a encomenda intacta ao destino para receber a recompensa.', 'Take the cargo intact to the destination to collect the reward.'),
        undefined, dispatchCargo[entry.cargo])
    }
    case 'dispatchAmbush': {
      if (mission?.kind !== 'dispatch') return
      const lost = p.face! >= 3 && ending !== 'victory' && ending !== 'enemySurrender'
      const reputation = lost ? nextReputation(state, -4) : state.reputation
      const next = { ...mission, ambushChecked: true as const }
      return plan({ reputation, missions: state.missions.map(entry => entry.id === mission.id
        ? lost ? { ...next, status: 'failed', reputation: reputation - state.reputation } : next : entry) }, sceneMinutes,
      lost ? text('A encomenda foi perdida. A missão fracassou.', 'The parcel was lost. The mission failed.')
        : text('A companhia segue viagem com a encomenda intacta.', 'The party continues with the parcel intact.'))
    }
    case 'audience': {
      const stage = mainStage(state)
      const kind = mainOrder[stage]!
      const common = { id: kind + '-' + (state.missions.length + 1), issuer: state.current!, patron: courtPatron(state.current!).id, objectiveDone: false,
        status: 'active' as const, reward: { silver: 30 + stage * 10, reputation: 5 } }
      const entry: Mission = kind === 'border' ? { ...common, kind, destination: borderPass }
        : { ...common, kind, marks: { iceguard: 0, fey: 0 }, emblems: 0 }
      return plan({ missions: [...state.missions, entry] }, sceneMinutes,
        text('Confira os destinos e objetivos em Missões.', 'Check the destinations and objectives in Missions.'))
    }
    case 'epicAudience': {
      const entry: Mission = { id: 'epic-' + (state.missions.length + 1), kind: 'epic', issuer: dwarvenCapital, patron: courtPatron(dwarvenCapital).id,
        objectiveDone: icemarkSites.every(site => state.artifacts?.includes(site)), status: 'active', reward: { silver: 50, reputation: 0 } }
      return plan({ missions: [...state.missions, entry] }, sceneMinutes,
        text('Traga os cinco artefatos ao soberano em Glormane.', 'Bring the five artifacts to the sovereign in Glormane.'))
    }
    case 'borderBattle': {
      if (!isMainMission(mission)) return
      const named = findIceguard(p.named)
      const returned = state.frontierSurvivors?.site === state.current
      const confirmed = named && p.tactical?.enemies.some(enemy => enemy.profileId === named.profile && enemy.hp === 0
        && (returned ? enemy.name === named.name : enemy.id === 6))
        && state.namedIceguards?.[named.id]
      const people = confirmed ? { frontierGuard: undefined, namedIceguards: { ...state.namedIceguards,
        [named.id]: { ...confirmed, defeatedAt: state.minute + sceneMinutes }, } } : {}
      const survivors = ending === 'escape' && p.resolution?.retreatTo && mission.kind === 'border' ? survivingPatrol(state) : undefined
      const frontier = survivors?.length ? { frontierSurvivors: { site: state.current!, roster: survivors } } : {}
      if (ending !== 'victory') return plan({ ...people, ...frontier, reputation: mainRecoveryReputation, missions: state.missions.map(entry => entry.id === mission.id
        ? { ...mission, status: 'failed', reputation: mainRecoveryReputation - state.reputation } : entry) }, sceneMinutes,
      text('A reputação voltou a 40. Recupere reputação 50 para recomeçar pela fronteira.',
        'Reputation returned to 40. Recover to 50 to start again at the border.'))
      const front = activeWarFront(state, mission)!
      const fallen = p.tactical?.enemies.filter(enemy => enemy.hp === 0) ?? []
      const roster = prompt(state)?.encounter?.roster ?? front.roster
      const rosterCounts = new Map<string, number>()
      for (const group of roster) rosterCounts.set(group.profile, (rosterCounts.get(group.profile) ?? 0) + group.count)
      const emblems = [...rosterCounts].reduce((count, [profile, total]) =>
        count + Math.min(total, fallen.filter(enemy => enemy.profileId === profile).length), 0)
      let next = advanceWarMission(state, mission, emblems, front.realm, Boolean(front.reinforcement), p.sourceWorld)
      if (p.patrolMarch && next.kind === 'reprisal' && front.realm && next.marks[front.realm] < warQuota(next)) {
        next = { ...next, patrolSite: state.current }
      }
      const report = next.objectiveDone ? text('Objetivos cumpridos. Volte ao governante.', 'Objectives complete. Return to the ruler.')
        : text('O avanço foi registrado. Consulte os objetivos restantes em Missões.', 'Progress recorded. Review remaining objectives in Missions.')
      return plan({ ...people, ...(mission.kind === 'border' ? { frontierSurvivors: undefined } : {}),
        missions: state.missions.map(entry => entry.id === mission.id ? next : entry) }, sceneMinutes, report,
        mission.kind === 'strongholds' ? text('Saia da fortaleza antes da virada do dia para evitar reforços.',
          'Leave the stronghold before the next day to avoid reinforcements.') : patrolNeedsTravel(state, next)
            ? text('Percorra outro hexágono antes de enfrentar uma nova patrulha.', 'Travel through another hex before facing a new patrol.') : undefined)
    }
    case 'artifactBattle': {
      const chamber = icemarkChamber(state.current)!
      const won = ending === 'victory'
      const artifacts = won ? [...(state.artifacts ?? []), chamber.id] : state.artifacts
      const held = { ...state.artifactBattles }
      if (!won && p.tactical) held[chamber.id] = { tactical: p.tactical, tacticalParty: [...state.party], chamberRolls: p.chamberRolls, movement: p.movement }
      if (won) delete held[chamber.id]
      const done = icemarkSites.every(site => artifacts?.includes(site))
      const rooms = current?.dungeon?.rooms.length ?? 0
      return plan({ artifacts, artifactBattles: held, inside: won || !!p.dungeonBacktrack,
        room: current?.dungeon?.special ? (won ? state.room : state.room === undefined ? undefined : current.dungeon.rooms[state.room]?.path?.parent)
          : p.dungeonBacktrack && rooms > 0 ? rooms - 1 : undefined,
        missions: mission?.kind === 'epic' && done ? state.missions.map(entry => entry.id === mission.id ? { ...mission, objectiveDone: true, objectiveFound: true } : entry)
          : state.missions }, sceneMinutes, won
        ? text('Artefato recuperado · ' + chamber.artifact + '.', 'Artifact recovered · ' + chamber.artifact + '.')
        : p.dungeonBacktrack ? text('A companhia recuou pela passagem. A câmara e o guardião continuam registrados.',
          'The party retreated through the passage. The chamber and guardian remain recorded.')
          : text('A companhia voltou à entrada. A câmara e o guardião foram registrados.', 'The party returned to the entrance. The chamber and guardian were recorded.'))
    }
    case 'prepare':
      return plan({ navigator: p.target }, 0, text('O navegador foi definido para a próxima viagem.', 'The navigator is set for the next journey.'), undefined, text('A companhia escolheu o navegador e conferiu as provisões.', 'The company chose a navigator and checked its supplies.'))
    case 'travel': {
      if (!p.redSearch && redSearchPath(state).length) return
      const track = p.redSearch?.find(draw => draw.face <= 3)
      const plannedRoute = p.route && routeBeforeBattle(state, p.route)
      const routeEnd = track ? plannedRoute!.indexOf(track.site) + 1 : undefined
      const route = plannedRoute && [...plannedRoute.slice(0, routeEnd)]
      const target = locationFor(state, route?.at(-1) ?? p.target)!
      const travelShifts = state.travelShifts + 1
      const warning = !p.managedJourney && travelShifts > 2
        ? text('Mais de duas Jornadas de viagem desde o Descanso. Aplique 1 Fadiga pela Ficha a quem viajou.',
          'More than two travel Shifts since Rest. Apply 1 Fatigue on the Sheet to those who traveled.')
        : undefined
      if (route && p.pace) {
        const progress = forecastIcemarkShift(state, route, p.speed!, p.pace, Boolean(p.difficult))
        const newVisits = progress.visited.filter(id => !locationFor(state, id)?.visited)
        const visits = new Set(newVisits)
        const locations = state.locations.map(place => visits.delete(place.id) ? { ...place, visited: true } : place)
        for (const id of visits) locations.push({ ...locationFor(state, id)!, visited: true })
        const ulrokTrail = mission?.kind === 'ulrokRescue' ? ulrokMountainEntries(mission, progress.visited) : []
        const ulrokMountains = mission?.kind === 'ulrokRescue' && mission.objectiveDone && [state.current!, ...progress.visited]
          .some(id => verifiedMountainHexes.includes(id) || locationFor(state, id)?.terrain === 'mountain')
        const travelCheck = { from: state.current!, pace: p.pace, previousTravel: state.travel, newVisits, enteredFrom: state.enteredFrom,
          ...(ulrokTrail.length && { ulrokTrail }), ...(ulrokMountains && { ulrokMountains: true as const }),
          ...(p.redSearch && { redSearch: p.redSearch }) }
        const enteredFrom = progress.current === state.current ? state.enteredFrom : route[route.indexOf(progress.current) - 1]
        return plan({ locations, previous: state.current, current: progress.current, enteredFrom, travelShifts, travelCheck,
          navigator: p.navigator ?? state.navigator, travel: progress.arrived ? undefined : { target: target.id, route, distance: progress.distance } },
        shiftMinutes, track ? text('A companhia parou onde encontrou os rastros.', 'The company stopped where it found tracks.')
          : progressLabel(progress.distance, target.name, progress.arrived, (route.length - 1) * icemarkLegUnits), warning)
      }
      const distance = Math.min(6, (state.travel?.target === target.id ? state.travel.distance : 0) +
        travelDistance(p.speed!, !!(current?.hazardous || target.hazardous || p.difficult || stormAffectsRoute(state, current!.id, target.id)), p.pace))
      const arrived = distance >= 6
      const friend = progressLabel(distance, target.name, arrived)
      const travelCheck = p.pace && { from: state.current!, pace: p.pace }
      return plan(arrived ? {
        current: target.id, previous: state.current, travel: undefined, navigator: p.navigator ?? state.navigator,
        locations: updateLocation(state, { ...target, visited: true }), eventDue: !p.pace && target.kind === 'outdoors', travelShifts, travelCheck,
      } : { travel: { target: target.id, distance }, travelShifts, travelCheck, navigator: p.navigator ?? state.navigator }, shiftMinutes, friend, warning)
    }
    case 'countdown': {
      const result = applyWeatherRoll(state, p.face!)
      if (result) return plan({ weather: result.weather }, 0, result.detail)
      return
    }
    case 'checkTravel': {
      const check = state.travelCheck!
      const code = complicationResult(p.faces!, check.pace)
      return plan({ travelCheck: code < 21 ? { ...check, code } : undefined, eventDue: code < 21,
        missions: code < 21 ? state.missions : clearStrongholdWatch(state, mission) },
        0, code < 21 ? text('A complicação ficou pendente para resolução.', 'The complication is ready to resolve.') : complicationText(code))
    }
    case 'event': {
      const check = state.travelCheck
      if (p.hazard) {
        if (!p.hazard.review || !hazardReady(p.hazard)) return
        return plan({ travelCheck: undefined, eventDue: false, missions: clearStrongholdWatch(state, mission) }, 0,
          p.hazard.avalanche ? text('Avalanche durante a jornada.', 'Avalanche during the Shift.') : text(p.hazard.name, p.hazard.name))
      }
      if (check?.code !== undefined) {
        const encounter = p.target === 'encounter'
        const back = outcome === 'withdraw' && !p.resolution?.retreatTo || outcome === 'failure' && check.code === 12 && !encounter
        const consequence = back ? text('A companhia voltou ao hexágono anterior.', 'The company returned to the previous hex.')
          : !encounter && check.code === 12 && outcome === 'success'
            ? text('O navegador reencontrou a rota. A companhia manteve o avanço.', 'The navigator found the route. The company kept its progress.')
            : encounter ? prompt(state)!.detail : complicationText(check.code)
        let weather = state.weather
        if (p.trackWeather && !encounter && isWeatherCode(check.code)) {
          const origin = current!.id
          const affected = isStorm(check.code) ? [origin, ...routeDestinations(state, origin).map(place => place.id)] : [origin]
          const name = weatherNames[check.code]
          weather = [...weather.filter(effect => effect.origin !== origin || weatherNames[effect.code] !== name),
            { code: check.code, origin, affected, sides: 6, next: state.minute + shiftMinutes }]
        }
        const reminder = weather !== state.weather
          ? text('O clima ficou ativo. A Mesa verifica sua duração a cada Jornada e registra os dados no Diário.',
            'The weather effect is active. The table checks its duration each Shift and records the dice in the Journal.')
          : !encounter && (check.code === 14 || check.code === 15)
          ? text('Acompanhe o Cd6 por Jornada em Mundo. Marque Terreno difícil ao viajar pelo hexágono ou próximos dele enquanto a tempestade durar.',
            'Track the Cd6 each Shift in World. Select Difficult terrain when traveling through the hex or its neighbors while the storm lasts.')
          : !encounter && check.code >= 13 ? text('Acompanhe o Cd6 por Jornada em Mundo e aplique o efeito na Ficha.',
            'Track the Cd6 each Shift in World and apply the effect on the Sheet.')
          : !encounter && check.code === 11 && outcome === 'failure'
            ? text('Registre na Ficha o dano ambiental que você resolveu.', 'Record the environmental damage you resolved on the Sheet.') : undefined
        const followed = ulrokReturnHindered(state) && !encounter && p.check?.kind === 'ulrokTracks' && checkPassed(p.check) === false
        const missions = followed && mission?.kind === 'ulrokRescue'
          ? state.missions.map(entry => entry.id === mission.id ? { ...mission, pursuit: back ? check.from : state.current } : entry)
          : back ? state.missions : clearStrongholdWatch(state, mission)
        return plan({ travelCheck: undefined, eventDue: false, weather, missions,
          ...(back ? { current: check.from, travel: check.previousTravel, enteredFrom: check.enteredFrom,
            locations: check.newVisits ? state.locations
              .filter(place => !check.newVisits?.includes(place.id) || knownIcemarkPlaces.some(known => known.id === place.id))
              .map(place => check.newVisits?.includes(place.id) ? { ...place, visited: false } : place) : state.locations } : {}) }, 0, consequence,
          followed ? text('Os Ulroks seguiram os rastros e alcançaram a companhia.', 'The Ulroks followed the tracks and caught the company.') : reminder)
      }
      if (investigationFoe(state, mission)) {
        const fallback = outcome === 'withdraw' && !p.resolution?.retreatTo ? retreatDestinations(state, 'event')[0]?.id : undefined
        return plan(fallback ? { current: fallback, previous: state.current, enteredFrom: state.current, travel: undefined } : {}, sceneMinutes,
          outcome === 'withdraw' ? text('A ameaça continua no caminho da fortaleza.', 'The threat remains on the road to the fortress.') : prompt(state)?.detail)
      }
      const event = pick(eventTable(current), p.face!)
      const back = current?.kind === 'outdoors' && (outcome === 'withdraw' && !p.resolution?.retreatTo || event === roadEvents[0] && outcome === 'failure')
        ? state.previous : undefined
      const detail = back ? text('A companhia retorna ao local anterior.', 'The company returns to the previous location.') : event.detail
      return plan({ eventDue: false, current: back ?? state.current }, sceneMinutes, detail)
    }
    case 'contact':
      return plan({}, sceneMinutes, prompt(state)!.detail)
    case 'enter': {
      const known = current!.dungeon
      const style = known?.style ?? sites.indexOf(pick(sites, p.face!))
      const site = { ...current!, approach: current!.approach ?? current!.name,
        name: known || state.geographicHome ? current!.name : siteName(state, style), dungeon: known ?? { style, rooms: [] } }
      return plan({ inside: true, room: undefined, locations: updateLocation(state, site) }, sceneMinutes,
        text('A entrada foi registrada no mapa.', 'The entrance has been recorded on the map.'), undefined, text('A companhia entrou em ' + site.name[0] + '.', 'The company entered ' + site.name[1] + '.'))
    }
    case 'infestationOffer':
    case 'expeditionOffer': {
      const direction = p.face!
      const destination = expeditionDestination(state.current, direction, directionDistance(p.id))
      if (!('site' in destination)) return
      const kind = p.id === 'expeditionOffer' ? 'expedition' : 'infestation'
      const entry: Mission = { id: kind + '-' + (state.missions.length + 1), kind, issuer: state.current!,
        destination: destination.site, direction, objectiveDone: false, status: 'active', reward: standardMissionReward(state.reputation),
        ...(kind === 'infestation' && contractVersion(p) >= 11 && { fullTrollNames: true as const }) }
      return plan({ missions: [...state.missions, entry] }, 0, kind === 'expedition'
        ? text('O destino foi marcado. Chegue à região, acampe por uma noite e volte à Guarda.', 'The destination is marked. Reach the region, camp for a night, and return to the guardhouse.')
        : text('A região ocupada foi marcada. Vá até lá, derrote o bando e volte à Guarda.', 'The occupied region is marked. Go there, defeat the warband, and return to the guardhouse.'))
    }
    case 'graveyardWait': {
      if (mission?.kind !== 'graveyard' || state.current !== mission.destination || mission.objectiveDone) return
      const wait = untilNightfall(state.minute)
      if (wait) return plan({}, wait, text('Anoiteceu. O cemitério está acessível.', 'Evening has fallen. The graveyard is accessible.'))
      return
    }
    case 'waitCamp': {
      const camp = expeditionCamp(state, mission)
      if (camp?.waitMinutes) return plan({}, camp.waitMinutes,
        text('A companhia aguarda no local até as 18:00. O acampamento fica disponível ao anoitecer.',
          'The company waits here until 18:00. It can set up camp at nightfall.'))
      return
    }
    case 'herdCare': {
      const herd = dueHerdCare(state, mission)
      if (!herd || !p.check || p.luckReroll) return
      const passed = checkPassed(p.check)
      const herdLosses = herd.herdLosses + Number(!passed)
      const failed = herdRemaining(herdLosses) < 0.5
      const reputation = failed ? nextReputation(state, state.icemarkReputation ? -4 : -1) : state.reputation
      const updated: Mission = { ...herd, herdLosses, herdNextCheck: herd.herdNextCheck + dayMinutes,
        ...(failed && { status: 'failed', reputation: reputation - state.reputation }) }
      const percentPt = herdPercentage(herdLosses, 'pt-BR')
      const percentEn = herdPercentage(herdLosses, 'en')
      return plan({ reputation, missions: state.missions.map(entry => entry.id === herd.id ? updated : entry) }, 0, failed
        ? text('Restam ' + percentPt + ' do rebanho. A entrega exige ao menos metade. A missão fracassou.',
          percentEn + ' of the herd remains. Delivery requires at least half. The mission failed.')
        : passed ? text('O rebanho se manteve junto. Restam ' + percentPt + ' dos animais.',
          'The herd stayed together. ' + percentEn + ' of the animals remain.')
          : text('Parte do rebanho se dispersou. Restam ' + percentPt + ' dos animais.',
            'Part of the herd scattered. ' + percentEn + ' of the animals remain.'))
    }
    case 'herdArrival': {
      const herd = escortingHerd(state, mission)
      if (!herd || state.travel || state.current !== herd.destination || dueHerdCare(state, herd) || herdRemaining(herd.herdLosses) < 0.5) return
      return plan({ missions: state.missions.map(entry => entry.id === herd.id
        ? { ...herd, objectiveDone: true, objectiveFound: true } : entry) }, 0, prompt(state)?.detail)
    }
    case 'escortArrival': {
      if (mission?.kind !== 'escort' || mission.objectiveDone || state.current !== mission.destination) return
      return plan({ missions: state.missions.map(entry => entry.id === mission.id
        ? { ...mission, objectiveFound: true, objectiveDone: true } : entry) }, 0,
      mission.sacred ? text('A relíquia chegou em segurança. Receba a recompensa nesta cidade ou no assentamento de partida.',
        'The relic arrived safely. Claim the reward in this city or at your starting settlement.')
        : text('A pessoa chegou com vida e ilesa. Receba a recompensa nesta cidade ou no assentamento de partida.',
        'The traveler arrived alive and unharmed. Claim the reward in this city or at your starting settlement.'))
    }
    case 'fieldObjective': {
      const field = fieldObjectiveAt(state, mission)
      if (!field || !outcome) return
      const done = outcome === 'success'
      return plan({ missions: state.missions.map(entry => entry.id === field.id
        ? { ...field, objectiveFound: true, objectiveDone: done, fieldRoom: state.room } : entry) }, sceneMinutes, done
        ? text('Objetivo cumprido. Saia pelo caminho conhecido e volte ao contratante.', 'Objective achieved. Leave along the known route and return to the contact.')
        : text('O objetivo continua pendente. A companhia permanece na sala e pode tentar outra abordagem ou recuar.',
          'The objective remains open. The company stays in the room and may try another approach or retreat.'))
    }
    case 'explore': {
      const dungeon = current!.dungeon!
      const index = roomIndex(dungeon)
      const objective = index === 2 && mission && !mission.kind && mission.id === current!.id
      const rooms = [...dungeon.rooms]
      const cleared = outcome === 'success' || outcome === 'bypass' && !objective
      rooms[index] = { face: rooms[index]?.face ?? p.face!, outcome: outcome!, cleared, tactical: p.tactical,
        tacticalParty: p.tactical ? [...state.party] : undefined, movement: p.movement, distance: p.distance, reaction: p.reaction }
      const withdrew = outcome === 'withdraw'
      return plan({
        inside: !withdrew || !!p.dungeonBacktrack,
        room: withdrew ? p.dungeonBacktrack && index > 0 ? index - 1 : undefined : index,
        locations: updateLocation(state, { ...current!, dungeon: { ...dungeon, rooms } }),
        missions: objective ? state.missions.map(entry => entry.id === mission.id
          ? { ...entry, objectiveFound: true, objectiveDone: outcome === 'success' } : entry) : state.missions,
      }, sceneMinutes, withdrew && p.dungeonBacktrack ? text('A companhia recua pela passagem para o ponto anterior.',
        'The party retreats through the passage to the previous point.')
        : withdrew ? text('A companhia volta para fora do local. A sala e seu encontro ficam registrados.',
        'The party returns outside the site. The room and its encounter remain recorded.')
        : objective && cleared ? text('Objetivo cumprido. Volte ao contato no assentamento.', 'Objective achieved. Return to the settlement contact.')
          : cleared ? text('Sala registrada. A próxima passagem está disponível.', 'Room recorded. The next passage is available.')
            : text('A sala foi registrada e continua sem resolução.', 'The room has been recorded and remains unresolved.'))
    }
    case 'leave':
      if (p.dungeonBacktrack && state.room !== undefined) return plan({ room: undefined }, sceneMinutes,
        text('A companhia chega à entrada. Você pode sair do local ou voltar a explorar.',
          'The party reaches the entrance. You can leave the site or resume exploration.'))
      if (mission?.kind === 'lostPet' && mission.destination === state.current && mission.petRoom !== undefined && !mission.objectiveDone) {
        return plan({ inside: false, room: undefined, missions: state.missions.map(entry => entry.id === mission.id
          ? { ...mission, objectiveDone: true } : entry) }, sceneMinutes,
          text('O animal chegou à superfície. Entregue-o nesta cidade.', 'The pet reached the surface. Return it to its owner in this city.'))
      }
      return plan({ inside: false, room: undefined }, sceneMinutes, text('As salas descobertas ficam no mapa.', 'Discovered rooms remain on the map.'))
    case 'xry': {
      const match = xryMatch(p.faces)
      const wager = p.xryWager
      if (!match || !wager) return
      const score = match.player + ' × ' + match.opponent + '. '
      if (match.result === 'tie') return plan({ pending: { ...p, faces: undefined } }, 0,
        text(score + 'Empate. A mesma aposta segue na mesa.', score + 'Tie. The same stake stays on the table.'))
      const won = match.result === 'win'
      const tournament = xryTournamentAt(state)
      const report = won ? text(score + 'Vitória. Ganho de ' + wager.silver + ' pratas.', score + 'Win. Gained ' + wager.silver + ' silver.')
        : text(score + 'Derrota. Perda de ' + wager.silver + ' pratas.', score + 'Loss. Lost ' + wager.silver + ' silver.')
      const nextMatch = { ...p, faces: undefined, xryWager: undefined }
      if (!tournament) return plan({ pending: nextMatch }, 0, report)
      const purse = tournament.purse + (won ? wager.silver : -wager.silver)
      const wins = tournament.wins + Number(won)
      const advanceTournament = won && wins < xryStakes.length
      if (advanceTournament) return plan({ pending: nextMatch, missions: state.missions.map(entry => entry.id === tournament.id
        ? { ...tournament, purse, wins } : entry) }, 0, report)
      const reputation = nextReputation(state, won ? 2 : -1)
      const returnedSilver = won ? purse - xryPrize : purse
      const updated: Mission = { ...tournament, purse: 0, wins, returnedSilver, objectiveDone: won, status: won ? 'succeeded' : 'failed',
        reputation: reputation - state.reputation, ...(won && { paidSilver: xryPrize, rewardParty: [...state.party], rewardPlace: current?.name }) }
      const detail = text(report[0] + ' Devolução à Guarda: ' + returnedSilver + ' pratas.' + (won ? ' Prêmio: ' + xryPrize + ' pratas.' : ''),
        report[1] + ' Returned to the guardhouse: ' + returnedSilver + ' silver.' + (won ? ' Prize: ' + xryPrize + ' silver.' : ''))
      return plan({ pending: undefined, reputation, missions: state.missions.map(entry => entry.id === tournament.id ? updated : entry) }, 0,
        detail, won ? text('Abra Companhia para receber o prêmio na ficha.', 'Open Company to collect the prize on the character sheet.') : undefined)
    }
    case 'success':
    case 'failure':
    case 'abandon': {
      const success = p.id === 'success'
      if (!mission || success && (mission.kind === 'provisions' || mission.kind === 'wood') && !p.meatDelivery) return
      if (mission.kind === 'xryTournament' && !success) {
        const reputation = nextReputation(state, -1)
        const updated: Mission = { ...mission, purse: 0, returnedSilver: mission.purse, reputation: reputation - state.reputation,
          status: p.id === 'abandon' ? 'abandoned' : 'failed' }
        return plan({ reputation, missions: state.missions.map(entry => entry.id === mission.id ? updated : entry) }, sceneMinutes,
          text('A inscrição foi encerrada. Devolução à Guarda: ' + mission.purse + ' pratas.',
            'The entry was closed. Returned to the guardhouse: ' + mission.purse + ' silver.'))
      }
      if (isDragon(mission)) return plan(markDragonOccupation(state, mission, state.minute + sceneMinutes), sceneMinutes,
        text('A missão fracassa e o assentamento é evacuado. A companhia perde até 2 de reputação.',
          'The mission fails and the settlement is evacuated. The company loses up to 2 reputation.'))
      const reward = mission.kind ? mission.reward : mission.reward ?? { silver: assignments[mission.assignment]!.reward, reputation: 1 }
      const silver = mission.kind === 'epic' && success ? Math.max(reward.silver, rollPercentile(p.faces!))
        : reward.silver + (p.faces?.reduce((total, face) => total + face, 0) ?? p.face ?? 0)
      const reputation = isMainMission(mission) && !success ? mainRecoveryReputation
        : nextReputation(state, success ? reward.reputation : mission.kind === 'epic' ? 0 : state.icemarkReputation ? -4 : -1)
      const change = reputation - state.reputation
      const signed = reputationLabel(change)
      const standings = change ? text('Reputação ' + signed + '.', 'Reputation ' + signed + '.')
        : text('Reputação mantida em ' + reputation + '.', 'Reputation remains at ' + reputation + '.')
      const rewards = success && state.icemarkReputation ? { rewardParty: [...state.party], rewardPlace: current?.name,
        rewardXp: !sessionXp && (!mission.kind || mission.kind === 'dispatch') ? reward.reputation === 1 ? 2 : 1 : undefined } : undefined
      return plan({ reputation, missions: state.missions.map(entry => entry.id === mission.id
        ? { ...entry, status: success ? 'succeeded' : p.id === 'abandon' ? 'abandoned' : 'failed',
          objectiveDone: success || entry.objectiveDone, reputation: change, paidSilver: success ? silver : undefined, ...rewards } : entry) }, sceneMinutes,
      success ? text((p.meatDelivery ? mission.kind === 'wood' ? woodQuota + ' peças de madeira entregues. ' : meatQuota + ' peças de carne entregues. ' : '') + standings[0] + ' Recompensa oferecida: ' + silver + ' pratas.',
        (p.meatDelivery ? mission.kind === 'wood' ? woodQuota + ' pieces of wood delivered. ' : meatQuota + ' pieces of meat delivered. ' : '') + standings[1] + ' Reward offered: ' + silver + ' silver.')
        : text(standings[0] + ' Nenhuma recompensa.', standings[1] + ' No reward.'),
      success && mission.kind === 'epic' ? text('A companhia recebeu o título de Lorde e o direito de governar uma futura fortaleza. Receba as moedas em Companhia.',
        'The party earned the title of Lord and the right to rule a future stronghold. Collect the coins in Company.')
        : rewards ? text('Abra Companhia para receber as recompensas na ficha.', 'Open Company to collect the rewards on the character sheet.')
          : success ? text('Registre as moedas recebidas pela Ficha.', 'Record the received coins on the Sheet.') : undefined)
    }
    case 'breather': {
      const review = p.breatherReview
      if (!review) return
      return plan({ journey: advanceBreather(state, review) }, sceneMinutes,
        text('A companhia fez uma Pausa. O alimento e os PV foram registrados nas fichas.',
          'The company took a Breather. Food and HP were recorded on the sheets.'))
    }
    case 'rest': {
      if (mission?.kind === 'mediation' && mission.dispute && !mission.restedAt && state.current === mission.destination) {
        const passed = checkPassed(mission.dispute.check) === true
        const reputation = passed ? state.reputation : nextReputation(state, state.icemarkReputation ? -4 : -1)
        const restedAt = state.minute + shiftMinutes
        const updated: Mission = { ...mission, restedAt, objectiveDone: passed,
          ...(passed ? { objectiveFound: true } : { status: 'failed', reputation: reputation - state.reputation }) }
        return plan({ travelShifts: 0, reputation, missions: state.missions.map(entry => entry.id === mission.id ? updated : entry) },
          shiftMinutes, passed ? text('A companhia descansou. Leve a notícia do acordo à Guarda de origem.',
            'The company has rested. Take word of the agreement back to the original guardhouse.')
            : text('A companhia descansou. Sem acordo, a missão fracassou.', 'The company rested. Without an agreement, the mission failed.'))
      }
      const camp = expeditionCamp(state, mission)
      if (p.managedJourney && camp?.waitMinutes === 0 && (!p.journeyReview || p.journeyReview.effects.some(effect => effect.result !== 'fallen'))) {
        const { mission: expedition } = camp
        return plan({ travelShifts: 0, missions: state.missions.map(entry => entry.id === expedition.id
          ? { ...expedition, objectiveFound: true, objectiveDone: true, campedAt: state.minute + shiftMinutes } : entry) }, shiftMinutes,
        text('A companhia passou a noite no local indicado. Volte à Casa da Guarda.', 'The company spent the night at the designated site. Return to the guardhouse.'))
      }
      if (p.managedJourney) return plan({ travelShifts: 0 }, shiftMinutes, p.journeyReview?.inn?.service === 'room'
        ? text('A companhia descansa na estalagem por uma Jornada.', 'The company rests at the inn for one Shift.')
        : p.journeyReview?.inn?.service === 'meal'
          ? text('A companhia faz uma refeição na taverna e descansa por uma Jornada.', 'The company eats at the tavern and rests for one Shift.')
          : text('A companhia descansa por uma Jornada.', 'The company rests for one Shift.'))
      return plan({ travelShifts: 0 }, shiftMinutes, text('O próximo ciclo de viagem começa depois deste Descanso.',
        'The next travel cycle begins after this Rest.'),
      text('Consuma o alimento e aplique o Descanso de Vagabond na Ficha. Confira PV, Mana, Sorte e Fadiga antes de ajustar.',
        'Consume food and apply the Vagabond Rest on the Sheet. Review HP, Mana, Luck, and Fatigue before adjusting them.'),
      text('A companhia descansou por seis horas e encerrou a contagem de Jornadas de viagem.', 'The company rested for six hours and reset the travel Shift count.'))
    }
    case 'free':
      return plan({}, sceneMinutes * (p.resolution?.scenes ?? 0), undefined,
        text('Aplique na Ficha apenas os efeitos que você confirmou pelas regras de Vagabond.',
          'Apply only the effects you confirmed under Vagabond rules on the Sheet.'))
  }
}

function clearStrongholdWatch(state: SoloState, mission?: Mission) {
  if (mission?.kind !== 'strongholds' || !mission.watch || state.current === mission.watch.site) return state.missions
  return state.missions.map(entry => entry.id === mission.id ? { ...mission, watch: undefined } : entry)
}

function advanceWarMission(state: SoloState, mission: MainMission, emblems: number, realm?: Opposition, reinforcement = false, sourceWorld = false): MainMission {
  if (mission.kind === 'border') return { ...mission, objectiveDone: true, objectiveFound: true, emblems }
  if (!realm || !state.current) return mission
  const quota = warQuota(mission)
  const previous = mission.marks[realm]
  const count = reinforcement ? previous : mission.kind === 'strongholds' ? 1 : Math.min(quota, previous + emblems)
  const marks = { ...mission.marks, [realm]: count }
  const gained = reinforcement ? 0 : mission.kind === 'reprisal' ? count - previous : emblems
  return { ...mission, marks, emblems: mission.emblems + gained, objectiveFound: true,
    objectiveDone: enemyRealms.every(side => marks[side] >= quota),
    watch: mission.kind === 'strongholds' && !(reinforcement && sourceWorld)
      ? { site: state.current, day: Math.floor((state.minute + (sourceWorld ? sceneMinutes : 0)) / 1440) + 1 } : undefined }
}

function missionDestination(state: SoloState, assignment: number): Text {
  const name = assignments[assignment]!.destination
  const sequence = state.missions.filter(mission => !mission.kind && mission.assignment === assignment).length + 1
  return sequence === 1 ? name : text(name[0] + ' · ' + sequence, name[1] + ' · ' + sequence)
}

function siteName(state: SoloState, style: number): Text {
  const name = sites[style]!.name
  const sequence = state.locations.filter(place => place.id !== state.current && place.dungeon?.style === style).length + 1
  return sequence === 1 ? name : text(name[0] + ' · ' + sequence, name[1] + ' · ' + sequence)
}

function progressLabel(distance: number, target: Text, arrived: boolean, length = 6): Text {
  if (arrived) return text('Chegada a ' + target[0] + '.', 'Arrived at ' + target[1] + '.')
  return text('Em viagem · ' + formatTravelDistance(distance, false) + ' de ' + formatTravelDistance(length, false) + '.',
    'On the road · ' + formatTravelDistance(distance, true) + ' of ' + formatTravelDistance(length, true) + '.')
}

function requiresJourneyReview(pending: Pending) {
  return pending.managedJourney && !(pending.id === 'dungeonRest' && pending.check && checkPassed(pending.check) === false)
}

function isBeginValid(state: SoloState, command: Start) {
  if (command.id === 'treatBleeding' || command.id === 'lockpick' || isDungeonRest(command.id) && !command.managedJourney) return false
  const place = currentLocation(state)
  if (command.route && (!state.geographicHome || command.id !== 'travel')) return false
  if (command.geographicRetreat && !retreatDestinations(state, command.id).length) return false
  if (command.dungeonBacktrack && !usesDungeonBacktrack(state, command.id)) return false
  const legacyEvent = !command.guided && command.id === 'event' && !state.inside && !state.travel && !state.travelCheck && !state.tunnel
    && (place?.kind === 'settlement' || place?.kind === 'site')
  if (state.pending || !available(state).includes(command.id) && !legacyEvent) return false
  const mission = activeMission(state)
  if (command.id === 'rest' && mission?.kind === 'mediation' && mission.dispute && !mission.restedAt
    && state.current === mission.destination && !command.managedJourney) return false
  if (isTunnelProcedure(command.id) && (!command.companySize || !command.managedJourney)) return false
  if (isContractBattle(command.id) && (!command.companySize || hasGeographicRetreat(command.id) && !command.geographicRetreat)) return false
  if (command.id === 'dungeonContractBattle' && (!command.companySize || !command.dungeonBacktrack)) return false
  if (command.companySize !== undefined && (!Number.isInteger(command.companySize) || command.companySize < 1
    || command.companySize > state.party.length || !usesCompanySize(command.id))) return false
  if ((command.escortContract || command.guardhouseVersion) && (command.id !== 'guardhouse' || !command.sourceWorld)) return false
  if (command.id === 'guardhouse' && state.guardhouseDraws?.[state.current!]
    && (!command.sourceWorld || !restoredContract(state, contractVersion(command)))) return false
  if (command.id === 'enter' && ordinaryDungeonType(state.current) && !command.sourceWorld && !place?.dungeon?.special) return false
  if (command.id === 'explore' && place?.dungeon?.special) return dungeonPassages(state).some(passage => passage.open && passage.index === passageIndex(command.target))
  if (command.id === 'event' && !state.travelCheck && investigationFoe(state)) return command.target === undefined
  if (command.id === 'event' && command.target === 'encounter') return state.travelCheck?.code !== undefined
  if (command.id === 'hunt') {
    const classified = terrainAt(state)
    return isHuntTerrain(command.habitat) && (!isHuntTerrain(classified) || classified === command.habitat)
      && (!command.contractHunt || activeMission(state)?.kind === 'provisions')
      && command.target === undefined && command.speed === undefined
  }
  if (command.id === 'pickpocket') return !!command.target && canPickpocket(state, command.target) && command.speed === undefined
  if (command.id === 'forage') return isForageKind(command.target) && (command.target !== 'herbs' || !!forageMissionAt(state))
  if (command.id === 'woodcut') return !!command.companySize && Number.isInteger(command.companySize) && command.companySize <= state.party.length
  if (command.id === 'enterTunnel') return availableTunnelRoutes(state).some(route => route.exit === command.target)
  if (command.id === 'prepare') return !!command.target && state.party.includes(command.target)
  if (command.id !== 'travel') return command.target === undefined && command.speed === undefined
  return !!command.speed && command.speed > 0 && command.speed <= 300 && Number.isFinite(command.speed)
    && (command.navigator ? state.party.includes(command.navigator) : !!state.navigator && state.party.includes(state.navigator))
    && (!state.travel || state.travel.target === command.target)
    && (state.geographicHome ? validGeographicTravel(state, command)
      : routeDestinations(state).some(location => location.id === command.target))
}

function validGeographicTravel(state: SoloState, command: Start) {
  if (!command.pace || !command.route || !command.target || !state.current) return false
  const ongoing = state.travel?.route
  if (ongoing) return ongoing.length === command.route.length && ongoing.every((id, index) => id === command.route?.[index])
  return isIcemarkRoute(command.route, state.current, command.target)
}

function observeDragons(previous: SoloState, next: SoloState): SoloState {
  const active = activeMission(next)
  if (isDragon(active) && active.securedAt === undefined) {
    if (previous.minute < active.deadline && next.minute >= active.deadline) {
      const earlier = next.journal.filter(entry => entry.at <= active.deadline)
      const later = next.journal.filter(entry => entry.at > active.deadline)
      const place = locationFor(next, active.issuer)?.name
      const expired = { at: active.deadline, session: next.session, place, title: text('Prazo de evacuação expirou', 'Evacuation deadline expired'),
        detail: text('A missão terminou e a reputação caiu em até 2 pontos.', 'The mission ended and reputation fell by up to 2 points.') }
      next = { ...next, ...markDragonOccupation(next, active, active.deadline),
        journal: [...earlier, expired, ...later] }
    } else if (active.objectiveDone && next.current === active.issuer && !next.travel && next.minute < active.deadline) {
      next = { ...next, missions: next.missions.map(entry => entry.id === active.id ? { ...active, securedAt: next.minute } : entry) }
    }
  }
  const occupation = occupiedByDragons(next, next.current)
  if (!occupation || next.travel || occupation.witnessedAt !== undefined) return next
  return { ...next, missions: next.missions.map(entry => entry.id === occupation.id ? { ...occupation, witnessedAt: next.minute } : entry),
    journal: [...next.journal, { at: next.minute, session: next.session, place: currentLocation(next)?.name,
      title: text('Ocupação por dragões descoberta', 'Dragon occupation discovered'),
      detail: text('O assentamento foi evacuado. Os dragões impedem o acesso aos serviços.', 'The settlement was evacuated. The dragons block access to services.') }] }
}

export function advance(state: SoloState, command: Command): SoloState | undefined {
  if (state.pending?.luckReroll && command.type !== 'luckApply') return
  let next = applyCommand(state, command)
  if (!next) return
  if (next.minute > state.minute || next.current !== state.current) next = observeDragons(state, next)
  if (next.detentions && !next.pending) next = observeDetentions(next)
  if (next.minute > state.minute && next.urbanHistory) next = scheduleBleeding(next)
  const mission = activeMission(next)
  if (mission?.kind === 'investigation' && !mission.objectiveDone) next = observeInvestigation(state, next, mission, command)
  if (mission?.kind === 'reprisal' && mission.patrolSite && next.current && next.current !== mission.patrolSite
    && !next.travelCheck && !next.eventDue) {
    next = { ...next, missions: next.missions.map(entry => entry.id === mission.id ? { ...mission, patrolSite: undefined } : entry) }
  }
  return next
}

function observeInvestigation(previous: SoloState, next: SoloState, mission: Extract<Mission, { kind: 'investigation' }>, command: Command): SoloState {
  const update = (entry: typeof mission) => ({ ...next, missions: next.missions.map(existing => existing.id === entry.id ? entry : existing) })
  const pending = previous.pending
  const known = investigationFoe(previous, mission)
  if (command.type === 'confirm' && pending?.id === 'event' && pending.face && previous.current
    && (pending.target === 'encounter' || known) && prompt(previous)?.encounter) {
    const { ending, outcome } = pending.resolution ?? {}
    const reaction = pending.reaction?.reduce((sum, face) => sum + face, 0)
    const hostile = !!known || !!pending.tactical || reaction !== undefined && reaction <= 6
    const resolved = ending === 'victory' || ending === 'enemySurrender' || outcome === 'success' && !pending.tactical
    const foes = (mission.foes ?? []).filter(foe => foe.site !== previous.current)
    if (hostile && !resolved) foes.push({ site: previous.current, face: pending.face,
      held: { tactical: pending.tactical, tacticalParty: previous.party, movement: pending.movement, distance: pending.distance, reaction: pending.reaction } })
    const first = !mission.discovery
    mission = { ...mission, discovery: mission.discovery ?? { site: previous.current, at: next.minute }, foes }
    next = update(mission)
    if (first) next = { ...next, journal: [...next.journal, { at: next.minute, session: next.session, place: currentLocation(previous)?.name,
      title: text('Vestígios dos mercadores', 'Traces of the merchants'),
      detail: text('As caravanas saqueadas explicam o desaparecimento dos dois mercadores.', 'The raided caravans explain the disappearance of the two merchants.') }] }
  }
  if (next.current !== mission.destination || next.travel || next.eventDue || next.travelCheck || next.pending || mission.foes?.length) return next
  const arrived = update({ ...mission, objectiveDone: true, objectiveFound: !!mission.discovery })
  return { ...arrived, journal: [...next.journal, { at: next.minute, session: next.session, place: currentLocation(next)?.name,
    title: text('Fortaleza alcançada', 'Fortress reached'),
    detail: mission.discovery ? text('Volte para relatar o que encontrou nas caravanas.', 'Return to report what you found at the caravans.')
      : text('A ida terminou sem encontro. Volte para relatar o estado do caminho.', 'You reached the fortress without an encounter. Return to report on the road.') }] }
}

function scheduleBleeding(state: SoloState): SoloState {
  const bleedingDue = [...(state.bleedingDue ?? [])]
  const history = { ...state.urbanHistory }
  for (const [hero, entry] of Object.entries(history)) {
    const wounds = entry.wounds
    if (!wounds || wounds.nextAt > state.minute) continue
    const days = Math.floor((state.minute - wounds.nextAt) / 1440) + 1
    const latest = wounds.nextAt + (days - 1) * 1440
    bleedingDue.push({ hero, key: wounds.key + '-' + wounds.nextAt.toString(36), at: latest, damage: 2 * days })
    history[hero] = { ...entry, wounds: { ...wounds, nextAt: latest + 1440 } }
  }
  return bleedingDue.length === (state.bleedingDue?.length ?? 0) ? state : { ...state, urbanHistory: history, bleedingDue }
}

function observeDetentions(state: SoloState): SoloState {
  const detentions = { ...state.detentions }
  const journal = [...state.journal]
  const party = [...state.party]
  let changed = false
  for (const [actor, detention] of Object.entries(detentions)) {
    if (state.minute < detention.releaseAt) continue
    if (!detention.released) {
      changed = true
      detentions[actor] = { ...detention, released: true }
      journal.push({ at: detention.releaseAt, session: state.session, actor,
        place: locationFor(state, detention.site)?.name, title: text('Detenção encerrada', 'Detention ended'), id: 'waitDetention' })
    }
    if (state.current === detention.site && !state.travel && !state.travelCheck && !state.eventDue && !occupiedByDragons(state, detention.site) && party.length < 12) {
      changed = true
      delete detentions[actor]
      if (!party.includes(actor)) party.push(actor)
    }
  }
  return changed ? { ...state, party, detentions, journal: journal.sort((a, b) => a.at - b.at) } : state
}

function applyCommand(state: SoloState, command: Command): SoloState | undefined {
  const pending = state.pending
  switch (command.type) {
    case 'startIcemark': {
      if (state.current || pending || !icemarkOrigins.some(origin => origin.id === command.site)) return
      const origin = icemarkPlace(command.site)!
      return { ...state, current: origin.id, geographicHome: origin.id, icemarkReputation: true,
        urbanSettlements: command.urbanSettlements, pending: command.urbanSettlements ? { id: 'surveySettlement', guided: true } : undefined,
        locations: knownIcemarkPlaces.map(place => place.id === origin.id ? { ...place, visited: true } : place),
        journal: [...state.journal, { at: state.minute, session: state.session, place: origin.name,
          title: text('Início em Icemark', 'Starting in Icemark'), detail: origin.description }] }
    }
    case 'beginHazard': {
      const { hazard } = command
      if (pending || state.travelCheck?.code !== 11 || !available(state).includes('event') || !isHazardSetup(hazard)
        || hazard.actors.some(actor => !state.party.includes(actor.hero))
        || hazard.avalanche && terrainAt(state) !== 'mountain') return
      return { ...state, pending: { id: 'event', guided: true, hazard: { ...hazard, announcedDamage: hazard.faces ? true : undefined, saves: [] } } }
    }
    case 'hazardHarm': {
      const hazard = pending?.hazard
      if (!hazard || hazard.poison || hazard.faces || hazard.review || nextHazardActor(hazard) || !hazardFailures(hazard).length
        || command.faces.length !== hazard.count
        || command.faces.some(face => !Number.isInteger(face) || face < 1 || face > hazard.sides)) return
      return { ...state, pending: { ...pending!, hazard: { ...hazard, faces: command.faces } } }
    }
    case 'hazardReview': {
      const hazard = pending?.hazard
      if (!hazard || !hazardReady(hazard) || state.journal.some(entry => entry.effectKey === command.key)
        || hazard.review && (hazard.review.key !== command.key || !command.luck?.length)
        || new Set(command.survive).size !== command.survive.length) return
      const luck = new Map(command.luck?.map(entry => [entry.hero, entry.value]))
      const summary = hazardSummary(hazard)
      if (command.luck && (luck.size !== command.luck.length || command.luck.some(entry => !Number.isInteger(entry.value) || entry.value < 0
        || !summary.some(actor => actor.hero === entry.hero && (actor.harm || actor.sickened) && actor.luck !== entry.value)))) return
      if (command.survive.some(id => !summary.some(actor => actor.hero === id && actor.lethal && (luck.get(id) ?? actor.luck) > 1))) return
      const actors = hazard.actors.map(actor => luck.has(actor.hero) ? { ...actor, luck: luck.get(actor.hero)! } : actor)
      return { ...state, pending: { ...pending!, hazard: { ...hazard, actors, review: { key: command.key, survive: command.survive } } } }
    }
    case 'beginTreatment': {
      const { treatment } = command
      if (pending || !available(state).includes('treatBleeding') || !state.urbanHistory?.[treatment.patient]?.wounds
        || !state.party.includes(treatment.patient) || !state.party.includes(treatment.healer)
        || state.journal.some(entry => entry.effectKey === treatment.key)) return
      return { ...state, pending: { id: 'treatBleeding', treatment } }
    }
    case 'childMedicine': {
      const { roll, key } = command
      if (!pending || !isRescueAid(pending.id) || pending.check || pending.childWithoutAid || !canAidPatient(state, pending.id)
        || roll.kind !== 'childMedicine' || !isCheckRoll(roll) || !roll.actor || !state.party.includes(roll.actor)
        || state.journal.some(entry => entry.effectKey === key)) return
      return { ...state, pending: { ...pending, check: roll, childAid: { key, healer: roll.actor, supply: 'bandage' } } }
    }
    case 'selectWagonHex':
      if (pending?.id === 'wagonOffer' && wagonRoad(state.current)?.sites.includes(command.site)) {
        return { ...state, pending: { ...pending, target: command.site } }
      }
      return
    case 'selectRimehornHex':
      if (pending?.id === 'rimehornTrail' && rimehornTrailChoices(state).includes(command.site))
        return { ...state, pending: { ...pending, target: command.site } }
      return
    case 'selectMawPlain':
      if (pending?.id === 'iceMawOffer' && iceMawPlains(state.current).some(site => site.id === command.site))
        return { ...state, pending: { ...pending, target: command.site } }
      return
    case 'selectTrollMountain':
      if ((pending?.id === 'trollMountainOffer' || pending?.id === 'fallenMountainOffer') && trollOfferMountains(state).includes(command.site)) {
        return { ...state, pending: { ...pending, target: command.site } }
      }
      return
    case 'childWithoutAid':
      if (pending && isRescueAid(pending.id) && !pending.check && !pending.childWithoutAid && canAidPatient(state, pending.id)) {
        return { ...state, pending: { ...pending, childWithoutAid: true } }
      }
      return
    case 'beginLockpick': {
      if (pending || !command.key || !state.party.length || !available(state).includes('explore')
        || !dungeonPassages(state).some(passage => passage.index === command.passage && passage.kind === 'locked' && !passage.open)
        || state.journal.some(entry => entry.effectKey === command.key)) return
      return { ...state, pending: { id: 'lockpick', lockpick: { key: command.key, passage: command.passage } } }
    }
    case 'doorCheck': {
      const current = currentLocation(state)
      const dungeon = current?.dungeon
      const { roll } = command
      const passage = dungeonPassages(state).find(item => item.index === command.passage && !item.open)
      if (!current || !dungeon?.special || state.pending || !passage || !['stuck', 'blocked', 'locked'].includes(passage.kind)
        || (passage.attempt?.failures ?? 0) !== command.attempts || roll.kind !== 'door' || !isCheckRoll(roll)
        || !roll.actor || !state.party.includes(roll.actor)) return
      const passed = checkPassed(roll)
      const next = passed ? openDungeonPath(dungeon, state.room, passage.index) : dungeon
      const time = command.attempts > 0 ? 0 : sceneMinutes
      const minute = state.minute + time
      const special = { ...next.special!, attempts: { ...next.special!.attempts,
        [doorId(state.room, passage.index)]: { roll, failures: command.attempts + Number(!passed) } } }
      const pressureKey = command.pressureKey && !passed ? command.pressureKey : undefined
      if (pressureKey && state.journal.some(entry => entry.effectKey === pressureKey)) return
      const pressure = raiseDungeonTension(current, special, pressureKey)
      return { ...state, minute, pending: pressure.pending, locations: updateLocation(state, { ...current, dungeon: { ...next, special: pressure.special } }),
        journal: [...state.journal, { at: minute, session: state.session, elapsed: time, place: current.name,
          title: passed ? text('Passagem aberta à força', 'Passage forced open') : text('A passagem resistiu', 'The passage held'),
          actor: roll.actor, check: roll, reminder: pressure.reminder, detail: passed
            ? text('A passagem ficou livre na planta.', 'The passage is now open on the floor plan.')
            : text('A passagem continua fechada. Uma nova tentativa pode usar Vantagem.', 'The passage remains closed. A new attempt can use Favor.') }] }
    }
    case 'dungeonTrap': {
      const survey = pending?.survey
      const trap = dungeonTrap(command.face)
      const roll = pending?.check
      if (!pending?.dungeonTrap || !survey || survey.trap || !isSecretTrap(survey.secretEvent) || !roll?.actor
        || checkPassed(roll) !== false || !Number.isInteger(command.face) || !trap || !isHazardActors(command.actors)
        || command.actors.some(actor => !state.party.includes(actor.hero) || trap.target && !trap.save && !actor.autoFail)) return
      const alarm = trap.effect === 'alarm'
      if (trap.target === 'disarmer' && (command.actors.length !== 1 || command.actors[0]?.hero !== roll.actor)
        || (trap.target === 'company' || alarm) && !command.actors.some(actor => actor.hero === roll.actor)
        || trap.effect === 'net' && command.actors.length) return
      const hazard: Hazard | undefined = trap.target ? { name: trap.name[0], count: 1, sides: 6,
        poison: trap.effect === 'poison' ? true : undefined, actors: command.actors, saves: [] } : undefined
      return { ...state, pending: { ...pending, survey: { ...survey, trap: command.face }, hazard,
        dungeonTrap: { ...pending.dungeonTrap, alarmCount: alarm ? Math.max(3, command.actors.length) : undefined } } }
    }
    case 'secretSleeper': {
      const survey = pending?.survey
      if (!pending || !survey || survey.sleeper || secretEventNumber(survey.secretEvent) !== 8 || !command.key
        || command.face !== undefined && (!Number.isInteger(command.face) || command.face < 1 || command.face > 6)
        || state.journal.some(entry => entry.effectKey === command.key + '-wear')) return
      return { ...state, pending: { ...pending, survey: { ...survey, sleeper: { key: command.key, face: command.face } } } }
    }
    case 'roomSearchDice': {
      if (pending?.id !== 'roomSearch' || !pending.check || !checkPassed(pending.check) || pending.roomSearch?.dice
        || command.faces.length !== 2 || command.faces.some(face => !Number.isInteger(face) || face < 1 || face > 10)) return
      return { ...state, pending: { ...pending, roomSearch: { dice: command.faces } } }
    }
    case 'roomSearchQuantity': {
      const found = roomFind(pending?.roomSearch?.dice, inSecretRoom(state))
      if (pending?.id !== 'roomSearch' || !found?.quantity || pending.roomSearch?.quantity || pending.roomSearch?.review
        || !Number.isInteger(command.face) || command.face < 1 || command.face > found.quantity) return
      return { ...state, pending: { ...pending, roomSearch: { ...pending.roomSearch, quantity: command.face } } }
    }
    case 'roomSearchReview': {
      const { review } = command
      if (pending?.id !== 'roomSearch' || !pending.check || pending.roomSearch?.review
        || state.journal.some(entry => entry.effectKey === review.key)) return
      const found = roomFind(pending.roomSearch?.dice, inSecretRoom(state))
      if (checkPassed(pending.check) && !found || found?.quantity && !pending.roomSearch?.quantity
        || review.carrier && (!carriesRoomFind(found) || !state.party.includes(review.carrier))
        || found?.guided && !review.note?.trim()) return
      return { ...state, pending: { ...pending, roomSearch: { ...pending.roomSearch, review } } }
    }
    case 'tensionReview': {
      const wear = pending?.tensionWear
      const { key, effects } = command
      if (!pending || !wear || wear.key !== key || wear.effects || new Set(effects.map(effect => effect.hero)).size !== effects.length
        || effects.some(effect => !state.party.includes(effect.hero) || !Number.isInteger(effect.fatigue) || effect.fatigue < 0 || effect.fatigue > 5)) return
      return { ...state, pending: { ...pending, tensionWear: { key, effects } } }
    }
    case 'tensionApply': {
      const wear = pending?.tensionWear
      if (!pending || !wear?.effects || wear.key !== command.key) return
      const standing = wear.effects.some(effect => effect.fatigue < 4)
      const detail = standing ? text('Os integrantes de pé ganharam 1 Fadiga antes do encontro.', 'Standing company members gained 1 Fatigue before the encounter.')
        : text('A companhia não tem integrantes de pé para enfrentar os habitantes.', 'No company member is standing to face the inhabitants.')
      const plague = sewerPlagueAt(state)
      const survey = plague && pending.survey ? { ...pending.survey, plague: plague.id,
        members: wear.effects.filter(effect => effect.fatigue < 4).length } : pending.survey
      return { ...state, pending: standing ? { ...pending, tensionWear: undefined, survey } : undefined,
        journal: [...state.journal, { at: state.minute, session: state.session, place: currentLocation(state)?.name,
          title: text('Relógio de Tensão completado', 'Tension clock filled'), id: 'dungeonTension', detail,
          effectKey: wear.key, tensionEffects: wear.effects }] }
    }
    case 'mediationTerms': {
      const mission = activeMission(state)
      if (pending?.id !== 'mediationDispute' || pending.mediationTerms || !mission || mission.kind !== 'mediation'
        || !mission.opening?.actor || !state.party.includes(mission.opening.actor) || !isMediationApproach(command.approach)
        || (command.approach === 'trade' ? !command.payer || !state.party.includes(command.payer) : command.payer !== undefined)) return
      return { ...state, pending: { ...pending, mediationTerms: command.approach } }
    }
    case 'xryBet': {
      if (pending?.id !== 'xry' || pending.xryWager || !command.key || !state.party.includes(command.hero)
        || state.detentions?.[command.hero] || !isXryBet(command.silver)) return
      const tournament = xryTournamentAt(state)
      if (tournament && (xryStakes[tournament.wins] !== command.silver || tournament.purse < command.silver)) return
      if (state.journal.some(entry => entry.effectKey === command.key)) return
      const elapsed = pending.xryOpened || tournament?.wins ? 0 : shiftMinutes
      const minute = state.minute + elapsed
      return { ...state, minute, pending: { ...pending, xryOpened: true,
        xryWager: { hero: command.hero, silver: command.silver, key: command.key } },
        journal: [...state.journal, { at: minute, session: state.session, elapsed, id: 'xry',
          place: currentLocation(state)?.name, title: text('Aposta de Xry', 'Xry wager'), actor: command.hero, effectKey: command.key,
          detail: text(command.silver + ' pratas na mesa.', command.silver + ' silver on the table.') }] }
    }
    case 'weaponCargo': {
      const mission = activeMission(state)
      const { hero, key, action } = command
      if (mission?.kind !== 'weaponBlessing' || mission.objectiveDone || !key || !state.party.includes(hero)) return
      const taking = action === 'take'
      if (taking && (pending?.id !== 'weaponsPickup' || mission.cargo || state.current !== mission.issuer)) return
      const cargo = taking ? { hero, key } : weaponBlessingAt(state)
      if (!cargo || cargo.hero !== hero || cargo.key !== key) return
      const updated: Mission = taking ? { ...mission, cargo }
        : { ...mission, objectiveFound: true, objectiveDone: true, altarRoom: state.room ?? -1 }
      return { ...state, pending: taking ? undefined : pending,
        locations: taking ? state.locations : recordAltar(state, { ...altarRoomAt(state, true)!, altar: true }),
        missions: state.missions.map(entry => entry.id === mission.id ? updated : entry),
        journal: [...state.journal, { at: state.minute, session: state.session, place: currentLocation(state)?.name,
          id: taking ? 'weaponsPickup' : undefined,
          title: taking ? procedures.weaponsPickup.label : text('Saco consagrado no altar', 'Sack consecrated at the altar'),
          actor: hero, detail: taking ? weaponSackName : blessedSackName }] }
    }
    case 'plunderCargo': {
      const mission = lastChamberRecovery(state)
      const { hero, key } = command
      if (mission?.kind !== 'palacePlunder' || pending?.id !== 'recoverPlunder' || !key || !state.party.includes(hero)) return
      const updated = { ...mission, objectiveFound: true, objectiveDone: true, plunder: { hero, key } }
      return { ...state, pending: undefined, missions: state.missions.map(entry => entry.id === mission.id ? updated : entry),
        journal: [...state.journal, { at: state.minute, session: state.session, place: currentLocation(state)?.name,
          id: 'recoverPlunder', title: procedures.recoverPlunder.label, actor: hero, detail: plunderName }] }
    }
    case 'relicCustody': {
      const mission = activeMission(state)
      const { hero, key, action } = command
      if (mission?.kind !== 'forbiddenRelic' || mission.objectiveDone || !key || !state.party.includes(hero)) return
      const take = action === 'take'
      const room = take ? undefined : altarRoomAt(state)
      if (take ? pending?.id !== 'relicPickup' || mission.relic || state.current !== mission.issuer
        : action !== 'deposit' || pending?.id !== 'relicDeposit' || state.current !== mission.destination
          || mission.relic?.hero !== hero || mission.relic.key !== key || !room) return
      const updated: Mission = take ? { ...mission, relic: { hero, key } }
        : { ...mission, objectiveFound: true, objectiveDone: true, altarRoom: state.room ?? -1 }
      const locations = room ? recordAltar(state, { ...room, altar: true, depositedRelics: [...room.depositedRelics ?? [], key] }) : state.locations
      return { ...state, pending: undefined, locations, missions: state.missions.map(entry => entry.id === mission.id ? updated : entry),
        journal: [...state.journal, { at: state.minute, session: state.session, place: currentLocation(state)?.name,
          id: take ? 'relicPickup' : 'relicDeposit', title: procedures[take ? 'relicPickup' : 'relicDeposit'].label,
          actor: hero, detail: forbiddenRelicName }] }
    }
    case 'consecrateWeapons': {
      if (!templeAltarAt(state) || !command.weapons.length || command.weapons.length > 120
        || command.weapons.some(({ hero, weapon }) => !state.party.includes(hero) || !isConsecratableWeapon(weapon))) return
      const consecrations = { ...state.consecrations }
      let added = 0
      for (const { hero, weapon } of command.weapons) {
        const known = Object.hasOwn(consecrations, hero) ? consecrations[hero]! : []
        if (known.includes(weapon)) continue
        consecrations[hero] = [...known, weapon]
        added++
      }
      if (!added) return
      const room = altarRoomAt(state)!
      const knownAltar = room.altar || specialRoom(state.current!, room.face, room.path?.passage).altar
      return { ...state, locations: knownAltar ? state.locations : recordAltar(state, { ...room, altar: true }), consecrations, journal: [...state.journal, {
        at: state.minute, session: state.session, place: currentLocation(state)?.name,
        title: text('Armas consagradas', 'Weapons consecrated'),
        detail: text(added + ' arma(s) consagrada(s). Cada arma recebe +1 de dano contra mortos-vivos.',
          added + ' weapon(s) consecrated. Each weapon deals +1 damage against Undead.'),
      }] }
    }
    case 'openDungeonPassage': {
      const current = currentLocation(state)
      const dungeon = current?.dungeon
      const passage = dungeonPassages(state).find(item => item.index === command.passage && !item.open)
      if (!current || !dungeon?.special || state.pending || !passage || !command.note.trim() || command.note.length > 1000) return
      const minute = state.minute + sceneMinutes
      return { ...state, minute, locations: updateLocation(state, { ...current, dungeon: openDungeonPath(dungeon, state.room, passage.index) }),
        journal: [...state.journal, { at: minute, session: state.session, elapsed: sceneMinutes, place: current.name,
          title: text('Passagem aberta', 'Passage opened'), detail: text('O acesso ficou livre na planta.', 'The route is now open on the floor plan.'), note: command.note }] }
    }
    case 'begin': {
      if (!isBeginValid(state, command)) return
      const dungeon = currentLocation(state)?.dungeon
      let survey: SpecialSurvey | undefined
      const ordinary = ordinaryDungeonType(state.current)
      const overviewTable = ordinary === 'ruin' ? 'T33' as const : ordinary === 'palace' ? 'T32' as const
        : ordinary === 'temple' ? 'T34' as const : ordinary === 'sewer' ? 'T35' as const : undefined
      if (command.id === 'enter' && dungeon?.special) survey = { known: -1,
        ...(ordinary && ordinary !== 'sewer' && dungeon.entranceRoom?.cleared && { repopulate: true as const, ...(overviewTable && { overviewTable }) }) }
      else if (command.id === 'enter' && !dungeon && command.sourceWorld && (icemarkChamber(state.current) || ordinary))
        survey = { entrance: true, members: command.companySize, ...(overviewTable && { overviewTable }) }
      else if (command.id === 'explore' && dungeon?.special) {
        const passage = dungeonPassages(state).find(item => item.index === passageIndex(command.target))
        survey = { known: passage?.room, members: command.companySize, secretRoom: passage?.index === secretPassage ? true : undefined }
      } else if (command.id === 'leave' && dungeon?.special && state.room !== undefined) {
        survey = { known: dungeon.rooms[state.room]!.path?.parent ?? -1 }
      }
      const mission = activeMission(state)
      const plague = sewerPlagueAt(state)
      if (survey && plague) survey = { ...survey, plague: plague.id, members: command.companySize }
      const foe = command.id === 'event' && command.target !== 'encounter' ? investigationFoe(state, mission) : undefined
      const visited = survey?.known === -1 ? dungeon?.entranceRoom : survey?.known === undefined ? undefined : dungeon?.rooms[survey.known]
      const waiting = visited?.heldRoster && awaitingChamberContract(state, currentLocation(state)!, survey?.known)
      const threat = command.id === 'tunnelTravel' ? tunnelThreatAhead(state) : undefined
      const known = threat ?? (survey ? waiting ? undefined : heldRoomEncounter(visited, survey)
        : command.id === 'explore' && dungeon ? dungeon.rooms[roomIndex(dungeon)]
          : command.id === 'dungeonContractBattle' && isDungeonMission(mission) ? mission.hideout
          : command.id === 'fugitiveBattle' && mission?.kind === 'fugitive' ? mission.fight
          : command.id === 'caravanBattle' && mission?.kind === 'caravan' ? mission.fight
          : command.id === 'redDragonBattle' && mission?.kind === 'redDragons' ? mission.fight
          : command.id === 'artifactBattle' ? state.artifactBattles?.[state.current!] : isContractBattle(command.id) && (mission?.kind === 'recovery' || mission?.kind === 'purge' || mission?.kind === 'infestation' || mission?.kind === 'justice' || mission?.kind === 'iceTrolls' || mission?.kind === 'wolves' || mission?.kind === 'corruptedBeasts' || mission?.kind === 'frostcrown' || mission?.kind === 'stones' || mission?.kind === 'graveyard' || mission?.kind === 'cursedSite' || mission?.kind === 'mountainBounty' || mission?.kind === 'fallenWarrior' || mission?.kind === 'ulrokRescue' || mission?.kind === 'iceMawAttack' || mission?.kind === 'rimehornHunt') ? mission.hideout : foe?.held)
      const revealed = (command.id === 'purgeBattle' && mission?.kind === 'purge' || command.id === 'infestationBattle' && mission?.kind === 'infestation' || command.id === 'corruptedBattle' && mission?.kind === 'corruptedBeasts') ? mission.foe : undefined
      const mediator = command.id === 'mediationOpening' && mission?.kind === 'mediation' ? mission.mediator : undefined
      const started: SoloState = { ...state, pending: { id: command.id, tunnelThreat: threat?.id,
        opposition: threat?.moraleChecks?.length ? { passes: 0, checked: threat.moraleChecks, log: [] } : undefined,
        face: revealed ?? foe?.face, ...(mediator && { faces: mediator }), target: command.target, speed: command.speed, navigator: command.navigator,
        pace: command.pace, difficult: command.difficult, guided: command.guided, trackWeather: command.trackWeather, route: command.route,
        sourceWorld: command.sourceWorld, contractHunt: command.contractHunt, escortContract: command.escortContract, guardhouseVersion: command.guardhouseVersion, companySize: command.companySize, survey,
        guardhouseNumber: command.id === 'guardhouse' && command.sourceWorld ? restoredContract(state, contractVersion(command)) : undefined, managedJourney: command.managedJourney, habitat: command.habitat,
        geographicRetreat: command.geographicRetreat, dungeonBacktrack: command.dungeonBacktrack, patrolMarch: command.patrolMarch,
        pickpocketing: command.id === 'pickpocket' ? { attempts: [] } : undefined,
        dragonCount: command.id === 'dragonBattle' ? dragonBattleAt(state)?.troops ?? blackDragons(state.party.length) : undefined,
        tactical: known?.tactical && resumeTacticalBoard(known.tactical, known.tacticalParty ?? [], state.party),
        movement: resumeMovement(known?.movement, known?.tacticalParty ?? [], state.party),
        chamberRolls: known?.chamberRolls ?? (!known && command.id === 'artifactBattle' && command.sourceWorld ? [] : undefined),
        distance: known?.distance, reaction: known?.reaction, mawRolls: known?.mawRolls, warband: known?.warband } }
      const recurring = findIceguard(state.frontierGuard)
      if (!recurring || state.namedIceguards?.[recurring.id]?.defeatedAt) return started
      const posted = command.id === 'borderBattle' && activeMission(state)?.kind === 'border'
        && state.frontierSurvivors?.site === state.current && state.frontierSurvivors?.roster.some(group => group.name[0] === recurring.name)
      return posted || needsNamedIceguard(started) ? recordNamedEncounter(started, recurring) : started
    }
    case 'namedIceguard': {
      if (!needsNamedIceguard(state)) return
      const enemy = iceguardOn(command.face)
      if (!enemy) return
      if (!state.namedIceguards?.[enemy.id]?.defeatedAt) return recordNamedEncounter(state, enemy, command.face)
      return { ...state, journal: [...state.journal, { at: state.minute, session: state.session, place: currentLocation(state)?.name,
        title: text('Inimigo nomeado já derrotado', 'Named enemy already defeated'), detail: text(enemy.name, enemy.name),
        id: 'borderBattle', face: command.face }] }
    }
    case 'roll':
    case 'rollPool': {
      const faces = command.type === 'roll' ? [command.face] : command.faces
      if (pending?.id === 'woodcut') {
        const dice = woodDice(state)
        if (!dice || faces.length !== dice.count || faces.some(face => !Number.isInteger(face) || face < 1 || face > dice.sides)) return
        if (dice.kind === 'type') return { ...state, pending: { ...pending, faces } }
        if (dice.kind === 'trouble') return { ...state, pending: { ...pending, face: faces[0] } }
        return { ...state, pending: { ...pending, wood: { ...pending.wood!, [dice.kind]: faces[0] } } }
      }
      if (pending && isTunnelProcedure(pending.id)) {
        const dice = tunnelDice(state, pending)
        if (!dice || faces.length !== dice.count || faces.some(face => !Number.isInteger(face) || face < 1 || face > dice.sides)) return
        if (dice.kind === 'event') return { ...state, pending: { ...pending, faces } }
        if (dice.kind === 'advance' || dice.kind === 'camp') return { ...state, pending: { ...pending, face: faces[0] } }
        if (dice.kind === 'detail') return { ...state, pending: { ...pending, tunnelRoll: faces[0] } }
        const group = currentWarband(state, pending)!
        if (group.remaining) return { ...state, pending: { ...pending, warband: { ...group.draw, followers: [...group.draw.followers, ...faces] } } }
        const { draw, namedWarbands } = chooseWarbandName(state, group.family, group.draw, faces[0]!)
        return { ...state, namedWarbands, pending: { ...pending, warband: draw } }
      }
      const composingMaws = pending?.id === 'iceMawBattle' || pending?.id === 'purgeBattle' && (pending.face ?? 0) >= 5
      const composingWarband = (pending && isFieldWarbandBattle(pending.id)) || pending?.id === 'fugitiveBattle' || pending?.id === 'caravanBattle' || pending?.id === 'wagonBattle' && !wagonWolfPack(state, pending) || pending?.id === 'dungeonContractBattle' || pending?.id === 'justiceBattle' || pending?.id === 'iceTrollBattle' || pending?.id === 'stonesBattle' || pending?.id === 'graveyardBattle' || pending?.id === 'infestationBattle' && pending.face !== undefined
      if (!pending || pending.face && !composingMaws && !composingWarband && pending.id !== 'cursedOffer' && pending.id !== 'corruptedBattle' || pending.faces || command.type === 'rollPool' && (faces.length < 2 || faces.length > 120)
        || faces.some(face => !Number.isInteger(face) || face < 1 || face > procedureDieSides(state, pending))) return
      const required = procedureDice(state, pending)
      if (pending.id === 'surveySettlement') {
        const settlementRolls = [...(pending.settlementRolls ?? []), ...faces]
        if (!required || faces.length < required
          || faces.length > required && !settlementLayout(currentLocation(state)!, settlementRolls.slice(0, -1)).remaining) return
        return { ...state, pending: { ...pending, settlementRolls } }
      }
      if (faces.length !== required) return
      if (pending.id === 'mediationOpening') {
        const mission = activeMission(state)
        if (mission?.kind !== 'mediation' || mission.mediator) return
        const mediator: [number, number] = [faces[0]!, faces[1]!]
        const missions = state.missions.map(entry => entry.id === mission.id ? { ...mission, mediator } : entry)
        return { ...state, missions, pending: { ...pending, faces: mediator } }
      }
      if (pending.id === 'cursedOffer') {
        if (!pending.face) return { ...state, pending: { ...pending, face: faces[0] } }
        const site = cursedSite(state.current, faces)
        const valid = site && !(pending.face === 1 && locationFor(state, site)?.destroyedMonolith)
        return { ...state, pending: { ...pending, cursedRoute: faces, faces: valid ? faces : undefined } }
      }
      if (pending.id === 'corruptedOffer' && !corruptedGround(state.current, faces)) return
      if (pending.id === 'caravanOffer' && !caravanSite(state.current, faces[0]!, faces[1]!, faces[2]!)) return
      if (composingMaws) return { ...state, pending: { ...pending, mawRolls: [...(pending.mawRolls ?? []), ...faces] } }
      if (pending.id === 'wolfBattle' || pending.id === 'corruptedBattle' && pending.face !== undefined || wagonWolfPack(state, pending)) return { ...state, pending: { ...pending, warband: { followers: [...(pending.warband?.followers ?? []), ...faces] } } }
      if (composingWarband) {
        const group = currentWarband(state, pending)!
        if (group.remaining && !(requiresNamedLeader(pending.id) && group.needsName)) return { ...state, pending: { ...pending, warband: { ...group.draw, followers: [...group.draw.followers, ...faces] } } }
        if (!group.needsName) return
        const { draw, namedWarbands } = chooseWarbandName(state, group.family, group.draw, faces[0]!)
        return { ...state, namedWarbands, pending: { ...pending, warband: draw } }
      }
      if (directedOffer(pending.id)) {
        const face = faces[0]!
        const destination = expeditionDestination(state.current, face, directionDistance(pending.id))
        return { ...state, pending: { ...pending, expeditionRolls: [...(pending.expeditionRolls ?? []), face],
          face: 'site' in destination ? face : undefined } }
      }
      if (pending.survey) {
        const step = dungeonRoll(state, pending)
        if (!step) return
        const current = pending.survey
        const family = dungeonSurveyFamily(state, currentLocation(state)!, current)
        if (family && family !== 'brigand' && step.key === 'defenders') {
          const warband = { ...current.warband, family, ...(family === 'troll' && { nameSides: 10 as const }), followers: [...(current.warband?.followers ?? []), ...faces] }
          return { ...state, pending: { ...pending, survey: { ...current, warband } } }
        }
        if (family && family !== 'wolf' && family !== 'nightleech' && family !== 'brigand' && step.key === 'warbandName' && current.warband) {
          if (family === 'iceguard') {
            const person = namedWarbandEnemy(family, faces[0]!)!
            const iceguard = findIceguard(person.id)!
            const names = [...(current.warband.names ?? []), faces[0]!]
            const canAppear = state.namedIceguards?.[iceguard.id]?.defeatedAt === undefined
            const next = canAppear ? recordNamedEncounter(state, iceguard, faces[0]) : state
            return { ...next, pending: { ...pending, survey: { ...current, warband: { ...current.warband, family, names,
              namedId: canAppear ? person.id : undefined } } } }
          }
          const { draw, namedWarbands } = chooseWarbandName(state, family, current.warband, faces[0]!)
          return { ...state, namedWarbands, pending: { ...pending, survey: { ...current, warband: { ...draw, family } } } }
        }
        const result = step.key === 'defenders' ? [...(current.defenders ?? []), ...faces]
          : step.key === 'overview' || step.key === 'face' || step.key === 'count' || step.key === 'sewerEncounter' || step.key === 'eventCheck' ? faces[0] : faces
        return { ...state, pending: { ...pending, survey: { ...current, [step.key]: result } } }
      }
      if (pending.chamberRolls) return { ...state, pending: { ...pending, chamberRolls: [...pending.chamberRolls, ...faces] } }
      return { ...state, pending: { ...pending, ...(command.type === 'roll' ? { face: command.face } : { faces }) } }
    }
    case 'combatTerrain': {
      const board = pending?.tactical
      if (!board || pending.attack || pending.spellCast || pending.opposition?.turn?.incoming) return
      const movement = combatTerrain(board, pending.movement, command.point, command.terrain)
      if (movement) return { ...state, pending: { ...pending, movement } }
      return
    }
    case 'combatMove':
    case 'combatRush': {
      const board = pending?.tactical
      if (!board || pending.attack || pending.spellCast || pending.opposition?.turn || pending.opposition?.routed || swiftTurnDue(board, pending.opposition) ||
        (!command.step.token && (!state.party[command.step.actor - 1] || shakenInForest(state, state.party[command.step.actor - 1]!)))) return
      const moved = combatStep(board, pending.movement, command.step)
      if (moved) return { ...state, pending: { ...pending, tactical: moved.board, movement: moved.movement, resolution: undefined } }
      return
    }
    case 'combatDisplace': {
      const board = pending?.tactical
      if (!board || pending.attack || pending.spellCast || command.move.round !== board.time.round) return
      const { token, from, to } = command.move
      const old = board.tokens.find(marker => marker.id === token)
      if (!old || old.x !== from.x || old.y !== from.y) return
      const tactical = moveGmToken(board, token, to.x, to.y)
      if (tactical !== board) return { ...state, pending: { ...pending, tactical, resolution: undefined } }
      return
    }
    case 'tactical': {
      if (command.board.enemies.some(enemy => enemy.profileId === 'rimehorn' && enemy.conditions.some(id => id === 'prone' || id === 'dazed'))) return
      const encounter = prompt(state)?.encounter
      const guest = ulrokHunterSetup(state)
      const opposing = guest ? command.board.enemies.filter(enemy => enemy.kind !== 'npc') : command.board.enemies
      if (guest) {
        const protectedNpc = command.board.enemies.filter(enemy => enemy.namedId === guest.namedId)
        const captive = protectedNpc[0]
        if (protectedNpc.length !== 1 || captive?.kind !== 'npc' || captive.profileId !== guest.profileId
          || !pending?.tactical && (command.board.enemies.length !== opposing.length + 1
            || captive.hp !== (guest.hp ?? captive.maxHp))) return
      }
      if (pending && !pending.tactical && encounter?.roster) {
        const named = findIceguard(pending.named)
        const returned = state.frontierSurvivors?.site === state.current
        if (named && !command.board.enemies.some(enemy => enemy.profileId === named.profile && enemy.name === named.name
          && (returned || enemy.id === 6))) return
        if (!matchesRoster(opposing, encounter.roster) || encounter.roster.some(group => group.namedId
          && !command.board.enemies.some(enemy => enemy.namedId === group.namedId && enemy.profileId === group.profile))
          || encounter.roster.some(group => command.board.enemies.some(enemy => enemy.profileId === group.profile
            && (group.armor !== undefined && enemy.armor !== group.armor
              || group.morale !== undefined && enemy.morale !== group.morale)))) return
      }
      if (pending?.id === 'hunt' && encounter && (command.board.enemies.length !== 1
        || command.board.enemies[0]?.profileId !== encounter.profile)) return
      if (pending?.movement?.round === command.board.time.round && command.board.heroIds.some(actor =>
        movementSpentAction(command.board, pending.movement, actor) && !command.board.acted?.heroIds.includes(actor))) return
      if (pending?.attack || pending?.spellCast || pending?.dragonSpoils || pending?.harvest || !pending || !encounter || command.board.id !== 1 || command.board.time.round < 1
        || command.board.heroIds.length !== state.party.length
        || command.board.heroIds.some((id, index) => id !== index + 1)) return
      return { ...state, pending: { ...pending, tactical: command.board, health: command.health, opposition: command.opposition, resolution: undefined } }
    }
    case 'spellCheck': {
      const board = pending?.tactical
      const { cast } = command
      const actor = state.party[cast.plan.actor - 1]
      if (!board || !actor || pending.spellCast || pending.attack || pending.recruit || pending.harvest || pending.dragonSpoils
        || !canTakeHeroAction(board, pending.opposition, cast.plan.actor) || fugitiveSurrenderReady(state)
        || shakenInForest(state, actor) || !isTacticalCast(cast) || cast.d20.length > 1 || !board.heroIds.includes(cast.plan.actor)
        || (pending.attacks?.length ?? 0) >= 1000 || !validCastTargets(board, cast.plan)) return
      return { ...state, pending: { ...pending, spellCast: cast, resolution: undefined } }
    }
    case 'spellReroll': {
      const cast = pending?.spellCast
      if (!pending || !cast || cast.key !== command.key || cast.rolled || !cast.d20.length || cast.d20.length >= 20
        || !Number.isInteger(command.face) || command.face < 1 || command.face > 20 || castLuckSpent(cast) >= cast.plan.luck) return
      return { ...state, pending: { ...pending, spellCast: { ...cast, d20: [...cast.d20, command.face] } } }
    }
    case 'spellDamage': {
      const cast = pending?.spellCast
      if (!pending || !cast || cast.key !== command.key || cast.rolled || !isCastDamage(command.damage) || !validCastDamage(cast, command.damage)) return
      return { ...state, pending: { ...pending, spellCast: { ...cast, rolled: command.damage } } }
    }
    case 'spellApply': {
      const cast = pending?.spellCast
      const board = pending?.tactical
      if (!pending || !cast || !board || cast.key !== command.key || castRequiresReview(cast) && !cast.rolled) return
      const tactical = applyCastToBoard(board, cast, pending.opposition?.turn?.reaction !== cast.plan.actor)
      const health = tactical.enemies.flatMap(enemy => {
        const before = board.enemies.find(original => original.id === enemy.id)?.hp ?? enemy.hp
        return before !== enemy.hp ? [{ name: enemy.name, round: board.time.round, before, after: enemy.hp }] : []
      })
      return { ...state, pending: { ...pending, tactical, health: health.length ? [...pending.health ?? [], ...health] : pending.health,
        spellCast: undefined, opposition: finishCriticalAction(pending.opposition, cast.plan.actor),
        attacks: [...pending.attacks ?? [], castSummary(cast, board, tactical)] } }
    }
    case 'attackCheck': {
      const board = pending?.tactical
      const { attack } = command
      if (!pending || !board || pending.recruit || pending.harvest || pending.dragonSpoils || pending.attack || pending.spellCast
        || !canTakeHeroAction(board, pending.opposition, attack.plan.actor) || !isAttackCheck(attack)
        || fugitiveSurrenderReady(state)
        || shakenInForest(state, state.party[attack.plan.actor - 1] ?? '')
        || !board.heroIds.includes(attack.plan.actor)
        || !board.enemies.some(enemy => enemy.id === attack.plan.target && enemy.hp > 0 && enemy.armor === attack.plan.armor)
        || attack.plan.consecrated && (!consecratedWeaponsFor(state, state.party[attack.plan.actor - 1] ?? '').includes(attack.plan.weapon)
          || !undeadTarget(board, attack.plan.target))
        || pending.attacks && pending.attacks.length >= 1000) return
      return { ...state, pending: { ...pending, attack, resolution: undefined } }
    }
    case 'attackReroll': {
      const attack = pending?.attack
      if (!pending || !attack || attack.key !== command.key || attack.damage || attack.d20.length >= 20
        || !Number.isInteger(command.face) || command.face < 1 || command.face > 20 || luckSpent(attack) >= attack.plan.luck) return
      return { ...state, pending: { ...pending, attack: { ...attack, d20: [...attack.d20, command.face], rerolls: (attack.rerolls ?? 0) + 1 } } }
    }
    case 'attackDamage': {
      const attack = pending?.attack
      if (!pending || !attack || attack.key !== command.key || attack.damage || !validAttackDamage(attack, command.damage)) return
      return { ...state, pending: { ...pending, attack: { ...attack, damage: command.damage } } }
    }
    case 'attackApply': {
      const attack = pending?.attack
      const board = pending?.tactical
      if (!pending || !attack || !board || attack.key !== command.key || attackHits(attack) && !attack.damage) return
      const enemy = board.enemies.find(enemy => enemy.id === attack.plan.target)!
      const nativeTrolls = usesNativeTrollCombat(state)
      const spendsAction = command.acted && pending.opposition?.turn?.reaction !== attack.plan.actor
      const damaged = applyAttackToBoard(board, attack, spendsAction, command.zombie, nativeTrolls)
      const dice = command.relentless
      if (dice && (!dice.length || dice.length !== relentlessDice(board, damaged, pending.opposition, enemy.id, state.minute)
        || dice.some(face => !Number.isInteger(face) || face < 1 || face > 4))) return
      const survived = dice && recordRelentless(damaged, pending.opposition, enemy.id, state.minute, dice)
      const tactical = survived?.board ?? damaged
      const after = tactical.enemies.find(entry => entry.id === enemy.id)!.hp
      const health = after === enemy.hp ? pending.health : [...(pending.health ?? []), {
        name: enemy.name, round: board.time.round, before: enemy.hp, after,
      }]
      return { ...state, pending: { ...pending, tactical, health, attack: undefined,
        opposition: finishCriticalAction(survived?.opposition ?? pending.opposition, attack.plan.actor),
        attacks: [...(pending.attacks ?? []), attackSummary(attack, board, command.zombie, nativeTrolls)],
      } }
    }
    case 'encounterRoll':
      if (!pending || !prompt(state)?.encounter || pending[command.check]
        || command.faces.length !== (command.check === 'distance' ? 1 : 2)
        || command.faces.some(face => !Number.isInteger(face) || face < 1 || face > 6)) return
      return { ...state, pending: { ...pending, [command.check]: command.faces } }
    case 'dragonSpoils':
      if (pending?.id !== 'dragonBattle' || pending.dragonSpoils || pending.resolution?.ending !== 'victory'
        || !dragonsDefeated(pending) || command.draws.length !== fallenDragons(pending)) return
      return { ...state, pending: { ...pending, dragonSpoils: command.draws, dragonSpoilsPack: command.pack } }
    case 'dragonLoot':
      if (pending?.id !== 'dragonBattle' || !pending.dragonSpoils || pending.resolution?.ending !== 'victory'
        || command.hero !== undefined && !state.party.includes(command.hero)) return
      return { ...state, pending: { ...pending, dragonLoot: { hero: command.hero } } }
    case 'recruitSearch': {
      if (!pending || pending.recruit || !hasRoomForRecruit(state) || pending.id !== 'recruit' && !willingContact(state)
        || state.journal.some(entry => entry.recruit?.id === command.draw.id)) return
      const paid = pending.id === 'recruit'
      const recruit = { ...command.draw, silver: paid ? recruitFee(state.reputation) : 0 }
      const minute = state.minute + (paid ? shiftMinutes : 0)
      return { ...state, minute, pending: { ...pending, recruit, resolution: undefined }, journal: !paid ? state.journal : [...state.journal, {
        title: text('Busca na taverna', 'Tavern search'), at: minute, session: state.session, elapsed: shiftMinutes, id: 'recruit',
        place: currentLocation(state)?.name, detail: text('Candidato encontrado · ' + recruitName(recruit), 'Candidate found · ' + recruitName(recruit)),
        recruit,
      }] }
    }
    case 'recruitAccept':
    case 'recruitDecline': {
      const offer = pending?.recruit
      if (!offer || offer.id !== command.offer) return
      const accepted = command.type === 'recruitAccept'
      if (accepted && (!hasRoomForRecruit(state) || state.party.includes(command.hero))) return
      const time = pending.id === 'contact' ? sceneMinutes : 0
      const minute = state.minute + time
      const name = recruitName(offer)
      const detail = offer.silver && accepted ? text(name + ' · ' + offer.silver + ' pratas', name + ' · ' + offer.silver + ' silver') : text(name, name)
      return { ...state, minute, pending: undefined, party: accepted ? [...state.party, command.hero] : state.party,
        journal: [...state.journal, { at: minute, session: state.session, elapsed: time, place: currentLocation(state)?.name,
          id: pending.id, title: accepted ? text('Integrante entrou na companhia', 'New company member') : text('Proposta de companhia recusada', 'Recruit declined'),
          detail, recruit: offer, faces: pending.id === 'contact' ? pending.faces : undefined,
        }] }
    }
    case 'huntLeave':
      if (pending?.id !== 'hunt' || !pending.check || pending.tactical) return
      return { ...state, pending: undefined, journal: [...state.journal, { at: state.minute, session: state.session,
        title: text('Caçada encerrada', 'Hunt ended'), id: 'hunt', place: currentLocation(state)?.name,
        detail: text('A companhia deixou a caça seguir.', 'The company let the game go.'),
        percentile: pending.faces && rollPercentile(pending.faces),
      }] }
    case 'huntSelect':
      if (pending?.id !== 'hunt' || pending.check?.d20 !== 20 || !pending.habitat || pending.game || !gameIn(pending.habitat).includes(command.game)) return
      return { ...state, pending: { ...pending, game: command.game } }
    case 'huntHarvest':
      if (pending?.id !== 'hunt' || !huntGame(pending) || pending.harvest || pending.resolution?.ending !== 'victory'
        || !state.party.includes(command.harvest.hero)) return
      const { quantity, kind } = command.harvest
      if (kind === 'meat' ? !pending.contractHunt || activeMission(state)?.kind !== 'provisions'
        || quantity === undefined || !Number.isInteger(quantity) || quantity <= 0 || quantity > harvestYield(huntGame(pending)!, kind)
        : quantity !== undefined) return
      return { ...state, pending: { ...pending, harvest: command.harvest } }
    case 'bleedingApply': {
      const due = state.bleedingDue?.[0]
      if (!due || due.key !== command.key || !Number.isInteger(command.hpLost) || command.hpLost < 0 || command.hpLost > due.damage) return
      const history = state.urbanHistory?.[due.hero]
      const remainder = state.bleedingDue!.slice(1)
      return { ...state,
        urbanHistory: command.fallen && history ? { ...state.urbanHistory, [due.hero]: { ...history, wounds: undefined } } : state.urbanHistory,
        bleedingDue: command.fallen ? remainder.filter(entry => entry.hero !== due.hero) : remainder,
        journal: [...state.journal, { at: due.at, session: state.session, actor: due.hero,
          title: text('Sangramento', 'Bleeding'), detail: text('PV perdidos · ' + command.hpLost, 'HP lost · ' + command.hpLost),
          effectKey: due.key }].sort((a, b) => a.at - b.at) }
    }
    case 'herbSurvey': {
      if (pending?.id !== 'herbOffer' || pending.target || !Number.isInteger(command.face)) return
      const rolls = pending.expeditionRolls ?? []
      if (rolls.length >= 120 || command.face < 1 || command.face > (rolls.length ? 6 : 10)) return
      const site = rolls.length ? herbDestination(state.current, rolls[0]!, command.face) : undefined
      return { ...state, pending: { ...pending, expeditionRolls: [...rolls, command.face], target: site } }
    }
    case 'redSearch': {
      if (pending?.id !== 'travel' || pending.redSearch || pending.journeyReview) return
      const path = redSearchPath(state)
      const { faces } = command
      if (!faces.length || faces.length > path.length || faces.some(face => !Number.isInteger(face) || face < 1 || face > 10)) return
      const hit = faces.findIndex(face => face <= 3)
      if (hit < 0 ? faces.length !== path.length : hit !== faces.length - 1) return
      return { ...state, pending: { ...pending, redSearch: faces.map((face, index) => ({ site: path[index]!, face })) } }
    }
    case 'missingEscort':
      if (pending?.id !== 'missingReport' || !pending.face || pending.face < 4 || pending.missingEscort !== undefined || !state.party.length) return
      return { ...state, pending: { ...pending, missingEscort: command.escort } }
    case 'fugitiveRelocate': {
      if (!pending || pending.target || pending.luckReroll || !icemarkAdjacent(state.current).includes(command.site)) return
      const failedSearch = pending.id === 'fugitiveSearch' && pending.face && pending.face <= 3 && pending.check && checkPassed(pending.check) === false
      if (!failedSearch && !fugitiveGangFled(state)) return
      return { ...state, pending: { ...pending, target: command.site } }
    }
    case 'redDirection': {
      const mission = activeMission(state)
      const { direction, distance } = command
      const rolls = pending?.expeditionRolls ?? []
      if (pending?.id !== 'redDragonTrail' || mission?.kind !== 'redDragons' || !mission.clue || pending.target
        || ![direction, distance].every(value => Number.isInteger(value) && value >= 1 && value <= 6)) return
      const lead = leadFromTrail(mission.clue, direction, distance)
      return { ...state, pending: { ...pending, target: 'site' in lead ? lead.site : undefined, expeditionRolls: [...rolls, direction, distance] } }
    }
    case 'forageSickle': {
      const mission = activeMission(state)
      if (pending || state.travel || state.inside || state.tunnel || mission?.kind !== 'ale' || mission.objectiveDone
        || !state.party.includes(command.hero) || !friendlySettlement(currentLocation(state)) || state.detentions?.[command.hero]
        || state.journal.some(entry => entry.effectKey === command.key)) return
      return { ...state, journal: [...state.journal, { at: state.minute, session: state.session, actor: command.hero, effectKey: command.key,
        title: text('Foice de coleta comprada', 'Foraging sickle purchased'), detail: text('20 pratas', '20 silver') }] }
    }
    case 'woodAxe': {
      const mission = activeMission(state)
      if (pending || state.travel || state.inside || state.tunnel || mission?.kind !== 'wood'
        || mission.issuer !== state.current || !state.party.includes(command.hero)
        || state.journal.some(entry => entry.effectKey === command.key)) return
      return { ...state, journal: [...state.journal, { at: state.minute, session: state.session, actor: command.hero, effectKey: command.key,
        title: text('Machado de lenhador comprado', 'Lumber Axe purchased'), detail: text('20 pratas', '20 silver') }] }
    }
    case 'woodCheck': {
      const { assistants, roll } = command
      if (pending?.id !== 'woodcut' || pending.check || roll.kind !== 'woodcutting' || !isCheckRoll(roll)
        || !state.party.includes(roll.actor!) || new Set(assistants).size !== assistants.length
        || assistants.some(hero => hero === roll.actor || !state.party.includes(hero))) return
      return { ...state, pending: { ...pending, check: roll, wood: { assistants } } }
    }
    case 'woodSave': {
      const { roll } = command
      if (pending?.id !== 'woodcut' || !pending.wood || roll.kind !== 'woodTrouble' || !isCheckRoll(roll) || roll.actor !== nextWoodSave(state)) return
      return { ...state, pending: { ...pending, wood: { ...pending.wood, saves: [...pending.wood.saves ?? [], roll] } } }
    }
    case 'woodReview': {
      if (!pending?.wood || !woodCanReview(state)
        || state.journal.some(entry => entry.effectKey === command.key)
        || !Number.isInteger(command.dust) || command.dust < 0 || command.dust >= Math.max(1, dustAt(pending.faces).length)) return
      return { ...state, pending: { ...pending, wood: { ...pending.wood, key: command.key, dust: command.dust } } }
    }
    case 'forageHerb': {
      if (pending?.id !== 'forage' || pending.target !== 'herbs' || !pending.check || !checkPassed(pending.check)
        || pending.faces || command.faces.length !== 2 || command.faces.some(face => !Number.isInteger(face) || face < 1 || face > 10)) return
      const result = rollPercentile(command.faces)
      const valid = herbAtRoll(result, state.minute)
      return { ...state, pending: { ...pending, faces: valid ? command.faces : undefined,
        expeditionRolls: valid ? pending.expeditionRolls : [...pending.expeditionRolls ?? [], result] } }
    }
    case 'forageTrouble':
      if (pending?.id !== 'forage' || pending.target !== 'herbs' || !pending.check || checkPassed(pending.check) || pending.face !== undefined
        || !Number.isInteger(command.face) || command.face < 1 || command.face > 10) return
      return { ...state, pending: { ...pending, face: command.face } }
    case 'sewerChoice': {
      const survey = pending?.survey
      const decision = sewerDecision(state)
      if (!pending || !survey || !decision || pending.check) return
      const { choice, payer, key, kin } = command
      if (choice === 'paid') {
        if (decision !== 'toll' || !payer || !state.party.includes(payer) || !key || kin) return
        return { ...state, pending: { ...pending, survey: { ...survey, sewerChoice: choice } },
          journal: [...state.journal, { at: state.minute, session: state.session, id: pending.id, place: currentLocation(state)?.name,
            title: text('Pedágio nos esgotos', 'Sewer toll'), detail: text(sewerTollSilver + ' pratas', sewerTollSilver + ' silver') }] }
      }
      if (payer || key || choice === 'withdraw' && decision !== 'toll' || survey.sewerEncounter === 9 && !isSewerKin(kin)) return
      return { ...state, pending: { ...pending, survey: { ...survey, sewerChoice: choice, sewerKin: kin } } }
    }
    case 'tunnelChoice': {
      const event = tunnelEventAt(state)
      if (pending?.id !== 'tunnelTravel' || !event?.toll || pending.tunnelChoice) return
      if (!command.payer) return { ...state, pending: { ...pending, tunnelChoice: 'declined' } }
      if (!command.key || !state.party.includes(command.payer) || state.journal.some(entry => entry.effectKey === command.key)) return
      return { ...state, pending: { ...pending, tunnelChoice: 'paid' }, journal: [...state.journal, {
        at: state.minute, session: state.session, actor: command.payer, effectKey: command.key,
        title: text('Pagamento no túnel', 'Tunnel payment'), detail: text(event.toll + ' pratas', event.toll + ' silver'),
      }] }
    }
    case 'forageNote':
      if (pending?.id !== 'forage' || pending.target !== 'herbs' || !pending.face || pending.resolution
        || !command.note.trim() || command.note.length > 1000) return
      return { ...state, pending: { ...pending, resolution: { note: command.note.trim() } } }
    case 'forageYield': {
      const check = pending?.check
      if (pending?.id !== 'forage' || !check?.actor || !checkPassed(check) || pending.harvest
        || state.journal.some(entry => entry.effectKey === command.key)
        || !Number.isInteger(command.face) || command.face < 1 || command.face > 6
        || pending.target === 'herbs' && !foragedHerb(state)) return
      const dustOptions = pending.target === 'herbs' && forageMissionAt(state)?.kind === 'ale' ? dustAt(pending.faces) : []
      const dust = dustOptions.length ? command.dust ?? 0 : undefined
      if (command.dust !== undefined && (!Number.isInteger(command.dust) || command.dust < 0 || command.dust >= dustOptions.length)) return
      const quantity = command.face * (check.d20 === 20 ? 2 : 1) * (pending.target === 'materials' ? 5 : 1)
      return { ...state, pending: { ...pending, harvest: { key: command.key, hero: check.actor,
        kind: pending.target === 'rations' ? 'rations' : 'materials', quantity, face: command.face, dust } } }
    }
    case 'weatherRolls': {
      if (pending && pending.id !== 'countdown' || !command.faces.length || pending?.face !== undefined && pending.face !== command.faces[0]) return
      let next = { ...state, pending: undefined, journal: [...state.journal] } as SoloState
      for (const face of command.faces) {
        const roll = applyWeatherRoll(next, face)
        if (!roll) return
        next.weather = roll.weather
        next.journal.push({ at: roll.effect.next, session: state.session, place: locationFor(state, roll.effect.origin)?.name,
          id: 'countdown', title: procedures.countdown.label, face, countdown: roll.effect.sides, detail: roll.detail })
      }
      return next
    }
    case 'luckRoll': {
      const target = luckRollTarget(state, command.die, command.actor)
      if (!pending || !target || pending.luckReroll || !state.party.includes(target.hero)
        || !Number.isInteger(command.face) || command.face < 1 || command.face > target.sides
        || state.journal.some(entry => entry.effectKey === command.key)) return
      return { ...state, pending: { ...pending, luckReroll: { key: command.key, die: command.die, face: command.face, actor: command.actor } } }
    }
    case 'luckApply': {
      const roll = pending?.luckReroll
      if (!pending || !roll || roll.key !== command.key) return
      const target = luckRollTarget(state, roll.die, roll.actor)
      if (!target) return
      const replaceDie = (face: number, index: number) => index === roll.die ? roll.face : face
      const rerolledCheck = (check: CheckRoll): CheckRoll => roll.die === undefined ? { ...check, d20: roll.face }
        : { ...check, adjustment: Math.sign(check.adjustment) * roll.face }
      let result: Partial<Pending>
      if (roll.actor && pending.wood?.saves) {
        result = { wood: { ...pending.wood, saves: pending.wood.saves.map(save => save.actor === roll.actor ? rerolledCheck(save) : save) } }
      } else if (roll.actor && pending.hazard) {
        const saves = pending.hazard.saves.map(save => {
          if (save.actor !== roll.actor) return save
          if (!save.d20s) return { ...save, d20: roll.face }
          const d20s = save.d20s.map(replaceDie) as [number, number]
          return { ...save, d20s, d20: Math.max(...d20s) }
        })
        result = { hazard: { ...pending.hazard, saves } }
      } else if (pending.id === 'checkTravel') {
        result = { faces: pending.faces!.map(replaceDie) }
      } else {
        result = { check: rerolledCheck(pending.check!), resolution: undefined }
      }
      return { ...state, pending: { ...pending, ...result, luckReroll: undefined }, journal: [...state.journal, {
        at: state.minute, session: state.session, place: currentLocation(state)?.name, actor: target.hero, effectKey: roll.key,
        title: text('Sorte gasta para rerrolar', 'Luck spent to reroll'), detail: text('1 Sorte gasta.', '1 Luck spent.'),
        luckReroll: { sides: target.sides, before: target.before, after: roll.face },
      }] }
    }
    case 'pickpocketDraw': {
      if (!pending?.pickpocketing || !pending.check || pending.face || !Number.isInteger(command.face)
        || command.face < 1 || command.face > 6) return
      const sides = pickpocketQuantityDie(pending.check, command.face)
      if (sides ? command.quantity === undefined || !Number.isInteger(command.quantity) || command.quantity < 1 || command.quantity > sides
        : command.quantity !== undefined) return
      return { ...state, pending: { ...pending, face: command.face, pickpocketing: { ...pending.pickpocketing, quantity: command.quantity } } }
    }
    case 'pickpocketQuantity': {
      const attempt = currentPickpocketAttempt(state)
      if (!pending?.pickpocketing || !attempt || attempt.quantity !== undefined || pending.pickpocketing.review) return
      const sides = pickpocketQuantityDie(attempt.check, attempt.face)
      if (!sides || !Number.isInteger(command.face) || command.face < 1 || command.face > sides) return
      return { ...state, pending: { ...pending, pickpocketing: { ...pending.pickpocketing, quantity: command.face } } }
    }
    case 'pickpocketReview': {
      const attempt = currentPickpocketAttempt(state)
      const { review } = command
      if (!pending?.pickpocketing || !attempt || pending.pickpocketing.review
        || state.journal.some(entry => entry.effectKey === review.key)
        || !!pickpocketQuantityDie(attempt.check, attempt.face) !== (attempt.quantity !== undefined)
        || review.bribe && !arrestResult(attempt)
        || review.fatigue && (!pending.sourceWorld || attempt.face !== 4 || checkPassed(attempt.check))) return
      return { ...state, pending: { ...pending, pickpocketing: { ...pending.pickpocketing, review } } }
    }
    case 'pickpocketApply': {
      const attempt = currentPickpocketAttempt(state)
      const actor = pending?.target
      const site = state.current
      if (!pending?.pickpocketing || !attempt || !actor || !site || pending.pickpocketing.review?.key !== command.key) return
      const failed = !checkPassed(attempt.check)
      if (command.fallen && (!failed || attempt.face !== 2 && attempt.face !== 4)) return
      if (command.fatigue !== pending.pickpocketing.review.fatigue) return
      const lost = failed && attempt.face === 5 ? 3 : arrestResult(attempt) ? 5 : 0
      const held = arrestResult(attempt) && !attempt.bribe
      const end = state.minute + shiftMinutes
      const history = state.urbanHistory?.[actor] ?? {}
      const stoppedDay = failed && (attempt.face === 1 || attempt.face === 3) ? urbanDay(end) : history.stoppedDay
      const banned = failed && attempt.face === 5 ? [...(history.banned ?? []), site] : history.banned
      const wounds = !pending.sourceWorld && failed && attempt.face === 4 && !command.fallen
        ? history.wounds ?? { key: command.key, nextAt: morningAfter(end) } : history.wounds
      return { ...state, reputation: nextReputation(state, -lost),
        urbanHistory: { ...state.urbanHistory, [actor]: { stoppedDay, banned, wounds } },
        detentions: held ? { ...state.detentions, [actor]: { site, releaseAt: detentionRelease(end) } } : state.detentions,
        party: held ? state.party.filter(member => member !== actor) : state.party,
        navigator: held && state.navigator === actor ? undefined : state.navigator,
        pending: { ...pending, check: undefined, face: undefined,
          pickpocketing: { attempts: [...pending.pickpocketing.attempts, { ...attempt, fallen: command.fallen }] } },
        journal: [...state.journal, { at: state.minute, session: state.session, actor, place: currentLocation(state)?.name,
          id: 'pickpocket', effectKey: command.key, title: pickpocketLabel(attempt.check, attempt.face), face: attempt.face, check: attempt.check,
          detail: held ? text('Integrante detido até ' + calendar(detentionRelease(end), false) + '.',
            'Member detained until ' + calendar(detentionRelease(end), true) + '.')
            : attempt.bribe ? text(bribeSilver + ' pratas pagas no suborno.', bribeSilver + ' silver paid as a bribe.')
              : command.fatigue ? text('Dano rolado · d6 ' + attempt.quantity + ' · +1 Fadiga.', 'Damage rolled · d6 ' + attempt.quantity + ' · +1 Fatigue.')
                : attempt.quantity ? text('Resultado adicional ' + attempt.quantity + '.', 'Additional result ' + attempt.quantity + '.') : undefined,
          reminder: lost ? text('Reputação −' + lost + '.', 'Reputation −' + lost + '.') : undefined }] }
    }
    case 'checkRoll': {
      const roll = command.roll
      if (roll.kind === 'mediation' || pending?.id === 'mediationOpening' || pending?.id === 'mediationDispute') {
        const mission = activeMission(state)
        if (!pending || pending.check || roll.kind !== 'mediation' || !isCheckRoll(roll) || !roll.actor || !state.party.includes(roll.actor)
          || mission?.kind !== 'mediation') return
        const opening = pending.id === 'mediationOpening'
        const terms = pending.mediationTerms
        const skill = opening ? pending.faces?.[1] : mission.mediator?.[1]
        if (!skill || (!opening && (pending.id !== 'mediationDispute' || !terms || mission.opening?.actor !== roll.actor))
          || Math.sign(roll.adjustment) !== mediationModifier(skill, opening ? undefined : mission.opening, terms)) return
        return { ...state, pending: { ...pending, check: roll } }
      }
      if (pending?.id === 'fugitiveSearch' || roll.kind === 'fugitiveDetect') {
        if (pending?.id !== 'fugitiveSearch' || !pending.face || pending.face > 3 || pending.check || roll.kind !== 'fugitiveDetect'
          || !isCheckRoll(roll) || !roll.actor || !state.party.includes(roll.actor)) return
        return { ...state, pending: { ...pending, check: roll } }
      }
      if (roll.kind === 'woodcutting' || roll.kind === 'woodTrouble' || pending?.id === 'woodcut') return
      if (roll.kind === 'door') return
      if (isSecretTrap(pending?.survey?.secretEvent) && !pending?.hazard || roll.kind === 'disarm') {
        if (!pending || !isSecretTrap(pending.survey?.secretEvent) || pending.check || roll.kind !== 'disarm'
          || !isCheckRoll(roll) || !roll.actor || !state.party.includes(roll.actor) || !command.pressureKey
          || state.journal.some(entry => entry.effectKey === command.pressureKey || entry.effectKey === command.pressureKey + '-wear')) return
        return { ...state, pending: { ...pending, check: roll, dungeonTrap: { key: command.pressureKey } } }
      }
      if (pending?.id === 'lockpick' || roll.kind === 'lockpick') {
        if (!pending?.lockpick || pending.check || roll.kind !== 'lockpick' || !isCheckRoll(roll)
          || !roll.actor || !state.party.includes(roll.actor)) return
        return { ...state, pending: { ...pending, check: roll, lockpick: { ...pending.lockpick, spare: command.spareLockpick } } }
      }
      if (isDungeonRest(pending?.id) || roll.kind === 'dungeonRest') {
        if (!pending || !isDungeonRest(pending.id) || pending.check || roll.kind !== 'dungeonRest' || !isCheckRoll(roll)
          || !roll.actor || !state.party.includes(roll.actor) || !command.pressureKey
          || state.journal.some(entry => entry.effectKey === command.pressureKey + '-wear')) return
        return { ...state, pending: { ...pending, check: roll, restPressure: command.pressureKey } }
      }
      if (pending?.id === 'roomSearch' || roll.kind === 'roomSearch') {
        if (pending?.id !== 'roomSearch' || pending.check || roll.kind !== 'roomSearch' || !isCheckRoll(roll)
          || !roll.actor || !state.party.includes(roll.actor)) return
        return { ...state, pending: { ...pending, check: roll } }
      }
      if (pending?.hazard || roll.kind === 'hazard') {
        const hazard = pending?.hazard
        const actor = hazard && nextHazardActor(hazard)
        if (!hazard || !actor || roll.kind !== 'hazard' || !isCheckRoll(roll) || roll.actor !== actor.hero || roll.difficulty !== actor.reflex
          || !!roll.d20s !== !!actor.keepHighest || actor.ignoreHinder && roll.adjustment < 0) return
        return { ...state, pending: { ...pending!, hazard: { ...hazard, saves: [...hazard.saves, roll] } } }
      }
      if (roll.kind === 'sewerInfluence') {
        if (!pending?.survey || sewerDecision(state) !== 'influence' || pending.check || !isCheckRoll(roll)
          || !roll.actor || !state.party.includes(roll.actor)) return
        return { ...state, pending: { ...pending, check: roll, survey: { ...pending.survey, sewerKin: roll.kin } } }
      }
      if (roll.kind === 'childMedicine') return
      if (pending?.id === 'treatBleeding' || roll.kind === 'urbanMedicine') {
        if (pending?.treatment?.supply !== 'bandage' || pending.check || roll.kind !== 'urbanMedicine'
          || !isCheckRoll(roll) || roll.actor !== pending.treatment.healer) return
        return { ...state, pending: { ...pending, check: roll } }
      }
      if (pending?.id === 'pickpocket' || roll.kind === 'pickpocket') {
        const last = pending?.pickpocketing?.attempts.at(-1)
        if (!pending?.pickpocketing || pending.check || roll.kind !== 'pickpocket' || !isCheckRoll(roll) || roll.actor !== pending.target
          || pending.pickpocketing.attempts.length >= 3 || last && pickpocketEnds(last)) return
        return { ...state, pending: { ...pending, check: roll } }
      }
      if (pending?.id === 'herdCare' || roll.kind === 'herdCare') {
        if (pending?.id !== 'herdCare' || !dueHerdCare(state) || pending.check || roll.kind !== 'herdCare'
          || !isCheckRoll(roll) || !roll.actor || !state.party.includes(roll.actor)) return
        return { ...state, pending: { ...pending, check: roll } }
      }
      if (command.forageAssistants !== undefined && roll.kind !== 'foraging') return
      if (pending?.id === 'forage' || roll.kind === 'foraging') {
        if (pending?.id !== 'forage' || pending.check || roll.kind !== 'foraging' || !isCheckRoll(roll)
          || !roll.actor || !state.party.includes(roll.actor)) return
        const helpers = command.forageAssistants
        if (helpers && (pending.target !== 'herbs' || forageMissionAt(state)?.kind !== 'ale' || helpers.length === 0 || roll.adjustment <= 0
          || new Set(helpers).size !== helpers.length || helpers.some(hero => hero === roll.actor || !state.party.includes(hero)))) return
        return { ...state, pending: { ...pending, check: roll, ...(helpers && { forageAssistants: helpers }) } }
      }
      if (pending?.id === 'tunnelCamp' || roll.kind === 'tunnelCamp') {
        if (pending?.id !== 'tunnelCamp' || pending.check || roll.kind !== 'tunnelCamp' || !isCheckRoll(roll)
          || !roll.actor || !state.party.includes(roll.actor)) return
        return { ...state, pending: { ...pending, check: roll } }
      }
      if (pending?.id === 'hunt' || roll.kind === 'hunting') {
        if (pending?.id !== 'hunt' || pending.check || roll.kind !== 'hunting' || !isCheckRoll(roll)
          || !roll.actor || !state.party.includes(roll.actor)) return
        const pass = checkPassed(roll)
        const minute = state.minute + shiftMinutes
        return { ...state, minute, pending: pass ? { ...pending, check: roll } : undefined,
          journal: [...state.journal, { at: minute, session: state.session, elapsed: shiftMinutes, place: currentLocation(state)?.name,
            id: 'hunt', title: procedures.hunt.label, check: roll, detail: pass
              ? text('A companhia encontrou rastros da caça.', 'The company found signs of game.')
              : text('Uma Jornada de busca sem encontrar caça.', 'A Shift of searching found no game.') }] }
      }
      if (pending?.id === 'recruit' || pending?.recruit || pending?.id === 'borderBattle' || pending && isContractBattle(pending.id) || pending?.id === 'dungeonContractBattle' || pending?.id === 'dispatchAmbush' || pending?.id === 'artifactBattle' || pending?.id === 'dragonBattle') return
      if (!pending || pending.check || !isCheckRoll(roll) || needsRoll(state, pending) && !pending.face && !pending.faces
        || !procedureOutcome(state, pending) || dungeonClearanceCombat(state) && (pending.survey?.tension || roll.kind !== 'sneak')) return
      if (roll.kind === 'sneak' && (!roll.actor || !state.party.includes(roll.actor) || !prompt(state)?.encounter)) return
      if ((roll.kind === 'survival' || roll.kind === 'ulrokTracks') && (pending.id !== 'event' || pending.target === 'encounter'
        || state.travelCheck?.code !== 12 || roll.actor !== state.navigator || ulrokReturnHindered(state) !== (roll.kind === 'ulrokTracks')
        || roll.kind === 'ulrokTracks' && roll.adjustment >= 0)) return
      return { ...state, pending: { ...pending, check: roll, resolution: undefined } }
    }
    case 'review':
      if (!pending || pending.attack || pending.spellCast || pending.id === 'recruit' || pending.recruit || needsRoll(state, pending) && !pending.face && !pending.faces
        || command.resolution.outcome && !procedureOutcome(state, pending)
        || command.resolution.scenes !== undefined && pending.id !== 'free') return
      if (pending.id === 'fugitiveBattle') {
        const target = fugitiveTarget(state)
        const { ending } = command.resolution
        if (!target || !ending || (fugitiveSurrenderReady(state) || fugitiveGangFled(state)) && ending !== 'defeat'
          || ending !== 'escape' && ending !== 'defeat' && ending !== 'partySurrender'
            && !(ending === 'victory' && target.hp === 0 && (pending.opposition?.routed || pending.tactical?.enemies.every(enemy => enemy.kind === 'npc' || !activeEnemy(enemy))))) return
      }
      if (pending.id === 'dispatchAmbush' && (!pending.tactical && command.resolution.outcome !== 'withdraw'
        || command.resolution.ending === 'alternative')) return
      if (isTunnelProcedure(pending.id)) {
        if (tunnelDice(state, pending)) return
        const fight = tunnelFight(pending) || pending.tunnelThreat !== undefined
        if (fight && (tunnelClearanceAt(state) ? !legalClearanceEnding(state, command.resolution)
          : !pending.tactical || !command.resolution.ending || command.resolution.ending === 'alternative')) return
      }
      if (isSlayingBattle(pending.id)) {
        const { ending, outcome } = command.resolution
        if (!pending.tactical || !ending || ending === 'enemySurrender'
          || pending.opposition?.routed && !slayingVictory(state) && ending !== 'alternative'
          || ending === 'victory' && !slayingVictory(state)
          || ending === 'alternative' && (!pending.opposition?.routed || slayingVictory(state) || outcome !== 'failure')) return
      }
      if (pending.id === 'infestationBattle' || pending.id === 'dungeonContractBattle' || pending.id === 'iceTrollBattle' || pending.id === 'caravanBattle' || pending.id === 'wagonBattle') {
        const { ending, note, outcome } = command.resolution
        const contract = pending.id === 'dungeonContractBattle' ? dungeonMissionAt(state) : undefined
        const alternative = !contract?.objectiveDone && (contract?.kind === 'ruinRelic' || contract?.kind === 'wantedBandit' && wantedTarget(pending))
        if (!pending.tactical || !ending || ending === 'victory' && !infestationVictory(state)
          || ending === 'alternative' && (!alternative || outcome !== 'success' || !note.trim())
          || ending === 'enemySurrender' && (!note.trim() || contract?.kind === 'iceWidow')) return
      }
      if (pending.id === 'event' && pending.target !== 'encounter' && ulrokReturnHindered(state)) {
        const check = pending.check
        if (check?.kind !== 'ulrokTracks' || pending.luckReroll || command.resolution.outcome !== (checkPassed(check) ? 'success' : 'failure')) return
      }
      if (isFieldWarbandBattle(pending.id)) {
        const { ending, outcome } = command.resolution
        if (!pending.tactical || !ending || pending.id === 'ulrokRescueBattle' && !ulrokHunter(pending)
          || ending === 'enemySurrender' || ending === 'victory' && !infestationVictory(state)
          || ending === 'alternative' && (!namedMountainLeaderFled(state) || outcome !== 'withdraw')) return
      }
      if ((pending.id === 'borderBattle' || pending.id === 'artifactBattle') && (!pending.tactical || !command.resolution.ending
        || command.resolution.ending === 'alternative' || command.resolution.ending === 'enemySurrender')) return
      if (pending.survey && prompt(state)?.dungeonEvent && !command.resolution.note.trim()) return
      if (dungeonClearanceCombat(state)) {
        const { ending, outcome } = command.resolution
        const bypass = !ending && outcome === 'bypass' && pending.check?.kind === 'sneak' && checkPassed(pending.check)
        const withdraw = !ending && outcome === 'withdraw' && !pending.survey?.tension && !pending.tactical
        if (!bypass && !withdraw && (!pending.tactical || !ending || ending === 'enemySurrender' || ending === 'victory' && !dungeonClearanceVictory(state)
          || ending === 'alternative' && (!pending.opposition?.routed || outcome !== 'withdraw'))) return
      }
      if (sewerBattle(state) && (!pending.tactical || !command.resolution.ending || command.resolution.ending === 'alternative'
        || command.resolution.ending === 'victory' && !sewerVictory(state)
        || command.resolution.ending === 'enemySurrender' && !command.resolution.note.trim())) return
      if (pending.id === 'hunt' && (pending.harvest || !pending.tactical || !command.resolution.ending
        || !['victory', 'defeat', 'escape'].includes(command.resolution.ending)
        || command.resolution.ending === 'victory' && (pending.tactical.enemies.length !== 1 || pending.tactical.enemies[0]?.hp !== 0))) return
      if (pending.id === 'dragonBattle' && (!pending.tactical || !command.resolution.ending
        || !['victory', 'defeat', 'escape'].includes(command.resolution.ending)
        || command.resolution.ending === 'victory' && !dragonsDefeated(pending)
        || command.resolution.ending !== 'victory' && (!!pending.dragonSpoils || fallenDragons(pending) === pending.dragonCount))) return
      if (pending.tactical && (!command.resolution.ending || pending.opposition?.turn?.incoming && command.resolution.ending === 'victory')) return
      const { result, outcome, ending, retreatTo } = command.resolution
      if (pending.id === 'woodcut' && (pending.face !== 1 || !pending.tactical || !ending || ending === 'alternative')) return
      if (retreatTo !== undefined && (ending !== 'escape' || !pending.tactical
        || !retreatDestinations(state, pending.id).some(place => place.id === retreatTo))) return
      if (pending.geographicRetreat && ending === 'escape' && !retreatTo) return
      if (pending.check && result !== undefined) {
        if (result !== checkTotal(pending.check)) return
        const passed = checkPassed(pending.check)
        if (passed !== undefined && outcome !== (passed ? pending.check.kind === 'sneak' ? 'bypass' : 'success' : 'failure')) return
      }
      if (command.resolution.ending) {
        const { ending, outcome } = command.resolution
        const fixed = encounterEndings[ending].outcome
        if (!prompt(state)?.encounter || !outcome || fixed && outcome !== fixed) return
      }
      return { ...state, pending: { ...pending, resolution: command.resolution } }
    case 'meatDelivery':
    case 'woodDelivery': {
      const mission = activeMission(state)
      const { delivery } = command
      if (mission?.kind !== 'provisions' && mission?.kind !== 'wood') return
      if (pending?.id !== 'success' || pending.meatDelivery || (command.type === 'woodDelivery') !== (mission.kind === 'wood') || state.current !== mission.issuer
        || !delivery.shares.length || new Set(delivery.shares.map(share => share.hero)).size !== delivery.shares.length
        || delivery.shares.some(share => !state.party.includes(share.hero) || !Number.isInteger(share.quantity) || share.quantity <= 0)
        || delivery.shares.reduce((total, share) => total + share.quantity, 0) !== (command.type === 'woodDelivery' ? woodQuota : meatQuota)) return
      return { ...state, pending: { ...pending, meatDelivery: delivery } }
    }
    case 'breatherReview': {
      const { review } = command
      if (pending?.id !== 'breather' || pending.breatherReview || review.water !== true || !review.effects.length
        || new Set(review.effects.map(effect => effect.hero)).size !== review.effects.length
        || review.effects.some(effect => !state.party.includes(effect.hero) || !state.party.includes(effect.rationFrom)
          || breatherUsed(state, effect.hero) || effect.hp < 1 || effect.nextHp < effect.hp)) return
      return { ...state, pending: { ...pending, breatherReview: review } }
    }
    case 'journeyReview': {
      const { review } = command
      if (!pending || !requiresJourneyReview(pending) || pending.journeyReview || !preview(state)
        || review.lodging && (pending.id !== 'rest' || !atLodging(state))
        || review.inn && (!review.lodging || review.inn.service !== 'meal' && review.inn.service !== 'room'
          || !review.effects.some(effect => effect.hero === review.inn!.payer && effect.result !== 'fallen')
          || review.inn.total !== innTotal(state, review.effects, review.inn.service))
        || review.effects.length !== state.party.length || review.effects.some(({ hero, result, food, fatigue, rationFrom }, i) =>
          state.party[i] !== hero || rationFrom !== undefined && (food !== 'ration' || rationFrom === hero || !state.party.includes(rationFrom)) || (result === 'fallen' ? food !== undefined || fatigue !== 0
            : pending.id === 'tunnelTravel' ? result !== 'travel' || food !== undefined || fatigue < Math.min(0, tunnelFatigue(state)) || fatigue > 1 + Math.max(0, tunnelFatigue(state))
            : pending.id === 'travel' ? result !== 'travel' || food !== undefined || fatigue < 0 || fatigue > 1
            : result === 'travel' || Boolean(food) !== (result !== 'hungry') || (food === 'lodging') !== Boolean(review.lodging)
              || Boolean(food) && (result === 'vigil') !== failedDungeonCamp(pending)
              || (result === 'fatigue' ? fatigue > 0 : fatigue !== 0 && !(pending.id === 'tunnelCamp' && fatigue === 1 && tunnelFatigue(state) > 0
                && (result === 'hungry' || result === 'vigil')))))) return
      return { ...state, pending: { ...pending, journeyReview: review } }
    }
    case 'confirm': {
      const plan = preview(state, command.sessionXp)
      if (!pending || !plan || requiresJourneyReview(pending) && !pending.journeyReview || command.rewardId !== undefined && (!(['success', 'dragonClaim'].includes(pending.id) || willCompleteXry(state)) || !state.icemarkReputation
        || state.missions.some(mission => mission.rewardId === command.rewardId))) return
      if (command.tensionEvent) {
        const event = pending.survey?.event
        const site = currentLocation(plan.state)
        const dungeon = site?.dungeon
        if (!event || !doublesDungeonTension(rollPercentile(event)) || !site || !dungeon?.special) return
        const danger = dungeonDanger(site)
        const tension = { danger, filled: dungeon.special.tension?.filled ?? 0, doubleNext: true as const }
        plan.state.locations = updateLocation(plan.state, { ...site, dungeon: { ...dungeon, special: { ...dungeon.special, tension } } })
        plan.reminder = text('O próximo avanço de Tensão preenche dois segmentos.', 'The next increase in Tension fills two segments.')
      }
      const active = activeMission(state)
      const completedQuest = pending.id === 'dragonClaim' ? dragonClaimAt(state) : pending.id === 'success' || willCompleteXry(state) ? active : undefined
      const reward = completedQuest && plan.state.missions.find(mission => mission.id === completedQuest.id && mission.status === 'succeeded')
      const questAward = reward ? reward.rewardXp ? 'legacy' : 'session' : undefined
      if (command.rewardId) {
        plan.state.missions = plan.state.missions.map(mission => mission.id === completedQuest?.id ? { ...mission, rewardId: command.rewardId } : mission)
      }
      const minute = state.minute + plan.minutes
      const { result, outcome, ending, note } = pending.resolution ?? {}
      const encounterRolls = pending.distance || pending.reaction ? { distance: pending.distance, reaction: pending.reaction } : undefined
      const board = pending.tactical
      const tactical = board ? { rounds: board.time.round, health: pending.health, attacks: pending.attacks, opposition: pending.opposition?.log,
        enemies: board.enemies.map(({ name, hp, maxHp }) => ({ name, hp, maxHp })) } : undefined
      const followup = pending.id === 'xry' || pending.id === 'missingInquiry' && plan.state.pending?.id === 'missingReport'
        || pending.id === 'guardhouse' && (plan.state.pending?.id === 'dispatch' || plan.state.pending?.id === 'cursedOffer' || plan.state.pending?.id === 'caravanOffer' || plan.state.pending?.id === 'wagonOffer' || plan.state.pending?.id === 'corruptedOffer' || plan.state.pending?.id === 'lostPetOffer' || plan.state.pending?.id === 'fugitiveOffer' || plan.state.pending?.id === 'expeditionOffer' || plan.state.pending?.id === 'recoveryOffer' || plan.state.pending?.id === 'infestationOffer' || plan.state.pending?.id === 'justiceOffer' || plan.state.pending?.id === 'trollMountainOffer' || plan.state.pending?.id === 'fallenMountainOffer' || plan.state.pending?.id === 'herbOffer' || plan.state.pending?.id === 'iceMawOffer')
        || (pending.id === 'roomSearch' || pending.id === 'lockpick' || isDungeonRest(pending.id) || pending.survey?.sleeper || pending.dungeonTrap) && plan.state.pending?.id === 'dungeonTension'
        || pending.survey && (plan.state.pending?.id === 'recoverPriest' || plan.state.pending?.id === 'recoverPlunder')
        || pending.survey && plan.state.pending !== pending && plan.state.pending?.id === 'explore' && activeMission(state)?.kind === 'templePurge'
        ? plan.state.pending : undefined
      const journeyEffects = pending.journeyReview?.effects
      const journey = journeyEffects ? advanceJourney(state, journeyEffects, pending.journeyReview?.inn) : plan.state.journey
      const audience = pending.id === 'audience' || pending.id === 'epicAudience'
        ? plan.state.missions.at(-1) : pending.id === 'success' ? activeMission(state) : undefined
      const patron = audience?.patron && state.current ? courtPatron(state.current) : undefined
      const patrons = patron && audience ? recordAudience(state.patrons, patron, audience.id, minute) : state.patrons
      const lootContract = pending.id === 'dungeonContractSpoils' ? sewerPlagueAt(state) ?? dungeonMissionAt(state) : undefined
      const tunnelPlace = isTunnelProcedure(pending.id) ? text('Túneis de Icemark', 'Tunnels of Icemark') : undefined
      return { ...plan.state, minute, pending: followup, journey, patrons, journal: [...state.journal, {
        at: minute, session: state.session, elapsed: plan.minutes, title: prompt(state)!.title, id: pending.id, detail: plan.report ?? plan.detail, reminder: plan.reminder,
        place: tunnelPlace ?? (pending.id === 'event' || pending.resolution?.retreatTo ? currentLocation(state) : currentLocation(plan.state))?.name,
        face: pending.face ?? (pending.id === 'forage' ? pending.harvest?.face : undefined), faces: pending.settlementRolls ?? pending.faces, chamberRolls: pending.chamberRolls, mawRolls: pending.mawRolls, survey: pending.survey,
        redSearch: pending.redSearch, forageAssistants: pending.forageAssistants,
        wood: pending.wood && { yield: pending.wood.yield, damage: pending.wood.damage, saves: pending.wood.saves, assistants: pending.wood.assistants },
        expeditionRolls: pending.expeditionRolls, warband: pending.warband, breather: pending.breatherReview?.effects,
        roomSearch: pending.roomSearch?.review && pending.check && { check: pending.check, dice: pending.roomSearch.dice,
          quantity: pending.roomSearch.quantity, note: pending.roomSearch.review.note, secret: inSecretRoom(state) ? true : undefined },
        questAward, actor: pending.dragonLoot?.hero ?? pending.xryWager?.hero ?? pending.treatment?.patient ?? pending.childAid?.healer ?? (pending.lockpick || pending.dungeonTrap ? pending.check?.actor : undefined),
        effectKey: pending.treatment?.key ?? pending.childAid?.key ?? pending.hazard?.review?.key ?? pending.roomSearch?.review?.key ?? pending.breatherReview?.key ?? pending.lockpick?.key ?? pending.dungeonTrap?.key
          ?? pending.wood?.key ?? (pending.id === 'forage' ? pending.harvest?.key : undefined),
        hazard: pending.hazard && { name: pending.hazard.name, sides: pending.hazard.sides,
          faces: pending.hazard.faces, members: hazardJournal(pending.hazard) },
        settlementDice: pending.id === 'surveySettlement' ? settlementDice(currentLocation(state)!).sides : undefined, result, outcome, ending, note, tactical, encounterRolls, check: pending.check, dragonSpoils: pending.dragonSpoils, journeyEffects,
        lootDie: lootContract ? dungeonLootSides(dungeonMissionFamily(lootContract)) : undefined,
        patron: patron?.id, rewardDie: pending.id === 'success' && active?.kind === 'caravan' && caravanSurvivors(active) ? 10 : undefined,
        countdown: pending.id === 'countdown' ? dueWeather(state)?.sides : undefined,
        percentile: !(pending.id === 'success' && active?.kind === 'caravan') && pending.id !== 'dungeonContractSpoils' && pending.id !== 'iceTrollSpoils' && (pending.id !== 'ulrokSpoils' || !ulrokOrdinaryLootAt(state)) && pending.id !== 'wolfBattle' && pending.id !== 'wagonBattle' && pending.id !== 'corruptedBattle' && pending.id !== 'justiceOffer'
          && (pending.id !== 'stonesSpoils' || active?.kind === 'stones' && !active.lootDue) && pending.faces
          && (pending.id === 'forage' || pending.id === 'woodcut' || pending.id === 'tunnelTravel' || procedureDieSides(state, pending) === 10) ? rollPercentile(pending.faces) : undefined,
        code: pending.id === 'checkTravel' ? complicationResult(pending.faces!, state.travelCheck!.pace) : undefined,
      }] }
    }
    case 'decline': {
      if (pending?.id !== 'mission' || pending.face === undefined) return
      const title = pick(assignments, pending.face).title
      return { ...state, pending: undefined, journal: [...state.journal, {
        at: state.minute, session: state.session, place: currentLocation(state)?.name, title: text('Proposta recusada', 'Offer declined'),
        detail: title, face: pending.face, id: 'mission',
      }] }
    }
    case 'cancel':
      if (pending?.id === 'xry' && pending.xryWager) return
      if ((pending?.id === 'forage' || pending?.id === 'woodcut') && pending.check) return
      if (pending && isTunnelProcedure(pending.id) && (pending.check || pending.tunnelChoice || pending.warband?.followers.length || pending.tunnelThreat !== undefined)) return
      if (((pending && isFieldWarbandBattle(pending.id)) || pending?.id === 'dungeonContractBattle' || pending?.id === 'justiceBattle' || pending?.id === 'caravanBattle' || pending?.id === 'iceTrollBattle' || pending?.id === 'wolfBattle' || pending?.id === 'wagonBattle' || pending?.id === 'stonesBattle' || pending?.id === 'graveyardBattle') && (pending.warband?.followers.length || pending.warband?.names?.length)) return
      if (pending?.id === 'mediationOpening' && pending.check || pending?.id === 'mediationDispute' && pending.mediationTerms) return
      if (pending?.id === 'recoverPriest' || pending?.id === 'recoverChild' && pending.check) return
      if (pending?.redSearch || pending?.id === 'redDragonTrail' && pending.expeditionRolls?.length) return
      if (!pending || pending.id === 'dungeonTension' || (pending.id === 'herdCare' || pending.id === 'roomSearch' || pending.id === 'lockpick' || isDungeonRest(pending.id)) && pending.check || pending.attack || pending.spellCast || pending.journeyReview || pending.breatherReview || pending.meatDelivery || pending.harvest || pending.id === 'hunt' && pending.tactical || pending.fromGuardhouse || pending.id === 'dragonBattle' && pending.tactical || pending.recruit || pending.hazard && (pending.hazard.saves.length || pending.hazard.faces || pending.hazard.review) || pending.id === 'treatBleeding' && pending.check || pending.id === 'pickpocket' && (pending.check || pending.pickpocketing?.attempts.length) || pending.face || pending.faces && pending.id !== 'mediationOpening' || pending.settlementRolls || pending.chamberRolls?.length || pending.survey && (pending.survey.face || pending.survey.danger || pending.tactical) || (pending.id === 'borderBattle' || pending.id === 'artifactBattle' || pending.id === 'dungeonContractBattle' || isContractBattle(pending.id)) && pending.tactical) return
      return { ...state, pending: undefined }
    case 'link':
      if (state.pending || state.party.includes(command.hero) || state.detentions?.[command.hero] || state.party.length >= 12) return
      return { ...state, party: [...state.party, command.hero] }
    case 'unlink':
      if (!canRemoveMember(state, command.hero)) return
      return { ...state, party: state.party.filter(id => id !== command.hero), navigator: state.navigator === command.hero ? undefined : state.navigator }
    case 'closeSession': {
      if (pending || command.session !== state.session || state.journal.at(-1)?.session !== state.session
        || state.sessionAwards?.some(award => award.key === command.key) || command.party.some(hero => !state.party.includes(hero))
        || command.answers.includes('quest') && sessionQuestAlreadyRewarded(state)) return
      const { key, session, answers, party } = command
      const place = currentLocation(state)?.name
      const points = party.length ? answers.length : 0
      const award = { key, session, answers, party, place }
      const detail = points ? text(points + ' XP por ficha participante.', points + ' XP per participating sheet.') : undefined
      return { ...state, session: session + 1, sessionAwards: [...(state.sessionAwards ?? []), award],
        journal: [...state.journal, { at: state.minute, session, place, title: text('Encerramento da sessão', 'Session wrap-up'), detail }] }
    }
    case 'beginSession':
      if (state.journal.at(-1)?.session !== state.session) return
      return { ...state, session: state.session + 1 }
    case 'note':
      return { ...state, journal: [...state.journal, { at: state.minute, session: state.session, place: currentLocation(state)?.name,
        title: text('Anotação', 'Note'), note: command.text, editable: true }] }
    case 'editNote':
      if (!state.journal[command.index]?.editable) return
      return { ...state, journal: state.journal.map((entry, index) => index === command.index ? { ...entry, note: command.text } : entry) }
    case 'mapBackground':
      return { ...state, icemark: command.icemark }
    case 'clock':
      if (state.clocks.length >= 24) return
      return { ...state, clocks: [...state.clocks, { name: command.name, segments: command.segments, filled: 0 }] }
    case 'tick': {
      const clock = state.clocks[command.index]
      if (!clock || command.filled > clock.segments || command.filled < 0) return
      return { ...state, clocks: state.clocks.map((entry, index) => index === command.index ? { ...entry, filled: command.filled } : entry) }
    }
  }
}

export function calendar(minute: number, english: boolean) {
  const day = Math.floor(minute / 1440) + 1
  const hour = Math.floor(minute / 60) % 24
  const time = String(hour).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0')
  const shift = (english ? ['Night', 'Morning', 'Afternoon', 'Evening'] : ['Madrugada', 'Manhã', 'Tarde', 'Noite'])[Math.floor(hour / 6)]
  return (english ? 'Day ' : 'Dia ') + day + ' · ' + time + ' · ' + shift
}

