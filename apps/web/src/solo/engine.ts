import { changeEnemyHp, firstOpenSquare, gmLimits, linkedToken, moveGmToken, placeParticipant, removeGmEnemy, toggleGmActed } from '@vagabond/domain/gm-table'
import { sessionCriteria } from '@vagabond/rulebook/session-xp'
import type { SessionCriterion } from '@vagabond/rulebook/session-xp'
import type { GmEncounter, GmEnemy, GmToken } from '@vagabond/domain/gm-table'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { placeCampaign } from './icemark-placement'
import type { IcemarkPlacement } from './icemark-placement'
import { canSkipCombatMove, combatStep, combatTerrain, movementSpentAction, recordCombatExpenditure } from './combat-movement'
import type { CombatDestination, CombatDisplacement, CombatMovement, CombatStep, Terrain } from './combat-movement'
import type { GearSwap } from './combat-gear'
import { isWebStrike, strikeCombatWeb, syncCombatWebs } from './combat-web'
import { grippingCreatures, heroGripInReach, liveCreatureGrip } from './combat-contact'
import { gripEscapePassed, isGripEscape, releaseHeroGrips, syncCombatGrips } from './combat-grip'
import type { GripEscape } from './combat-grip'
import type { WebStrike } from './combat-web'
import { applyMesmerItem, currentMesmerOrders, endsControl, isMesmerCommand, mesmerHeroOrder, mesmerOrderFor, recordMesmerOrders, resolveMesmerMovement, spendMesmerTurn } from './mesmer'
import type { MesmerCommand, MesmerOrder } from './mesmer'
import { alchemicalThrow, validCombatUseResult } from './combat-alchemy'
import type { CombatUseCommand, CombatUseResult } from './combat-alchemy'
import { glyphLasts, glyphMatchesCast, glyphSiteAllowed, isGlyphPlacement } from './combat-glyph'
import type { CombatGlyph, GlyphPrepare } from './combat-glyph'
import { applyEnemyBurn, burnDamage, burningLog, burnTurnDue, enemyTurnBurnDice, isBurnRolls, matchingBurnRolls, recordBurnTurn, sludgeBurnDice } from './combat-burning'
import type { BurnedTurns, EnemyBurnCommand, HeroBurnCommand, HeroBurnResult } from './combat-burning'
import { activeImbues, imbueBearerInSight, imbueSpell, isImbueKey, isImbueWeapon, usedArcaneSurge } from './weapon-imbue'
import type { ImbuePreparation, WeaponImbue } from './weapon-imbue'
import { applyAttackToBoard, attackDistance, attackHits, attackNextLuck, attackSummary, attackTargetVisible, attackLineClear, bullyAttackOnCaptive, bullyDamageRelation, canShakeAwake, damageCount, fortifiedBlocks, isAttackCheck, isConsecratableWeapon, isTowerBlessedWeapon, luckSpent, naturalTactics, undeadTarget, usesFisticuffs, validAttackDamage, validFisticuffsDie } from './hero-attack'
import type { AttackCheck, AttackLog, CriticalBenefit } from './hero-attack'
import { validBullyGrip } from './bully'
import { applyFisticuffs, fisticuffsChoices, fisticuffsSteps, sameFisticuffsChoice } from './fisticuffs'
import type { FisticuffsChoice } from './fisticuffs'
import { applyShove, heroShoveChoices, sameShoveChoice, shoveTarget } from './combat-shove'
import type { ShoveChoice } from './combat-shove'
import { applyBattleRoundCountdowns } from './combat-countdowns'
import { beastAttacks, beastRecharge, recordBeastRecharge, stepBeastRecharges, validBeastRechargeRolls } from './beast-actions'
import type { BeastRecharge } from './beast-actions'
import { beastAreaAction, beastAreaEnemyDamage, beastAreaHeroLosses, beastAreaTargets, isBeastAreaCheck } from './beast-area'
import type { BeastAreaCheck, BeastAreaCritical, BeastSaveCritical } from './beast-area'
import { crowdTargets, crowdTriggers, defenseWeaponCheck, isCrowdControlOffers, isCrowdTargets, recordCrowdPush } from './crowd-control'
import type { CrowdControlOffer, CrowdPush } from './crowd-control'
import { applyCrowdImpact, crowdImpactHeroDamage, isCrowdImpact } from './crowd-impact'
import type { CrowdImpact } from './crowd-impact'
import { applyCastToBoard, castAppliesEffect, castAttacksCharmer, castBurn, castCleanses, castConditionDuration, castKeepsFocus, fearSources, castLuckSpent, castPointVisible, castRequiresReview, castSummary, isCastDamage, isTacticalCast, recordHeroSpellConditions, recordObjectHolds, recordObjectTints, tacticalSpells, validCastDamage, validCastTargets } from './spell-cast'
import type { CastDamage, TacticalCast } from './spell-cast'
import { activeSpellTargets, applyCreatureProtections, breaksOnDamage, charmerOf, cleansedConditions, expireEnemySpellConditions, forbidsOtherActions, heroSpellConditionIds, preventsSpellActions, protectedConditions, recordSpellProtections, sleepingToken, spellConditionActive, stopEnemySpellEffects } from './spell-effects'
import type { HeroSpellCondition, ObjectHold, ObjectTint, SpellProtection } from './spell-effects'
import { activeAquaPools, activeFrozenWater, activeSludge, applyAquaTerrain, applyAquaWater, applyCastSpeed, applyFrozenTerrain, applySludgeTerrain, freezeWater, recordSludge, applyImbueSpeed, spellSpeed, speedAreaTargets, syncSpeedAreas, updateSpellSpeeds } from './spell-movement'
import type { AquaPool, FrozenWater, SludgePatch, SpellSpeed } from './spell-movement'
import { expirePolymorph, placeContinualForms, recordPolymorph, revertPolymorph } from './polymorph'
import type { ContinualForm, FormDuration } from './polymorph'
import { applyForceOfNatureCommand, forceOfNatureOffers } from './force-of-nature'
import type { ForceOfNatureCommand, ForceOfNatureRecord } from './force-of-nature'
import { gmFormConditions, gmHeroForm } from '@vagabond/domain/gm-druid'
import { addRoundBlinks, addRoundWards, focusBlocked, blinkSpellActive, dropFocusFor, focusTargets, recordFocus, recordRoundBlink, recordRoundWard, sleepAreaCast, validFocusUpkeep, wardedCombatants, wardSources } from './spell-focus'
import type { FocusSpell, RoundBlinks, RoundWards } from './spell-focus'
import { feetPerSquare, formatTravelDistance } from '@vagabond/domain/distance'
import { assignments, contacts, encounterProfiles, pick, procedures, roadEvents, roomSituations, settlements, siteEvents, sites, townEvents } from './catalog'
import type { ProcedureId, Text } from './catalog'
import { complicationResult, complicationText, isStorm, isWeatherCode, npcReaction, paces, weatherName, weatherNames, icemarkMistName } from './travel'
import type { Pace, WeatherCode } from './travel'
import { activeWandererWarning } from './icemark-wanderer'
import type { WandererWarning, WarnedShift } from './icemark-wanderer'
import { checkPassed, checkTotal, isCheckRoll, isSurvivalCheck } from './checks'
import { challengeApproach, validChallengeCast } from './challenges'
import type { CheckRoll } from './checks'
import { activeEnemy, canAmplifyWard, canTakeHeroAction, canTakePairedAction, finishCriticalAction, initialOpposition, isCombatant, compelledCreatureAttacks, compelledCreatureStrike, compelledDragonBreath, resolveCompelledCreatureStrike, resolveCompelledDragonBreath, resolveCreatureEscape, resolveHeroGrappleContest, stageHeroDuel, startCriticalActions, recordRelentless, relentlessDice, resolveCarrionCalls, resolveWallDefenders, swiftEnemy, swiftTurnDue, validSpellParry } from './opposition'
import { isWardReaction } from './ward-reaction'
import type { WardReactionCommand } from './ward-reaction'
import { imbueManaActor, reservedWardMana, stagedWardReactions, wardHitTarget } from './ward-hit'
import type { Opposition as OppositionTurn, SpellParryCommand } from './opposition'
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
import { icemarkTerritory, territories } from './icemark-territories'
import type { Territory } from './icemark-territories'
import { icemarkSiteEventKind, isOutdoorIcemarkHex } from './icemark-world'
import { siteEvent } from './icemark-site-events'
import { daytimeEncounter } from './icemark-day-encounters'
import { roadMarketLots, t4Consequence, t4MarketLots, t4Npc, t4Offers, t4StockLot, t4StockTable } from './icemark-npc-encounters'
import type { NpcLot } from './icemark-npc-encounters'
import { dwarvenHospitalityFatigue, dwarvenRoadLots } from './icemark-commerce'
import type { NpcDraw } from './icemark-npc-encounters'
import { hasTowerBlessing, towerBlessings, towerEntryBlocked, towerEvent } from './icemark-towers'
import type { TowerState } from './icemark-towers'
import { icemarkDistance, icemarkHexLabel, icemarkHexOnRay } from './icemark-geometry'
import { hungryMireSides, hungryMireThorns } from './icemark-hungry-mire'
import type { HungryMire, HungryMireCommand } from './icemark-hungry-mire'
import { merchantChestBite, merchantChestDie, merchantChestReward, merchantChestSnake } from './icemark-merchant-chest'
import { packLossResult } from './icemark-pack-loss'
import type { PackLoss } from './icemark-pack-loss'
import type { MerchantChest } from './icemark-merchant-chest'
import { icemarkWildernessByNumber, icemarkWildernessEvent, isFeyAncestry, isGatheringEvent, scoutPrice, silentHutEvents, wildernessGatheringEvents } from './icemark-wilderness'
import type { GatheringEvent } from './icemark-wilderness'
import { hasWildernessLoot, supplyDice, supplyOutcome, tastedSupplyFace, triggeredSearchHazard, wildernessHazardEvents, wildernessHazardFatigue, wildernessSupplyEvents, woodenPersuasionAmulet } from './icemark-wilderness-supplies'
import type { SupplyDraw, SupplyReview } from './icemark-wilderness-supplies'
import { availableConflictApproaches, caveResidentFamily, conflictCheck, conflictEquipmentName, wildernessConflicts, wildernessSearchReward } from './icemark-wilderness-conflicts'
import type { ConflictApproach, ConflictActors, WildernessConflict } from './icemark-wilderness-conflicts'
import { nightKind, nightPack, nightTitle } from './icemark-night'
import { fallenHungerCrows, hungerCrowRoster, hungerCrowSpoils } from './icemark-hunger-crows'
import { skeletonWarriorName, skeletonWarriorProfile, syncSkeletonGuard } from './icemark-caravan-of-bones'
import { resolveVengefulGuard, vengefulRoster, vengefulSlain } from './icemark-vengeful'
import { fallenIcemarkTreants, fangrimTreant, farornTreant, icemarkTreantSpoils, isFarornForest, isIcemarkTreant, isTreantHand, treantName } from './icemark-treant-hand'
import { mistTreasure } from './mist-spoils'
import { settlementDice, settlementLayout, structureNames } from './icemark-settlements'
import type { Settlement } from './icemark-settlements'
import { doorId, ordinaryOverviewFor, passageIndex, secretPassage, sizeDiceLeft, specialRoom, tensionSegments } from './icemark-dungeons'
import type { SpecialDungeon, SpecialRoomPath, SpecialSurvey } from './icemark-dungeons'
import { cavernFamilyOn, cavernPurgeTrophy, dungeonContract, dungeonContractLoot, dungeonContractOffer, dungeonContractTrophy, dungeonLootSides, isDungeonContract, nightleechWarband, palaceFamilyOn, relicFamilyOn } from './icemark-dungeon-contracts'
import type { CavernFamily, DungeonContractKind, DungeonFamily, PalaceFamily, RelicFamily } from './icemark-dungeon-contracts'
import { canLocateCorrupted, corruptedFamily, corruptedGround, corruptedPack, corruptedSpoils, corruptedTitle, frosthide, frostRatRoster, nearbyRimehornGround, rimehornGround, rimehornHorn, rimehornName, rimehornQuota, rimehornTitle } from './icemark-hunts'
import { wolfCraftMaterials, wolfHuntTitle, wolfPack } from './icemark-wolves'
import { youngUlrokName, youngUlrokProfile } from './icemark-ulrok-trial'
import { activeWolfMenaces, wolfMenaceName, wolfMenaceOffer, wolfMenaceReward } from './icemark-wolf-menace'
import type { WolfMenace, WolfMenaceCommand } from './icemark-wolf-menace'
import { stonesTitle, undeadSpoils } from './icemark-stones'
import { specialLoot } from './icemark-special-loot'
import { nearestTunnelGate, tunnelClearanceTitle, tunnelExit, tunnelMissionTitle, tunnelRoutes } from './icemark-tunnels'
import type { TunnelTransit } from './icemark-tunnels'
import { tunnelCampEvent, tunnelEvent } from './icemark-tunnel-events'
import type { TunnelFight } from './icemark-tunnel-events'
import { templeDragon } from './icemark-temples'
import { lostChildAtDestination, lostChildDestination, lostChildEscorts, lostChildName } from './icemark-lost-child'
import type { LostChildCommand, LostChildEscort } from './icemark-lost-child'
import { atRoadRequestSite, merchantRaidName } from './icemark-merchant-raid'
import type { MerchantRaid, MerchantRaidCommand } from './icemark-merchant-raid'
import { atTreantSite, treantCampName, treantCampSite, treantRequestName } from './icemark-treant'
import type { TreantCommand, TreantRequest } from './icemark-treant'
import { fieldDispatchAtCapital, fieldDispatchCapital, fieldDispatchDuration, fieldDispatchExpired, fieldDispatchName, fieldDispatchReward } from './icemark-field-dispatch'
import type { FieldDispatch, FieldDispatchCommand } from './icemark-field-dispatch'
import { dayMinutes, firstHerdCheck, herdPercentage, herdRemaining, livestockTitle } from './livestock'
import { addQuestHerbs, aleTitle, forageTrouble, frostberryQuota, reservedHerbQuantity, hasAllHerbs, herbArea, herbAtRoll, herbDestination, herbMissionTitle, herbName, isForageKind } from './foraging'
import type { Herb, HerbStock } from './foraging'
import { justiceTitle, justiceWarrant } from './icemark-justice'
import { dungeonTrap, isSecretTrap } from './icemark-traps'
import { secretEventNumber, secretRoomEvent } from './icemark-secret-events'
import { doublesDungeonTension, specialRoomEvent } from './icemark-dungeon-events'
import { carriesRoomFind, roomFind } from './icemark-room-search'
import { secretRoomRune } from './icemark-runes'
import type { RoomSearch, RoomSearchReview } from './icemark-room-search'
import { hazardFailures, hazardJournal, hazardReady, hazardSummary, isHazardActors, isHazardSetup, nextHazardActor } from './hazards'
import type { Hazard, HazardActor, HazardSetup } from './hazards'
import { arrestResult, bribeSilver, detentionRelease, morningAfter, pickpocketBlocked, pickpocketEnds, pickpocketLabel, pickpocketQuantityDie, urbanDay } from './icemark-urban'
import { planSettlementEvent, settlementDayEnd, settlementDefenders, settlementEntryClosed, settlementEvent, settlementEventAt, settlementHospitality, settlementStorm, sewerCleanupAt, sewerRobberyAt, streetRewardSilver } from './icemark-settlement-events'
import type { SettlementChoice, SettlementSkirmish, SewerCleanup, SewerRobbery, StolenSilver } from './icemark-settlement-events'
import { alchemistHere, isRoadsideMerchant, merchantDice, merchantLot, merchantPayment, dragonScalePrice, isDragonScale, roadMarketSaleSilver, roadMarketSaleSides, secondPaymentDay } from './icemark-commerce'
import type { AlchemistVisit, MarketDebt, MerchantDeal, MerchantStock, RoadMarketQuote } from './icemark-commerce'
import type { BleedingDue, Detention, PickpocketAttempt, Pickpocketing, PickpocketReview, UrbanHistory, WoundTreatment } from './icemark-urban'
import { gameFromRoll, gameIn, harvestYield, isHuntTerrain, meatQuota, wildGame } from './hunting'
import type { Harvest, HuntTerrain, MeatDelivery, WildGame } from './hunting'
import { advanceBreather, advanceJourney, atLodging, innTotal, breatherUsed, failedDungeonCamp, isDungeonRest, shiftMinutes, towerFeedsCamp, untilNextDawn, untilNightfall } from './journey'
import type { BreatherReview, JourneyEffect, JourneyReview, JourneyStatus } from './journey'
import { allNamedIceguardDefeated, findIceguard, iceguardOn } from './icemark-people'
import type { NamedIceguard, NamedSightings } from './icemark-people'
import { courtPatron, recordAudience } from './icemark-patrons'
import type { SoloStatePatrons } from './icemark-patrons'
import type { DragonLootWave, DragonSpoil } from './dragon-occupation'
import type { DragonColor } from './dragon-breath'
import { blackDragons, dragonHill, dragonDeadlineMinutes, dragonName, dragonProfile, dragonTitle, recoveredDragonScales } from './dragon-occupation'
import { baraldakAlly, baraldakId, recruitFee, recruitName } from './recruits'
import { addSupportingCreature } from './tactical-setup'
import type { SupportingCreature } from './tactical-setup'
import { animalCompanion, houndMaxHp, tamedBeastName, wolfBite, wolfMaxHp } from './icemark-animal-companions'
import type { AnimalCompanion, AnimalRescueCommand, AnimalRescue } from './icemark-animal-companions'
import { hangingCages, krakuulAlly, krakuulId, krakuulMaxHp, shackledOffer } from './icemark-krakuul'
import type { ShackledCommand, ShackledDecision, ShackledOutcome } from './icemark-krakuul'
import { bloodTrailNeedsDie, bloodTrailSilver, isBloodTrail } from './icemark-blood-trails'
import type { BloodTrail, BloodTrailCommand } from './icemark-blood-trails'
import type { RecruitDraw, RecruitOffer } from './recruits'
import { advanceIcemarkRoute, dungeonDiscovery, icemarkCampSite, distantTrollMountains, ordinaryDungeonType, icemarkAdjacent, icemarkLegUnits, icemarkBountyMountainBySettlement, icemarkHuntingTerrain, icemarkMountainBySettlement, icemarkLocationHex, icemarkLocationId, icemarkOrigins, icemarkPlace, icemarkRoute, icemarkSites, iceMawPlains, icemarkTerrain, isIcemarkRoute, knownIcemarkPlaces, nearestMountainRegion, verifiedMountainHexes, verifiedRimehornTerrain, trollMountainsFrom, wolfHillBySettlement, woodForestFrom } from './icemark-world'

import { dustAt, woodAt, woodMissionTitle, woodQuota, woodTrouble } from './woodcutting'
import { miningDamage, miningOre, miningSaveKind, miningSpiders, miningTrouble, miningYield } from './mining'
import type { Mining } from './mining'
import { leadFromTrail, redDragonGroup, redDragonName, redDragonTitle, trailSettlement } from './red-dragon-trail'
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

type Start = { type: 'begin'; id: ProcedureId; target?: string; speed?: number; navigator?: string; pace?: Pace; difficult?: true; guided?: true; trackWeather?: true; trackMist?: true; sourceWorld?: true; route?: string[]; managedJourney?: true; habitat?: HuntTerrain; geographicRetreat?: true; dungeonBacktrack?: true; patrolMarch?: true; companySize?: number; contractHunt?: true; escortContract?: true; guardhouseVersion?: GuardhouseVersion; wanderFace?: number; settlementEvents?: true }
type WildernessChoice = { type: 'wildernessChoice'; descend?: true; camp?: true; investigate?: true; fey?: true; gather?: true; name?: string; note?: string; payer?: string; key?: string }
export type Command = Start | SettlementChoice | MerchantDeal | { type: 'settlementBail'; prisoner: string; payer: string; key?: string } | { type: 'startIcemark'; site: string; urbanSettlements?: true } | { type: 'placeIcemark'; placements: IcemarkPlacement[] } | { type: 'roll'; face: number } | { type: 'rollPool'; faces: number[] } | { type: 'review'; resolution: Resolution }
  | { type: 'siteArrival'; face: number; key: string }
  | { type: 'npcResolve'; action: NonNullable<NpcDraw['decision']>; hero?: string; key?: string; note?: string }
  | { type: 'npcTrade'; lot: string; hero: string; key: string }
  | ({ type: 'roadMarketQuote' } & RoadMarketQuote)
  | { type: 'roadMarketDecline' }
  | FieldDispatchCommand
  | LostChildCommand
  | TreantCommand
  | MerchantRaidCommand
  | { type: 'roadMarketSale'; key: string }
  | { type: 'sellDragonScales'; hero: string; item: string; name: string; amount: number; key: string }
  | { type: 'meetTreant'; actor: string; difficulty?: number; fey?: true }
  | { type: 'chooseUlrokChampion'; hero: string }
  | WolfMenaceCommand
  | ShackledCommand
  | { type: 'giveBeggarRations'; hero: string; amount: number; key?: string }
  | { type: 'refuseBeggarRations'; face: number }
  | { type: 'rollPackLoss'; loss: PackLoss }
  | { type: 'searchHollowTree' }
  | { type: 'resolveHollowTree'; hero?: string; key?: string }
  | { type: 'beginWildernessConflict'; approach: ConflictApproach; actors: ConflictActors; assistants?: string[] }
  | HungryMireCommand
  | { type: 'inspectDustDealers' }
  | { type: 'openMerchantChest'; actor: string }
  | { type: 'claimMerchantChest'; hero?: string; key?: string }
  | { type: 'enterSilentHut' }
  | { type: 'recordWildernessCheck' }
  | AnimalRescueCommand
  | BloodTrailCommand
  | { type: 'refuseWildernessToll'; retreat?: true }
  | { type: 'settleWildernessConflict'; hero?: string }
  | { type: 'beginSupply'; members: string[]; actors: SupplyDraw['actors']; assistants?: string[]; feyGuides?: string[]; decline?: true }
  | { type: 'banditWithdraw'; actor: number }
  | { type: 'supplyCheckRecord' }
  | { type: 'supplyReview'; review: SupplyReview }
  | { type: 'supplyApply'; key: string }
  | { type: 'recoverStoneTouch'; key: string }
  | { type: 'tunnelChoice'; payer?: string; key?: string }
  | WildernessChoice
  | { type: 'iceguardStatus'; hero: string; iceguard: boolean }
  | { type: 'sewerChoice'; choice: 'fight' | 'withdraw' | 'paid'; payer?: string; key?: string; kin?: SewerKin }
  | { type: 'herbSurvey'; face: number }
  | { type: 'missingEscort'; escort: boolean }
  | { type: 'fugitiveRelocate'; site: string }
  | { type: 'redSearch'; faces: number[] }
  | { type: 'redDirection'; direction: number; distance: number }
  | { type: 'miningCheck'; assistants: string[]; roll: CheckRoll }
  | { type: 'miningReview'; key: string; dust?: number; survive?: true; leaveFind?: true }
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
  | { type: 'releaseGrapple'; actor: number; target: number; round: number }
  | { type: 'gripEscape'; roll: GripEscape } | { type: 'creatureGripEscape'; token: number; source: number; round: number }
  | { type: 'combatMove'; step: CombatDestination; pushWeapon?: string; impact?: CrowdImpact } | { type: 'combatRush'; step: CombatStep }
  | MesmerCommand | WebStrike | GearSwap | CombatUseCommand | { type: 'combatUseApply'; key: string } | ImbuePreparation
  | HeroBurnCommand | EnemyBurnCommand | { type: 'burnHeroApply'; key: string }
  | { type: 'combatTerrain'; point: GmPoint; terrain?: Terrain } | { type: 'combatDisplace'; move: CombatDisplacement }
  | SpellParryCommand
  | WardReactionCommand
  | { type: 'tactical'; board: GmEncounter; health?: CombatHealthEntry[]; opposition?: OppositionTurn; focusLost?: number[]; wakeHeroes?: number[]; damagedHeroes?: number[]; roundCountdowns?: number[]; beastRechargeFaces?: number[]; crowdControl?: CrowdControlOffer[] }
  | { type: 'beginSurprise'; actors: { id: string; difficulty: number }[] }
  | { type: 'recordSurprise' }
  | { type: 'cancelSurprise' }
  | { type: 'spellCheck'; cast: TacticalCast }
  | GlyphPrepare | { type: 'glyphApply' | 'glyphDrop'; key: string }
  | { type: 'spellReroll'; key: string; face: number }
  | { type: 'spellDamage'; key: string; damage: CastDamage }
  | { type: 'spellApply'; key: string; focusLost?: number[]; wakeHeroes?: number[]; damagedHeroes?: number[]; cleansedHeroes?: number[]; fearImmuneHeroes?: number[]; gripLost?: number[] }
  | { type: 'wakeSleeper'; actor: number; target: number }
  | { type: 'focusDrop'; source: string }
  | { type: 'endPolymorph'; actor: number } | ForceOfNatureCommand
  | { type: 'beastAreaCheck'; attempt: BeastAreaCheck }
  | { type: 'beastSaveCritical'; key: string; target: number; benefit: BeastSaveCritical }
  | { type: 'beastAreaApply'; key: string; critical?: BeastAreaCritical }
  | { type: 'attackCheck'; attack: AttackCheck; crowdTargets?: number[] }
  | { type: 'crowdSkip'; actor: number }
  | { type: 'attackReroll'; key: string; face: number }
  | { type: 'attackDamage'; key: string; damage: NonNullable<AttackCheck['damage']> }
  | { type: 'fisticuffsDie'; key: string; faces: number[]; benefit?: CriticalBenefit }
  | { type: 'fisticuffsChoice'; key: string; choice: FisticuffsChoice; damage?: NonNullable<AttackCheck['damage']> }
  | { type: 'attackApply'; key: string; acted: boolean; zombie?: 'protect' | 'sunlight'; relentless?: number[]; captiveRelentless?: number[]; shove?: ShoveChoice }
  | { type: 'checkRoll'; roll: CheckRoll; pressureKey?: string; spareLockpick?: true; forageAssistants?: string[] }
  | { type: 'recruitSearch'; draw: RecruitDraw }
  | { type: 'namedIceguard'; face: number }
  | { type: 'dragonSpoils'; draws: DragonSpoil[]; pack?: true }
  | { type: 'dragonLoot'; hero?: string }
  | { type: 'mistSpoils'; faces: number[] }
  | { type: 'mistLoot'; hero?: string }
  | { type: 'recruitAccept'; offer: string; hero: string; captainAncestry?: string }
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
type HeldEncounter = EncounterRolls & { movement?: CombatMovement; tactical?: GmEncounter; tacticalParty?: string[]; chamberRolls?: number[]; mawRolls?: number[]; warband?: WarbandDraw; roundWards?: RoundWards; roundBlinks?: RoundBlinks; spellHeroConditions?: HeroSpellCondition[]; objectHolds?: ObjectHold[]; objectTints?: ObjectTint[]; spellProtections?: SpellProtection[]; spellSpeeds?: SpellSpeed[]; frozenWater?: FrozenWater[]; aquaPools?: AquaPool[]; sludge?: SludgePatch[]; polymorph?: FormDuration[]; beastRecharges?: BeastRecharge[]; beastArea?: BeastAreaCheck }
type TunnelThreat = HeldEncounter & { id: number; position: number; roster: EnemyGroup[]; moraleChecks?: string[] }
type TunnelClearance = { exit?: string; threats: TunnelThreat[]; cleared: number }
type SurpriseReview = { actors: Extract<Command, { type: 'beginSurprise' }>['actors']; rolls: CheckRoll[] }
type BridgeBlockade = { companySize: number; held?: HeldEncounter; roster?: EnemyGroup[]; moraleChecks?: OppositionTurn['checked'] }
type BanditChallenge = { chief: boolean; followers: number }
type RetreatEdge = 'west' | 'east' | 'north' | 'south'
type WildernessFollowup = { faces: number[]; checks?: CheckRoll[]; searchRoll?: number; enemiesOnly?: true; npcRerolls?: number }

type Pending = Omit<Start, 'type'> & HeldEncounter & { banditEntryEdges?: Record<number, RetreatEdge>; banditWithdrawn?: number[]; treantCampRoll?: [number, number]; merchantRaidRoll?: [number, number]; merchantRaidKey?: string; wolfMenaceKey?: string; trialChampion?: string; crowdControl?: CrowdControlOffer[]; crowdResume?: AttackCheck; crowdPushes?: CrowdPush[]; surprise?: SurpriseReview; npc?: NpcDraw; roadMarketQuote?: RoadMarketQuote; merchantChest?: MerchantChest; hollowTree?: { face?: number; silver?: number; hero?: string; key?: string }; packLoss?: PackLoss; beggarRisk?: number; beggarGift?: { hero: string; amount: number; key: string }; shackledDecision?: ShackledDecision; treantHand?: { actor: string; greeted: boolean }; hungryMire?: HungryMire; dwarvenHospitality?: true; animalRescue?: AnimalRescue; bloodTrail?: BloodTrail; wildernessSupply?: SupplyDraw; supplyRetries?: number; wildernessConflict?: WildernessConflict; wildernessFollowup?: WildernessFollowup; baraldakSeen?: true; silentHut?: { face?: number; trapCleared?: true }; gatheringBonus?: true; mining?: Mining; itemUse?: CombatUseResult; glyphs?: CombatGlyph[]; glyphReview?: GlyphPrepare; turnBurns?: BurnedTurns; burnReview?: HeroBurnResult; roundImbues?: WeaponImbue[]; wildernessChoice?: WildernessChoice; settlementSkirmish?: SettlementSkirmish; merchantStock?: MerchantStock; mistSpoils?: number[]; mistLoot?: { hero?: string }; tunnelThreat?: number; forageAssistants?: string[]; xryWager?: { hero: string; silver: number; key: string }; xryOpened?: true; xryFree?: true; mediationTerms?: MediationApproach; missingEscort?: boolean; redSearch?: TrailDraw[]; wood?: { assistants: string[]; saves?: CheckRoll[]; yield?: number; damage?: number; key?: string; dust?: number }; tunnelRoll?: number; tunnelChoice?: 'paid' | 'declined'; dungeonTrap?: { key: string; alarmCount?: number }; lockpick?: { passage: number; key: string; spare?: true }; restPressure?: string; roomSearch?: Omit<RoomSearch, 'check'> & { review?: RoomSearchReview }; tensionWear?: TensionWear; luckReroll?: { key: string; face: number; die?: number; actor?: string }; face?: number; faces?: number[]; settlementRolls?: number[]; survey?: SpecialSurvey; hazard?: Hazard; pickpocketing?: Pickpocketing; treatment?: WoundTreatment; childAid?: { key: string; healer: string; supply: 'bandage' }; childWithoutAid?: true; resolution?: Resolution; check?: CheckRoll; health?: CombatHealthEntry[]; opposition?: OppositionTurn; recruit?: RecruitOffer; named?: NamedIceguard['id']; dragonCount?: number; dragonSpoils?: DragonSpoil[]; dragonSpoilsPack?: true; dragonLoot?: { hero?: string }; fromGuardhouse?: true; journeyReview?: JourneyReview; breatherReview?: BreatherReview; expeditionRolls?: number[]; cursedRoute?: number[]; game?: WildGame; harvest?: Harvest; guardhouseNumber?: number; meatDelivery?: MeatDelivery; attack?: AttackCheck; attacks?: AttackLog[]; spellCast?: TacticalCast; focusedSpells?: FocusSpell[]; mesmerOrders?: MesmerOrder[] }
type Room = HeldEncounter & { robbery?: string; altar?: true; depositedRelics?: string[]; face: number; outcome: Outcome; cleared: boolean; path?: SpecialRoomPath; survey?: SpecialSurvey; search?: RoomSearch; heldRoster?: EnemyGroup[] }
type Dungeon = { style: number; rooms: Room[]; special?: SpecialDungeon; entranceRoom?: Room }
export type Location = {
  placed?: true
  id: string; name: Text; approach?: Text; description: Text; kind: 'settlement' | 'outdoors' | 'site'
  visited: boolean; discoveredRuin?: true; discoveredCavern?: true; oneWayCave?: 'sealed' | 'exit'; destroyedMonolith?: true; hazardous?: boolean; terrain?: HuntTerrain; dungeon?: Dungeon; realm?: Realm; settlementType?: 'city' | 'fortress'; settlement?: Settlement
}
type MissionReward = { silver: number; reputation: number }
type FieldWarbandContract = { issuer: string; destination: string; guardCount?: number; hideout?: HeldEncounter; lootDue?: number; trophies?: number; reward: MissionReward }
type MissionRecord = { id: string; patron?: string; objectiveFound?: boolean; objectiveDone: boolean; status: 'active' | 'succeeded' | 'failed' | 'abandoned'; reputation?: number; paidSilver?: number;
  rewardId?: string; rewardParty?: string[]; rewardXp?: number; rewardPlace?: Text }
export type Mission = MissionRecord & (
  { kind?: undefined; assignment: number; destination?: string; fieldRoom?: number; reward?: MissionReward }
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
type Weather = { code: WeatherCode; origin: string; affected: string[]; sides: 4 | 6; next: number; mist?: true }
export { sessionCriteria }
export type { SessionCriterion }
type SessionAward = { key: string; session: number; answers: SessionCriterion[]; party: string[]; place?: Text }
export type JournalEntry = { site?: string; npc?: NpcDraw; packLoss?: PackLoss; merchantDust?: number; animalNameRoll?: [number, number]; mireDraw?: Pick<HungryMire, 'victim' | 'face' | 'sides'>; merchantChest?: { opening: number; silver?: number; potion?: number }; wildernessChecks?: CheckRoll[]; wildernessSearch?: number; wildernessT2?: { face?: number; npcRerolls?: number; night?: true }; silentHut?: number; wildernessRisk?: number; wildernessRewards?: number[]; mining?: Omit<Mining, 'review'>; supplyChecks?: CheckRoll[]; supplyFaces?: number[]; supplyEquipmentMisses?: number; supplyAssistants?: string[]; supplyBerries?: number; supplyWater?: { face: number; members: string[] }; previousHerbRolls?: number[][]; at: number; session: number; rewardSilver?: { amount: number; party: string[] }; returnedSilver?: { key: string; shares: StolenSilver[] }; elapsed?: number; countdown?: 4 | 6; place?: Text; faces?: number[]; settlementDice?: 6 | 10; rewardDie?: 10; lootDie?: 6 | 10; chamberRolls?: number[]; mawRolls?: number[]; survey?: SpecialSurvey; percentile?: number; settlementEventFaces?: number[]; code?: number; wilderness?: { number: number; page: number }; mistSpoils?: number[]; night?: true; territory?: true; wanderFace?: number; title: Text; detail?: Text; reminder?: Text; id?: ProcedureId; face?: number; result?: number; outcome?: Outcome; ending?: EncounterEnding; check?: CheckRoll; encounterRolls?: EncounterRolls
  redSearch?: TrailDraw[]; forageAssistants?: string[]; wood?: { yield?: number; damage?: number; saves?: CheckRoll[]; assistants: string[] }; roomSearch?: RoomSearch; expeditionRolls?: number[]; warband?: WarbandDraw; breather?: BreatherReview['effects']; tensionEffects?: TensionEffect[]; luckReroll?: { sides: 6 | 20; before: number; after: number }; questAward?: 'legacy' | 'session'; hazard?: { name: string; directHit?: true; sides: number; faces?: number[]; members: ReturnType<typeof hazardJournal> }; patron?: string; actor?: string; effectKey?: string; recruit?: RecruitOffer; dragonSpoils?: DragonSpoil[]; journeyEffects?: JourneyEffect[]; tactical?: { rounds: number; enemies: { name: string; hp: number; maxHp: number }[]; health?: CombatHealthEntry[]; attacks?: AttackLog[]; opposition?: OppositionTurn['log'] }; note?: string; editable?: true }
type Travel = { target: string; distance: number; route?: string[]; warnedShift?: WarnedShift }
export type SoloState = {
  minute: number; session: number; locations: Location[]; current?: string; previous?: string; enteredFrom?: string; inside: boolean; room?: number; eventDue: boolean
  travelCheck?: { from: string; pace: Pace; code?: number; previousTravel?: Travel; warned?: true; newVisits?: string[]; enteredFrom?: string; redSearch?: TrailDraw[]; ulrokTrail?: string[]; ulrokMountains?: true }
  party: string[]; navigator?: string; travel?: Travel; travelShifts: number; journey?: Record<string, JourneyStatus>
  tunnel?: TunnelTransit
  wildernessWander?: { face?: number }
  wildernessGathering?: { event: GatheringEvent; site: string; until: number }
  miningVapours?: Record<string, number>
  wildernessScoutUntil?: number
  wildernessMinstrelsUntil?: number
  fieldDispatches?: FieldDispatch[]
  lostChildren?: LostChildEscort[]
  wolfMenaces?: (WolfMenace & { held?: HeldEncounter })[]
  ulrokTrialPassage?: true
  animalCompanions?: AnimalCompanion[]
  shackledStrength?: ShackledOutcome
  krakuulHp?: number
  treantRequest?: TreantRequest & { held?: HeldEncounter }
  merchantRaids?: (MerchantRaid & { held?: HeldEncounter })[]
  forestEmbrace?: { until: number; guides: string[] }
  iceguards?: string[]
  woodShaken?: Record<string, number>
  missions: Mission[]; reputation: number; pending?: Pending; journal: JournalEntry[]; icemark?: boolean; geographicHome?: string; icemarkReputation?: true; urbanSettlements?: true
  sessionAwards?: SessionAward[]
  clocks: { name: string; segments: number; filled: number }[]; weather: Weather[]
  urbanHistory?: UrbanHistory; detentions?: Record<string, Detention>; bleedingDue?: BleedingDue[]
  settlementArrival?: { site: string; from: string }
  siteVisit?: string
  insideFountain?: true
  refilledTravel?: true
  wandererWarning?: WandererWarning
  tower?: TowerState
  sewerRobberies?: Record<string, SewerRobbery>
  settlementVisits?: Record<string, { hospitalityUntil?: number; entryClosedUntil?: number; stormUntil?: number; alchemist?: AlchemistVisit; cleanup?: SewerCleanup }>
  marketDebt?: MarketDebt
  marketLoanBarred?: true
  guardhouseDraws?: Record<string, number>
  patrons?: SoloStatePatrons; namedIceguards?: NamedSightings; frontierGuard?: NamedIceguard['id']; namedWarbands?: WarbandSightings
  frontierSurvivors?: { site: string; roster: EnemyGroup[] }
  territorialPatrols?: Record<string, { territory: Territory; roster: EnemyGroup[] }>
  bridgeTolls?: Record<string, BridgeBlockade | 'cleared'>
  banditChallenges?: Record<string, BanditChallenge | undefined>
  baraldakOutcome?: 'died' | 'left' | 'joined'
  vengefulDefeated?: true
  artifacts?: string[]; artifactBattles?: Record<string, HeldEncounter>
  consecrations?: Record<string, string[]>
  continualImbues?: WeaponImbue[]
  continualForms?: ContinualForm[]
  forceOfNature?: Record<string, ForceOfNatureRecord>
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
  const mission = state.missions.find(entry => entry.kind === undefined && (entry.destination ?? entry.id) === id)
  const habitat: readonly HuntTerrain[] = ['plains', 'forest', 'hill', 'plains', 'forest', 'hill']
  return mission?.kind === undefined && mission ? habitat[mission.assignment] ?? 'plains' : 'plains'
}
export const hasGeographicRetreat = (id: ProcedureId) =>
  id === 'borderBattle' || id === 'dragonBattle' || id === 'dispatchAmbush' || id !== 'graveyardBattle' && isContractBattle(id) || id === 'event' || id === 'hunt' || id === 'woodcut' || id === 'mine'

export function caveExitHere(state: SoloState) {
  const place = currentLocation(state)
  const dungeon = place?.dungeon
  const room = state.room === undefined ? dungeon?.entranceRoom : dungeon?.rooms[state.room]
  return state.inside && !!place?.oneWayCave && !!room?.cleared && dungeon?.special?.final === (state.room ?? -1)
}

export const caveExitTitle = text('Sair pela câmara final', 'Leave through the final chamber')

export function usesDungeonBacktrack(state: SoloState, id: ProcedureId) {
  return !!state.geographicHome && state.inside && (id === 'explore' || id === 'artifactBattle' || id === 'dungeonContractBattle' || id === 'leave' && !caveExitHere(state))
}

export const dungeonBacktrackTitle = text('Voltar à entrada', 'Return to the entrance')
export const wantedBattleTitle = text('Enfrentar o bandido procurado', 'Face the wanted bandit')

export function retreatDestinations(state: SoloState, id?: ProcedureId) {
  if (!state.geographicHome || state.inside || !id || !hasGeographicRetreat(id)) return []
  if (id === 'event' && (bridgeBlockadeHere(state) || wildernessResult(state)?.number === 50)) {
    const back = bridgeRetreatHex(state)
    return back ? [locationFor(state, back)!] : []
  }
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
  return mission?.kind === 'frostRatPurge' && !sewerCleanupAt(state) ? mission : undefined
}

function heldRoomEncounter(room: Room | undefined, survey: SpecialSurvey) {
  if (room && !room.cleared && (!survey.plague || room.survey?.plague === survey.plague)
    && (!survey.cleanup || room.survey?.cleanup === survey.cleanup)) return room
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
  if (!state.inside || !mission || mission.kind || mission.objectiveDone || (mission.destination ?? mission.id) !== state.current) return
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
  if (!mission.kind) return [mission.destination ?? mission.id]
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

function isOutdoorJourney(state: SoloState) {
  const hex = icemarkLocationHex(state.current)
  return Boolean(state.geographicHome && !state.inside && state.eventDue && state.travelCheck?.code !== undefined
    && currentLocation(state)?.kind === 'outdoors' && hex && isOutdoorIcemarkHex(hex))
}

export function wildernessTerrain(state: SoloState) {
  if (isOutdoorJourney(state)) return huntingTerrain(state)
}

function exposedToMist(state: SoloState) {
  if (state.inside || state.tunnel || state.insideFountain || state.tower?.inside || currentLocation(state)?.kind !== 'outdoors') return false
  const terrain = huntingTerrain(state)
  return terrain !== undefined && terrain !== 'forest'
}

export function canTrackMist(state: SoloState) {
  return isOutdoorJourney(state) && state.travelCheck?.code === 13 && exposedToMist(state)
}

function startMist(state: SoloState): Weather[] {
  const origin = state.current!
  if (state.weather.some(effect => effect.mist && effect.affected.includes(origin))) return state.weather
  return [...state.weather.filter(effect => effect.code !== 13 || effect.origin !== origin),
    { code: 13, origin, affected: [origin], sides: 6, next: state.minute + shiftMinutes, mist: true }]
}

export function icemarkMistAt(state: SoloState) {
  return exposedToMist(state) && (hasWildernessMist(state)
    || state.weather.some(effect => effect.mist && effect.affected.includes(state.current!)))
}

export function mistHindersHero(state: SoloState, hero?: string) {
  return icemarkMistAt(state) && !state.iceguards?.includes(hero ?? '')
}

export function vapoursHinderHero(state: SoloState, hero?: string) {
  return !!hero && (state.miningVapours?.[hero] ?? 0) > state.minute
}

export function mistTravelEncounter(state: SoloState) {
  return isOutdoorJourney(state) && icemarkMistAt(state) && !ulrokReturnHindered(state)
}

const hasMistEncounter = (pending?: Pending) => pending?.id === 'event' && pending.target === 'mist'

export function hasWildernessMist(state: SoloState) {
  return state.pending?.companySize !== undefined && wildernessResult(state)?.number === 46
}

function mistbloods(state: SoloState): EnemyGroup[] {
  const pending = state.pending!
  if (!hasMistEncounter(pending) && !hasWildernessMist(state)) return []
  const count = (pending.companySize ?? 0) - Number(hasWildernessMist(state))
  return count > 0 ? [{ profile: 'mistblood', name: text('Sangue da Névoa', 'Mistblood'), count, undead: true }] : []
}

export function hasMistBattle(state: SoloState) {
  return !!state.pending && mistbloods(state).length > 0
}

export function fallenMistbloods(state: SoloState) {
  return hasMistBattle(state) && state.pending?.resolution?.ending === 'victory'
    ? state.pending.tactical?.enemies.filter(enemy => enemy.profileId === 'mistblood' && enemy.hp === 0).length ?? 0 : 0
}

export function nightTravelEncounter(state: SoloState) {
  // A full Journey ending at dawn was spent traveling at night. A warned encounter interrupts travel at entry.
  const traveledAt = state.travelCheck?.warned ? state.minute : state.minute - shiftMinutes
  return isOutdoorJourney(state) && traveledAt % dayMinutes < shiftMinutes
    && !icemarkMistAt(state) && !ulrokReturnHindered(state)
}

export function warnedEncounterTarget(state: SoloState) {
  if (!state.travelCheck?.warned) return
  if (fixedWildernessEvent(state)) return 'wilderness'
  if (territorialPatrolHere(state)) return 'territory'
  if (mistTravelEncounter(state)) return 'mist'
  if (nightTravelEncounter(state)) return 'night'
  return travelingInForeignTerritory(state) ? 'territory' : 'wilderness'
}

export const hasNightEncounter = (pending?: Pending) => pending?.id === 'event' && pending.target === 'night'
export const hasDayEncounter = (pending?: Pending) => pending?.id === 'event' && pending.target === 'day'
export function daytimeTravelEncounter(state: SoloState) {
  return wildernessTerrain(state) && !nightTravelEncounter(state) && !mistTravelEncounter(state) && !ulrokReturnHindered(state)
}

export function dayNpc(state: SoloState, pending = state.pending) {
  if (pending?.npc && hasDayEncounter(pending)) return t4Npc(pending.npc, pending.companySize!)
}

export function dayNpcOutcome(state: SoloState, pending = state.pending) {
  const npc = dayNpc(state, pending)
  const passed = pending?.check && checkPassed(pending.check)
  if (npc && passed !== undefined) return t4Consequence(npc, passed, pending?.npc?.detail)
}

export function dayNpcLots(state: SoloState) {
  const draw = state.pending?.npc
  return dayNpcOutcome(state) === 'offer' ? t4MarketLots(dayNpc(state)?.key, draw?.trades, draw?.stock) : []
}

export const isDwarvenRoadMarket = (state: SoloState) => wildernessResult(state)?.number === 56

export function roadsideWildernessLots(state: SoloState): readonly NpcLot[] | undefined {
  if (isDwarvenRoadMarket(state)) return dwarvenRoadLots
  if (wildernessResult(state)?.number === 34) return roadMarketLots
}

export function roadsidePurchaseLot(state: SoloState, key: string) {
  if (state.pending?.roadMarketQuote) return
  const lots = roadsideWildernessLots(state) ?? dayNpcLots(state)
  return lots.find(lot => lot.key === key)
}

function dayWarband(state: SoloState, pending: Pending) {
  const terrain = wildernessTerrain(state)
  if (!terrain || pending.face === undefined) return
  const npc = dayNpc(state, pending)
  const draw: WarbandDraw = pending.warband ?? { followers: [], nameSides: 10 }
  const farorn = currentLocation(state)?.name.some(name => /\bFarorn\b/i.test(name))
  const day = daytimeEncounter(terrain, pending.companySize!, pending.face, farorn)
  const group = npc && (dayNpcOutcome(state, pending) === 'fight' || pending.npc?.decision === 'fight') ? npc : day
  if (!group) return
  return group.family ? { family: group.family, draw, ...infestationRoster(group.family, group.count, draw, territorialSightings(state), 'none') }
    : day && { family: undefined, draw, roster: day.roster, remaining: 0, needsName: false }
}

export function dayEncounterDice(state: SoloState, pending = state.pending) {
  if (!pending || !hasDayEncounter(pending)) return
  if (pending.face === undefined) return { count: 1, sides: 10, step: 'terrain' } as const
  if (pending.face === 2) {
    if (!pending.npc) return { count: 4, sides: 10, step: 'identity' } as const
    const outcome = dayNpcOutcome(state, pending)
    if (outcome === 'offer' && pending.npc.stock === undefined) {
      const table = t4StockTable(dayNpc(state, pending)?.key)
      if (table) return { count: 2, sides: 10, step: 'stock', table } as const
    }
    if (pending.npc.detail === undefined) {
      if (outcome === 'reaction' || outcome === 'gift') return { count: 1, sides: 6, step: outcome } as const
      if (outcome === 'toll' || outcome === 'heal') return { count: 1, sides: 10, step: outcome } as const
    }
  }
  const warband = dayWarband(state, pending)
  if (warband?.remaining) return { count: warband.remaining, sides: 10, step: 'warband' } as const
  if (warband?.needsName) return { count: 1, sides: 10, step: 'name' } as const
}
export const hasTerritorialEncounter = (pending?: Pending) => pending?.id === 'event' && pending.target === 'territory'

export function territorialPatrolHere(state: SoloState) {
  const patrol = !state.inside && state.current ? state.territorialPatrols?.[state.current] : undefined
  if (!patrol || !state.current) return
  const mission = activeMission(state)
  if (battleRouteTargets(state, mission).includes(state.current)
    || dueDispatchAmbush(state, mission) || investigationFoe(state, mission)) return
  return patrol
}

export function travelingInForeignTerritory(state: SoloState) {
  const territory = travelTerritory(state)
  // The chosen captain can be recognized by the Iceguards independently of the Dwarven starting settlement.
  return territory === 'iceguard' && state.iceguards?.includes(state.party[0]!) ? undefined : territory
}

function travelTerritory(state: SoloState) {
  const hex = icemarkLocationHex(state.current)
  if (!hex || !isOutdoorJourney(state) || state.travelCheck?.from === state.current || mistTravelEncounter(state)
    || nightTravelEncounter(state) || ulrokReturnHindered(state)) return
  const mission = activeMission(state)
  if (state.current && battleRouteTargets(state, mission).includes(state.current) || dueDispatchAmbush(state, mission)) return
  // All supported starting settlements are allied Dwarven settlements.
  const territory = icemarkTerritory(hex)
  if (territory && territory !== 'dwarf') return territory
}

function territorialSightings(state: SoloState) {
  const sightings = { ...state.namedWarbands }
  for (const [id, sighting] of Object.entries(state.namedIceguards ?? {})) {
    if (sighting.defeatedAt !== undefined) sightings[id] = sighting
  }
  for (const [site, patrol] of Object.entries(state.territorialPatrols ?? {})) {
    for (const group of patrol.roster) {
      if (group.namedId) sightings[group.namedId] = { at: state.minute, site, sightings: 1, defeatedAt: state.minute }
    }
  }
  return sightings
}

function territorialDraw(state: SoloState, pending: Pending) {
  const territory = travelTerritory(state)
  if (!territory || pending.face === undefined || !pending.companySize) return
  const draw = pending.warband ?? { followers: [] }
  return { territory, draw, ...infestationRoster(territory, Math.max(pending.face, pending.companySize),
    draw, territorialSightings(state), 'none') }
}

function territorialDice(state: SoloState, pending: Pending) {
  if (territorialPatrolHere(state)) return
  if (pending.face === undefined) return { count: 1, sides: 6 as const }
  const draw = territorialDraw(state, pending)
  if (draw?.remaining) return { count: draw.remaining, sides: 10 as const }
  if (draw?.needsName) return { count: 1, sides: 6 as const }
}

function nightDraw(state: SoloState, pending: Pending) {
  const kind = nightKind(pending.face)
  if (!kind || !pending.companySize) return
  const pack = kind === 'undead' ? currentWarband(state, pending)
    : nightPack(kind, pending.companySize, pending.warband?.followers ?? [])
  if (pack) return { kind, ...pack }
}

function nightDice(state: SoloState, pending: Pending): { count: number; sides: 6 | 10 } | undefined {
  if (pending.face === undefined) return { count: 1, sides: 10 }
  const draw = nightDraw(state, pending)
  if (!draw) return
  if (draw.remaining) return { count: draw.remaining, sides: 10 }
  if ('needsName' in draw && draw.needsName) return { count: 1, sides: draw.draw.nameSides ?? 6 }
}

export function treantCampBattle(state: SoloState) {
  return state.pending?.id === 'event' && state.pending.target === 'treantCamp' ? state.treantRequest : undefined
}

function treantBandits(count: number): EnemyGroup[] {
  return [{ profile: 'bandit', count, name: text('Bandido', 'Bandit') }]
}

export function travelEncounterVictory(state: SoloState) {
  const pending = state.pending
  if (!pending?.tactical) return false
  const camp = treantCampBattle(state)
  const roster = camp ? treantBandits(camp.bandits) : hasTerritorialEncounter(pending) ? territorialPatrolHere(state)?.roster ?? territorialDraw(state, pending)?.roster ?? []
    : hasNightEncounter(pending) ? nightDraw(state, pending)?.roster ?? []
      : hasDayEncounter(pending) ? dayWarband(state, pending)?.roster ?? []
        : hasWildernessConflictBattle(state) ? wildernessConflictRoster(state)?.roster ?? [] : mistbloods(state)
  const foes = pending.tactical.enemies.filter(isCombatant)
  return !!roster.length && matchesRoster(foes, roster) && (foes.every(enemy => enemy.hp === 0) || !camp && Boolean(pending.opposition?.routed))
}

function bridgeBlockade(state: SoloState, site?: string) {
  const bridge = site ? state.bridgeTolls?.[site] : undefined
  return bridge === 'cleared' ? undefined : bridge
}

export function bridgeBlockadeHere(state: SoloState) {
  return state.inside ? undefined : bridgeBlockade(state, state.current)
}

function bridgeRetreatHex(state: SoloState) {
  const neighbors = icemarkAdjacent(state.current)
  return [state.enteredFrom, state.previous, state.travelCheck?.from].find(site => site && neighbors.includes(site))
}

export function banditChallengeHere(state: SoloState) {
  if (state.current && !state.inside && !state.tunnel && !state.insideFountain && !state.tower?.inside)
    return state.banditChallenges?.[state.current]
}

function fixedWildernessEvent(state: SoloState) {
  if (bridgeBlockadeHere(state)) return 50
  if (banditChallengeHere(state)) return 54
}

export function wildernessResult(state: SoloState) {
  const pending = state.pending
  if (pending?.id !== 'event' || pending.target !== 'wilderness' && !pending.wildernessFollowup) return
  if (pending.merchantRaidKey) return icemarkWildernessByNumber(75)
  if (pending.wolfMenaceKey) return icemarkWildernessByNumber(109)
  const fixed = pending.target === 'wilderness' && fixedWildernessEvent(state)
  if (fixed) return icemarkWildernessByNumber(fixed)
  const face = pending.silentHut?.face
  if (face !== undefined) return icemarkWildernessByNumber(silentHutEvents[face - 1]!)
  const terrain = wildernessTerrain(state)
  if (terrain) {
    const event = icemarkWildernessEvent(terrain, pending.wildernessFollowup?.faces ?? pending.faces)
    return event?.number === 102 && !pending.wildernessChoice?.note?.trim() && isFarornForest(state.current) ? icemarkWildernessByNumber(115) : event
  }
}

export function localWolfMenace(state: SoloState) {
  return activeWolfMenaces(state).find(hunt => hunt.origin === state.current)
}

function nearestWolfMountain(state: SoloState) {
  if (!state.geographicHome || !state.current) return
  const queue = [state.current]
  const seen = new Set(queue)
  for (let index = 0; index < queue.length; index++) {
    const hex = queue[index]!
    if (huntingTerrain(state, hex) === 'mountain') return hex
    for (const neighbor of icemarkAdjacent(hex).sort()) {
      if (seen.has(neighbor)) continue
      seen.add(neighbor)
      queue.push(neighbor)
    }
  }
}

export const isBanditChallenge = (state: SoloState) => wildernessResult(state)?.number === 54
export const isUlrokTrial = (state: SoloState) => wildernessResult(state)?.number === 114

export function ulrokTrialWon(state: SoloState) {
  const foes = state.pending?.tactical?.enemies
  return !!foes?.some(enemy => enemy.profileId === youngUlrokProfile && enemy.hp === 0)
}

export function tacticalCompany(state: SoloState) {
  return isBanditChallenge(state) && state.pending?.wildernessConflict?.approach === 'duel' ? state.party.slice(0, 1) : state.party
}

function banditChallengeGroup(state: SoloState): BanditChallenge {
  return banditChallengeHere(state) ?? { chief: true, followers: (state.pending?.companySize ?? state.party.length) + 2 }
}

function banditChallengeRoster(state: SoloState): EnemyGroup[] {
  const { chief, followers } = banditChallengeGroup(state)
  const roster: EnemyGroup[] = chief ? [{ profile: 'commander', name: text('Chefe Bandido', 'Bandit Chief'), count: 1 }] : []
  if (state.pending?.wildernessConflict?.approach !== 'duel' && followers) roster.push(...treantBandits(followers))
  return roster
}

function distanceToBanditEdge(board: GmEncounter, token: GmToken, edge: RetreatEdge): number {
  if (edge === 'west') return token.x
  if (edge === 'east') return board.columns - token.x - (token.width ?? 1)
  if (edge === 'north') return token.y
  return board.rows - token.y - (token.height ?? 1)
}

function banditEntryEdges(board: GmEncounter, recorded: Pending['banditEntryEdges'] = {}) {
  const edges = { ...recorded }
  for (const token of board.tokens) {
    if (token.heroId === undefined || edges[token.heroId]) continue
    const sides: RetreatEdge[] = ['west', 'east', 'north', 'south']
    edges[token.heroId] = sides.reduce((nearest, edge) =>
      distanceToBanditEdge(board, token, edge) < distanceToBanditEdge(board, token, nearest) ? edge : nearest)
  }
  return edges
}

function heroAtBanditEntry(pending: Pending, actor: number) {
  const board = pending.tactical
  const marker = board?.tokens.find(token => token.heroId === actor)
  if (!board || !marker) return false
  const edge = pending.banditEntryEdges?.[actor]
  return !!edge && distanceToBanditEdge(board, marker, edge) === 0
}

export function banditRetreatReady(state: SoloState) {
  const pending = state.pending
  if (!pending?.tactical || !isBanditChallenge(state)) return false
  return !!pending.banditWithdrawn?.length && !pending.tactical.tokens.some(token => token.heroId !== undefined)
}

export function banditWithdrawalOptions(state: SoloState) {
  const pending = state.pending
  if (!pending?.tactical || !isBanditChallenge(state) || pending.opposition?.turn || pending.opposition?.routed
    || pending.attack || pending.spellCast || pending.crowdControl || pending.itemUse || pending.glyphReview || pending.burnReview
    || pending.resolution || travelEncounterVictory(state)) return []
  const board = pending.tactical
  return board.heroIds.filter(actor => heroAtBanditEntry(pending, actor)
    && !board.acted?.heroIds.includes(actor) && !movementSpentAction(board, pending.movement, actor))
}

export function wildernessCaveChoice(state: SoloState) {
  const event = wildernessResult(state)
  if (event?.number === 23 || event?.number === 80 && !state.pending?.wildernessConflict) return { found: true }
  if (event?.number !== 73 || state.pending?.check) return
  const check = state.pending?.wildernessSupply?.checks[0]
  if (check) return { found: checkPassed(check) }
}

export function wildernessSupplySpec(state: SoloState) {
  const event = wildernessResult(state)
  if (event && state.pending?.target === 'wilderness' && !state.pending.wildernessConflict
    && !triggeredSearchHazard(event.number, state.pending.wildernessSupply) && (event.number !== 67 || state.pending.silentHut?.trapCleared)) return wildernessSupplyEvents[event.number]
}

export function wildernessHazardSpec(state: SoloState): (import('./icemark-wilderness-supplies').HazardSpec & { sides?: 3; victim?: string; venom?: true }) | undefined {
  const event = wildernessResult(state)
  if (!event || state.pending?.silentHut?.trapCleared) return
  const mire = state.pending?.hungryMire
  if (event.number === 70 && mire?.failure) return { ...hungryMireThorns, victim: mire.victim }
  const chest = state.pending?.merchantChest
  if (event.number === 62 && chest && merchantChestBite(chest)) return { ...merchantChestSnake, victim: chest.opener }
  const strength = state.pending?.animalRescue?.strength
  if (event.number === 44 && strength && !checkPassed(strength)) return { ...wolfBite, victim: strength.actor! }
  const spec = wildernessHazardEvents[event.number]
  if (!spec?.directHit && !spec?.exposesSearchParty || triggeredSearchHazard(event.number, state.pending?.wildernessSupply)) return spec
}

export function wildernessConflictSpec(state: SoloState) {
  const event = wildernessResult(state)
  if (!event || state.pending?.target !== 'wilderness' || wildernessSupplySpec(state)) return
  const spec = wildernessConflicts[event.number]
  if (event.number === 111 && spec && state.ulrokTrialPassage) return { ...spec, choices: ['ignore'] as const, check: undefined,
    description: text('Os guardas reconhecem a companhia da Prova de Força e abrem caminho.',
      'The guards recognize the company from the Trial of Strength and give way.') }
  if (event.number === 75 && !state.pending.merchantRaidKey || event.number === 109 && !state.pending.wolfMenaceKey) return
  if (spec?.family === 'vengeful' && state.vengefulDefeated) return { ...spec, choices: ['ignore'] as const,
    description: text('O Vingativo já foi derrotado. A companhia pode seguir viagem.',
      'The Vengeful has already fallen. The company can continue traveling.') }
  if (spec?.family === 'treants' && state.pending.wildernessConflict?.checks.some(roll => !checkPassed(roll)))
    return { ...spec, description: text('O Treant chama os outros. Galhos se movem entre as árvores e os Entes fecham a passagem.',
      'The Treant calls to the others. Branches stir among the trees and the Treants block the way.') }
  if (event.number === 57 && spec) {
    const pilgrims = state.pending.wildernessConflict
    if (pilgrims?.approach === 'negotiate' && pilgrims.checks.some(roll => !checkPassed(roll))) return { ...spec, risk: [1, 2, 3],
      ...((pilgrims.risk ?? 6) <= 3 && { description: text('A conversa falha e os peregrinos avançam com as armas em punho.',
        'The conversation breaks down and the pilgrims advance with weapons drawn.') }) }
    if (pilgrims?.approach === 'refuse' && pilgrims.checks.some(checkPassed)) return { ...spec,
      description: text('Os peregrinos reconhecem a companhia pela dívida vencida e avançam para cobrar.',
        'The pilgrims recognize the company by its overdue debt and advance to collect.') }
  }
  if (event.number === 58 && !state.pending.wildernessConflict) return
  if (event.number === 18 && (!state.pending.baraldakSeen || state.baraldakOutcome)) return
  if (event.number === 54 && spec && !banditChallengeGroup(state).chief) return { ...spec, choices: ['refuse'] as const,
    description: text('Os bandidos sobreviventes voltam a barrar a estrada.', 'The surviving bandits block the road again.') }
  if (event.number === 38 && spec && state.iceguards?.includes(state.party[0]!)) return { ...spec, choices: ['ignore'] as const,
    description: text('O bando reconhece a capitã ou o capitão como Guarda do Gelo. As aves dão uma volta e se dispersam.',
      'The flock recognizes the captain as an Iceguard. The birds circle once and scatter.') }
  if (event.number === 19 && spec && !wildernessNightfall(state)) return { ...spec, choices: ['ignore'] as const,
    description: text('Ossos e restos ainda frescos de Skraeth’khar estão espalhados pela trilha.',
      'Bones and fresh Skraeth’khar remains are scattered along the trail.') }
  if (event.number === 80 && spec) {
    const camp = state.pending.wildernessConflict
    if (!camp) return
    return { ...spec, family: caveResidentFamily(camp.risk ?? 1) }
  }
  if (spec?.toll !== 'bridge') return spec
  if (state.current && state.bridgeTolls?.[state.current] === 'cleared') return { ...spec, choices: ['ignore'] as const,
    description: text('A ponte está livre. A companhia pode atravessá-la.', 'The bridge is clear. The company can cross.') }
  if (bridgeBlockadeHere(state)) return { ...spec, choices: ['refuse', 'turnBack'] as const,
    description: text('Os guardas ainda bloqueiam a ponte. Para atravessar, será preciso derrotar o bando.',
      'The guards still block the bridge. The company must defeat them to cross.') }
  return spec
}

function recordWildernessCave(state: SoloState, place: Location, event: { number: number; title: Text }) {
  const ordinary = event.number === 80
  const cave: Location = { ...place, name: event.title, kind: 'site', discoveredCavern: true, visited: true,
    ...(ordinary ? { description: text('Uma caverna que pode servir de abrigo.', 'A cave that can provide shelter.') }
      : { oneWayCave: 'sealed' as const, description: text('Caverna com saída pela câmara final.', 'Cave with an exit in the final chamber.') }) }
  return state.locations.some(location => location.id === place.id) ? updateLocation(state, cave) : [...state.locations, cave]
}

function followWildernessEncounter(state: SoloState, pending: Pending, draw: SupplyDraw, enemiesOnly?: true): Pending {
  return { ...pending, target: nightTravelEncounter(state) ? 'night' : 'day', companySize: pending.companySize ?? draw.members.length,
    faces: undefined, face: undefined, check: undefined, wildernessSupply: undefined,
    wildernessFollowup: { faces: pending.faces!, checks: draw.checks, searchRoll: draw.searchRoll, enemiesOnly } }
}

function wildernessFollowupJournal(state: SoloState) {
  const pending = state.pending
  const followup = pending?.wildernessFollowup
  const event = followup && wildernessResult(state)
  if (event && pending && followup) return {
    wilderness: { number: event.number, page: event.page },
    face: undefined,
    faces: followup.faces,
    wildernessChecks: followup.checks,
    wildernessSearch: followup.searchRoll,
    wildernessT2: { face: pending.face, npcRerolls: followup.npcRerolls, night: hasNightEncounter(pending) ? true as const : undefined },
  }
}

export function wildernessConflictPlan(state: SoloState) {
  const spec = wildernessConflictSpec(state)
  const conflict = state.pending?.wildernessConflict
  if (!spec || !conflict) return
  return conflictCheck(spec, conflict.approach)
}

export function wildernessNightfall(state: SoloState) {
  const minute = state.minute % dayMinutes
  return minute >= 3 * shiftMinutes || minute < shiftMinutes
}

export function wildernessConflictOutcome(state: SoloState) {
  const spec = wildernessConflictSpec(state)
  const conflict = state.pending?.wildernessConflict
  if (!spec || !conflict || state.pending?.luckReroll || conflict.checks.length < conflict.actors.length) return
  if (wildernessPaymentDue(spec, conflict)) return conflict.settled ? 'avoid' : undefined
  if (conflict.approach === 'turnBack') return 'retreat'
  if (spec.family === 'redDragons' && conflict.approach === 'wait') return 'pass'
  if (conflict.approach === 'ignore' || spec.nightfall && !wildernessNightfall(state)) return 'pass'
  if (spec.risk) {
    if (conflict.risk === undefined) return
    return spec.risk.includes(conflict.risk) ? 'fight' : 'avoid'
  }
  if (conflictCheck(spec, conflict.approach) && conflict.checks.length && conflict.checks.every(checkPassed)) return 'avoid'
  if (spec.family === 'skeletonWarriors' && !wildernessNightfall(state)) return 'pass'
  return 'fight'
}

function wildernessPaymentDue(spec: NonNullable<ReturnType<typeof wildernessConflictSpec>>, conflict: WildernessConflict) {
  return conflict.approach === 'pay' || conflict.approach === 'negotiate' && conflict.checks.length > 0
    && (spec.toll === 'bridge' || spec.toll === 'crossroads' && conflict.checks.some(check => !checkPassed(check)))
}

export function wildernessToll(state: SoloState) {
  const spec = wildernessConflictSpec(state)
  if (spec?.toll === 'rider') return 5
  if (spec?.toll === 'bridge') {
    const negotiation = state.pending?.wildernessConflict?.checks[0]
    return negotiation ? checkPassed(negotiation) ? 5 : 15 : 10
  }
  if (spec?.toll === 'crossroads') {
    const failed = state.pending?.wildernessConflict?.checks.some(check => !checkPassed(check))
    return (failed ? 3 : 2) * (state.pending?.companySize ?? state.party.length)
  }
}

export function reviewsWildernessVictory(state: SoloState) {
  const spec = wildernessConflictSpec(state)
  return !!(state.pending?.wolfMenaceKey || spec?.victoryReward || spec?.victorySearch || spec?.family === 'hungerCrows' || spec?.family === 'treants')
}

export function wildernessConflictTransfer(state: SoloState) {
  const conflict = state.pending?.wildernessConflict
  const spec = wildernessConflictSpec(state)
  if (!conflict || !spec || conflict.settled) return
  if (wildernessPaymentDue(spec, conflict)) {
    return { kind: 'silver' as const, amount: -wildernessToll(state)! }
  }
  const victorious = state.pending?.resolution?.ending === 'victory'
  if (victorious && spec.family === 'vengeful' && (!state.pending?.tactical || !vengefulSlain(state.pending.tactical))) return
  if (victorious && spec.family === 'hungerCrows') {
    const count = fallenHungerCrows(state.pending?.tactical)
    if (count) return { kind: 'crowSpoils' as const, count, sides: 6 as const, amount: conflict.rewards?.length, faces: conflict.rewards }
  }
  if (victorious && spec.family === 'treants') {
    const count = fallenIcemarkTreants(state.pending?.tactical)
    if (count) return { kind: 'treantSpoils' as const, count, sides: 10 as const, amount: conflict.rewards?.length, faces: conflict.rewards }
  }
  if (victorious && state.pending?.wolfMenaceKey) {
    const count = state.pending.tactical?.enemies.filter(enemy => isCombatant(enemy) && enemy.hp === 0).length ?? 0
    if (count) return { kind: 'wolfSpoils' as const, count, sides: 6 as const, amount: conflict.rewards?.length, faces: conflict.rewards }
  }
  const reward = victorious
    ? spec.victorySearch ? wildernessSearchReward(spec.victorySearch, conflict.search) : spec.victoryReward
    : wildernessConflictOutcome(state) === 'avoid' ? spec.successReward : undefined
  if (reward) {
    if ('amount' in reward) return reward
    return { ...reward, amount: conflict.rewards?.reduce((sum, face) => sum + face, 0) }
  }
}

export function wildernessCraftMaterials(transfer: ReturnType<typeof wildernessConflictTransfer>) {
  if (transfer?.kind === 'crowSpoils' && transfer.faces) return hungerCrowSpoils(transfer.faces)
  if (transfer?.kind === 'treantSpoils' && transfer.faces) return icemarkTreantSpoils(transfer.faces)
  if (transfer?.kind === 'wolfSpoils' && transfer.faces) return wolfCraftMaterials(transfer.faces)
}

function wildernessConflictRoster(state: SoloState) {
  const pending = state.pending
  const spec = wildernessConflictSpec(state)
  if (!pending || !spec || wildernessConflictOutcome(state) !== 'fight') return
  if (isBanditChallenge(state)) return { roster: banditChallengeRoster(state), remaining: 0 }
  if (isUlrokTrial(state)) return { roster: [{ profile: youngUlrokProfile, name: youngUlrokName, count: 1, morale: null }], remaining: 0 }
  const bridge = spec.toll === 'bridge' ? bridgeBlockadeHere(state) : undefined
  if (bridge?.roster) return { roster: bridge.roster, remaining: 0 }
  const count = (bridge?.companySize ?? pending.companySize ?? state.party.length) + (spec.extraFoes ?? 0)
  const draw: WarbandDraw = pending.warband ?? { followers: [], ...(spec.family === 'troll' && { nameSides: 10 }) }
  if (spec.family === 'skeletonWarriors') return { roster: [{ profile: skeletonWarriorProfile, name: skeletonWarriorName, count, morale: null }], remaining: 0 }
  if (spec.family === 'redDragons') return { roster: [{ profile: dragonProfile, name: redDragonName, count, morale: null }], remaining: 0 }
  if (spec.family === 'rimehorns') return { roster: [{ profile: 'rimehorn', name: rimehornName, count }], remaining: 0 }
  if (spec.family === 'wolves') return wolfPack(count, draw.followers, true)
  if (spec.family === 'direWolves') return { roster: [{ profile: 'wolf-icemark-dire', name: text('Lobo atroz', 'Dire Wolf'), count }], remaining: 0 }
  if (spec.family === 'nightleeches') return { roster: [{ profile: 'leech-giant', name: text('Sanguessuga noturna', 'Nightleech'), count }], remaining: 0 }
  if (spec.family === 'frostRats') return frostRatRoster(count, draw.followers)
  if (spec.family === 'hungerCrows') return hungerCrowRoster(count, draw.followers, pending.wildernessConflict?.reinforcements)
  if (spec.family === 'skulkrinHunters') return { roster: [{ profile: 'archer', name: text('Caçador Skulkrin', 'Skulkrin Hunter'), count }], remaining: 0 }
  if (spec.family === 'vengeful') return { roster: vengefulRoster(count), remaining: 0 }
  if (spec.family === 'treants') {
    const farorn = wildernessResult(state)?.number === 115
    return { roster: [{ profile: farorn ? farornTreant : fangrimTreant, name: treantName(farorn), count, morale: null }], remaining: 0 }
  }
  if (spec.family === 'gnashers') return corruptedPack(1, count, draw.followers)
  const rolls = spec.forcedRole ? { ...draw, followers: [spec.forcedRole, ...draw.followers] } : draw
  const group = infestationRoster(spec.family, count, rolls, state.namedWarbands, spec.chief ? 'leader' : 'none')
  return { ...group, family: spec.family, draw }
}

export function wildernessAlly(state: SoloState) {
  if (wildernessResult(state)?.number === 18 && hasWildernessConflictBattle(state)) return baraldakAlly()
}

export function krakuulWaitsOutside(state: SoloState) {
  const place = currentLocation(state)
  if (state.travel || !place?.settlementType) return false
  return !state.inside || ordinaryDungeonType(state.current, dungeonDiscovery(place)) !== 'sewer'
}

function companyFollowers(state: SoloState, includeWaiting = false): (Omit<SupportingCreature, 'name'> & { name: Text; hp: number })[] {
  const animals = (state.animalCompanions ?? []).map(animalCompanion)
  if (state.krakuulHp === undefined) return animals
  const waits = krakuulWaitsOutside(state)
  return waits && !includeWaiting ? animals : [...animals, { ...krakuulAlly(state.krakuulHp), hp: waits ? 0 : state.krakuulHp }]
}

export function encounterAllies(state: SoloState): (Omit<SupportingCreature, 'name'> & { name: Text })[] {
  if (isUlrokTrial(state)) return []
  const campAlly = wildernessAlly(state)
  const allies = [...settlementDefenders(state.pending?.settlementSkirmish), ...(campAlly ? [campAlly] : [])]
  if (isBanditChallenge(state) && state.pending?.wildernessConflict?.approach === 'duel') return allies
  const board = state.pending?.tactical
  const companions = companyFollowers(state)
  if (!companions.length) return allies
  if (board) return [...allies, ...companions.filter(ally => board.enemies.some(enemy => enemy.namedId === ally.namedId))]
  const encounter = prompt(state)?.encounter
  const hostileCount = encounter?.roster?.reduce((total, group) => total + group.count, 0) ?? encounter?.count ?? 0
  const slots = Math.max(0, gmLimits.enemies - hostileCount - allies.length - Number(!!ulrokHunterSetup(state)))
  return [...allies, ...companions.filter(ally => ally.hp > 0).slice(0, slots)]
}

function wildernessConflictSearchPending(state: SoloState) {
  const pending = state.pending
  return pending?.resolution?.ending === 'victory' && pending.wildernessConflict?.search === undefined
    && !!wildernessConflictSpec(state)?.victorySearch
}

export function wildernessConflictDice(state: SoloState) {
  const conflict = state.pending?.wildernessConflict
  if (!conflict) return
  if (wildernessConflictSearchPending(state)) return { count: 1, sides: 6 as const, step: 'search' as const }
  if (wildernessConflictSpec(state)?.risk && conflict.approach !== 'pay' && conflict.approach !== 'ignore' && conflict.risk === undefined)
    return { count: 1, sides: 6 as const, step: 'risk' as const }
  const transfer = wildernessConflictTransfer(state)
  if (transfer && 'sides' in transfer && transfer.amount === undefined)
    return { count: transfer.count, sides: transfer.sides, step: 'reward' as const }
  const group = wildernessConflictRoster(state)
  if (group?.remaining) return { count: group.remaining, sides: 10 as const, step: 'roster' as const }
  if (group && 'draw' in group && group.needsName) return { count: 1, sides: group.draw.nameSides ?? (6 as const), step: 'name' as const }
}

export function hasWildernessConflictBattle(state: SoloState) {
  const step = wildernessConflictDice(state)?.step
  return wildernessConflictOutcome(state) === 'fight' && step !== 'roster' && step !== 'name'
}

export function requiresOpeningSurprise(state: SoloState) {
  return miningAmbush(state) || hasWildernessConflictBattle(state) && !!wildernessConflictSpec(state)?.surprise
}

export function activeWildernessGathering(state: SoloState) {
  const found = state.wildernessGathering
  if (found && found.site === state.current && found.until > state.minute && !state.inside) return wildernessGatheringEvents[found.event]
}

function isOnForestHex(state: SoloState, id = state.current) {
  return huntingTerrain(state, id) === 'forest' && !locationFor(state, id)?.settlementType
}

export function forestGuides(state: SoloState) {
  if (!state.inside && !state.tunnel && isOnForestHex(state) && state.forestEmbrace && state.minute < state.forestEmbrace.until)
    return state.forestEmbrace.guides.filter(id => state.party.includes(id))
  return []
}

function forestAppliesToCheck(state: SoloState, roll: CheckRoll) {
  if (!roll.actor || !forestGuides(state).includes(roll.actor)) return false
  if (isSurvivalCheck(roll.kind) || roll.kind === 'challenge' && roll.skill === 'survival' && !roll.spell) return true
  if (roll.kind === 'wildernessSkill') {
    const conflict = state.pending?.wildernessConflict
    const spec = conflict && wildernessConflictSpec(state)
    return spec && conflict ? conflictCheck(spec, conflict.approach)?.attribute === 'survival'
      : !!state.pending?.animalRescue?.taming || wildernessSupplySpec(state)?.check?.attribute === 'survival'
        || wildernessResult(state)?.number === 109 && !state.pending?.wolfMenaceKey
  }
  return false
}

export function wildernessSupplyDice(state: SoloState) {
  const spec = wildernessSupplySpec(state)
  const draw = state.pending?.wildernessSupply
  if (!spec || !draw) return []
  const dice = supplyDice(spec, draw, draw.members.length)
  if (!draw.faces) return dice
  return wildernessHerbReroll(state) ? dice.filter(roll => roll.kind === 'herbType') : []
}

export function wildernessSupplyReview(state: SoloState) {
  const spec = wildernessSupplySpec(state)
  const draw = state.pending?.wildernessSupply
  const outcome = spec && draw && supplyOutcome(spec, draw, state.minute)
  if (!outcome?.missedHerbs) return outcome
}

export function wildernessHerbReroll(state: SoloState) {
  const spec = wildernessSupplySpec(state)
  const draw = state.pending?.wildernessSupply
  return !!(spec && draw && supplyOutcome(spec, draw, state.minute)?.missedHerbs)
}

export function wildernessWanderRoutes(state: SoloState) {
  const hex = icemarkLocationHex(state.current)
  if (!hex || !state.wildernessWander) return []
  return [1, 2, 3, 4, 5, 6].flatMap(face => {
    const next = icemarkHexOnRay(hex, face, 1)
    if (!next) return []
    return [{ face, destination: icemarkLocationId(next) }]
  })
}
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
  const paths = specialRoom(place.id, current?.face ?? special.entrance, current?.path?.passage, dungeonDiscovery(place)).passages
    .map((kind, index) => ({ kind, index }))
  const search = (current ?? dungeon.entranceRoom)?.search
  if (roomFind(search?.dice, search?.secret, search?.special)?.revealsSecret) paths.push({ kind: 'locked', index: secretPassage })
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
    && (room.altar || specialRoom(site.id, room.face, room.path?.passage, dungeonDiscovery(site)).altar)
  const mission = activeMission(state)
  const blessing = mission?.kind === 'weaponBlessing' && mission.destination === site.id && !mission.objectiveDone
  const finalAltar = (blessing || mission?.kind === 'forbiddenRelic' && mission.destination === site.id && !mission.objectiveDone)
    && dungeon.special?.final === (state.room ?? -1) && ![dungeon.entranceRoom, ...dungeon.rooms].some(hasAltar)
  if (hasAltar(room) || allowBypass && specialRoom(site.id, room.face, room.path?.passage, dungeonDiscovery(site)).altar || finalAltar) return room
}

export function xryTournamentAt(state: SoloState) {
  if (state.pending?.xryFree) return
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

function inCleanupTreasureRoom(state: SoloState) {
  return !!state.current && !!state.settlementVisits?.[state.current]?.cleanup?.reached
    && currentLocation(state)?.dungeon?.special?.final === (state.room ?? -1)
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
  const type = ordinaryDungeonType(site?.id, dungeonDiscovery(site))
  return type && site?.dungeon?.special?.[type]
}

function ordinaryPopulation(site: Location, survey: SpecialSurvey) {
  if (ordinaryDungeonType(site.id, dungeonDiscovery(site)) === 'sewer') return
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
  const profile = ordinaryOverviewFor(site.id, population, dungeonDiscovery(site)).inhabitants?.profile
  const inhabitant = { bandit: 'bandit', skulkrin: 'goblin', spider: 'spider-giant', skraeth: 'brigand', troll: 'troll' }[family]
  if (profile === inhabitant) return { mission, family }
}

function dungeonSurveyFamily(state: SoloState, site: Location, survey: SpecialSurvey) {
  if (survey.cleanup) return 'bandit'
  if (survey.plague) return 'frostRat'
  if (survey.sewerEncounter) return sewerEnemy(survey.sewerEncounter, survey.sewerKin, site.realm === 'iceguard')
  const clearance = dungeonClearanceAt(state)
  const inhabitants = clearance && dungeonMissionFamily(clearance)
  return survey.warband?.family ?? inhabitants ?? relicRaiders(state, site) ?? earlyContract(state, site, survey)?.family
}

function surveyRoster(state: SoloState, site: Location, survey: SpecialSurvey, count: number, previouslyRevealed = false) {
  const family = previouslyRevealed && !survey.sewerEncounter && !survey.plague && !survey.cleanup ? survey.warband?.family : dungeonSurveyFamily(state, site, survey)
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
  const inhabitants = population ? ordinaryOverviewFor(site.id, population, dungeonDiscovery(site)).inhabitants : undefined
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
  return special?.tension?.danger ?? (site && overview ? ordinaryOverviewFor(site.id, overview, dungeonDiscovery(site)).danger : 3)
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
  if (survey.cleanup) return Math.max(1, survey.members ?? state.party.length)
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
  if (!ordinaryDungeonType(site.id, dungeonDiscovery(site))) return false
  const existing = (dungeon?.rooms ?? []).filter(room => room.path?.passage !== secretPassage)
  const faces = [dungeon?.entranceRoom?.face, ...existing.map(room => room.face), survey.face]
  const exits = faces.reduce<number>((total, face) => total + (face ? specialRoom(site.id, face, undefined, dungeonDiscovery(site)).passages.length : 0), 0)
  return exits <= existing.length + Number(!survey.entrance)
}

export function chamberRobbery(state: SoloState, pending = state.pending) {
  const survey = pending?.survey
  const site = currentLocation(state)
  const robbery = sewerRobberyAt(state)
  if (!robbery || !site || !survey || survey.tension || survey.secretRoom) return
  const final = survey.known === undefined ? finalSurveyRoom(site, survey) : site.dungeon?.special?.final === survey.known
  return final ? robbery : undefined
}

function robberyRoster(robbery: SewerRobbery): EnemyGroup[] {
  const leader: EnemyGroup = { profile: 'commander', name: text('Chefe Bandido', 'Bandit Chief'), count: 1 }
  return robbery.size > 1 ? [leader, { profile: 'bandit', name: text('Capanga Bandido', 'Bandit Thug'), count: robbery.size - 1 }] : [leader]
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
  if (ordinaryDungeonType(site.id, dungeonDiscovery(site)) === 'sewer' && !survey.plague && !survey.cleanup) {
    if (!survey.sewerEncounter) return { key: 'sewerEncounter', count: 1, sides: 10 }
    if (!sewerHostile(pending)) return
  }
  if (!survey.count && !survey.cleanup) return { key: 'count', count: 1, sides: 6 }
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
  if (revisit && chamberRobbery(state, pending) || heldRoomEncounter(room, survey)) return
  if (survey.cleanup && room?.heldRoster?.length) return dungeonEnemiesRoll(state, pending, site)
  const mission = activeMission(state)
  const objective = isDungeonMission(mission) && !requiresDungeonClearance(mission) && !mission.defeated && (!isLastChamberRecovery(mission) || !mission.objectiveDone) && mission.destination === site.id
  if (revisit && (objective && dungeon?.special?.final === survey.known || templeDragonEncounter(state, site, survey))) return
  const ordinary = ordinaryDungeonType(site.id, dungeonDiscovery(site))
  if (ordinary && (survey.entrance || survey.repopulate) && !survey.overview) return { key: 'overview', count: 1, sides: 10 }
  const ordinaryNewRoom = !revisit && !survey.secretRoom
  if (ordinaryNewRoom && !survey.face) return { key: 'face', count: 1, sides: 10 }
  if (ordinaryNewRoom && !survey.size) return { key: 'size', count: survey.entrance ? survey.overview ? ordinaryOverviewFor(site.id, survey.overview, dungeonDiscovery(site)).size : 10 : dungeon!.special!.dice, sides: 6 }
  if (!ordinary && ordinaryNewRoom && !sizeDiceLeft(survey.size!)) return
  if (chamberRobbery(state, pending) || objective && finalSurveyRoom(site, survey) || templeDragonEncounter(state, site, survey)) return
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
  if (state.geographicHome) return icemarkAdjacent(from).filter(id => !settlementEntryClosed(state, id)).map(id => locationFor(state, id)!)
  return state.locations.filter(location => from === crossing
    ? location.id !== crossing : from !== undefined && location.id === crossing)
}

export function legacyTravelDestination(state: SoloState, destination?: string) {
  if (!state.current || !destination || state.current === destination) return
  const neighbors = routeDestinations(state)
  return neighbors.find(place => place.id === destination)?.id
    ?? neighbors.find(place => routeDestinations(state, place.id).some(next => next.id === destination))?.id
}

export function rimehornTrailChoices(state: SoloState, mission = activeMission(state)) {
  return mission?.kind === 'rimehornHunt' ? nearbyRimehornGround(mission.destination, mission.hunted) : []
}

export function trollOfferMountains(state: SoloState) {
  return state.pending?.id === 'fallenMountainOffer' ? distantTrollMountains(state.current).map(place => place.id) : trollMountainsFrom(state.current)
}

export function geographicRoute(state: SoloState, to?: string) {
  return state.travel?.route && state.travel.target === to ? state.travel.route
    : icemarkRoute(state.current, to, id => settlementEntryClosed(state, id) || id !== to && !!bridgeBlockade(state, id))
}

export function forecastIcemarkShift(state: SoloState, route: readonly string[], speed: number, pace: Pace, difficult: boolean) {
  const path = routeBeforeBattle(state, route)
  const travelBudget = travelDistance(escortTravelSpeed(state, speed), false, pace)
  const budget = escortingHerd(state) ? Math.min(travelBudget, icemarkLegUnits) : travelBudget
  const mission = activeMission(state)
  const saved = state.travel?.warnedShift
  const isDifficult = (from: string, to: string) => !!((saved?.difficult ?? difficult)
    || locationFor(state, from)?.hazardous || locationFor(state, to)?.hazardous
    || mission?.kind === 'ulrokRescue' && (verifiedMountainHexes.includes(from) || verifiedMountainHexes.includes(to))
    || stormAffectsRoute(state, from, to))
  const distance = state.travel?.distance ?? 0
  const warning = activeWandererWarning(state)
  if (!saved && !warning) return { ...advanceIcemarkRoute(path, distance, budget, isDifficult), warningTravel: undefined }

  const shift = saved ?? { pace, difficult, total: budget, spent: 0 }
  const elapsedAt = (spent: number) => Math.min(shiftMinutes, Math.ceil(shiftMinutes * spent / shift.total))
  const alreadyElapsed = elapsedAt(shift.spent)
  const missionFights = battleRouteTargets(state, mission)
  let forced = false
  let regular = false
  const progress = advanceIcemarkRoute(path, distance, shift.total - shift.spent, isDifficult, (site, spent) => {
    const hex = icemarkLocationHex(site)
    if (!hex || !isOutdoorIcemarkHex(hex) || locationFor(state, site)?.kind !== 'outdoors' || missionFights.includes(site)) return false
    const enteredAt = state.minute + elapsedAt(shift.spent + spent) - alreadyElapsed
    if (!warning || enteredAt >= warning.until) {
      regular = true
      return false
    }
    forced = !warning.safe
    return forced
  })
  const spent = Math.min(shift.total, shift.spent + progress.spent)
  const minutes = (forced ? elapsedAt(spent) : shiftMinutes) - alreadyElapsed
  return { ...progress, warningTravel: { minutes, forced, regular,
    remainder: forced && !progress.arrived && spent < shift.total ? { ...shift, spent } : undefined } }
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

function battleRouteTargets(state: SoloState, mission?: Mission) {
  return (isMainMission(mission) || isDragon(mission) || mission?.kind === 'purge' || mission?.kind === 'infestation'
    || mission?.kind === 'justice' || mission?.kind === 'iceTrolls' || mission?.kind === 'wolves' || mission?.kind === 'corruptedBeasts' || mission?.kind === 'stones' || mission?.kind === 'wood' && mission.cut < woodQuota || mission?.kind === 'redDragons' && !!mission.destination || mission?.kind === 'fugitive' || mission?.kind === 'missingPerson' || mission?.kind === 'caravan' || mission?.kind === 'frostcrown' || mission?.kind === 'cursedSite' || mission?.kind === 'mountainBounty' || mission?.kind === 'fallenWarrior' || mission?.kind === 'iceMawAttack' || mission?.kind === 'rimehornHunt')
    && !mission.objectiveDone ? missionTargets(state, mission) : []
}

function routeBeforeBattle(state: SoloState, route: readonly string[]) {
  const mission = activeMission(state)
  const targets = battleRouteTargets(state, mission)
  const expiring = isDragon(mission) && mission.securedAt === undefined && mission.deadline <= state.minute + shiftMinutes ? mission.issuer : undefined
  const search = mission?.kind === 'ulrokRescue' && !mission.destination
    ? ulrokMountainEntries(mission, route.slice(route.indexOf(state.current!) + 1)) : []
  const rescue = mission?.kind === 'ulrokRescue' && mission.trail.length + search.length === 3 ? search.at(-1) : undefined
  const battle = route.findIndex((id, index) => index > 0 && (id === rescue || targets.includes(id) || id === expiring
    || !!state.territorialPatrols?.[id] || !!bridgeBlockade(state, id) || !!occupiedByDragons(state, id)))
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
  .filter(id => !state.missions.some(mission => mission.id === id || !mission.kind && mission.destination === id) && !locationFor(state, id)?.dungeon)
  .sort((a, b) => icemarkRoute(state.current, a).length - icemarkRoute(state.current, b).length)[0]

const dueDispatchAmbush = (state: SoloState, mission?: Mission) =>
  mission?.kind === 'dispatch' && !mission.ambushChecked
  && (state.travel || state.travelCheck || currentLocation(state)?.kind !== 'settlement')
  && state.minute >= (Math.floor(mission.acceptedAt / 1440) + 2) * 1440 + shiftMinutes

export const dueWeather = (state: SoloState) => state.weather.find(effect => effect.next <= state.minute)

export function canAdvanceWeather(state: SoloState) {
  const pending = state.pending
  return !pending || pending.id === 'countdown' || !!pending.supplyRetries && !pending.wildernessSupply
}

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

export function usesForagingSickle(state: SoloState) {
  const pending = state.pending
  return pending?.id === 'forage' && pending.target === 'herbs' && (!!pending.gatheringBonus || forageMissionAt(state)?.kind === 'ale')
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

export const woodGathered = (state: SoloState) => (state.pending?.wood?.yield ?? 0) *
  (state.pending?.check?.d20 === 20 ? 2 : 1) * (state.pending?.gatheringBonus ? 2 : 1)

export function miningDice(state: SoloState) {
  const pending = state.pending
  const mine = pending?.mining
  if (!mine || pending.check?.kind !== 'mining' || mine.review || pending.luckReroll) return
  if (checkPassed(pending.check)) {
    if (!pending.faces) return { kind: 'ore', sides: 10, count: 2 } as const
    if (mine.extra === undefined) return { kind: 'quantity', sides: 6, count: 1 } as const
  } else if (pending.face === undefined) return { kind: 'trouble', sides: 10, count: 1 } as const
  else if (mine.extra === undefined) {
    if (pending.face === 1) return { kind: 'ambush', sides: 6, count: 1 } as const
    if (pending.face === 4 || pending.face === 6 || pending.face === 8)
      return { kind: 'damage', sides: pending.face === 8 ? 3 : 6, count: 1 } as const
  }
}

export const miningAmbush = (state: SoloState) =>
  state.pending?.id === 'mine' && miningSpiders(state.pending.face, state.pending.mining?.extra)

export function miningOutcome(state: SoloState) {
  const p = state.pending
  const progress = p?.mining
  if (!p?.check?.actor || !progress || p.luckReroll || miningDice(state)) return
  const face = p.face
  const incident = miningTrouble(face)
  if (miningSpiders(face, progress.extra) || miningSaveKind(face) && !progress.save) return
  const ore = p.faces && miningOre(p.faces)
  const quantity = miningYield(progress, p.check, !!p.gatheringBonus)
  if (!ore && !incident) return
  const damage = face && progress.extra && (face === 8 || progress.save && !checkPassed(progress.save))
    ? miningDamage(face, progress.extra) : 0
  return { hero: p.check.actor, ore, quantity, incident, damage,
    critical: p.check.d20 === 20 || progress.save?.d20 === 20,
    fatigue: face === 5 ? 2 : incident?.kind === 'lost' ? 4 : 0,
    loseFocus: !!damage && !!progress.save && checkTotal(progress.save) <= (progress.save.difficulty ?? 0) - 5,
    vapours: face === 2 && !!progress.save && !checkPassed(progress.save) }
}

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
    const mineSave = p.mining?.save
    if (mineSave?.actor === actor && !p.mining?.review && checkPassed(mineSave) === false) {
      if (die === undefined) return { hero: actor, before: mineSave.d20, sides: 20 as const }
      if (die === 1 && mineSave.adjustment) return { hero: actor, before: Math.abs(mineSave.adjustment), sides: 6 as const }
      return
    }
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
    || roll?.kind === 'sewerInfluence' && !p.survey?.count || roll?.kind === 'mediation' || roll?.kind === 'settlementSearch'
    || roll?.kind === 'settlementInfluence') && roll?.actor && checkPassed(roll) === false) {
    if (die === undefined) return { hero: roll.actor, before: roll.d20, sides: 20 as const }
    if (die === 1 && roll.adjustment) return { hero: roll.actor, before: Math.abs(roll.adjustment), sides: 6 as const }
  }
  if ((roll?.kind === 'foraging' || roll?.kind === 'tunnelCamp' || roll?.kind === 'mining') && roll.actor && p.face === undefined && checkPassed(roll) === false) {
    if (die === undefined) return { hero: roll.actor, before: roll.d20, sides: 20 as const }
    if (die === 1 && roll.adjustment) return { hero: roll.actor, before: Math.abs(roll.adjustment), sides: 6 as const }
  }
  if (roll?.actor && (roll.kind === 'disarm' && !p.survey?.trap || roll.kind === 'survival' || roll.kind === 'ulrokTracks' || roll.kind === 'herdCare' || roll.kind === 'roomSearch' && !p.roomSearch?.review || roll.kind === 'dungeonRest' && !p.journeyReview || roll.kind === 'lockpick' || roll.kind === 'pickpocket' && !p.face || roll.kind === 'childMedicine' || roll.kind === 'surprise' || roll.kind === 'npcInfluence' && !p.npc?.detail || roll.kind === 'wildernessSkill' || roll.kind === 'wildernessWill' || roll.kind === 'wildernessReflex')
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
  .flatMap(entry => entry.site === state.current && entry.releaseAt !== undefined && entry.releaseAt > state.minute ? [entry.releaseAt] : [])
  .sort((a, b) => a - b)[0]

export const settlementPrisoners = (state: SoloState) => Object.entries(state.detentions ?? {})
  .flatMap(([hero, entry]) => entry.site === state.current && 'bail' in entry ? [hero] : [])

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
  if (!state.insideFountain && !state.tower?.inside && dragonBattleAt(state)) return state.party.length ? ['dragonBattle'] : []
  if (dueWeather(state)) return ['countdown']
  if (state.tunnel) {
    if (tunnelExit(state.tunnel) && !tunnelThreatAhead(state)) return ['exitTunnel', 'loseTunnel']
    if (!state.party.length) return ['loseTunnel']
    if (state.tunnel.campDue) return ['tunnelCamp', 'loseTunnel']
    return state.tunnel.returning ? ['tunnelTravel', 'tunnelCamp', 'loseTunnel'] : ['tunnelTravel', 'tunnelCamp', 'turnTunnel', 'loseTunnel']
  }
  if (!state.current) return ['settle', 'free']
  if (fixedWildernessEvent(state)) return state.party.length ? ['event'] : []
  if (state.insideFountain) return ['rest', 'fountainLeave', 'free']
  if (state.tower?.inside) return ['rest', 'towerLeave', 'free']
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
    if (state.settlementArrival?.site === state.current) return ['settlementEvent']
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
    if (current?.oneWayCave && state.room === undefined && current.dungeon?.entranceRoom?.cleared === false) return ['enter']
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
        && ((state.room ?? -1) !== dungeon.special?.final || inCleanupTreasureRoom(state))) actions.push('roomSearch')
      if (state.party.length && fieldObjectiveAt(state, mission)) actions.push('fieldObjective')
      if (dungeonPassages(state).length) actions.push('explore')
      if ((state.room ?? -1) === current.dungeon.special.final && !ordinaryDungeonType(current.id, dungeonDiscovery(current)) && !state.artifacts?.includes(current.id) && state.party.length) actions.push('artifactBattle')
    } else if (current?.dungeon && roomIndex(current.dungeon) < sites[current.dungeon.style]!.rooms.length) actions.push('explore')
    else if (state.geographicHome && current && icemarkChamber(current.id) && !state.artifacts?.includes(current.id) && state.party.length) actions.push('artifactBattle')
    const dungeon = current?.dungeon
    const room = state.room === undefined ? dungeon?.entranceRoom : dungeon?.rooms[state.room]
    const secure = !actions.includes('artifactBattle') && (!room || room.cleared && (room.outcome !== 'bypass' || !room.survey?.count))
    if (canBreathe && secure) actions.push('breather')
    if (state.party.length && dungeon?.special && room?.cleared && secure) actions.push(untilNightfall(state.minute) ? 'dungeonRest' : 'dungeonCamp')
    if (!current?.oneWayCave || state.room !== undefined || caveExitHere(state)) actions.push('leave')
  } else if (territorialPatrolHere(state)) {
    return state.party.length ? ['event'] : []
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
    if (!state.travel && settlementPrisoners(state).length) actions.push('settlementBail')
    if (state.party.length && alchemistHere(state)) actions.push('settlementMerchant')
    if (state.party.length && state.marketDebt?.site === state.current && (!state.travel || state.marketDebt.roadside)) actions.push('repayMarketDebt')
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
    const dungeonType = state.geographicHome ? ordinaryDungeonType(state.current, dungeonDiscovery(current)) : undefined
    if (!state.travel && (dungeonType === 'sewer' ? (friendlySettlement(current) || !!sewerPlagueAt(state) || !!sewerCleanupAt(state) || !!sewerRobberyAt(state)) && state.party.length && !(survey && state.urbanSettlements)
      : current?.kind === 'site' || dungeonType)) actions.push('enter')
    if (!state.travel && state.party.length && availableTunnelRoutes(state).length) actions.push('enterTunnel')
    if (state.geographicHome && state.party.length) {
      const site = icemarkSiteEventKind(state.current)
      if (site === 'tower') {
        if (!towerEntryBlocked(state)) actions.push('towerVisit')
      } else if (site && state.siteVisit !== state.current) actions.push(site === 'stones' ? 'stonesVisit' : 'fountainVisit')
    }
    if (state.party.length && expeditionCamp(state, mission)?.waitMinutes) actions.push('waitCamp')
    if (state.party.length && routeDestinations(state).length) {
      if (!lostChildEscorts(state).some(escort => lostChildAtDestination(state, escort))) actions.push('travel')
      actions.push('prepare')
    }
    if (canBreathe) actions.push('breather')
    actions.push('rest')
    if (state.party.length && (state.travel || current?.kind === 'outdoors' || current?.kind === 'site')) actions.push('hunt')
    if (state.party.length && !state.travel && (current?.kind === 'outdoors' || current?.kind === 'site')) actions.push('forage')
    if (state.party.length && !state.travel && (terrainAt(state) === 'forest' || activeWildernessGathering(state)?.action === 'woodcut')) actions.push('woodcut')
    if (state.geographicHome && state.party.length && !state.travel && current?.kind === 'outdoors') actions.push('mine')
  }
  if (mission && (!isDragon(mission) || mission.securedAt === undefined)) actions.push('failure', 'abandon')
  return [...(settlementStorm(state) ? actions.filter(action => !['travel', 'prepare', 'hunt', 'forage', 'woodcut', 'mine'].includes(action)) : actions), 'free']
}

export function canRemoveMember(state: SoloState, hero: string) {
  const { pending } = state
  return state.party.includes(hero) && !state.tunnel && !pending?.surprise && !pending?.wildernessSupply && pending?.id !== 'settlementEvent' && pending?.id !== 'settlementBail' && pending?.id !== 'settlementMerchant' && pending?.id !== 'repayMarketDebt' && !pending?.settlementSkirmish
    && pending?.id !== 'dungeonTension' && !isSecretTrap(pending?.survey?.secretEvent) && pending?.id !== 'roomSearch' && pending?.id !== 'lockpick' && !isDungeonRest(pending?.id) && !pending?.breatherReview
    && pending?.xryWager?.hero !== hero && !pending?.wildernessConflict && pending?.id !== 'woodcut' && pending?.id !== 'mine' && !(pending?.id === 'prepare' && pending.target === hero)
    && !(pending?.id === 'travel' && (pending.navigator ?? state.navigator) === hero)
    && !(state.travelCheck && state.navigator === hero)
    && (pending?.animalRescue?.taming?.actor ?? pending?.animalRescue?.freeing?.actor) !== hero
    && pending?.hungryMire?.victim !== hero && !pending?.hungryMire?.helpers?.includes(hero)
    && !(pending?.merchantChest?.opener === hero && pending.merchantChest.loot === undefined)
    && !pending?.bloodTrail?.aid && pending?.childAid?.healer !== hero && !(pending?.id === 'forage' && pending.check?.actor === hero)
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

function resumeTacticalBoard(board: GmEncounter, oldParty: readonly string[], party: readonly string[], companions: ReturnType<typeof companyFollowers>): GmEncounter {
  board = (board.druidForms ?? []).reduce((current, form) => revertPolymorph(current, form.heroId), board)
  const match = (id: number) => party.indexOf(oldParty[id - 1]!) + 1
  const tokens = board.tokens.flatMap(token => {
    if (token.heroId === undefined) return [token]
    const heroId = match(token.heroId)
    return heroId ? [{ ...token, heroId }] : []
  })
  let resumed: GmEncounter = { ...board, tokens, heroIds: party.map((_, index) => index + 1),
    acted: board.acted && { ...board.acted, heroIds: board.acted.heroIds.map(match).filter(Boolean) } }
  for (const ally of companions) {
    const current = resumed.enemies.find(enemy => enemy.namedId === ally.namedId)
    if (current) {
      resumed = ally.hp ? { ...resumed, enemies: resumed.enemies.map(enemy => enemy === current ? { ...enemy, hp: ally.hp } : enemy) }
        : removeGmEnemy(resumed, current.id)
    } else if (ally.hp) {
      const reinforced = addSupportingCreature(resumed, { ...ally, name: ally.name[0] })
      if (reinforced === resumed) continue
      const { x, y } = firstOpenSquare(reinforced)
      resumed = placeParticipant(reinforced, { type: 'creature', id: reinforced.enemies.at(-1)!.id }, x, y)
    }
  }
  return resumed
}

export function huntGame(pending?: Pending) {
  if (pending?.id !== 'hunt' || !pending.habitat) return
  return pending.game ?? (pending.faces && gameFromRoll(pending.habitat, pending.faces))
}

export function needsRoll(state: SoloState, pending: Pending) {
  if (hasDayEncounter(pending)) return Boolean(dayEncounterDice(state, pending))
  if (pending.id === 'settlementEvent') return !pending.faces
  if (pending.settlementSkirmish) return Boolean(settlementSkirmishDice(state, pending))
  if (hasTerritorialEncounter(pending)) return Boolean(territorialDice(state, pending))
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
  if (treantCampBattle(state) || pending.id === 'event' && pending.target === 'wilderness' && fixedWildernessEvent(state)) return false
  if (pending.id === 'event' && state.travelCheck?.code !== undefined) return pending.target === 'encounter' || pending.target === 'wilderness'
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
export const usesCompanySize = (id: ProcedureId) => id === 'event' || isContractBattle(id) || isTunnelProcedure(id) || id === 'enter' || id === 'explore' || id === 'leave' || id === 'dungeonContractBattle' || id === 'woodcut' || id === 'mine'
const directedOffer = (id: ProcedureId) => id === 'expeditionOffer' || id === 'infestationOffer'
const directionDistance = (id: ProcedureId) => id === 'infestationOffer' ? 10 : 6

export const needsOutcome = (id: ProcedureId) => id === 'fieldObjective' || id === 'event' || id === 'contact' || id === 'explore' || id === 'borderBattle' || id === 'artifactBattle' || id === 'dragonBattle' || id === 'dungeonContractBattle' || isContractBattle(id)
export function procedureOutcome(state: SoloState, pending: Pending) {
  if (hasDayEncounter(pending)) return Boolean(dayWarband(state, pending)) && !dayEncounterDice(state, pending)
  if (pending.settlementSkirmish) return !settlementSkirmishDice(state, pending)
  if (hasNightEncounter(pending)) return !nightDice(state, pending)
  if (hasTerritorialEncounter(pending)) return !territorialDice(state, pending)
  if (hasMistBattle(state)) return true
  if (pending.wildernessConflict) return hasWildernessConflictBattle(state)
  const code = state.travelCheck?.code
  if (pending.hazard || pending.id === 'event' && pending.target === 'wilderness') return false
  if (pending.survey) return !dungeonRoll(state, pending) && Boolean(prompt(state)?.dungeonEvent || prompt(state)?.encounter)
  if (pending.id === 'hunt') return Boolean(huntGame(pending))
  if (pending.id === 'woodcut') return pending.face === 1
  if (pending.id === 'mine') return miningSpiders(pending.face, pending.mining?.extra)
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
  if (isTunnelProcedure(pending.id) && tunnelFight(pending) === 'undead' || hasNightEncounter(pending) && nightKind(pending.face) === 'undead') {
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
    || hasWildernessConflictBattle(state) && wildernessConflictSpec(state)?.family === 'troll'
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

export function packLossScene(state: SoloState) {
  const pending = state.pending
  if (pending?.resolution?.note) return
  const wilderness = wildernessResult(state)?.number
  if (wilderness === 28 || wilderness === 104 && (pending?.beggarRisk ?? 0) >= 5) return 'wilderness'
  if (pending?.id === 'forage' && pending.target === 'herbs' && pending.face === 8) return 'forage'
  if (pending?.id === 'tunnelCamp' && pending.face === 10 && state.tunnel?.campDue) return 'tunnel'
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

function settlementSkirmishDraw(state: SoloState, pending: Pending) {
  const encounter = pending.settlementSkirmish
  if (!encounter) return
  if (encounter.cause !== 'brawl') {
    const family = encounter.cause === 'siege' ? encounter.family : 'bandit'
    const count = encounter.cause === 'siege' ? 6 : encounter.companySize
    return infestationRoster(family, count, pending.warband ?? { followers: [] },
      family === 'iceguard' ? state.namedIceguards : state.namedWarbands, 'none')
  }
  const roster: EnemyGroup[] = [{ profile: 'bandit', name: text('Bandido', 'Bandit'), count: encounter.companySize }]
  return { roster, remaining: 0, needsName: false }
}

export function awaitingSiegeReward(state: SoloState) {
  const pending = state.pending
  return pending?.settlementSkirmish?.cause === 'siege' && pending.resolution?.ending === 'victory' && pending.face === undefined
}

function settlementSkirmishDice(state: SoloState, pending: Pending) {
  const draw = settlementSkirmishDraw(state, pending)
  if (draw?.remaining) return { kind: 'followers', count: draw.remaining, sides: 10 as const } as const
  if (draw?.needsName) return { kind: 'name', count: 1, sides: 6 as const } as const
  if (awaitingSiegeReward(state)) return { kind: 'reward', count: 1, sides: 10 as const } as const
}

export function settlementSkirmishVictory(state: SoloState) {
  const pending = state.pending
  if (!pending?.settlementSkirmish || !pending.tactical) return false
  const { remaining, needsName, roster } = settlementSkirmishDraw(state, pending)!
  if (remaining || needsName) return false
  const opponents = pending.tactical.enemies.filter(isCombatant)
  return matchesRoster(opponents, roster) && (opponents.every(enemy => enemy.hp === 0) || pending.opposition?.routed === true)
}

function settlementBattleReward(pending: Pending) {
  if (pending.resolution?.ending !== 'victory') return
  const cause = pending.settlementSkirmish?.cause
  return cause === 'brawl' ? streetRewardSilver : cause === 'siege' ? pending.face : undefined
}

export function procedureDice(state: SoloState, pending: Pending) {
  if (hasDayEncounter(pending)) return dayEncounterDice(state, pending)?.count ?? 0
  if (pending.settlementSkirmish) return settlementSkirmishDice(state, pending)?.count ?? 0
  if (pending.id === 'settlementEvent') return pending.faces ? 0 : 2
  if (hasMistBattle(state)) return 0
  if (hasNightEncounter(pending)) return nightDice(state, pending)?.count ?? 0
  if (hasTerritorialEncounter(pending)) return territorialDice(state, pending)?.count ?? 0
  if (pending.id === 'event' && pending.target === 'wilderness') return pending.faces || pending.hazard || fixedWildernessEvent(state) ? 0 : 2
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
  if (hasDayEncounter(pending)) return dayEncounterDice(state, pending)?.sides ?? 10
  if (pending.settlementSkirmish) return settlementSkirmishDice(state, pending)?.sides ?? 10
  if (pending.id === 'settlementEvent') return 10
  if (hasNightEncounter(pending)) return nightDice(state, pending)?.sides ?? 10
  if (hasTerritorialEncounter(pending)) return territorialDice(state, pending)?.sides ?? 6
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
  title: Text; detail?: Text; dungeonEvent?: true; objective?: typeof assignments[number]['discovery'];
  challenge?: import('./challenges').ChallengeId; encounter?: { profile: string; count: number; roster?: readonly EnemyGroup[] }
} | undefined {
  const pending = state.pending
  if (!pending) return
  const camp = treantCampBattle(state)
  if (camp) return { title: treantCampName,
    detail: text('Os bandidos carregam os machados do pedido do Treant. Cada bandido abatido deixa um machado.',
      'The bandits carry the axes the Treant requested. Each fallen bandit drops an axe.'), encounter: makeEncounter(treantBandits(camp.bandits)) }
  if (pending.recruit && 'kind' in pending.recruit) return { title: text('Baraldak após o resgate', 'Baraldak after the rescue') }
  if (pending.id === 'woodcut' && pending.face === 1) {
    const profile = 'treant'
    const name = locationFor(state)?.realm === 'iceguard' ? text('Ente de Farorn', 'Farorn Treant') : text('Ente de Fangrim', 'Fangrim Treant')
    const count = Math.max(3, pending.companySize ?? state.party.length)
    return { title: woodTrouble[0]!.label, detail: woodTrouble[0]!.guide, encounter: { profile, count, roster: [{ profile, name, count }] } }
  }
  if (pending.id === 'mine' && miningSpiders(pending.face, pending.mining?.extra)) {
    const profile = 'spider-giant'
    const count = pending.companySize ?? state.party.length
    const name = text('Aranha de Icemark', 'Icemark Spider')
    return { title: miningTrouble(1)!.title, detail: text('As aranhas avançam da escavação.', 'Spiders rush out of the mine.'),
      encounter: { profile, count, roster: [{ profile, name, count }] } }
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
    return { title: weatherName(weather), detail: weather.mist ? text('A Névoa continua em ' + die + '.', 'Mist remains at ' + die + '.')
      : text(pt.replace('Cd6', die), en.replace('Cd6', die)) }
  }
  if (pending.id === 'checkTravel' && pending.faces) {
    const code = complicationResult(pending.faces, check!.pace)
    return { title: procedures.checkTravel.label, detail: complicationText(code) }
  }
  if (pending.id === 'event' && check?.code !== undefined && pending.target === undefined) {
    if (pending.trackMist) return { title: icemarkMistName, detail: text('A Névoa cobre o hexágono. Quem não pertence à Guarda do Gelo tem Desvantagem em testes de perícia ao ar livre.',
      'Mist covers the hex. Outdoors, anyone outside the Iceguard has Hinder on Skill Checks.') }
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
    const shape = face === undefined ? undefined : specialRoom(site.id, face, entry, dungeonDiscovery(site))
    const overview = survey.overview ? ordinaryOverviewFor(site.id, survey.overview, dungeonDiscovery(site)) : undefined
    const title = shape?.title ?? overview?.title ?? site.name
    const phase = dungeonRoll(state, pending)
    const description = shape?.description ?? overview?.entrance
    if (phase) return { title, detail: description }
    const robbery = chamberRobbery(state, pending)
    if (robbery) return { title: text('Os ladrões na câmara final', 'The thieves in the final chamber'),
      detail: text('O chefe e seu bando guardam as pratas roubadas. Vença o encontro para recuperar o dinheiro.',
        'The chief and the gang guard the stolen silver. Defeat them to recover the money.'),
      encounter: makeEncounter(robberyRoster(robbery)) }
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
      return { title, detail: survey.cleanup
        ? text('O bando que tomou os esgotos bloqueia a passagem. Escolha como reagir.', 'The bandits who overran the sewers block the passage. Decide how to react.')
        : dungeonClearanceAt(state)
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
      return { title, dungeonEvent: true, detail: (ordinaryDungeonType(site.id, dungeonDiscovery(site)) === 'sewer' && sewerRoomEvent(rolled)) || specialRoomEvent(rolled) }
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
  if (pending.settlementSkirmish) {
    const { cause } = pending.settlementSkirmish
    const draw = settlementSkirmishDraw(state, pending)
    const dice = settlementSkirmishDice(state, pending)
    return { title: cause === 'siege' ? text('Defender a muralha norte', 'Defend the north wall')
      : cause === 'brawl' ? text('Briga de rua', 'Street brawl') : cause === 'collectors'
        ? text('Bando de cobradores', 'Debt collector warband') : text('Tumulto nas ruas', 'Violence in the streets'),
      detail: dice?.kind === 'reward' ? text('A muralha está segura. Role as pratas da recompensa.', 'The wall is secure. Roll the silver reward.')
        : dice ? text('Componha o bando pela tabela de Icemark.', 'Draw the warband using the Icemark table.')
        : cause === 'siege' ? text('Três guerreiros aliados defendem a muralha com a companhia.', 'Three allied warriors defend the wall with the company.')
        : cause === 'brawl' ? text('Derrote os bandidos para defender a loja e receber 20 pratas.',
          'Defeat the bandits to protect the shop and earn 20 silver.')
          : cause === 'collectors' ? text('Os cobradores atacam a companhia pelo atraso no pagamento.', 'The debt collectors attack the company over the late payment.')
          : text('Enfrente o bando que atacou a companhia enquanto ela tentava dispersar a multidão.',
            'Face the warband that attacked while the company tried to calm the crowd.'),
      encounter: (!dice || dice.kind === 'reward') && draw ? makeEncounter(draw.roster) : undefined }
  }
  if (pending.id === 'settlementMerchant') return {
    title: pending.merchantStock?.kind === 'alchemist' ? text('Alquimista visitante', 'Visiting alchemist') : text('Mercado clandestino', 'Black market'),
  }
  if (pending.id === 'settlementEvent') {
    const event = settlementEventAt(state)
    return event ? { title: event.title, detail: event.detail } : { title: procedures.settlementEvent.label }
  }
  if (pending.id === 'mission' && chosen) {
    const assignment = pick(assignments, chosen)
    return { title: assignment.title, detail: assignment.objective }
  }
  if (hasMistBattle(state)) return { title: wildernessResult(state)?.title ?? text('Sangues da Névoa', 'Mistbloods'),
    detail: text('Os Sangues da Névoa cercam a companhia. A Névoa impõe Desvantagem em testes de perícia.',
      'Mistbloods surround the company. Mist imposes Hinder on Skill Checks.'), encounter: makeEncounter(mistbloods(state)) }
  if (hasDayEncounter(pending)) {
    const npc = dayNpc(state, pending)
    const warband = dayWarband(state, pending)
    return { title: npc ? npc.title : warband?.roster[0]?.name ?? text('Encontro por terreno', 'Terrain encounter'),
      detail: npc ? text('Encontro de NPCs da T4.', 'T4 NPC encounter.') : text('Encontro diurno da T2.', 'Daytime encounter from T2.'),
      encounter: warband?.roster.length && !dayEncounterDice(state, pending) ? makeEncounter(warband.roster) : undefined }
  }
  if (hasNightEncounter(pending)) {
    const draw = nightDraw(state, pending)
    if (!draw) return { title: text('Encontro noturno', 'Night encounter'),
      detail: text('Role d10 na coluna Noite da T2 de Icemark.', 'Roll a d10 on the Night column of Icemark T2.') }
    const step = nightDice(state, pending)
    return { title: nightTitle[draw.kind],
      detail: step ? text('Role as vagas restantes para compor o grupo.', 'Roll the remaining places to compose the group.')
        : text('O grupo interceptou a companhia no escuro. Prepare o combate.', 'The group intercepted the company in the dark. Prepare for combat.'),
      encounter: !step && draw.roster.length ? makeEncounter(draw.roster) : undefined }
  }
  if (hasTerritorialEncounter(pending)) {
    const returned = territorialPatrolHere(state)
    if (returned) return { title: territories[returned.territory],
      detail: text('O bando que sobreviveu está de volta, com PV recuperados e sem condições do confronto anterior.',
        'The surviving warband is back with restored HP and its previous conditions cleared.'),
      encounter: makeEncounter(returned.roster) }
    const territory = travelTerritory(state)!
    const draw = territorialDraw(state, pending)
    const step = territorialDice(state, pending)
    return { title: territories[territory],
      detail: pending.face === undefined ? text('Role d6 para determinar o tamanho do bando. Há pelo menos um adversário por integrante da companhia.',
        'Roll a d6 for the warband size. There is at least one opponent per party member.')
        : step ? text('Role na tabela do povo local para completar o bando.', 'Roll on the local people’s table to fill the warband.')
          : text('O bando interceptou a companhia em seu território.', 'The warband intercepted the company in its territory.'),
      encounter: !step && draw?.roster.length ? makeEncounter(draw.roster) : undefined }
  }
  if (pending.id === 'event' && pending.target === 'wilderness') {
    const event = wildernessResult(state)
    const roster = hasWildernessConflictBattle(state) && wildernessConflictRoster(state)?.roster
    const detail = event?.number === 106 ? state.shackledStrength ? text('A cena já foi resolvida. A companhia pode seguir viagem.',
      'This encounter was already resolved. The company can continue traveling.') : shackledOffer
      : event?.number === 107 ? hangingCages
        : event?.number === 109 && !pending.wolfMenaceKey ? wolfMenaceOffer
          : event?.number === 123 && roster ? text('Os condutores mortos-vivos se erguem das carroças.', 'The undead drivers rise from the wagons.')
            : wildernessConflictSpec(state)?.description
    return { title: event?.title ?? text('Encontro nas terras selvagens', 'Wilderness encounter'),
      detail: detail ?? (event && text('Icemark · T16 · p. ' + event.page, 'Icemark · T16 · p. ' + event.page)),
      encounter: roster && roster.length ? makeEncounter(roster) : undefined }
  }
  if (pending.id === 'event' && chosen) {
    const mission = activeMission(state)
    const event = pending.target === 'encounter' || investigationFoe(state, mission)
      ? roadEvents[1] : pick(eventTable(current), chosen)
    const discovery = event === roadEvents[1] && mission?.kind === 'investigation' && !mission.objectiveDone && !mission.discovery
    return { title: event.title, detail: discovery ? text(event.detail[0] + ' Há destroços de caravanas saqueadas nas imediações.',
      event.detail[1] + ' Wreckage from raided caravans lies nearby.') : event.detail,
      challenge: event === roadEvents[2] ? 'waymark' : event === townEvents[0] ? 'watch' : event === townEvents[1] ? 'cargo'
        : event === townEvents[2] ? 'message' : event === siteEvents[0] ? 'crossing' : event === siteEvents[1] ? 'traces'
          : event === siteEvents[2] ? 'crevice' : undefined,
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
    return { title: procedures.fieldObjective.label, detail: objective.detail, objective, challenge: objective.challenge }
  }
  if (pending.id === 'explore' && current?.dungeon) {
    const index = roomIndex(current.dungeon)
    const face = current.dungeon.rooms[index]?.face ?? chosen
    if (face) {
      const room = sites[current.dungeon.style]!.rooms[index]!
      const mission = activeMission(state)
      const objective = index === 2 && mission && !mission.kind && (mission.destination ?? mission.id) === current.id ? assignments[mission.assignment]?.discovery : undefined
      const situation = pick(roomSituations, face)
      const foes = index === 1 || index === 0 && situation === roomSituations[1]
      return {
        title: room, objective,
        detail: objective?.detail ?? situation,
        challenge: foes ? undefined : objective?.challenge ?? (situation === roomSituations[0] ? 'crossing' : 'traces'),
        encounter: foes ? encounter(face) : undefined,
      }
    }
  }
  if (pending.id === 'leave' && caveExitHere(state)) return { title: caveExitTitle }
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
    tacticalParty: party, movement: pending.movement && { round: 1, spent: {}, terrain: pending.movement.terrain,
      aquaPermanent: pending.movement.aquaPermanent }, warband: pending.warband,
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

export function soloDragonColor(state: SoloState): DragonColor | undefined {
  const pending = state.pending
  if (pending?.id === 'dragonBattle') return 'black'
  if (activeMission(state)?.kind === 'templePurge' || pending?.id === 'redDragonBattle' || wildernessConflictSpec(state)?.family === 'redDragons') return 'red'
}

const fallenDragons = (pending: Pending) => pending.tactical?.enemies.filter(enemy => enemy.profileId === dragonProfile && enemy.hp === 0).length ?? 0
function survivingPatrol(state: SoloState): EnemyGroup[] {
  const board = state.pending!.tactical!
  const roster = prompt(state)?.encounter?.roster ?? []
  let slot = 0
  return roster.flatMap(group => Array.from({ length: group.count }, (_, index) => {
    const id = ++slot
    const enemy = board.enemies.find(candidate => group.namedId ? candidate.namedId === group.namedId : candidate.id === id)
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
  const survey = state.pending?.survey
  return Boolean(survey && (survey.cleanup || chamberRobbery(state) || dungeonClearanceAt(state)) && prompt(state)?.encounter)
}

export function dungeonClearanceVictory(state: SoloState) {
  const roster = prompt(state)?.encounter?.roster
  const enemies = state.pending?.tactical?.enemies.filter(enemy => enemy.kind !== 'npc')
  const routedBandits = (state.pending?.survey?.cleanup || chamberRobbery(state)) && state.pending?.opposition?.routed
  return Boolean(roster && enemies && (routedBandits || enemies.every(enemy => enemy.hp === 0)) && matchesRoster(enemies, roster))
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
  if (!p || p.id === 'settlementEvent' || p.id === 'settlementBail' || p.merchantStock || p.id === 'settlementMerchant' || p.id === 'repayMarketDebt' || p.spellCast || p.tensionWear || p.id === 'recruit' || p.id === 'hunt' && !huntGame(p) || p.recruit || (p.id === 'surveySettlement' ? procedureDice(state, p) > 0 : needsRoll(state, p) && !p.face && !p.faces) || procedureOutcome(state, p) && !p.resolution?.outcome && !fugitiveConcluded
    || p.id === 'free' && !p.resolution?.note || p.id === 'dragonBattle' && p.resolution?.ending === 'victory' && fallenDragons(p) > 0
      && (!p.dragonSpoils || p.dragonSpoilsPack && !p.dragonLoot && p.dragonSpoils.some(draw => draw.face < 4 || draw.face === 6))) return
  const ending = p.resolution?.ending
  const mission = activeMission(state)
  const ritual = wildernessResult(state)?.number
  const combatChange = ritual === 112 || ritual === 114 ? 0
    : state.icemarkReputation && p.id !== 'fugitiveBattle' && p.id !== 'dragonBattle' && p.id !== 'hunt' && (p.id !== 'borderBattle' || ending === 'victory')
    && p.id !== 'settlementSkirmish' && !(treantCampBattle(state) && p.opposition?.routed && ending === 'escape') && (p.id !== 'dispatchAmbush' || ending === 'victory' || ending === 'enemySurrender')
    ? ending === 'victory' || ending === 'enemySurrender' ? 1 : ending === 'escape' ? hasTerritorialEncounter(p) || isBanditChallenge(state) ? -2 : -1 : 0
    : 0
  const plan = (patch: Partial<SoloState> = {}, minutes = 0, detail?: Text, reminder?: Text, report?: Text,
    finalizedTravel?: Pick<NonNullable<SoloState['travelCheck']>, 'ulrokTrail' | 'redSearch'>): Plan => {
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
    const recordedTrail = finalizedTravel ?? (next.current === state.current ? state.travelCheck : undefined)
    const ulrokTrail = recordedTrail?.ulrokTrail
    if (mission?.kind === 'ulrokRescue' && ulrokTrail?.length && !next.travelCheck && !mission.destination) {
      const trail = [...mission.trail, ...ulrokTrail]
      const destination = trail.length === 3 ? trail.at(-1) : undefined
      next = { ...next, missions: next.missions.map(entry => entry.id === mission.id ? { ...mission, trail, destination } : entry) }
      if (destination) reminder = text('A companhia entrou no terceiro hexágono de montanha e encontrou o acampamento Ulrok.',
        'The company entered the third mountain hex and found the Ulrok camp.')
    }
    const search = recordedTrail?.redSearch
    if (mission?.kind === 'redDragons' && search?.length && !next.travelCheck) {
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
  const clearance = p.survey && !p.survey.cleanup ? dungeonClearanceAt(state, mission) : undefined
  const clearanceBattle = dungeonClearanceCombat(state)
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
    const special = p.roomSearch?.special
    const search: RoomSearch = { check: p.check, dice, quantity, note: review.note, secret, special }
    const searched = { ...room, search }
    const passed = checkPassed(p.check)
    const found = roomFind(dice, secret, special)
    const rune = found?.rune && quantity ? secretRoomRune(quantity) : undefined
    const finding = rune?.title ?? found?.detail
    // Earlier campaigns recorded these runes with a note instead of an inventory recipient.
    const leftBehind = carriesRoomFind(found) && !review.carrier && !review.splitSilver && !(rune && review.note)
    const detail = finding && leftBehind
      ? text(finding[0] + (rune ? '. ' : ' ') + 'A companhia deixou o achado no local.',
        finding[1] + (rune ? '. ' : ' ') + 'The company left the find here.') : finding
    const pressure = raiseDungeonTension(current, dungeon.special, passed ? undefined : review.key + '-wear')
    const visited = { ...current, dungeon: { ...dungeon, special: pressure.special,
      ...(state.room === undefined ? { entranceRoom: searched } : { rooms: dungeon.rooms.map((item, index) => index === state.room ? searched : item) }) } }
    return plan({ locations: updateLocation(state, visited), pending: pressure.pending }, sceneMinutes,
      passed ? detail : text('A companhia não encontrou nada. O ruído avançou a Tensão.', 'The company found nothing. The noise advanced Tension.'), pressure.reminder)
  }
  if (p.id === 'dungeonTension') {
    if (!outcome && !sewerPass) return
    if ((clearanceBattle || fightingInSewer || sewerWithdraw) && current?.dungeon) {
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
        inside: won || index !== -1 || !!current.oneWayCave, room: won ? state.room : room.path?.parent }, sceneMinutes, won
        ? text('A companhia derrotou os inimigos atraídos pelo ruído.', 'The company defeated the enemies drawn by the noise.')
        : text('O bando que veio pelo ruído permanece na sala.', 'The enemies drawn by the noise remain in the room.'))
    }
    if (outcome === 'withdraw' || outcome === 'failure') {
      const parent = state.room === undefined ? undefined : current?.dungeon?.rooms[state.room]?.path?.parent
      return plan({ inside: state.room !== undefined || !!current?.oneWayCave, room: parent }, sceneMinutes,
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
    const robbery = chamberRobbery(state)
    const held = robbery ? old?.robbery === robbery.key ? old : undefined : heldRoomEncounter(old, survey)
    const savedSurvey = held && !sewer ? held.survey : { ...survey,
      ...(sewerWithdraw && { sewerChoice: undefined }),
      ...(old?.survey?.secretEvent && { secretEvent: old.survey.secretEvent, sleeper: old.survey.sleeper, trap: old.survey.trap }),
      ...(population && { inhabitants: population }) }
    const stored = held?.heldRoster && (outcome === 'bypass' || !outcome && awaitingChamberContract(state, site, survey.known)) ? held : undefined
    const room: Room = stored ?? { face, robbery: robbery?.key, search: old?.search, altar: old?.altar, depositedRelics: old?.depositedRelics, path: entrance ? undefined : old?.path ?? { parent: state.room, passage: passageIndex(p.target)! },
      outcome: outcome ?? 'success', cleared, tactical: outcome === 'withdraw' || outcome === 'failure' ? p.tactical : undefined,
      tacticalParty: p.tactical ? [...state.party] : undefined, movement: p.movement, distance: p.distance, reaction: p.reaction,
      survey: savedSurvey, heldRoster: cleared ? undefined : clearanceBattle || fightingInSewer || site.oneWayCave ? held?.heldRoster ?? prompt(state)?.encounter?.roster?.slice() : held?.heldRoster }
    const special: SpecialDungeon = dungeon.special ?? { entrance: face, dice: 10 }
    const kind = ordinaryDungeonType(site.id, dungeonDiscovery(site))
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
    const recovered = robbery && cleared
    const sewerRobberies = recovered ? Object.fromEntries(Object.entries(state.sewerRobberies ?? {}).filter(([city]) => city !== site.id)) : state.sewerRobberies
    const refund = recovered && text('A companhia recuperou as pratas roubadas.', 'The company recovered the stolen silver.')
    return plan({ locations: updateLocation(state, visited), inside: cleared || bypass || state.inside || !!site.oneWayCave, missions: nextMissions, ...namedDeaths, pending: nextProcedure,
      sewerRobberies, room: cleared || bypass ? (entrance ? undefined : index) : state.room }, sceneMinutes, refund || sewerPass || discovery || (bypass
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
      : final === index && site.oneWayCave
        ? text('A saída leva da câmara final de volta ao mesmo hexágono.', 'The exit in the final chamber leads back to the same hex.')
      : entrance && site.oneWayCave && !state.inside
        ? text('A passagem para a superfície ficou para trás. A saída fica na câmara final.', 'The way to the surface is sealed behind you. The exit lies in the final chamber.')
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
      if (tunnelEventNeedsNote(state) && !p.resolution?.note && !p.packLoss) return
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
      const detail = p.packLoss ? packLossResult(p.packLoss) : strict?.detail ?? (reversed ? text('A companhia teve de voltar pelo túnel.', 'The company had to turn back through the tunnel.')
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
    case 'mine': {
      if (miningSpiders(p.face, p.mining?.extra)) {
        if (!p.tactical || !ending || ending === 'victory' && p.tactical.enemies.some(enemy => isCombatant(enemy) && enemy.hp > 0) && !p.opposition?.routed) return
        return plan({}, shiftMinutes, text('A companhia encerrou o confronto na escavação.', 'The company ended the fight in the mine.'))
      }
      const result = miningOutcome(state)
      if (!result || !p.mining?.review) return
      if (result.ore && p.faces) {
        if (p.mining.review.leaveFind) return plan({}, shiftMinutes,
          text('A companhia deixou o minério na escavação.', 'The company left the ore in the mine.'))
        const name = result.ore[2]
        const dust = p.mining.review.dust === undefined ? undefined : dustAt(p.faces)[p.mining.review.dust]
        return plan({}, shiftMinutes, text(result.quantity + ' × ' + name[0] + (dust ? ' · Pó de Runa de ' + dust[0] : ''),
          result.quantity + ' × ' + name[1] + (dust ? ' · ' + dust[1] + ' Rune Dust' : '')))
      }
      if (result.incident?.kind === 'cave' && current) {
        const cave: Location = { ...current, visited: true, kind: 'site', discoveredCavern: true,
          name: text('Caverna oculta', 'Hidden cave'), description: text('Entrada de caverna revelada pela mineração.',
            'A cavern entrance revealed by mining.') }
        return plan({ locations: state.locations.some(site => site.id === cave.id) ? updateLocation(state, cave) : [...state.locations, cave] },
          shiftMinutes, result.incident.detail)
      }
      if (result.vapours) {
        const until = (Math.floor(state.minute / shiftMinutes) + 2) * shiftMinutes
        return plan({ miningVapours: { ...state.miningVapours, [result.hero]: until } }, shiftMinutes, result.incident?.detail)
      }
      return plan({}, shiftMinutes, result.incident?.title)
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
        const brokenSickle = p.face === 7 && usesForagingSickle(state)
        if (p.target === 'herbs' && (!p.face || p.face !== 4 && !brokenSickle && !p.resolution?.note && !p.packLoss)) return
        return plan({}, shiftMinutes, p.packLoss ? packLossResult(p.packLoss)
          : p.face ? forageTrouble[p.face - 1] : text('Nenhum recurso encontrado.', 'No resources found.'))
      }
      if (!p.harvest?.quantity) return
      const amount = p.harvest.quantity
      if (p.target === 'herbs') {
        const contract = forageMissionAt(state)
        const herb = foragedHerb(state)
        if (!herb) return
        const name = herbName(herb)
        const dust = p.harvest.dust === undefined ? undefined : dustAt(p.faces)[p.harvest.dust]
        const detail = text(name[0] + ' · ' + amount + (dust ? ' · Pó de Runa de ' + dust[0] : ''),
          name[1] + ' · ' + amount + (dust ? ' · ' + dust[1] + ' Rune Dust' : ''))
        if (!contract) return p.gatheringBonus ? plan({}, shiftMinutes, detail) : undefined
        let updated: Mission
        if (contract.kind === 'ale') {
          const berries = contract.berries + reservedForageQuantity(contract, herb, amount)
          updated = { ...contract, berries, objectiveDone: berries >= frostberryQuota }
        } else {
          const stock = addQuestHerbs(contract.stock, herb, amount)
          updated = { ...contract, stock, objectiveDone: hasAllHerbs(stock) }
        }
        return plan({ missions: state.missions.map(entry => entry.id === contract.id ? updated : entry) }, shiftMinutes, detail)
      }
      return plan({}, shiftMinutes, p.target === 'rations' ? text(amount + ' rações coletadas.', amount + ' rations gathered.')
        : text('Materiais coletados · ' + amount + ' pratas.', 'Materials gathered · ' + amount + ' silver.'))
    }
    case 'hunt': {
      const game = huntGame(p)!
      if (!p.harvest) return plan({}, 0, ending === 'victory' ? text('A caça foi abatida.', 'The game was brought down.')
        : text('A companhia encerra a caçada sem colher recursos.', 'The company ends the hunt without harvesting.'))
      const { kind } = p.harvest
      const amount = p.harvest.quantity ?? harvestYield(game, kind, p.gatheringBonus)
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
        silver + ' silver · +' + dragon.reward.reputation + ' reputation.'))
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
      const refilled = Boolean(state.refilledTravel && route)
      const continuing = Boolean(state.travel?.warnedShift && route)
      const travelShifts = state.travelShifts + (refilled || continuing ? 0 : 1)
      const warning = !refilled && !continuing && !p.managedJourney && travelShifts > 2
        ? text('Mais de duas Jornadas de viagem desde o Descanso. Aplique 1 Fadiga pela Ficha a quem viajou.',
          'More than two travel Shifts since Rest. Apply 1 Fatigue on the Sheet to those who traveled.')
        : undefined
      if (route && p.pace) {
        const progress = forecastIcemarkShift(state, route, p.speed!, p.pace, Boolean(p.difficult))
        const warned = progress.warningTravel
        const skipCheck = !!warned && !warned.forced && !warned.regular
        const newVisits = progress.visited.filter(id => !locationFor(state, id)?.visited)
        const visits = new Set(newVisits)
        const locations = state.locations.map(place => visits.delete(place.id) ? { ...place, visited: true } : place)
        for (const id of visits) locations.push({ ...locationFor(state, id)!, visited: true })
        const ulrokTrail = mission?.kind === 'ulrokRescue' ? ulrokMountainEntries(mission, progress.visited) : []
        const ulrokMountains = mission?.kind === 'ulrokRescue' && mission.objectiveDone && [state.current!, ...progress.visited]
          .some(id => verifiedMountainHexes.includes(id) || locationFor(state, id)?.terrain === 'mountain')
        const travelCheck = { from: state.current!, pace: p.pace, previousTravel: state.travel, newVisits, enteredFrom: state.enteredFrom,
          ...(ulrokTrail.length && { ulrokTrail }), ...(ulrokMountains && { ulrokMountains: true as const }),
          ...(p.redSearch && { redSearch: p.redSearch }),
          ...(warned?.forced && { code: 11, warned: true as const }) }
        const enteredFrom = progress.current === state.current ? state.enteredFrom : route[route.indexOf(progress.current) - 1]
        return plan({ locations, previous: state.current, current: progress.current, enteredFrom, travelShifts,
          travelCheck: refilled || skipCheck ? undefined : travelCheck, eventDue: !refilled && !!warned?.forced, refilledTravel: undefined,
          ...((refilled || skipCheck) && { missions: clearStrongholdWatch(state, mission) }),
          navigator: p.navigator ?? state.navigator,
          travel: progress.arrived ? undefined : { target: target.id, route, distance: progress.distance,
            ...(warned?.remainder && { warnedShift: warned.remainder }) },
          ...(state.forestEmbrace && progress.visited.some(id => !isOnForestHex(state, id)) && { forestEmbrace: undefined }),
          ...(p.wanderFace && { wildernessWander: progress.arrived ? undefined : { face: p.wanderFace } }) },
        refilled ? 0 : warned?.minutes ?? shiftMinutes, warned?.forced ? text('O aviso do andarilho se cumpre neste hexágono. A companhia precisa resolver o encontro.',
          'The wanderer’s warning comes true in this hex. The company must resolve the encounter.')
          : track ? text('A companhia parou onde encontrou os rastros.', 'The company stopped where it found tracks.')
          : p.wanderFace && progress.arrived
            ? text('A mata desviou a companhia até ' + target.name[0] + '. O deslocamento desta Jornada terminou.',
              'The woods diverted the company to ' + target.name[1] + '. Travel for this Shift ended there.')
            : progressLabel(progress.distance, target.name, progress.arrived, (route.length - 1) * icemarkLegUnits), warning, undefined,
        refilled || skipCheck ? travelCheck : undefined)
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
      const guided = code === 12 && (state.wildernessScoutUntil ?? 0) > state.minute - shiftMinutes
        && !ulrokReturnHindered({ ...state, travelCheck: { ...check, code } })
      const unresolved = code < 21 && !guided
      return plan({ travelCheck: unresolved ? { ...check, code } : undefined, eventDue: unresolved,
        missions: unresolved ? state.missions : clearStrongholdWatch(state, mission) }, 0,
        guided ? text('O guia manteve a companhia na rota.', 'The scout kept the company on course.')
          : unresolved ? text('A complicação ficou pendente para resolução.', 'The complication is ready to resolve.') : complicationText(code))
    }
    case 'settlementSkirmish': {
      if (!p.settlementSkirmish || !p.tactical || !ending || awaitingSiegeReward(state)) return
      const named = dungeonNamedDeaths(state, p.warband?.namedId, p.tactical)
      const reward = settlementBattleReward(p)
      if (p.settlementSkirmish.cause === 'siege') {
        const reputation = reward ? nextReputation(state, 2) : state.reputation
        const gain = reputationLabel(reputation - state.reputation)
        return plan({ ...named, reputation }, sceneMinutes, reward
          ? text('A muralha foi defendida. Reputação ' + gain + ' e ' + reward + ' pratas para a companhia.',
            'The wall was defended. Reputation ' + gain + ' and ' + reward + ' silver for the company.')
          : text('A companhia deixou a defesa da muralha aos guerreiros que ficaram.', 'The company left the wall to the warriors who stayed.'))
      }
      return plan(named, sceneMinutes, reward ? text('Os comerciantes do bairro oferecem 20 pratas pela defesa da loja.',
        'The local merchants offer 20 silver for defending the shop.') : undefined)
    }
    case 'event': {
      const camp = treantCampBattle(state)
      if (camp) {
        if (!p.tactical || !ending || (ending === 'victory') !== travelEncounterVictory(state)) return
        const victory = ending === 'victory'
        return plan({ treantRequest: { ...camp, cleared: victory ? true : undefined,
          held: victory ? undefined : regroupAfterFlee(p, state.party) } }, sceneMinutes, victory
          ? text('O acampamento está livre. Recolha os machados dos bandidos.', 'The camp is clear. Collect the bandits’ axes.')
          : text('O acampamento continua ocupado. Os bandidos abatidos e seus machados permanecem no local.',
            'The camp is still occupied. Fallen bandits and their axes remain there.'))
      }
      const check = state.travelCheck
      if (p.hazard) {
        if (!p.hazard.review || !hazardReady(p.hazard)) return
        const event = wildernessResult(state)
        const extraFatigue = event ? wildernessHazardFatigue(wildernessHazardEvents[event.number], p.hazard) : 0
        if (event?.number === 67 && p.silentHut) return plan({ pending: { ...p, hazard: undefined,
          silentHut: { ...p.silentHut, trapCleared: true } } }, 0, event.title)
        if (event?.number === 62 && p.merchantChest) return plan({ pending: { ...p, hazard: undefined,
          merchantChest: { ...p.merchantChest, biteResolved: true } } }, 0, merchantChestSnake.description)
        if (event?.number === 70 && p.hungryMire) {
          const hp = hazardJournal(p.hazard)[0]!.nextHp
          if (!hp) return plan({ travelCheck: undefined, eventDue: false, missions: clearStrongholdWatch(state, mission) }, 0,
            text('Os espinhos derrubaram a vítima no lamaçal.', 'The thorns brought down the trapped character.'))
          const { victim, face, sides } = p.hungryMire
          return plan({ pending: { ...p, hazard: undefined, hungryMire: { victim, face, sides } } }, 0,
            text('Os espinhos atingiram quem está preso. Ainda é possível tentar escapar.', 'The thorns struck the trapped member, who can try to escape again.'))
        }
        const directHit = wildernessHazardSpec(state)?.directHit
        return plan({ travelCheck: undefined, eventDue: false, missions: clearStrongholdWatch(state, mission) }, 0,
          event?.number === 44 ? wolfBite.description
          : directHit ? text('Um sobrevivente atacou com uma faca antes de morrer.', 'A survivor struck with a knife before dying.')
          : event?.number === 48 ? text('A busca na torre provocou um desabamento.', 'The search in the tower caused a collapse.')
          : extraFatigue ? text('A travessia causou ' + extraFatigue + ' Fadiga aos envolvidos.', 'The crossing caused ' + extraFatigue + ' Fatigue for those involved.')
            : event?.title ?? (p.hazard.avalanche ? text('Avalanche durante a jornada.', 'Avalanche during the Shift.') : text(p.hazard.name, p.hazard.name)))
      }
      if (hasTerritorialEncounter(p)) {
        const patrol = territorialPatrolHere(state)
        const territory = patrol?.territory ?? travelTerritory(state)
        if (!territory || !ending || !p.tactical || !prompt(state)?.encounter) return
        const roster = ending === 'escape' ? survivingPatrol(state) : []
        const territorialPatrols = { ...state.territorialPatrols }
        if (roster.length) territorialPatrols[state.current!] = { territory, roster }
        else delete territorialPatrols[state.current!]
        const named = p.warband?.namedId ?? patrol?.roster.find(group => group.namedId)?.namedId
        const iceguard = findIceguard(named)
        const namedDefeated = iceguard && p.tactical.enemies.some(enemy => enemy.namedId === iceguard.id && !enemy.hp)
        return plan({ travelCheck: undefined, eventDue: false, territorialPatrols,
          missions: clearStrongholdWatch(state, mission), namedWarbands: warbandDeaths(state, named, p.tactical),
          ...(namedDefeated && { namedIceguards: { ...state.namedIceguards, [iceguard.id]: {
            at: state.minute, site: state.current!, sightings: state.namedIceguards?.[iceguard.id]?.sightings ?? 1,
            ...state.namedIceguards?.[iceguard.id], defeatedAt: state.minute + sceneMinutes,
          } } }) }, sceneMinutes, roster.length
          ? text('O bando sobrevivente continua no hexágono. Quem recuou ganha 4 Fadiga.',
            'The surviving warband remains in the hex. Those who escaped gain 4 Fatigue.') : prompt(state)?.detail)
      }
      if (hasDayEncounter(p) || hasNightEncounter(p) || hasMistBattle(state)) {
        const encounter = prompt(state)
        if (!encounter?.encounter || !ending || !p.tactical || fallenMistbloods(state) && !p.mistLoot) return
        const materials = p.mistSpoils && mistTreasure(p.mistSpoils)
        const detail = materials ? text((p.mistLoot?.hero ? 'Recolhido · ' : 'Deixado no local · ') + materials.map(item => item.quantity + ' × ' + item.name[0]).join(' · '),
          (p.mistLoot?.hero ? 'Collected · ' : 'Left behind · ') + materials.map(item => item.quantity + ' × ' + item.name[1]).join(' · ')) : undefined
        return plan({ travelCheck: undefined, eventDue: false,
          missions: clearStrongholdWatch(state, mission), ...(hasWildernessMist(state) && { weather: startMist(state) }),
          namedWarbands: warbandDeaths(state, p.warband?.namedId, p.tactical) }, sceneMinutes, detail ?? encounter.detail)
      }
      if (p.wildernessConflict) {
        const result = wildernessConflictOutcome(state)
        const event = wildernessResult(state)
        if (!result || !event || wildernessConflictSearchPending(state) || wildernessConflictTransfer(state)) return
        const follow = { travelCheck: undefined, eventDue: false, missions: clearStrongholdWatch(state, mission) }
        const transfer = p.wildernessConflict.settled && wildernessConflictTransfer({
          ...state, pending: { ...p, wildernessConflict: { ...p.wildernessConflict, settled: undefined } },
        })
        const amount = transfer?.amount
        const units = transfer?.kind === 'rations' ? text('rações', 'rations')
          : transfer?.kind === 'fowl' ? text('porções de carne de ave', 'portions of fowl meat') : text('pratas', 'silver')
        const equipment = transfer?.kind === 'equipment' ? conflictEquipmentName(transfer.item) : undefined
        const materials = wildernessCraftMaterials(transfer)
        const settlement = materials ? text((p.wildernessConflict.settled?.hero ? 'Recolhido · ' : 'Deixado no local · ')
          + materials.map(item => item.quantity + ' × ' + item.name[0]).join(' · '),
          (p.wildernessConflict.settled?.hero ? 'Collected · ' : 'Left behind · ')
          + materials.map(item => item.quantity + ' × ' + item.name[1]).join(' · ')) : equipment
          ? p.wildernessConflict.settled?.hero
            ? text('Item recolhido · ' + equipment[0], 'Item collected · ' + equipment[1])
            : text('Item deixado no local · ' + equipment[0], 'Item left behind · ' + equipment[1])
          : amount === undefined ? undefined : amount < 0
          ? text('A companhia pagou ' + -amount + ' pratas e seguiu viagem.', 'The company paid ' + -amount + ' silver and continued traveling.')
          : p.wildernessConflict.settled?.hero
            ? text('A companhia recolheu ' + amount + ' ' + units[0] + '.', 'The company collected ' + amount + ' ' + units[1] + '.')
            : text('A companhia deixou ' + amount + ' ' + units[0] + ' no local.', 'The company left ' + amount + ' ' + units[1] + ' behind.')
        if (event.number === 50 && state.current) {
          const site = state.current
          if (result === 'retreat' || result === 'fight' && (ending === 'escape' || ending === 'defeat') && p.tactical) {
            const previous = bridgeBlockadeHere(state)
            const blockade: BridgeBlockade = previous ?? { companySize: p.companySize ?? state.party.length }
            const back = bridgeRetreatHex(state)
            const bridgeTolls = { ...state.bridgeTolls, [site]: p.tactical
              ? { ...blockade, held: regroupAfterFlee(p, state.party), roster: wildernessConflictRoster(state)?.roster, moraleChecks: p.opposition?.checked }
              : blockade }
            const detail = back ? text('A companhia recuou. Os Skulkrins continuam bloqueando a ponte.',
              'The company turned back. The Skulkrin still block the bridge.') : text('Os Skulkrins continuam bloqueando a ponte.',
              'The Skulkrin still block the bridge.')
            return plan({ ...follow, bridgeTolls, travel: undefined,
              ...(back && { current: back, previous: site, enteredFrom: site }),
              namedWarbands: warbandDeaths(state, p.warband?.namedId, p.tactical) }, p.tactical ? sceneMinutes : 0, detail)
          }
          if (ending === 'victory' && p.tactical && travelEncounterVictory(state)) return plan({ ...follow,
            bridgeTolls: { ...state.bridgeTolls, [site]: 'cleared' }, namedWarbands: warbandDeaths(state, p.warband?.namedId, p.tactical),
          }, sceneMinutes, text('A companhia derrotou os guardas. A ponte está livre.', 'The company defeated the guards. The bridge is clear.'))
        }
        if (result === 'avoid' && isTreantHand(event.number)) return plan(follow, 0,
          text('O Treant acreditou na pessoa que salvou e voltou para a floresta.', 'The Treant believed the traveler it saved and returned to the woods.'))
        if (result === 'avoid' && event.number === 57) return plan(follow, 0,
          text('A conversa falhou, mas os peregrinos deixaram a companhia passar.',
            'The conversation failed, but the pilgrims let the company pass.'))
        if (result === 'avoid') return plan(follow, 0, settlement ?? text('A companhia evitou o confronto e seguiu viagem.',
          'The company avoided the fight and continued traveling.'))
        if (result === 'pass' && event.number === 19) return plan(follow, 0, wildernessNightfall(state)
          ? text('A companhia deixou os Skraeth’khar cercados e seguiu viagem.', 'The company left the Skraeth’khar surrounded and continued traveling.')
          : text('A companhia encontrou apenas os restos de Skraeth’khar.', 'The company found only Skraeth’khar remains.'))
        if (result === 'pass' && event.number === 18) return plan({ ...follow, baraldakOutcome: 'left' }, 0,
          text('A companhia deixou Baraldak cercado e seguiu viagem.', 'The company left Baraldak surrounded and continued traveling.'))
        if (result === 'pass' && event.number === 3) return plan({ ...follow, travel: undefined }, untilNextDawn(state.minute),
          text('A companhia ficou no esconderijo. Ao amanhecer, os dragões já tinham voltado para as tocas.',
            'The company stayed hidden. By dawn the dragons had returned to their lairs.'))
        if (result === 'pass' && event.number === 57) return plan(follow, 0,
          text('A companhia se afastou dos peregrinos e seguiu viagem.', 'The company withdrew from the pilgrims and continued traveling.'))
        if (result === 'pass' && event.number === 123 && p.wildernessConflict.approach === 'enter')
          return plan(follow, 0, text('A busca nos destroços não rendeu provisões. A companhia seguiu viagem.',
            'The search of the wreckage yielded no supplies. The company continued traveling.'))
        if (result === 'pass' && event.number === 112) return plan(follow, 0,
          text('A companhia se afastou dos totens sem chamar atenção.', 'The company withdrew from the totems without drawing attention.'))
        if (result === 'pass' && event.number === 111 && state.ulrokTrialPassage) return plan(follow, 0,
          text('Os guardas Ulroks reconheceram a companhia e liberaram a passagem.',
            'The Ulrok guards recognized the company and granted passage.'))
        if (result === 'pass' && event.number === 105) return plan(follow, 0,
          text('A companhia seguiu viagem. O Vingativo já havia sido derrotado.',
            'The company continued traveling. The Vengeful had already fallen.'))
        if (result === 'pass' && event.number === 38) return plan(follow, 0,
          text('Os Corvos Famintos reconheceram a liderança da Guarda do Gelo e se dispersaram.',
            'The Hunger Crows recognized the Iceguard captain and scattered.'))
        if (result === 'pass') return plan(follow, 0, event.number === 74
          ? text('A companhia seguiu viagem. Os traficantes levaram os dois cativos.',
            'The company continued traveling. The traders took both captives.')
          : event.number === 64 ? text('A companhia deixou a região antes de os lobos se aproximarem.',
            'The company left the area before the wolves drew near.')
            : text('A companhia passou pelo local e seguiu viagem.', 'The company passed through and continued traveling.'))
        if (!p.tactical || !ending || !hasWildernessConflictBattle(state) || ending === 'victory' && !travelEncounterVictory(state)) return
        const namedWarbands = warbandDeaths(state, p.warband?.namedId, p.tactical)
        if (event.number === 114 && (!p.trialChampion || ending !== 'victory' && ending !== 'defeat'
          || (ending === 'victory') !== ulrokTrialWon(state))) return
        if ((event.number === 112 || event.number === 114) && ending === 'victory') {
          const reputation = nextReputation(state, 2)
          const gain = reputationLabel(reputation - state.reputation)
          const detail = event.number === 112
            ? text('A companhia venceu os Ulroks junto aos totens.', 'The company defeated the Ulroks at the totems.')
            : text('O jovem Ulrok caiu. Os combatentes abriram passagem em reconhecimento à companhia.',
              'The young Ulrok fell. The warriors granted the company passage in recognition of the victory.')
          const report = text(detail[0] + ' Reputação ' + gain + '.', detail[1] + ' Reputation ' + gain + '.')
          return plan({ ...follow, namedWarbands, reputation, ...(event.number === 114 && { ulrokTrialPassage: true }) },
            sceneMinutes, report)
        }
        if (event.number === 114) return plan(follow, sceneMinutes,
          text('O jovem venceu o duelo e foi recebido como adulto. Os Ulroks deixaram o restante da companhia partir.',
            'The youth won the duel and was welcomed as an adult. The Ulroks let the rest of the company leave.'))
        if (event.number === 105 && vengefulSlain(p.tactical)) {
          const detail = text('O Vingativo foi destruído.', 'The Vengeful was destroyed.')
          return plan({ ...follow, vengefulDefeated: true }, sceneMinutes, detail, undefined,
            settlement && text(detail[0] + ' ' + settlement[0], detail[1] + ' ' + settlement[1]))
        }
        if (isTreantHand(event.number)) {
          return plan(follow, sceneMinutes, settlement ?? (ending === 'victory'
            ? text('A companhia derrotou os Entes.', 'The company defeated the Treants.') : undefined))
        }
        if (event.number === 109 && p.wolfMenaceKey) {
          const defeated = ending === 'victory'
          const wolfMenaces = state.wolfMenaces?.map(hunt => hunt.key === p.wolfMenaceKey
            ? { ...hunt, defeated: defeated ? true as const : undefined, held: defeated ? undefined : regroupAfterFlee(p, state.party) } : hunt)
          const detail = defeated ? text('A matilha foi vencida. Volte ao hexágono dos pastores para receber 15 pratas.',
            'The pack was defeated. Return to the herders’ hex to collect 15 silver.')
            : text('Os lobos sobreviventes continuam na montanha.', 'The surviving wolves remain on the mountain.')
          return plan({ ...follow, wolfMenaces }, sceneMinutes, detail, undefined,
            settlement && text(detail[0] + ' ' + settlement[0], detail[1] + ' ' + settlement[1]))
        }
        if (event.number === 75 && p.merchantRaidKey) {
          const recovered = ending === 'victory'
          const held = recovered ? undefined : regroupAfterFlee(p, state.party)
          const merchantRaids = state.merchantRaids?.map(raid => raid.key === p.merchantRaidKey
            ? { ...raid, recovered: recovered ? true as const : undefined, held } : raid)
          const detail = recovered ? text('A família recuperou seus bens e seguiu viagem.',
            'The family recovered their goods and continued traveling.') : text('Os bandidos ainda guardam os bens roubados. A família permanece com a companhia.',
            'The bandits still hold the stolen goods. The family remains with the company.')
          return plan({ ...follow, namedWarbands, merchantRaids }, sceneMinutes, detail, undefined,
            settlement && text(detail[0] + ' ' + settlement[0], detail[1] + ' ' + settlement[1]))
        }
        if (event.number === 57 && ending === 'victory') return plan({ ...follow, namedWarbands }, sceneMinutes,
          text('A companhia derrotou o bando dos peregrinos.', 'The company defeated the pilgrims’ warband.'))
        if (event.number === 58) {
          const detail = ending === 'victory' ? text('O viajante morreu. A companhia derrotou os Corvos Famintos.',
            'The traveler died. The company defeated the Hunger Crows.')
            : ending === 'escape' ? text('O viajante morreu. A companhia se retirou do confronto com os corvos.',
              'The traveler died. The company withdrew from the fight with the crows.')
              : text('O viajante morreu. O confronto com os corvos terminou.', 'The traveler died. The encounter with the crows ended.')
          const report = settlement && text(detail[0] + ' ' + settlement[0], detail[1] + ' ' + settlement[1])
          return plan(follow, sceneMinutes, detail, undefined, report)
        }
        if (event.number === 54 && state.current) {
          const duel = p.wildernessConflict.approach === 'duel'
          const survivors = p.tactical.enemies.filter(enemy => enemy.hp > 0)
          const returning = ending === 'escape' ? {
            chief: survivors.some(enemy => enemy.profileId === 'commander'),
            followers: duel ? banditChallengeGroup(state).followers : survivors.filter(enemy => enemy.profileId === 'bandit').length,
          } : undefined
          const detail = ending === 'escape'
            ? text('A companhia abandonou o hexágono e ganhou 4 Fadiga. Os bandidos sobreviventes permanecem aqui.',
              'The company left the hex and gained 4 Fatigue. Surviving bandits remain here.')
            : duel ? ending === 'victory'
              ? text('O capitão venceu o duelo e os demais bandidos fugiram.', 'The captain won the duel and the other bandits fled.')
              : text('O chefe bandido venceu o duelo.', 'The bandit chief won the duel.')
              : ending === 'victory' ? text('A companhia derrotou o bando.', 'The company defeated the gang.')
                : text('O bando venceu o confronto.', 'The gang won the fight.')
          return plan({ ...follow, banditChallenges: { ...state.banditChallenges, [state.current]: returning } }, sceneMinutes, detail)
        }
        if (event.number === 18) {
          const hp = p.tactical.enemies.find(enemy => enemy.kind === 'npc' && enemy.namedId === baraldakId)?.hp ?? 0
          if (!hp) return plan({ ...follow, baraldakOutcome: 'died' }, sceneMinutes,
            text('Baraldak morreu durante o confronto.', 'Baraldak died during the encounter.'))
          if (ending !== 'victory') return plan({ ...follow, baraldakOutcome: 'left' }, sceneMinutes,
            text('A companhia se retirou enquanto Baraldak ainda lutava.', 'The company withdrew while Baraldak was still fighting.'))
          if (!hasRoomForRecruit(state) || state.iceguards?.includes(state.party[0]!)) return plan({ ...follow, baraldakOutcome: 'left' }, sceneMinutes,
            text('Baraldak agradeceu a ajuda e seguiu seu caminho.', 'Baraldak thanked the company and went on his way.'))
          return plan({ ...follow, pending: { id: 'contact', guided: true,
            recruit: { kind: 'baraldak', id: baraldakId, ancestry: 'dwarf', hp, silver: 0 } } }, sceneMinutes,
            text('A companhia salvou Baraldak.', 'The company rescued Baraldak.'))
        }
        if (event.number === 80 && current) {
          if (ending === 'victory') return plan({ ...follow, namedWarbands, travel: undefined,
            locations: recordWildernessCave(state, current, event), pending: { id: 'rest', managedJourney: true, guided: true } },
          sceneMinutes, text('A companhia afastou os saqueadores e pode acampar na caverna.',
            'The company drove off the raiders and can camp in the cave.'))
          return plan({ ...follow, namedWarbands }, sceneMinutes, text('Os saqueadores ainda ocupam a entrada da caverna.',
            'The raiders still hold the entrance to the cave.'))
        }
        if (event.number === 19 && ending === 'victory') {
          const thanks = text('Os dois Skraeth’khar sobreviveram e agradeceram o resgate.', 'Both Skraeth’khar survived and thanked the company for the rescue.')
          return plan({ ...follow, namedWarbands }, sceneMinutes, settlement ? text(thanks[0] + ' ' + settlement[0], thanks[1] + ' ' + settlement[1]) : thanks)
        }
        if (event.number === 36 && ending === 'victory') return plan({ ...follow, namedWarbands }, sceneMinutes,
          settlement ?? text('A companhia afastou os ratos e vasculhou o campo. Nada de valor foi encontrado.',
            'The company drove off the rats and searched the field. Nothing of value was found.'))
        if (event.number === 45 && ending === 'victory') return plan({ ...follow, namedWarbands }, sceneMinutes,
          settlement ?? text('A companhia vasculhou os pertences dos Skulkrin e seguiu viagem sem encontrar um totem.',
            'The company searched the Skulkrin belongings and continued without finding a totem.'))
        return plan({ ...follow, namedWarbands },
          sceneMinutes, settlement ?? (event.number === 74 && ending === 'victory'
            ? text('Os dois cativos foram libertados.', 'Both captives were freed.') : undefined))
      }
      if (p.target === 'wilderness') {
        const event = wildernessResult(state)
        const choice = p.wildernessChoice
        if (!event || !current) return
        const follow = { travelCheck: undefined, eventDue: false, missions: clearStrongholdWatch(state, mission) }
        if (event.number === 70 && p.hungryMire) {
          if (!p.hungryMire.helpers || !p.check || !checkPassed(p.check)) return
          return plan(follow, 0, text('O personagem se soltou dos espinhos e saiu do lamaçal.', 'The trapped character broke free of the thorns and escaped the mire.'))
        }
        if (isTreantHand(event.number)) {
          if (!p.treantHand && choice?.note?.trim()) return plan(follow)
          if (!p.treantHand?.greeted) return
          return plan(follow, 0, event.number === 115
            ? text('O Ente de Farorn reconheceu a Guarda do Gelo e recuou.', 'The Farorn Treant recognized the Iceguard and withdrew.')
            : text('O Ente de Fangrim sorriu para a pessoa Feérica e voltou para a floresta.', 'The Fangrim Treant smiled at the Fey traveler and returned to the woods.'))
        }
        if (event.number === 28) {
          if (p.packLoss) return plan(follow, 0, packLossResult(p.packLoss))
          return choice?.note?.trim() ? plan(follow) : undefined
        }
        if (event.number === 104) {
          if (p.beggarGift) {
            const { amount } = p.beggarGift
            return plan(follow, 0, text('O grupo agradeceu a doação de ' + amount + (amount === 1 ? ' ração.' : ' rações.'),
              'The group thanked the company for donating ' + amount + (amount === 1 ? ' ration.' : ' rations.')))
          }
          if (p.packLoss) return plan(follow, 0, packLossResult(p.packLoss))
          if (p.beggarRisk !== undefined && p.beggarRisk <= 4) return plan(follow, 0,
            text('O grupo se dispersou, e a companhia conferiu a carga antes de seguir viagem.',
              'The group scattered, and the company checked its load before traveling on.'))
          if (p.beggarRisk === undefined && choice?.note?.trim()) return plan(follow)
          return
        }
        if (event.number === 106) {
          const decision = p.shackledDecision?.decision
          if (decision === 'pass') return plan(follow, 0,
            text('A companhia seguiu viagem.', 'The company continued traveling.'))
          if (decision === 'free') return plan({ ...follow, shackledStrength: 'free' }, 0,
            text('A companhia pagou 20 pratas e quebrou as correntes do Troll do Gelo. Ele partiu para a mata.',
              'The company paid 20 silver and broke the Ice Troll’s chains. He left for the woods.'))
          if (decision === 'recruit') return plan({ ...follow, shackledStrength: 'recruit', krakuulHp: krakuulMaxHp }, 0,
            text('A companhia pagou 20 pratas pela liberdade de Krakuul. O Troll do Gelo aceitou viajar com o grupo.',
              'The company paid 20 silver for Krakuul’s freedom. The Ice Troll agreed to travel with them.'))
          if (decision === 'decline') return plan({ ...follow, shackledStrength: 'decline' }, 0,
            text('A companhia recusou a oferta e deixou o traficante para trás.', 'The company declined the offer and left the trader behind.'))
          if (choice?.note?.trim()) return plan({ ...follow, shackledStrength: state.shackledStrength ?? 'recorded' })
          return
        }
        if (event.number === 107) return plan(follow, 0,
          text('A companhia passou sob as gaiolas e seguiu viagem.', 'The company passed below the cages and continued traveling.'))
        if (event.number === 109) {
          const existing = localWolfMenace(state)
          if (choice?.note?.trim()) return plan(follow)
          if (existing && choice) return plan(follow, 0,
            text('Os pastores se lembram do pedido. A companhia seguiu viagem.', 'The herders remember their request. The company continued traveling.'))
          if (choice) return plan(follow, 0,
            text('A companhia ouviu os pastores e seguiu viagem.', 'The company heard the herders out and continued traveling.'))
          if (!p.check || p.luckReroll || !p.faces) return
          if (!checkPassed(p.check)) return plan(follow, 0,
            text('Os rastros se perderam. Os pastores ficaram sem saber onde a matilha se esconde.', 'The tracks were lost. The herders still do not know where the pack is hiding.'))
          const mountain = nearestWolfMountain(state)
          if (!mountain) return
          const hunt: WolfMenace = { key: 'wolf-menace-' + (state.wolfMenaces?.length ?? 0), origin: current.id, mountain, eventFaces: p.faces }
          const target = locationFor(state, mountain)!
          return plan({ ...follow, travel: undefined, wolfMenaces: [...state.wolfMenaces ?? [], hunt],
            locations: revealTerrain(state, mountain, 'mountain') }, 0,
          text('Os rastros levam a ' + target.name[0] + '. Os pastores esperam aqui pelo desfecho.',
            'The tracks lead to ' + target.name[1] + '. The herders will wait here for news.'))
        }
        if (event.number === 103) {
          const tree = p.hollowTree
          if (!tree) return choice && plan(follow, 0,
            text('A companhia deixou a árvore para trás.', 'The company left the tree behind.'))
          if (tree.face === 6 && tree.hero) return plan(follow, 0,
            text('Um escorpião ferroou quem pôs a mão no tronco.', 'A scorpion stung the person who reached into the trunk.'))
          if (tree.silver === undefined) return
          if (tree.hero) return plan(follow, 0, text('A companhia recolheu ' + tree.silver + (tree.silver === 1 ? ' prata' : ' pratas') + ' da caixa.',
            'The company collected ' + tree.silver + ' silver from the box.'))
          return plan(follow, 0, text('A companhia deixou as moedas no tronco.', 'The company left the coins inside the trunk.'))
        }
        if (event.number === 62) {
          const chest = p.merchantChest
          if (!chest) return choice && plan(follow, 0, text('A companhia deixou o baú para trás.', 'The company left the chest behind.'))
          const reward = merchantChestReward(chest)
          if (!chest.claim || !reward) return
          if (!chest.claim.hero) return plan(follow, 0, text('A companhia deixou o conteúdo do baú para trás.', 'The company left the chest’s contents behind.'))
          const detail = reward.lot ? text('Poção recolhida: ' + reward.lot.name[0] + '.', 'Potion collected: ' + reward.lot.name[1] + '.')
            : text(reward.silver === 1 ? '1 prata recolhida do baú.' : reward.silver + ' pratas recolhidas do baú.',
              reward.silver + ' silver collected from the chest.')
          return plan(follow, 0, detail)
        }
        if (isBloodTrail(event.number)) {
          const trail = p.bloodTrail
          if (!trail && choice?.note?.trim()) return plan(follow)
          if (event.number === 93) {
            if (choice && !trail?.aid) return plan(follow, 0,
              text('A companhia deixou a pessoa feérica na estrada.', 'The company left the Fey traveler by the road.'))
            if (!trail?.medicine) return
            return plan(follow, 0, checkPassed(trail.medicine)
              ? text('A pessoa feérica sobreviveu e entregou o Amuleto Feérico a quem prestou o socorro.',
                'The Fey traveler survived and gave a Fey Charm to the character who treated them.')
              : text('Apesar do socorro, a pessoa feérica morreu.', 'Despite receiving aid, the Fey traveler died.'))
          }
          if (choice && !trail?.aid) return plan(follow, 0, trail
            ? text('A companhia encontrou o viajante ferido e seguiu viagem.', 'The company found the wounded traveler and continued traveling.')
            : text('A companhia deixou os rastros para trás.', 'The company left the tracks behind.'))
          if (!trail?.medicine || bloodTrailNeedsDie(event.number, trail)) return
          const silver = bloodTrailSilver(event.number, trail.medicine, trail.face)
          if (silver) {
            const message = event.number === 58
              ? text('O viajante agradeceu o socorro, alertou sobre as aves negras e entregou 10 pratas.',
                'The traveler thanked the company, warned them about black birds, and gave them 10 silver.')
              : text('O viajante entregou ' + silver + ' pratas e adormeceu.', 'The traveler gave the company ' + silver + ' silver and fell asleep.')
            return plan(follow, 0, message)
          }
          return plan(follow, 0, event.number === 58
            ? text('O viajante morreu após alertar sobre as aves negras. A companhia seguiu viagem.',
              'The traveler died after warning the company about black birds. The company continued traveling.')
            : text('O tratamento falhou. O viajante, com dor, mandou a companhia embora.',
              'The treatment failed. In pain, the traveler told the company to leave.'))
        }
        if (event.number === 68) {
          const rescue = p.animalRescue
          if (!rescue) return choice && plan(follow, 0,
            text('A companhia deixou o cão na neve e seguiu viagem.', 'The company left the hound in the snow and moved on.'))
          if (!rescue.handling || !rescue.taming) return
          if (!checkPassed(rescue.handling)) return plan(follow, 0,
            text('O cão aceitou a ração, mas se afastou assustado.', 'The hound took the ration but limped away in fear.'))
          if (!rescue.adopted) return
          const hound = { namedId: 'hound-' + rescue.taming.key, hp: houndMaxHp, hound: true as const, name: rescue.name }
          const name = animalCompanion(hound).name
          return plan({ ...follow, animalCompanions: [...state.animalCompanions ?? [], hound] }, 0,
            text(name[0] + ' agora acompanha o grupo.', name[1] + ' now travels with the company.'))
        }
        if (event.number === 44) {
          const trap = p.animalRescue
          if (trap?.taming && trap.handling) {
            if (!checkPassed(trap.handling)) return plan(follow, 0,
              text('A companhia ofereceu a ração, mas o lobo fugiu.', 'The company offered the ration, but the wolf fled.'))
            const wolf = { namedId: 'wolf-' + trap.taming.key, hp: wolfMaxHp }
            return plan({ ...follow, animalCompanions: [...state.animalCompanions ?? [], wolf] }, 0,
              text('O lobo aceitou a ração e se juntou à companhia.', 'The wolf accepted the ration and joined the company.'))
          }
          if (!trap && choice?.note?.trim()) return plan(follow)
          if (choice && (!trap || trap.strength && checkPassed(trap.strength) && !trap.taming))
            return plan(follow, 0, trap
              ? text('A companhia libertou o lobo e o deixou partir.', 'The company freed the wolf and let it go.')
              : text('A companhia passou pela armadilha sem se aproximar.', 'The company passed the trap without approaching it.'))
          return
        }
        if (!choice) return
        if (event.number === 30) return plan(follow, 0,
          text('A companhia deixou o bilhete e seguiu viagem.', 'The company left the dispatch and continued traveling.'))
        if (event.number === 55) return plan(follow, 0,
          text('A companhia despediu-se do Treant e seguiu viagem.', 'The company took leave of the Treant and moved on.'))
        if (event.number === 51) {
          const reputation = nextReputation(state, -1)
          const loss = reputationLabel(reputation - state.reputation)
          return plan({ ...follow, reputation }, 0,
            text('A companhia deixou a criança na estrada. Reputação ' + loss + '.', 'The company left the child on the road. Reputation ' + loss + '.'))
        }
        if (event.number === 48) return plan(follow, 0,
          text('A companhia deixou a torre em ruínas e seguiu viagem.', 'The company left the ruined tower and continued traveling.'))
        if (event.number === 39) return plan(follow, 0,
          text('A companhia deixou a água intocada.', 'The company left the water untouched.'))
        if (event.number === 34) return plan(follow, 0,
          text('A companhia se despediu da caravana mercante e seguiu viagem.', 'The company left the market caravan and continued traveling.'))
        if (event.number === 56 && !choice.note?.trim()) return plan(follow, 0,
          text('A companhia se despediu dos mercadores anões e seguiu viagem.', 'The company said farewell to the dwarven merchants and continued traveling.'))
        if (event.number === 18) return plan({ ...follow, baraldakOutcome: state.baraldakOutcome ?? 'left' }, 0,
          text('A companhia seguiu viagem.', 'The company continued traveling.'))
        if (event.number === 4) {
          if (choice.fey) return plan(follow, 0, text('A mata respeitou a presença feérica.', 'The woods respected the Fey presence.'))
          return plan({ ...follow, wildernessWander: {}, travel: undefined }, 0,
            text('Na próxima viagem, a mata força uma direção aleatória por um hexágono.',
              'On the next journey, the woods force a random direction for one hex.'))
        }
        const caveChoice = wildernessCaveChoice(state)
        if (caveChoice) {
          const discovered = caveChoice.found && (choice.descend || event.number === 73)
          const locations = discovered ? recordWildernessCave(state, current, event) : state.locations
          const detail = choice.descend
            ? event.number === 23 ? text('A entrada desaba atrás da companhia. A única saída fica na câmara final.',
              'The entrance collapses behind the company. The only exit is in the final chamber.')
              : event.number === 80 ? text('A companhia entrou para explorar a caverna.', 'The company entered to explore the cave.')
              : text('O poço se estreita e leva a uma caverna. A saída fica na câmara final.',
                'The shaft narrows into a cave. The exit lies in the final chamber.')
            : discovered ? text('A entrada encoberta está marcada no mapa.', 'The concealed entrance is marked on the map.')
              : caveChoice.found ? text('A companhia deixou a abertura para trás.', 'The company left the opening behind.')
                : text('As rochas se aquietaram. A companhia saiu sem encontrar a abertura.', 'The rocks settled. The company left without finding the opening.')
          return plan({ ...follow, locations, travel: choice.descend ? undefined : state.travel }, 0, detail)
        }
        if (event.number === 41) {
          const name = choice.name?.trim()
          const ruin: Location = { ...current, name: name ? text(name, name) : event.title,
            description: text('Ruínas recém-descobertas, infestadas por aranhas de Icemark.', 'Newly discovered ruins infested with Icemark spiders.'),
            kind: 'site', discoveredRuin: true, visited: true }
          const locations = state.locations.some(location => location.id === current.id) ? updateLocation(state, ruin) : [...state.locations, ruin]
          return plan({ ...follow, locations, travel: undefined }, 0,
            text('As ruínas foram marcadas no mapa. A entrada está disponível agora ou numa visita futura.',
              'The ruins were marked on the map. The entrance is available now or on a future visit.'))
        }
        if (hasWildernessMist(state)) return plan({ ...follow, weather: startMist(state) }, 0,
          text('A Névoa cobriu o hexágono. Uma pessoa viajando só passa sem enfrentar os Sangues da Névoa.',
            'Mist covered the hex. A lone traveler passes without facing any Mistbloods.'))
        if (isGatheringEvent(event.number) && !choice.note) {
          if (!choice.gather) return plan(follow, 0, text('A companhia seguiu viagem.', 'The company continued traveling.'))
          return plan({ ...follow, travel: undefined,
            wildernessGathering: { event: event.number, site: current.id, until: state.minute + shiftMinutes } },
            0, wildernessGatheringEvents[event.number].hint)
        }
        if (event.number === 95) {
          const until = (Math.floor(state.minute / shiftMinutes) + 1) * shiftMinutes
          const safe = !!choice.payer
          return plan({ ...follow, wandererWarning: { until, safe } }, 0, safe
            ? text('Por 5 pratas, a companhia cruza os hexágonos sem ocorrências aleatórias até o fim do turno do dia.',
              'For 5 silver, the company crosses hexes without random incidents until the end of the quarter.')
            : text('Até o fim do turno do dia, cada hexágono aberto percorrido provoca uma ocorrência.',
              'Until the end of the quarter, each open hex entered triggers an incident.'))
        }
        if (event.number === 125) {
          if (!choice.payer) return plan(follow, 0, text('A companhia seguiu viagem sem contratar o guia.', 'The company continued without hiring the scout.'))
          return plan({ ...follow, wildernessScoutUntil: (Math.floor(state.minute / dayMinutes) + 1) * dayMinutes }, 0,
            text(scoutPrice + ' pratas pagas. O guia orienta a companhia até o fim do dia.',
              scoutPrice + ' silver paid. The scout guides the company through the end of the day.'))
        }
        if (event.number === 15) return plan(follow, 0,
          text('A companhia deixou o campo de batalha e seguiu viagem.', 'The company left the battlefield and continued traveling.'))
        if (event.number === 120) return plan(follow, 0,
          text('A companhia passou pela cabana sem entrar.', 'The company passed the hut without entering.'))
        if (event.number === 101) return plan(follow, 0,
          text('Os caçadores falaram de Xarthuun, um dragão que dizem existir em Icemark.', 'The hunters spoke of Xarthuun, a dragon rumored to live in Icemark.'))
        if (event.number === 94) return plan(follow, 0,
          text('A companhia deixou os vendedores de pó para trás.', 'The company left the dust dealers behind.'))
        if (event.number === 75) return plan(follow, 0,
          text('A companhia seguiu viagem sem procurar os bens da família.', 'The company continued traveling without looking for the family’s goods.'))
        if (event.number === 61) return plan(follow, 0,
          text('A companhia deixou o estandarte na neve.', 'The company left the banner in the snow.'))
        if (event.number === 76) return plan(follow, 0,
          text('A companhia seguiu viagem sem precisar das ervas do eremita.', 'The company continued without needing the hermit’s herbs.'))
        if (event.number === 67) return plan(follow, 0,
          text('A companhia deixou as bandagens na cabana.', 'The company left the bandages in the hut.'))
        return plan(follow)
      }
      if (check?.code !== undefined) {
        const encounter = p.target === 'encounter'
        const back = outcome === 'withdraw' && !p.resolution?.retreatTo || outcome === 'failure' && check.code === 12 && !encounter
        const consequence = back ? text('A companhia voltou ao hexágono anterior.', 'The company returned to the previous hex.')
          : !encounter && check.code === 12 && outcome === 'success'
            ? text('O navegador reencontrou a rota. A companhia manteve o avanço.', 'The navigator found the route. The company kept its progress.')
            : encounter || p.trackMist ? prompt(state)!.detail : complicationText(check.code)
        let weather = state.weather
        if (p.trackMist) weather = startMist(state)
        else if (p.trackWeather && !encounter && isWeatherCode(check.code)) {
          const origin = current!.id
          const affected = isStorm(check.code) ? [origin, ...routeDestinations(state, origin).map(place => place.id)] : [origin]
          const name = weatherNames[check.code]
          weather = [...weather.filter(effect => effect.origin !== origin || weatherName(effect) !== name),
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
      const objective = index === 2 && mission && !mission.kind && (mission.destination ?? mission.id) === current!.id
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
    case 'leave': {
      if (p.dungeonBacktrack && state.room !== undefined) return plan({ room: undefined }, sceneMinutes,
        text('A companhia chega à entrada. Você pode sair do local ou voltar a explorar.',
          'The party reaches the entrance. You can leave the site or resume exploration.'))
      if (caveExitHere(state)) return plan({ inside: false, room: undefined,
        locations: updateLocation(state, { ...current!, oneWayCave: 'exit' }) }, sceneMinutes,
      text('A companhia saiu da caverna no mesmo hexágono. A saída está marcada no mapa.',
        'The company left the cave in the same hex. The exit is marked on the map.'))
      const pet = mission?.kind === 'lostPet' && mission.destination === state.current && mission.petRoom !== undefined && !mission.objectiveDone
      const patch: Partial<SoloState> = { inside: false, room: undefined,
        ...(pet && { missions: state.missions.map(entry => entry.id === mission.id ? { ...mission, objectiveDone: true } : entry) }),
      }
      const petNotice = pet && text('O animal chegou à superfície. Entregue-o nesta cidade.', 'The pet reached the surface. Return it to its owner in this city.')
      const cleanup = sewerCleanupAt(state)
      if (cleanup?.reached && (p.companySize ?? 0) > 0 && state.current) {
        const reputation = nextReputation(state, 2)
        const gain = reputationLabel(reputation - state.reputation)
        return plan({ ...patch, reputation, settlementVisits: { ...state.settlementVisits,
          [state.current]: { ...state.settlementVisits?.[state.current], cleanup: { ...cleanup, completed: true } },
        } }, sceneMinutes, text('Limpeza concluída ao voltar à superfície. Reputação ' + gain + '.',
          'Cleanup completed on returning to the surface. Reputation ' + gain + '.'), petNotice || undefined)
      }
      return plan(patch, sceneMinutes, petNotice || text('As salas descobertas ficam no mapa.', 'Discovered rooms remain on the map.'))
    }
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
      if (!tournament) return plan({ pending: p.xryFree ? undefined : nextMatch }, 0, report)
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
        detail)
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
      success && mission.kind === 'epic' ? text('A companhia recebeu o título de Lorde e o direito de governar uma futura fortaleza.',
        'The party earned the title of Lord and the right to rule a future stronghold.') : undefined)
    }
    case 'breather': {
      const review = p.breatherReview
      if (!review) return
      return plan({ journey: advanceBreather(state, review) }, sceneMinutes,
        text('A companhia fez uma Pausa. O alimento e os PV foram registrados nas fichas.',
          'The company took a Breather. Food and HP were recorded on the sheets.'))
    }
    case 'fountainLeave':
      return plan({ insideFountain: undefined }, 0, text('A companhia voltou para o terreno aberto.', 'The company returned to open ground.'))
    case 'towerLeave':
      return state.tower?.inside === state.current ? plan({ tower: { ...state.tower, inside: undefined } }, shiftMinutes,
        text('A companhia saiu da Torre durante esta Jornada.', 'The company left the Tower during this Shift.')) : undefined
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
  if (command.settlementEvents && (!state.geographicHome || command.id !== 'travel')) return false
  if (command.geographicRetreat && !retreatDestinations(state, command.id).length) return false
  if (command.dungeonBacktrack && !usesDungeonBacktrack(state, command.id)) return false
  if (command.id === 'leave' && place?.oneWayCave && !caveExitHere(state) && !command.dungeonBacktrack) return false
  const legacyEvent = !command.guided && command.id === 'event' && !state.inside && !state.travel && !state.travelCheck && !state.tunnel && !state.settlementArrival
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
  if (command.id === 'enter' && ordinaryDungeonType(state.current, dungeonDiscovery(place)) && !command.sourceWorld && !place?.dungeon?.special) return false
  if (command.id === 'explore' && place?.dungeon?.special) return dungeonPassages(state).some(passage => passage.open && passage.index === passageIndex(command.target))
  if (command.trackMist && (command.id !== 'event' || command.target !== undefined || !command.trackWeather || !canTrackMist(state))) return false
  if (command.id === 'event' && state.travelCheck?.warned && command.target !== warnedEncounterTarget(state)
    && !(hasTerritorialEncounter(command) && travelTerritory(state) === 'iceguard' && state.iceguards?.includes(state.party[0]!))) return false
  if (fixedWildernessEvent(state)) return command.id === 'event' && command.target === 'wilderness'
  if (hasTerritorialEncounter(command)) return Boolean(command.companySize
    && (territorialPatrolHere(state) || travelTerritory(state)) && command.geographicRetreat)
  if (command.id === 'event' && territorialPatrolHere(state)) return false
  if (hasMistEncounter(command)) return Boolean(command.companySize && mistTravelEncounter(state)
    && (!retreatDestinations(state, 'event').length || command.geographicRetreat))
  if (hasNightEncounter(command)) return Boolean(command.companySize && nightTravelEncounter(state)
    && (!retreatDestinations(state, 'event').length || command.geographicRetreat))
  if (hasDayEncounter(command)) return Boolean(command.companySize && daytimeTravelEncounter(state)
    && (!retreatDestinations(state, 'event').length || command.geographicRetreat))
  if (command.id === 'event' && command.target === 'wilderness') return Boolean(wildernessTerrain(state))
    && (!command.companySize || !mistTravelEncounter(state) && (!retreatDestinations(state, 'event').length || command.geographicRetreat))
  if (command.id === 'event' && command.companySize) return false
  if (command.id === 'event' && !state.travelCheck && investigationFoe(state)) return command.target === undefined
  if (command.id === 'event' && command.target === 'encounter') return state.travelCheck?.code !== undefined
  if (command.id === 'hunt') {
    const classified = terrainAt(state)
    return isHuntTerrain(command.habitat) && (!isHuntTerrain(classified) || classified === command.habitat)
      && (!command.contractHunt || activeMission(state)?.kind === 'provisions')
      && command.target === undefined && command.speed === undefined
  }
  if (command.id === 'pickpocket') return !!command.target && canPickpocket(state, command.target) && command.speed === undefined
  if (command.id === 'forage') return isForageKind(command.target) &&
    (command.target !== 'herbs' || !!forageMissionAt(state) || activeWildernessGathering(state)?.action === 'forage')
  if (command.id === 'woodcut' || command.id === 'mine') return !!command.companySize && Number.isInteger(command.companySize) && command.companySize <= state.party.length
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
  if (!command.pace || !command.route || !command.target || !state.current || command.route.slice(1).some(id => settlementEntryClosed(state, id))
    || lostChildEscorts(state).some(escort => lostChildAtDestination(state, escort))) return false
  if (state.wildernessWander && (!command.wanderFace || state.wildernessWander.face && state.wildernessWander.face !== command.wanderFace
    || !wildernessWanderRoutes(state).some(route => route.face === command.wanderFace && route.destination === command.target)
    || command.route.length !== 2 || command.route[0] !== state.current || command.route[1] !== command.target)) return false
  if (!state.wildernessWander && command.wanderFace !== undefined) return false
  const remaining = state.travel?.warnedShift
  if (remaining && (command.pace !== remaining.pace || Boolean(command.difficult) !== remaining.difficult)) return false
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

function endCombatSpellEffects(state: SoloState, current: Pending, command: Command) {
  const board = current.tactical!
  const prior = state.pending
  const before = prior?.tactical
  const { spellHeroConditions, focusedSpells } = current
  if (!before) return { board, heroConditions: spellHeroConditions, focus: focusedSpells }
  const releasedControl = command.type === 'mesmerAction' && endsControl(command.decision, command.token) ? command : undefined
  const controlEnded = (duration: { key: string; control?: true }, token?: number) => !!duration.control && releasedControl !== undefined
    && releasedControl.source === duration.key && releasedControl.token === token
  const watched = before.enemies.filter(enemy => enemy.effects?.some(effect =>
    breaksOnDamage(effect.condition, effect.spell) || effect.spell?.endsOnAction || effect.spell?.fear || releasedControl && effect.spell?.control))
  if (!watched.length && !prior.spellHeroConditions?.some(effect =>
    breaksOnDamage(effect.condition, effect.duration) || effect.duration.endsOnAction || effect.duration.fear || controlEnded(effect.duration, effect.token))
    && !prior.focusedSpells?.some(focus => focus.plan.spellId === 'charm' || focus.plan.spellId === 'fear')) return { board, heroConditions: spellHeroConditions, focus: focusedSpells }

  const cast = command.type === 'spellApply' ? prior.spellCast : undefined
  const attack = command.type === 'attackApply' ? prior.attack : undefined
  const prepared = attack?.plan.imbue?.release?.tracksDebuff && (attack.plan.imbue.spell === 'charm' || attack.plan.imbue.spell === 'fear') && attackHits(attack)
    ? activeImbues(state).find(imbue => imbue.key === attack.plan.imbue?.source) : undefined
  const repeatedCast = !cast?.plan.upkeep && cast?.plan.tracksDebuff && (cast.plan.spellId === 'charm' || cast.plan.spellId === 'fear') ? cast : undefined
  const recast = repeatedCast ? { spell: repeatedCast.plan.spellId, actor: repeatedCast.plan.actor, key: repeatedCast.key }
    : prepared ? { spell: prepared.spell, actor: state.party.indexOf(prepared.caster) + 1, key: attack!.key } : undefined
  const repeatsEffect = (duration: { charmCaster?: number; control?: true; fear?: { caster: number; source: number } }) =>
    recast?.spell === 'charm' && !duration.control && duration.charmCaster === recast.actor || recast?.spell === 'fear' && duration.fear?.caster === recast.actor
  const shaken = command.type === 'wakeSleeper' ? board.tokens.find(token => token.id === command.target) : undefined
  const woundedHeroes = command.type === 'tactical' || command.type === 'spellApply' ? command.damagedHeroes
    : command.type === 'beastAreaApply' && prior.beastArea
      ? beastAreaHeroLosses(before, prior.beastArea, command.critical).filter(hero => hero.nextHp < hero.hp).map(hero => hero.actor)
    : command.type === 'combatMove' && command.impact ? crowdImpactHeroDamage(command.impact).filter(hero => hero.after < hero.hp).map(hero => hero.actor)
    : command.type === 'burnHeroApply' && prior.burnReview && burnDamage(prior.burnReview.rolls) > 0 ? [prior.burnReview.actor] : undefined
  const wakingHeroes = command.type === 'tactical' || command.type === 'spellApply' ? command.wakeHeroes
    : shaken?.heroId !== undefined ? [shaken.heroId] : undefined
  const actionHero = (command.type === 'beastAreaApply' ? prior.beastArea?.draft.actor
    : command.type === 'webStrike' ? command.plan.actor : attack?.plan.grapple?.hold || attack?.plan.shove?.crowdControl ? undefined : attack?.plan.actor) ?? (command.type === 'glyphApply' ? prior.glyphReview?.glyph.actor
    : cast && (cast.plan.upkeep?.action || !cast.plan.upkeep && !cast.plan.glyph) ? cast.plan.actor : undefined)
  const incoming = current.opposition?.turn?.incoming
  const actionEnemy = !incoming?.heroPlan && incoming?.id !== prior.opposition?.turn?.incoming?.id ? incoming?.enemy : undefined
  const rallied = current.opposition?.rallies?.filter(rally => !prior.opposition?.rallies?.some(previous =>
    previous.round === rally.round && previous.enemy === rally.enemy)) ?? []
  const readiedBreath = current.opposition?.breaths?.filter(breath => breath.aim && !prior.opposition?.breaths?.some(previous =>
    previous.enemy === breath.enemy && previous.aim)) ?? []
  const sameRound = board.time.round === before.time.round
  const newAction = (group: 'heroIds' | 'enemyIds', actor: number) => sameRound
    && !!board.acted?.[group].includes(actor) && !before.acted?.[group].includes(actor)

  const released = new Map<string, number[]>()
  const remember = (duration: { focus?: string }, token: number | undefined) => {
    if (duration.focus && token !== undefined) released.set(duration.focus, [...released.get(duration.focus) ?? [], token])
  }
  const enemies = watched.length ? board.enemies.map(enemy => {
    const previous = watched.find(entry => entry.id === enemy.id)
    if (!previous) return enemy
    const token = board.tokens.find(token => token.enemyId === enemy.id)?.id
    const keys = new Set<string>()
    for (const { condition, spell } of previous.effects ?? []) {
      if (!spell) continue
      const ended = breaksOnDamage(condition, spell) && enemy.hp < previous.hp
        || condition === 'unconscious' && enemy.id === shaken?.enemyId
        || repeatsEffect(spell)
        || controlEnded(spell, token)
        || spell.endsOnAction && (enemy.id === actionEnemy || rallied.some(rally => rally.enemy === enemy.id)
          || readiedBreath.some(breath => breath.enemy === enemy.id)
          || attack?.plan.grapple?.hold && enemy.id === attack.plan.target
          || command.type === 'combatMove' && !!command.step.token && newAction('enemyIds', enemy.id))
      if (ended) {
        remember(spell, token)
        keys.add(spell.key)
      }
    }
    return keys.size ? stopEnemySpellEffects(enemy, keys) : enemy
  }) : board.enemies
  const heroConditions = spellHeroConditions?.filter(effect => {
    const { duration, condition, actor, token } = effect
    if (!prior.spellHeroConditions?.some(previous => previous.token === token && previous.duration.key === duration.key)) return true
    const ended = breaksOnDamage(condition, duration) && woundedHeroes?.includes(actor)
      || condition === 'unconscious' && wakingHeroes?.includes(actor)
      || repeatsEffect(duration)
      || controlEnded(duration, token)
      || duration.endsOnAction && (actor === actionHero || newAction('heroIds', actor))
    if (ended) remember(duration, token)
    return !ended
  })
  const focus = focusedSpells?.flatMap(spell => {
    if (recast && spell.plan.spellId === recast.spell && spell.plan.actor === recast.actor && spell.key !== recast.key) return []
    const tokens = released.get(spell.key)
    if (!tokens) return [spell]
    const releasedTargets = [...new Set([...spell.releasedTargets ?? [], ...tokens])]
    if ((spell.plan.spellId === 'charm' || spell.plan.spellId === 'fear' || spell.plan.spellId === 'fade' || spell.plan.control)
      && !spell.plan.areaFocus && spell.plan.targets.every(target => releasedTargets.includes(target.token))) return []
    return [{ ...spell, releasedTargets }]
  })
  return {
    board: enemies.some((enemy, index) => enemy !== board.enemies[index]) ? { ...board, enemies } : board,
    heroConditions: heroConditions?.length === spellHeroConditions?.length ? spellHeroConditions : heroConditions,
    focus: focus?.length === focusedSpells?.length && focus?.every((entry, index) => entry === focusedSpells?.[index]) ? focusedSpells : focus,
  }
}

export function advance(state: SoloState, command: Command): SoloState | undefined {
  if (command.type === 'offerForceOfNature' || command.type === 'forceOfNature') return applyForceOfNatureCommand(state, command)
  if (state.forceOfNature && command.type !== 'note' && command.type !== 'editNote' && forceOfNatureOffers(state).length) return
  if (state.pending?.crowdControl?.length) {
    const active = state.pending.attack?.plan.shove?.crowdControl
    if (active ? command.type !== 'attackReroll' && command.type !== 'attackApply'
      : command.type !== 'crowdSkip' && !(command.type === 'attackCheck' && command.attack.plan.shove?.crowdControl)) return
  }
  if (state.pending?.glyphReview && command.type !== 'glyphApply') return
  if (state.pending?.itemUse && command.type !== 'combatUseApply') return
  if (state.pending?.beastArea && command.type !== 'beastAreaApply' && command.type !== 'beastSaveCritical'
    && !(command.type === 'wardReact' && command.hit?.type === 'beast')) return
  if (state.pending?.burnReview && command.type !== 'burnHeroApply') return
  if (state.pending?.mistSpoils && command.type !== 'mistLoot' && command.type !== 'confirm') return
  if (state.pending?.luckReroll && command.type !== 'luckApply') return
  const supply = state.pending?.wildernessSupply
  if (supply?.review && command.type !== (supply.stoneRecovery ? 'recoverStoneTouch' : 'supplyApply')) return
  if (state.pending?.wildernessConflict?.settled && command.type !== 'confirm') return
  if (state.pending?.mining?.review && command.type !== 'confirm') return
  if (command.type === 'checkRoll' || command.type === 'woodCheck' || command.type === 'miningCheck') {
    const { roll } = command
    if (Boolean(roll.automatic) !== forestAppliesToCheck(state, roll)) return
  }
  let next = applyCommand(state, command)
  if (!next) return
  if (next.minute > state.minute && next.fieldDispatches?.length) {
    const { minute, session, journal } = next
    const place = currentLocation(next)?.name
    const expired = next.fieldDispatches.filter(dispatch => !fieldDispatchExpired(dispatch, state.minute) && fieldDispatchExpired(dispatch, minute))
    if (expired.length) next = { ...next, journal: [...journal, ...expired.map(dispatch => ({
      at: minute, session, place,
      title: text('Prazo de entrega encerrado', 'Dispatch deadline passed'), detail: fieldDispatchName,
      effectKey: 'expire-' + dispatch.key,
    }))] }
  }
  if (next.wildernessMinstrelsUntil !== undefined && next.minute >= next.wildernessMinstrelsUntil)
    next = { ...next, wildernessMinstrelsUntil: undefined }
  if (next.forestEmbrace && (next.minute >= next.forestEmbrace.until || next.tunnel || !isOnForestHex(next)))
    next = { ...next, forestEmbrace: undefined }
  if (next.pending?.tactical && next.pending.tactical.time.round > (state.pending?.tactical?.time.round ?? 0)) {
    const arrived = resolveCarrionCalls(next.pending.tactical, next.pending.opposition, next.pending.movement)
    const conflict = next.pending.wildernessConflict
    if (arrived.board !== next.pending.tactical || arrived.opposition !== next.pending.opposition)
      next = { ...next, pending: { ...next.pending, tactical: arrived.board, opposition: arrived.opposition,
        wildernessConflict: conflict && arrived.arrived ? { ...conflict,
          reinforcements: (conflict.reinforcements ?? 0) + arrived.arrived } : conflict } }
  }
  if (next.pending?.tactical) {
    const { tactical: board, focusedSpells, movement, spellHeroConditions, objectHolds, objectTints, spellProtections, spellSpeeds, frozenWater, aquaPools, sludge, polymorph } = next.pending
    const { board: endedBoard, heroConditions: remaining, focus } = endCombatSpellEffects(state, next.pending, command)
    const { tactical: reverted, forms } = expirePolymorph(endedBoard, polymorph, focus, movement)
    const shaped = placeContinualForms(reverted, next.party, next.continualForms, movement)
    const areas = new Map((focus ?? []).filter(focus => (focus.plan.tracksZap || focus.plan.hold || focus.plan.sleep || focus.plan.tempo || focus.plan.tracksFreeze || focus.plan.tracksDebuff || focus.plan.tracksCleanse || focus.plan.tracksSludge) && focus.plan.areaFocus).map(focus => [focus.key,
      new Set((focus.plan.tempo || focus.plan.tracksFreeze ? speedAreaTargets(board, focus, movement)
        : focusTargets(board, focus, movement).filter(token => focus.seen.includes(token.id))).map(token => token.id))]))
    const protections = activeSpellTargets(spellProtections, board.time.round, focus, areas)
    const protectedBoard = applyCreatureProtections(expireEnemySpellConditions(shaped, focus, areas), protections)
    const heroEffects = activeSpellTargets(remaining?.length ? remaining : undefined, board.time.round, focus, areas)
    const retained = protections?.length && heroEffects ? heroEffects.filter(effect =>
      effect.outsideArea || !protectedConditions(protections, effect.token).has(effect.condition)) : heroEffects
    const webs = syncCombatWebs(protectedBoard, retained)
    const { tactical: gripped, heroes } = syncCombatGrips(webs.tactical, movement, webs.heroes)
    const tactical = syncSkeletonGuard(gripped)
    const objects = activeSpellTargets(objectHolds, board.time.round, focus, areas)
    const tints = activeSpellTargets(objectTints?.some(tint => !board.tokens.some(token => token.id === tint.token && token.kind === 'object'))
      ? objectTints.filter(tint => board.tokens.some(token => token.id === tint.token && token.kind === 'object')) : objectTints,
      board.time.round, focus, areas)
    const speeds = updateSpellSpeeds(syncSpeedAreas(tactical, spellSpeeds, focus, areas), tactical, focus, areas)
    const ice = activeFrozenWater(frozenWater, tactical, focus)
    const patches = activeSludge(sludge, tactical, focus)
    const pools = activeAquaPools(aquaPools, tactical, focus)
    const terrain = applySludgeTerrain(tactical, applyFrozenTerrain(applyAquaTerrain(tactical, movement, pools), ice), patches)
    const mesmer = next.pending.mesmerOrders
    const mesmerOrders = currentMesmerOrders(tactical, mesmer, heroes)
    if (mesmerOrders !== mesmer || tactical !== board || heroes !== spellHeroConditions || objects !== objectHolds || tints !== objectTints || focus !== focusedSpells || speeds !== spellSpeeds
      || ice !== frozenWater || pools !== aquaPools || patches !== sludge || terrain !== movement || protections !== spellProtections || forms !== polymorph)
      next = { ...next, pending: { ...next.pending, tactical, focusedSpells: focus, spellHeroConditions: heroes, objectHolds: objects, objectTints: tints?.length ? tints : undefined,
        spellSpeeds: speeds, spellProtections: protections, frozenWater: ice, aquaPools: pools, sludge: patches, polymorph: forms, movement: terrain, mesmerOrders } }
  }
  const previousBoard = state.pending?.tactical
  const battle = next.pending
  if (previousBoard && battle?.tactical && battle.wildernessConflict && wildernessResult(next)?.number === 105) {
    const { board, queue, arrivals } = resolveVengefulGuard(previousBoard, battle.tactical, battle.wildernessConflict.guardReturns, battle.movement)
    if (board !== battle.tactical || queue !== battle.wildernessConflict.guardReturns) {
      const opposition = battle.opposition ?? initialOpposition
      next = { ...next, pending: { ...battle, tactical: board,
        wildernessConflict: { ...battle.wildernessConflict, guardReturns: queue },
        opposition: arrivals ? { ...opposition, log: [...opposition.log, {
          round: board.time.round,
          text: arrivals === 1 ? text('Um Servo Esqueleto se ergueu junto ao Vingativo.', 'A Skeleton Servant rose beside the Vengeful.')
            : text(arrivals + ' Servos Esqueletos se ergueram junto ao Vingativo.', arrivals + ' Skeleton Servants rose beside the Vengeful.'),
        }] } : battle.opposition } }
    }
  }
  if (next.siteVisit && next.current !== next.siteVisit) next = { ...next, siteVisit: undefined, insideFountain: undefined }
  if (next.wandererWarning && next.minute >= next.wandererWarning.until) next = { ...next, wandererWarning: undefined }
  if (state.travel?.warnedShift && next.travel?.warnedShift && state.pending?.id !== 'travel' && next.minute - state.minute >= shiftMinutes)
    next = { ...next, travel: { ...next.travel, warnedShift: undefined } }
  if (next.wildernessGathering && (next.current !== next.wildernessGathering.site || next.minute >= next.wildernessGathering.until))
    next = { ...next, wildernessGathering: undefined }
  if (next.tower?.inside && next.current !== next.tower.inside) next = { ...next, tower: { ...next.tower, inside: undefined } }
  const firstStrike = hasTowerBlessing(next, 'firstStrike')
  if (next.pending?.tactical && !!next.pending.opposition?.firstStrike !== firstStrike) {
    next = { ...next, pending: { ...next.pending,
      opposition: { ...next.pending.opposition ?? initialOpposition, firstStrike: firstStrike ? true : undefined } } }
  }
  if (state.refilledTravel && next.refilledTravel && next.minute > state.minute) next = { ...next, refilledTravel: undefined }
  if (next.settlementArrival && next.current !== next.settlementArrival.site) next = { ...next, settlementArrival: undefined }
  const cleanup = sewerCleanupAt(next)
  const cleanupCity = next.current
  if (cleanup && cleanupCity && next.inside) {
    const survey = next.pending?.survey
    if (survey?.tension && !survey.cleanup) next = { ...next, pending: { ...next.pending!, survey: { ...survey, cleanup: cleanup.key } } }
    if (!cleanup.reached && command.type === 'confirm' && state.pending?.survey?.cleanup === cleanup.key
      && currentLocation(next)?.dungeon?.special?.final === (next.room ?? -1)) {
      next = { ...next, settlementVisits: { ...next.settlementVisits,
        [cleanupCity]: { ...next.settlementVisits?.[cleanupCity], cleanup: { ...cleanup, reached: true } },
      } }
    }
  }
  if (command.type === 'confirm' && state.pending?.id === 'travel' && state.pending.settlementEvents
    && next.current && next.current !== state.current && next.enteredFrom && !next.travel && currentLocation(next)?.settlementType) {
    next = { ...next, settlementArrival: { site: next.current, from: next.enteredFrom } }
  }
  if (next.marketDebt && !next.marketDebt.defaulted && next.minute >= next.marketDebt.due) {
    const debt = next.marketDebt
    next = { ...next, marketLoanBarred: true, marketDebt: { ...debt, defaulted: true },
      journal: [...next.journal, { at: debt.due, session: next.session, place: locationFor(next, debt.site)?.name,
        title: text('Dívida do mercado vencida', 'Black-market debt overdue'),
        detail: text('Agora são 30 pratas. Cobradores substituem as próximas ofertas clandestinas.',
          'You now owe 30 silver. Collectors replace future black-market offers.') }].sort((a, b) => a.at - b.at) }
  }
  if (next.minute > state.minute || next.current !== state.current) next = observeDragons(state, next)
  if (next.detentions && !next.pending) next = observeDetentions(next)
  if (next.minute > state.minute && next.urbanHistory) next = scheduleBleeding(next)
  const mission = activeMission(next)
  if (mission?.kind === 'investigation' && !mission.objectiveDone) next = observeInvestigation(state, next, mission, command)
  if (mission?.kind === 'reprisal' && mission.patrolSite && next.current && next.current !== mission.patrolSite
    && !next.travelCheck && !next.eventDue) {
    next = { ...next, missions: next.missions.map(entry => entry.id === mission.id ? { ...mission, patrolSite: undefined } : entry) }
  }
  return next.geographicHome && next.journal !== state.journal && command.type !== 'placeIcemark'
    ? recordJournalHexes(state, next) : next
}

function recordJournalHexes(previous: SoloState, next: SoloState) {
  const priorEntries = new Set(previous.journal)
  const locations = next.current === previous.current ? next.locations : [
    ...next.locations, ...(currentLocation(previous) && !next.locations.some(place => place.id === previous.current) ? [currentLocation(previous)!] : []),
  ]
  return { ...next, journal: next.journal.map(entry => {
    if (priorEntries.has(entry) || entry.site || !entry.place) return entry
    const [pt, en] = entry.place
    const matches = locations.filter(place => place.name[0] === pt && place.name[1] === en)
    return matches.length === 1 ? { ...entry, site: matches[0]!.id } : entry
  }) }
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
  if (next.current !== mission.destination || next.travel || next.eventDue || next.travelCheck || next.settlementArrival || next.pending || mission.foes?.length) return next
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
    if (detention.releaseAt === undefined || state.minute < detention.releaseAt) continue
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

function finishMesmerAttack(state: SoloState, pending: Pending, board: GmEncounter, result: { board: GmEncounter; opposition: OppositionTurn },
  mesmerOrders: MesmerOrder[]): SoloState {
  const health = result.board.enemies.flatMap(enemy => {
    const before = board.enemies.find(entry => entry.id === enemy.id)!.hp
    return before !== enemy.hp ? [{ name: enemy.name, round: board.time.round, before, after: enemy.hp }] : []
  })
  return { ...state, pending: { ...pending, tactical: result.board, opposition: result.opposition, mesmerOrders,
    health: health.length ? [...pending.health ?? [], ...health] : pending.health, resolution: undefined } }
}

function applyCommand(state: SoloState, command: Command): SoloState | undefined {
  const pending = state.pending
  switch (command.type) {
    case 'placeIcemark': {
      const placed = placeCampaign(state, command.placements, hub)
      if (!placed) return
      return { ...placed, journal: [...placed.journal, { at: state.minute, session: state.session,
        site: placed.current, place: currentLocation(placed)?.name,
        title: text('Locais posicionados em Icemark', 'Locations placed in Icemark') }] }
    }
    case 'startIcemark': {
      if (state.current || pending || !icemarkOrigins.some(origin => origin.id === command.site)) return
      const origin = icemarkPlace(command.site)!
      return { ...state, current: origin.id, geographicHome: origin.id, icemarkReputation: true,
        urbanSettlements: command.urbanSettlements, pending: command.urbanSettlements ? { id: 'surveySettlement', guided: true } : undefined,
        locations: knownIcemarkPlaces.map(place => place.id === origin.id ? { ...place, visited: true } : place),
        journal: [...state.journal, { at: state.minute, session: state.session, place: origin.name,
          title: text('Início em Icemark', 'Starting in Icemark'), detail: origin.description }] }
    }
    case 'npcTrade': {
      const { hero, key } = command
      const lot = roadsidePurchaseLot(state, command.lot)
      const draw = pending?.npc
      if (!lot || lot.guided || !pending || !state.party.includes(hero) || state.journal.some(entry => entry.effectKey === key)) return
      const dwarves = isDwarvenRoadMarket(state)
      const hospitality = dwarves && !pending.dwarvenHospitality
      const quantity = dwarves && (lot.quantity ?? 1) > 1 ? lot.quantity + ' × ' : ''
      const purchase = text(quantity + lot.name[0] + ' · ' + lot.silver + ' pratas', quantity + lot.name[1] + ' · ' + lot.silver + ' silver')
      const detail = hospitality
        ? text(purchase[0] + '. A hospitalidade dos anões remove até ' + dwarvenHospitalityFatigue + ' Fadiga de cada integrante ativo.',
          purchase[1] + '. Dwarven hospitality clears up to ' + dwarvenHospitalityFatigue + ' Fatigue for each active member.')
        : purchase
      return { ...state, pending: draw ? { ...pending, npc: { ...draw, trades: [...draw.trades ?? [], lot.key] } }
        : hospitality ? { ...pending, dwarvenHospitality: true } : pending,
        journal: [...state.journal, { at: state.minute, session: state.session, place: currentLocation(state)?.name, actor: hero, effectKey: key,
          ...(dwarves && { wilderness: { number: 56, page: wildernessResult(state)!.page } }),
          title: lot.sell ? text('Venda à beira da estrada', 'Roadside sale') : text('Compra à beira da estrada', 'Roadside purchase'), detail }] }
    }
    case 'wolfMenace': {
      const hunts = state.wolfMenaces ?? []
      const hunt = hunts.find(entry => entry.key === command.key)
      if (!hunt || hunt.claimed) return
      if (command.action === 'hunt') {
        if (hunt.defeated || !atRoadRequestSite(state, hunt.mountain) || !state.party.length) return
        const companySize = hunt.companySize ?? state.party.length
        const held = hunt.held
        return { ...state, wolfMenaces: hunts.map(entry => entry === hunt ? { ...entry, companySize } : entry),
          pending: { id: 'event', target: 'wilderness', guided: true, wolfMenaceKey: hunt.key, companySize, faces: hunt.eventFaces,
            wildernessConflict: { approach: 'continue', actors: [], assistants: [], checks: [] }, warband: held?.warband,
            tactical: held?.tactical && resumeTacticalBoard(held.tactical, held.tacticalParty ?? [], state.party, companyFollowers(state, true)),
            movement: resumeMovement(held?.movement, held?.tacticalParty ?? [], state.party) } }
      }
      if (!hunt.defeated || !atRoadRequestSite(state, hunt.origin) || !state.party.includes(command.hero)
        || !command.receipt || state.journal.some(entry => entry.effectKey === command.receipt)) return
      return { ...state, wolfMenaces: hunts.map(entry => entry === hunt ? { ...entry, claimed: true } : entry),
        journal: [...state.journal, { at: state.minute, session: state.session, place: currentLocation(state)?.name, actor: command.hero,
          title: wolfMenaceName, wilderness: { number: 109, page: 310 }, effectKey: command.receipt,
          detail: text('Os pastores pagaram ' + wolfMenaceReward + ' pratas pela derrota da matilha.',
            'The herders paid ' + wolfMenaceReward + ' silver for defeating the pack.') }] }
    }
    case 'merchantRaid': {
      const raids = state.merchantRaids ?? []
      const raid = raids.find(item => item.key === command.key)
      if (command.action === 'accept') {
        if (raid || !state.geographicHome || !state.current || !state.party.length || !pending?.faces
          || wildernessResult(state)?.number !== 75 || pending.merchantRaidKey) return
        const { distance, direction } = command
        if (![distance, direction].every(face => Number.isInteger(face) && face >= 1 && face <= 6)) return
        const camp = icemarkCampSite(state.current, distance, direction)
        const site = camp && locationFor(state, camp)
        if (!camp || !site) return { ...state, pending: { ...pending, merchantRaidRoll: [distance, direction] } }
        return { ...state, pending: undefined, travel: undefined, travelCheck: undefined, eventDue: false,
          missions: clearStrongholdWatch(state, activeMission(state)),
          merchantRaids: [...raids, { key: command.key, camp, eventFaces: pending.faces }],
          journal: [...state.journal, { at: state.minute, session: state.session, place: currentLocation(state)?.name,
            id: 'event', effectKey: 'accept-' + command.key, wilderness: { number: 75, page: 298 },
            faces: pending.faces, supplyFaces: [distance, direction], title: merchantRaidName,
            detail: text('A família se juntou à companhia. Acampamento dos bandidos · ' + site.name[0] + '.',
              'The family joined the company. Bandit camp · ' + site.name[1] + '.') }] }
      }
      if (!raid || raid.recovered || !atRoadRequestSite(state, raid.camp) || !state.party.length) return
      const companySize = raid.companySize ?? state.party.length
      const held = raid.held
      return { ...state, merchantRaids: raids.map(item => item === raid ? { ...item, companySize } : item),
        pending: { id: 'event', target: 'wilderness', guided: true, merchantRaidKey: raid.key, companySize, faces: raid.eventFaces,
          wildernessConflict: { approach: 'continue', actors: [], assistants: [], checks: [] }, warband: held?.warband,
          tactical: held?.tactical && resumeTacticalBoard(held.tactical, held.tacticalParty ?? [], state.party, companyFollowers(state, true)),
          movement: resumeMovement(held?.movement, held?.tacticalParty ?? [], state.party) } }
    }
    case 'treantRequest': {
      const request = state.treantRequest
      if (command.action === 'accept') {
        if (request || !state.geographicHome || !state.current || !state.party.length || pending?.target !== 'wilderness'
          || wildernessResult(state)?.number !== 55 || ![command.distance, command.direction].every(face => Number.isInteger(face) && face >= 1 && face <= 6)) return
        const camp = treantCampSite(state.current, command.distance, command.direction)
        if (!camp) return { ...state, pending: { ...pending, treantCampRoll: [command.distance, command.direction] } }
        const site = locationFor(state, camp)
        if (!site) return
        return { ...state, pending: undefined, travel: undefined, travelCheck: undefined, eventDue: false,
          missions: clearStrongholdWatch(state, activeMission(state)),
          treantRequest: { key: command.key, origin: state.current, camp, bandits: state.party.length, collected: 0 },
          journal: [...state.journal, { at: state.minute, session: state.session, place: currentLocation(state)?.name,
            id: 'event', effectKey: 'accept-' + command.key, wilderness: { number: 55, page: 290 },
            faces: pending.faces, supplyFaces: [command.distance, command.direction], title: treantRequestName,
            detail: text('A companhia aceitou recuperar os machados. Acampamento · ' + site.name[0] + '.',
              'The company agreed to recover the axes. Camp · ' + site.name[1] + '.') }] }
      }
      if (!request || command.key !== request.key || request.delivered) return
      if (command.action === 'battle') {
        if (request.cleared || !atTreantSite(state, request.camp) || !state.party.length) return
        const old = request.held
        return { ...state, pending: { id: 'event', target: 'treantCamp', guided: true,
          tactical: old?.tactical && resumeTacticalBoard(old.tactical, old.tacticalParty ?? [], state.party, companyFollowers(state, true)),
          movement: resumeMovement(old?.movement, old?.tacticalParty ?? [], state.party) } }
      }
      if (!state.party.includes(command.hero) || !request.cleared) return
      if (command.action === 'collect') {
        if (!atTreantSite(state, request.camp) || command.collected !== request.collected
          || !Number.isInteger(command.amount) || command.amount < 1 || request.collected + command.amount > request.bandits) return
        return { ...state, treantRequest: { ...request, collected: request.collected + command.amount },
          journal: [...state.journal, { at: state.minute, session: state.session, place: currentLocation(state)?.name,
            actor: command.hero, title: treantCampName, effectKey: command.key + '-axes-' + command.collected,
            detail: text(command.amount + ' × Machado de lenhador na carga.', command.amount + ' × Lumber Axe carried.') }] }
      }
      if (request.collected !== request.bandits || !atTreantSite(state, request.origin)
        || new Set(command.shares.map(share => share.hero)).size !== command.shares.length
        || command.shares.some(share => !state.party.includes(share.hero) || !Number.isInteger(share.amount) || share.amount < 1)
        || command.shares.reduce((total, share) => total + share.amount, 0) !== request.bandits) return
      return { ...state, treantRequest: { ...request, delivered: true },
        journal: [...state.journal, { at: state.minute, session: state.session, place: currentLocation(state)?.name,
          actor: command.hero, title: treantRequestName, effectKey: command.key + '-mace',
          detail: text('O Treant recebeu os machados e entregou sua maça.', 'The Treant took the axes and handed over its mace.') }] }
    }
    case 'lostChild': {
      const escorts = state.lostChildren ?? []
      const existing = escorts.find(escort => escort.key === command.key)
      if (command.action === 'escort') {
        const destination = lostChildDestination(state)
        if (!destination || existing || pending?.target !== 'wilderness' || wildernessResult(state)?.number !== 51 || !state.party.length) return
        return { ...state, travel: undefined, pending: undefined, travelCheck: undefined, eventDue: false,
          missions: clearStrongholdWatch(state, activeMission(state)),
          lostChildren: [...escorts, { key: command.key, destination: destination.id }],
          journal: [...state.journal, { at: state.minute, session: state.session, place: currentLocation(state)?.name,
            id: 'event', effectKey: 'escort-' + command.key, wilderness: { number: 51, page: 288 }, faces: pending.faces, title: lostChildName,
            detail: text('A companhia acolheu a criança e segue para ' + destination.name[0] + '.',
              'The company took the child in and is heading to ' + destination.name[1] + '.') }] }
      }
      if (!existing || existing.deliveredAt !== undefined || !lostChildAtDestination(state, existing) || pending) return
      if (command.action === 'roll') {
        if (existing.silver !== undefined || !Number.isInteger(command.face) || command.face < 1 || command.face > 10) return
        return { ...state, lostChildren: escorts.map(escort => escort === existing ? { ...escort, silver: command.face } : escort) }
      }
      if (existing.silver === undefined || !state.party.includes(command.hero)) return
      const reputation = nextReputation(state, 1)
      const gain = reputationLabel(reputation - state.reputation)
      return { ...state, reputation, lostChildren: escorts.map(escort => escort === existing ? { ...escort, deliveredAt: state.minute } : escort),
        journal: [...state.journal, { at: state.minute, session: state.session, place: currentLocation(state)?.name, actor: command.hero,
          title: text('Criança entregue em segurança', 'Child brought to safety'), effectKey: 'deliver-' + command.key, face: existing.silver,
          detail: text('Recompensa de ' + existing.silver + ' pratas. Reputação ' + gain + '.',
            'Reward of ' + existing.silver + ' silver. Reputation ' + gain + '.') }] }
    }
    case 'fieldDispatch': {
      const { action, hero, key } = command
      if (!state.party.includes(hero)) return
      const dispatches = state.fieldDispatches ?? []
      const existing = dispatches.find(dispatch => dispatch.key === key)
      if (action === 'take') {
        const destination = fieldDispatchCapital(state.geographicHome)
        if (!destination || existing || pending?.target !== 'wilderness' || wildernessResult(state)?.number !== 30 || state.inside || state.tunnel) return
        const deadline = state.minute + fieldDispatchDuration
        const capital = locationFor(state, destination)!.name
        return { ...state, pending: undefined, travelCheck: undefined, eventDue: false,
          missions: clearStrongholdWatch(state, activeMission(state)), fieldDispatches: [...dispatches, { key, destination, deadline }],
          journal: [...state.journal, { at: state.minute, session: state.session, place: currentLocation(state)?.name, actor: hero,
            effectKey: 'take-' + key, id: 'event', wilderness: { number: 30, page: 281 }, faces: pending.faces, title: fieldDispatchName,
            detail: text('Entregar em ' + capital[0] + ' até ' + calendar(deadline, false) + '.',
              'Deliver to ' + capital[1] + ' by ' + calendar(deadline, true) + '.') }] }
      }
      if (!existing || existing.deliveredAt !== undefined || !fieldDispatchAtCapital(state, existing)
        || fieldDispatchExpired(existing, state.minute) || pending) return
      if (action === 'arrive') {
        if (existing.arrivedAt !== undefined) return
        return { ...state, fieldDispatches: dispatches.map(dispatch => dispatch === existing ? { ...dispatch, arrivedAt: state.minute } : dispatch) }
      }
      const reputation = nextReputation(state, fieldDispatchReward.reputation)
      const gain = reputationLabel(reputation - state.reputation)
      return { ...state, reputation, fieldDispatches: dispatches.map(dispatch => dispatch === existing
        ? { ...dispatch, arrivedAt: dispatch.arrivedAt ?? state.minute, deliveredAt: state.minute } : dispatch),
        journal: [...state.journal, { at: state.minute, session: state.session, place: currentLocation(state)?.name, actor: hero,
          title: text('Bilhete entregue aos comandantes', 'Dispatch delivered to the commanders'), effectKey: 'deliver-' + key,
          detail: text('Recompensa de ' + fieldDispatchReward.silver + ' pratas. Reputação ' + gain + '.',
            'Reward of ' + fieldDispatchReward.silver + ' silver. Reputation ' + gain + '.') }] }
    }
    case 'roadMarketQuote': {
      const { hero, item, name, origin, face } = command
      const sides = roadMarketSaleSides[origin]
      if (!pending || wildernessResult(state)?.number !== 34 || pending.roadMarketQuote || !state.party.includes(hero)
        || sides === undefined || (sides ? !Number.isInteger(face) || face! < 1 || face! > sides : face !== undefined)) return
      return { ...state, pending: { ...pending, roadMarketQuote: { hero, item, name, origin, face } } }
    }
    case 'roadMarketDecline': {
      if (!pending?.roadMarketQuote || wildernessResult(state)?.number !== 34) return
      return { ...state, pending: { ...pending, roadMarketQuote: undefined } }
    }
    case 'roadMarketSale': {
      const quote = pending?.roadMarketQuote
      if (!pending || !quote || wildernessResult(state)?.number !== 34
        || !state.party.includes(quote.hero) || state.journal.some(entry => entry.effectKey === command.key)) return
      const silver = roadMarketSaleSilver(quote)
      return { ...state, pending: { ...pending, roadMarketQuote: undefined }, journal: [...state.journal, {
        at: state.minute, session: state.session, place: currentLocation(state)?.name, actor: quote.hero, effectKey: command.key,
        title: text('Venda à beira da estrada', 'Roadside sale'),
        detail: text(quote.name[0] + ' · ' + silver + ' pratas', quote.name[1] + ' · ' + silver + ' silver'),
        face: quote.face,
      }] }
    }
    case 'sellDragonScales': {
      const { hero, name, amount, key } = command
      const event = wildernessResult(state)
      if (!pending || event?.number !== 101 || !state.party.includes(hero) || !isDragonScale(name)
        || !Number.isInteger(amount) || amount < 1 || amount > 9999 || state.journal.some(entry => entry.effectKey === key)) return
      const silver = dragonScalePrice * amount
      return { ...state, journal: [...state.journal, {
        at: state.minute, session: state.session, place: currentLocation(state)?.name, actor: hero, effectKey: key,
        title: text('Venda aos caçadores de dragões', 'Sale to the dragon hunters'),
        wilderness: { number: event.number, page: event.page },
        detail: text(name + ' × ' + amount + ' · ' + silver + ' pratas', name + ' × ' + amount + ' · ' + silver + ' silver'),
      }] }
    }
    case 'npcResolve': {
      const { action, hero, key, note } = command
      const npc = dayNpc(state)
      const outcome = dayNpcOutcome(state)
      const draw = pending?.npc
      if (!pending || !npc || !draw || !outcome || pending.recruit || draw.decision || pending.luckReroll || dayEncounterDice(state)
        || key && state.journal.some(entry => entry.effectKey === key)) return
      if (action === 'fight') {
        if (outcome !== 'toll' || key || hero || note) return
        return { ...state, pending: { ...pending, npc: { ...draw, decision: 'fight' } } }
      }
      if (outcome === 'fight' || outcome === 'reaction' || outcome === 'toll' && action !== 'pay'
        || action === 'pay' && outcome !== 'toll' || action === 'heal' && outcome !== 'heal' || action === 'gift' && outcome !== 'gift'
        || action !== 'leave' && (!key || !draw.detail)
        || (action === 'pay' || action === 'gift' ? !hero || !state.party.includes(hero) : hero !== undefined)
        || note && (action !== 'leave' || outcome !== 'offer' || note.trim().length > 1000)) return
      const amount = draw.detail
      const offer = npc.key && t4Offers[npc.key]
      const detail = action === 'pay' ? text('Pedágio pago · ' + amount + ' pratas.', 'Toll paid · ' + amount + ' silver.')
        : action === 'gift' ? text(amount + ' rações recebidas.', amount + ' rations received.')
          : action === 'heal' ? text('O grupo recuperou até ' + amount + ' PV por integrante.', 'The group restored up to ' + amount + ' HP per member.')
            : outcome === 'offer' && offer ? offer : text('Os grupos seguiram caminhos separados.', 'The groups went their separate ways.')
      const minute = state.minute + sceneMinutes
      return { ...state, pending: undefined, travelCheck: undefined, eventDue: false, minute,
        missions: clearStrongholdWatch(state, activeMission(state)),
        journal: [...state.journal, { at: minute, session: state.session, elapsed: sceneMinutes, place: currentLocation(state)?.name,
          id: 'event', title: npc.title, detail, note: note?.trim(), actor: hero ?? pending.check?.actor, check: pending.check,
          npc: draw, effectKey: key, ...wildernessFollowupJournal(state) }] }
    }
    case 'siteArrival': {
      if (!pending || !state.current || state.journal.some(entry => entry.effectKey === command.key)) return
      const kind = icemarkSiteEventKind(state.current)
      if (pending.id === 'towerVisit') {
        if (kind !== 'tower' || towerEntryBlocked(state)) return
        const event = towerEvent(command.face, state.minute)
        if (!event) return
        const blessing = event.blessing && towerBlessings[event.blessing]
        const tower = event.blessing ? { ...state.tower, inside: state.current,
          blessings: { ...state.tower?.blessings, [event.blessing]: event.until } }
          : { ...state.tower, inside: undefined, expelledUntil: { ...state.tower?.expelledUntil, [state.current]: event.until } }
        return { ...state, pending: undefined, tower, journal: [...state.journal, { at: state.minute, session: state.session, id: pending.id,
          place: currentLocation(state)?.name, face: command.face, effectKey: command.key,
          title: blessing ? blessing.title : text('Expulsão da Torre', 'Expelled from the Tower'),
          detail: blessing ? text(blessing.effect[0] + ' ' + blessing.clue[0], blessing.effect[1] + ' ' + blessing.clue[1])
            : text('Uma força expulsa a companhia. Esta Torre fica fechada até o próximo dia.',
              'A force expels the company. This Tower remains closed until tomorrow.') }] }
      }
      if (pending.id !== 'stonesVisit' && pending.id !== 'fountainVisit') return
      if (kind !== (pending.id === 'stonesVisit' ? 'stones' : 'fountain')) return
      const event = siteEvent(kind, command.face)
      if (!event) return
      const { result } = event
      const dayStart = Math.floor(state.minute / dayMinutes) * dayMinutes
      const minute = result === 'morning' ? dayStart + shiftMinutes : result === 'night' ? dayStart + 3 * shiftMinutes : state.minute
      const refilledTravel = result === 'morning' && state.travel ? true as const : undefined
      const healed = result === 'heal' && state.urbanHistory ? { ...state.urbanHistory } : undefined
      if (healed) for (const hero of state.party) {
        const history = healed[hero]
        if (history?.wounds) healed[hero] = { ...history, wounds: undefined }
      }
      const detail = refilledTravel ? text(event.detail[0] + ' A companhia pode continuar a viagem com todo o movimento recuperado.',
        event.detail[1] + ' The company can resume travel with its full movement restored.') : event.detail
      return { ...state, minute, pending: undefined, siteVisit: state.current, refilledTravel,
        insideFountain: kind === 'fountain' ? true : undefined,
        ...(healed && { urbanHistory: healed }),
        journal: [...state.journal, { at: minute, session: state.session, id: pending.id, place: currentLocation(state)?.name,
          title: event.title, detail, face: command.face, effectKey: command.key }] }
    }
    case 'settlementChoice': {
      const event = settlementEventAt(state)
      const reviewed = planSettlementEvent(state, command)
      const arrival = state.settlementArrival
      if (!event || !reviewed || !arrival || !pending || command.key && state.journal.some(entry => entry.effectKey === command.key)) return
      const site = arrival.site
      const visit = { ...state.settlementVisits?.[site],
        ...(reviewed.cleanup && { cleanup: reviewed.cleanup }),
        ...(reviewed.hospitality && { hospitalityUntil: settlementDayEnd(state.minute) }),
        ...(reviewed.storm && { stormUntil: settlementDayEnd(state.minute) }),
        ...(reviewed.expel && { entryClosedUntil: reviewed.expel }),
        ...(reviewed.visitAlchemist && { alchemist: (state.settlementVisits?.[site]?.alchemist?.until ?? 0) > state.minute
          ? state.settlementVisits![site]!.alchemist : { until: settlementDayEnd(state.minute) } }) }
      const minutes = reviewed.afterDark ? untilNightfall(state.minute) : 0
      const actor = reviewed.arrest
      const treated = event.id === 'healer' && command.hero ? state.urbanHistory?.[command.hero] : undefined
      const robbery = reviewed.robbery
      const hideout = robbery && locationFor(state, robbery.city)
      const theftDetail = hideout && reviewed.detail && text(reviewed.detail[0] + ' A pista leva a ' + hideout.name[0] + '.',
        reviewed.detail[1] + ' The lead points to ' + hideout.name[1] + '.')
      return { ...state, pending: reviewed.merchant ? { id: 'settlementMerchant', merchantStock: {
          kind: reviewed.merchant, ...(reviewed.merchant === 'alchemist' && { face: visit.alchemist?.face }),
        } } : reviewed.tavernGame ? { id: 'xry', xryFree: true }
        : reviewed.skirmish ? { id: 'settlementSkirmish', guided: true, settlementSkirmish: reviewed.skirmish } : undefined,
        settlementArrival: undefined, minute: state.minute + minutes,
        settlementVisits: { ...state.settlementVisits, [site]: visit },
        ...(robbery && { sewerRobberies: { ...state.sewerRobberies, [robbery.city]: robbery.case } }),
        ...(reviewed.expel && { current: arrival.from, previous: site, enteredFrom: site, travel: undefined }),
        ...(reviewed.reputation && { reputation: nextReputation(state, reviewed.reputation) }),
        ...(actor && { party: state.party.filter(id => id !== actor), detentions: { ...state.detentions, [actor]: { site, bail: true } },
          ...(state.navigator === actor && { navigator: undefined }) }),
        ...(treated && command.hero && { urbanHistory: { ...state.urbanHistory, [command.hero]: { ...treated, wounds: undefined } } }),
        journal: [...state.journal, { at: state.minute + minutes, session: state.session, elapsed: minutes,
          id: 'settlementEvent', place: currentLocation(state)?.name, title: event.title, detail: theftDetail || reviewed.detail || event.detail,
          ...(reviewed.rewardSilver && { rewardSilver: { amount: reviewed.rewardSilver, party: [...state.party] } }),
          actor: command.hero ?? pending.check?.actor, check: pending.check, percentile: event.result, faces: pending.faces, settlementEventFaces: command.faces,
          note: command.note?.trim(), effectKey: command.key }] }
    }
    case 'inspectDustDealers': {
      if (!pending || wildernessResult(state)?.number !== 94 || pending.merchantStock) return
      return { ...state, pending: { ...pending, merchantStock: { kind: 'dustDealers' } } }
    }
    case 'merchantDeal': {
      const roadside = isRoadsideMerchant(state)
      if (!pending || !roadside && pending.id !== 'settlementMerchant' && pending.id !== 'repayMarketDebt' || !state.current) return
      const stock = pending.merchantStock
      const lot = merchantLot(stock)
      const place = currentLocation(state)?.name
      const event = roadside ? wildernessResult(state) : undefined
      const context = event ? { wilderness: { number: event.number, page: event.page },
        faces: pending.faces, wildernessChecks: pending.wildernessConflict?.checks, merchantDust: stock?.dust } : {}
      const closed = { pending: undefined, ...(roadside && {
        travelCheck: undefined, eventDue: false, missions: clearStrongholdWatch(state, activeMission(state)),
      }) }
      if (command.action === 'leave') {
        if (command.hero || command.key) return
        return { ...state, ...closed, journal: stock ? [...state.journal, { at: state.minute, session: state.session, place,
          ...context, ...(roadside && { percentile: stock.face }), id: pending.id, title: stock.kind === 'dustDealers' && event ? event.title
            : stock.kind === 'alchemist' ? text('Alquimista visitante', 'Visiting alchemist') : text('Mercado clandestino', 'Black market'),
          detail: lot ? text(lot.name[0] + ' ficou com o vendedor.', lot.name[1] + ' stayed with the merchant.')
            : text('A companhia encerrou a conversa.', 'The company ended the conversation.') }] : state.journal }
      }
      if (!command.hero || !state.party.includes(command.hero) || !command.key
        || state.journal.some(entry => entry.effectKey === command.key)) return
      const payment = merchantPayment(state, command)
      if (!payment) return
      const borrowing = command.action === 'borrow'
      const repaying = command.action === 'repay'
      const due = secondPaymentDay(state.minute)
      const price = Math.abs(payment.silver)
      const site = state.current
      const visit = state.settlementVisits?.[site]
      return { ...state, ...closed,
        ...(borrowing && { marketDebt: { site, due, ...(roadside && { roadside: true as const }) } }), ...(repaying && { marketDebt: undefined }),
        ...(command.action === 'buy' && stock?.kind === 'alchemist' && visit?.alchemist && { settlementVisits: {
          ...state.settlementVisits, [site]: { ...visit, alchemist: { ...visit.alchemist, bought: true } },
        } }),
        journal: [...state.journal, { at: state.minute, session: state.session, place, id: pending.id, ...context,
          title: borrowing ? text('Empréstimo do mercado clandestino', 'Black-market loan') : repaying ? text('Dívida quitada', 'Debt repaid') : payment.lot!.name,
          detail: borrowing ? text('20 pratas recebidas. Pague 25 até ' + calendar(due, false) + '.',
            'Received 20 silver. Repay 25 by ' + calendar(due, true) + '.')
            : text(price + ' pratas pagas.', price + ' silver paid.'),
          face: stock?.kind === 'alchemist' ? stock.face : undefined, percentile: stock?.kind === 'blackMarket' ? stock.face : undefined,
          actor: command.hero, effectKey: command.key }] }
    }
    case 'settlementBail': {
      if (pending?.id !== 'settlementBail' || !settlementPrisoners(state).includes(command.prisoner) || !command.key
        || command.prisoner !== command.payer && !state.party.includes(command.payer)
        || state.journal.some(entry => entry.effectKey === command.key)) return
      return { ...state, pending: undefined, detentions: { ...state.detentions, [command.prisoner]: {
        site: state.current!, released: true, releaseAt: state.minute,
      } }, journal: [...state.journal, { at: state.minute, session: state.session, id: 'settlementBail',
        place: currentLocation(state)?.name, actor: command.prisoner, effectKey: command.key,
        title: text('Soltura após prisão por engano', 'Released after mistaken arrest'),
        detail: text('A soltura custou 10 pratas.', 'Release cost 10 silver.') }] }
    }
    case 'enterSilentHut': {
      if (!pending || wildernessResult(state)?.number !== 120 || pending.silentHut || pending.wildernessChoice) return
      return { ...state, pending: { ...pending, silentHut: {} } }
    }
    case 'followBloodTrail': {
      if (!pending || !isBloodTrail(wildernessResult(state)?.number) || pending.bloodTrail || pending.check) return
      return { ...state, pending: { ...pending, bloodTrail: {} } }
    }
    case 'bloodTrailMedicine': {
      const trail = pending?.bloodTrail
      const { roll, payer, key } = command
      if (!pending || (!trail && wildernessResult(state)?.number !== 93) || trail?.aid || pending.check || roll.kind !== 'wildernessSkill' || roll.automatic
        || !isCheckRoll(roll) || !roll.actor || !state.party.includes(roll.actor) || !state.party.includes(payer)
        || !key || !/^[a-z0-9-]{1,53}$/i.test(key) || state.journal.some(entry => entry.effectKey === key)) return
      return { ...state, pending: { ...pending, check: roll, bloodTrail: { aid: { key, payer } } } }
    }
    case 'recordBloodTrail': {
      const trail = pending?.bloodTrail
      const check = pending?.check
      if (!pending || !trail?.aid || trail.medicine || pending.luckReroll || check?.kind !== 'wildernessSkill') return
      const bloodTrail = { ...trail, medicine: check }
      const updated = { ...state, pending: { ...pending, bloodTrail, check: undefined } }
      return bloodTrailNeedsDie(wildernessResult(state)?.number, bloodTrail) ? updated : applyCommand(updated, { type: 'confirm' })
    }
    case 'bloodTrailDie': {
      const trail = pending?.bloodTrail
      const die = bloodTrailNeedsDie(wildernessResult(state)?.number, trail)
      const { face } = command
      if (!pending || !trail || !die || !Number.isInteger(face) || face < 1 || face > 6) return
      const bloodTrail = { ...trail, face }
      if (die === 'crows' && face <= 3) return { ...state, pending: { ...pending, bloodTrail,
        wildernessConflict: { approach: 'continue', actors: [], assistants: [], checks: [] } } }
      return applyCommand({ ...state, pending: { ...pending, bloodTrail } }, { type: 'confirm' })
    }
    case 'beginWolfTrap':
    case 'offerWolfRation':
    case 'offerHoundRation': {
      const hound = command.type === 'offerHoundRation'
      if (!pending || wildernessResult(state)?.number !== (hound ? 68 : 44) || pending.check || pending.hazard
        || !state.party.includes(command.actor) || !isCheckRoll({ kind: 'wildernessSkill', actor: command.actor,
          difficulty: command.difficulty, d20: 1, adjustment: 0 })) return
      const { actor, difficulty } = command
      const trap = pending.animalRescue
      if (command.type === 'beginWolfTrap') {
        if (trap) return
        return { ...state, pending: { ...pending, animalRescue: { freeing: { actor, difficulty } } } }
      }
      const { payer, key } = command
      if ((hound ? !!trap : !trap?.strength || !checkPassed(trap.strength) || !!trap.taming) || !state.party.includes(payer)
        || !key || !/^[a-z0-9-]{1,54}$/i.test(key) || state.journal.some(entry => entry.effectKey === key)) return
      return { ...state, pending: { ...pending, animalRescue: { ...trap, taming: { actor, difficulty, payer, key } } } }
    }
    case 'recordWolfCheck':
    case 'recordHoundCheck': {
      const hound = wildernessResult(state)?.number === 68
      if (hound !== (command.type === 'recordHoundCheck')) return
      const trap = pending?.animalRescue
      const check = pending?.check
      if (!pending || !trap || check?.kind !== 'wildernessSkill') return
      if (trap.freeing && !trap.strength)
        return { ...state, pending: { ...pending, check: undefined, animalRescue: { ...trap, strength: check } } }
      if (!trap.taming || trap.handling) return
      const recorded = { ...state, pending: { ...pending, check: undefined, animalRescue: { ...trap, handling: check } } }
      return hound && checkPassed(check) ? recorded : applyCommand(recorded, { type: 'confirm' })
    }
    case 'adoptHound': {
      const rescue = pending?.animalRescue
      if (!pending || wildernessResult(state)?.number !== 68 || !rescue?.handling || !checkPassed(rescue.handling)) return
      const name = command.generated && rescue.nameRoll ? tamedBeastName(rescue.nameRoll) : undefined
      if (command.generated && !name) return
      return applyCommand({ ...state, pending: { ...pending, animalRescue: { ...rescue, adopted: true, name } } }, { type: 'confirm' })
    }
    case 'meetTreant': {
      const event = wildernessResult(state)
      const { actor, difficulty, fey } = command
      if (!pending || !isTreantHand(event?.number) || pending.treantHand || pending.wildernessConflict || !state.party.includes(actor)) return
      const greeted = event!.number === 115 ? state.iceguards?.includes(actor) === true : fey === true
      if (greeted ? difficulty !== undefined : difficulty === undefined || !isCheckRoll({
        kind: 'wildernessSkill', actor, difficulty, d20: 1, adjustment: 0,
      })) return
      const met = { ...state, pending: { ...pending, treantHand: { actor, greeted } } }
      if (greeted) return applyCommand(met, { type: 'confirm' })
      const wildernessConflict: WildernessConflict = { approach: 'continue', actors: [{ id: actor, difficulty: difficulty! }], assistants: [], checks: [] }
      return { ...met, pending: { ...met.pending, wildernessConflict } }
    }
    case 'chooseUlrokChampion': {
      if (!pending || !isUlrokTrial(state) || pending.trialChampion || pending.wildernessConflict || !state.party.includes(command.hero)) return
      return { ...state, pending: { ...pending, trialChampion: command.hero,
        wildernessConflict: { approach: 'duel', actors: [], assistants: [], checks: [] } } }
    }
    case 'beginWildernessConflict': {
      const spec = wildernessConflictSpec(state)
      const { approach, actors } = command
      const assistants = command.assistants ?? []
      if (!pending || !spec || spec.family === 'treants' || isUlrokTrial(state) || pending.wildernessConflict || pending.hazard || pending.wildernessSupply || pending.wildernessChoice
        || !availableConflictApproaches(spec).includes(approach)) return
      if (approach === 'turnBack' && !bridgeRetreatHex(state) || approach === 'duel' && !state.party.length
        || approach === 'refuse' && wildernessResult(state)?.number === 57 && !state.party.length) return
      const test = conflictCheck(spec, approach)
      if ((approach === 'negotiate' || spec.family === 'skeletonWarriors' && approach === 'enter') && !actors.length
        || actors.length > (test?.everyone ? state.party.length : test ? 1 : 0)
        || new Set(actors.map(actor => actor.id)).size !== actors.length
        || actors.some(actor => !state.party.includes(actor.id) || !isCheckRoll({
          kind: 'wildernessSkill', actor: actor.id, difficulty: actor.difficulty, d20: 1, adjustment: 0,
        })) || assistants.length > 0 && (!test?.assistance || !actors.length ||
          new Set(assistants).size !== assistants.length ||
          assistants.some(hero => !state.party.includes(hero) || hero === actors[0]?.id))) return
      const bridge = approach === 'refuse' && spec.toll === 'bridge' ? bridgeBlockadeHere(state) : undefined
      const held = bridge?.held
      return { ...state, pending: { ...pending, wildernessConflict: { approach, actors, assistants, checks: [] },
        ...(isBanditChallenge(state) && { geographicRetreat: true as const }),
        ...(held?.tactical && { tactical: resumeTacticalBoard(held.tactical, held.tacticalParty ?? [], state.party, companyFollowers(state, true)),
          movement: resumeMovement(held.movement, held.tacticalParty ?? [], state.party), warband: held.warband,
          opposition: bridge?.moraleChecks?.length ? { passes: 0, checked: bridge.moraleChecks, log: [] } : undefined,
        }) } }
    }
    case 'refuseWildernessToll': {
      const conflict = pending?.wildernessConflict
      const amount = wildernessConflictTransfer(state)?.amount
      if (!pending || !conflict || amount === undefined || amount >= 0) return
      if (command.retreat && (wildernessConflictSpec(state)?.toll !== 'bridge' || !bridgeRetreatHex(state))) return
      return { ...state, pending: { ...pending, wildernessConflict: { ...conflict, approach: command.retreat ? 'turnBack' : 'refuse' } } }
    }
    case 'settleWildernessConflict': {
      const conflict = pending?.wildernessConflict
      const amount = wildernessConflictTransfer(state)?.amount
      if (!pending || !conflict || amount === undefined || amount < 0 && !command.hero
        || command.hero !== undefined && !state.party.includes(command.hero)) return
      return { ...state, pending: { ...pending, wildernessConflict: { ...conflict, settled: { hero: command.hero } } } }
    }
    case 'recordWildernessCheck': {
      const check = pending?.check
      const conflict = pending?.wildernessConflict
      if (!pending || !conflict || (check?.kind !== 'wildernessSkill' && check?.kind !== 'wildernessReflex')) return
      const offer = wildernessResult(state)?.number === 57 && conflict.approach === 'negotiate' && checkPassed(check)
      const collectors = offer && state.marketDebt?.defaulted
      return { ...state, pending: { ...pending, check: undefined,
        ...(offer && !collectors && { merchantStock: { kind: 'blackMarket' as const } }),
        wildernessConflict: { ...conflict, approach: collectors ? 'refuse' : conflict.approach, checks: [...conflict.checks, check] } } }
    }
    case 'beginSupply': {
      const spec = wildernessSupplySpec(state)
      const { actors, members, assistants = [], feyGuides = [], decline } = command
      if (!pending || !spec || pending.supplyRetries && dueWeather(state) || pending.wildernessSupply || !members.length || spec.singleWound && members.length !== 1 || new Set(members).size !== members.length
        || decline && !spec.declineFatigue || members.some(id => !state.party.includes(id))
        || (spec.winterClothes ? actors.length > members.length : actors.length !== (spec.check?.everyone ? members.length : spec.check ? 1 : 0))
        || new Set(actors.map(actor => actor.id)).size !== actors.length
        || feyGuides.length > 0 && (!spec.feyForest || new Set(feyGuides).size !== feyGuides.length
          || feyGuides.some(id => !members.includes(id)))
        || assistants.length > 0 && (!spec.caravan || new Set(assistants).size !== assistants.length
          || assistants.some(id => id === actors[0]?.id || !members.includes(id)))
        || actors.some(actor => !members.includes(actor.id) || !isCheckRoll({
          kind: 'wildernessSkill', actor: actor.id, difficulty: actor.difficulty, d20: 1, adjustment: 0,
        }))) return
      return { ...state, pending: { ...pending, wildernessSupply: { members, actors, checks: [],
        assistants: assistants.length ? assistants : undefined, feyGuides: feyGuides.length ? feyGuides : undefined, declined: decline } } }
    }
    case 'supplyCheckRecord': {
      const draw = pending?.wildernessSupply
      const check = pending?.check
      if (!pending || !draw || check?.kind !== 'wildernessSkill' && check?.kind !== 'wildernessWill') return
      const spec = wildernessSupplySpec(state)
      const next = { ...draw, checks: [...draw.checks, check] }
      if (next.checks.length === draw.actors.length && next.checks.some(roll => !checkPassed(roll))) {
        if (spec?.onFailure === 't2') return { ...state, pending: followWildernessEncounter(state, pending, next) }
        if (spec?.onFailure === 'fight') return { ...state, pending: { ...pending, check: undefined, wildernessSupply: undefined,
          wildernessConflict: { approach: 'continue', actors: [], assistants: [], checks: next.checks } } }
      }
      return { ...state, pending: { ...pending, check: undefined, wildernessSupply: next } }
    }
    case 'supplyReview': {
      const review = wildernessSupplyReview(state)
      const draw = pending?.wildernessSupply
      if (wildernessResult(state)?.number === 73) return
      const { hero, key, losses, leaveLoot } = command.review
      if (!pending || !draw || !review || draw.review || pending.check || state.journal.some(entry => entry.effectKey === key)) return
      const { loot, price } = review
      const prize = hasWildernessLoot(loot)
      const carrier = !!(prize && !leaveLoot || price)
      if (leaveLoot && (!prize || price)) return
      if (carrier ? !hero || !draw.members.includes(hero) : hero !== undefined) return
      if (losses && (new Set(losses.map(loss => loss.hero)).size !== losses.length
        || losses.some(loss => !draw.members.includes(loss.hero) || !Number.isInteger(loss.amount) || loss.amount < 1)
        || losses.reduce((sum, loss) => sum + loss.amount, 0) > loot.spoiled)) return
      return { ...state, pending: { ...pending, wildernessSupply: { ...draw, review: command.review } } }
    }
    case 'supplyApply': {
      const event = wildernessResult(state)
      const spec = wildernessSupplySpec(state)
      const review = wildernessSupplyReview(state)
      const draw = pending?.wildernessSupply
      if (!event || !spec || !pending || !review || !draw?.review || draw.review.key !== command.key) return
      const stoneRecovery = !!spec.stoneTouch && Object.values(review.effects).some(effect => effect.stoneSleep)
      const minutes = review.shelter || spec.caravan ? shiftMinutes : 0
      const retry = !!spec.caravan && draw.checks.some(roll => !checkPassed(roll))
      const minute = state.minute + minutes
      const { hero, leaveLoot, losses } = draw.review
      const spoiled = losses?.reduce((sum, loss) => sum + loss.amount, 0) ?? 0
      const { rations, bandages, torches, silver, iron, herbs, persuasionAmulet, equipment, rune } = review.loot
      const changes: Text[] = []
      if (spec.caravan) changes.push(retry
        ? text('A tentativa consumiu uma Jornada e causou 3 Fadiga. A companhia pode tentar novamente.',
          'The attempt took one Shift and gave the company 3 Fatigue. The company can try again.')
        : text('As carroças saíram do gelo após uma Jornada.', 'The carts were freed after one Shift.'))
      if (draw.berries !== undefined) changes.push(draw.berries === 6
        ? text('As bagas eram venenosas. Quem falhou em Vontade ficou Enjoado, salvo imunidades.',
          'The berries were poisonous. Those who failed their Will Save became Sickened unless immune.')
        : text('As bagas eram seguras.', 'The berries were safe.'))
      if (draw.water !== undefined) changes.push(draw.water === 6
        ? text('A água estava envenenada. Quem bebeu testou Vontade. As falhas causam Enjoado conforme as imunidades da ficha.',
          'The water was poisoned. The drinkers made Will Saves. Failures cause Sickened, subject to sheet immunities.')
        : text('A água restaurou os PV de quem bebeu.', 'The water restored the drinkers’ HP.'))
      if (spec.winterClothes) {
        const failed = draw.checks.filter(roll => !checkPassed(roll)).length
        changes.push(failed ? text('A companhia recebeu ' + failed + ' Fadiga por causa do frio.',
          'The company gained ' + failed + ' Fatigue from the cold.')
          : text('A companhia atravessou o vento sem ganhar Fadiga.', 'The company made it through the wind without gaining Fatigue.'))
      }
      if (spec.feyForest === 'thicket') changes.push(draw.feyGuides?.length
        ? text('Os integrantes feéricos guiaram a companhia sem Fadiga.', 'The Fey members guided the company without Fatigue.')
        : text('A travessia causou 4 Fadiga aos integrantes ativos.', 'Crossing gave all active members 4 Fatigue.'))
      if (spec.feyForest === 'embrace') changes.push(draw.feyGuides?.length
        ? text('Os integrantes feéricos têm êxito em Sobrevivência enquanto permanecerem na floresta, até a meia-noite.',
          'Fey members automatically pass Survival Checks while in the forest, until midnight.')
        : text('A companhia atravessou a floresta sem receber sua proteção.', 'The company passed through the forest without its protection.'))
      if (spoiled) changes.push(text(spoiled + ' rações perdidas.', 'Lost ' + spoiled + ' rations.'))
      if (leaveLoot) changes.push(text('Achado deixado no local.', 'Find left behind.'))
      else {
        if (rations) changes.push(text(rations + ' rações recolhidas.', 'Collected ' + rations + ' rations.'))
        if (bandages) changes.push(text(bandages + ' bandagens recolhidas.', 'Collected ' + bandages + ' bandages.'))
        if (torches) changes.push(torches === 1 ? text('1 tocha recolhida.', 'Collected 1 torch.')
          : text(torches + ' tochas recolhidas.', 'Collected ' + torches + ' torches.'))
        if (silver) changes.push(text(silver + ' pratas recebidas.', 'Received ' + silver + ' silver.'))
        if (iron) changes.push(text(iron + ' unidades de ferro recolhidas.', 'Collected ' + iron + ' units of iron.'))
        if (persuasionAmulet) changes.push(woodenPersuasionAmulet)
        if (equipment) changes.push(text('Equipamento recolhido: ' + equipment.name[0] + '.', 'Equipment collected: ' + equipment.name[1] + '.'))
        if (rune) changes.push(text('Runa recolhida · ' + rune.title[0] + '.', 'Rune collected · ' + rune.title[1] + '.'))
        if (herbs) {
          const name = herbName(herbs.herb)
          changes.push(text('Ervas recolhidas: ' + herbs.quantity + ' × ' + name[0] + '.', 'Herbs collected: ' + herbs.quantity + ' × ' + name[1] + '.'))
        }
      }
      if (spec.stoneTouch) changes.push(text('Cada êxito recuperou PV e deixou o integrante brevemente inconsciente. Cada falha causou perda direta de PV.',
        'Each success restored HP and briefly left that member unconscious. Each failure cost HP directly.'))
      if (event.number === 49) changes.push(draw.declined
        ? text('A companhia recusou a canção. A maldição causou 5 Fadiga a cada integrante.', 'The company declined the song. The curse caused 5 Fatigue to each member.')
        : text('A canção recuperou até ' + draw.faces?.[0] + ' PV por integrante.', 'The song restored up to ' + draw.faces?.[0] + ' HP per member.'))
      if (review.price) changes.push(text(review.price + ' pratas pagas.', 'Paid ' + review.price + ' silver.'))
      if (spec.singleWound && draw.faces?.[0]) {
        const hp = draw.faces[0]
        changes.push(text('O tratamento recupera até ' + hp + ' PV.', 'Treatment restores up to ' + hp + ' HP.'))
      }
      if (spec.search && draw.searchRoll !== undefined && !spec.search.finds.includes(draw.searchRoll))
        changes.push(spec.search.emptyFatigue ? text('A escavação revelou ferrugem e ossos. Cada integrante ativo ganhou ' + spec.search.emptyFatigue + ' Fadiga.',
          'Digging uncovered rust and bones. Each active member gained ' + spec.search.emptyFatigue + ' Fatigue.')
          : text('A companhia não encontrou nada de valor.', 'The company found nothing of value.'))
      if (event.number === 61 && equipment)
        changes.unshift(text('Junto aos ossos do guerreiro repousava o machado com o nome gravado no cabo.',
          'Beside the warrior’s bones lay the axe, with a name carved in its haft.'))
      const description = spec.description
      const describe = (index: 0 | 1) => [description[index], ...changes.map(line => line[index])].join(' ')
      const detail = changes.length ? text(describe(0), describe(1)) : description
      const guides = spec.feyForest === 'embrace' ? draw.feyGuides : undefined
      return { ...state, minute,
        ...(guides?.length && { forestEmbrace: { until: (urbanDay(minute) + 1) * dayMinutes, guides } }),
        ...(event.number === 16 && { wildernessMinstrelsUntil: (urbanDay(minute) + 1) * dayMinutes }),
        ...(retry ? { pending: { ...pending, wildernessSupply: undefined, supplyRetries: (pending.supplyRetries ?? 0) + 1 } }
        : stoneRecovery ? { pending: { ...pending, wildernessSupply: { ...draw, stoneRecovery: true } } }
        : spec.afterCollection ? {
        pending: { ...pending, wildernessSupply: undefined, wildernessConflict: {
          approach: 'continue', actors: [], assistants: [], checks: [],
        } },
      } : { eventDue: false, travelCheck: undefined, pending: undefined,
        missions: clearStrongholdWatch(state, activeMission(state)) }),
        journal: [...state.journal, { at: minute, session: state.session, elapsed: minutes, place: currentLocation(state)?.name,
          id: 'event', title: event.title, detail,
          actor: hero ?? (spec.singleWound ? draw.members[0] : undefined), effectKey: command.key,
          wilderness: { number: event.number, page: event.page }, silentHut: pending.silentHut?.face,
          faces: pending.faces, supplyChecks: draw.checks, supplyFaces: draw.faces, supplyAssistants: draw.assistants,
          ...(rune && draw.faces && { percentile: rollPercentile(draw.faces) }),
          supplyBerries: draw.berries, supplyWater: draw.water === undefined ? undefined : { face: draw.water, members: draw.members },
          wildernessSearch: draw.searchRoll, supplyEquipmentMisses: draw.equipmentMisses,
          previousHerbRolls: draw.previousHerbRolls }] }
    }
    case 'recoverStoneTouch': {
      const draw = pending?.wildernessSupply
      if (!wildernessSupplySpec(state)?.stoneTouch || !draw?.stoneRecovery || draw.review?.key !== command.key) return
      return { ...state, eventDue: false, travelCheck: undefined, pending: undefined,
        missions: clearStrongholdWatch(state, activeMission(state)) }
    }
    case 'mireVictim': {
      const { members, face } = command
      const victim = members[face - 1]
      if (!pending || wildernessResult(state)?.number !== 70 || pending.hungryMire
        || !Number.isInteger(face) || face < 1 || !victim || new Set(members).size !== members.length
        || members.length > state.party.length || state.party.filter(id => members.includes(id)).some((id, index) => id !== members[index])
        || members.some(id => !state.party.includes(id))) return
      return { ...state, pending: { ...pending, hungryMire: { victim, face, sides: hungryMireSides(members) } } }
    }
    case 'mireAttempt': {
      const mire = pending?.hungryMire
      const { helpers, roll } = command
      if (!pending || !mire || mire.failure || pending.hazard || pending.check
        || helpers.some(id => id === mire.victim || !state.party.includes(id))
        || new Set(helpers).size !== helpers.length
        || !isCheckRoll(roll) || roll.kind !== 'wildernessSkill' || roll.automatic || roll.actor !== mire.victim) return
      return { ...state, pending: { ...pending, check: roll, hungryMire: { ...mire, helpers } } }
    }
    case 'recordMireCheck': {
      const mire = pending?.hungryMire
      if (!pending || !mire?.helpers || !pending.check || pending.luckReroll || pending.hazard) return
      if (checkPassed(pending.check)) return applyCommand(state, { type: 'confirm' })
      return { ...state, pending: { ...pending, check: undefined, hungryMire: { ...mire, failure: pending.check } } }
    }
    case 'openMerchantChest': {
      if (pending?.target !== 'wilderness' || wildernessResult(state)?.number !== 62 || pending.merchantChest
        || !state.party.includes(command.actor)) return
      return { ...state, pending: { ...pending, merchantChest: { opener: command.actor } } }
    }
    case 'claimMerchantChest': {
      const chest = pending?.merchantChest
      if (!chest || pending?.hazard || !merchantChestReward(chest)
        || Boolean(command.hero) !== Boolean(command.key)
        || command.hero && (!state.party.includes(command.hero) || state.journal.some(entry => entry.effectKey === command.key))) return
      return applyCommand({ ...state, pending: { ...pending!, merchantChest: { ...chest, claim: { hero: command.hero, key: command.key } } } }, { type: 'confirm' })
    }
    case 'resolveShackledStrength': {
      if (!pending || wildernessResult(state)?.number !== 106 || pending.shackledDecision) return
      const { decision, hero, key } = command
      if (state.shackledStrength ? decision !== 'pass' : decision === 'pass') return
      if (decision === 'free' || decision === 'recruit') {
        if (!key || !state.party.includes(hero) || state.journal.some(entry => entry.effectKey === key)) return
      }
      return applyCommand({ ...state, pending: { ...pending, shackledDecision: command } }, { type: 'confirm' })
    }
    case 'giveBeggarRations': {
      const { hero, amount, key } = command
      if (!pending || wildernessResult(state)?.number !== 104 || pending.beggarRisk !== undefined || !key
        || !state.party.includes(hero) || !Number.isInteger(amount) || amount < 1 || amount > 9999
        || state.journal.some(entry => entry.effectKey === key)) return
      return applyCommand({ ...state, pending: { ...pending, beggarGift: { hero, amount, key } } }, { type: 'confirm' })
    }
    case 'refuseBeggarRations':
      if (!pending || wildernessResult(state)?.number !== 104 || pending.beggarRisk !== undefined || !state.party.length
        || !Number.isInteger(command.face) || command.face < 1 || command.face > 6) return
      return { ...state, pending: { ...pending, beggarRisk: command.face } }
    case 'rollPackLoss': {
      const scene = packLossScene(state)
      const { loss } = command
      if (!pending || !scene || pending.packLoss || pending.luckReroll || !state.party.includes(loss.actor)
        || state.journal.some(entry => entry.effectKey === loss.key)
        || !Number.isInteger(loss.sides) || loss.sides < 5 || loss.sides > 10000
        || !Number.isInteger(loss.face) || loss.face < 1 || loss.face > loss.sides) return
      if (scene === 'forage' ? loss.actor !== pending.check?.actor || loss.members || loss.memberFace !== undefined
        : !loss.members?.length || new Set(loss.members).size !== loss.members.length || loss.members.some(hero => !state.party.includes(hero))
          || !Number.isInteger(loss.memberFace) || loss.members[loss.memberFace! - 1] !== loss.actor) return
      return { ...state, pending: { ...pending, packLoss: loss } }
    }
    case 'searchHollowTree':
      if (!pending || wildernessResult(state)?.number !== 103 || pending.hollowTree || !state.party.length) return
      return { ...state, pending: { ...pending, hollowTree: {} } }
    case 'resolveHollowTree': {
      const tree = pending?.hollowTree
      const { hero, key } = command
      if (!pending || !tree || wildernessResult(state)?.number !== 103 || Boolean(hero) !== Boolean(key)
        || (tree.face === 6 ? !hero : tree.silver === undefined)
        || hero && (!state.party.includes(hero) || state.journal.some(entry => entry.effectKey === key))) return
      return applyCommand({ ...state, pending: { ...pending, hollowTree: { ...tree, hero, key } } }, { type: 'confirm' })
    }
    case 'wildernessChoice': {
      const event = wildernessResult(state)
      if (pending?.target !== 'wilderness') return
      const cave = wildernessCaveChoice(state)
      if (pending.bloodTrail?.aid || pending.merchantChest || pending.hollowTree || pending.packLoss || pending.beggarRisk !== undefined || pending.hungryMire || pending.merchantStock) return
      if (pending.animalRescue && (!pending.animalRescue.strength || !checkPassed(pending.animalRescue.strength) || pending.animalRescue.taming)) return
      if (pending?.wildernessSupply && !cave || pending?.wildernessConflict || pending?.silentHut && (!pending.silentHut.face || wildernessHazardSpec(state))) return
      if (command.investigate) {
        if (Object.keys(command).some(key => key !== 'type' && key !== 'investigate' && command[key as keyof WildernessChoice] !== undefined)
          || event?.number !== 18 || pending.baraldakSeen || state.baraldakOutcome) return
        return { ...state, pending: { ...pending, baraldakSeen: true } }
      }
      if (event?.number === 18 && pending.baraldakSeen || event?.number === 109 && pending.check) return
      if (command.camp) {
        if (event?.number !== 80 || !cave?.found || command.descend || !state.party.length) return
        return { ...state, pending: { ...pending, wildernessConflict: { approach: 'continue', actors: [], assistants: [], checks: [] } } }
      }
      if (command.descend && (!cave?.found || !state.party.length)) return
      if (!event || pending?.hazard || event.number === 5 || event.number === 54 || command.fey && event.number !== 4
        || command.gather && (!isGatheringEvent(event.number) || command.note)
        || command.name !== undefined && (event.number !== 41 || command.name.length > 80)
        || Boolean(command.payer) !== Boolean(command.key)
        || command.payer && (![95, 125].includes(event.number) || !state.party.includes(command.payer)
          || state.journal.some(entry => entry.effectKey === command.key))) return
      if (hasMistBattle(state) || wildernessSupplySpec(state)?.declineFatigue) return
      const requiresNote = !hasWildernessMist(state) && ![4, 18, 23, 30, 34, 41, 44, 51, 55, 56, 58, 62, 68, 71, 75, 80, 93, 94, 95, 101, 103, 109, 120, 125].includes(event.number) &&
        !isGatheringEvent(event.number) && !wildernessSupplyEvents[event.number]?.choice
      if (requiresNote && !command.note?.trim() || (command.note?.length ?? 0) > 1000) return
      const recorded = applyCommand({ ...state, pending: { ...pending!, wildernessChoice: command } }, { type: 'confirm' })
      if (!recorded || !command.descend) return recorded
      return applyCommand(recorded, { type: 'begin', id: 'enter', guided: true, sourceWorld: true, companySize: state.party.length })
    }
    case 'beginHazard': {
      const { hazard } = command
      const wilderness = pending?.hazard ? undefined : wildernessHazardSpec(state)
      const victim = wilderness?.victim
      if ((!wilderness && (hazard.sides === 3 || pending || state.travelCheck?.code !== 11 || state.travelCheck.warned || !available(state).includes('event')))
        || !isHazardSetup(hazard) || hazard.actors.some(actor => !state.party.includes(actor.hero))
        || (wilderness ? !!hazard.avalanche !== !!wilderness.avalanche || hazard.sides !== (wilderness.sides ?? 6) || hazard.count !== 1 || 'poison' in hazard && hazard.poison
          || (wilderness.venom || pending?.hungryMire) && !hazard.faces
          || wilderness.leastAgile && hazard.actors.length !== 1
          || wilderness.exposesSearchParty && (hazard.actors.length !== pending?.wildernessSupply?.members.length
            || hazard.actors.some(actor => !pending?.wildernessSupply?.members.includes(actor.hero)))
          || wilderness.directHit && (hazard.actors.length !== 1 || !hazard.actors[0]?.autoFail
            || (victim ? hazard.actors[0].hero !== victim : !pending?.wildernessSupply?.members.includes(hazard.actors[0].hero))) : hazard.avalanche && terrainAt(state) !== 'mountain')) return
      return { ...state, pending: { ...(wilderness ? pending : undefined), id: 'event', guided: true,
        hazard: { ...hazard, ...(wilderness?.directHit && { directHit: true as const }), ...(wilderness?.venom && { poison: true as const }), announcedDamage: hazard.faces ? true : undefined, saves: [] } } }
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
      return { ...state, pending: { ...pending, roomSearch: { ...pending.roomSearch, dice: command.faces } } }
    }
    case 'roomSearchQuantity': {
      const found = roomFind(pending?.roomSearch?.dice, inSecretRoom(state), pending?.roomSearch?.special)
      if (pending?.id !== 'roomSearch' || !found?.quantity || pending.roomSearch?.quantity || pending.roomSearch?.review
        || !Number.isInteger(command.face) || command.face < 1 || command.face > found.quantity) return
      return { ...state, pending: { ...pending, roomSearch: { ...pending.roomSearch, quantity: command.face } } }
    }
    case 'roomSearchReview': {
      const { review } = command
      if (pending?.id !== 'roomSearch' || !pending.check || pending.roomSearch?.review
        || state.journal.some(entry => entry.effectKey === review.key)) return
      const found = roomFind(pending.roomSearch?.dice, inSecretRoom(state), pending.roomSearch?.special)
      if (checkPassed(pending.check) && !found || found?.quantity && !pending.roomSearch?.quantity
        || review.carrier && (!carriesRoomFind(found) || !state.party.includes(review.carrier))
        || review.splitSilver && (!found?.silver || review.carrier !== undefined || !state.party.length)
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
      const survey = pending.survey && (plague || pending.survey.cleanup) ? { ...pending.survey, ...(plague && { plague: plague.id }),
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
      const elapsed = pending.xryFree || pending.xryOpened || tournament?.wins ? 0 : shiftMinutes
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
      const ordinary = ordinaryDungeonType(state.current, dungeonDiscovery(currentLocation(state)))
      const overviewTable = ordinary === 'ruin' ? 'T33' as const : ordinary === 'palace' ? 'T32' as const
        : ordinary === 'temple' ? 'T34' as const : ordinary === 'sewer' ? 'T35' as const : undefined
      const cave = currentLocation(state)?.oneWayCave
      if (command.id === 'enter' && cave === 'exit' && dungeon?.special?.final !== undefined) survey = { known: dungeon.special.final }
      else if (command.id === 'enter' && dungeon?.special) survey = { known: -1,
        ...(ordinary && ordinary !== 'sewer' && dungeon.entranceRoom?.cleared && { repopulate: true as const, ...(overviewTable && { overviewTable }) }) }
      else if (command.id === 'enter' && !dungeon && command.sourceWorld && (icemarkChamber(state.current) || ordinary))
        survey = { entrance: true, members: command.companySize, ...(overviewTable && { overviewTable }) }
      else if (command.id === 'explore' && dungeon?.special) {
        const passage = dungeonPassages(state).find(item => item.index === passageIndex(command.target))
        survey = { known: passage?.room, members: command.companySize, secretRoom: passage?.index === secretPassage ? true : undefined }
      } else if (command.id === 'leave' && !caveExitHere(state) && dungeon?.special && state.room !== undefined) {
        survey = { known: dungeon.rooms[state.room]!.path?.parent ?? -1 }
      }
      const mission = activeMission(state)
      const plague = sewerPlagueAt(state)
      if (survey && plague) survey = { ...survey, plague: plague.id, members: command.companySize }
      const cleanup = sewerCleanupAt(state)
      if (survey && cleanup) survey = { ...survey, cleanup: cleanup.key, members: command.companySize }
      const foe = command.id === 'event' && command.target === undefined ? investigationFoe(state, mission) : undefined
      const visited = survey?.known === -1 ? dungeon?.entranceRoom : survey?.known === undefined ? undefined : dungeon?.rooms[survey.known]
      const waiting = visited?.heldRoster && awaitingChamberContract(state, currentLocation(state)!, survey?.known)
      const threat = command.id === 'tunnelTravel' ? tunnelThreatAhead(state) : undefined
      const robbery = survey?.known !== undefined && dungeon?.special?.final === survey.known && sewerRobberyAt(state)
      const known = threat ?? (survey ? robbery ? visited?.robbery === robbery.key ? visited : undefined
        : waiting ? undefined : heldRoomEncounter(visited, survey)
        : command.id === 'explore' && dungeon ? dungeon.rooms[roomIndex(dungeon)]
          : command.id === 'dungeonContractBattle' && isDungeonMission(mission) ? mission.hideout
          : command.id === 'fugitiveBattle' && mission?.kind === 'fugitive' ? mission.fight
          : command.id === 'caravanBattle' && mission?.kind === 'caravan' ? mission.fight
          : command.id === 'redDragonBattle' && mission?.kind === 'redDragons' ? mission.fight
          : command.id === 'artifactBattle' ? state.artifactBattles?.[state.current!] : isContractBattle(command.id) && (mission?.kind === 'recovery' || mission?.kind === 'purge' || mission?.kind === 'infestation' || mission?.kind === 'justice' || mission?.kind === 'iceTrolls' || mission?.kind === 'wolves' || mission?.kind === 'corruptedBeasts' || mission?.kind === 'frostcrown' || mission?.kind === 'stones' || mission?.kind === 'graveyard' || mission?.kind === 'cursedSite' || mission?.kind === 'mountainBounty' || mission?.kind === 'fallenWarrior' || mission?.kind === 'ulrokRescue' || mission?.kind === 'iceMawAttack' || mission?.kind === 'rimehornHunt') ? mission.hideout : foe?.held)
      const revealed = (command.id === 'purgeBattle' && mission?.kind === 'purge' || command.id === 'infestationBattle' && mission?.kind === 'infestation' || command.id === 'corruptedBattle' && mission?.kind === 'corruptedBeasts') ? mission.foe : undefined
      const mediator = command.id === 'mediationOpening' && mission?.kind === 'mediation' ? mission.mediator : undefined
      const gathering = activeWildernessGathering(state)
      const gatheringBonus = gathering?.action === command.id && (command.id !== 'forage' || command.target === 'herbs')
      const started: SoloState = { ...state, pending: { id: command.id, tunnelThreat: threat?.id,
        gatheringBonus: gatheringBonus ? true : undefined,
        ...(command.id === 'settlementMerchant' && { merchantStock: { kind: 'alchemist', face: alchemistHere(state)?.face } }),
        opposition: threat?.moraleChecks?.length ? { passes: 0, checked: threat.moraleChecks, log: [] } : undefined,
        face: revealed ?? foe?.face, ...(mediator && { faces: mediator }), target: command.target, speed: command.speed, navigator: command.navigator,
        pace: command.pace, difficult: command.difficult, guided: command.guided, settlementEvents: command.settlementEvents, trackWeather: command.trackWeather, trackMist: command.trackMist, route: command.route, wanderFace: command.wanderFace,
        sourceWorld: command.sourceWorld, contractHunt: command.contractHunt, escortContract: command.escortContract, guardhouseVersion: command.guardhouseVersion, companySize: command.companySize, survey,
        guardhouseNumber: command.id === 'guardhouse' && command.sourceWorld ? restoredContract(state, contractVersion(command)) : undefined,
        managedJourney: command.id === 'travel' && (state.refilledTravel || state.travel?.warnedShift) ? undefined : command.managedJourney, habitat: command.habitat,
        geographicRetreat: command.geographicRetreat, dungeonBacktrack: command.dungeonBacktrack, patrolMarch: command.patrolMarch,
        roomSearch: command.id === 'roomSearch' && inCleanupTreasureRoom(state) ? { special: true } : undefined,
        pickpocketing: command.id === 'pickpocket' ? { attempts: [] } : undefined,
        dragonCount: command.id === 'dragonBattle' ? dragonBattleAt(state)?.troops ?? blackDragons(state.party.length) : undefined,
        tactical: known?.tactical && resumeTacticalBoard(known.tactical, known.tacticalParty ?? [], state.party, companyFollowers(state, true)),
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
      if (wildernessResult(state)?.number === 68 && pending?.animalRescue?.handling) {
        const rescue = pending.animalRescue
        if (rescue.nameRoll || faces.length !== 2 || !tamedBeastName([faces[0]!, faces[1]!])) return
        return { ...state, pending: { ...pending, animalRescue: { ...rescue, nameRoll: [faces[0]!, faces[1]!] } } }
      }
      if (pending?.hollowTree) {
        const tree = pending.hollowTree
        const [face] = faces
        if (faces.length !== 1 || face === undefined || !Number.isInteger(face) || face < 1 || face > 6
          || tree.face === 6 || tree.silver !== undefined) return
        return { ...state, pending: { ...pending, hollowTree: tree.face === undefined ? { face } : { ...tree, silver: face } } }
      }
      if (pending?.merchantChest) {
        const chest = pending.merchantChest
        const sides = merchantChestDie(chest)
        const face = faces[0]
        if (!sides || faces.length !== 1 || face === undefined || !Number.isInteger(face) || face < 1 || face > sides) return
        const merchantChest = chest.face === undefined ? { ...chest, face } : { ...chest, loot: face }
        return { ...state, pending: { ...pending, merchantChest } }
      }
      if (pending?.silentHut && pending.silentHut.face === undefined) {
        const [face] = faces
        if (faces.length !== 1 || face === undefined || !Number.isInteger(face) || face < 1 || face > 6) return
        return { ...state, pending: { ...pending, silentHut: { face } } }
      }
      if (pending?.merchantStock && (pending.id === 'settlementMerchant' || isRoadsideMerchant(state))) {
        const stock = pending.merchantStock
        const dice = merchantDice(stock)
        if (!dice || faces.length !== dice.count || faces.some(face => !Number.isInteger(face) || face < 1 || face > 10)) return
        const result = dice.count === 2 ? rollPercentile(faces) : faces[0]!
        const merchantStock = dice.table === 'T28' ? { ...stock, dust: result } : { ...stock, face: result }
        const town = state.current!
        const visit = state.settlementVisits?.[town]
        return { ...state, pending: { ...pending, merchantStock },
          ...(stock.kind === 'alchemist' && visit?.alchemist && { settlementVisits: {
            ...state.settlementVisits, [town]: { ...visit, alchemist: { ...visit.alchemist, face: result } },
          } }) }
      }
      if (pending?.wildernessConflict) {
        const dice = wildernessConflictDice(state)
        if (!dice || faces.length !== dice.count || faces.some(face => !Number.isInteger(face) || face < 1 || face > dice.sides)) return
        const conflict = pending.wildernessConflict
        if (dice.step === 'search') return { ...state, pending: { ...pending, wildernessConflict: { ...conflict, search: faces[0] } } }
        if (dice.step === 'risk' || dice.step === 'reward') return { ...state, pending: { ...pending, wildernessConflict: {
          ...conflict, ...(dice.step === 'risk' ? { risk: faces[0] } : { rewards: faces }),
        } } }
        const group = wildernessConflictRoster(state)
        if (dice.step === 'name' && group && 'family' in group) {
          const named = chooseWarbandName(state, group.family, group.draw, faces[0]!)
          return { ...state, namedWarbands: named.namedWarbands, pending: { ...pending, warband: named.draw } }
        }
        const draw = group && 'draw' in group ? group.draw : pending.warband ?? { followers: [] }
        return { ...state, pending: { ...pending, warband: { ...draw, followers: [...draw.followers, ...faces] } } }
      }
      if (pending?.id === 'mine') {
        const dice = miningDice(state)
        if (!dice || faces.length !== dice.count || faces.some(face => !Number.isInteger(face) || face < 1 || face > dice.sides)) return
        if (dice.kind === 'ore') return { ...state, pending: { ...pending, faces } }
        if (dice.kind === 'trouble') return { ...state, pending: { ...pending, face: faces[0] } }
        return { ...state, pending: { ...pending, mining: { ...pending.mining!, extra: faces[0] } } }
      }
      if (pending?.wildernessSupply) {
        const dice = wildernessSupplyDice(state)
        if (!dice.length || dice.length !== faces.length ||
          faces.some((face, i) => !Number.isInteger(face) || face < 1 || face > dice[i]!.sides)) return
        const draw = pending.wildernessSupply
        const taste = dice[0]?.kind
        if (taste === 'berries' || taste === 'water') {
          const face = faces[0]!
          return { ...state, pending: { ...pending, wildernessSupply: { ...draw, [taste]: face, actors: face === 6 ? draw.actors : [] } } }
        }
        if (dice[0]?.kind === 'search') {
          const searchRoll = faces[0]!
          const search = wildernessSupplySpec(state)!.search!
          const next = { ...draw, searchRoll }
          return { ...state, pending: search.disturbance?.includes(searchRoll)
            ? followWildernessEncounter(state, pending, next, search.enemiesOnly) : { ...pending, wildernessSupply: next } }
        }
        if (dice[0]?.kind === 'equipment' && !t4StockLot('T11', rollPercentile(faces))) return { ...state,
          pending: { ...pending, wildernessSupply: { ...draw, equipmentMisses: (draw.equipmentMisses ?? 0) + 1 } } }
        const next = draw.faces ? { ...draw, faces: [draw.faces[0]!, ...faces],
          previousHerbRolls: [...draw.previousHerbRolls ?? [], draw.faces.slice(1)] } : { ...draw, faces }
        return { ...state, pending: { ...pending, wildernessSupply: next } }
      }
      if (pending && hasDayEncounter(pending)) {
        const step = dayEncounterDice(state, pending)
        if (!step || faces.length !== step.count || faces.some(face => !Number.isInteger(face) || face < 1 || face > step.sides)) return
        if (step.step === 'terrain') {
          const followup = pending.wildernessFollowup
          if (faces[0] === 2 && followup?.enemiesOnly) return { ...state, pending: { ...pending, wildernessFollowup: {
            ...followup, npcRerolls: (followup.npcRerolls ?? 0) + 1,
          } } }
          return { ...state, pending: { ...pending, face: faces[0] } }
        }
        if (step.step === 'identity') return { ...state, pending: { ...pending, npc: { faces } } }
        if (step.step === 'stock') {
          const stock = rollPercentile(faces)
          const listed = t4StockLot(step.table, stock)
          return { ...state, pending: { ...pending, npc: { ...pending.npc!, stock: listed ? stock : undefined,
            stockMiss: listed ? undefined : stock } } }
        }
        if (step.step !== 'warband' && step.step !== 'name') return { ...state, pending: { ...pending, npc: { ...pending.npc!, detail: faces[0] } } }
        const group = dayWarband(state, pending)!
        if (step.step === 'warband') return { ...state, pending: { ...pending, warband: { ...group.draw, followers: [...group.draw.followers, ...faces] } } }
        const person = namedWarbandEnemy(group.family!, faces[0]!)
        if (!person || territorialSightings(state)[person.id]?.defeatedAt !== undefined) return { ...state,
          pending: { ...pending, warband: { ...group.draw, names: [...group.draw.names ?? [], faces[0]!] } } }
        const named = chooseWarbandName(state, group.family!, group.draw, faces[0]!)
        return { ...state, namedWarbands: named.namedWarbands, pending: { ...pending, warband: named.draw } }
      }
      if (pending?.settlementSkirmish) {
        const step = settlementSkirmishDice(state, pending)
        if (!step || faces.length !== step.count || faces.some(face => !Number.isInteger(face) || face < 1 || face > step.sides)) return
        if (step.kind === 'reward') return { ...state, pending: { ...pending, face: faces[0] } }
        const draw = pending.warband ?? { followers: [] }
        if (step.kind === 'followers') return { ...state, pending: { ...pending, warband: { ...draw, followers: [...draw.followers, ...faces] } } }
        const family = pending.settlementSkirmish.cause === 'siege' ? pending.settlementSkirmish.family : 'bandit'
        if (family === 'iceguard') {
          const person = iceguardOn(faces[0]!)!
          const prior = state.namedIceguards?.[person.id]
          const names = [...draw.names ?? [], faces[0]!]
          const namedId = prior?.defeatedAt === undefined ? person.id : undefined
          const namedIceguards = namedId ? { ...state.namedIceguards, [namedId]: {
            at: state.minute, site: state.current!, sightings: (prior?.sightings ?? 0) + 1,
          } } : state.namedIceguards
          return { ...state, namedIceguards, pending: { ...pending, warband: { ...draw, names, namedId } } }
        }
        const named = chooseWarbandName(state, family, draw, faces[0]!)
        return { ...state, namedWarbands: named.namedWarbands, pending: { ...pending, warband: named.draw } }
      }
      if (pending?.id === 'settlementEvent') {
        if (pending.faces || !settlementEvent(faces)) return
        return { ...state, pending: { ...pending, faces } }
      }
      if (pending && hasTerritorialEncounter(pending)) {
        const step = territorialDice(state, pending)
        if (!step || faces.length !== step.count || faces.some(face => !Number.isInteger(face) || face < 1 || face > step.sides)) return
        if (pending.face === undefined) return { ...state, pending: { ...pending, face: faces[0] } }
        const { territory, draw, remaining } = territorialDraw(state, pending)!
        if (remaining) return { ...state, pending: { ...pending, warband: { ...draw, followers: [...draw.followers, ...faces] } } }
        const face = faces[0]!
        const person = namedWarbandEnemy(territory, face)!
        if (territorialSightings(state)[person.id]?.defeatedAt !== undefined) {
          return { ...state, pending: { ...pending, warband: { ...draw, names: [...(draw.names ?? []), face] } } }
        }
        const named = chooseWarbandName(state, territory, draw, face)
        return { ...state, namedWarbands: named.namedWarbands, pending: { ...pending, warband: named.draw } }
      }
      if (pending && hasNightEncounter(pending)) {
        const step = nightDice(state, pending)
        if (!step || faces.length !== step.count || faces.some(face => !Number.isInteger(face) || face < 1 || face > step.sides)) return
        if (pending.face === undefined) return { ...state, pending: { ...pending, face: faces[0] } }
        const draw = nightDraw(state, pending)!
        const warband = pending.warband ?? { followers: [] }
        if (draw.remaining) return { ...state, pending: { ...pending, warband: { ...warband, followers: [...warband.followers, ...faces] } } }
        const named = chooseWarbandName(state, 'undead', warband, faces[0]!)
        return { ...state, namedWarbands: named.namedWarbands, pending: { ...pending, warband: named.draw } }
      }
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
          return { ...state, pending: { ...pending, survey: { ...current, warband,
            ...(current.cleanup && { count: surveyingCompany(current, state) }) } } }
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
    case 'webStrike': {
      const board = pending?.tactical
      if (!board || !pending || !isWebStrike(command) || pending.attack || pending.spellCast || pending.opposition?.turn
        || fugitiveSurrenderReady(state) || pending.attacks?.some(entry => entry.gearKey === command.key)) return
      const { actor, target, actorName } = command.plan
      const token = board.tokens.find(token => token.id === target && token.kind === 'object' && token.web)
      const source = linkedToken(board, { id: actor, type: 'hero' })
      if (!token || !source || !canTakeHeroAction(board, pending.opposition, actor) || mesmerHeroOrder(board, pending.mesmerOrders, actor)
        || preventsSpellActions(heroSpellConditionIds(pending.spellHeroConditions, actor))
        || !attackLineClear(board, pending.movement, source, token)) return
      const result = strikeCombatWeb(board, token, command)
      const note = result.hp ? text(`${result.damage} de dano · ${result.hp}/4 PV`, `${result.damage} damage · ${result.hp}/4 HP`)
        : text('Teia destruída', 'Web destroyed')
      return { ...state, pending: { ...pending, tactical: toggleGmActed(result.board, 'heroIds', actor),
        movement: recordCombatExpenditure(board, pending.movement, actor, 'action'), resolution: undefined,
        attacks: [...pending.attacks ?? [], { round: board.time.round, gearKey: command.key,
          text: text(actorName + ' → Teia · ' + note[0], actorName + ' → Web · ' + note[1]) }] } }
    }
    case 'mesmerAction': {
      const board = pending?.tactical
      if (!board || !pending || !isMesmerCommand(command) || pending.attack || pending.spellCast || fugitiveSurrenderReady(state)) return
      const { decision, token, source } = command
      const marker = board.tokens.find(marker => marker.id === token)
      const order = mesmerOrderFor(board, pending.mesmerOrders, marker)
      if (!marker || !order || order.source !== source || pending.opposition?.routed) return
      const opposition = pending.opposition
      const turn = opposition?.turn
      const enemy = board.enemies.find(enemy => enemy.id === marker.enemyId)
      if (marker.heroId !== undefined ? turn || swiftTurnDue(board, opposition)
        || preventsSpellActions(heroSpellConditionIds(pending.spellHeroConditions, marker.heroId))
        : !enemy || !turn || turn.reaction || turn.incoming || turn.swift && !swiftEnemy(enemy)) return
      if (enemy && burnTurnDue(pending.turnBurns, board.time.round, 'enemies', enemy.id) && enemyTurnBurnDice(board, pending.movement, enemy).length) return
      const mesmerOrders = pending.mesmerOrders!.filter(entry => entry !== order)
      if (decision.kind === 'release' || order.control && endsControl(decision, token)) return { ...state, pending: { ...pending, mesmerOrders } }
      if (decision.kind === 'wait') {
        if (!order.control) return
        const result = spendMesmerTurn(board, pending.movement, marker)
        return { ...state, pending: { ...pending, tactical: result.board, movement: result.movement, mesmerOrders } }
      }
      if (decision.kind === 'move') {
        const moved = resolveMesmerMovement(board, pending.movement, marker, decision.step, spellSpeed(pending.spellSpeeds, marker.id), !!order.control)
        return moved && { ...state, pending: { ...pending, tactical: moved.board, movement: moved.movement, mesmerOrders, resolution: undefined } }
      }
      if (decision.kind === 'drop' || decision.kind === 'pickup') {
        if (marker.heroId !== undefined && forbidsOtherActions(heroSpellConditionIds(pending.spellHeroConditions, marker.heroId))) return
        if (decision.kind === 'pickup' && pending.objectHolds?.some(hold => hold.token === decision.target && !hold.outsideArea)) return
        const result = applyMesmerItem(board, pending.movement, marker, decision)
        return result && { ...state, pending: { ...pending, tactical: result.board, movement: result.movement, mesmerOrders, resolution: undefined } }
      }
      const victim = board.tokens.find(entry => entry.id === decision.target)
      if (order.control && victim?.heroId === order.control) return
      if (decision.kind === 'breath') {
        if (!enemy || !opposition || !victim || !decision.heroes?.every(id => board.heroIds.includes(id))) return
        const plan = compelledDragonBreath(board, opposition, enemy, victim, soloDragonColor(state), new Set(decision.heroes), pending.movement)
        if (!plan || order.control && plan.targets.includes(order.control)
          || (plan.kind === 'release' ? decision.dice?.length !== (plan.area.acid ? 1 : 2) : decision.dice !== undefined)) return
        const result = resolveCompelledDragonBreath(board, opposition, enemy, plan, decision.key, wardedCombatants(board, pending).enemies, decision.dice)
        return finishMesmerAttack(state, pending, board, result, mesmerOrders)
      }
      if (decision.heroPlan) {
        const plan = decision.heroPlan
        if (!victim?.heroId || marker.heroId !== plan.actor || victim.heroId !== plan.target
          || !attackLineClear(board, pending.movement, marker, victim)) return
        const result = spendMesmerTurn(board, pending.movement, marker)
        return { ...state, pending: { ...pending, tactical: result.board, movement: result.movement, mesmerOrders,
          opposition: stageHeroDuel(board, opposition, decision.key, plan), resolution: undefined } }
      }
      const conditions = victim?.heroId !== undefined ? heroSpellConditionIds(pending.spellHeroConditions, victim.heroId) : undefined
      const stats = conditions && { conditionIds: conditions }
      const strike = enemy && victim && (decision.creatureAttack
        ? compelledCreatureAttacks(board, enemy, victim, opposition, pending.movement, stats)
          .find(option => option.id === decision.creatureAttack)?.plan
        : compelledCreatureStrike(board, enemy, victim, pending.movement, stats))
      if (!enemy || !opposition || !strike) return
      const result = resolveCompelledCreatureStrike(board, opposition, enemy, strike, decision.key, pending.movement,
        wardedCombatants(board, pending).enemies, wagonFoesHindered(state))
      return finishMesmerAttack(state, pending, board, result, mesmerOrders)
    }
    case 'releaseGrapple': {
      const board = pending?.tactical
      if (!board || command.round !== board.time.round || pending.attack || pending.spellCast || pending.opposition?.turn?.incoming) return
      const source = linkedToken(board, { id: command.actor, type: 'hero' })
      if (source?.grip?.kind !== 'hero-grapple' || source.grip.target !== command.target) return
      const tactical = releaseHeroGrips(board, [command.actor])
      return { ...state, pending: { ...pending, tactical } }
    }
    case 'creatureGripEscape': {
      const board = pending?.tactical
      if (!board || command.round !== board.time.round || pending.attack || pending.spellCast || pending.opposition?.turn
        || pending.opposition?.routed || swiftTurnDue(board, pending.opposition)) return
      const marker = board.tokens.find(token => token.id === command.token)
      const enemy = marker && board.enemies.find(enemy => enemy.id === marker.enemyId)
      if (!marker || !enemy || mesmerOrderFor(board, pending.mesmerOrders, marker)) return
      const escaped = resolveCreatureEscape(board, pending.opposition ?? initialOpposition, enemy, marker, command.source, pending.movement)
      if (escaped) return { ...state, pending: { ...pending, tactical: escaped.board, movement: escaped.movement,
        opposition: escaped.opposition, resolution: undefined } }
      return
    }
    case 'gripEscape': {
      const board = pending?.tactical
      const roll = command.roll
      if (!board || !isGripEscape(roll) || roll.round !== board.time.round || !state.party[roll.actor - 1]
        || pending.attack || pending.spellCast || pending.opposition?.turn || !canTakeHeroAction(board, pending.opposition, roll.actor)
        || mesmerHeroOrder(board, pending.mesmerOrders, roll.actor)
        || forbidsOtherActions(heroSpellConditionIds(pending.spellHeroConditions, roll.actor))) return
      const marker = linkedToken(board, { id: roll.actor, type: 'hero' })
      const source = marker && grippingCreatures(board, marker.id, pending.movement).find(token => token.id === roll.source)
      if (!source) return
      const passed = gripEscapePassed(roll)
      const released = passed ? { ...board, tokens: board.tokens.map(token => token === source ? { ...token, grip: undefined } : token) } : board
      const tactical = toggleGmActed(released, 'heroIds', roll.actor)
      const movement = recordCombatExpenditure(board, pending.movement, roll.actor, passed ? 'escape' : 'action')
      const opposition = pending.opposition ?? initialOpposition
      const dice = roll.dice.join('/') + (roll.hinder ? ' − ' + roll.hinder : '')
      const pt = (roll.save === 'fortitude' ? 'Fortitude' : 'Reflexo') + ' ' + dice + ' / ' + roll.difficulty
      const en = (roll.save === 'fortitude' ? 'Endure' : 'Reflex') + ' ' + dice + ' / ' + roll.difficulty
      const note = { round: roll.round, text: text(marker.name + ' · ' + pt + (passed ? ' · Soltou-se de ' : ' · Continua contido por ') + source.name,
        marker.name + ' · ' + en + (passed ? ' · Escaped from ' : ' · Still restrained by ') + source.name) }
      return { ...state, pending: { ...pending, tactical, movement, opposition: { ...opposition, log: [...opposition.log, note] }, resolution: undefined } }
    }
    case 'combatMove':
    case 'combatRush': {
      const board = pending?.tactical
      if (!board || pending.attack || pending.spellCast || pending.opposition?.turn || pending.opposition?.routed || swiftTurnDue(board, pending.opposition) ||
        (!command.step.token && (!state.party[command.step.actor - 1] || shakenInForest(state, state.party[command.step.actor - 1]!)))) return
      if (!command.step.token) {
        if (mesmerHeroOrder(board, pending.mesmerOrders, command.step.actor)) return
        const conditions = heroSpellConditionIds(pending.spellHeroConditions, command.step.actor)
        if (preventsSpellActions(conditions) || conditions.includes('berserk') && !command.step.rules.berserk
          || conditions.includes('dazed') && !['dazed', 'prone-dazed'].includes(command.step.rules.footing)) return
      }
      const { actor, token: asToken } = command.step
      const pushed = command.type === 'combatMove' ? command.step.pushEnemy : undefined
      const impact = command.type === 'combatMove' ? command.impact : undefined
      const follow = pushed !== undefined && pending.crowdPushes?.find(push => push.actor === actor && push.target === pushed && push.round === board.time.round)
      if (pushed !== undefined && !follow) return
      const token = asToken ? board.tokens.find(token => token.id === actor) : linkedToken(board, { id: actor, type: 'hero' })
      if (!token || grippingCreatures(board, token.id, pending.movement).length || command.step.rules.blink === 'spell' && !blinkSpellActive(board, pending, token)) return
      if (asToken && mesmerOrderFor(board, pending.mesmerOrders, token)?.control) return
      const moved = combatStep(board, pending.movement, command.step, spellSpeed(pending.spellSpeeds, token.id))
      if (!moved || !!moved.impact !== !!impact) return
      if (!moved.impact) return { ...state, pending: { ...pending, tactical: moved.board, movement: moved.movement, resolution: undefined } }
      if (!follow || !impact || !isCrowdImpact(impact) || (pending.attacks?.length ?? 0) >= 1000
        || pending.attacks?.some(entry => entry.gearKey === impact.key)) return
      const collision = applyCrowdImpact(moved.board, follow.target, moved.impact, impact, wardedCombatants(board, pending).enemies)
      if (!collision) return
      const health = board.enemies.flatMap(enemy => {
        const after = collision.board.enemies.find(target => target.id === enemy.id)?.hp ?? enemy.hp
        return after === enemy.hp ? [] : [{ name: enemy.name, round: board.time.round, before: enemy.hp, after }]
      })
      const fallen = collision.heroDamage.filter(hero => hero.hp > 0 && hero.after === 0).map(hero => hero.actor)
      const tactical = fallen.length ? releaseHeroGrips(collision.board, fallen) : collision.board
      const losses = [...health.map(entry => ({ name: entry.name, damage: entry.before - entry.after })),
        ...collision.heroDamage.flatMap(hero => hero.name && hero.after < hero.hp ? [{ name: hero.name, damage: hero.hp - hero.after }] : [])]
      const detail = losses.length ? ' · ' + losses.map(({ name, damage }) => name + ' −' + damage).join(', ') : ''
      const log = { round: board.time.round, gearKey: impact.key, text: text(
        collision.names + ' · Controle de Campo · Colisão · ' + collision.raw + ' de dano da arma' + detail,
        collision.names + ' · Crowd Control · Collision · ' + collision.raw + ' weapon damage' + detail) }
      return { ...state, pending: { ...pending, tactical, movement: moved.movement, health: [...pending.health ?? [], ...health],
        crowdPushes: pending.crowdPushes?.filter(push => push !== follow), focusedSpells: dropFocusFor(pending.focusedSpells, fallen),
        attacks: [...pending.attacks ?? [], log], resolution: undefined } }
    }
    case 'combatDisplace': {
      const board = pending?.tactical
      if (!board || pending.attack || pending.spellCast || command.move.round !== board.time.round) return
      const { token, from, to } = command.move
      if (pending.objectHolds?.some(hold => hold.token === token && !hold.outsideArea)) return
      const old = board.tokens.find(marker => marker.id === token)
      if (!old || old.x !== from.x || old.y !== from.y) return
      const tactical = moveGmToken(board, token, to.x, to.y)
      if (tactical !== board) return { ...state, pending: { ...pending, tactical, resolution: undefined } }
      return
    }
    case 'gearSwap':
    case 'combatUse':
    case 'combatUseApply': {
      const board = pending?.tactical
      const action = command.type === 'combatUseApply' ? pending?.itemUse : command
      if (!action || action.key !== command.key) return
      const { actor, round, cost, key, actorName } = action
      if (!board || !pending || !board.heroIds.includes(actor) || !state.party[actor - 1] || round !== board.time.round
        || pending.attack || pending.spellCast || pending.opposition?.turn || pending.opposition?.routed || swiftTurnDue(board, pending.opposition)
        || pending.harvest || pending.dragonSpoils || fugitiveSurrenderReady(state) || (pending.attacks?.length ?? 0) >= 1000
        || pending.attacks?.some(entry => entry.gearKey === key)) return
      const activeForm = gmHeroForm(board, actor)
      if (activeForm && !activeForm.ownActions && (command.type === 'gearSwap' || 'use' in action && action.use !== 'extinguish')) return
      const conditions = heroSpellConditionIds(pending.spellHeroConditions, actor)
      if (forbidsOtherActions(conditions) || mesmerHeroOrder(board, pending.mesmerOrders, actor) || cost === 'move' && conditions.includes('dazed')) return
      if (cost === 'action' ? !canTakeHeroAction(board, pending.opposition, actor) : !canSkipCombatMove(board, pending.movement, actor)) return
      if (command.type === 'combatUse') {
        if (!validCombatUseResult(command) || shakenInForest(state, state.party[actor - 1]!)) return
        return { ...state, pending: { ...pending, itemUse: command, resolution: undefined } }
      }
      const holder = action.type === 'gearSwap' && action.releaseGrip && linkedToken(board, { id: actor, type: 'hero' })
      const released = holder && holder.grip?.kind === 'hero-grapple'
        ? { ...board, tokens: board.tokens.map(token => token === holder ? { ...token, grip: undefined } : token) } : board
      const tactical = cost === 'action' ? toggleGmActed(released, 'heroIds', actor) : released
      const movement = recordCombatExpenditure(board, pending.movement, actor, cost)
      let detail: Text
      if (action.type === 'combatUse' && validCombatUseResult(action)) {
        const [pt, en] = action.subject
        const dice = action.dice?.map(chain => chain.join('+')).join(' / ')
        const result = action.use === 'craft' ? action.primaMateria
          ? text(' fabricou ' + pt + ' · Matéria-prima · 1 dado de Estudo', ' crafted ' + en + ' · Prima Materia · 1 Studied die')
          : text(' fabricou ' + pt, ' crafted ' + en)
          : action.use === 'extinguish' ? text(' apagou as chamas', ' put out the flames')
          : action.item === 'antitoxin' ? text(' bebeu ' + pt + ' · Enjoado removido', ' drank ' + en + ' · Sickened removed')
          : action.restoredMana !== undefined ? text(' bebeu ' + pt + ' · +' + action.restoredMana + ' Mana', ' drank ' + en + ' · +' + action.restoredMana + ' Mana')
          : text(' bebeu ' + pt + ' · +' + action.healed + ' PV', ' drank ' + en + ' · +' + action.healed + ' HP')
        const payment = cost === 'action' ? text('Ação', 'Action') : text('Movimento · Mãos hábeis', 'Move · Deft Hands')
        detail = text(actorName + result[0] + (dice ? ' (' + dice + ')' : '') + ' · ' + payment[0],
          actorName + result[1] + (dice ? ' (' + dice + ')' : '') + ' · ' + payment[1])
      } else detail = cost === 'action' ? text(actorName + ' trocou o equipamento com uma Ação.', actorName + ' changed equipment using an Action.')
        : text(actorName + ' trocou o equipamento no lugar do Movimento.', actorName + ' changed equipment in place of their Move.')
      return { ...state, pending: { ...pending, tactical, movement, itemUse: undefined, resolution: undefined,
        attacks: [...pending.attacks ?? [], { round, text: detail, gearKey: key }] } }
    }
    case 'burnEnemyTurn': {
      const board = pending?.tactical
      const opposition = pending?.opposition
      const enemy = board?.enemies.find(entry => entry.id === command.actor)
      if (!board || !pending || !enemy || !isCombatant(enemy) || !enemy.hp || board.time.round !== command.round
        || opposition?.turn?.round !== command.round || opposition.turn.incoming || opposition.turn.reaction || opposition.routed
        || opposition.turn.swift && !swiftEnemy(enemy) || board.acted?.enemyIds.includes(enemy.id) || pending.attack || pending.spellCast
        || !burnTurnDue(pending.turnBurns, command.round, 'enemies', enemy.id) || !isBurnRolls(command.rolls)
        || !matchingBurnRolls(enemyTurnBurnDice(board, pending.movement, enemy), command.rolls)) return
      const tactical = applyEnemyBurn(board, enemy.id, command.rolls)
      const after = tactical.enemies.find(entry => entry.id === enemy.id)!.hp
      const note = burningLog(enemy.name, command.rolls, enemy.hp - after)
      return { ...state, pending: { ...pending, tactical,
        turnBurns: recordBurnTurn(pending.turnBurns, command.round, 'enemies', enemy.id),
        opposition: { ...opposition, log: [...opposition.log, { round: command.round, text: note }].slice(-6000) },
        health: after === enemy.hp ? pending.health : [...(pending.health ?? []), { name: enemy.name, round: command.round, before: enemy.hp, after }] } }
    }
    case 'burnHeroTurn': {
      const board = pending?.tactical
      const { actor, key, round, hp, rolls, name } = command
      if (!board || !pending || !state.party[actor - 1] || !board.heroIds.includes(actor) || board.time.round !== round
        || pending.opposition?.turn || pending.opposition?.routed || swiftTurnDue(board, pending.opposition) || pending.attack || pending.spellCast
        || board.acted?.heroIds.includes(actor) || pending.resolution || !isBurnRolls(rolls) || !name?.trim() || !hp || !Number.isSafeInteger(hp) || hp < 1
        || !/^burn-[a-z0-9-]{1,54}$/i.test(key) || !burnTurnDue(pending.turnBurns, round, 'heroes', actor)) return
      const caustic = sludgeBurnDice(board, pending.movement, { type: 'hero', id: actor })
      const causticRolls = rolls.filter(roll => roll.source.startsWith('sludge:'))
      if (causticRolls.some(roll => roll.perDie || roll.defense && roll.defense !== 'half')
        || !matchingBurnRolls(caustic, causticRolls.map(roll => ({ ...roll, defense: undefined })))) return
      return { ...state, pending: { ...pending, burnReview: { actor, key, round, hp, rolls, name } } }
    }
    case 'burnHeroApply': {
      const review = pending?.burnReview
      if (!pending || !review || review.key !== command.key) return
      const { actor, round, rolls, hp, name } = review
      const opposition = pending.opposition ?? initialOpposition
      const note = burningLog(name, rolls, Math.min(hp, burnDamage(rolls)))
      const fallen = burnDamage(rolls) >= hp ? [actor] : undefined
      return { ...state, pending: { ...pending, burnReview: undefined,
        tactical: pending.tactical && releaseHeroGrips(pending.tactical, fallen),
        focusedSpells: dropFocusFor(pending.focusedSpells, fallen),
        turnBurns: recordBurnTurn(pending.turnBurns, round, 'heroes', actor),
        opposition: { ...opposition, log: [...opposition.log, { round, text: note }].slice(-6000) } } }
    }
    case 'beginSurprise': {
      const ambush = miningAmbush(state)
      if (!pending || pending.tactical || pending.check && !ambush || pending.surprise || !prompt(state)?.encounter
        || hasTowerBlessing(state, 'firstStrike') || !command.actors.length
        || new Set(command.actors.map(actor => actor.id)).size !== command.actors.length
        || command.actors.some(actor => !state.party.includes(actor.id) || !isCheckRoll({
          kind: 'surprise', actor: actor.id, difficulty: actor.difficulty, d20: 1, adjustment: 0,
        }))) return
      return { ...state, pending: { ...pending, surprise: { actors: command.actors, rolls: [] },
        ...(ambush && pending.mining && { check: undefined, mining: { ...pending.mining, openingCheck: pending.check } }) } }
    }
    case 'recordSurprise': {
      if (!pending?.surprise || pending.check?.kind !== 'surprise' || pending.tactical) return
      const check = pending.check
      return { ...state, pending: { ...pending, check: undefined,
        surprise: { ...pending.surprise, rolls: [...pending.surprise.rolls, check] } },
        journal: [...state.journal, { at: state.minute, session: state.session, place: currentLocation(state)?.name, actor: check.actor,
          title: text('Detecção de surpresa', 'Detect surprise'), check,
          detail: checkPassed(check) ? text('O integrante pode agir na primeira rodada.', 'The member can act in the first round.')
            : text('O integrante perde o primeiro turno.', 'The member misses the first turn.') }] }
    }
    case 'cancelSurprise':
      if (!pending?.surprise || pending.check || pending.tactical || pending.surprise.rolls.length || requiresOpeningSurprise(state)) return
      return { ...state, pending: { ...pending, surprise: undefined } }
    case 'wardReact': {
      const { reaction, hit } = command
      const board = pending?.tactical
      if (!pending || !board || !isWardReaction(reaction) || reaction.source !== command.source
        || reaction.skill !== command.skill || reaction.amount !== command.amount) return
      if (forbidsOtherActions(heroSpellConditionIds(pending.spellHeroConditions, reaction.actor))) return
      if (hit) {
        const target = wardHitTarget(board, pending, hit, usesNativeTrollCombat(state))
        const reserved = reservedWardMana(pending, imbueManaActor(pending, state.party, activeImbues(state)))
        if (!target || !wardSources(board, pending, target).some(source => source.key === reaction.source && source.actor === reaction.actor)
          || reaction.amount + (reserved.get(reaction.actor) ?? 0) > reaction.mana
          || stagedWardReactions(pending).some(staged => staged.actor === reaction.actor && staged.mana !== reaction.mana)) return
        if (hit.type === 'cast' && pending.spellCast) {
          const cast = pending.spellCast
          return { ...state, pending: { ...pending, spellCast: { ...cast, wards: [...cast.wards ?? [], { target: hit.target, reaction }] } } }
        }
        if (hit.type === 'attack' && pending.attack)
          return { ...state, pending: { ...pending, attack: { ...pending.attack, ward: reaction, wardSunlight: hit.sunlight } } }
        if (hit.type === 'beast' && pending.beastArea) {
          const beastArea = pending.beastArea
          return { ...state, pending: { ...pending, beastArea: { ...beastArea, wardCritical: hit.critical,
            wards: [...beastArea.wards ?? [], { target: hit.target, reaction }] } } }
        }
        return
      }
      const opposition = pending?.opposition
      const turn = opposition?.turn
      const incoming = turn?.incoming
      if (!opposition || !turn || !incoming || !canAmplifyWard(incoming)
        || !wardSources(board, pending, { type: 'hero', id: incoming.hero })
          .some(source => source.key === reaction.source && source.actor === reaction.actor)) return
      return { ...state, pending: { ...pending, opposition: { ...opposition, turn: { ...turn,
        incoming: { ...incoming, ward: reaction } } } } }
    }
    case 'spellParry': {
      const { target, choice, roll } = command
      const opposition = pending?.opposition
      const turn = opposition?.turn
      const incoming = turn?.incoming
      const redirected = pending?.tactical?.tokens.find(token => token.id === target)?.heroId
      if (!pending?.tactical || !opposition || !turn || !incoming || incoming.parry || incoming.ward || !roll
        || redirected !== undefined && charmerOf(pending.spellHeroConditions, incoming.hero, redirected)
        || forbidsOtherActions(heroSpellConditionIds(pending.spellHeroConditions, incoming.hero))
        || !activeImbues(state).some(imbue => imbue.wielder === state.party[incoming.hero - 1])
        || !validSpellParry(pending.tactical, incoming, { target, choice, roll }, pending.movement)) return
      return { ...state, pending: { ...pending, opposition: { ...opposition, turn: { ...turn,
        incoming: { ...incoming, parry: { target, choice, roll } } } } } }
    }
    case 'banditWithdraw': {
      const actor = command.actor
      const board = pending?.tactical
      if (!pending || !board || !banditWithdrawalOptions(state).includes(actor)) return
      const movement = recordCombatExpenditure(board, recordCombatExpenditure(board, pending.movement, actor, 'action'), actor, 'move')
      return { ...state, pending: { ...pending, movement, banditWithdrawn: [...pending.banditWithdrawn ?? [], actor],
        focusedSpells: dropFocusFor(pending.focusedSpells, [actor]),
        tactical: { ...board, heroIds: board.heroIds.filter(id => id !== actor), tokens: board.tokens.filter(token => token.heroId !== actor),
          druidForms: board.druidForms?.filter(form => form.heroId !== actor),
          acted: board.acted && { ...board.acted, heroIds: board.acted.heroIds.filter(id => id !== actor) } } } }
    }
    case 'tactical': {
      if (command.board.enemies.some(enemy => (enemy.profileId === 'rimehorn' || isIcemarkTreant(enemy.profileId)) && enemy.conditions.some(id => id === 'prone' || id === 'dazed'))) return
      const encounter = prompt(state)?.encounter
      const guest = ulrokHunterSetup(state)
      const defenders = encounterAllies(state)
      if (!defenders.some(ally => ally.namedId === krakuulId) && command.board.enemies.some(enemy => enemy.namedId === krakuulId)) return
      const opposing = guest || defenders.length ? command.board.enemies.filter(isCombatant) : command.board.enemies
      if (defenders.length) {
        const allies = command.board.enemies.filter(enemy => !isCombatant(enemy) && enemy.namedId !== guest?.namedId)
        if (allies.length !== defenders.length || !defenders.every(expected => allies.filter(enemy => enemy.namedId === expected.namedId
          && enemy.kind === 'npc' && enemy.profileId === expected.profileId
          && (expected.variant === undefined || enemy.variant === expected.variant)
          && (expected.maxHp === undefined || enemy.maxHp === expected.maxHp)
          && (expected.weapon === undefined || enemy.weapon === expected.weapon)
          && (expected.armor === undefined || enemy.armor === expected.armor)
          && (pending?.tactical || enemy.hp === (expected.hp ?? enemy.maxHp))).length === 1)) return
      }
      if (guest) {
        const protectedNpc = command.board.enemies.filter(enemy => enemy.namedId === guest.namedId)
        const captive = protectedNpc[0]
        if (protectedNpc.length !== 1 || captive?.kind !== 'npc' || captive.profileId !== guest.profileId
          || !pending?.tactical && (command.board.enemies.length !== opposing.length + defenders.length + 1
            || captive.hp !== (guest.hp ?? captive.maxHp))) return
      }
      if (pending && !pending.tactical && encounter?.roster) {
        const named = findIceguard(pending.named)
        const returned = state.frontierSurvivors?.site === state.current
        if (named && !command.board.enemies.some(enemy => enemy.profileId === named.profile && enemy.name === named.name
          && (returned || enemy.id === 6))) return
        if (!matchesRoster(opposing, encounter.roster) || encounter.roster.some(group => group.namedId
          && !opposing.some(enemy => enemy.namedId === group.namedId && enemy.profileId === group.profile))
          || encounter.roster.some(group => opposing.some(enemy => enemy.profileId === group.profile
            && (group.armor !== undefined && enemy.armor !== group.armor
              || group.morale !== undefined && enemy.morale !== group.morale)))) return
      }
      if (pending?.id === 'hunt' && encounter && (opposing.length !== 1
        || opposing[0]?.profileId !== encounter.profile)) return
      if (pending?.movement?.round === command.board.time.round && command.board.heroIds.some(actor =>
        movementSpentAction(command.board, pending.movement, actor) && !command.board.acted?.heroIds.includes(actor))) return
      if (pending?.objectHolds?.some(hold => {
        if (hold.outsideArea || !spellConditionActive(hold.duration, command.board.time.round, pending.focusedSpells)) return false
        const from = pending.tactical?.tokens.find(token => token.id === hold.token)
        const to = command.board.tokens.find(token => token.id === hold.token)
        return from && to && (to.x !== from.x || to.y !== from.y)
      })) return
      if (pending?.attack || pending?.spellCast || pending?.dragonSpoils || pending?.harvest || !pending || !encounter || command.board.id !== 1 || command.board.time.round < 1) return
      const combatIds = tacticalCompany(state).flatMap((hero, index) => {
        if (pending.trialChampion && hero !== pending.trialChampion || pending.banditWithdrawn?.includes(index + 1)) return []
        return [index + 1]
      })
      if (isUlrokTrial(state) && (!pending.trialChampion || opposing.length !== 1 || command.board.enemies.length !== 1
        || opposing[0]?.profileId !== youngUlrokProfile || opposing[0].kind === 'npc' || opposing[0].morale !== null || command.opposition?.routed)) return
      if (command.board.heroIds.length !== combatIds.length || command.board.heroIds.some((id, index) => id !== combatIds[index])
        || command.board.tokens.some(token => token.heroId !== undefined && !combatIds.includes(token.heroId))) return
      if (pending.settlementSkirmish?.cause === 'siege' && pending.resolution?.ending === 'victory' && pending.face !== undefined) return
      const turn = command.opposition?.turn
      if (command.focusLost?.length || command.wakeHeroes?.length || command.damagedHeroes?.length) {
        const incoming = pending.opposition?.turn?.incoming
        const redirected = pending.tactical?.tokens.find(token => token.id === incoming?.parry?.target)?.heroId
        if (!incoming?.roll || [...command.focusLost ?? [], ...command.wakeHeroes ?? [], ...command.damagedHeroes ?? []].some(actor => actor !== incoming.hero && actor !== redirected)) return
      }
      if (turn?.swift && hasTowerBlessing(state, 'firstStrike')) return
      const surprise = !pending.tactical ? pending.surprise : undefined
      if (!pending.tactical && requiresOpeningSurprise(state) && !surprise && !hasTowerBlessing(state, 'firstStrike')) return
      if (surprise && (pending.check || surprise.rolls.length !== surprise.actors.length || command.board.time.round !== 1
        || command.opposition || command.board.acted?.heroIds.length)) return
      const roundBoard = applyBattleRoundCountdowns(pending.tactical, command.board, command.roundCountdowns ?? [])
      const rechargeFaces = command.beastRechargeFaces ?? []
      if (!roundBoard || !validBeastRechargeRolls(pending.beastRecharges, pending.tactical, roundBoard, rechargeFaces)) return
      if (command.crowdControl) {
        const valid = crowdTriggers(pending.tactical, roundBoard, pending.opposition, command.opposition, pending.movement)
        if (!isCrowdControlOffers(command.crowdControl) || command.crowdControl.some(offer => !valid.some(trigger =>
          trigger.actor === offer.actor && trigger.source === offer.source && offer.targets.every(target => trigger.targets.includes(target))))) return
      }
      const alliesAct = defenders.length && pending.tactical && turn && !turn.swift && !pending.opposition?.turn
        && turn.round === pending.tactical.time.round
      const result = alliesAct && command.opposition && resolveWallDefenders(roundBoard, command.opposition,
        defenders.map(defender => defender.namedId), pending.movement, wardedCombatants(roundBoard, pending).enemies, pending.spellSpeeds)
      const allyDamage = result ? result.board.enemies.flatMap(enemy => {
        const before = command.board.enemies.find(entry => entry.id === enemy.id)?.hp ?? enemy.hp
        return before !== enemy.hp ? [{ name: enemy.name, round: result.board.time.round, before, after: enemy.hp }] : []
      }) : []
      let tactical = result ? result.board : roundBoard
      let movement = pending.movement
      const misses = surprise?.rolls.filter(roll => !checkPassed(roll)) ?? []
      for (const roll of misses) {
        const actor = state.party.indexOf(roll.actor!) + 1
        tactical = toggleGmActed(tactical, 'heroIds', actor)
        movement = recordCombatExpenditure(tactical, movement, actor, 'action')
        movement = recordCombatExpenditure(tactical, movement, actor, 'move')
      }
      const journal = surprise ? [...state.journal, { at: state.minute, session: state.session, place: currentLocation(state)?.name,
        title: text('Surpresa no início do combate', 'Surprise at the start of combat'),
        detail: text(misses.length + ' de ' + surprise.rolls.length + ' integrantes perderam o primeiro turno após Detecção.',
          misses.length + ' of ' + surprise.rolls.length + ' members missed their first turn after Detect Checks.') }] : state.journal
      return { ...state, journal, pending: { ...pending, tactical, movement, crowdControl: command.crowdControl,
        beastRecharges: stepBeastRecharges(pending.beastRecharges, rechargeFaces),
        ...(isBanditChallenge(state) && { banditEntryEdges: banditEntryEdges(tactical, pending.banditEntryEdges) }),
        ...(surprise && pending.mining?.openingCheck && { check: pending.mining.openingCheck }),
        focusedSpells: dropFocusFor(pending.focusedSpells, command.focusLost),
        roundWards: pending.roundWards?.round === tactical.time.round ? pending.roundWards : undefined,
        roundBlinks: pending.roundBlinks?.round === tactical.time.round ? pending.roundBlinks : undefined,
        health: allyDamage.length ? [...command.health ?? [], ...allyDamage] : command.health,
        opposition: result ? result.opposition : command.opposition ?? (pending.opposition?.crowCalls?.length ? pending.opposition : undefined), resolution: undefined } }
    }
    case 'glyphPrepare': {
      const { glyph, expired } = command
      const board = pending?.tactical
      const owner = state.party[glyph.actor - 1]
      if (!board || !pending || !owner || !isGlyphPlacement(glyph) || glyph.round !== board.time.round
        || !linkedToken(board, { id: glyph.actor, type: 'hero' })
        || !canTakePairedAction(board, pending.movement, pending.opposition, glyph.actor, 'cast', command.swordSorcery)
        || pending.spellCast || pending.attack || pending.recruit || pending.harvest || pending.dragonSpoils || fugitiveSurrenderReady(state)
        || (pending.attacks?.length ?? 0) >= 1000 || shakenInForest(state, owner)) return
      const conditions = heroSpellConditionIds(pending.spellHeroConditions, glyph.actor)
      if (forbidsOtherActions(conditions) || !pending.opposition?.turn && mesmerHeroOrder(board, pending.mesmerOrders, glyph.actor)
        || glyph.focus && conditions.includes('dazed')) return
      const glyphs = pending.glyphs ?? []
      if (glyphs.some(entry => entry.key === glyph.key) || expired?.some(key => !glyphs.some(entry => entry.key === key))) return
      const active = glyphs.filter(entry => glyphLasts(entry, glyph.round) && !expired?.includes(entry.key))
      if (!glyphSiteAllowed(board, glyph.point, active)
        || glyph.respectsWalls && !castPointVisible(board, glyph.actor, glyph.point, pending.movement)
        || glyph.snareroot && active.some(entry => entry.actor === glyph.actor && entry.snareroot)) return
      return { ...state, pending: { ...pending, glyphReview: command, resolution: undefined } }
    }
    case 'glyphApply': {
      const review = pending?.glyphReview
      const board = pending?.tactical
      if (!review || !pending || !board || review.glyph.key !== command.key) return
      const { key, actor, round, spellId, point, focus, snareroot, name, cost, hpCost } = review.glyph
      const active = (pending.glyphs ?? []).filter(entry => glyphLasts(entry, round) && !review.expired?.includes(entry.key)
        && (!focus || entry.actor !== actor || !entry.focus))
      const reaction = pending.opposition?.turn?.reaction === actor
      const tactical = reaction || review.swordSorcery === 'second' ? board : toggleGmActed(board, 'heroIds', actor)
      const entry = tacticalSpells.get(spellId)!
      const paid = ' · ' + cost + ' Mana'
      const detail = text(name + ' preparou Glifo de ' + entry.name + paid + (hpCost ? ' + ' + hpCost + ' PV' : ''),
        name + ' prepared a Glyph of ' + entry.original + paid + (hpCost ? ' + ' + hpCost + ' HP' : ''))
      return { ...state, pending: { ...pending, tactical, glyphReview: undefined,
        glyphs: [...active, { key, actor, round, spellId, point, focus, ...(snareroot && { snareroot }) }],
        focusedSpells: focus ? pending.focusedSpells?.filter(spell => spell.plan.actor !== actor) : pending.focusedSpells,
        movement: reaction ? pending.movement : recordCombatExpenditure(board, pending.movement, actor, 'action', review.swordSorcery && 'cast'),
        opposition: finishCriticalAction(pending.opposition, actor), attacks: [...pending.attacks ?? [], { round, text: detail }],
      } }
    }
    case 'glyphDrop': {
      if (!pending?.tactical || pending.attack || pending.spellCast || !pending.glyphs?.some(entry => entry.key === command.key)) return
      return { ...state, pending: { ...pending, glyphs: pending.glyphs.filter(entry => entry.key !== command.key) } }
    }
    case 'spellCheck': {
      const board = pending?.tactical
      const { cast } = command
      const actor = state.party[cast.plan.actor - 1]
      const upkeep = cast.plan.upkeep
      const focused = upkeep && pending?.focusedSpells?.find(focus => focus.key === upkeep.source)
      const glyph = !upkeep && cast.plan.glyph && pending?.glyphs?.find(entry => entry.key === cast.plan.glyph)
      if (!board || !actor || pending.spellCast || pending.attack || pending.recruit || pending.harvest || pending.dragonSpoils
        || fugitiveSurrenderReady(state) || shakenInForest(state, actor) || !isTacticalCast(cast)
        || cast.d20.length > 1 || !board.heroIds.includes(cast.plan.actor) || (pending.attacks?.length ?? 0) >= 1000) return
      const conditions = heroSpellConditionIds(pending.spellHeroConditions, cast.plan.actor)
      const activeForm = gmHeroForm(board, cast.plan.actor)
      if (activeForm && !activeForm.ownActions && !upkeep && !glyph) return
      if (!upkeep && !glyph && !pending.opposition?.turn && mesmerHeroOrder(board, pending.mesmerOrders, cast.plan.actor)
        || castAttacksCharmer(board, cast.plan, cast.plan.targets.map(target => target.token), pending.spellHeroConditions, !!cast.plan.gust)
        || forbidsOtherActions(conditions)
        || cast.plan.focus && conditions.includes('dazed') && !upkeep?.action) return
      if (!upkeep && cast.plan.fearSource !== undefined && !fearSources(board, cast.plan.actor, pending.movement,
        new Set(pending.spellHeroConditions?.filter(effect => effect.condition === 'invisible' && !effect.outsideArea).map(effect => effect.actor)),
        conditions.includes('blinded')).some(token => token.id === cast.plan.fearSource)) return
      if (upkeep ? !focused || pending.opposition?.turn || pending.opposition?.routed || swiftTurnDue(board, pending.opposition)
        || upkeep.object !== undefined && !pending.objectHolds?.some(hold => hold.token === upkeep.object && hold.duration.focus === upkeep.source && !hold.outsideArea)
        || !validFocusUpkeep(board, focused, cast.plan, pending.movement)
        : !validCastTargets(board, cast.plan, pending.movement, pending.objectHolds) || (cast.plan.glyph
          ? !glyph || !glyphMatchesCast(glyph, cast.plan) || !glyphLasts(glyph, board.time.round) || pending.opposition?.routed
            || pending.opposition?.turn?.incoming || pending.opposition?.turn?.reaction || swiftTurnDue(board, pending.opposition)
          : !canTakePairedAction(board, pending.movement, pending.opposition, cast.plan.actor, 'cast', cast.plan.swordSorcery))) return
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
    case 'wakeSleeper': {
      const board = pending?.tactical
      const target = board?.tokens.find(token => token.id === command.target)
      if (!board || !pending || !target || pending.attack || pending.spellCast || pending.opposition?.turn
        || pending.opposition?.routed || !canTakeHeroAction(board, pending.opposition, command.actor)
        || forbidsOtherActions(heroSpellConditionIds(pending.spellHeroConditions, command.actor))
        || !canShakeAwake(board, command.actor, target, pending.movement) || !sleepingToken(board, pending.spellHeroConditions, target)) return
      return { ...state, pending: { ...pending, tactical: toggleGmActed(board, 'heroIds', command.actor),
        movement: recordCombatExpenditure(board, pending.movement, command.actor, 'action') } }
    }
    case 'spellApply': {
      const cast = pending?.spellCast
      const board = pending?.tactical
      if (!pending || !cast || !board || cast.key !== command.key || castRequiresReview(cast) && !cast.rolled) return
      if ([...command.wakeHeroes ?? [], ...command.damagedHeroes ?? []].some(actor => !cast.plan.dice || !board.tokens.some(token => token.heroId === actor
        && cast.plan.targets.some(target => target.token === token.id)))) return
      if ([...command.focusLost ?? [], ...command.gripLost ?? []].some(actor => actor !== cast.plan.actor
        && !board.tokens.some(token => token.heroId === actor && cast.plan.targets.some(target => target.token === token.id)))) return
      const spendsAction = cast.plan.upkeep ? !!cast.plan.upkeep.action : !cast.plan.glyph && pending.opposition?.turn?.reaction !== cast.plan.actor
      const effectCast = sleepAreaCast(board, cast, pending.focusedSpells, pending.movement)
      const cleansing = cast.plan.tracksCleanse && castCleanses(cast)
      const cleansed = cleansing ? board.tokens.filter(token => cast.plan.targets.some(target => target.token === token.id)
        && (token.heroId !== undefined ? command.cleansedHeroes?.includes(token.heroId)
          || heroSpellConditionIds(pending.spellHeroConditions, token.heroId).some(condition => cleansing.includes(condition))
          : board.enemies.some(enemy => enemy.id === token.enemyId && enemy.conditions.some(condition => cleansing.includes(condition))))) : []
      if (command.cleansedHeroes?.some(actor => !cleansed.some(token => token.heroId === actor))) return
      const spellProtections = recordSpellProtections(pending.spellProtections, cast.plan.spellId,
        castConditionDuration(board, cast), cleansed.map(token => token.id))
      const tactical = releaseHeroGrips(applyCastToBoard(board, effectCast, spendsAction && cast.plan.swordSorcery !== 'second',
        wardedCombatants(board, pending).enemies, pending.movement), command.gripLost)
      const movement = cast.plan.swordSorcery || cast.plan.upkeep?.action
        ? recordCombatExpenditure(board, pending.movement, cast.plan.actor, 'action', cast.plan.swordSorcery && 'cast') : pending.movement
      const health = tactical.enemies.flatMap(enemy => {
        const before = board.enemies.find(original => original.id === enemy.id)?.hp ?? enemy.hp
        return before !== enemy.hp ? [{ name: enemy.name, round: board.time.round, before, after: enemy.hp }] : []
      })
      let turnBurns = pending.turnBurns
      if (!pending.opposition?.turn) for (const target of cast.plan.targets) {
        const hero = castBurn(cast, target) && board.tokens.find(token => token.id === target.token)?.heroId
        if (hero && burnTurnDue(turnBurns, board.time.round, 'heroes', hero))
          turnBurns = recordBurnTurn(turnBurns, board.time.round, 'heroes', hero)
      }
      if (command.fearImmuneHeroes?.some(actor => !cast.plan.fearSource || !board.tokens.some(token =>
        token.heroId === actor && cast.plan.targets.some(target => target.token === token.id)))) return
      const spellHeroConditions = recordHeroSpellConditions(board, effectCast, pending.spellHeroConditions, command.fearImmuneHeroes)
      const mesmerOrders = recordMesmerOrders(board, applyCreatureProtections(tactical, spellProtections), effectCast,
        spellHeroConditions.filter(effect => !protectedConditions(spellProtections, effect.token).has(effect.condition)), pending.mesmerOrders)
      const objectHolds = recordObjectHolds(board, cast, pending.objectHolds)
      const objectTints = recordObjectTints(board, cast, pending.objectTints)
      const sludge = recordSludge(board, effectCast, pending.movement, pending.sludge)
      if (sludge !== pending.sludge && !pending.opposition?.turn) {
        const coated = applySludgeTerrain(board, movement, sludge)
        for (const actor of board.heroIds) if (burnTurnDue(turnBurns, board.time.round, 'heroes', actor)
          && sludgeBurnDice(board, coated, { type: 'hero', id: actor }).length)
          turnBurns = recordBurnTurn(turnBurns, board.time.round, 'heroes', actor)
      }
      const focusLost = [...command.focusLost ?? [], ...spellHeroConditions.filter(effect => focusBlocked([effect.condition]) && !effect.outsideArea).map(effect => effect.actor)]
      const newForm = cast.plan.form && !cast.plan.upkeep && castAppliesEffect(cast) ? cast.plan.form : undefined
      const polymorph = newForm ? recordPolymorph(board, cast, castConditionDuration(board, cast), pending.polymorph) : pending.polymorph
      const changed = newForm && polymorph?.filter(entry => entry.duration.key === cast.key).map(entry => state.party[entry.actor - 1])
      const continualForms = changed ? (state.continualForms ?? []).filter(entry => !changed.includes(entry.hero)) : state.continualForms
      const retainedForms = newForm?.continual && changed?.[0] ? [...continualForms ?? [], { hero: changed[0], form: newForm }] : continualForms
      const water = applyAquaWater(board, effectCast, movement, pending.aquaPools)
      return { ...state, continualForms: retainedForms, pending: { ...pending, tactical, movement: water.movement, aquaPools: water.pools, polymorph,
        health: health.length ? [...pending.health ?? [], ...health] : pending.health,
        spellCast: undefined, turnBurns, spellProtections, mesmerOrders, spellSpeeds: applyCastSpeed(tactical, effectCast, pending.spellSpeeds),
        frozenWater: freezeWater(board, effectCast, pending.movement, pending.frozenWater), sludge, roundWards: recordRoundWard(board, pending.roundWards, cast),
        roundBlinks: recordRoundBlink(board, pending.roundBlinks, cast), spellHeroConditions: spellHeroConditions.length ? spellHeroConditions : undefined,
        objectHolds: objectHolds.length ? objectHolds : undefined, objectTints: objectTints.length ? objectTints : undefined,
        focusedSpells: dropFocusFor(recordFocus(board, pending.focusedSpells, cast), focusLost), opposition: finishCriticalAction(pending.opposition, cast.plan.actor),
        glyphs: pending.glyphs?.filter(entry => (cast.plan.upkeep || entry.key !== cast.plan.glyph)
          && (!entry.focus || entry.actor !== cast.plan.actor || !castKeepsFocus(cast))),
        attacks: [...pending.attacks ?? [], castSummary(cast, board, tactical)] } }
    }
    case 'focusDrop': {
      if (!pending?.tactical || pending.spellCast || pending.attack) return
      const focused = pending.focusedSpells?.find(focus => focus.key === command.source)
      if (!focused) return
      const spell = focused.plan.spellId
      const name = focused.plan.caster
      const entry = tacticalSpells.get(spell)!
      return { ...state, pending: { ...pending, focusedSpells: pending.focusedSpells?.filter(focus => focus !== focused),
        attacks: [...pending.attacks ?? [], { round: pending.tactical.time.round, text: [
          name + ' · ' + entry.name + ' · Concentração encerrada', name + ' · ' + entry.original + ' · Focus ended',
        ] }] } }
    }
    case 'beastAreaCheck': {
      const board = pending?.tactical
      const { attempt } = command
      const { actor, kind } = attempt.draft
      const action = board && beastAreaAction(board, attempt.draft)
      const hero = state.party[actor - 1]
      const feral = board && pending?.polymorph?.some(form => form.actor === actor && form.feralRound === board.time.round)
      if (!board || !pending || !action || !hero || !isBeastAreaCheck(attempt) || pending.attack || pending.spellCast || pending.recruit
        || pending.dragonSpoils || pending.harvest || pending.opposition?.turn || pending.opposition?.routed || swiftTurnDue(board, pending.opposition)
        || !feral && !canTakeHeroAction(board, pending.opposition, actor) || fugitiveSurrenderReady(state) || shakenInForest(state, hero)
        || mesmerHeroOrder(board, pending.mesmerOrders, actor) || (pending.attacks?.length ?? 0) >= 1000
        || beastRecharge(pending.beastRecharges, gmHeroForm(board, actor), action.weapon)) return
      const conditions = gmFormConditions(heroSpellConditionIds(pending.spellHeroConditions, actor), gmHeroForm(board, actor))
      if (preventsSpellActions(conditions) || kind === 'frost' && conditions.includes('berserk')) return
      const eligible = beastAreaTargets(board, attempt.draft, pending.movement)
      const creatures = eligible.filter(token => token.enemyId !== undefined && (kind === 'gas' || attempt.draft.chosen.includes(token.id)))
      const allies = attempt.saves.map(save => eligible.find(token => token.id === save.token)?.heroId)
      if (creatures.length !== attempt.creatures.length || creatures.some((token, index) => token.id !== attempt.creatures[index])
        || allies.some(id => id === undefined || charmerOf(pending.spellHeroConditions, actor, id))
        || kind === 'frost' && (attempt.draft.chosen.length !== allies.length + creatures.length
          || attempt.saves.some(save => !attempt.draft.chosen.includes(save.token)))) return
      return { ...state, pending: { ...pending, beastArea: attempt, resolution: undefined } }
    }
    case 'beastSaveCritical': {
      const attempt = pending?.beastArea
      if (!pending || !attempt?.chooseSaveCritical || attempt.key !== command.key
        || !attempt.saves.some(save => save.token === command.target && save.d20 === 20)
        || attempt.wards?.some(ward => ward.target === command.target)) return
      const saves = attempt.saves.map(save => save.token === command.target ? { ...save, benefit: command.benefit } : save)
      return { ...state, pending: { ...pending, beastArea: { ...attempt, saves } } }
    }
    case 'beastAreaApply': {
      const board = pending?.tactical
      const attempt = pending?.beastArea
      if (!board || !pending || !attempt || attempt.key !== command.key || (attempt.check?.d20 === 20) !== !!command.critical
        || attempt.wards?.length && attempt.wardCritical !== command.critical
        || attempt.chooseSaveCritical && attempt.saves.some(save => save.d20 === 20 && !save.benefit)) return
      const { actor } = attempt.draft
      const action = beastAreaAction(board, attempt.draft)
      if (!action) return
      const targets = board.tokens.filter(token => attempt.creatures.includes(token.id))
      const losses = beastAreaHeroLosses(board, attempt, command.critical)
      const reactions = losses.filter(hero => hero.react && hero.nextHp > 0).map(hero => hero.actor)
      const fallen = losses.filter(hero => hero.nextHp === 0).map(hero => hero.actor)
      const focusLost = losses.filter(hero => hero.loseFocus || hero.nextHp === 0).map(hero => hero.actor)
      const armor = wardedCombatants(board, pending).enemies
      let tactical = releaseHeroGrips(board, fallen)
      const health = [...pending.health ?? []]
      for (const token of targets) {
        const enemy = board.enemies.find(enemy => enemy.id === token.enemyId)
        if (!enemy) continue
        const damage = Math.min(enemy.hp, beastAreaEnemyDamage(attempt, enemy, (enemy.armor ?? 0) + Number(armor.has(enemy.id)), command.critical, token.id))
        if (!damage) continue
        tactical = changeEnemyHp(tactical, enemy.id, -damage)
        health.push({ name: enemy.name, round: board.time.round, before: enemy.hp, after: enemy.hp - damage })
      }
      const feral = pending.polymorph?.some(form => form.actor === actor && form.feralRound === board.time.round)
      const polymorph = feral ? pending.polymorph?.map(form => form.actor === actor ? { ...form, feralRound: undefined } : form) : pending.polymorph
      const faces = attempt.dice.join(' + ')
      const log = text(action.names[0] + ' · ' + faces + ' · Recarga Cd' + action.recharge,
        action.names[1] + ' · ' + faces + ' · Recharge Cd' + action.recharge)
      return { ...state, pending: { ...pending, beastArea: undefined, tactical: feral ? tactical : toggleGmActed(tactical, 'heroIds', actor),
        opposition: startCriticalActions(board, pending.opposition, reactions),
        health, polymorph, focusedSpells: dropFocusFor(pending.focusedSpells, focusLost),
        beastRecharges: recordBeastRecharge(pending.beastRecharges, board, actor, action.weapon, action.recharge),
        attacks: [...pending.attacks ?? [], { round: board.time.round, text: log }] } }
    }
    case 'endPolymorph': {
      if (pending?.spellCast || pending?.attack || pending?.opposition?.turn) return
      const hero = state.party[command.actor - 1]
      const current = state.continualForms?.find(form => form.hero === hero)
      if (!current || !pending?.tactical && !current.forceOfNature) return
      return { ...state, continualForms: state.continualForms?.filter(form => form !== current), pending: pending && { ...pending,
        tactical: pending.tactical && revertPolymorph(pending.tactical, command.actor, pending.movement),
        polymorph: pending.polymorph?.filter(form => form.actor !== command.actor) } }
    }
    case 'imbuePrepare': {
      const board = pending?.tactical
      const { imbue, move } = command
      const actor = state.party.indexOf(imbue.caster) + 1
      const bearer = state.party.indexOf(imbue.wielder) + 1
      const spell = imbueSpell(imbue.spell)
      const active = activeImbues(state)
      const previous = active.find(entry => entry.caster === imbue.caster && entry.continual)
      const sameWeapon = (entry: WeaponImbue) => entry.wielder === imbue.wielder && entry.weapon === imbue.weapon
      if (!pending || !board || !spell || !isImbueKey(imbue.key) || !isImbueWeapon(imbue.weapon) || board.time.round !== imbue.round
        || !actor || !bearer || command.respectsWalls && !imbueBearerInSight(board, actor, bearer, pending.movement)
        || pending.opposition?.turn || pending.opposition?.routed
        || swiftTurnDue(board, pending.opposition) || pending.spellCast || pending.attack || pending.harvest || pending.dragonSpoils
        || fugitiveSurrenderReady(state) || shakenInForest(state, imbue.caster)
        || imbue.continual && imbue.wielder !== imbue.caster
        || active.some(entry => entry.key === imbue.key || sameWeapon(entry) && (entry.caster !== imbue.caster || entry.spell === imbue.spell))) return
      const conditions = heroSpellConditionIds(pending.spellHeroConditions, actor)
      if (forbidsOtherActions(conditions) || mesmerHeroOrder(board, pending.mesmerOrders, actor) || move && conditions.includes('dazed')) return
      if (move ? !!command.swordSorcery || !imbue.continual || !previous || !sameWeapon(previous) || !canSkipCombatMove(board, pending.movement, actor)
        : !canTakePairedAction(board, pending.movement, pending.opposition, actor, 'cast', command.swordSorcery)) return
      const continual = (state.continualImbues ?? []).filter(entry => !sameWeapon(entry) && (!imbue.continual || entry.caster !== imbue.caster))
      const round = (pending.roundImbues ?? []).filter(entry => entry.round === imbue.round && !sameWeapon(entry))
      const movement = recordCombatExpenditure(board, pending.movement, actor, move ? 'move' : 'action', command.swordSorcery && 'cast')
      return { ...state, continualImbues: imbue.continual ? [...continual, imbue] : continual,
        pending: { ...pending, tactical: move || command.swordSorcery === 'second' ? board : toggleGmActed(board, 'heroIds', actor),
          movement, roundImbues: imbue.continual ? round : [...round, imbue], resolution: undefined } }
    }
    case 'attackCheck': {
      const board = pending?.tactical
      const { attack } = command
      const protectedEnemies = wardedCombatants(board, pending).enemies
      const grapple = attack.plan.grapple
      const freeShove = attack.plan.shove?.crowdControl
      const activeForm = board && gmHeroForm(board, attack.plan.actor)
      const feral = !!attack.plan.naturalDice && !pending?.opposition?.turn
        && pending?.polymorph?.some(form => form.actor === attack.plan.actor && form.feralRound === board?.time.round)
      const offer = pending?.crowdControl?.[0]
      if (!pending || !board || pending.recruit || pending.harvest || pending.dragonSpoils || pending.attack && !freeShove || pending.spellCast
        || !isAttackCheck(attack) || !!attack.plan.naturalDice !== !!(activeForm && !activeForm.ownActions)
        || !feral && !freeShove && !grapple?.hold && !canTakePairedAction(board, pending.movement, pending.opposition, attack.plan.actor, 'attack', attack.plan.swordSorcery)
        || fugitiveSurrenderReady(state)
        || !grapple?.hold && shakenInForest(state, state.party[attack.plan.actor - 1] ?? '')
        || !board.heroIds.includes(attack.plan.actor)
        || !board.enemies.some(enemy => enemy.id === attack.plan.target && enemy.hp > 0 && enemy.armor !== null
          && enemy.armor + Number(protectedEnemies.has(enemy.id)) === attack.plan.armor
          && Boolean(attack.plan.ethereal) === (enemy.profileId === 'mistblood'))
        || (alchemicalThrow(attack.plan.weapon) || attack.plan.respectsWalls) && !attackTargetVisible(board, attack.plan.actor, attack.plan.target, pending.movement)
        || attack.plan.consecrated && (!consecratedWeaponsFor(state, state.party[attack.plan.actor - 1] ?? '').includes(attack.plan.weapon)
          || !undeadTarget(board, attack.plan.target))
        || !!attack.plan.towerBlade !== (!grapple && isTowerBlessedWeapon(attack.plan.weapon) && hasTowerBlessing(state, 'blades'))
        || pending.attacks && pending.attacks.length >= 1000) return
      if (preventsSpellActions(gmFormConditions(heroSpellConditionIds(pending.spellHeroConditions, attack.plan.actor), activeForm))) return
      if (activeForm && !activeForm.ownActions && attack.plan.naturalDice) {
        const natural = beastAttacks(activeForm).find(option => option.weapon === attack.plan.weapon)
        const distance = attackDistance(board, attack.plan.actor, attack.plan.target)
        if (!natural || attack.plan.naturalDice !== natural.count || !!attack.plan.naturalAcid !== natural.acidBurn
          || distance === undefined || natural.range !== null && distance > natural.range
          || beastRecharge(pending.beastRecharges, activeForm, attack.plan.weapon)) return
      }
      if (attack.plan.naturalPackAlly || attack.plan.naturalPounce) {
        const tactics = naturalTactics(board, attack.plan, pending.movement, undefined, !pending.opposition?.turn)
        if (attack.plan.naturalPackAlly && !tactics.packAllies.includes(attack.plan.naturalPackAlly)
          || attack.plan.naturalPounce && !tactics.naturalPounce) return
      }
      if (freeShove && (offer?.actor !== attack.plan.actor || !offer.targets.includes(attack.plan.target) || attack.plan.spendLuck || command.crowdTargets)) return
      if (command.crowdTargets) {
        const eligible = crowdTargets(board, attack.plan.actor, pending.movement, attack.plan.bully?.token)
        if (!defenseWeaponCheck(attack.plan) || !isCrowdTargets(command.crowdTargets) || command.crowdTargets.some(target => !eligible.includes(target))) return
      }
      if (attack.plan.shove) {
        const { actor, target, shove } = attack.plan
        const pair = shoveTarget(board, actor, target)
        if (!pair || !heroShoveChoices(board, pair, shove, pending.movement, !pending.opposition?.turn).length
          || forbidsOtherActions(heroSpellConditionIds(pending.spellHeroConditions, actor))
          || mesmerHeroOrder(board, pending.mesmerOrders, actor)) return
      }
      const bully = attack.plan.bully
      if (bully) {
        const captive = validBullyGrip(board, attack.plan.actor, bully.token, pending.movement)
        const target = board.enemies.find(enemy => enemy.id === attack.plan.target)!
        if (!captive || captive.id === target.id || !attack.plan.close
          || (attackDistance(board, attack.plan.actor, target.id) ?? Infinity) > feetPerSquare || bully.armor !== (captive.armor ?? 0) + Number(protectedEnemies.has(captive.id))
          || bully.relation !== bullyDamageRelation(captive) || attack.plan.relation !== bullyDamageRelation(target)
          || attack.plan.fisticuffs?.grip) return
      }
      const fists = attack.plan.fisticuffs
      if (fists && (Boolean(fists.opening) !== Boolean(pending.opposition?.turn?.swift)
        || fists.steps !== fisticuffsSteps(pending.attacks ?? [], attack.plan.actor, board.time.round, !!fists.opening))) return
      if (grapple) {
        const source = linkedToken(board, { id: attack.plan.actor, type: 'hero' })
        const target = linkedToken(board, { id: attack.plan.target, type: 'creature' })
        if (!source || !target || !heroGripInReach(board, source, target, grapple, pending.movement)) return
        if (grapple.hold) {
          const enemy = board.enemies.find(enemy => enemy.id === attack.plan.target)!
          const grip = liveCreatureGrip(board, source, pending.movement)
          const turn = pending.opposition?.turn
          if (!grip || grip.kind !== 'hero-grapple' || target.id !== grip.target || grip.weapon !== grapple.weapon || grip.skill !== grapple.skill
            || !activeEnemy(enemy) || enemy.conditions.includes('berserk') || board.acted?.enemyIds.includes(enemy.id) || attack.plan.swordSorcery
            || pending.opposition?.routed || (turn ? !!turn.incoming || !!turn.reaction || turn.swift && !swiftEnemy(enemy)
              : enemy.kind !== 'npc' || swiftTurnDue(board, pending.opposition))
            || mesmerOrderFor(board, pending.mesmerOrders, target)) return
        }
      }
      const release = attack.plan.imbue?.release
      if (release?.fearSource !== undefined) {
        const owner = activeImbues(state).find(imbue => imbue.key === attack.plan.imbue?.source)
        const actor = owner ? state.party.indexOf(owner.caster) + 1 : 0
        if (!actor || !fearSources(board, actor, pending.movement,
          new Set(pending.spellHeroConditions?.filter(effect => effect.condition === 'invisible' && !effect.outsideArea).map(effect => effect.actor)),
          heroSpellConditionIds(pending.spellHeroConditions, actor).includes('blinded'))
          .some(token => token.id === release.fearSource && token.enemyId !== attack.plan.target)) return
      }
      const magic = attack.plan.imbue
      if (magic) {
        const source = activeImbues(state).find(entry => entry.key === magic.source)
        if (!source || source.spell !== magic.spell || source.weapon !== attack.plan.weapon
          || source.wielder !== state.party[attack.plan.actor - 1] || magic.converted && (!source.continual || source.caster !== source.wielder)
          || magic.release?.surge && usedArcaneSurge(state, source.caster)) return
      }
      if (freeShove) return { ...state, pending: { ...pending, attack, crowdResume: pending.attack, resolution: undefined } }
      const crowdControl: CrowdControlOffer[] | undefined = command.crowdTargets && [{ actor: attack.plan.actor, source: 'weapon', targets: command.crowdTargets }]
      return { ...state, pending: { ...pending, attack, crowdControl, resolution: undefined } }
    }
    case 'crowdSkip': {
      if (!pending || pending.crowdControl?.[0]?.actor !== command.actor || pending.attack?.plan.shove?.crowdControl) return
      return { ...state, pending: { ...pending, crowdControl: pending.crowdControl.length > 1 ? pending.crowdControl.slice(1) : undefined } }
    }
    case 'attackReroll': {
      const attack = pending?.attack
      const reserved = attack?.plan.shove?.crowdControl ? Number(pending?.crowdResume?.plan.spendLuck || pending?.opposition?.turn?.incoming?.roll?.usedLuck || false) : 0
      if (!pending || !attack || attack.key !== command.key || attack.damage || attack.fists || attack.d20.length >= 20
        || !Number.isInteger(command.face) || command.face < 1 || command.face > 20 || luckSpent(attack) >= attack.plan.luck - reserved) return
      return { ...state, pending: { ...pending, attack: { ...attack, d20: [...attack.d20, command.face], rerolls: (attack.rerolls ?? 0) + 1 } } }
    }
    case 'fisticuffsDie': {
      const attack = pending?.attack
      if (!pending || !attack || attack.key !== command.key || !validFisticuffsDie(attack, command.faces, command.benefit)) return
      const fists = { benefit: attack.fists?.benefit ?? command.benefit, dice: [...attack.fists?.dice ?? [], { faces: command.faces }] }
      return { ...state, pending: { ...pending, attack: { ...attack, fists } } }
    }
    case 'fisticuffsChoice': {
      const attack = pending?.attack
      const board = pending?.tactical
      const fists = attack?.fists
      const die = fists?.dice.at(-1)
      if (!pending || !board || !attack || attack.key !== command.key || !fists || !die || die.choice || attack.damage
        || !fisticuffsChoices(board, attack, pending.movement).some(choice => sameFisticuffsChoice(choice, command.choice))) return
      const next = { ...attack, fists: { ...fists, dice: [...fists.dice.slice(0, -1), { ...die, choice: command.choice }] } }
      if (Boolean(command.damage) !== (fists.dice.length === damageCount(attack))
        || command.damage && !validAttackDamage(next, command.damage)) return
      return { ...state, pending: { ...pending, attack: { ...next, damage: command.damage } } }
    }
    case 'attackDamage': {
      const attack = pending?.attack
      if (!pending || !attack || attack.key !== command.key || attack.damage || usesFisticuffs(attack) || !validAttackDamage(attack, command.damage)) return
      return { ...state, pending: { ...pending, attack: { ...attack, damage: command.damage } } }
    }
    case 'attackApply': {
      const attack = pending?.attack
      const board = pending?.tactical
      if (!pending || !attack || !board || attack.key !== command.key) return
      if (attack.plan.shove) {
        const { actor, target, shove } = attack.plan
        const hit = attackHits(attack)
        const pair = shoveTarget(board, actor, target)
        const choice = command.shove
        if (!pair || !!choice !== hit || command.zombie || command.relentless || command.captiveRelentless
          || choice && !heroShoveChoices(board, pair, shove, pending.movement, !pending.opposition?.turn).some(candidate => sameShoveChoice(candidate, choice))) return
        const shoved = choice ? applyShove(board, pair.marker, target, choice, shove.forceUnrelenting) : board
        const crowdPushes = choice && shove.pushAhead && !pending.opposition?.turn
          ? recordCrowdPush(pending.crowdPushes, board, actor, target) : pending.crowdPushes
        if (shove.crowdControl) {
          const current = pending.crowdControl?.[0]
          if (!current || current.actor !== actor) return
          const opposition = pending.opposition
          const turn = opposition?.turn
          const incoming = turn?.incoming
          const luck = attackNextLuck(attack)
          const resume = pending.crowdResume
          const resumed = resume && { ...resume, plan: { ...resume.plan, luck } }
          const interrupted = current.source === 'approach' && choice && incoming?.enemy === target && !incoming.roll
          const revised = turn && incoming?.roll && current.source === 'guard' && incoming.hero === actor
            ? { ...turn, incoming: { ...incoming, roll: { ...incoming.roll, luck } } }
            : turn && interrupted ? { ...turn, incoming: undefined, positioned: [...new Set([...turn.positioned ?? [], target])] } : turn
          const webs = interrupted && incoming?.strike.special === 'web'
            ? opposition?.webs?.filter(web => web.enemy !== target || web.lastCheck !== board.time.round) : opposition?.webs
          const next = opposition && (revised !== turn || webs !== opposition.webs) ? { ...opposition, turn: revised, webs } : opposition
          const offers = pending.crowdControl!.slice(1)
          return { ...state, pending: { ...pending, tactical: shoved, attack: resumed, crowdResume: undefined, crowdPushes,
            crowdControl: offers.length ? offers : undefined, opposition: next,
            attacks: [...pending.attacks ?? [], attackSummary(attack, board, undefined, false, choice)] } }
        }
        const reaction = pending.opposition?.turn?.reaction === actor
        const marked = reaction ? shoved : toggleGmActed(shoved, 'heroIds', actor)
        const movement = reaction ? pending.movement : recordCombatExpenditure(board, pending.movement, actor, 'action')
        return { ...state, pending: { ...pending, tactical: marked, movement, attack: undefined, crowdPushes,
          opposition: finishCriticalAction(pending.opposition, actor),
          attacks: [...pending.attacks ?? [], attackSummary(attack, board, undefined, false, choice)] } }
      }
      if (command.shove || !attack.plan.grapple && attackHits(attack) && !attack.damage) return
      const enemy = board.enemies.find(enemy => enemy.id === attack.plan.target)!
      if (attack.plan.grapple?.hold) {
        const source = linkedToken(board, { id: attack.plan.actor, type: 'hero' })
        const marker = linkedToken(board, { id: enemy.id, type: 'creature' })
        if (!source || !marker || !activeEnemy(enemy) || liveCreatureGrip(board, source, pending.movement)?.target !== marker.id) return
        const resolved = resolveHeroGrappleContest(board, pending.movement, enemy, marker, source, attackHits(attack), !!pending.opposition?.turn, pending.spellSpeeds)
        return { ...state, pending: { ...pending, tactical: resolved.board, movement: resolved.movement, attack: undefined,
          attacks: [...pending.attacks ?? [], attackSummary(attack, board)] } }
      }
      const nativeTrolls = usesNativeTrollCombat(state)
      const flask = alchemicalThrow(attack.plan.weapon)
      const mesmer = !pending.opposition?.turn && mesmerHeroOrder(board, pending.mesmerOrders, attack.plan.actor)
      const feral = !!attack.plan.naturalDice && !pending.opposition?.turn
        && pending.polymorph?.some(form => form.actor === attack.plan.actor && form.feralRound === board.time.round)
      const spendsAction = !feral && (command.acted || !!attack.plan.grapple || !!attack.plan.bully || !!attack.plan.naturalDice || !!flask || !!mesmer)
        && pending.opposition?.turn?.reaction !== attack.plan.actor
      if (attack.plan.swordSorcery === 'second' && !spendsAction) return
      const imbue = attack.plan.imbue?.release && activeImbues(state).find(entry => entry.key === attack.plan.imbue?.source)
      const caster = imbue ? state.party.indexOf(imbue.caster) + 1 : attack.plan.actor
      const damaged = applyAttackToBoard(board, attack, spendsAction && attack.plan.swordSorcery !== 'second', command.zombie, nativeTrolls, caster)
      const dice = command.relentless
      if (dice && (!dice.length || dice.length !== relentlessDice(board, damaged, pending.opposition, enemy.id, state.minute)
        || dice.some(face => !Number.isInteger(face) || face < 1 || face > 4))) return
      const survived = dice && recordRelentless(damaged, pending.opposition, enemy.id, state.minute, dice)
      const captive = bullyAttackOnCaptive(board, attack)
      const captiveDice = command.captiveRelentless
      if (captiveDice && (!captive || !captiveDice.length || captiveDice.length !== relentlessDice(board, damaged, pending.opposition, captive.plan.target, state.minute)
        || captiveDice.some(face => !Number.isInteger(face) || face < 1 || face > 4))) return
      const afterTarget = survived?.board ?? damaged
      const captiveSurvived = captive && captiveDice && recordRelentless(afterTarget, survived?.opposition ?? pending.opposition, captive.plan.target, state.minute, captiveDice)
      const tactical = applyFisticuffs(captiveSurvived?.board ?? afterTarget, attack, pending.movement)
      const after = tactical.enemies.find(entry => entry.id === enemy.id)!.hp
      const release = attack.plan.imbue?.release
      const cleansing = release?.tracksCleanse && cleansedConditions(attack.plan.imbue!.spell)
      const cleansed = cleansing && after > 0 && attackHits(attack) && !fortifiedBlocks(board, attack)
        && enemy.conditions.some(condition => cleansing.includes(condition)) && linkedToken(board, { id: enemy.id, type: 'creature' })
      const spellProtections = cleansed ? recordSpellProtections(pending.spellProtections, attack.plan.imbue!.spell,
        { key: attack.key, round: board.time.round }, [cleansed.id]) : pending.spellProtections
      const blinkTarget = attack.plan.imbue?.release?.tracksBlink && after > 0 && attackHits(attack)
        && linkedToken(board, { id: enemy.id, type: 'creature' })
      const healthChanges = board.enemies.flatMap(original => {
        const hp = tactical.enemies.find(entry => entry.id === original.id)?.hp ?? original.hp
        return hp === original.hp ? [] : [{ name: original.name, round: board.time.round, before: original.hp, after: hp }]
      })
      const health = healthChanges.length ? [...pending.health ?? [], ...healthChanges] : pending.health
      const movement = mesmer ? spendMesmerTurn(tactical, pending.movement, board.tokens.find(token => token.id === mesmer.token)!).movement
        : spendsAction && (flask || attack.plan.grapple || attack.plan.bully || attack.plan.swordSorcery)
          ? recordCombatExpenditure(board, pending.movement, attack.plan.actor, 'action', attack.plan.swordSorcery && 'attack') : pending.movement
      const polymorph = feral ? pending.polymorph?.map(form => form.actor === attack.plan.actor ? { ...form, feralRound: undefined } : form) : pending.polymorph
      const form = attack.plan.naturalDice && gmHeroForm(board, attack.plan.actor)
      const recharge = form && beastAttacks(form).find(option => option.weapon === attack.plan.weapon)?.recharge
      return { ...state, pending: { ...pending, tactical, health, attack: undefined, spellProtections, movement, polymorph,
        beastRecharges: recharge ? recordBeastRecharge(pending.beastRecharges, board, attack.plan.actor, attack.plan.weapon, recharge) : pending.beastRecharges,
        mesmerOrders: mesmer ? pending.mesmerOrders?.filter(order => order !== mesmer) : pending.mesmerOrders,
        spellSpeeds: applyImbueSpeed(tactical, attack, pending.spellSpeeds),
        roundWards: attack.plan.imbue?.release?.tracksWard && after > 0 && attackHits(attack)
          ? addRoundWards(board.time.round, pending.roundWards, [{ enemyId: enemy.id }], { key: attack.key, actor: caster }) : pending.roundWards,
        roundBlinks: blinkTarget ? addRoundBlinks(board.time.round, pending.roundBlinks, [blinkTarget.id]) : pending.roundBlinks,
        roundImbues: imbue ? pending.roundImbues?.filter(entry => entry.key !== imbue.key) : pending.roundImbues,
        opposition: finishCriticalAction(captiveSurvived?.opposition ?? survived?.opposition ?? pending.opposition, attack.plan.actor),
        attacks: [...(pending.attacks ?? []), { ...attackSummary(attack, board, command.zombie, nativeTrolls),
          arcaneSurge: imbue && attack.plan.imbue?.release?.surge ? imbue.caster : undefined }],
      } }
    }
    case 'encounterRoll':
      if (!pending || !prompt(state)?.encounter || pending[command.check]
        || command.faces.length !== (command.check === 'distance' ? 1 : 2)
        || command.faces.some(face => !Number.isInteger(face) || face < 1 || face > 6)) return
      return { ...state, pending: { ...pending, [command.check]: command.faces } }
    case 'mistSpoils': {
      if (!pending || pending.mistSpoils || !command.faces.length || command.faces.length !== fallenMistbloods(state)
        || command.faces.some(face => !Number.isInteger(face) || face < 1 || face > 6)) return
      return { ...state, pending: { ...pending, mistSpoils: command.faces } }
    }
    case 'mistLoot': {
      if (!pending?.mistSpoils || !fallenMistbloods(state) || command.hero !== undefined && !state.party.includes(command.hero)) return
      return { ...state, pending: { ...pending, mistLoot: { hero: command.hero } } }
    }
    case 'dragonSpoils':
      if (pending?.id !== 'dragonBattle' || pending.dragonSpoils || pending.resolution?.ending !== 'victory'
        || !dragonsDefeated(pending) || command.draws.length !== fallenDragons(pending)) return
      return { ...state, pending: { ...pending, dragonSpoils: command.draws, dragonSpoilsPack: command.pack } }
    case 'dragonLoot':
      if (pending?.id !== 'dragonBattle' || !pending.dragonSpoils || pending.resolution?.ending !== 'victory'
        || command.hero !== undefined && !state.party.includes(command.hero)) return
      return { ...state, pending: { ...pending, dragonLoot: { hero: command.hero } } }
    case 'recruitSearch': {
      if (!pending || pending.recruit || command.draw.id === baraldakId || !hasRoomForRecruit(state) || pending.id !== 'recruit' && !willingContact(state) && dayNpcOutcome(state) !== 'invite'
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
      const named = 'kind' in offer
      if (accepted && named && (!command.captainAncestry || isFeyAncestry(command.captainAncestry)
        || state.iceguards?.includes(state.party[0]!))) return
      const roadside = hasDayEncounter(pending)
      const time = !named && (pending.id === 'contact' || roadside) ? sceneMinutes : 0
      const minute = state.minute + time
      const name = recruitName(offer)
      const detail = offer.silver && accepted ? text(name + ' · ' + offer.silver + ' pratas', name + ' · ' + offer.silver + ' silver') : text(name, name)
      return { ...state, minute, pending: undefined, party: accepted ? [...state.party, command.hero] : state.party,
        ...(named && { baraldakOutcome: accepted ? 'joined' as const : 'left' as const }),
        ...(roadside && { travelCheck: undefined, eventDue: false, missions: clearStrongholdWatch(state, activeMission(state)) }),
        journal: [...state.journal, { at: minute, session: state.session, elapsed: time, place: currentLocation(state)?.name,
          id: pending.id, title: accepted ? text('Integrante entrou na companhia', 'New company member') : text('Proposta de companhia recusada', 'Recruit declined'),
          detail, recruit: offer, faces: pending.id === 'contact' ? pending.faces : undefined, npc: pending.npc,
          ...(named && { wilderness: { number: 18, page: icemarkWildernessByNumber(18)!.page } }),
          ...wildernessFollowupJournal(state),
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
        || quantity === undefined || !Number.isInteger(quantity) || quantity <= 0 || quantity > harvestYield(huntGame(pending)!, kind, pending.gatheringBonus)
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
    case 'miningCheck': {
      const { assistants, roll } = command
      if (pending?.id !== 'mine' || pending.check || roll.kind !== 'mining' || !isCheckRoll(roll)
        || !state.party.includes(roll.actor!) || new Set(assistants).size !== assistants.length
        || assistants.some(hero => hero === roll.actor || !state.party.includes(hero))) return
      return { ...state, pending: { ...pending, check: roll, mining: { assistants } } }
    }
    case 'miningReview': {
      const result = miningOutcome(state)
      const { key, dust, survive, leaveFind } = command
      if (!pending?.mining || !result || pending.mining.review || state.journal.some(entry => entry.effectKey === key)
        || (survive && !result.damage)
        || (leaveFind && (!result.ore || dust !== undefined))
        || (dust !== undefined && (!result.ore || !Number.isInteger(dust) || !dustAt(pending.faces)[dust]))) return
      return { ...state, pending: { ...pending, mining: { ...pending.mining, review: { key, dust, survive, leaveFind } } } }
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
      const dustOptions = pending.target === 'herbs' && (pending.gatheringBonus || forageMissionAt(state)?.kind === 'ale') ? dustAt(pending.faces) : []
      const dust = dustOptions.length ? command.dust ?? 0 : undefined
      if (command.dust !== undefined && (!Number.isInteger(command.dust) || command.dust < 0 || command.dust >= dustOptions.length)) return
      const quantity = command.face * (check.d20 === 20 ? 2 : 1) * (pending.target === 'materials' ? 5 : 1) * (pending.gatheringBonus ? 2 : 1)
      return { ...state, pending: { ...pending, harvest: { key: command.key, hero: check.actor,
        kind: pending.target === 'rations' ? 'rations' : 'materials', quantity, face: command.face, dust } } }
    }
    case 'weatherRolls': {
      if (!canAdvanceWeather(state) || !command.faces.length || pending?.id === 'countdown' && pending.face !== undefined && pending.face !== command.faces[0]) return
      const next = { ...state, pending: pending?.id === 'countdown' ? undefined : pending, journal: [...state.journal] }
      for (const face of command.faces) {
        const roll = applyWeatherRoll(next, face)
        if (!roll) return
        next.weather = roll.weather
        next.journal.push({ at: roll.effect.next, session: state.session, place: locationFor(state, roll.effect.origin)?.name,
          id: 'countdown', title: roll.effect.mist ? icemarkMistName : procedures.countdown.label, face, countdown: roll.effect.sides, detail: roll.detail })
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
      if (roll.actor && pending.mining?.save) {
        result = { mining: { ...pending.mining, save: rerolledCheck(pending.mining.save) } }
      } else if (roll.actor && pending.wood?.saves) {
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
      if (pending?.hungryMire) return
      if (pending?.animalRescue) {
        const trap = pending.animalRescue
        const actor = !trap.handling && (trap.taming ?? (!trap.strength ? trap.freeing : undefined))
        if (!actor || pending.check || pending.hazard || roll.kind !== 'wildernessSkill' || !isCheckRoll(roll)
          || roll.actor !== actor.actor || roll.difficulty !== actor.difficulty) return
        return { ...state, pending: { ...pending, check: roll } }
      }
      if (pending?.wildernessConflict && (roll.kind === 'wildernessSkill' || roll.kind === 'wildernessReflex')) {
        const conflict = pending.wildernessConflict
        const test = wildernessConflictPlan(state)
        const actor = conflict.actors[conflict.checks.length]
        if (!test || !actor || pending.check || !isCheckRoll(roll) ||
          roll.actor !== actor.id || roll.difficulty !== actor.difficulty ||
          (roll.kind === 'wildernessReflex') !== (test.attribute === 'reflex')) return
        return { ...state, pending: { ...pending, check: roll } }
      }
      if (roll.kind === 'wildernessReflex') return
      if (roll.kind === 'miningReflex' || roll.kind === 'miningWill') {
        if (pending?.id !== 'mine' || !pending.mining || pending.mining.save || miningDice(state)
          || roll.kind !== miningSaveKind(pending.face) || roll.actor !== pending.check?.actor || !isCheckRoll(roll)) return
        return { ...state, pending: { ...pending, mining: { ...pending.mining, save: roll } } }
      }
      if (roll.kind === 'mining' || pending?.id === 'mine' && roll.kind !== 'surprise') return
      if (pending && wildernessResult(state)?.number === 109 && !pending.wolfMenaceKey) {
        if (localWolfMenace(state) || pending.check || roll.kind !== 'wildernessSkill' || !isCheckRoll(roll)
          || !roll.actor || !state.party.includes(roll.actor)) return
        return { ...state, pending: { ...pending, check: roll } }
      }
      if (roll.kind === 'wildernessSkill' || roll.kind === 'wildernessWill') {
        const draw = pending?.wildernessSupply
        const spec = wildernessSupplySpec(state)
        const actor = draw?.actors[draw.checks.length]
        if (!pending || !actor || pending.check || !spec?.check || spec.taste && tastedSupplyFace(spec, draw) !== 6 || !isCheckRoll(roll) ||
          roll.actor !== actor.id || roll.difficulty !== actor.difficulty ||
          (roll.kind === 'wildernessWill') !== (spec.check.attribute === 'will')) return
        return { ...state, pending: { ...pending, check: roll } }
      }
      if (roll.kind === 'npcInfluence') {
        const npc = dayNpc(state)
        if (!pending || pending.check || !npc || !isCheckRoll(roll) || !roll.actor || !state.party.includes(roll.actor)) return
        return { ...state, pending: { ...pending, check: roll } }
      }
      if (roll.kind === 'surprise') {
        const review = pending?.surprise
        const actor = review?.actors[review.rolls.length]
        if (!pending || pending.check || pending.tactical || !actor || !isCheckRoll(roll)
          || roll.actor !== actor.id || roll.difficulty !== actor.difficulty) return
        return { ...state, pending: { ...pending, check: roll } }
      }
      if (roll.kind === 'challenge') {
        const challenge = prompt(state)?.challenge
        if (!pending || pending.check || !challenge || !roll.skill || !roll.actor || !state.party.includes(roll.actor)
          || !procedureOutcome(state, pending) || !isCheckRoll(roll) || !challengeApproach(challenge, roll.skill, roll.spell)
          || roll.spell && !validChallengeCast(challenge, roll.spell, roll.challengeCast)) return
        return { ...state, pending: { ...pending, check: roll, resolution: undefined } }
      }
      if (pending?.id === 'settlementEvent' || roll.kind === 'settlementSearch' || roll.kind === 'settlementInfluence') {
        const id = settlementEventAt(state)?.id
        if (pending?.id !== 'settlementEvent' || pending.check
          || (id === 'child' ? roll.kind !== 'settlementSearch' : id !== 'crowd' || roll.kind !== 'settlementInfluence')
          || !isCheckRoll(roll) || !roll.actor || !state.party.includes(roll.actor)) return
        return { ...state, pending: { ...pending, check: roll } }
      }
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
        if (helpers && (!usesForagingSickle(state) || helpers.length === 0 || !roll.automatic && roll.adjustment <= 0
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
        || roll.kind === 'ulrokTracks' && !roll.automatic && roll.adjustment > (hasTowerBlessing(state, 'pathfinder') ? 0 : -1))) return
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
      if (pending.settlementSkirmish) {
        if (pending.settlementSkirmish.cause === 'siege' && pending.face !== undefined) return
        const { ending, outcome, retreatTo } = command.resolution
        if (!pending.tactical || !ending || !['victory', 'escape', 'defeat'].includes(ending)
          || outcome !== encounterEndings[ending].outcome || retreatTo || ending === 'victory' && !settlementSkirmishVictory(state)) return
      }
      if (treantCampBattle(state) || hasDayEncounter(pending) || hasNightEncounter(pending) || hasMistBattle(state) || hasTerritorialEncounter(pending) || pending.wildernessConflict) {
        const ending = command.resolution.ending
        if (!pending.tactical || !ending || !['victory', 'escape', 'defeat'].includes(ending)
          || isUlrokTrial(state) && (!pending.trialChampion || ending === 'escape' || (ending === 'victory') !== ulrokTrialWon(state))
          || ending === 'victory' && !travelEncounterVictory(state)
          || treantCampBattle(state) && ending !== 'victory' && travelEncounterVictory(state)) return
      }
      if (pending.id === 'event' && pending.target === undefined && ulrokReturnHindered(state)) {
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
        || command.resolution.ending === 'victory' && (pending.tactical.enemies.filter(isCombatant).length !== 1 || pending.tactical.enemies.some(enemy => isCombatant(enemy) && enemy.hp > 0)))) return
      if (pending.id === 'dragonBattle' && (!pending.tactical || !command.resolution.ending
        || !['victory', 'defeat', 'escape'].includes(command.resolution.ending)
        || command.resolution.ending === 'victory' && !dragonsDefeated(pending)
        || command.resolution.ending !== 'victory' && (!!pending.dragonSpoils || fallenDragons(pending) === pending.dragonCount))) return
      if (pending.tactical && (!command.resolution.ending || pending.opposition?.turn?.incoming && command.resolution.ending === 'victory')) return
      const { result, outcome, ending, retreatTo } = command.resolution
      if ((pending.id === 'woodcut' || pending.id === 'mine') &&
        (pending.face !== 1 || !pending.tactical || !ending || ending === 'alternative')) return
      if (retreatTo !== undefined && (ending !== 'escape' || !pending.tactical
        || !retreatDestinations(state, pending.id).some(place => place.id === retreatTo))) return
      if (pending.geographicRetreat && ending === 'escape' && !retreatTo) return
      if (isBanditChallenge(state) && ending === 'escape' && (!retreatTo || travelEncounterVictory(state) || !banditRetreatReady(state))) return
      if (pending.check?.kind === 'challenge' && result === undefined) return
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
        || review.lodging && (pending.id !== 'rest' || !atLodging(state) && !settlementHospitality(state))
        || review.inn && (!review.lodging || review.inn.service !== 'meal' && review.inn.service !== 'room'
          || !review.effects.some(effect => effect.hero === review.inn!.payer && effect.result !== 'fallen')
          || review.inn.total !== innTotal(state, review.effects, review.inn.service))
        || review.effects.length !== state.party.length || review.effects.some(({ hero, result, food, fatigue, rationFrom }, i) =>
          state.party[i] !== hero || rationFrom !== undefined && (food !== 'ration' || rationFrom === hero || !state.party.includes(rationFrom)) || (result === 'fallen' ? food !== undefined || fatigue !== 0
            : pending.id === 'tunnelTravel' ? result !== 'travel' || food !== undefined || fatigue < Math.min(0, tunnelFatigue(state)) || fatigue > 1 + Math.max(0, tunnelFatigue(state))
            : pending.id === 'travel' ? result !== 'travel' || food !== undefined || fatigue < 0 || fatigue > 1
            : result === 'travel' || Boolean(food) !== (result !== 'hungry') || (food === 'lodging') !== Boolean(review.lodging)
              || (food === 'tower') !== (!review.lodging && towerFeedsCamp(state, hero))
              || Boolean(food) && (result === 'vigil') !== failedDungeonCamp(pending)
              || (result === 'fatigue' ? fatigue > 0 : fatigue !== 0 && !(pending.id === 'tunnelCamp' && fatigue === 1 && tunnelFatigue(state) > 0
                && (result === 'hungry' || result === 'vigil')))))) return
      return { ...state, pending: { ...pending, journeyReview: review } }
    }
    case 'confirm': {
      const plan = preview(state, command.sessionXp)
      if (!pending || !plan || requiresJourneyReview(pending) && !pending.journeyReview) return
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
        const dragon = pending.id === 'dragonBattle' && pending.resolution?.ending === 'victory'
          && pending.dragonSpoils?.some(draw => draw.face === 4 || draw.face === 5) ? dragonBattleAt(state) : undefined
        if ((!reward && !dragon) || state.missions.some(mission => mission.rewardId === command.rewardId
          || mission.kind === 'dragon' && mission.loot?.some(wave => wave.rewardId === command.rewardId))) return
        plan.state.missions = plan.state.missions.map(mission => {
          if (mission.id === reward?.id) return { ...mission, rewardId: command.rewardId,
            rewardParty: reward.rewardParty ?? [...state.party], rewardPlace: reward.rewardPlace ?? currentLocation(state)?.name }
          if (mission.id === dragon?.id && mission.kind === 'dragon' && mission.loot) {
            return { ...mission, loot: mission.loot.map((wave, index, waves) =>
              index === waves.length - 1 ? { ...wave, rewardId: command.rewardId } : wave) }
          }
          return mission
        })
      }
      const minute = state.minute + plan.minutes
      const { result, outcome, ending, note } = pending.resolution ?? {}
      const encounterRolls = pending.distance || pending.reaction ? { distance: pending.distance, reaction: pending.reaction } : undefined
      const board = pending.tactical
      const tactical = board ? { rounds: board.time.round, health: pending.health, attacks: pending.attacks, opposition: pending.opposition?.log,
        enemies: board.enemies.map(({ name, hp, maxHp }) => ({ name, hp, maxHp })) } : undefined
      const followup = (plan.state.pending?.recruit && 'kind' in plan.state.pending.recruit)
        || pending.id === 'xry' || plan.state.pending?.id === 'rest' && wildernessResult(state)?.number === 80
        || pending.hazard && (plan.state.pending?.silentHut?.trapCleared || plan.state.pending?.merchantChest?.biteResolved || plan.state.pending !== pending && plan.state.pending?.hungryMire)
        || pending.id === 'missingInquiry' && plan.state.pending?.id === 'missingReport'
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
      const wilderness = wildernessResult(state)
      const robbery = ending === 'victory' ? chamberRobbery(state, pending) : undefined
      const cityBattleReward = settlementBattleReward(pending)
      const silverReward = cityBattleReward ?? (pending.roomSearch?.review?.splitSilver ? pending.roomSearch.quantity : undefined)
      const tunnelPlace = isTunnelProcedure(pending.id) ? text('Túneis de Icemark', 'Tunnels of Icemark') : undefined
      const animalCompanions = ending && pending.tactical ? plan.state.animalCompanions?.map(animal => {
        const combatant = pending.tactical!.enemies.find(enemy => enemy.kind === 'npc' && enemy.namedId === animal.namedId)
        return combatant ? { ...animal, hp: combatant.hp } : animal
      }) : plan.state.animalCompanions
      const krakuul = ending && pending.tactical?.enemies.find(enemy => enemy.kind === 'npc' && enemy.namedId === krakuulId)
      return { ...plan.state, minute, pending: followup, journey, patrons, animalCompanions, krakuulHp: krakuul ? krakuul.hp : plan.state.krakuulHp, journal: [...state.journal, {
        at: minute, session: state.session, elapsed: plan.minutes, title: prompt(state)!.title, id: pending.id, detail: plan.report ?? plan.detail, reminder: plan.reminder,
        place: tunnelPlace ?? (pending.id === 'event' || pending.resolution?.retreatTo ? currentLocation(state) : currentLocation(plan.state))?.name,
        face: pending.face ?? (pending.id === 'forage' ? pending.harvest?.face : undefined), faces: pending.settlementRolls ?? pending.faces, chamberRolls: pending.chamberRolls, mawRolls: pending.mawRolls, survey: pending.survey,
        redSearch: pending.redSearch, forageAssistants: pending.forageAssistants, wanderFace: pending.wanderFace,
        wilderness: wilderness && { number: wilderness.number, page: wilderness.page }, wildernessChecks: pending.bloodTrail?.medicine
          ? [pending.bloodTrail.medicine] : pending.wildernessConflict?.checks ?? (pending.animalRescue &&
          [pending.animalRescue.strength, pending.animalRescue.handling].filter((roll): roll is CheckRoll => !!roll)),
        ...((wilderness?.number === 73 || wilderness?.number === 48 && pending.hazard) && { supplyChecks: pending.wildernessSupply?.checks }),
        ...(pending.hazard?.directHit && { wildernessSearch: pending.wildernessSupply?.searchRoll }),
        silentHut: pending.silentHut?.face,
        mireDraw: pending.hungryMire && { victim: pending.hungryMire.victim, face: pending.hungryMire.face, sides: pending.hungryMire.sides },
        ...(pending.hungryMire?.helpers && { supplyAssistants: pending.hungryMire.helpers }),
        animalNameRoll: pending.animalRescue?.nameRoll,
        merchantChest: pending.merchantChest?.face === undefined ? undefined : { opening: pending.merchantChest.face,
          silver: pending.merchantChest.face === 6 ? undefined : pending.merchantChest.loot,
          potion: pending.merchantChest.face === 6 ? pending.merchantChest.loot : undefined },
        packLoss: pending.packLoss,
        wildernessRisk: pending.beggarRisk ?? pending.bloodTrail?.face ?? pending.wildernessConflict?.risk, wildernessRewards: pending.wildernessConflict?.rewards,
        ...(pending.wildernessConflict?.search !== undefined && { wildernessSearch: pending.wildernessConflict.search }),
        ...(pending.hollowTree && { wildernessSearch: pending.hollowTree.face,
          wildernessRewards: pending.hollowTree.silver === undefined ? undefined : [pending.hollowTree.silver] }),
        ...wildernessFollowupJournal(state),
        night: hasNightEncounter(pending) ? true : undefined, territory: hasTerritorialEncounter(pending) ? true : undefined, mistSpoils: pending.mistSpoils, npc: pending.npc,
        mining: pending.mining && { assistants: pending.mining.assistants, extra: pending.mining.extra, save: pending.mining.save },
        wood: pending.wood && { yield: pending.wood.yield, damage: pending.wood.damage, saves: pending.wood.saves, assistants: pending.wood.assistants },
        expeditionRolls: pending.expeditionRolls, warband: pending.warband, breather: pending.breatherReview?.effects,
        roomSearch: pending.roomSearch?.review && pending.check && { check: pending.check, dice: pending.roomSearch.dice,
          quantity: pending.roomSearch.quantity, note: pending.roomSearch.review.note, secret: inSecretRoom(state) ? true : undefined,
          special: pending.roomSearch.special },
        questAward, actor: pending.packLoss?.actor ?? pending.beggarGift?.hero ?? pending.shackledDecision?.hero ?? pending.treantHand?.actor ?? pending.trialChampion ?? pending.hollowTree?.hero ?? pending.merchantChest?.claim?.hero ?? pending.wildernessConflict?.settled?.hero ?? pending.bloodTrail?.medicine?.actor ?? pending.wildernessChoice?.payer ?? pending.mistLoot?.hero ?? pending.dragonLoot?.hero ?? pending.xryWager?.hero ?? pending.treatment?.patient ?? pending.childAid?.healer ?? (pending.lockpick || pending.dungeonTrap ? pending.check?.actor : undefined),
        ...(silverReward && { rewardSilver: { amount: silverReward, party: [...state.party] } }),
        ...(robbery && { returnedSilver: { key: robbery.key, shares: robbery.shares } }),
        effectKey: cityBattleReward && pending.settlementSkirmish ? pending.settlementSkirmish.key + '-victory'
          : pending.bloodTrail?.aid?.key ?? pending.animalRescue?.taming?.key ?? pending.merchantChest?.claim?.key ?? pending.hollowTree?.key ?? pending.packLoss?.key ?? pending.beggarGift?.key ?? pending.shackledDecision?.key ?? pending.wildernessChoice?.key ?? pending.treatment?.key ?? pending.childAid?.key ?? pending.hazard?.review?.key ?? pending.roomSearch?.review?.key ?? pending.breatherReview?.key ?? pending.lockpick?.key ?? pending.dungeonTrap?.key
          ?? pending.wood?.key ?? pending.mining?.review?.key ?? (pending.id === 'forage' ? pending.harvest?.key : undefined),
        hazard: pending.hazard && { name: pending.hazard.name, directHit: pending.hazard.directHit, sides: pending.hazard.sides,
          faces: pending.hazard.faces, members: hazardJournal(pending.hazard) },
        settlementDice: pending.id === 'surveySettlement' ? settlementDice(currentLocation(state)!).sides : undefined, result, outcome, ending,
        note: pending.wildernessChoice?.note?.trim() ?? note, tactical, encounterRolls, check: pending.check ?? pending.hungryMire?.failure, dragonSpoils: pending.dragonSpoils, journeyEffects,
        lootDie: lootContract ? dungeonLootSides(dungeonMissionFamily(lootContract)) : undefined,
        patron: patron?.id, rewardDie: pending.settlementSkirmish?.cause === 'siege' && cityBattleReward || pending.id === 'success' && active?.kind === 'caravan' && caravanSurvivors(active) ? 10 : undefined,
        countdown: pending.id === 'countdown' ? dueWeather(state)?.sides : undefined,
        percentile: !(pending.id === 'success' && active?.kind === 'caravan') && pending.id !== 'dungeonContractSpoils' && pending.id !== 'iceTrollSpoils' && (pending.id !== 'ulrokSpoils' || !ulrokOrdinaryLootAt(state)) && pending.id !== 'wolfBattle' && pending.id !== 'wagonBattle' && pending.id !== 'corruptedBattle' && pending.id !== 'justiceOffer'
          && (pending.id !== 'stonesSpoils' || active?.kind === 'stones' && !active.lootDue) && pending.faces
          && (pending.id === 'forage' || pending.id === 'woodcut' || pending.id === 'mine' || pending.id === 'tunnelTravel' || procedureDieSides(state, pending) === 10) ? rollPercentile(pending.faces) : undefined,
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
      if (pending?.animalRescue || pending?.bloodTrail || pending?.wildernessSupply || pending?.wildernessFollowup || treantCampBattle(state) && pending?.tactical) return
      if (pending?.id === 'enter' && pending.survey?.entrance && currentLocation(state)?.oneWayCave) return
      if (hasDayEncounter(pending) && pending?.face !== undefined) return
      if (pending?.surprise) return
      if (pending?.settlementSkirmish || pending?.id === 'xry' && pending.xryWager) return
      if ((pending?.id === 'forage' || pending?.id === 'woodcut' || pending?.id === 'mine') && pending.check) return
      if (pending && isTunnelProcedure(pending.id) && (pending.check || pending.tunnelChoice || pending.warband?.followers.length || pending.tunnelThreat !== undefined)) return
      if (((pending && isFieldWarbandBattle(pending.id)) || pending?.id === 'dungeonContractBattle' || pending?.id === 'justiceBattle' || pending?.id === 'caravanBattle' || pending?.id === 'iceTrollBattle' || pending?.id === 'wolfBattle' || pending?.id === 'wagonBattle' || pending?.id === 'stonesBattle' || pending?.id === 'graveyardBattle') && (pending.warband?.followers.length || pending.warband?.names?.length)) return
      if (pending?.id === 'mediationOpening' && pending.check || pending?.id === 'mediationDispute' && pending.mediationTerms) return
      if (pending?.id === 'recoverPriest' || pending?.id === 'recoverChild' && pending.check) return
      if (pending?.wildernessConflict || pending?.tactical && (hasMistBattle(state) || hasTerritorialEncounter(pending))) return
      if (pending?.wanderFace || pending?.redSearch || pending?.id === 'redDragonTrail' && pending.expeditionRolls?.length) return
      if (!pending || pending.id === 'dungeonTension' || (pending.id === 'herdCare' || pending.id === 'roomSearch' || pending.id === 'lockpick' || isDungeonRest(pending.id)) && pending.check || pending.attack || pending.spellCast || pending.journeyReview || pending.breatherReview || pending.meatDelivery || pending.harvest || pending.id === 'hunt' && pending.tactical || pending.fromGuardhouse || pending.id === 'dragonBattle' && pending.tactical || pending.recruit || pending.hazard && (pending.hazard.saves.length || pending.hazard.faces || pending.hazard.review) || pending.id === 'treatBleeding' && pending.check || pending.id === 'pickpocket' && (pending.check || pending.pickpocketing?.attempts.length) || pending.face || pending.faces && pending.id !== 'mediationOpening' || pending.settlementRolls || pending.chamberRolls?.length || pending.survey && (pending.survey.face || pending.survey.danger || pending.tactical) || (pending.id === 'borderBattle' || pending.id === 'artifactBattle' || pending.id === 'dungeonContractBattle' || isContractBattle(pending.id)) && pending.tactical) return
      return { ...state, pending: undefined }
    case 'link':
      if (state.pending || state.party.includes(command.hero) || state.detentions?.[command.hero] || state.party.length >= 12) return
      return { ...state, party: [...state.party, command.hero] }
    case 'iceguardStatus': {
      if (!state.geographicHome || state.pending || !state.party.includes(command.hero)) return
      const iceguards = (state.iceguards ?? []).filter(hero => hero !== command.hero)
      return { ...state, iceguards: command.iceguard ? [...iceguards, command.hero] : iceguards }
    }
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
      const detail = points ? text('XP da companhia · ' + points, 'Company XP · ' + points) : undefined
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

