import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Backpack, BookOpen, Compass, Download, FolderArchive, Map, Plus, ScrollText, Trash2, UsersRound } from 'lucide-react'
import { canBackUpCharacter, maxBackupBytes, readCharacterBackup } from '@vagabond/domain/backup'
import { deriveCharacter } from '@vagabond/domain/character'
import { check, coin } from '@vagabond/domain/choices'
import { isFeyAncestry, scoutPrice } from './icemark-wilderness'
import { canHelpMireEscape, mireEscapeDifficulty } from './icemark-hungry-mire'
import { merchantChestReward } from './icemark-merchant-chest'
import { lostPackItem, removePackItem } from './icemark-pack-loss'
import { applyDragonScaleSale, applyMerchantPayment, applyRoadMarketSale, dragonScaleInventory, dwarvenHospitalityFatigue, merchantPayment, ownsRoadMarketMule, roadMarketInventory } from './icemark-commerce'
import { applySettlementEffect, bailSilver, planSettlementEvent, robbedSilver, settlementEventAt } from './icemark-settlement-events'
import { applyFieldDispatch, carriesFieldDispatch, fieldDispatchAtCapital, fieldDispatchExpired } from './icemark-field-dispatch'
import { collectTreantAxes, deliverTreantAxes } from './icemark-treant'
import { wandererPrice } from './icemark-wanderer'
import { banditWithdrawalOptions, isBanditChallenge, isDwarvenRoadMarket, isUlrokTrial } from './engine'
import { houndTamingDifficulty, wolfTamingDifficulty } from './icemark-animal-companions'
import { bloodTrailSilver, collectFeyCharm } from './icemark-blood-trails'
import { applyFountainEffect, siteEvent } from './icemark-site-events'
import type { Decisions } from '@vagabond/domain/choices'
import { advanceLevel, confirmAdvance } from '@vagabond/domain/advance'
import { initialProgress, recordProgress } from '@vagabond/domain/progress'
import type { LevelChoices } from '@vagabond/domain/progress'
import { blinkSpellActive, endedCombatFocus, focusBlocked, focusMatches, nextFocusReview, sleepAreaCast, prepareFocusUpkeep, releaseFocus, wardedCombatants, wardSources } from './spell-focus'
import { breaksOnDamage, heroSpellConditionIds, protectedConditions, withHeroSpellConditions } from './spell-effects'
import { spellSpeed } from './spell-movement'
import type { Text } from './catalog'
import { hasTerritorialEncounter, mistHindersHero, roadsidePurchaseLot, vapoursHinderHero, wildernessResult, wildernessSupplyReview } from './engine'
import { applyWildernessSupply, canHelpFrozenCaravan, carriesPersuasionAmulet, endStoneSleep, wildernessHazardEvents, wildernessHazardFatigue } from './icemark-wilderness-supplies'
import { collectCraftingMaterials, collectMistTreasure } from './mist-spoils'
import { isTreantHand, leastAgileTraveler } from './icemark-treant-hand'
import { wildernessCraftMaterials } from './engine'
import { applyCastToSheet, castAttacksCharmer, castBurn, castCleanses, castHarm, castHits, castResources, castSpellCondition, fearSources, prepareCast, rollCast } from './spell-cast'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { planCustomInventoryChange, planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { trackedStatistics } from '@vagabond/domain/tracked-statistics'
import { statusRules } from '@vagabond/rulebook/status'
import { collectDragonTreasure, dragonTreasure } from './dragon-occupation'
import { adjustCombatSpeed, combatStep, movementRules, tokenMovementRules } from './combat-movement'
import { gmDruidFeatures, gmDruidProfile, gmFormConditions, gmHeroForm } from '@vagabond/domain/gm-druid'
import { beastRecharge, beastRechargeDice } from './beast-actions'
import { beastAreaHeroLosses, rollBeastArea } from './beast-area'
import { forceOfNatureAvailable, forceOfNatureOffers, forceOfNatureShape } from './force-of-nature'
import { ForceOfNaturePrompt } from './ForceOfNaturePrompt'
import type { CombatForm } from './polymorph'
import { webAttackOptions, webAttackRoll } from './combat-web'
import { changeMesmerInventory, heroMesmerAttackOptions, mesmerHeroOrder } from './mesmer'
import { linkedToken } from '@vagabond/domain/gm-table'
import { doublesDungeonTension } from './icemark-dungeon-events'
import { applyForbiddenRelic, applyPlunder, applyWeaponSack, mediationSkill, tradeConcession } from './icemark-diplomacy'
import { applyRoomFind } from './icemark-room-search'
import { applyLockpickEffect, carriedLockpicks } from './lockpicking'
import type { FinishRoomSearch } from './RoomSearchProcedure'
import { rollPercentile } from './icemark-missions'
import { LibraryHeader } from '../sheet/LibraryHeader'
import { PlayDialog } from '../sheet/PlayDialog'
import { PlayProgress } from '../sheet/PlayProgress'
import { PlayResources } from '../sheet/PlayResources'
import { InventoryShopCatalog } from '../sheet/InventoryShop'
import { serializeSheet } from '../export/sheet'
import { readDraft } from '../sheet/draft'
import { useLanguage, useT } from '../sheet/language'
import { PlayArea } from './PlayArea'
import type { ConfirmBreather } from './BreatherProcedure'
import { CampaignStatus } from './CampaignPanels'
import { CampaignRewards } from './CampaignRewards'
import { applyRewardShares, automaticRewardShares, campaignAdvanceRequirement, campaignProgress } from './rewards'
import type { RewardShare } from './rewards'
import { QuickDiceRoller } from '../sheet/QuickDiceRoller'
import type { HeroAttackActions, HeroLink, JourneyActions, SaveTactical } from './PlayArea'
import { applyAttackToBoard, applyAttackToSheet, bullyAttackOnCaptive, isTowerBlessedWeapon, prepareAttack, rollAttackCheck, rollAttackDamage, weaponOptions } from './hero-attack'
import { hasTowerBlessing } from './icemark-towers'
import type { CombatEffect } from './opposition'
import { createRecruit, hireReceipt, payJoiningFee } from './recruits'
import type { AcceptRecruit } from './RecruitOffer'
import { Company, Journal, Missions, World, downloadJson, heroDownload } from './Records'
import { IcemarkMap, IcemarkMapSelection } from './IcemarkMap'
import { addHeroFile, append, copyCampaign, createCampaign, deleteCampaign, draftLink, emptyLibrary, exportCampaign, importCampaign,
  encodeLibrary, isLocalSheetLink, localSheetLink, maxSoloBytes, readLibrary, replay, storageKey, writeLibrary } from './library'
import type { CampaignRecord, Library, StoredLibrary } from './library'
import { activeMission, applyWeatherRoll, available, canAdvanceWeather, consecratedWeaponsFor, currentPickpocketAttempt, dragonBattleAt, dueWeather, foragedHerb, forageMissionAt, reservedForageQuantity, huntGame, inSecretRoom, isContractBattle, isDungeonMission, luckRollTarget, tunnelEventAt, weaponBlessingAt, willCompleteXry, xryMatch, xryTournamentAt } from './engine'
import { applyBleedingDue, applyPickpocketAttempt, useWoundSupply, woundSupplies } from './icemark-urban'
import type { BeginWoundCare } from './WoundCare'
import { hazardEffects, hazardSummary } from './hazards'
import type { ConfirmHazard } from './HazardProcedure'
import { assistedDifficulty, checkPassed, checkTotal } from './checks'
import { conflictActorDifficulty, conflictCheck, covertSkillDifficulty } from './icemark-wilderness-conflicts'
import { wildernessConflictSpec, wildernessConflictTransfer, wildernessSupplySpec } from './engine'
import { challengeOptions } from './challenges'
import { prompt } from './engine'
import { gearChanged, gearSwapDraft } from './combat-gear'
import { wolfMenaceReward } from './icemark-wolf-menace'
import { krakuulRansom } from './icemark-krakuul'
import { alchemicalThrow, eurekaMargin, gainStudiedDie, manaPotionNeedsRest, planCombatUse, usableRemedies } from './combat-alchemy'
import { applyHeroBurn, burnCondition, burnDamage, enemyTurnBurnDice, heroBurnDice, matchingBurnRolls, rollBurnDice, sludgeBurnDice } from './combat-burning'
import { battleRoundDice } from './combat-countdowns'
import { crowdTriggers, defenseWeaponCheck, eligibleCrowdTargets } from './crowd-control'
import { applyCrowdImpact, crowdImpactTokens, crowdImpactWeapons, rollCrowdImpact } from './crowd-impact'
import { endedGlyphFocus, glyphActive, glyphMatchesCast, payGlyph, prepareGlyph, releaseGlyph } from './combat-glyph'
import { activeImbues, canChangeImbueWithMove, canKeepImbue, canPrepareImbue, imbueBearerInSight, imbueWeapons, magicDamageRelation,
  payImbue, planImbue, usedArcaneSurge } from './weapon-imbue'
import { soloDragonColor, usesNativeTrollCombat } from './engine'
import type { ConfirmPickpocket } from './PickpocketProcedure'
import { applyGatheredSupplies, applyHarvest, carriedMeat, giveMeat, isHuntingBow } from './hunting'
import { addForagedHerb, carriesSickle, changeSickle, sicklePrice } from './foraging'
import { addRuneDust, addLumberAxe, addWood, breakLumberAxe, carriedAxes, carriedWood, giveWood, lumberAxePrice } from './woodcutting'
import { fugitiveSurrenderReady, miningOutcome, shakenInForest, usesForagingSickle, woodGathered } from './engine'
import { addOre, breakPickaxe, carriesPickaxe, miningDifficulty } from './mining'
import { canAmplifyWard, canFight, canParrySpell, compelledDragonBreath, finishDefense, knowsSwordSorcery, relentlessDice, rollSpellParry, spellParryTargets, swordSorceryUse } from './opposition'
import { payWardReaction, payWardReactions, rollWardReaction, wardReactionChoices } from './ward-reaction'
import type { WardReaction } from './ward-reaction'
import { imbueManaActor, mainSpellMana, reservedWardMana, stagedWardReactions, wardHitTarget } from './ward-hit'
import { sewerKin, sewerTollSilver } from './icemark-sewers'
import type { HarvestKind, MeatShare } from './hunting'
import type { Command, SoloState, TensionEffect } from './engine'
import { applyBreatherEffect, applyFlightFatigue, applyJourneyEffect, applyTensionFatigue, breatherVitals, carriedRations, consumeRations, isDungeonRest, journeyEffect } from './journey'
import type { BreatherReview, JourneyEffect } from './journey'
import './solo.css'

const tabs = [
  ['play', 'Jogar', 'Play', Compass], ['company', 'Companhia', 'Company', UsersRound], ['missions', 'Missões', 'Missions', ScrollText],
  ['world', 'Mundo', 'World', Map], ['journal', 'Diário', 'Journal', BookOpen],
] as const
const makeId = () => globalThis.crypto.randomUUID()
const skillHinderCount = (state: SoloState, actor?: string) =>
  Number(mistHindersHero(state, actor)) + Number(vapoursHinderHero(state, actor))

function snapshot(): StoredLibrary {
  try { return readLibrary(window.localStorage) } catch { return { data: emptyLibrary(), raw: null, issue: 'unavailable' } }
}

function characterLink(id: string, choices: Decisions, sheet = deriveCharacter(choices)): HeroLink | undefined {
  if (!choices.name.trim() || !canBackUpCharacter(sheet, choices)) return
  const { hp, maxHp, fatigue, mana, luck, currency } = currentResources(sheet, choices.tracking)
  const { speed, armor, saves } = trackedStatistics(sheet, choices.tracking)
  const conditionIds = [...new Set(choices.tracking?.conditions?.map(({ id }) => id))]
  const burns = heroBurnDice(choices.tracking?.conditions, sheet.draconicElement)
  const sneak = covertSkillDifficulty(sheet, 'sneak')
  const hasAmulet = carriesPersuasionAmulet(sheet)
  const skills = sheet.skillList.map(skill => {
    if (skill.id === 'influence' && skill.difficulty !== null && hasAmulet) return { ...skill, difficulty: skill.difficulty - 1 }
    if (skill.id === 'sneak' && sneak !== skill.difficulty) return { ...skill, difficulty: sneak }
    return skill
  })
  const axes = carriedAxes(sheet)
  const { capacity, occupied } = sheet.gear
  return { id, name: choices.name, speed, armor, level: sheet.level, hp, maxHp, fatigue, mana, luck,
    lumberAxes: axes, freeLoad: capacity !== null && occupied !== null ? Math.max(0, capacity - occupied) : undefined,
    draconicElement: sheet.draconicElement, winterClothes: sheet.gear.wornClothing?.item.id === 'winter-clothes',
    tunnelLight: !!sheet.countPerk('infravision') || sheet.gear.lines.some(({ item, carried }) => carried > 0
      && ['torch-basic', 'hooded-lantern', 'bullseye-lantern', 'lamp'].includes(item.id))
      || choices.tracking?.concentration?.includes('light'),
    breather: breatherVitals(choices, sheet), rations: carriedRations(choices, sheet), lockpicks: carriedLockpicks(sheet),
    rewardReceipts: choices.tracking?.soloReceipts, combatReceipts: choices.tracking?.soloCombatReceipts, usesDestiny: choices.progress?.method === 'destiny',
    currency, weapons: weaponOptions(sheet), grappleFavor: !!sheet.countPerk('bully'),
    casting: sheet.spells.length || sheet.heroClass?.id === 'wizard' && sheet.level >= 10
      ? { sheet, resources: castResources(sheet, choices), focus: choices.tracking?.concentration?.[0], focusKey: choices.tracking?.soloFocusKey } : undefined, meat: carriedMeat(sheet), wood: carriedWood(sheet), lumberAxe: axes > 0, sickle: carriesSickle(sheet), pickaxe: carriesPickaxe(sheet),
    mightTest: check(sheet.attributes.might, false),
    small: sheet.ancestry?.size === 'Pequeno', skirmisher: !!sheet.countPerk('skirmisher'),
    treadsLightly: !!sheet.countPerk('treads-lightly'), climb: sheet.modes.some(({ name }) => name === 'Escalada'),
    swim: sheet.modes.some(({ name }) => name === 'Natação'), waterWalk: !!sheet.countPerk('water-walker'), rushBlockedByLoad: sheet.gear.rushBlockedByLoad,
    ignoresFatigueForRush: sheet.features.some(({ id }) => id === 'wrath'),
    steadyAim: !!sheet.countPerk('steady-aim'), naturalHazardFavor: !!sheet.countPerk('wander-the-wooded'), poisonSaveFavor: !!sheet.countPerk('mithridatism'),
    immuneToSickness: sheet.immunities.some(id => id === 'sickened'),
    restrained: !!sheet.gear.restrained || !!choices.tracking?.conditions?.some(condition => condition.id === 'restrained'),
    detect: sheet.skillList.find(skill => skill.id === 'detect')?.difficulty,
    survival: sheet.skillList.find(skill => skill.id === 'survival')?.difficulty,
    survivalTrained: sheet.skillList.find(skill => skill.id === 'survival')?.trained,
    influence: skills.find(skill => skill.id === 'influence')?.difficulty,
    leadership: sheet.skillList.find(skill => skill.id === 'leadership')?.difficulty,
    sneak,
    sneakTrained: sheet.skillList.find(skill => skill.id === 'sneak')?.trained,
    finesse: covertSkillDifficulty(sheet, 'finesse'),
    medicine: sheet.skillList.find(skill => skill.id === 'medicine')?.difficulty,
    woundSupplies: { bandage: woundSupplies(sheet, 'bandage').length, leaf: woundSupplies(sheet, 'leaf').length },
    ancestry: choices.ancestry, heroClass: choices.heroClass,
    saves: {
      fortitude: saves.find(save => save.id === 'endure')?.difficulty ?? null,
      reflex: saves.find(save => save.id === 'reflex')?.difficulty ?? null,
      will: saves.find(save => save.id === 'will')?.difficulty ?? null,
    },
    conditionIds, burns,
    skills, inventory: choices,
    equipment: sheet.gear.lines.some(line => line.carried > 0 && line.item.weapon)
      || sheet.gear.castingEquipment?.focusOptions.length ? choices : undefined,
    battleItems: sheet.formulas.length || usableRemedies(sheet, choices).length || manaPotionNeedsRest(sheet, choices) ? choices : undefined,
    conditions: conditionIds.map(id => {
      const { pt, en } = statusRules[id]
      const dice = id === 'burning' && burns.length ? ' · ' + burns.map(burn => 'Cd' + burn.sides).join(' + ') : ''
      return [pt.name + dice, en.name + dice]
    }) }
}

const losesCombatFocus = (effect: CombatEffect) => effect.loseFocus || effect.nextHp === 0
  || effect.conditions?.some(condition => focusBlocked([condition.id]))

function applyCombatEffect(choices: Decisions, effect: CombatEffect): Decisions | undefined {
  const tracking = choices.tracking
  if (tracking?.soloCombatReceipts?.includes(effect.key)) return choices
  const { hp, maxHp, luck } = currentResources(deriveCharacter(choices), tracking)
  if (hp !== effect.hp || (luck ?? 0) !== effect.luck || maxHp === null) return
  const nextHp = Math.min(maxHp, effect.nextHp)
  const focus = tracking?.concentration?.length && losesCombatFocus(effect)
  const sickened = effect.sickened && !tracking?.conditions?.some(condition => condition.id === 'sickened')
  const burning = effect.burning && effect.burningSource ? burnCondition(tracking?.conditions, effect.burningDie ?? 4, effect.burningSource, effect.burning) : undefined
  const newConditions = effect.conditions?.filter(condition => !tracking?.conditions?.some(current => current.id === condition.id && current.note === condition.note)) ?? []
  const wound = 'Ferimento sangrando / Bleeding wound'
  const newWound = effect.wound && !tracking?.modifiers?.some(modifier => modifier.kind === 'note' && modifier.note === wound)
  if (nextHp === hp && effect.nextLuck === (luck ?? 0) && !focus && !sickened && !burning && !newConditions.length && !newWound) return choices
  return { ...choices, tracking: { ...tracking, hp: nextHp, luck: effect.nextLuck,
    ...(focus && { concentration: [], concentrationDeliveries: undefined, soloFocusKey: undefined }),
    ...(newWound && { modifiers: [...tracking?.modifiers ?? [], { kind: 'note', amount: 0, note: wound }] }),
    ...(sickened || burning || newConditions.length ? { conditions: [...burning ?? tracking?.conditions ?? [], ...newConditions,
      ...(sickened ? [{ id: 'sickened' as const, note: '' }] : [])] } : {}),
    soloCombatReceipts: [...(tracking?.soloCombatReceipts ?? []), effect.key].slice(-4096) } }
}

function companyChoices(data: Library, id: string, draft?: Decisions) {
  if (isLocalSheetLink(id)) return draft && (id === draftLink || id === localSheetLink(draft.name, draft.ancestry, draft.heroClass)) ? draft : undefined
  const file = data.heroes.find(hero => hero.id === id)
  const parsed = file && readCharacterBackup(file.content)
  return parsed && 'backup' in parsed ? parsed.backup.state : undefined
}

function combatHeroLink(hero: HeroLink, state: SoloState, warded: ReadonlySet<number>): HeroLink {
  const board = state.pending?.tactical
  if (!board) return hero
  const actor = state.party.indexOf(hero.id) + 1
  const extra = heroSpellConditionIds(state.pending?.spellHeroConditions, actor).filter(id => !hero.conditionIds?.includes(id))
  const form = gmHeroForm(board, actor)
  const shape = gmDruidProfile(form)
  const conditions = extra.length || shape ? gmFormConditions([...hero.conditionIds ?? [], ...extra], form) : hero.conditionIds
  const armor = shape ? shape.profile.armor ?? 0 : hero.armor
  return warded.has(actor) || extra.length || form ? { ...hero, form, armor: warded.has(actor) ? (armor ?? 0) + 1 : armor,
    beastRecharges: form ? state.pending?.beastRecharges?.filter(entry => entry.actor === actor && entry.profileId === form.profileId) : undefined,
    inventory: hero.inventory && extra.length ? withHeroSpellConditions(hero.inventory, state.pending?.spellHeroConditions, actor) : hero.inventory,
    conditionIds: conditions, conditions: conditions?.map(id => [statusRules[id].pt.name, statusRules[id].en.name] as Text),
    casting: hero.casting && { ...hero.casting, resources: { ...hero.casting.resources,
      conditionIds: conditions?.filter(id => id !== 'fatigued') } },
  } : hero
}

function companyDefeated(party: readonly string[], hpFor: (id: string) => number | null | undefined) {
  return party.length > 0 && party.every(id => hpFor(id) === 0)
}

function fellWithForceOfNature(previous: Decisions | undefined, current: Decisions | undefined) {
  if (!previous || !current || current.heroClass !== 'druid') return false
  const sheet = deriveCharacter(current)
  const resources = currentResources(sheet, current.tracking)
  return gmDruidFeatures({ heroClass: sheet.heroClass?.id, level: sheet.level }).forceOfNature
    && resources.hp === 0 && (resources.maxHp ?? 0) > 0
    && (currentResources(deriveCharacter(previous), previous.tracking).hp ?? 0) > 0
}

function commandAfterDefeat(command: Command, state: SoloState) {
  return command.type === 'note' || command.type === 'editNote' || command.type === 'link'
    || command.type === 'confirm' && !!state.pending?.mining?.review
    || !!state.pending?.tactical && (command.type === 'review' && command.resolution.ending === 'defeat'
      || command.type === 'confirm' && state.pending.resolution?.ending === 'defeat')
}

function reviewJourney(state: SoloState, data: Library, draft: Decisions, lodging: boolean, share: boolean, firstMeal?: string) {
  const members: { choices: Decisions; effect: JourneyEffect; spare: number }[] = []
  for (const id of state.party) {
    const choices = companyChoices(data, id, draft)
    if (!choices) return
    const effect = journeyEffect(state, choices, id, lodging)
    const procedure = state.pending?.id
    const spare = share && !lodging && (procedure === 'rest' || procedure === 'tunnelCamp' || isDungeonRest(procedure)) && effect.result !== 'fallen'
      ? carriedRations(choices) - Number(effect.food === 'ration') : 0
    members.push({ choices, effect, spare })
  }
  const recipients = members.filter(member => member.effect.result === 'hungry')
    .sort((left, right) => Number(right.effect.hero === firstMeal) - Number(left.effect.hero === firstMeal))
  for (const member of recipients) {
    const donor = members.find(candidate => candidate.spare > 0 && candidate.effect.hero !== member.effect.hero)
    if (!donor) break
    donor.spare--
    member.effect = journeyEffect(state, member.choices, member.effect.hero, false, donor.effect.hero)
  }
  return members.map(member => member.effect)
}

function readLocalHero() {
  const choices = readDraft()
  return characterLink(localSheetLink(choices.name, choices.ancestry, choices.heroClass), choices)
}

function hasRecruitPayment(data: Library, offer: string, draft = readDraft()) {
  const key = hireReceipt(offer)
  return draft.tracking?.soloReceipts?.includes(key) || data.heroes.some(file => {
    const parsed = readCharacterBackup(file.content)
    return 'backup' in parsed && parsed.backup.state.tracking?.soloReceipts?.includes(key)
  })
}

export default function SoloWorkspace({ renderSheet, localSheet }: {
  renderSheet: (state: Decisions, change?: (patch: Partial<Decisions>) => void) => ReactNode
  localSheet?: { state: Decisions; change: (patch: Partial<Decisions>) => void; xp: (xp: number) => void; advance: (level: number, choices: LevelChoices) => void
    saveLinkedDraft: (previous: Decisions, updated: Decisions) => boolean }
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const workspace = useRef<HTMLElement>(null)
  const [inspected, setInspected] = useState<string>()
  const [marketOpen, setMarketOpen] = useState(false)
  const [rewardOpen, setRewardOpen] = useState(false)
  const [resting, setResting] = useState(false)
  const inspectHero = (id: string, context?: 'rest') => {
    setResting(context === 'rest')
    setInspected(id)
  }
  const [stored, setStored] = useState(snapshot)
  const [storedLocal, setLocal] = useState(readLocalHero)
  const localState = localSheet?.state
  const saveLinkedDraft = localSheet?.saveLinkedDraft
  const local = useMemo(() => localState
    ? characterLink(localSheetLink(localState.name, localState.ancestry, localState.heroClass), localState)
    : storedLocal, [localState, storedLocal])
  const [tab, setTab] = useState<typeof tabs[number][0]>('play')
  const [name, setName] = useState('')
  const [icemarkReputation, setIcemarkReputation] = useState(false)
  const [deleting, setDeleting] = useState<string>()
  const [routeRequest, setRouteRequest] = useState<{ campaign: string; destination: string }>()
  const [warning, setWarning] = useState('')
  const bleedingInFlight = useRef<string | undefined>(undefined)
  const tensionInFlight = useRef<string | undefined>(undefined)
  const weatherInFlight = useRef<CampaignRecord | undefined>(undefined)
  const luckInFlight = useRef(false)
  const library = stored.data
  const campaign = library.campaigns.find(entry => entry.id === library.active)
  const state = useMemo(() => campaign && replay(campaign.commands, campaign.icemarkReputation), [campaign])
  const toDelete = library.campaigns.find(entry => entry.id === deleting)
  const heroes = useMemo(() => [
    ...(local ? [local] : []),
    ...library.heroes.flatMap(hero => {
      const validation = readCharacterBackup(hero.content)
      if (!('backup' in validation)) return []
      const link = characterLink(hero.id, validation.backup.state, validation.backup.character)
      return link ? [link] : []
    }),
  ], [library.heroes, local])
  const combatHeroes = useMemo(() => {
    const board = state?.pending?.tactical
    if (!board) return heroes
    const warded = wardedCombatants(board, state.pending).heroes
    return heroes.map(hero => combatHeroLink(hero, state, warded))
  }, [heroes, state])
  const rewardShares = useMemo(() => campaign && state
    ? automaticRewardShares(campaign, state, new Set(heroes.flatMap(hero => hero.rewardReceipts ?? []))) : [], [campaign, state, heroes])
  const rewardHeroes = useMemo(() => local ? [...heroes, { ...local, id: draftLink }] : heroes, [heroes, local])
  const defeated = !!state && companyDefeated(state.party, id => rewardHeroes.find(hero => hero.id === id)?.hp)
  const forceOffer = state && forceOfNatureOffers(state)[0]
  const expiredGlyphs = useMemo(() => campaign && state && endedGlyphFocus(campaign.commands, state.pending?.glyphs ?? []), [campaign, state])
  const expiredCombatFocus = useMemo(() => campaign && state && endedCombatFocus(campaign.commands, state.pending?.focusedSpells), [campaign, state])

  useEffect(() => {
    if (!campaign) return
    const writable = rewardHeroes.filter(hero => !isLocalSheetLink(hero.id) || saveLinkedDraft)
    const needsReward = rewardShares.some(share => writable.some(hero => hero.id === share.hero && !hero.rewardReceipts?.includes(share.key)))
    const needsFocusCleanup = writable.some(hero => hero.casting?.focusKey
      && (expiredGlyphs?.has(hero.casting.focusKey) || expiredCombatFocus?.has(hero.casting.focusKey)))
    if (!needsReward && !needsFocusCleanup) return
    let active = true
    const save = () => {
      if (!active) return
      const base = snapshot()
      const current = base.data.campaigns.find(entry => entry.id === campaign.id)
      if (!current || base.issue) return
      const draft = readDraft()
      const files = base.data.heroes.map(file => {
        const parsed = readCharacterBackup(file.content)
        return { file, choices: 'backup' in parsed ? parsed.backup.state : undefined }
      })
      const receipts = new Set([draft, ...files.map(({ choices }) => choices)]
        .flatMap(choices => choices?.tracking?.soloReceipts ?? []))
      const resumed = replay(current.commands, current.icemarkReputation)
      const expired = endedGlyphFocus(current.commands, resumed.pending?.glyphs ?? [])
      const combatFocus = endedCombatFocus(current.commands, resumed.pending?.focusedSpells)
      const byHero = new globalThis.Map<string, RewardShare[]>()
      for (const share of automaticRewardShares(current, resumed, receipts)) {
        const group = byHero.get(share.hero)
        if (group) group.push(share)
        else byHero.set(share.hero, [share])
      }
      let failed = false
      const updateSheet = (choices: Decisions, shares: RewardShare[]) => {
        const focus = choices.tracking?.soloFocusKey
        const glyph = focus ? expired.get(focus) : undefined
        if (glyph) choices = releaseGlyph(choices, glyph)
        const endedSpell = focus && combatFocus.get(focus)
        if (endedSpell && choices.tracking?.concentration?.includes(endedSpell))
          choices = { ...choices, tracking: { ...choices.tracking, concentration: [], soloFocusKey: undefined } }
        if (!shares.length) return choices
        const sheet = deriveCharacter(choices)
        if (!canBackUpCharacter(sheet, choices)) return choices
        const updated = applyRewardShares(choices, sheet, shares)
        if (!updated) failed = true
        return updated ?? choices
      }
      let changed = false
      const updatedFiles = files.map(({ file, choices }) => {
        if (!choices) return file
        const updated = updateSheet(choices, byHero.get(file.id) ?? [])
        if (updated === choices) return file
        const content = serializeSheet(updated, english)
        if (!('backup' in readCharacterBackup(content))) {
          failed = true
          return file
        }
        changed = true
        return { ...file, content }
      })
      if (changed) {
        const saved = writeLibrary(window.localStorage, base, { ...base.data, heroes: updatedFiles })
        if (!saved) throw new Error('Unable to save automatic sheet updates')
        setStored(saved)
      }
      const draftId = localSheetLink(draft.name, draft.ancestry, draft.heroClass)
      const draftShares = [...(byHero.get(draftId) ?? []), ...(byHero.get(draftLink) ?? [])]
      if (saveLinkedDraft) {
        const updated = updateSheet(draft, draftShares)
        if (updated !== draft && !saveLinkedDraft(draft, updated)) failed = true
      }
      if (failed) throw new Error('Unable to apply automatic sheet updates')
    }
    const sync = async () => {
      try {
        if (navigator.locks) await navigator.locks.request(storageKey, save)
        else save()
      } catch {
        setWarning(t('Não foi possível salvar todas as atualizações automáticas nas fichas.', 'Unable to save all automatic updates to the character sheets.'))
      }
    }
    void sync()
    return () => { active = false }
  }, [campaign, expiredGlyphs, expiredCombatFocus, rewardHeroes, rewardShares, saveLinkedDraft, english, t])

  useEffect(() => {
    const masthead = document.querySelector('.masthead')
    const root = workspace.current
    if (!masthead || !root) return
    const resize = new ResizeObserver(() => root.style.setProperty('--solo-masthead', masthead.getBoundingClientRect().height + 'px'))
    resize.observe(masthead)
    return () => resize.disconnect()
  }, [])

  useEffect(() => {
    const changed = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) setStored(snapshot())
    }
    const refresh = () => setLocal(readLocalHero())
    window.addEventListener('storage', changed)
    window.addEventListener('focus', refresh)
    return () => {
      window.removeEventListener('storage', changed)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  const transact = async (change: (data: Library) => Library | undefined, invalid?: string, readCurrent = false) => {
    const run = () => {
      const base = readCurrent ? snapshot() : stored
      const draftBefore = state?.party.some(isLocalSheetLink) && saveLinkedDraft ? readDraft() : undefined
      const requested = change(base.data)
      if (!requested) return { invalid: true } as const
      let next = requested
      const previousCampaign = base.data.campaigns.find(entry => entry.id === base.data.active)
      const nextCampaign = requested.campaigns.find(entry => entry.id === requested.active)
      const changedHistory = nextCampaign && previousCampaign?.id === nextCampaign.id && previousCampaign.commands !== nextCampaign.commands
      const draftAfter = changedHistory && draftBefore ? readDraft() : undefined
      const draftChanged = draftBefore && draftAfter && JSON.stringify(draftBefore) !== JSON.stringify(draftAfter)
      let forceChanged = changedHistory && nextCampaign.commands.at(-1)?.type === 'forceOfNature'
      if (changedHistory && (draftChanged || requested.heroes !== base.data.heroes)) {
        const reached = replay(nextCampaign.commands, nextCampaign.icemarkReputation)
        const fallen = reached.party.filter(id => forceOfNatureAvailable(reached, id) && (isLocalSheetLink(id)
          ? draftChanged && fellWithForceOfNature(companyChoices(base.data, id, draftBefore), companyChoices(requested, id, draftAfter))
          : fellWithForceOfNature(companyChoices(base.data, id), companyChoices(requested, id))))
        if (fallen.length) {
          const recorded = append(nextCampaign, { type: 'offerForceOfNature', heroes: fallen })
          if (!recorded) {
            if (draftBefore && draftAfter && draftChanged) saveLinkedDraft?.(draftAfter, draftBefore)
            return { invalid: true } as const
          }
          next = replace(next, recorded)
          forceChanged = true
        }
      }
      const changed = next
      if (state?.fieldDispatches?.some(dispatch => dispatch.arrivedAt === undefined && !fieldDispatchExpired(dispatch, state.minute))
        && changed.active === campaign?.id) {
        const previous = base.data.campaigns.find(entry => entry.id === changed.active)
        const current = changed.campaigns.find(entry => entry.id === changed.active)
        if (current && previous && current.commands.length > previous.commands.length) {
          const reached = replay(current.commands, current.icemarkReputation)
          const arrivals = reached.fieldDispatches?.filter(dispatch => dispatch.arrivedAt === undefined
            && !fieldDispatchExpired(dispatch, reached.minute) && fieldDispatchAtCapital(reached, dispatch)) ?? []
          if (arrivals.length) {
            const draft = readDraft()
            let updated = current
            for (const dispatch of arrivals) {
              const hero = reached.party.find(id => {
                const choices = companyChoices(changed, id, draft)
                return !!choices && carriesFieldDispatch(choices, dispatch.key) && (currentResources(deriveCharacter(choices), choices.tracking).hp ?? 0) > 0
              })
              if (hero) updated = append(updated, { type: 'fieldDispatch', action: 'arrive', hero, key: dispatch.key }) ?? updated
            }
            if (updated !== current) next = replace(changed, updated)
          }
        }
      }
      const result = writeLibrary(window.localStorage, base, next)
      if (!result && forceChanged && draftBefore && draftAfter && draftChanged) saveLinkedDraft?.(draftAfter, draftBefore)
      return { result } as const
    }
    try {
      const output = navigator.locks ? await navigator.locks.request(storageKey, run) : run()
      if (output.invalid) {
        setWarning(invalid ?? t('Esta ação não está disponível agora.', 'This action is unavailable now.'))
        return false
      }
      if (!output.result) {
        setStored(snapshot())
        setWarning(t('A alteração não foi salva. Confira o espaço ou recarregue a campanha e tente novamente.',
          'The change was not saved. Check storage or reload the campaign and try again.'))
        return false
      }
      setStored(output.result)
      setWarning('')
      return true
    } catch {
      setWarning(t('Não foi possível salvar neste navegador.', 'Unable to save in this browser.'))
      return false
    }
  }

  const replace = (data: Library, next: CampaignRecord, active = data.active) =>
    ({ ...data, active, campaigns: data.campaigns.map(entry => entry.id === next.id ? next : entry) })

  useEffect(() => {
    if (!campaign || !state || defeated || forceOffer || !canAdvanceWeather(state) || !dueWeather(state) || weatherInFlight.current === campaign) return
    weatherInFlight.current = campaign
    void transact(data => {
      const current = data.campaigns.find(entry => entry.id === data.active)
      if (current?.id !== campaign.id || current.commands.length !== campaign.commands.length) return
      let next = replay(current.commands, current.icemarkReputation)
      if (!canAdvanceWeather(next)) return
      const faces: number[] = []
      let effect = dueWeather(next)
      while (effect && faces.length < 512) {
        const face = (!faces.length && next.pending?.id === 'countdown' ? next.pending.face : undefined)
          ?? rollQuickDice([{ sides: effect.sides, count: 1 }]).groups[0]!.dice[0]![0]!
        const result = applyWeatherRoll(next, face)
        if (!result) return
        faces.push(face)
        next = { ...next, weather: result.weather }
        effect = dueWeather(next)
      }
      if (!faces.length) return
      const updated = append(current, { type: 'weatherRolls', faces })
      return updated && replace(data, updated)
    }, undefined, true).finally(() => {
      if (weatherInFlight.current === campaign) weatherInFlight.current = undefined
    })
  }, [campaign, defeated, forceOffer, state])

  const resolveLuckReroll = async (die?: number, actor?: string) => {
    if (!campaign || !state?.pending) return false
    const pending = state.pending.luckReroll
    const key = pending?.key ?? 'fluke-' + makeId()
    const target = luckRollTarget(state, pending ? pending.die : die, pending ? pending.actor : actor)
    if (!target) return false
    if (!pending) {
      const prepared = await transact(data => {
        const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
        if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
        const choices = companyChoices(data, target.hero, readDraft())
        if (!choices || (currentResources(deriveCharacter(choices), choices.tracking).luck ?? 0) < 1) return
        const face = rollQuickDice([{ sides: target.sides, count: 1 }]).groups[0]!.dice[0]![0]!
        const next = append(current, { type: 'luckRoll', key, face, die, actor })
        return next && replace(data, next)
      }, undefined, true)
      if (!prepared) return false
    }
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
      const next = current && append(current, { type: 'luckApply', key })
      if (!next) return
      const draft = readDraft()
      const choices = companyChoices(data, target.hero, draft)
      if (!choices) return
      const { hp, luck } = currentResources(deriveCharacter(choices), choices.tracking)
      const updated = hp !== null && applyCombatEffect(choices, { key, hero: target.hero, hp, nextHp: hp, luck: luck ?? 0, nextLuck: (luck ?? 0) - 1 })
      if (!updated || updated !== choices && (luck ?? 0) < 1) return
      const campaignUpdate = replace(data, next)
      if (updated === choices) return campaignUpdate
      if (isLocalSheetLink(target.hero)) {
        encodeLibrary(campaignUpdate)
        return localSheet?.saveLinkedDraft(draft, updated) ? campaignUpdate : undefined
      }
      const content = serializeSheet(updated, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...campaignUpdate, heroes: data.heroes.map(file => file.id === target.hero ? { ...file, content } : file) }
    }, t('A rolagem foi guardada. Confira a Sorte da ficha e tente concluir o registro.',
      'The roll was saved. Check the sheet’s Luck and try finishing the record again.'), true)
  }

  const rerollLuck = async (die?: number, actor?: string) => {
    if (luckInFlight.current) return false
    luckInFlight.current = true
    try { return await resolveLuckReroll(die, actor) } finally { luckInFlight.current = false }
  }

  const journeyPreview = (lodging: boolean, share: boolean, firstMeal?: string) => state?.pending?.journeyReview?.effects
    ?? (state?.pending?.managedJourney ? reviewJourney(state, library, localState ?? readDraft(), lodging, share, firstMeal) : undefined)

  const finishJourneyReview = (key: string, invalid: string) => {
    if (!campaign) return Promise.resolve(false)
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id)
      if (data.active !== campaign.id || !current) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const journey = resumed.pending?.journeyReview
      const breather = resumed.pending?.breatherReview
      const review = journey ?? breather
      if (review?.key !== key) return
      const next = append(current, { type: 'confirm' })
      if (!next) return
      const draft = readDraft()
      let updatedDraft = draft
      const contents = new globalThis.Map<string, string>()
      const affected = journey ? journey.effects.map(effect => effect.hero)
        : [...new Set(breather!.effects.flatMap(({ hero, rationFrom }) => [hero, rationFrom]))]
      for (const hero of affected) {
        const choices = companyChoices(data, hero, draft)
        if (!choices) return
        const updated = journey ? applyJourneyEffect(resumed, choices, journey.effects.find(effect => effect.hero === hero)!, journey)
          : applyBreatherEffect(choices, hero, breather!)
        if (!updated) return
        if (updated === choices) continue
        if (choices === draft) updatedDraft = updated
        else {
          const content = serializeSheet(updated, english)
          if (!('backup' in readCharacterBackup(content))) return
          contents.set(hero, content)
        }
      }
      const updatedCampaign = { ...replace(data, next), heroes: data.heroes.map(file => {
        const content = contents.get(file.id)
        return content === undefined ? file : { ...file, content }
      }) }
      encodeLibrary(updatedCampaign)
      if (updatedDraft !== draft && !localSheet?.saveLinkedDraft(draft, updatedDraft)) return
      return updatedCampaign
    }, invalid, true)
  }

  const confirmJourney: JourneyActions['confirmJourney'] = async (lodging, share, firstMeal, inn) => {
    if (!campaign || !state?.pending?.managedJourney) return false
    const invalid = t('Não foi possível aplicar os efeitos. Confira as fichas vinculadas antes de retomar.',
      'The effects could not be applied. Check the linked sheets before resuming.')
    const key = state.pending.journeyReview?.key ?? 'camp-' + makeId()
    if (!state.pending.journeyReview) {
      const reviewed = await transact(data => {
        const current = data.campaigns.find(entry => entry.id === campaign.id)
        if (data.active !== campaign.id || !current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
        const effects = reviewJourney(state, data, readDraft(), lodging, share, firstMeal)
        if (!effects) return
        if (inn) {
          const payer = companyChoices(data, inn.payer, readDraft())
          if (!payer || currentResources(deriveCharacter(payer), payer.tracking).currency < inn.total) return
        }
        const next = append(current, { type: 'journeyReview', review: { key, lodging: lodging ? true : undefined, inn, effects } })
        return next && replace(data, next)
      }, invalid, true)
      if (!reviewed) return false
    }
    return finishJourneyReview(key, invalid)
  }

  const confirmBreather: ConfirmBreather = async (selection, water) => {
    if (!campaign || state?.pending?.id !== 'breather') return false
    const saved = state.pending.breatherReview
    const key = saved?.key ?? 'breather-' + makeId()
    const invalid = t('A Pausa ficou pendente. Confira a água, as rações e as fichas de quem participa.',
      'The Breather is pending. Check water, rations, and the participating sheets.')
    if (!saved) {
      if (!water || !selection.length) return false
      const prepared = await transact(data => {
        const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
        if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
        const draft = readDraft()
        const effects: BreatherReview['effects'] = []
        for (const choice of selection) {
          const sheet = companyChoices(data, choice.hero, draft)
          const vitals = sheet && breatherVitals(sheet)
          if (!vitals) return
          effects.push({ ...choice, ...vitals })
        }
        const review: BreatherReview = { key, water: true, effects }
        for (const hero of new Set(effects.flatMap(({ hero, rationFrom }) => [hero, rationFrom]))) {
          const sheet = companyChoices(data, hero, draft)
          if (!sheet || !applyBreatherEffect(sheet, hero, review)) return
        }
        const next = append(current, { type: 'breatherReview', review })
        return next && replace(data, next)
      }, invalid, true)
      if (!prepared) return false
    }
    return finishJourneyReview(key, invalid)
  }

  const confirmHarvest = async (hero: string, kind: HarvestKind, quantity?: number) => {
    if (!campaign || state?.pending?.id !== 'hunt') return false
    const saved = state.pending.harvest
    const key = saved?.key ?? 'hunt-' + makeId()
    const invalid = t('A coleta não foi salva. Escolha um integrante com espaço na carga.',
      'The harvest was not saved. Choose a company member with space in their load.')
    const update = (data: Library) => {
      const current = data.campaigns.find(entry => entry.id === campaign.id)
      if (data.active !== campaign.id || !current) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const game = huntGame(resumed.pending)
      if (!game) return
      if (!resumed.pending?.harvest && JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const harvest = resumed.pending?.harvest ?? { key, hero, kind, quantity }
      if (harvest.key !== key) return
      const draft = readDraft()
      const choices = companyChoices(data, harvest.hero, draft)
      const updated = choices && applyHarvest(choices, game, harvest, resumed.pending?.gatheringBonus)
      const reviewed = resumed.pending?.harvest ? current : append(current, { type: 'huntHarvest', harvest })
      const next = reviewed && append(reviewed, { type: 'confirm' })
      if (!choices || !updated || !reviewed || !next) return
      return { reviewed, next, draft, choices, updated, recipient: harvest.hero }
    }
    const local = isLocalSheetLink(saved?.hero ?? hero)
    if (local && !saved) {
      const reviewed = await transact(data => {
        const planned = update(data)
        return planned && replace(data, planned.reviewed)
      }, invalid, true)
      if (!reviewed) return false
    }
    return transact(data => {
      const planned = update(data)
      if (!planned) return
      const { next, draft, choices, updated, recipient } = planned
      const updatedCampaign = replace(data, next)
      if (local) {
        encodeLibrary(updatedCampaign)
        if (updated !== choices && !localSheet?.saveLinkedDraft(draft, updated)) return
        return updatedCampaign
      }
      const content = serializeSheet(updated, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...updatedCampaign, heroes: data.heroes.map(file => file.id === recipient ? { ...file, content } : file) }
    }, invalid, true)
  }

  const confirmMeat = async (shares: MeatShare[]) => {
    const kind = state && activeMission(state)?.kind
    if (!campaign || state?.pending?.id !== 'success' || kind !== 'provisions' && kind !== 'wood') return false
    const saved = state.pending.meatDelivery
    const delivery = saved ?? { key: 'meat-' + makeId(), shares }
    const locals = delivery.shares.filter(share => isLocalSheetLink(share.hero))
    if (locals.length > 1) return false
    const invalid = kind === 'wood' ? t('Confira as 20 peças de madeira na carga antes de entregar.',
      'Check for 20 carried pieces of wood before delivery.') : t('Confira as quantidades na carga e conclua a entrega de 20 peças de carne.',
      'Check the quantities in the company’s load and complete the delivery of 20 pieces of meat.')
    const prepare = (data: Library) => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
      if (!current) return
      const pending = replay(current.commands, current.icemarkReputation).pending
      if (pending?.meatDelivery ? pending.meatDelivery.key !== delivery.key
        : JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const reviewed = pending?.meatDelivery ? current : append(current, { type: kind === 'wood' ? 'woodDelivery' : 'meatDelivery', delivery })
      const next = reviewed && append(reviewed, { type: 'confirm', sessionXp: true, rewardId: delivery.key })
      if (!reviewed || !next) return
      const draft = readDraft()
      let updatedDraft = draft
      const files = new globalThis.Map<string, string>()
      for (const share of delivery.shares) {
        const choices = companyChoices(data, share.hero, draft)
        const updated = choices && currentResources(deriveCharacter(choices), choices.tracking).hp !== 0
          && (kind === 'wood' ? giveWood : giveMeat)(choices, share.quantity, delivery.key)
        if (!choices || !updated) return
        if (isLocalSheetLink(share.hero)) updatedDraft = updated
        else {
          const content = serializeSheet(updated, english)
          if (!('backup' in readCharacterBackup(content))) return
          files.set(share.hero, content)
        }
      }
      return { reviewed, next, draft, updatedDraft, files }
    }
    if (locals.length && !saved) {
      const logged = await transact(data => {
        const plan = prepare(data)
        return plan && replace(data, plan.reviewed)
      }, invalid, true)
      if (!logged) return false
    }
    return transact(data => {
      const plan = prepare(data)
      if (!plan) return
      const updated = { ...replace(data, plan.next), heroes: data.heroes.map(file => {
        const content = plan.files.get(file.id)
        return content === undefined ? file : { ...file, content }
      }) }
      encodeLibrary(updated)
      if (plan.updatedDraft !== plan.draft && !localSheet?.saveLinkedDraft(plan.draft, plan.updatedDraft)) return
      return updated
    }, invalid, true)
  }

  const confirmHazard: ConfirmHazard = async (survive) => {
    if (!campaign || !state?.pending?.hazard) return false
    const invalid = t('Confira as fichas vinculadas antes de aplicar os efeitos do perigo.', 'Check the linked sheets before applying the hazard’s effects.')
    const saved = state.pending.hazard.review
    const key = saved?.key ?? 'hazard-' + makeId()
    const reviewed = await transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id)
      if (data.active !== campaign.id || !current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const hazard = replay(current.commands, current.icemarkReputation).pending?.hazard
      if (!hazard) return
      const draft = readDraft()
      const luck: NonNullable<Extract<Command, { type: 'hazardReview' }>['luck']> = []
      for (const [index, actor] of hazardSummary(hazard).entries()) {
        if (!actor.harm && !actor.sickened) continue
        const choices = companyChoices(data, actor.hero, draft)
        if (!choices) return
        if (choices.tracking?.soloCombatReceipts?.includes(key + '-' + index)) continue
        const resources = currentResources(deriveCharacter(choices), choices.tracking)
        if (resources.hp !== actor.hp) return
        const value = resources.luck ?? 0
        if (value !== actor.luck) luck.push({ hero: actor.hero, value })
      }
      if (saved && !luck.length) return data
      const next = append(current, { type: 'hazardReview', key, survive, ...(luck.length && { luck }) })
      return next && replace(data, next)
    }, invalid, true)
    if (!reviewed) return false
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id)
      if (data.active !== campaign.id || !current) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const hazard = resumed.pending?.hazard
      if (!hazard || hazard.review?.key !== key) return
      const next = append(current, { type: 'confirm' })
      if (!next) return
      const draft = readDraft()
      let updatedDraft = draft
      const contents = new globalThis.Map<string, string>()
      const event = wildernessResult(resumed)
      const fatigue = event ? wildernessHazardFatigue(wildernessHazardEvents[event.number], hazard) : 0
      const effects = new globalThis.Map(hazardEffects(hazard).map(effect => [effect.hero, effect]))
      const affected = fatigue ? hazard.actors.map(actor => actor.hero) : effects.keys()
      for (const hero of affected) {
        const choices = companyChoices(data, hero, draft)
        const effect = effects.get(hero)
        let updated = choices && (fatigue ? applySettlementEffect(choices, { fatigue }, key + '-fatigue') : choices)
        if (updated && effect) updated = applyCombatEffect(updated, effect)
        if (!updated) return
        if (updated === choices) continue
        if (choices === draft) updatedDraft = updated
        else {
          const content = serializeSheet(updated, english)
          if (!('backup' in readCharacterBackup(content))) return
          contents.set(hero, content)
        }
      }
      const updatedCampaign = { ...replace(data, next), heroes: data.heroes.map(file => {
        const content = contents.get(file.id)
        return content === undefined ? file : { ...file, content }
      }) }
      encodeLibrary(updatedCampaign)
      if (updatedDraft !== draft && !localSheet?.saveLinkedDraft(draft, updatedDraft)) return
      return updatedCampaign
    }, invalid, true)
  }

  const confirmPickpocket: ConfirmPickpocket = async (bribe = false) => {
    if (!campaign || state?.pending?.id !== 'pickpocket' || !state.pending.target) return false
    const recipient = state.pending.target
    const saved = state.pending.pickpocketing?.review
    const key = saved?.key ?? 'plaza-' + makeId()
    const invalid = t('O furto não foi registrado. Confira a ficha e tente concluir com a mesma rolagem.',
      'Pickpocketing was not recorded. Check the sheet and try to finish with the same roll.')
    const prepare = (data: Library) => {
      const current = data.campaigns.find(entry => entry.id === campaign.id)
      if (data.active !== campaign.id || !current) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const attempt = currentPickpocketAttempt(resumed)
      const review = resumed.pending?.pickpocketing?.review
      if (!attempt || resumed.pending?.target !== recipient || (review ? review.key !== key
        : JSON.stringify(current.commands) !== JSON.stringify(campaign.commands))) return
      const draft = readDraft()
      const choices = companyChoices(data, recipient, draft)
      const payment = review?.bribe ?? (!review && bribe ? true : undefined)
      const updated = choices && applyPickpocketAttempt(choices, { ...attempt, bribe: payment }, key, resumed.pending?.sourceWorld)
      if (!choices || !updated) return
      const resources = currentResources(deriveCharacter(updated), updated.tracking)
      const fatigue = review?.fatigue ?? (resources.fatigue > (choices.tracking?.fatigue ?? 0) ? true : undefined)
      const reviewed = review ? current : append(current, { type: 'pickpocketReview', review: { key, bribe: payment, fatigue } })
      if (!reviewed) return
      const next = append(reviewed, { type: 'pickpocketApply', key, fallen: resources.hp === 0 ? true : undefined, fatigue })
      return next && { reviewed, next, updated, choices, draft }
    }
    const local = isLocalSheetLink(recipient)
    if (local && !saved) {
      const reviewed = await transact(data => {
        const plan = prepare(data)
        return plan && replace(data, plan.reviewed)
      }, invalid, true)
      if (!reviewed) return false
    }
    return transact(data => {
      const plan = prepare(data)
      if (!plan) return
      const next = replace(data, plan.next)
      if (local) {
        encodeLibrary(next)
        if (plan.updated !== plan.choices && !localSheet?.saveLinkedDraft(plan.draft, plan.updated)) return
        return next
      }
      const content = serializeSheet(plan.updated, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...next, heroes: next.heroes.map(file => file.id === recipient ? { ...file, content } : file) }
    }, invalid, true)
  }

  const bleedingKey = state?.bleedingDue?.[0]?.key
  const settleBleeding = async () => {
    if (!campaign || !bleedingKey || bleedingInFlight.current === bleedingKey) return
    bleedingInFlight.current = bleedingKey
    try {
      await transact(data => {
        const current = data.campaigns.find(entry => entry.id === campaign.id)
        if (data.active !== campaign.id || !current) return
        const resumed = replay(current.commands, current.icemarkReputation)
        const due = resumed.bleedingDue?.[0]
        if (!due || due.key !== bleedingKey) return
        const draft = readDraft()
        const choices = companyChoices(data, due.hero, draft)
        const effect = choices && applyBleedingDue(choices, due)
        if (!effect) return
        const saved = append(current, { type: 'bleedingApply', key: due.key, hpLost: effect.lost, fallen: effect.after === 0 ? true : undefined })
        if (!saved) return
        const next = replace(data, saved)
        if (isLocalSheetLink(due.hero)) {
          encodeLibrary(next)
          if (effect.choices !== choices && !localSheet?.saveLinkedDraft(draft, effect.choices)) return
          return next
        }
        const content = serializeSheet(effect.choices, english)
        if (!('backup' in readCharacterBackup(content))) return
        return { ...next, heroes: next.heroes.map(file => file.id === due.hero ? { ...file, content } : file) }
      }, t('Confira a ficha vinculada para registrar os PV perdidos por Sangramento.',
        'Check the linked sheet to record HP lost to Bleeding.'), true)
    } finally { bleedingInFlight.current = undefined }
  }
  useEffect(() => {
    if (bleedingKey && !forceOffer) void settleBleeding()
  }, [campaign?.id, bleedingKey, forceOffer])

  const tensionKey = state?.pending?.tensionWear?.key
  const settleTension = async () => {
    if (!campaign || !tensionKey || tensionInFlight.current === tensionKey) return
    tensionInFlight.current = tensionKey
    const invalid = t('Confira as fichas vinculadas para registrar a Fadiga da companhia.', 'Check the linked sheets to record the company’s Fatigue.')
    const campaignFor = (data: Library) => data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
    try {
      if (!state?.pending?.tensionWear?.effects) {
        const reviewed = await transact(data => {
          const current = campaignFor(data)
          if (!current) return
          const resumed = replay(current.commands, current.icemarkReputation)
          if (resumed.pending?.tensionWear?.key !== tensionKey) return
          const draft = readDraft()
          const effects: TensionEffect[] = []
          for (const hero of resumed.party) {
            const choices = companyChoices(data, hero, draft)
            if (!choices) return
            const { hp, fatigue } = currentResources(deriveCharacter(choices), choices.tracking)
            if (hp) effects.push({ hero, fatigue })
          }
          const prepared = append(current, { type: 'tensionReview', key: tensionKey, effects })
          return prepared && replace(data, prepared)
        }, invalid, true)
        if (!reviewed) return
      }
      await transact(data => {
        const current = campaignFor(data)
        if (!current) return
        const resumed = replay(current.commands, current.icemarkReputation)
        const wear = resumed.pending?.tensionWear
        if (!wear?.effects || wear.key !== tensionKey) return
        const next = append(current, { type: 'tensionApply', key: wear.key })
        if (!next) return
        const draft = readDraft()
        let updatedDraft = draft
        const contents = new globalThis.Map<string, string>()
        for (const effect of wear.effects) {
          const choices = companyChoices(data, effect.hero, updatedDraft)
          const updated = choices && applyTensionFatigue(choices, effect, wear.key)
          if (!updated) return
          if (updated === choices) continue
          if (isLocalSheetLink(effect.hero)) updatedDraft = updated
          else {
            const content = serializeSheet(updated, english)
            if (!('backup' in readCharacterBackup(content))) return
            contents.set(effect.hero, content)
          }
        }
        const updatedCampaign = { ...replace(data, next), heroes: data.heroes.map(file => {
          const content = contents.get(file.id)
          return content === undefined ? file : { ...file, content }
        }) }
        encodeLibrary(updatedCampaign)
        if (updatedDraft !== draft && !localSheet?.saveLinkedDraft(draft, updatedDraft)) return
        return updatedCampaign
      }, invalid, true)
    } finally { if (tensionInFlight.current === tensionKey) tensionInFlight.current = undefined }
  }
  useEffect(() => {
    if (tensionKey && !defeated && !forceOffer) void settleTension()
  }, [campaign?.id, defeated, forceOffer, tensionKey])

  const finishRoomSearch: FinishRoomSearch = async (carrier, note, splitSilver) => {
    if (!campaign || state?.pending?.id !== 'roomSearch') return false
    const saved = state.pending.roomSearch?.review
    const key = saved?.key ?? 'search-' + makeId()
    const invalid = t('Confira a ficha de quem vai recolher o achado e tente concluir o registro.',
      'Check the receiving sheet and try finishing the record again.')
    const prepare = (data: Library) => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
      if (!current) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const review = resumed.pending?.roomSearch?.review
      if (review ? review.key !== key : JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      return review ? current : append(current, { type: 'roomSearchReview', review: { key, carrier, note, splitSilver } })
    }
    const recipient = saved?.carrier ?? carrier
    if (!saved && recipient && isLocalSheetLink(recipient)) {
      const prepared = await transact(data => {
        const reviewed = prepare(data)
        if (!reviewed) return
        const resumed = replay(reviewed.commands, reviewed.icemarkReputation)
        const search = resumed.pending?.roomSearch
        const choices = companyChoices(data, recipient, readDraft())
        if (!choices || !search?.dice || !applyRoomFind(choices, search.dice, search.quantity, key, english, inSecretRoom(resumed), search.special)) return
        return replace(data, reviewed)
      }, invalid, true)
      if (!prepared) return false
    }
    return transact(data => {
      const reviewed = prepare(data)
      if (!reviewed) return
      const resumed = replay(reviewed.commands, reviewed.icemarkReputation)
      const search = resumed.pending?.roomSearch
      const next = append(reviewed, { type: 'confirm' })
      if (!next || !search?.review) return
      const updatedCampaign = replace(data, next)
      const id = search.review.carrier
      if (!id) return updatedCampaign
      const draft = readDraft()
      const choices = companyChoices(data, id, draft)
      const updated = choices && search.dice && applyRoomFind(choices, search.dice, search.quantity, key, english, inSecretRoom(resumed), search.special)
      if (!updated) return
      if (isLocalSheetLink(id)) {
        encodeLibrary(updatedCampaign)
        return updated === choices || localSheet?.saveLinkedDraft(draft, updated) ? updatedCampaign : undefined
      }
      const content = serializeSheet(updated, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...updatedCampaign, heroes: data.heroes.map(file => file.id === id ? { ...file, content } : file) }
    }, invalid, true)
  }

  const confirmWoundCare = () => {
    if (!campaign) return Promise.resolve(false)
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id)
      if (data.active !== campaign.id || !current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const treatment = resumed.pending?.treatment ?? resumed.pending?.childAid
      if (!treatment && !resumed.pending?.childWithoutAid) return
      const next = append(current, { type: 'confirm' })
      if (!next) return
      const updatedCampaign = replace(data, next)
      if (!treatment || resumed.pending?.id === 'treatBleeding' && resumed.pending.check && !checkPassed(resumed.pending.check)) return updatedCampaign
      const draft = readDraft()
      const choices = companyChoices(data, treatment.healer, draft)
      const critical = !!resumed.pending?.childAid && resumed.pending.check?.d20 === 20
      const updated = choices && useWoundSupply(choices, treatment, critical)
      if (!updated) return
      if (isLocalSheetLink(treatment.healer)) {
        encodeLibrary(updatedCampaign)
        if (updated !== choices && !localSheet?.saveLinkedDraft(draft, updated)) return
        return updatedCampaign
      }
      const content = serializeSheet(updated, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...updatedCampaign, heroes: updatedCampaign.heroes.map(file => file.id === treatment.healer ? { ...file, content } : file) }
    }, t('Confira se o insumo está na carga de quem vai tratar.', 'Check that the healer carries the treatment supply.'), true)
  }
  const confirmLockpick = () => {
    if (!campaign) return Promise.resolve(false)
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
      if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const { pending } = replay(current.commands, current.icemarkReputation)
      const attempt = pending?.lockpick
      const roll = pending?.check
      if (!attempt || !roll?.actor) return
      const next = append(current, { type: 'confirm' })
      if (!next) return
      const draft = readDraft()
      const choices = companyChoices(data, roll.actor, draft)
      const updated = choices && applyLockpickEffect(choices, roll, attempt.key, attempt.spare)
      if (!updated) return
      const updatedCampaign = replace(data, next)
      if (updated === choices) return updatedCampaign
      if (isLocalSheetLink(roll.actor)) {
        encodeLibrary(updatedCampaign)
        return localSheet?.saveLinkedDraft(draft, updated) ? updatedCampaign : undefined
      }
      const content = serializeSheet(updated, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...updatedCampaign, heroes: data.heroes.map(file => file.id === roll.actor ? { ...file, content } : file) }
    }, t('Confira a gazua na carga da ficha vinculada e tente concluir o registro.', 'Check the lockpick in the linked sheet’s load and try finishing the record.'), true)
  }

  const confirmForage = async () => {
    if (!campaign || state?.pending?.id !== 'forage') return false
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
      if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const pending = resumed.pending
      const harvest = pending?.harvest
      if (!harvest?.quantity || harvest.kind === 'meat') return
      const next = append(current, { type: 'confirm' })
      if (!next) return
      const draft = readDraft()
      const choices = companyChoices(data, harvest.hero, draft)
      if (!choices) return
      const herb = foragedHerb(resumed)
      const mission = forageMissionAt(resumed)
      const amount = harvest.quantity - (herb && mission ? reservedForageQuantity(mission, herb, harvest.quantity) : 0)
      const alreadyGathered = choices.tracking?.soloCombatReceipts?.includes(harvest.key)
      const supplied = alreadyGathered || !amount ? choices
        : herb && pending?.gatheringBonus ? addForagedHerb(choices, herb, amount, english)
          : applyGatheredSupplies(choices, harvest.kind, herb ? amount * 5 : amount, harvest.key)
      let updated = supplied
      if (!alreadyGathered && supplied && harvest.dust !== undefined && pending?.faces) {
        updated = addRuneDust(supplied, pending.faces, harvest.dust)
      }
      if (updated && !alreadyGathered && (amount || harvest.dust !== undefined)) {
        updated = applySettlementEffect(updated, {}, harvest.key)
      }
      if (updated && pending?.check?.d20 === 20) {
        const { hp, luck } = currentResources(deriveCharacter(updated), updated.tracking)
        if (hp != null && luck != null) updated = applyCombatEffect(updated, { key: 'luck-' + harvest.key, hero: harvest.hero,
          hp, nextHp: hp, luck, nextLuck: luck + 1 })
      }
      if (!updated) return
      const written = replace(data, next)
      if (updated === choices) return written
      if (isLocalSheetLink(harvest.hero)) {
        encodeLibrary(written)
        return localSheet?.saveLinkedDraft(draft, updated) ? written : undefined
      }
      const content = serializeSheet(updated, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...written, heroes: data.heroes.map(file => file.id === harvest.hero ? { ...file, content } : file) }
    }, t('Confira o espaço na carga antes de registrar a coleta.', 'Check the room in the forager’s load before recording the find.'), true)
  }

  const buyGatheringTool = (hero: string, type: 'woodAxe' | 'forageSickle') => {
    if (!campaign) return Promise.resolve(false)
    const axe = type === 'woodAxe'
    const key = (axe ? 'wood-axe-' : 'sickle-') + campaign.id.slice(0, 36) + '-' + campaign.commands.length
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
      if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const next = append(current, { type, key, hero })
      const draft = readDraft()
      const choices = companyChoices(data, hero, draft)
      if (!choices || !next) return
      const updatedCampaign = replace(data, next)
      if (choices.tracking?.soloCombatReceipts?.includes(key)) return updatedCampaign
      const { hp, currency } = currentResources(deriveCharacter(choices), choices.tracking)
      const price = (axe ? lumberAxePrice : sicklePrice) * coin.silver
      if (!hp || currency < price) return
      const equipped = axe ? addLumberAxe(choices) : changeSickle(choices, true, english)
      if (!equipped) return
      const updated = { ...equipped, tracking: { ...equipped.tracking, currency: currency - price,
        soloCombatReceipts: [...equipped.tracking?.soloCombatReceipts ?? [], key].slice(-4096) } }
      if (isLocalSheetLink(hero)) {
        encodeLibrary(updatedCampaign)
        return localSheet?.saveLinkedDraft(draft, updated) ? updatedCampaign : undefined
      }
      const content = serializeSheet(updated, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...updatedCampaign, heroes: data.heroes.map(file => file.id === hero ? { ...file, content } : file) }
    }, t('Confira as 20 pratas e o espaço na carga do comprador.', 'Check that the buyer has 20 silver and room in their load.'), true)
  }

  const confirmWoodcut = async (record?: Extract<Command, { type: 'woodReview' }>) => {
    if (!campaign || state?.pending?.id !== 'woodcut') return false
    const key = state.pending.wood?.key ?? record?.key
    if (!key) return false
    const invalid = t('Confira as fichas vinculadas e o espaço na carga antes de registrar o corte.',
      'Check the linked sheets and available load before recording the cutting.')
    if (!state.pending.wood?.key) {
      const logged = await transact(data => {
        const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
        if (!current || !record || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
        const next = append(current, record)
        return next && replace(data, next)
      }, invalid, true)
      if (!logged) return false
    }
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
      if (!current) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const p = resumed.pending
      const actor = p?.check?.actor
      if (p?.id !== 'woodcut' || p.wood?.key !== key || !actor) return
      const next = append(current, { type: 'confirm' })
      if (!next) return
      const draft = readDraft()
      let updatedDraft = draft
      const files = new globalThis.Map<string, string>()
      const saves = p.wood.saves ?? []
      const hive = p.face === 3 && saves.some(roll => !checkPassed(roll))
      const fatigueAdded = p.face === 5 ? 3 : hive ? 2 : 0
      const quantity = woodGathered(resumed)
      for (const hero of resumed.party) {
        const failed = p.face === 2 ? hero === actor : hive && saves.some(roll => roll.actor === hero && !checkPassed(roll))
        const critical = hero === actor && p.check?.d20 === 20 || saves.some(roll => roll.actor === hero && roll.d20 === 20)
        const cutting = hero === actor && (quantity > 0 || p.face === 6)
        if (!cutting && !failed && !critical && !fatigueAdded) continue
        const choices = companyChoices(data, hero, draft)
        if (!choices) return
        if (choices.tracking?.soloCombatReceipts?.includes(key)) continue
        const sheet = deriveCharacter(choices)
        const { hp, fatigue, luck } = currentResources(sheet, choices.tracking)
        if (hp == null || hp === 0 && !cutting) continue
        const armor = trackedStatistics(sheet, choices.tracking).armor
        const lost = failed && p.wood.damage ? Math.max(0, Math.max(1, p.wood.damage - 2) - (armor ?? 0)) : 0
        const inventory = !cutting ? choices : p.face === 6 ? (carriedAxes(sheet) > 0 ? breakLumberAxe(choices) : choices)
          : p.faces ? addWood(choices, p.faces, quantity, p.wood.dust ?? 0) : undefined
        if (!inventory) return
        const updated = { ...inventory, tracking: { ...inventory.tracking,
          ...(lost && { hp: Math.max(0, hp - lost), concentration: [], concentrationDeliveries: undefined }),
          ...(fatigueAdded && { fatigue: Math.min(5, fatigue + fatigueAdded), soloFatigue: true as const }),
          ...(critical && luck !== null && { luck: luck + 1 }),
          soloCombatReceipts: [...inventory.tracking?.soloCombatReceipts ?? [], key].slice(-4096) } }
        if (isLocalSheetLink(hero)) {
          if (updatedDraft !== draft) return
          updatedDraft = updated
        } else {
          const content = serializeSheet(updated, english)
          if (!('backup' in readCharacterBackup(content))) return
          files.set(hero, content)
        }
      }
      const updated = { ...replace(data, next), heroes: data.heroes.map(file => ({ ...file, content: files.get(file.id) ?? file.content })) }
      encodeLibrary(updated)
      if (updatedDraft !== draft && !localSheet?.saveLinkedDraft(draft, updatedDraft)) return
      return updated
    }, invalid, true)
  }

  const send = async (command: Command): Promise<boolean> => {
    if (!campaign || command.type === 'glyphPrepare') return false
    if (forceOffer && command.type !== 'note' && command.type !== 'editNote') return false
    if (defeated && state && !commandAfterDefeat(command, state)) return false
    if (command.type === 'woodReview' || command.type === 'confirm' && state?.pending?.id === 'woodcut' && state.pending.wood?.key) {
      return confirmWoodcut(command.type === 'woodReview' ? command : undefined)
    }
    if (command.type === 'confirm' && state?.pending?.id === 'forage' && state.pending.harvest) return confirmForage()
    if (command.type === 'confirm' && state?.pending?.id === 'lockpick') return confirmLockpick()
    if (command.type === 'confirm' && (state?.pending?.id === 'treatBleeding' || state?.pending?.id === 'recoverChild' || state?.pending?.id === 'recoverPriest')) return confirmWoundCare()
    if (command.type === 'confirm' && state?.pending?.id === 'breather') return confirmBreather([], false)
    const result = await transact(data => {
      if (state && !commandAfterDefeat(command, state)) {
        const draft = readDraft()
        if (companyDefeated(state.party, id => {
          const choices = companyChoices(data, id, draft)
          return choices ? currentResources(deriveCharacter(choices), choices.tracking).hp : undefined
        })) return
      }
      if (state && isUlrokTrial(state)) {
        if (command.type === 'chooseUlrokChampion') {
          const choices = companyChoices(data, command.hero, readDraft())
          if (!choices || !canFight(characterLink(command.hero, choices))) return
        }
        if (command.type === 'review' && command.resolution.ending === 'defeat') {
          const champion = state.pending?.trialChampion
          const choices = champion && companyChoices(data, champion, readDraft())
          if (!choices || currentResources(deriveCharacter(choices), choices.tracking).hp !== 0) return
        }
      }
      if (command.type === 'mediationTerms') {
        const mission = state && activeMission(state)
        const actor = mission?.kind === 'mediation' ? mission.opening?.actor : undefined
        const choices = actor && companyChoices(data, actor, readDraft())
        const hero = actor && choices ? characterLink(actor, choices) : undefined
        if (!canFight(hero) || hero?.[mediationSkill(command.approach)] == null) return
      }
      if (command.type === 'woodCheck' || command.type === 'woodSave') {
        const draft = readDraft()
        const actor = command.roll.actor
        const choices = actor && companyChoices(data, actor, draft)
        const hero = actor && choices ? characterLink(actor, choices) : undefined
        if (!hero) return
        if (command.type === 'woodCheck') {
          if (!canFight(hero) || !hero.lumberAxe || hero.survival !== command.roll.difficulty || command.assistants.some(id => {
            const helper = companyChoices(data, id, draft)
            const link = helper && characterLink(id, helper)
            return !canFight(link) || !link?.lumberAxe || !link.survivalTrained
          })) return
        } else if (hero.saves?.[state?.pending?.face === 4 ? 'will' : 'reflex'] !== command.roll.difficulty) return
      }
      if (command.type === 'beginSupply' && state) {
        const spec = wildernessSupplySpec(state)
        if (spec?.singleWound) {
          const patient = command.members[0]
          const choices = patient && companyChoices(data, patient, readDraft())
          const resources = choices && currentResources(deriveCharacter(choices), choices.tracking)
          if (!resources || resources.hp === null || resources.maxHp === null || resources.hp <= 0 || resources.hp >= resources.maxHp) return
        }
        if (spec?.caravan || spec?.taste || spec?.winterClothes || spec?.feyForest || spec?.declineFatigue || spec?.stoneTouch || spec?.onFailure === 'hazard') {
          const draft = readDraft()
          const members = state.party.flatMap(id => {
            const choices = companyChoices(data, id, draft)
            const hero = choices && characterLink(id, choices)
            return hero && (spec.stoneTouch ? canFight(hero) : (hero.hp ?? 0) > 0) ? [hero] : []
          })
          if (spec.taste === 'water' || spec.stoneTouch ? command.members.some(id => !members.some(hero => hero.id === id))
            : members.length !== command.members.length || members.some(hero => !command.members.includes(hero.id))) return
          if (spec.winterClothes && command.actors.length !== members.filter(hero => !hero.winterClothes).length) return
          if (spec.feyForest) {
            const guides = members.filter(hero => isFeyAncestry(hero.ancestry))
            if (guides.length !== (command.feyGuides?.length ?? 0) || guides.some(hero => !command.feyGuides?.includes(hero.id))) return
          }
          const assistants = command.assistants ?? []
          if (assistants.some(id => !members.some(hero => hero.id === id && canFight(hero) && canHelpFrozenCaravan(hero)))) return
          if (command.actors.some(actor => !members.some(hero => {
            if (hero.id !== actor.id || spec.winterClothes && hero.winterClothes) return false
            if (spec.onFailure === 'hazard') return canFight(hero) && hero.detect === actor.difficulty
            const difficulty = spec.taste || spec.winterClothes || spec.stoneTouch ? hero.saves?.will : canFight(hero) ? hero.mightTest : undefined
            return difficulty != null && actor.difficulty === assistedDifficulty(difficulty, assistants.length)
          }))) return
        }
      }
      if (command.type === 'beginWildernessConflict' && state) {
        if (command.approach === 'duel') {
          const id = state.party[0]
          const choices = id ? companyChoices(data, id, readDraft()) : undefined
          if (!choices || !canFight(characterLink(id!, choices))) return
        }
        const spec = wildernessConflictSpec(state)
        const test = spec && conflictCheck(spec, command.approach)
        if (test) {
          const draft = readDraft()
          const profiles = state.party.flatMap(id => {
            const choices = companyChoices(data, id, draft)
            const member = choices && characterLink(id, choices)
            const difficulty = member && conflictActorDifficulty(member, test.attribute)
            return member && canFight(member) && difficulty != null ? [{ member, difficulty }] : []
          })
          const assistance = command.assistants ?? []
          if (assistance.some(id => !profiles.find(({ member }) => member.id === id)?.member.sneakTrained)
            || command.actors.length !== (test.everyone ? profiles.length : Math.min(1, profiles.length))
            || command.actors.some(actor => !profiles.some(({ member, difficulty }) =>
              member.id === actor.id && actor.difficulty === assistedDifficulty(difficulty + (test.difficultyIncrease ?? 0), assistance.length)))) return
        }
      }
      if (command.type === 'checkRoll' && command.roll.kind === 'wildernessSkill' && state
        && wildernessResult(state)?.number === 109 && !state.pending?.wolfMenaceKey) {
        const { actor, difficulty } = command.roll
        const choices = actor && companyChoices(data, actor, readDraft())
        const hero = actor && choices ? characterLink(actor, choices) : undefined
        if (!canFight(hero) || hero?.survival !== difficulty) return
      }
      if (command.type === 'miningCheck' || command.type === 'checkRoll' &&
        (command.roll.kind === 'miningReflex' || command.roll.kind === 'miningWill')) {
        const draft = readDraft()
        const actor = command.roll.actor
        const choices = actor && companyChoices(data, actor, draft)
        const hero = actor && choices ? characterLink(actor, choices) : undefined
        if (!hero) return
        if (command.type === 'miningCheck') {
          if (!canFight(hero) || !hero.pickaxe || hero.survival == null ||
            command.roll.difficulty !== miningDifficulty(hero.survival, command.assistants.length) ||
            command.assistants.some(id => {
              const helper = companyChoices(data, id, draft)
              const link = helper && characterLink(id, helper)
              return !canFight(link) || !link?.pickaxe || !link.survivalTrained
            })) return
        } else if (hero.saves?.[command.roll.kind === 'miningWill' ? 'will' : 'reflex'] !== command.roll.difficulty) return
      }
      if (state?.tunnel && (command.type === 'begin' && command.id === 'loseTunnel' || command.type === 'confirm' && state.pending?.id === 'loseTunnel')) {
        const draft = readDraft()
        if (state.party.some(id => {
          const choices = companyChoices(data, id, draft)
          return choices && (currentResources(deriveCharacter(choices), choices.tracking).hp ?? 0) > 0
        })) return
      }
      if (command.type === 'checkRoll' && command.roll.kind === 'challenge') {
        const { actor, skill, spell, difficulty, adjustment, challengeCast } = command.roll
        const scene = state && prompt(state)?.challenge
        const choices = actor && companyChoices(data, actor, readDraft())
        const hero = actor && choices && characterLink(actor, choices)
        const option = scene && hero && challengeOptions(scene, [hero]).find(option => option.id === (spell ? 'spell-' + spell : skill))
        const caster = option && option.actors[0]
        if (!option || !state || !caster || !state.party.includes(caster.id) || caster.skill !== skill || caster.difficulty !== difficulty
          || caster.challengeCast?.mana !== challengeCast?.mana || caster.challengeCast?.form !== challengeCast?.form) return
        const balance = Number(option.mode === 'favor') - Number(option.mode === 'hinder') + Number(!!caster.favorSource)
          - Number(!!caster.hindered) - skillHinderCount(state, actor)
        if (!command.roll.automatic && Math.sign(adjustment) !== Math.sign(balance)) return
      }
      if (command.type === 'checkRoll' && (command.roll.kind === 'settlementSearch' || command.roll.kind === 'settlementInfluence')) {
        const actor = command.roll.actor
        const choices = actor && companyChoices(data, actor, readDraft())
        const member = actor && choices ? characterLink(actor, choices) : undefined
        if (!canFight(member) || (command.roll.kind === 'settlementSearch' ? member?.detect : member?.influence) !== command.roll.difficulty) return
      }
      if (command.type === 'checkRoll' && command.roll.kind === 'sewerInfluence') {
        const actor = command.roll.actor
        const choices = actor && companyChoices(data, actor, readDraft())
        const hero = actor && choices ? characterLink(actor, choices) : undefined
        if (!canFight(hero) || hero?.influence !== command.roll.difficulty || sewerKin(hero?.ancestry) !== command.roll.kin) return
      }
      if (command.type === 'wildernessChoice' && command.fey && state) {
        const draft = readDraft()
        if (!state.party.some(id => {
          const choices = companyChoices(data, id, draft)
          return choices && isFeyAncestry(choices.ancestry)
            && (currentResources(deriveCharacter(choices), choices.tracking).hp ?? 0) > 0
        })) return
      }
      if ((command.type === 'tunnelChoice' || command.type === 'wildernessChoice' || command.type === 'sewerChoice' && command.choice === 'paid'
        || command.type === 'mediationTerms' && command.approach === 'trade') && command.payer && state) {
        const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
        if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
        const payer = command.payer
        const toll = command.type === 'mediationTerms' ? tradeConcession
          : command.type === 'tunnelChoice' ? tunnelEventAt(state)?.toll : command.type === 'wildernessChoice' ? (wildernessResult(state)?.number === 95 ? wandererPrice : scoutPrice) : sewerTollSilver
        const key = command.type === 'mediationTerms' ? 'concession-' + campaign.id.slice(0, 32) + '-' + campaign.commands.length
          : command.key ?? 'toll-' + campaign.id.slice(0, 40) + '-' + campaign.commands.length
        if (!toll) return
        const next = append(current, command.type === 'tunnelChoice' ? { type: 'tunnelChoice', payer, key }
          : command.type === 'wildernessChoice' ? { type: 'wildernessChoice', payer, key }
            : command.type === 'mediationTerms' ? command : { type: 'sewerChoice', choice: 'paid', payer, key })
        if (!next) return
        const draft = readDraft()
        const choices = companyChoices(data, payer, draft)
        if (!choices) return
        const paid = choices.tracking?.soloCombatReceipts?.includes(key)
        const { currency, hp } = currentResources(deriveCharacter(choices), choices.tracking)
        const updatedCampaign = replace(data, next)
        if (paid) return updatedCampaign
        if (!hp || currency < toll * coin.silver) return
        const updated = { ...choices, tracking: { ...choices.tracking, currency: currency - toll * coin.silver,
          soloCombatReceipts: [...choices.tracking?.soloCombatReceipts ?? [], key].slice(-4096) } }
        if (isLocalSheetLink(payer)) {
          encodeLibrary(updatedCampaign)
          return localSheet?.saveLinkedDraft(draft, updated) ? updatedCampaign : undefined
        }
        const content = serializeSheet(updated, english)
        if (!('backup' in readCharacterBackup(content))) return
        return { ...updatedCampaign, heroes: data.heroes.map(file => file.id === payer ? { ...file, content } : file) }
      }
      const mission = state && activeMission(state)
      const campaignIsCurrent = (library: Library) => {
        const current = library.campaigns.find(entry => entry.id === campaign.id && library.active === entry.id)
        return !!current && JSON.stringify(current.commands) === JSON.stringify(campaign.commands)
      }
      const saveInventory = (next: CampaignRecord, hero: string, receipt: string,
        change: (choices: Decisions) => Decisions | undefined) => {
        const draft = readDraft()
        const choices = companyChoices(data, hero, draft)
        if (!choices) return
        const updatedCampaign = replace(data, next)
        if (choices.tracking?.soloCombatReceipts?.includes(receipt)) return updatedCampaign
        const carried = change(choices)
        if (!carried) return
        const updated = carried.tracking?.soloCombatReceipts?.includes(receipt) ? carried : { ...carried, tracking: { ...carried.tracking,
          soloCombatReceipts: [...carried.tracking?.soloCombatReceipts ?? [], receipt].slice(-4096) } }
        if (isLocalSheetLink(hero)) {
          encodeLibrary(updatedCampaign)
          return localSheet?.saveLinkedDraft(draft, updated) ? updatedCampaign : undefined
        }
        const content = serializeSheet(updated, english)
        if (!('backup' in readCharacterBackup(content))) return
        return { ...updatedCampaign, heroes: data.heroes.map(file => file.id === hero ? { ...file, content } : file) }
      }
      const saveCompanyChanges = (next: CampaignRecord, members: readonly string[],
        change: (choices: Decisions, hero: string) => Decisions | undefined) => {
        const draft = readDraft()
        let updatedDraft = draft
        const contents = new globalThis.Map<string, string>()
        for (const hero of members) {
          const choices = companyChoices(data, hero, draft)
          if (!choices) return
          const updated = change(choices, hero)
          if (!updated) return
          if (updated === choices) continue
          if (isLocalSheetLink(hero)) updatedDraft = updated
          else {
            const content = serializeSheet(updated, english)
            if (!('backup' in readCharacterBackup(content))) return
            contents.set(hero, content)
          }
        }
        const updatedCampaign = { ...replace(data, next),
          heroes: data.heroes.map(file => contents.has(file.id) ? { ...file, content: contents.get(file.id)! } : file) }
        encodeLibrary(updatedCampaign)
        if (updatedDraft !== draft && !localSheet?.saveLinkedDraft(draft, updatedDraft)) return
        return updatedCampaign
      }
      if (command.type === 'bloodTrailMedicine') {
        if (!state || !campaignIsCurrent(data)) return
        const { roll, payer } = command
        const choices = roll.actor && companyChoices(data, roll.actor, readDraft())
        const medic = choices && characterLink(roll.actor!, choices)
        if (!medic || !canFight(medic) || medic.medicine !== roll.difficulty) return
        const key = 'aid-' + campaign.id.slice(0, 34) + '-' + campaign.commands.length
        const next = append(campaign, { ...command, key })
        return next && saveInventory(next, payer, key, sheet => useWoundSupply(sheet, { key, supply: 'bandage' }))
      }
      if (command.type === 'recordBloodTrail' || command.type === 'bloodTrailDie') {
        if (!state || !campaignIsCurrent(data)) return
        const trail = state.pending?.bloodTrail
        const roll = command.type === 'recordBloodTrail' ? state.pending?.check : trail?.medicine
        const face = command.type === 'bloodTrailDie' ? command.face : undefined
        const event = wildernessResult(state)?.number
        const charm = event === 93 && !!roll && checkPassed(roll)
        const silver = bloodTrailSilver(event, roll, face)
        const next = append(campaign, command)
        if (!next) return
        if ((!silver && !charm) || !roll?.actor || !trail?.aid) return replace(data, next)
        const key = 'reward-' + trail.aid.key
        return saveInventory(next, roll.actor, key, sheet => {
          const updated = charm ? collectFeyCharm(sheet, english) : sheet
          return updated && applySettlementEffect(updated, { silver, criticalLuck: roll.d20 === 20 ? true : undefined }, key)
        })
      }
      if (command.type === 'beginWolfTrap' || command.type === 'offerWolfRation' || command.type === 'offerHoundRation') {
        if (!state || !campaignIsCurrent(data)) return
        const choices = companyChoices(data, command.actor, readDraft())
        const hero = choices && characterLink(command.actor, choices)
        if (!hero || !canFight(hero)) return
        if (command.type === 'beginWolfTrap') {
          if (hero.mightTest !== command.difficulty) return
          const next = append(campaign, command)
          return next && replace(data, next)
        }
        const difficulty = command.type === 'offerHoundRation' ? houndTamingDifficulty : wolfTamingDifficulty
        if (hero.survival == null || difficulty(hero.survival) !== command.difficulty) return
        const key = 'ration-' + (campaign.origin ?? campaign.id).slice(0, 34) + '-' + campaign.commands.length
        const next = append(campaign, { ...command, key })
        return next && saveInventory(next, command.payer, key, choices => {
          const sheet = deriveCharacter(choices)
          const ration = sheet.gear.lines.find(line => line.item.id === 'rations' && line.carried > 0)
          const spent = ration && planInventoryChange(choices, sheet, { id: 'rations', carried: ration.carried - 1, quantity: ration.quantity - 1 })
          return spent && !spent.error ? { ...choices, ...spent.patch } : undefined
        })
      }
      if (command.type === 'settleWildernessConflict') {
        if (!state || !campaignIsCurrent(data)) return
        const transfer = wildernessConflictTransfer(state)
        const amount = transfer?.amount
        if (!transfer || amount === undefined) return
        const next = append(campaign, command)
        if (!next) return
        const hero = command.hero
        if (!hero) return replace(data, next)
        const key = 'road-' + (campaign.origin ?? campaign.id).slice(0, 32) + '-' + campaign.commands.length
        return saveInventory(next, hero, key, choices => {
          if (!canFight(characterLink(hero, choices))) return
          if (transfer.kind === 'silver') return applySettlementEffect(choices, { silver: amount }, key)
          if (transfer.kind === 'rations') return applyGatheredSupplies(choices, 'rations', amount, key)
          const materials = wildernessCraftMaterials(transfer)
          if (materials) return collectCraftingMaterials(choices, materials, english)
          const sheet = deriveCharacter(choices)
          if (transfer.kind === 'equipment') {
            const line = sheet.gear.lines.find(line => line.item.id === transfer.item && !line.metal)
            const inventory = planInventoryChange(choices, sheet, { id: transfer.item,
              quantity: (line?.quantity ?? 0) + amount, carried: (line?.carried ?? 0) + amount })
            if ('patch' in inventory) return { ...choices, ...inventory.patch }
            return
          }
          const note = 'Icemark · T16 · #87'
          const previous = sheet.gear.customItems.find(item => item.note === note && item.slots === 0)
          const name = previous?.name ?? (english ? 'Fowl meat' : 'Carne de ave')
          const inventory = planCustomInventoryChange(choices, sheet, { id: previous?.id, name, note, slots: 0,
            quantity: (previous?.quantity ?? 0) + amount, carried: (previous?.carried ?? 0) + amount })
          if ('patch' in inventory) return { ...choices, ...inventory.patch }
        })
      }
      if (command.type === 'miningReview' || command.type === 'confirm' && state?.pending?.id === 'mine' && !state.pending.tactical) {
        const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
        const resumed = current && replay(current.commands, current.icemarkReputation)
        const result = resumed && miningOutcome(resumed)
        const review = resumed?.pending?.mining?.review
        if (!current || !resumed || !result) return
        const gather = (choices: Decisions, recorded: { dust?: number; leaveFind?: true }) => {
          if (!result.ore || recorded.leaveFind) return choices
          const updated = addOre(choices, result.ore, result.quantity, english)
          return updated && recorded.dust !== undefined && resumed.pending?.faces
            ? addRuneDust(updated, resumed.pending.faces, recorded.dust) : updated
        }
        if (command.type === 'miningReview') {
          if (!campaignIsCurrent(data)) return
          const next = append(current, command)
          if (!next) return
          const choices = companyChoices(data, result.hero, readDraft())
          if (!choices || !gather(choices, command)) return
          const sheet = deriveCharacter(choices)
          const { hp, luck } = currentResources(sheet, choices.tracking)
          if (command.survive && (!hp || (luck ?? 0) <= 1 || result.damage - (trackedStatistics(sheet, choices.tracking).armor ?? 0) < hp)) return
          return replace(data, next)
        }
        if (!review) return
        const next = append(current, command)
        if (!next) return
        const members = result.fatigue ? resumed.party : [result.hero]
        return saveCompanyChanges(next, members, (choices, hero) => {
          const { key } = review
          if (choices.tracking?.soloCombatReceipts?.includes(key)) return choices
          let updated: Decisions | undefined = choices
          if (hero === result.hero) {
            updated = gather(choices, review)
            if (result.incident?.kind === 'pickaxe' && carriesPickaxe(deriveCharacter(choices))) updated = breakPickaxe(choices)
            if (updated && result.damage) {
              const sheet = deriveCharacter(updated)
              const { hp, luck } = currentResources(sheet, updated.tracking)
              if (hp == null) return
              const armor = trackedStatistics(sheet, updated.tracking).armor ?? 0
              const harm = Math.max(0, result.damage - armor)
              const currentLuck = luck ?? 0
              const survive = review.survive && hp > 0 && harm >= hp && currentLuck > 1
              updated = applyCombatEffect(updated, { key: key + '-damage', hero, hp, luck: currentLuck,
                nextHp: survive ? currentLuck - 1 : Math.max(0, hp - harm),
                nextLuck: currentLuck - Number(!!survive), loseFocus: harm > 0 && result.loseFocus ? true : undefined })
            }
          }
          return updated && applySettlementEffect(updated, { fatigue: result.fatigue || undefined,
            criticalLuck: hero === result.hero && result.critical ? true : undefined }, key)
        })
      }
      if (command.type === 'supplyReview' || command.type === 'supplyApply' || command.type === 'recoverStoneTouch') {
        const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
        const resumed = current && replay(current.commands, current.icemarkReputation)
        const draw = resumed?.pending?.wildernessSupply
        const outcome = resumed && wildernessSupplyReview(resumed)
        if (!current || !draw || !outcome) return
        if (command.type === 'recoverStoneTouch') {
          const next = append(current, command)
          return next && saveCompanyChanges(next, draw.members, choices => endStoneSleep(choices, command.key))
        }
        if (command.type === 'supplyApply') {
          const next = append(current, command)
          return draw.review && next && saveCompanyChanges(next, draw.members,
            (choices, hero) => applyWildernessSupply(choices, hero, outcome, draw.review!, english))
        }
        if (!campaignIsCurrent(data)) return
        const draft = readDraft()
        const losses: { hero: string; amount: number }[] = []
        let remaining = outcome.loot.spoiled
        for (const hero of draw.members) {
          if (!remaining) break
          const choices = companyChoices(data, hero, draft)
          if (!choices) return
          const amount = Math.min(remaining, carriedRations(choices))
          if (amount) losses.push({ hero, amount })
          remaining -= amount
        }
        const review = { ...command.review, losses: losses.length ? losses : undefined }
        for (const hero of draw.members) {
          const choices = companyChoices(data, hero, draft)
          if (!choices || !applyWildernessSupply(choices, hero, outcome, review, english)) return
        }
        const next = append(current, { type: 'supplyReview', review })
        return next && replace(data, next)
      }
      if (command.type === 'wardReact') {
        const pending = state?.pending
        const incoming = pending?.opposition?.turn?.incoming
        const board = pending?.tactical
        if (!state || !pending || !board || !campaignIsCurrent(data)) return
        const draft = readDraft()
        const protectedHeroes = wardedCombatants(board, pending).heroes
        const party = state.party.map((id, index) => {
          const choices = companyChoices(data, id, draft)
          const hero = choices && characterLink(id, withHeroSpellConditions(choices, pending.spellHeroConditions, index + 1))
          return hero && protectedHeroes.has(index + 1) ? { ...hero, armor: (hero.armor ?? 0) + 1 } : hero
        })
        const target = command.hit ? wardHitTarget(board, pending, command.hit, usesNativeTrollCombat(state), party)
          : incoming && canAmplifyWard(incoming) ? { type: 'hero' as const, id: incoming.hero } : undefined
        if (!target) return
        const reserved = command.hit ? reservedWardMana(pending, imbueManaActor(pending, state.party, activeImbues(state))) : undefined
        const options = wardReactionChoices(wardSources(board, pending, target), party, reserved)
        const caster = options.find(source => source.source === command.source)
        if (!caster) return
        const reaction = rollWardReaction(command, options, party, mistHindersHero(state, state.party[caster.actor - 1]))
        const next = reaction && append(campaign, { ...command, reaction })
        return next && replace(data, next)
      }
      if (command.type === 'spellParry') {
        const pending = state?.pending
        const incoming = pending?.opposition?.turn?.incoming
        const board = pending?.tactical
        if (!state || !board || !incoming || incoming.parry || !campaignIsCurrent(data)) return
        const draft = readDraft()
        const warded = wardedCombatants(board, pending).heroes
        const party = state.party.map((id, index) => {
          const choices = companyChoices(data, id, draft)
          const hero = choices && characterLink(id, choices)
          return hero && warded.has(index + 1) ? { ...hero, armor: (hero.armor ?? 0) + 1 } : hero
        })
        const defender = party[incoming.hero - 1]
        if (!defender || !canParrySpell(incoming, defender, activeImbues(state))
          || !spellParryTargets(board, incoming, party, pending.movement, pending.spellHeroConditions).some(target => target.token === command.target)) return
        const next = append(campaign, { ...command, roll: rollSpellParry(board, command.target, party) })
        if (next) return replace(data, next)
        return
      }
      if (command.type === 'imbuePrepare') {
        const pending = state?.pending
        const board = pending?.tactical
        const { imbue } = command
        if (!state || !board || !campaignIsCurrent(data)) return
        const draft = readDraft()
        const actor = state.party.indexOf(imbue.caster) + 1
        const saved = companyChoices(data, imbue.caster, draft)
        const choices = saved && withHeroSpellConditions(saved, pending.spellHeroConditions, actor)
        const bearer = imbue.wielder === imbue.caster ? choices : companyChoices(data, imbue.wielder, draft)
        if (!choices || !bearer) return
        const sheet = deriveCharacter(choices)
        const resources = castResources(sheet, choices)
        if (!canPrepareImbue(sheet, imbue.spell, resources)
          || !imbueWeapons(deriveCharacter(bearer)).some(weapon => weapon.id === imbue.weapon)
          || imbue.continual && !canKeepImbue(sheet, imbue.spell)) return
        if (!imbueBearerInSight(board, actor, state.party.indexOf(imbue.wielder) + 1, pending.movement)) return
        if (command.move) {
          const previous = activeImbues(state).find(entry => entry.caster === imbue.caster && entry.continual)
          const token = linkedToken(board, { id: actor, type: 'hero' })
          const rules = adjustCombatSpeed(movementRules(characterLink(imbue.caster, choices)), spellSpeed(pending.spellSpeeds, token?.id))
          if (!canChangeImbueWithMove(sheet, previous, imbue) || !rules.speed
            || rules.footing === 'dazed' || rules.footing === 'prone-dazed') return
        }
        const focus = pending.focusedSpells?.find(entry => entry.plan.actor === actor)
        if (focus && focusMatches(focus, choices.tracking?.concentration?.[0], choices.tracking?.soloFocusKey)
          && nextFocusReview(board, focus, pending.movement, resources.conditionIds?.includes('dazed'))) return
        const swordSorcery = !command.move && knowsSwordSorcery(sheet.heroClass?.id, sheet.level)
          ? swordSorceryUse(board, pending.movement, pending.opposition, actor, 'cast') : undefined
        const next = append(campaign, { ...command, swordSorcery, respectsWalls: true })
        return next && replace(data, next)
      }
      if (command.type === 'gearSwap') {
        const pending = state?.pending
        const board = pending?.tactical
        const actor = state?.party[command.actor - 1]
        if (!state || !board || !actor || !campaignIsCurrent(data)) return
        const token = linkedToken(board, { id: command.actor, type: 'hero' })
        const grip = token?.grip
        const choices = companyChoices(data, actor, readDraft())
        const equipped = choices && gearSwapDraft(choices, command.changes)
        const dropsGrip = grip?.kind === 'hero-grapple' && equipped && !weaponOptions(deriveCharacter(equipped)).some(weapon =>
          weapon.id === grip.weapon && weapon.skills.some(skill => skill.id === grip.skill && skill.grapple))
        const next = append(campaign, { ...command, releaseGrip: dropsGrip ? true : undefined })
        if (!next) return
        return saveInventory(next, actor, command.key, choices => {
          const hero = characterLink(actor, withHeroSpellConditions(choices, pending.spellHeroConditions, command.actor))
          if (!canFight(hero) || hero?.conditionIds?.includes('berserk') || hero?.name !== command.actorName || shakenInForest(state, actor)) return
          const rules = adjustCombatSpeed(movementRules(hero), spellSpeed(pending.spellSpeeds, token?.id))
          if (command.cost === 'move' && (!rules.speed || rules.footing === 'dazed' || rules.footing === 'prone-dazed')) return
          const focus = pending.focusedSpells?.find(entry => entry.plan.actor === command.actor)
          if (focus && focusMatches(focus, hero.casting?.focus, hero.casting?.focusKey)
            && nextFocusReview(board, focus, pending.movement, hero.conditionIds?.includes('dazed'))) return
          return equipped && gearChanged(choices, equipped) ? equipped : undefined
        })
      }
      if (command.type === 'combatUse') {
        const pending = state?.pending
        const board = pending?.tactical
        const actor = state?.party[command.actor - 1]
        if (!state || !board || !actor || !campaignIsCurrent(data)) return
        const choices = companyChoices(data, actor, readDraft())
        const hero = choices && characterLink(actor, withHeroSpellConditions(choices, pending?.spellHeroConditions, command.actor))
        if (!choices || !canFight(hero) || hero?.conditionIds?.includes('berserk') || shakenInForest(state, actor)) return
        const token = linkedToken(board, { id: command.actor, type: 'hero' })
        const rules = adjustCombatSpeed(movementRules(hero), spellSpeed(pending?.spellSpeeds, token?.id))
        if (command.cost === 'move' && (!rules.speed || rules.footing === 'dazed' || rules.footing === 'prone-dazed')) return
        const focus = pending.focusedSpells?.find(entry => entry.plan.actor === command.actor)
        if (focus && focusMatches(focus, hero?.casting?.focus, hero?.casting?.focusKey)
          && nextFocusReview(board, focus, pending.movement, hero?.conditionIds?.includes('dazed'))) return
        const plan = planCombatUse(choices, deriveCharacter(choices), command)
        if (!plan) return
        const next = append(campaign, plan.result)
        return next && replace(data, next)
      }
      if (command.type === 'combatUseApply') {
        const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
        if (!current) return
        const resumed = replay(current.commands, current.icemarkReputation)
        const action = resumed.pending?.itemUse
        if (!action || action.key !== command.key) return resumed.pending?.attacks?.some(entry => entry.gearKey === command.key) ? data : undefined
        const actor = resumed.party[action.actor - 1]
        const next = actor && append(current, command)
        if (!actor || !next) return
        return saveInventory(next, actor, command.key, choices => {
          const plan = planCombatUse(choices, deriveCharacter(choices), action, action.dice)
          return plan && plan.result.healed === action.healed && plan.result.restoredMana === action.restoredMana
            && plan.result.potency === action.potency ? plan.updated : undefined
        })
      }
      if (command.type === 'glyphApply' || command.type === 'glyphDrop') {
        const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
        if (!current) return
        const resumed = replay(current.commands, current.icemarkReputation)
        const glyph = command.type === 'glyphApply' ? resumed.pending?.glyphReview?.glyph
          : resumed.pending?.glyphs?.find(entry => entry.key === command.key)
        const actor = glyph && resumed.party[glyph.actor - 1]
        const next = glyph && actor && append(current, command)
        if (!glyph || glyph.key !== command.key || !actor || !next) return
        const review = resumed.pending?.glyphReview
        return command.type === 'glyphApply' && review
          ? saveInventory(next, actor, command.key, choices => payGlyph(choices, review.glyph))
          : saveInventory(next, actor, 'drop-' + glyph.key.slice(0, 55), choices => releaseGlyph(choices, glyph))
      }
      if (command.type === 'burnEnemyTurn') {
        const board = state?.pending?.tactical
        if (!board || !campaignIsCurrent(data)) return
        const enemy = board.enemies.find(entry => entry.id === command.actor)
        const rolls = rollBurnDice(enemyTurnBurnDice(board, state.pending?.movement, enemy))
        const next = rolls.length && append(campaign, { ...command, rolls })
        return next ? replace(data, next) : undefined
      }
      if (command.type === 'burnHeroTurn') {
        const board = state?.pending?.tactical
        if (!board || !campaignIsCurrent(data)) return
        const actor = state.party[command.actor - 1]
        const choices = actor && companyChoices(data, actor, readDraft())
        if (!choices) return
        const sheet = deriveCharacter(choices)
        const { hp } = currentResources(sheet, choices.tracking)
        const sludge = sludgeBurnDice(board, state.pending?.movement, { type: 'hero', id: command.actor }, sheet.draconicElement === 'acid' ? 'half' : undefined)
        const defender = { heroClass: sheet.heroClass?.id, level: sheet.level, form: gmHeroForm(board, command.actor) }
        const rolls = rollBurnDice([...heroBurnDice(choices.tracking?.conditions, sheet.draconicElement, defender), ...sludge])
        const next = hp && rolls.length && append(campaign, { ...command, name: choices.name, hp, rolls })
        return next ? replace(data, next) : undefined
      }
      if (command.type === 'burnHeroApply') {
        const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
        if (!current) return
        const resumed = replay(current.commands, current.icemarkReputation)
        const review = resumed.pending?.burnReview
        const board = resumed.pending?.tactical
        if (!board || !review || review.key !== command.key) return
        const actor = resumed.party[review.actor - 1]
        const next = actor && append(current, command)
        if (!actor || !next) return
        return saveInventory(next, actor, command.key, choices => {
          const { tracking } = choices
          const sheet = deriveCharacter(choices)
          const { hp } = currentResources(sheet, tracking)
          const sludge = sludgeBurnDice(board, resumed.pending?.movement, { type: 'hero', id: review.actor }, sheet.draconicElement === 'acid' ? 'half' : undefined)
          const defender = { heroClass: sheet.heroClass?.id, level: sheet.level, form: gmHeroForm(board, review.actor) }
          const latest = [...heroBurnDice(tracking?.conditions, sheet.draconicElement, defender), ...sludge]
          const legacy = [...heroBurnDice(tracking?.conditions, sheet.draconicElement), ...sludge]
          if (hp !== review.hp || !matchingBurnRolls(latest, review.rolls) && !matchingBurnRolls(legacy, review.rolls)) return
          const nextHp = Math.max(0, hp - burnDamage(review.rolls))
          return { ...choices, tracking: { ...tracking, hp: nextHp, conditions: applyHeroBurn(tracking?.conditions, review.rolls),
            ...(nextHp === 0 && { concentration: [], soloFocusKey: undefined }) } }
        })
      }
      if (command.type === 'mireVictim' || command.type === 'mireAttempt') {
        if (!state || !campaignIsCurrent(data)) return
        const draft = readDraft()
        const member = (id: string) => {
          const choices = companyChoices(data, id, draft)
          return choices && characterLink(id, choices)
        }
        const ready = state.party.flatMap(id => {
          const hero = member(id)
          return hero && canFight(hero) && hero.mightTest != null ? [hero] : []
        })
        if (command.type === 'mireVictim') {
          if (ready.length !== command.members.length || ready.some((hero, index) => hero.id !== command.members[index])) return
        } else {
          const victim = ready.find(hero => hero.id === state.pending?.hungryMire?.victim)
          if (victim?.mightTest == null || mireEscapeDifficulty(victim.mightTest, command.helpers.length) !== command.roll.difficulty
            || command.helpers.some(id => !canHelpMireEscape(ready.find(hero => hero.id === id)?.mightTest))) return
        }
        const next = append(campaign, command)
        return next && replace(data, next)
      }
      if (command.type === 'openMerchantChest') {
        if (!campaignIsCurrent(data)) return
        const choices = companyChoices(data, command.actor, readDraft())
        if (!choices || !canFight(characterLink(command.actor, choices))) return
        const next = append(campaign, command)
        return next && replace(data, next)
      }
      if (command.type === 'claimMerchantChest') {
        if (!state || !campaignIsCurrent(data)) return
        const { hero } = command
        if (!hero) {
          const next = append(campaign, command)
          return next && replace(data, next)
        }
        const payment = merchantChestReward(state.pending?.merchantChest)
        const key = 'merchant-chest-' + (campaign.origin ?? campaign.id).slice(0, 27) + '-' + campaign.commands.length
        const next = payment && append(campaign, { ...command, key })
        return next && saveInventory(next, hero, key, choices =>
          canFight(characterLink(hero, choices)) ? applyMerchantPayment(choices, payment, english) : undefined)
      }
      if (command.type === 'merchantDeal') {
        if (!state || !campaignIsCurrent(data)) return
        if (command.action === 'leave') {
          const next = append(campaign, command)
          return next && replace(data, next)
        }
        if (!command.hero) return
        const recorded = { ...command, key: 'market-' + makeId() }
        const payment = merchantPayment(state, recorded)
        const next = payment && append(campaign, recorded)
        return next && saveInventory(next, command.hero, recorded.key, choices => applyMerchantPayment(choices, payment, english))
      }
      if (command.type === 'banditWithdraw' && state) {
        if (!campaignIsCurrent(data) || !banditWithdrawalOptions(state).includes(command.actor)) return
        const id = state.party[command.actor - 1]
        if (!id) return
        const choices = companyChoices(data, id, readDraft())
        if (!choices || !canFight(characterLink(id, choices))) return
        const next = append(campaign, command)
        return next && saveCompanyChanges(next, [id], sheet => sheet.tracking?.concentration?.length || sheet.tracking?.soloFocusKey
          ? { ...sheet, tracking: { ...sheet.tracking, concentration: [], soloFocusKey: undefined } } : sheet)
      }
      if (command.type === 'treantRequest') {
        if (!campaignIsCurrent(data)) return
        const next = append(campaign, command)
        if (!next) return
        if (command.action === 'accept' || command.action === 'battle') return replace(data, next)
        if (command.action === 'collect') return saveCompanyChanges(next, [command.hero], choices =>
          (currentResources(deriveCharacter(choices), choices.tracking).hp ?? 0) > 0 ? collectTreantAxes(choices, command) : undefined)
        const members = [...new Set([command.hero, ...command.shares.map(share => share.hero)])]
        return saveCompanyChanges(next, members, (choices, id) =>
          (currentResources(deriveCharacter(choices), choices.tracking).hp ?? 0) > 0 ? deliverTreantAxes(choices, id, command) : undefined)
      }
      if (command.type === 'wolfMenace' && command.action === 'claim') {
        if (!campaignIsCurrent(data)) return
        const receipt = (campaign.origin ?? campaign.id).slice(0, 32) + '-' + command.key
        const next = append(campaign, { ...command, receipt })
        return next && saveInventory(next, command.hero, receipt, choices =>
          canFight(characterLink(command.hero, choices)) ? applySettlementEffect(choices, { silver: wolfMenaceReward }, receipt) : undefined)
      }
      if (command.type === 'lostChild') {
        if (!campaignIsCurrent(data)) return
        if (command.action !== 'deliver') {
          const next = append(campaign, command)
          return next && replace(data, next)
        }
        const silver = state?.lostChildren?.find(escort => escort.key === command.key)?.silver
        if (silver === undefined) return
        const next = append(campaign, command)
        const receipt = 'deliver-' + command.key
        return next && saveInventory(next, command.hero, receipt, choices =>
          (currentResources(deriveCharacter(choices), choices.tracking).hp ?? 0) > 0 ? applySettlementEffect(choices, { silver }, receipt) : undefined)
      }
      if (command.type === 'fieldDispatch') {
        if (command.action === 'arrive' || !campaignIsCurrent(data)) return
        const next = append(campaign, command)
        return next && saveInventory(next, command.hero, command.action + '-' + command.key,
          choices => applyFieldDispatch(choices, command.key, command.action === 'take', english))
      }
      if (command.type === 'meetTreant') {
        if (!state || !campaignIsCurrent(data)) return
        const event = wildernessResult(state)
        if (!isTreantHand(event?.number)) return
        const draft = readDraft()
        const travelers = state.party.flatMap(id => {
          const choices = companyChoices(data, id, draft)
          const hero = choices && characterLink(id, choices)
          return hero && canFight(hero) ? [hero] : []
        })
        const rescued = leastAgileTraveler(travelers)
        if (!rescued || rescued.id !== command.actor) return
        const fey = isFeyAncestry(rescued.ancestry)
        const greeted = event!.number === 115 ? state.iceguards?.includes(rescued.id) : fey
        if (!greeted && rescued.influence == null) return
        const next = append(campaign, { type: 'meetTreant', actor: rescued.id,
          difficulty: greeted ? undefined : rescued.influence!, fey: fey ? true : undefined })
        return next && replace(data, next)
      }
      if (command.type === 'sellDragonScales') {
        if (!state || !campaignIsCurrent(data)) return
        const { hero, item, amount, key } = command
        const choices = companyChoices(data, hero, readDraft())
        const scale = dragonScaleInventory(choices).find(entry => entry.key === item && entry.carried >= amount)
        const next = scale && append(campaign, { ...command, name: scale.name[0] })
        return next && saveInventory(next, hero, key, sheet => applyDragonScaleSale(sheet, item, amount))
      }
      if (command.type === 'resolveShackledStrength' && (command.decision === 'free' || command.decision === 'recruit')) {
        if (!state || !campaignIsCurrent(data)) return
        const { hero } = command
        const key = 'krakuul-ransom-' + (campaign.origin ?? campaign.id).slice(0, 37)
        const next = append(campaign, { ...command, key })
        return next && saveInventory(next, hero, key, choices =>
          canFight(characterLink(hero, choices)) ? applySettlementEffect(choices, { silver: -krakuulRansom }, key) : undefined)
      }
      if (command.type === 'giveBeggarRations') {
        if (!state || !campaignIsCurrent(data)) return
        const { hero, amount } = command
        const key = 'beggar-rations-' + (campaign.origin ?? campaign.id).slice(0, 25) + '-' + campaign.commands.length
        const next = append(campaign, { ...command, key })
        return next && saveInventory(next, hero, key, choices =>
          canFight(characterLink(hero, choices)) ? consumeRations(choices, deriveCharacter(choices), amount) : undefined)
      }
      if (command.type === 'rollPackLoss') {
        if (!state || !campaignIsCurrent(data)) return
        const { loss } = command
        const draft = readDraft()
        if (loss.members) {
          const present = state.party.filter(id => {
            const choices = companyChoices(data, id, draft)
            return choices && (characterLink(id, choices)?.hp ?? 0) > 0
          })
          if (present.length !== loss.members.length || present.some((id, index) => id !== loss.members?.[index])) return
        }
        const choices = companyChoices(data, loss.actor, draft)
        if (!choices || !(characterLink(loss.actor, choices)?.hp ?? 0)) return
        const slot = lostPackItem(choices, loss.face, loss.sides)
        if (!slot || slot.item?.id !== loss.item?.id) return
        const item = slot.item && { id: slot.item.id, name: slot.item.name }
        const recorded = { ...loss, item }
        const next = append(campaign, { type: 'rollPackLoss', loss: recorded })
        if (!next) return
        return item ? saveInventory(next, loss.actor, loss.key, sheet => removePackItem(sheet, recorded)) : replace(data, next)
      }
      if (command.type === 'resolveHollowTree') {
        if (!state || !campaignIsCurrent(data)) return
        const { hero } = command
        if (!hero) {
          const next = append(campaign, command)
          return next && replace(data, next)
        }
        const tree = state.pending?.hollowTree
        if (!tree) return
        const key = 'hollow-tree-' + (campaign.origin ?? campaign.id).slice(0, 27) + '-' + campaign.commands.length
        const next = append(campaign, { ...command, key })
        return next && saveInventory(next, hero, key, sheet => !canFight(characterLink(hero, sheet)) ? undefined
          : tree.face === 6 ? applySettlementEffect(sheet, { sickened: true }, key)
          : tree.silver !== undefined ? applyMerchantPayment(sheet, { silver: tree.silver }, english) : undefined)
      }
      if (command.type === 'roadMarketQuote') {
        if (!state || !campaignIsCurrent(data)) return
        const choices = companyChoices(data, command.hero, readDraft())
        const item = roadMarketInventory(choices).find(entry => entry.key === command.item)
        const next = choices && item && append(campaign, { ...command, name: item.name })
        return next && replace(data, next)
      }
      if (command.type === 'roadMarketSale') {
        const quote = state?.pending?.roadMarketQuote
        if (!quote || !campaignIsCurrent(data)) return
        const next = append(campaign, command)
        return next && saveInventory(next, quote.hero, command.key, choices => applyRoadMarketSale(choices, quote))
      }
      if (command.type === 'npcTrade') {
        if (!state || !campaignIsCurrent(data)) return
        const lot = roadsidePurchaseLot(state, command.lot)
        if (lot?.key === 'T19-mule') {
          const draft = readDraft()
          if (state.party.some(hero => ownsRoadMarketMule(companyChoices(data, hero, draft)))) return
        }
        const dwarves = isDwarvenRoadMarket(state)
        const key = dwarves ? 'dwarf-' + campaign.id.slice(0, 34) + '-' + campaign.commands.length : command.key
        const next = lot && append(campaign, { ...command, key })
        if (!lot || !next) return
        if (dwarves && !state.pending?.dwarvenHospitality) {
          const draft = readDraft()
          const members = state.party.filter(id => {
            const choices = companyChoices(data, id, draft)
            return id === command.hero || choices && (currentResources(deriveCharacter(choices), choices.tracking).hp ?? 0) > 0
          })
          return saveCompanyChanges(next, members, (choices, id) => {
            if (choices.tracking?.soloCombatReceipts?.includes(key)) return choices
            const updated = id === command.hero ? applyMerchantPayment(choices, { silver: -lot.silver, lot }, english) : choices
            return updated && applySettlementEffect(updated, { fatigue: -dwarvenHospitalityFatigue }, key)
          })
        }
        return saveInventory(next, command.hero, key, choices => {
          if (!lot.sell) return applyMerchantPayment(choices, { silver: -lot.silver, lot }, english)
          const sheet = deriveCharacter(choices)
          const paid = applyMerchantPayment(choices, { silver: lot.silver }, english)
          if (!paid) return
          const ration = lot.sell === 'rations' && sheet.gear.lines.find(line => line.item.id === 'rations' && line.carried > 0)
          const hide = lot.sell === 'hide' && sheet.gear.customItems.find(line =>
            line.carried > 0 && lot.name.some(name => name.toLocaleLowerCase() === line.name.trim().toLocaleLowerCase()))
          const planned = ration ? planInventoryChange(choices, sheet, { id: 'rations', carried: ration.carried - 1, quantity: ration.quantity - 1 })
            : hide ? planCustomInventoryChange(choices, sheet, { ...hide, carried: hide.carried - 1, quantity: hide.quantity - 1 })
              : undefined
          return planned && !planned.error ? { ...paid, ...planned.patch } : undefined
        })
      }
      if (command.type === 'npcResolve' && command.action === 'gift') {
        const quantity = state?.pending?.npc?.detail
        if (!quantity || !command.hero || !command.key || !campaignIsCurrent(data)) return
        const next = append(campaign, command)
        if (!next) return
        return saveInventory(next, command.hero, command.key, choices => {
          const sheet = deriveCharacter(choices)
          if (!currentResources(sheet, choices.tracking).hp) return
          const rations = sheet.gear.lines.find(line => line.item.id === 'rations')
          const planned = planInventoryChange(choices, sheet, { id: 'rations',
            quantity: (rations?.quantity ?? 0) + quantity, carried: (rations?.carried ?? 0) + quantity })
          return planned.error ? undefined : { ...choices, ...planned.patch }
        })
      }
      if (command.type === 'siteArrival' || command.type === 'settlementChoice' || command.type === 'settlementBail'
        || command.type === 'npcResolve' && (command.action === 'pay' || command.action === 'heal')) {
        if (!state || !campaignIsCurrent(data)) return
        const draft = readDraft()
        const fountain = command.type === 'siteArrival' && state.pending?.id === 'fountainVisit'
          ? siteEvent('fountain', command.face)?.result : undefined
        const robbery = command.type === 'settlementChoice' && command.accept && settlementEventAt(state)?.id === 'thieves'
        const key = command.type === 'siteArrival' || command.type === 'npcResolve' ? command.key
          : robbery ? 'theft-' + (campaign.origin ?? campaign.id).slice(0, 20) + '-' + state.minute.toString(36) + '-' + state.current
          : 'settlement-' + makeId()
        if (!key) return
        const recorded = { ...command, key }
        if (recorded.type === 'settlementChoice' && robbery) {
          const stolen: NonNullable<typeof recorded.stolen> = []
          for (const hero of state.party) {
            const choices = companyChoices(data, hero, draft)
            if (!choices) return
            const silver = robbedSilver(choices, key)
            if (silver > 0) stolen.push({ hero, silver })
          }
          recorded.stolen = stolen
        }
        if (recorded.type === 'settlementChoice' && recorded.accept && settlementEventAt(state)?.id === 'siege') {
          const leader = state.party.find(id => {
            const choices = companyChoices(data, id, draft)
            return choices && canFight(characterLink(id, choices))
          })
          const choices = leader && companyChoices(data, leader, draft)
          if (!leader || !choices || !choices.ancestry) return
          recorded.hero = leader
          recorded.siegeAncestry = choices.ancestry
        }
        const reviewed = recorded.type === 'settlementChoice' ? planSettlementEvent(state, recorded) : undefined
        if (recorded.type === 'settlementChoice' && !reviewed) return
        const next = append(campaign, recorded)
        if (!next) return
        if (recorded.type === 'settlementChoice' && recorded.hero) {
          const selected = companyChoices(data, recorded.hero, draft)
          if (!selected || !currentResources(deriveCharacter(selected), selected.tracking).hp) return
        }
        if (reviewed?.skirmish && reviewed.skirmish.cause !== 'siege') {
          const living = state.party.filter(id => {
            const choices = companyChoices(data, id, draft)
            return choices && (currentResources(deriveCharacter(choices), choices.tracking).hp ?? 0) > 0
          })
          if (living.length !== reviewed.skirmish.companySize) return
        }
        const npcAmount = state.pending?.npc?.detail ?? 0
        const effects: Record<string, Parameters<typeof applySettlementEffect>[1]> = recorded.type === 'settlementBail' ? { [recorded.payer]: { silver: -bailSilver } }
          : recorded.type === 'npcResolve' ? recorded.action === 'pay' && recorded.hero ? { [recorded.hero]: { silver: -npcAmount } }
            : Object.fromEntries(state.party.map(hero => [hero, { hp: npcAmount }]))
            : reviewed?.effects ?? {}
        const affected = fountain ? state.party : Object.keys(effects)
        return saveCompanyChanges(next, affected, (choices, hero) => {
          const effect = effects[hero]
          const receipt = effect?.involuntary && effect.silver ? key + '-stolen-' + -effect.silver : key
          return fountain === 'heal' || fountain === 'fatigue' ? applyFountainEffect(choices, fountain, receipt)
            : applySettlementEffect(choices, effect!, receipt)
        })
      }
      if (command.type === 'focusDrop') {
        const focus = state?.pending?.focusedSpells?.find(entry => entry.key === command.source)
        const hero = focus && state?.party[focus.plan.actor - 1]
        if (!focus || !hero || !campaignIsCurrent(data)) return
        const next = append(campaign, command)
        return next && saveInventory(next, hero, 'focus-end-' + focus.key.slice(5, 53), choices => releaseFocus(choices, focus))
      }
      const saveCargo = (next: CampaignRecord, hero: string, key: string, operation: 'take' | 'bless' | 'return') =>
        saveInventory(next, hero, operation + '-' + key, choices =>
          operation === 'take' && !canFight(characterLink(hero, choices)) ? undefined : applyWeaponSack(choices, key, operation, english))
      const saveWager = (next: CampaignRecord, hero: string, key: string, silver: number) =>
        saveInventory(next, hero, key, choices => {
          const currency = currentResources(deriveCharacter(choices), choices.tracking).currency + silver * coin.silver
          if (currency >= 0) return { ...choices, tracking: { ...choices.tracking, currency } }
        })
      if (command.type === 'xryBet') {
        if (!state || !campaignIsCurrent(data)) return
        const choices = companyChoices(data, command.hero, readDraft())
        if (!choices || !canFight(characterLink(command.hero, choices))) return
        const key = 'xry-' + campaign.id.slice(0, 32) + '-' + campaign.commands.length
        const next = append(campaign, { ...command, key })
        if (!next) return
        return xryTournamentAt(state) ? replace(data, next) : saveWager(next, command.hero, key, -command.silver)
      }
      if (command.type === 'weaponCargo') {
        if (command.action !== 'take' || !campaignIsCurrent(data)) return
        const key = 'weapons-' + campaign.id.slice(0, 32) + '-' + state!.missions.length
        const next = append(campaign, { ...command, key })
        return next && saveCargo(next, command.hero, key, 'take')
      }
      if (command.type === 'plunderCargo') {
        if (mission?.kind !== 'palacePlunder' || !campaignIsCurrent(data)) return
        const key = 'plunder-' + campaign.id.slice(0, 32) + '-' + state!.missions.length
        const next = append(campaign, { ...command, key })
        return next && saveInventory(next, command.hero, 'take-' + key, choices =>
          canFight(characterLink(command.hero, choices)) ? applyPlunder(choices, key, true, english) : undefined)
      }
      if (command.type === 'relicCustody') {
        const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
        if (!current || mission?.kind !== 'forbiddenRelic' || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
        const take = command.action === 'take'
        const key = take ? 'relic-' + campaign.id.slice(0, 32) + '-' + state!.missions.length : mission.relic?.key
        if (!key) return
        const next = append(current, { ...command, key })
        if (!next) return
        const hero = command.hero
        const draft = readDraft()
        const choices = companyChoices(data, hero, draft)
        if (!choices || !(take ? canFight(characterLink(hero, choices)) : state!.party.some(id => {
          const member = companyChoices(data, id, draft)
          return !!member && canFight(characterLink(id, member))
        }))) return
        const receipt = command.action + '-' + key
        const updatedCampaign = replace(data, next)
        if (choices.tracking?.soloCombatReceipts?.includes(receipt)) return updatedCampaign
        const carried = applyForbiddenRelic(choices, key, take, english)
        if (!carried) return
        const updated = { ...carried, tracking: { ...carried.tracking,
          soloCombatReceipts: [...carried.tracking?.soloCombatReceipts ?? [], receipt].slice(-4096) } }
        if (isLocalSheetLink(hero)) {
          encodeLibrary(updatedCampaign)
          return localSheet?.saveLinkedDraft(draft, updated) ? updatedCampaign : undefined
        }
        const content = serializeSheet(updated, english)
        if (!('backup' in readCharacterBackup(content))) return
        return { ...updatedCampaign, heroes: data.heroes.map(file => file.id === hero ? { ...file, content } : file) }
      }
      if (command.type === 'checkRoll' && command.roll.kind === 'ulrokTracks') {
        const actor = command.roll.actor
        const choices = actor && companyChoices(data, actor, readDraft())
        const hero = actor && choices ? characterLink(actor, choices) : undefined
        if (!hero || hero.survival !== command.roll.difficulty) return
      }
      if (command.type === 'checkRoll' && command.roll.kind === 'foraging' && state && usesForagingSickle(state)) {
        const draft = readDraft()
        const actor = command.roll.actor
        const choices = actor && companyChoices(data, actor, draft)
        const hero = actor && choices ? characterLink(actor, choices) : undefined
        if (!canFight(hero) || !hero?.sickle || hero.survival !== command.roll.difficulty
          || command.forageAssistants?.some(id => {
            const member = companyChoices(data, id, draft)
            const link = member && characterLink(id, member)
            return !canFight(link) || !link?.sickle || !link.survivalTrained
          })) return
      }
      if (command.type === 'checkRoll' && command.roll.kind === 'mediation') {
        const actor = command.roll.actor
        const choices = actor && companyChoices(data, actor, readDraft())
        const hero = actor && choices ? characterLink(actor, choices) : undefined
        if (!canFight(hero) || hero?.[mediationSkill(state?.pending?.mediationTerms)] !== command.roll.difficulty) return
      }
      const action = command.type === 'begin' ? command.id : command.type === 'confirm' ? state?.pending?.id : undefined
      const beginsBattle = command.type === 'begin' && (isContractBattle(command.id) || command.id === 'dungeonContractBattle')
      const capture = state && action === 'fugitiveBattle' && !state.pending?.resolution && fugitiveSurrenderReady(state)
      if (state && (mission?.kind === 'recovery' || mission?.kind === 'purge' || mission?.kind === 'iceMawAttack' || mission?.kind === 'rimehornHunt' || mission?.kind === 'infestation' || mission?.kind === 'justice' || mission?.kind === 'iceTrolls' || mission?.kind === 'wolves' || mission?.kind === 'redDragons' || mission?.kind === 'fugitive' || mission?.kind === 'missingPerson' || mission?.kind === 'caravan' || mission?.kind === 'lostPet' || mission?.kind === 'graveyard' || mission?.kind === 'mediation' || mission?.kind === 'forbiddenRelic' || mission?.kind === 'cursedSite' || mission?.kind === 'fallenWarrior' || mission?.kind === 'ulrokRescue' || mission?.kind === 'mountainBounty' || mission?.kind === 'escort' && mission.sacred || isDungeonMission(mission))
        && (beginsBattle || action === 'recoveryLoot' || action === 'caravanRecovery' || action === 'releasePrisoners' || action === 'success' || action === 'escortArrival' || action === 'fugitiveSearch' || capture)) {
        const draft = readDraft()
        const living = state.party.filter(id => {
          const choices = companyChoices(data, id, draft)
          return choices && (currentResources(deriveCharacter(choices), choices.tracking).hp ?? 0) > 0
        }).length
        if (!living || beginsBattle && command.companySize !== living) return
      }
      if (command.type === 'wakeSleeper') {
        const pending = state?.pending
        const board = pending?.tactical
        const actor = state?.party[command.actor - 1]
        const choices = actor && companyChoices(data, actor, readDraft())
        if (!board || !pending || !actor || !choices || !campaignIsCurrent(data)) return
        const hero = characterLink(actor, withHeroSpellConditions(choices, pending.spellHeroConditions, command.actor))
        if (!hero || !canFight(hero) || hero.conditionIds?.includes('berserk')) return
        const focus = pending.focusedSpells?.find(entry => entry.plan.actor === command.actor)
        if (focus && focusMatches(focus, hero.casting?.focus, hero.casting?.focusKey)
          && nextFocusReview(board, focus, pending.movement, hero.conditionIds?.includes('dazed'))) return
      }
      if (command.type === 'webStrike') {
        const record = data.campaigns.find(entry => entry.id === campaign.id && entry.id === data.active)
        if (!record || JSON.stringify(record.commands) !== JSON.stringify(campaign.commands)) return
        const resumed = replay(record.commands, record.icemarkReputation)
        const pending = resumed.pending
        const board = pending?.tactical
        const actor = command.plan.actor
        const id = resumed.party[actor - 1]
        const draft = readDraft()
        const sheet = id && companyChoices(data, id, draft)
        const target = board?.tokens.find(token => token.id === command.plan.target && token.web)
        if (!id || !sheet || !board || !target || !pending || command.damage) return
        if (shakenInForest(resumed, id)) return
        const choices = withHeroSpellConditions(sheet, pending.spellHeroConditions, actor)
        const plan = webAttackOptions(board, pending.movement, target, actor, choices)
          .find(plan => JSON.stringify(plan) === JSON.stringify(command.plan))
        if (!plan) return
        const attempt = webAttackRoll({ ...command, plan })
        const next = append(record, { ...command, plan, damage: rollAttackDamage(attempt) })
        const updated = applyAttackToSheet(sheet, attempt)
        return next && updated && commitCombatSheets(data, next, draft, updated === sheet ? new globalThis.Map() : new globalThis.Map([[id, updated]]))
      }
      if (command.type === 'mesmerAction' && state?.pending?.tactical) {
        const { decision, token } = command
        const { tactical, spellHeroConditions } = state.pending
        const marker = tactical.tokens.find(marker => marker.id === token)
        if (!marker) return
        const actor = marker.heroId
        const victim = decision.kind === 'attack' ? tactical.tokens.find(target => target.id === decision.target)?.heroId : undefined
        const draft = readDraft()
        if (decision.kind === 'breath') {
          const enemy = tactical.enemies.find(enemy => enemy.id === marker.enemyId)
          const target = tactical.tokens.find(token => token.id === decision.target)
          const record = data.campaigns.find(entry => entry.id === campaign.id && entry.id === data.active)
          if (!enemy || !target || !record || JSON.stringify(record.commands) !== JSON.stringify(campaign.commands)) return
          const heroes = state.party.flatMap((id, index) => {
            const choices = companyChoices(data, id, draft)
            return choices && (currentResources(deriveCharacter(choices), choices.tracking).hp ?? 0) > 0 ? [index + 1] : []
          })
          const plan = compelledDragonBreath(tactical, state.pending.opposition, enemy, target, soloDragonColor(state), new Set(heroes), state.pending.movement)
          if (!plan) return
          const dice = plan.kind === 'release' ? rollQuickDice([{ sides: 6, count: plan.area.acid ? 1 : 2 }]).groups[0]!.dice.map(chain => chain[0]!) : undefined
          const next = append(record, { ...command, decision: { ...decision, heroes, dice } })
          return next && replace(data, next)
        }
        if (actor !== undefined) {
          const id = state.party[actor - 1]
          const choices = id && companyChoices(data, id, draft)
          const hero = id && choices && characterLink(id, withHeroSpellConditions(choices, spellHeroConditions, actor))
          if (!hero || !id || !choices || !canFight(hero) || decision.kind === 'move' && JSON.stringify(movementRules(hero)) !== JSON.stringify(decision.step.rules)) return
          if (decision.kind === 'drop' || decision.kind === 'pickup') {
            if (hero.conditionIds?.includes('berserk')) return
            const item = decision.kind === 'drop' ? decision.item : tactical.tokens.find(token => token.id === decision.target)?.item
            const updated = item && changeMesmerInventory(choices, item, decision.kind === 'drop' ? -1 : 1)
            const record = data.campaigns.find(entry => entry.id === campaign.id && entry.id === data.active)
            if (!updated || !record || JSON.stringify(record.commands) !== JSON.stringify(campaign.commands)) return
            const next = append(record, command)
            return next && commitCombatSheets(data, next, draft, new globalThis.Map([[id, updated]]))
          }
        }
        if (victim !== undefined) {
          const id = state.party[victim - 1]
          const choices = id && companyChoices(data, id, draft)
          if (!id || !choices || !(currentResources(deriveCharacter(choices), choices.tracking).hp ?? 0)) return
          if (decision.kind === 'attack' && decision.heroPlan) {
            const sourceId = actor && state.party[actor - 1]
            const source = sourceId && companyChoices(data, sourceId, draft)
            const target = tactical.tokens.find(token => token.id === decision.target)!
            const hero = characterLink(id, withHeroSpellConditions(choices, spellHeroConditions, victim))
            if (!hero) return
            const warded = wardedCombatants(tactical, state.pending).heroes.has(victim)
            const defender = warded ? { ...hero, armor: (hero.armor ?? 0) + 1 } : hero
            const plan = source && actor && heroMesmerAttackOptions(tactical, marker, target,
              withHeroSpellConditions(source, spellHeroConditions, actor), defender, state.pending.movement)
              .find(plan => JSON.stringify(plan) === JSON.stringify(decision.heroPlan))
            if (!sourceId || !source || !plan) return
            const record = data.campaigns.find(entry => entry.id === campaign.id && entry.id === data.active)
            if (!record || JSON.stringify(record.commands) !== JSON.stringify(campaign.commands)) return
            const next = append(record, command)
            const updated = applyAttackToSheet(source, { key: decision.key, plan: { ...plan, knack: false, forcedCrit: false }, d20: [1] })
            return next && updated && commitCombatSheets(data, next, draft, updated === source ? new globalThis.Map() : new globalThis.Map([[sourceId, updated]]))
          }
        }
      }
      if (command.type === 'combatMove' || command.type === 'combatRush') {
        const pending = state?.pending
        const board = pending?.tactical
        if (!board || !pending) return
        const { actor, token: asToken } = command.step
        const token = asToken ? board.tokens.find(token => token.id === actor) : linkedToken(board, { id: actor, type: 'hero' })
        if (!token) return
        const id = !asToken && state?.party[actor - 1]
        const draft = readDraft()
        const choices = id && companyChoices(data, id, draft)
        const member = id && choices ? characterLink(id, withHeroSpellConditions(choices, pending.spellHeroConditions, actor)) : undefined
        const focus = member && pending.focusedSpells?.find(entry => entry.plan.actor === actor)
        if (member && focus && focusMatches(focus, member.casting?.focus, member.casting?.focusKey)
          && nextFocusReview(board, focus, pending.movement, member.conditionIds?.includes('dazed'))) return
        const blink = blinkSpellActive(board, pending, token)
        const rules = asToken ? tokenMovementRules(board, token, blink) : member && movementRules(member, blink, gmHeroForm(board, actor))
        if (!rules || JSON.stringify(rules) !== JSON.stringify(command.step.rules)) return
        if (command.type === 'combatMove' && command.step.pushEnemy !== undefined) {
          if (!state || member?.heroClass !== 'vanguard' || !choices || command.impact) return
          const current = data.campaigns.find(entry => entry.id === campaign.id && entry.id === data.active)
          if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
          const target = command.step.pushEnemy
          const moved = combatStep(board, pending.movement, command.step, spellSpeed(pending.spellSpeeds, token.id))
          if (!moved) return
          if (!moved.impact) {
            const next = append(current, { type: 'combatMove', step: command.step })
            return next && replace(data, next)
          }
          const weapon = crowdImpactWeapons(weaponOptions(deriveCharacter(choices))).find(option => option.id === command.pushWeapon)
          if (!weapon) return
          const warded = wardedCombatants(board, pending)
          const victims = crowdImpactTokens(moved.board, target, moved.impact).flatMap(marker => marker.heroId !== undefined ? [marker.heroId] : [])
          const sheets = new globalThis.Map<string, Decisions>()
          const heroes = victims.flatMap(actor => {
            const id = state.party[actor - 1]
            const sheet = id && companyChoices(data, id, draft)
            const ally = sheet && characterLink(id!, sheet)
            if (!sheet || !ally || ally.hp === null) return []
            sheets.set(ally.id, sheet)
            return [{ actor, name: ally.name, hp: ally.hp, armor: (ally.armor ?? 0) + Number(warded.heroes.has(actor)) }]
          })
          if (victims.length !== heroes.length) return
          const impact = rollCrowdImpact(moved.board, target, moved.impact, 'attack-' + makeId(), weapon, heroes)
          const collision = applyCrowdImpact(moved.board, target, moved.impact, impact, warded.enemies)
          if (!collision) return
          const next = append(current, { type: 'combatMove', step: command.step, impact })
          if (!next) return
          for (const victim of collision.heroDamage) {
            const id = state.party[victim.actor - 1]!
            const sheet = sheets.get(id)!
            const luck = currentResources(deriveCharacter(sheet), sheet.tracking).luck ?? 0
            const updated = applyCombatEffect(sheet, { key: impact.key, hero: id, hp: victim.hp, nextHp: victim.after, luck, nextLuck: luck })
            if (!updated) return
            if (updated === sheet) sheets.delete(id)
            else sheets.set(id, updated)
          }
          return commitCombatSheets(data, next, draft, sheets)
        }
      }
      if (command.type === 'consecrateWeapons') {
        const draft = readDraft()
        for (const { hero, weapon } of command.weapons) {
          const choices = companyChoices(data, hero, draft)
          if (!choices) return
          const sheet = deriveCharacter(choices)
          if (!currentResources(sheet, choices.tracking).hp || !weaponOptions(sheet).some(option => option.id === weapon)) return
        }
      }
      if (command.type === 'recruitDecline' && hasRecruitPayment(data, command.offer)) return
      if (command.type === 'childMedicine') {
        const choices = command.roll.actor && companyChoices(data, command.roll.actor, readDraft())
        if (!choices) return
        const sheet = deriveCharacter(choices)
        if (!currentResources(sheet, choices.tracking).hp || !woundSupplies(sheet, 'bandage').length
          || sheet.skillList.find(skill => skill.id === 'medicine')?.difficulty !== command.roll.difficulty
          || choices.tracking?.conditions?.some(condition => ['incapacitated', 'unconscious', 'paralyzed'].includes(condition.id))) return
      }
      if (command.type === 'doorCheck') {
        const choices = command.roll.actor && companyChoices(data, command.roll.actor, readDraft())
        if (!choices) return
        const sheet = deriveCharacter(choices)
        if (!currentResources(sheet, choices.tracking).hp || check(sheet.attributes.might, false) !== command.roll.difficulty
          || choices.tracking?.conditions?.some(condition => ['incapacitated', 'unconscious', 'paralyzed'].includes(condition.id))) return
      }
      if (command.type === 'checkRoll' && command.roll.kind === 'lockpick') {
        const choices = command.roll.actor && companyChoices(data, command.roll.actor, readDraft())
        if (!choices) return
        const sheet = deriveCharacter(choices)
        if (!currentResources(sheet, choices.tracking).hp || !carriedLockpicks(sheet)
          || covertSkillDifficulty(sheet, 'finesse') !== command.roll.difficulty
          || choices.tracking?.conditions?.some(condition => ['incapacitated', 'unconscious', 'paralyzed'].includes(condition.id))) return
        const next = append(campaign, { ...command, spareLockpick: sheet.countPerk('master-breaker') ? true : undefined })
        return next && replace(data, next)
      }
      const campCheck = command.type === 'checkRoll' && command.roll.kind === 'dungeonRest'
      const herdCheck = command.type === 'checkRoll' && command.roll.kind === 'herdCare'
      const forageCheck = command.type === 'checkRoll' && command.roll.kind === 'foraging'
      const tunnelCheck = command.type === 'checkRoll' && command.roll.kind === 'tunnelCamp'
      const fugitiveCheck = command.type === 'checkRoll' && command.roll.kind === 'fugitiveDetect'
      if (command.type === 'checkRoll' && (campCheck || herdCheck || forageCheck || tunnelCheck || fugitiveCheck || command.roll.kind === 'roomSearch' || command.roll.kind === 'disarm')) {
        const choices = command.roll.actor && companyChoices(data, command.roll.actor, readDraft())
        if (!choices) return
        const sheet = deriveCharacter(choices)
        const skillId = campCheck || herdCheck || forageCheck || tunnelCheck ? 'survival' : command.roll.kind === 'disarm' ? 'finesse' : 'detect'
        const difficulty = skillId === 'finesse' ? covertSkillDifficulty(sheet, skillId) : sheet.skillList.find(skill => skill.id === skillId)?.difficulty
        if (!currentResources(sheet, choices.tracking).hp || difficulty !== command.roll.difficulty
          || (campCheck || herdCheck || forageCheck || tunnelCheck || fugitiveCheck || command.roll.kind === 'disarm') && choices.tracking?.conditions?.some(condition => ['incapacitated', 'unconscious', 'paralyzed'].includes(condition.id))) return
      }
      if (command.type === 'checkRoll' && command.roll.kind === 'hunting' && state?.pending?.contractHunt) {
        const choices = command.roll.actor && companyChoices(data, command.roll.actor, readDraft())
        if (!choices || !weaponOptions(deriveCharacter(choices)).some(weapon => isHuntingBow(weapon.id))) return
      }
      if (command.type === 'closeSession' && command.party.length) {
        const draft = readDraft()
        const eligible = command.party.every(id => {
          const choices = companyChoices(data, id, draft)
          return !!choices && choices.progress?.method !== 'destiny'
        })
        if (!eligible) return
      }
      const completedQuest = command.type === 'confirm' && state?.pending
        && (['success', 'dragonClaim'].includes(state.pending.id) || willCompleteXry(state))
      const dragonSilver = command.type === 'confirm' && state?.pending?.id === 'dragonBattle'
        && state.pending.resolution?.ending === 'victory' && dragonTreasure(state.pending.dragonSpoils ?? []).silver > 0
      const roomEvent = command.type === 'confirm' && state?.pending?.survey?.event
      const recorded: Command = command.type === 'checkRoll' && command.roll.kind === 'disarm' ? { ...command, pressureKey: 'trap-' + makeId() }
        : command.type === 'doorCheck' || campCheck ? { ...command, pressureKey: 'tension-' + makeId() }
        : command.type === 'beginLockpick' ? { ...command, key: 'lock-' + makeId() }
        : command.type === 'secretSleeper' ? { ...command, key: 'sleeper-' + makeId() }
        : completedQuest ? { ...command, sessionXp: true, rewardId: makeId() }
        : dragonSilver ? { ...command, rewardId: makeId() }
          : roomEvent && doublesDungeonTension(rollPercentile(roomEvent)) ? { type: 'confirm', tensionEvent: true } : command
      const appended = append(campaign, recorded)
      const next = (command.type === 'fugitiveRelocate' || command.type === 'missingEscort') && appended ? append(appended, { type: 'confirm' }) : appended
      if (!next) return
      if (command.type === 'confirm' && state?.pending?.resolution?.ending === 'escape'
        && (hasTerritorialEncounter(state.pending) || isBanditChallenge(state))) {
        if (!campaignIsCurrent(data)) return
        const receipt = 'territorial-flight-' + (campaign.origin ?? campaign.id).slice(0, 27) + '-' + campaign.commands.length
        return saveCompanyChanges(next, state.party, choices => applyFlightFatigue(choices, receipt))
      }
      if (command.type === 'confirm' && state?.pending?.mistLoot?.hero) {
        const { mistLoot: { hero }, mistSpoils } = state.pending
        if (!mistSpoils || !campaignIsCurrent(data)) return
        const receipt = 'mist-loot-' + (campaign.origin ?? campaign.id).slice(0, 30) + '-' + campaign.commands.length
        return saveInventory(next, hero, receipt, choices =>
          canFight(characterLink(hero, choices)) ? collectMistTreasure(choices, mistSpoils, english) : undefined)
      }
      if (command.type === 'confirm' && state?.pending?.id === 'dragonBattle' && state.pending.dragonLoot?.hero) {
        const { dragonLoot: { hero }, dragonSpoils } = state.pending
        const dragon = dragonBattleAt(state)
        if (!dragon || !hero || !dragonSpoils || !campaignIsCurrent(data)) return
        const receipt = 'dragon-loot-' + (campaign.origin ?? campaign.id).slice(0, 27) + '-' + dragon.id + '-' + (dragon.loot?.length ?? 0)
        return saveInventory(next, hero, receipt, choices =>
          canFight(characterLink(hero, choices)) ? collectDragonTreasure(choices, dragonSpoils, english, false) : undefined)
      }
      if (command.type === 'confirm' && state?.pending?.id === 'forage' && state.pending.face === 7
        && usesForagingSickle(state) && state.pending.check?.actor) {
        if (!campaignIsCurrent(data)) return
        const key = 'broken-sickle-' + campaign.id.slice(0, 28) + '-' + campaign.commands.length
        return saveInventory(next, state.pending.check.actor, key, choices =>
          carriesSickle(deriveCharacter(choices)) ? changeSickle(choices, false, english) : choices)
      }
      if (command.type === 'confirm' && state?.pending?.id === 'xry') {
        if (!campaignIsCurrent(data)) return
        const wager = state.pending.xryWager
        if (wager && !xryTournamentAt(state) && xryMatch(state.pending.faces)?.result === 'win') {
          return saveWager(next, wager.hero, 'win-' + wager.key, wager.silver * 2)
        }
      }
      if (command.type === 'confirm' && state?.pending?.id === 'success' && mission?.kind === 'palacePlunder') {
        if (!campaignIsCurrent(data) || !mission.plunder) return
        const { hero, key } = mission.plunder
        return saveInventory(next, hero, 'return-' + key, choices => applyPlunder(choices, key, false, english))
      }
      if (command.type === 'confirm' && mission?.kind === 'weaponBlessing') {
        if (!campaignIsCurrent(data)) return
        if (state?.pending?.id === 'success' && mission.cargo) {
          return saveCargo(next, mission.cargo.hero, mission.cargo.key, 'return')
        }
        if (mission.cargo && !mission.objectiveDone) {
          const cargo = weaponBlessingAt(replay(next.commands, next.icemarkReputation))
          if (cargo) {
            const choices = companyChoices(data, cargo.hero, readDraft())
            if (choices && applyWeaponSack(choices, cargo.key, 'bless', english)) {
              const consecrated = append(next, { type: 'weaponCargo', action: 'bless', ...cargo })
              return consecrated && saveCargo(consecrated, cargo.hero, cargo.key, 'bless')
            }
          }
        }
      }
      const updatedCampaign = replace(data, next)
      const pending = state?.pending
      const roll = pending?.check
      if (command.type === 'confirm' && roll?.kind === 'challenge' && roll.challengeCast?.mana && roll.actor) {
        if (!campaignIsCurrent(data)) return
        const cost = roll.challengeCast.mana
        const index = campaign.commands.findLastIndex(command => command.type === 'checkRoll' && command.roll.kind === 'challenge')
        if (index < 0) return
        const receipt = 'challenge-' + (campaign.origin ?? campaign.id).slice(0, 36) + '-' + index
        return saveInventory(next, roll.actor, receipt, choices => {
          const mana = currentResources(deriveCharacter(choices), choices.tracking).mana
          if (mana === null || mana < cost) return
          return { ...choices, tracking: { ...choices.tracking, mana: mana - cost } }
        })
      }
      if (command.type === 'confirm' && roll?.kind === 'challenge' && roll.skill === 'craft' && !roll.spell && roll.actor && roll.difficulty !== undefined) {
        if (!campaignIsCurrent(data)) return
        const choices = companyChoices(data, roll.actor, readDraft())
        const threshold = choices && eurekaMargin(deriveCharacter(choices))
        if (threshold !== undefined && checkTotal(roll) - roll.difficulty >= threshold) {
          const receipt = 'eureka-' + (campaign.origin ?? campaign.id).slice(0, 40) + '-' + campaign.commands.length
          return saveInventory(next, roll.actor, receipt, gainStudiedDie)
        }
      }
      const recordedWilderness = command.type === 'supplyCheckRecord' || command.type === 'recordWildernessCheck' || command.type === 'recordWolfCheck' || command.type === 'recordHoundCheck' || command.type === 'recordMireCheck'
      if (command.type !== 'confirm' && command.type !== 'recordSurprise' && !recordedWilderness || roll?.d20 !== 20 || !roll.actor) return updatedCampaign
      const criticalReceipt = roll.kind === 'disarm' ? pending?.dungeonTrap?.key : roll.kind === 'herdCare' ? 'herd-' + makeId()
        : roll.kind === 'fugitiveDetect' ? 'detect-' + campaign.id.slice(0, 40) + '-' + campaign.commands.length
          : roll.kind === 'mediation' ? 'mediation-' + campaign.id.slice(0, 32) + '-' + campaign.commands.length
            : command.type === 'recordSurprise' || recordedWilderness
              ? command.type + '-' + (campaign.origin ?? campaign.id).slice(0, 28) + '-' + campaign.commands.length : undefined
      if (!criticalReceipt) return updatedCampaign
      const draft = readDraft()
      const choices = companyChoices(data, roll.actor, draft)
      if (!choices) return
      const { hp, luck } = currentResources(deriveCharacter(choices), choices.tracking)
      if (hp == null || luck == null) return updatedCampaign
      const updated = applyCombatEffect(choices, { key: criticalReceipt, hero: roll.actor, hp, nextHp: hp, luck, nextLuck: luck + 1 })
      if (!updated) return
      if (updated === choices) return updatedCampaign
      if (isLocalSheetLink(roll.actor)) {
        encodeLibrary(updatedCampaign)
        return localSheet?.saveLinkedDraft(draft, updated) ? updatedCampaign : undefined
      }
      const content = serializeSheet(updated, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...updatedCampaign, heroes: data.heroes.map(file => file.id === roll.actor ? { ...file, content } : file) }
    }, command.type === 'confirm' && state?.pending?.check?.challengeCast?.mana
      ? t('Confira a Mana de quem conjurou no desafio.', 'Check the Mana of the character who cast during the challenge.')
      : command.type === 'wardReact'
      ? t('Confira a Mana e a Concentração de quem conjurou o Escudo Arcano.', 'Check the Ward caster’s Mana and Focus.')
      : command.type === 'spellParry'
      ? t('Confira a arma imbuída e o alvo do redirecionamento.', 'Check the imbued weapon and the target of the redirection.')
      : command.type === 'imbuePrepare'
      ? t('Confira a arma, o feitiço conhecido, o Foco e o gasto disponível.', 'Check the weapon, known spell, Trinket, and available expenditure.')
      : command.type === 'gearSwap'
      ? t('Confira o equipamento e a Ação ou Movimento disponível.', 'Check the equipment and your available Action or Move.')
      : command.type === 'burnEnemyTurn' || command.type === 'burnHeroTurn' || command.type === 'burnHeroApply'
      ? t('Confira os estados e retome o efeito Em Chamas.', 'Check the conditions and resume the Burning effect.')
      : command.type === 'glyphApply' || command.type === 'glyphDrop'
      ? t('Confira a ficha e conclua o registro do Glifo.', 'Check the sheet and finish recording the Glyph.')
      : command.type === 'combatUse' || command.type === 'combatUseApply'
      ? t('Confira o item, a carga e o gasto disponível.', 'Check the item, inventory, and available expenditure.')
      : command.type === 'treantRequest' && (command.action === 'collect' || command.action === 'deliver')
      ? t('Confira os machados e o espaço na carga das fichas escolhidas.', 'Check the axes and carrying space on the selected sheets.')
      : command.type === 'wolfMenace' && command.action === 'claim'
      ? t('Escolha uma ficha apta para receber as pratas dos pastores.', 'Choose an eligible character to receive the herders’ silver.')
      : command.type === 'lostChild' && command.action === 'deliver'
      ? t('Escolha uma ficha ativa para receber a recompensa da escolta.', 'Choose an active character to receive the escort reward.')
      : command.type === 'fieldDispatch'
      ? t('Confira a ficha e se o bilhete ainda está na carga para entregá-lo.', 'Check the character sheet and whether the dispatch is still being carried.')
      : command.type === 'chooseUlrokChampion'
      ? t('Escolha alguém capaz de combater na Prova de Força.', 'Choose a character able to fight in the Trial of Strength.')
      : command.type === 'resolveShackledStrength' && command.hero
      ? t('Confira se a ficha escolhida tem 20 pratas para pagar pela liberdade do Troll do Gelo.',
        'Check that the chosen character has 20 silver to pay for the Ice Troll’s freedom.')
      : command.type === 'giveBeggarRations'
      ? t('Confira a quantidade de rações na carga da ficha escolhida.', 'Check the number of carried rations on the selected sheet.')
      : command.type === 'rollPackLoss' || command.type === 'roadMarketSale' || command.type === 'roadMarketQuote' || command.type === 'sellDragonScales'
      ? t('Confira se o item ainda está na carga da ficha escolhida.', 'Check whether the item is still in the selected character’s inventory.')
      : command.type === 'merchantDeal' || command.type === 'npcTrade' || command.type === 'npcResolve' && (command.action === 'gift' || command.action === 'pay')
      ? t('Confira o saldo e o espaço na carga da ficha escolhida.', 'Check the selected character’s funds and inventory space.')
      : command.type === 'settleWildernessConflict'
      ? t('Confira o saldo e o espaço na carga da ficha escolhida.', 'Check the selected character’s funds and inventory space.')
      : command.type === 'miningReview' || command.type === 'confirm' && state?.pending?.id === 'mine'
      ? t('Confira a carga e a ficha antes de registrar a mineração.', 'Check the sheet and its load before recording the mining results.')
      : command.type === 'siteArrival' || command.type === 'supplyReview' || command.type === 'supplyApply' || command.type === 'recoverStoneTouch'
      ? t('Confira as fichas da companhia e tente registrar o evento novamente.', 'Check the company’s sheets and retry recording the event.')
      : command.type === 'settlementChoice' || command.type === 'settlementBail'
      ? t('Confira as fichas e o saldo antes de registrar o acontecimento.', 'Check the sheets and available funds before recording the event.')
      : command.type === 'xryBet' ? t('Confira se o personagem está apto e tem saldo para a aposta.', 'Check that the hero can play and cover the stake.')
      : command.type === 'weaponCargo'
      ? t('Confira se o personagem está de pé e tem 2 espaços livres na carga.', 'Check that the hero is standing and has two open inventory slots.')
      : command.type === 'confirm' && state?.pending?.id === 'success' && activeMission(state)?.kind === 'weaponBlessing'
        ? t('Confira se o saco de armas consagradas está na carga do portador.', 'Check that the bearer is carrying the sack of consecrated weapons.')
        : command.type === 'confirm' && state?.pending?.id === 'success' && activeMission(state)?.kind === 'palacePlunder'
        ? t('Confira se o saque está na carga do portador.', 'Check that the bearer is carrying the plunder.')
        : command.type === 'plunderCargo' ? t('Escolha alguém capaz de carregar o saque e libere 1 espaço na carga.', 'Choose someone who can carry the plunder and free one inventory slot.')
        : command.type === 'relicCustody' ? command.action === 'take'
      ? t('Confira se o personagem está de pé e tem 1 espaço livre na carga.', 'Check that the hero is standing and has one open inventory slot.')
      : t('Confira se a relíquia está na carga do portador e há um integrante de pé.', 'Check that the bearer is carrying the relic and a company member is standing.')
      : command.type === 'confirm' && (state?.pending?.mistLoot?.hero || state?.pending?.id === 'dragonBattle' && state.pending.dragonLoot?.hero)
        ? t('Confira se o personagem consegue carregar os espólios e tente novamente.', 'Check whether the hero can carry the spoils and retry.')
      : undefined, command.type === 'checkRoll' && command.roll.kind === 'challenge' || command.type === 'confirm' && !!state?.pending?.check?.challengeCast?.mana
        || command.type === 'imbuePrepare' || command.type === 'spellParry' || command.type === 'wardReact'
        || command.type === 'gearSwap' || command.type === 'combatUse' || command.type === 'combatUseApply'
        || command.type === 'glyphApply' || command.type === 'glyphDrop' || command.type === 'supplyReview' || command.type === 'supplyApply' || command.type === 'recoverStoneTouch'
        || command.type === 'wolfMenace' && command.action === 'claim'
        || command.type === 'resolveShackledStrength' && !!command.hero
        || command.type === 'sellDragonScales' || command.type === 'resolveHollowTree' || command.type === 'giveBeggarRations' || command.type === 'rollPackLoss'
        || command.type === 'banditWithdraw' || command.type === 'settleWildernessConflict' || command.type === 'miningReview' || command.type === 'confirm' && state?.pending?.id === 'mine'
        || command.type === 'burnEnemyTurn' || command.type === 'burnHeroTurn' || command.type === 'burnHeroApply' || command.type === 'merchantDeal' || command.type === 'npcResolve' || command.type === 'npcTrade' || command.type === 'roadMarketSale' || command.type === 'roadMarketQuote' || command.type === 'fieldDispatch' || command.type === 'lostChild' || command.type === 'treantRequest' || command.type === 'siteArrival' || command.type === 'settlementChoice' || command.type === 'settlementBail' || command.type === 'focusDrop' || command.type === 'xryBet' || command.type === 'weaponCargo' || command.type === 'relicCustody' || command.type === 'mediationTerms' || command.type === 'plunderCargo'
        || command.type === 'confirm' && !!state && (state.pending?.id === 'xry' || (hasTerritorialEncounter(state.pending) || isBanditChallenge(state)) && state.pending?.resolution?.ending === 'escape' || !!state.pending?.mistLoot?.hero || state.pending?.id === 'dragonBattle' && !!state.pending.dragonLoot?.hero || activeMission(state)?.kind === 'weaponBlessing' || activeMission(state)?.kind === 'palacePlunder' && state.pending?.id === 'success'
          || state.pending?.id === 'forage' && state.pending.face === 7 && usesForagingSickle(state)))
    if (result && (command.type === 'placeIcemark' || command.type === 'begin' && command.id === 'travel')) setRouteRequest(undefined)
    if (result && command.type === 'combatUse') {
      await send({ type: 'combatUseApply', key: command.key })
    }
    if (result && command.type === 'burnHeroTurn') return send({ type: 'burnHeroApply', key: command.key })
    if (result && command.type === 'supplyReview') return send({ type: 'supplyApply', key: command.review.key })
    if (result && command.type === 'miningReview') return send({ type: 'confirm' })
    return result
  }
  const beginWoundCare: BeginWoundCare = treatment => send({ type: 'beginTreatment', treatment: { ...treatment, key: 'aid-' + makeId() } })
  const acceptRecruit: AcceptRecruit = (offerId, payer) => {
    if (!campaign) return Promise.resolve(false)
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && entry.id === data.active)
      if (!current) return
      const state = replay(current.commands, current.icemarkReputation)
      const offer = state.pending?.recruit
      if (!offer || offer.id !== offerId) return
      const candidate = createRecruit(offer)
      if (!candidate) return
      const content = serializeSheet({ ...candidate.choices, notes: candidate.quirk[english ? 1 : 0] }, english)
      if (!('backup' in readCharacterBackup(content))) return
      const id = makeId()
      const captainAncestry = 'kind' in offer && state.party[0] ? companyChoices(data, state.party[0], readDraft())?.ancestry : undefined
      const next = append(current, { type: 'recruitAccept', offer: offerId, hero: id, captainAncestry })
      if (!next) return
      const updatedCampaign = { ...replace(data, next), heroes: [...data.heroes, { id, content }] }
      if (!offer.silver || hasRecruitPayment(data, offerId)) return updatedCampaign
      if (!payer || !state.party.includes(payer)) return
      if (isLocalSheetLink(payer)) {
        const draft = readDraft()
        if (payer !== localSheetLink(draft.name, draft.ancestry, draft.heroClass)) return
        const resources = currentResources(deriveCharacter(draft), draft.tracking)
        if (resources.hp === 0) return
        const updated = payJoiningFee(draft, resources.currency, offer)
        if (!updated) return
        encodeLibrary(updatedCampaign)
        if (localSheet?.saveLinkedDraft(draft, updated)) return updatedCampaign
        return
      }
      const file = data.heroes.find(item => item.id === payer)
      const saved = file && readCharacterBackup(file.content)
      if (!file || !saved || !('backup' in saved)) return
      const { state: choices, character } = saved.backup
      const resources = currentResources(character, choices.tracking)
      if (resources.hp === 0) return
      const updated = payJoiningFee(choices, resources.currency, offer)
      if (!updated) return
      const payerContent = serializeSheet(updated, english)
      if (!('backup' in readCharacterBackup(payerContent))) return
      return { ...updatedCampaign, heroes: updatedCampaign.heroes.map(item => item.id === payer ? { ...item, content: payerContent } : item) }
    }, t('Não foi possível registrar a entrada. Confira o saldo da ficha e tente novamente com o mesmo candidato.',
      'The recruit could not be added. Check the sheet’s balance and try again with the same candidate.'), true)
  }
  const startAttack: HeroAttackActions['startAttack'] = selection => {
    if (!campaign) return Promise.resolve(false)
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && entry.id === data.active)
      if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const board = resumed.pending?.tactical
      if (board && beastRecharge(resumed.pending?.beastRecharges, gmHeroForm(board, selection.actor), selection.weapon)) return
      const actor = resumed.party[selection.actor - 1]
      const draft = readDraft()
      const saved = actor && companyChoices(data, actor, draft)
      const choices = saved && withHeroSpellConditions(saved, resumed.pending?.spellHeroConditions, selection.actor)
      const focus = resumed.pending?.focusedSpells?.find(focus => focus.plan.actor === selection.actor)
      if (selection.grapple !== 'hold' && !selection.crowdControl && board && focus && choices && focusMatches(focus, choices.tracking?.concentration?.[0], choices.tracking?.soloFocusKey)
        && nextFocusReview(board, focus, resumed.pending?.movement, choices.tracking?.conditions?.some(condition => condition.id === 'dazed'))) return
      const livingHeroes = board && gmHeroForm(board, selection.actor) ? new Set(resumed.party.flatMap((id, index) => {
        const sheet = companyChoices(data, id, draft)
        return sheet && (currentResources(deriveCharacter(sheet), sheet.tracking).hp ?? 0) > 0 ? [index + 1] : []
      })) : undefined
      const plan = board && actor && choices && (selection.grapple === 'hold' || !shakenInForest(resumed, actor)) && prepareAttack(board, selection, choices, resumed.pending?.attacks ?? [], resumed.pending?.movement,
        consecratedWeaponsFor(resumed, actor), skillHinderCount(resumed, actor), !!resumed.pending?.opposition?.turn?.swift, !resumed.pending?.opposition?.turn, livingHeroes)
      if (!plan && selection.grapple === 'hold' && board && actor && choices) {
        const marker = linkedToken(board, { id: selection.actor, type: 'hero' })
        const target = linkedToken(board, { id: selection.target, type: 'creature' })
        if (marker?.grip?.kind === 'hero-grapple' && target && marker.grip.target === target.id) {
          const next = append(current, { type: 'releaseGrapple', actor: selection.actor, target: target.id, round: board.time.round })
          if (next) return replace(data, next)
        }
      }
      if (!plan || !board || !actor || !choices) return
      const wardedTargets = wardedCombatants(board, resumed.pending).enemies
      if (wardedTargets.has(plan.target)) plan.armor += 1
      const captive = plan.bully && board.tokens.find(token => token.id === plan.bully?.token)?.enemyId
      if (plan.bully && captive && wardedTargets.has(captive)) plan.bully.armor += 1
      const sheet = deriveCharacter(choices)
      const controlled = !resumed.pending?.opposition?.turn && mesmerHeroOrder(board, resumed.pending?.mesmerOrders, selection.actor)
      if (!plan.shove && !plan.grapple?.hold && !controlled && knowsSwordSorcery(sheet.heroClass?.id, sheet.level))
        plan.swordSorcery = swordSorceryUse(board, resumed.pending?.movement, resumed.pending?.opposition, selection.actor, 'attack')
      if (!plan.grapple && hasTowerBlessing(resumed, 'blades') && isTowerBlessedWeapon(plan.weapon)) plan.towerBlade = true
      if (selection.imbue) {
        const prepared = activeImbues(resumed).find(entry => entry.key === selection.imbue?.source
          && entry.wielder === actor && entry.weapon === plan.weapon)
        const savedCaster = prepared && companyChoices(data, prepared.caster, draft)
        const source = savedCaster && withHeroSpellConditions(savedCaster, resumed.pending?.spellHeroConditions, resumed.party.indexOf(prepared.caster) + 1)
        const target = board.enemies.find(enemy => enemy.id === selection.target)
        if (!prepared || !source || !target) return
        const caster = deriveCharacter(source)
        const imbue = planImbue(prepared, selection.imbue, caster, castResources(caster, source), target, usedArcaneSurge(resumed, prepared.caster))
        if (!imbue) return
        if (imbue.release?.fearSource !== undefined) {
          const hidden = new Set(resumed.party.flatMap((id, index) => {
            const member = companyChoices(data, id, draft)
            return member?.tracking?.conditions?.some(condition => condition.id === 'invisible')
              || heroSpellConditionIds(resumed.pending?.spellHeroConditions, index + 1).includes('invisible') ? [index + 1] : []
          }))
          if (!fearSources(board, resumed.party.indexOf(prepared.caster) + 1, resumed.pending?.movement, hidden,
            source.tracking?.conditions?.some(condition => condition.id === 'blinded')).some(token =>
            token.id === imbue.release?.fearSource && token.enemyId !== target.id)) return
        }
        plan.imbue = imbue
        if (imbue.converted) {
          const relation = magicDamageRelation(target, imbue.converted)
          if (relation !== 'guided') plan.relation = relation
        }
      }
      const crowdTargets = defenseWeaponCheck(plan) ? eligibleCrowdTargets(board, plan.actor, characterLink(actor, choices, sheet), resumed.pending?.movement, plan.bully?.token,
        !resumed.pending?.opposition?.turn) : []
      const next = append(current, { type: 'attackCheck', attack: rollAttackCheck('attack-' + makeId(), plan),
        ...(crowdTargets.length && { crowdTargets }) })
      return next && replace(data, next)
    }, t('Confira a arma, o alcance, a munição e a Mana antes de atacar.', 'Check the weapon, range, ammunition, and Mana before attacking.'), true)
  }
  const settleWardPayments = (data: Library, draft: Decisions, state: SoloState, key: string, sheets: globalThis.Map<string, Decisions>) => {
    if (!state.pending) return false
    const reactions = stagedWardReactions(state.pending)
    if (!reactions.length) return true
    const reserved = mainSpellMana(state.pending, imbueManaActor(state.pending, state.party, activeImbues(state)))
    const byActor = new globalThis.Map<number, WardReaction[]>()
    for (const reaction of reactions) {
      const group = byActor.get(reaction.actor)
      if (group) group.push(reaction)
      else byActor.set(reaction.actor, [reaction])
    }
    for (const [actor, group] of byActor) {
      const id = state.party[actor - 1]
      const choices = id && (sheets.get(id) ?? companyChoices(data, id, draft))
      const paid = choices && payWardReactions(choices, group, key, reserved.get(actor))
      if (!id || !paid) return false
      if (paid !== choices) sheets.set(id, paid)
    }
    return true
  }
  const commitCombatSheets = (data: Library, next: CampaignRecord, draft: Decisions, sheets: ReadonlyMap<string, Decisions>) => {
    const files = new globalThis.Map<string, string>()
    let updatedDraft: Decisions | undefined
    for (const [hero, sheet] of sheets) {
      if (isLocalSheetLink(hero)) {
        if (updatedDraft) return
        updatedDraft = sheet
      } else {
        const content = serializeSheet(sheet, english)
        if (!('backup' in readCharacterBackup(content))) return
        files.set(hero, content)
      }
    }
    const campaignUpdate = { ...replace(data, next), heroes: data.heroes.map(file => files.has(file.id)
      ? { ...file, content: files.get(file.id)! } : file) }
    if (updatedDraft) {
      encodeLibrary(campaignUpdate)
      if (!localSheet?.saveLinkedDraft(draft, updatedDraft)) return
    }
    return campaignUpdate
  }
  const startBeastArea: HeroAttackActions['startBeastArea'] = selection => {
    if (!campaign) return Promise.resolve(false)
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
      if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const board = resumed.pending?.tactical
      if (!board) return
      const draft = readDraft()
      const warded = wardedCombatants(board, resumed.pending).heroes
      const members = resumed.party.map(id => {
        const choices = companyChoices(data, id, draft)
        const hero = choices && characterLink(id, choices)
        return hero && combatHeroLink(hero, resumed, warded)
      })
      const hero = members[selection.actor - 1]
      const focus = resumed.pending?.focusedSpells?.find(entry => entry.plan.actor === selection.actor)
      if (!hero || focus && focusMatches(focus, hero.casting?.focus, hero.casting?.focusKey)
        && nextFocusReview(board, focus, resumed.pending?.movement, hero.conditionIds?.includes('dazed'))) return
      const attempt = rollBeastArea(board, selection, 'beast-' + makeId(), members, resumed.pending?.movement, skillHinderCount(resumed, hero.id))
      const next = attempt && append(current, { type: 'beastAreaCheck', attempt })
      return next && replace(data, next)
    }, undefined, true)
  }
  const finishBeastArea: HeroAttackActions['finishBeastArea'] = (key, critical) => {
    if (!campaign) return Promise.resolve(false)
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && data.active === entry.id)
      if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const board = resumed.pending?.tactical
      const attempt = resumed.pending?.beastArea
      if (!board || !attempt || attempt.key !== key) return
      const draft = readDraft()
      const sheets = new globalThis.Map<string, Decisions>()
      for (const loss of beastAreaHeroLosses(board, attempt, critical)) {
        const id = resumed.party[loss.actor - 1]
        const choices = id && companyChoices(data, id, draft)
        if (!id || !choices) return
        const updated = applyCombatEffect(choices, { key, hero: id, hp: loss.hp, luck: loss.luck, nextHp: loss.nextHp, nextLuck: loss.nextLuck ?? loss.luck,
          loseFocus: loss.loseFocus ? true : undefined })
        if (!updated) return
        if (updated !== choices) sheets.set(id, updated)
      }
      if (attempt.check && (attempt.draft.spendLuck || critical === 'luck')) {
        const id = resumed.party[attempt.draft.actor - 1]
        const choices = id && companyChoices(data, id, draft)
        if (!id || !choices) return
        const hp = currentResources(deriveCharacter(choices), choices.tracking).hp
        if (!hp) return
        const effect = applyCombatEffect(choices, { key, hero: id, hp, nextHp: hp, luck: attempt.check.luck,
          nextLuck: attempt.check.luck - Number(!!attempt.draft.spendLuck) + Number(critical === 'luck') })
        if (!effect) return
        sheets.set(id, effect)
      }
      if (!settleWardPayments(data, draft, resumed, key, sheets)) return
      const next = append(current, { type: 'beastAreaApply', key, critical })
      return next && commitCombatSheets(data, next, draft, sheets)
    }, undefined, true)
  }
  const resolveForceOfNature = (hero: string, form?: CombatForm) => {
    if (!campaign) return Promise.resolve(false)
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && entry.id === data.active)
      if (!current) return
      if (!form) {
        const next = append(current, { type: 'forceOfNature', hero })
        return next && replace(data, next)
      }
      const draft = readDraft()
      const choices = companyChoices(data, hero, draft)
      const shape = forceOfNatureShape(form)
      if (!choices || !shape) return
      const sheet = deriveCharacter(choices)
      const { hp, maxHp } = currentResources(sheet, choices.tracking)
      if (!gmDruidFeatures({ heroClass: sheet.heroClass?.id, level: sheet.level }).forceOfNature || hp !== 0 || !maxHp) return
      const recovered = Math.min(maxHp, shape.variant.hp)
      const next = append(current, { type: 'forceOfNature', hero, choice: { form, hp: recovered } })
      if (!next) return
      const revived = { ...choices, tracking: { ...choices.tracking, hp: recovered, concentration: [], soloFocusKey: undefined } }
      return commitCombatSheets(data, next, draft, new globalThis.Map([[hero, revived]]))
    }, t('Não foi possível registrar a forma. Confira os PV e o espaço no tabuleiro.',
      'The form could not be recorded. Check HP and room on the battlemap.'), true)
  }
  const finishAttack: HeroAttackActions['finishAttack'] = (key, acted, sunlight, shove) => {
    if (!campaign) return Promise.resolve(false)
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && entry.id === data.active)
      if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const attack = resumed.pending?.attack
      if (!attack || !resumed.pending?.tactical || attack.key !== key) return
      const id = resumed.party[attack.plan.actor - 1]
      if (!id) return
      const draft = readDraft()
      const choices = companyChoices(data, id, draft)
      const updated = choices && applyAttackToSheet(choices, attack)
      const board = resumed.pending.tactical
      const zombie = attack.plan.shove ? undefined : sunlight ? 'sunlight' : 'protect'
      const damage = applyAttackToBoard(board, attack, (acted || !!alchemicalThrow(attack.plan.weapon)) && attack.plan.swordSorcery !== 'second'
        && resumed.pending.opposition?.turn?.reaction !== attack.plan.actor, zombie, usesNativeTrollCombat(resumed))
      const count = relentlessDice(board, damage, resumed.pending.opposition, attack.plan.target, resumed.minute)
      const relentless = count > 0 ? rollQuickDice([{ sides: 4, count }]).groups[0]!.dice.map(chain => chain[0]!) : undefined
      const controlled = !resumed.pending.opposition?.turn && mesmerHeroOrder(board, resumed.pending.mesmerOrders, attack.plan.actor)
      const captive = bullyAttackOnCaptive(board, attack)
      const captiveCount = captive ? relentlessDice(board, damage, resumed.pending.opposition, captive.plan.target, resumed.minute) : 0
      const captiveRelentless = captiveCount > 0 ? rollQuickDice([{ sides: 4, count: captiveCount }]).groups[0]!.dice.map(chain => chain[0]!) : undefined
      const next = append(current, { type: 'attackApply', key, acted: acted || !!controlled, zombie, relentless, captiveRelentless, shove })
      if (!choices || !updated || !next) return
      const sheets = new globalThis.Map<string, Decisions>()
      if (updated !== choices) sheets.set(id, updated)
      const magic = attack.plan.imbue
      if (magic?.release) {
        const caster = activeImbues(resumed).find(entry => entry.key === magic.source)?.caster
        const source = caster && (sheets.get(caster) ?? companyChoices(data, caster, draft))
        if (!caster || !source) return
        const paid = payImbue(source, deriveCharacter(source), magic.release, 'imbue-' + attack.key.slice(7))
        if (!paid) return
        if (paid !== source) sheets.set(caster, paid)
      }
      if (!settleWardPayments(data, draft, resumed, key, sheets)) return
      return commitCombatSheets(data, next, draft, sheets)
    }, t('O ataque ficou pendente. Confira a ficha antes de confirmar a mesma rolagem.',
      'The attack is pending. Check the character sheet before confirming the same roll.'), true)
  }
  const startCast: HeroAttackActions['startCast'] = async selection => {
    if (!campaign) return false
    const preparing = 'actor' in selection && selection.delivery === 'glyph' && !selection.glyph
    const key = 'cast-' + makeId()
    const saved = await transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && entry.id === data.active)
      if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const board = resumed.pending?.tactical
      const selectedFocus = 'key' in selection ? resumed.pending?.focusedSpells?.find(focus => focus.key === selection.key) : undefined
      const actor = selectedFocus?.plan.actor ?? ('actor' in selection ? selection.actor : undefined)
      const id = actor === undefined ? undefined : resumed.party[actor - 1]
      const localDraft = readDraft()
      const saved = id && companyChoices(data, id, localDraft)
      if (!board || !saved || actor === undefined) return
      const choices = withHeroSpellConditions(saved, resumed.pending?.spellHeroConditions, actor)
      const sheet = deriveCharacter(choices)
      const swordSorcery = 'actor' in selection && !selection.glyph && knowsSwordSorcery(sheet.heroClass?.id, sheet.level)
        ? swordSorceryUse(board, resumed.pending?.movement, resumed.pending?.opposition, selection.actor, 'cast') : undefined
      const focus = resumed.pending?.focusedSpells?.find(focus => focus.plan.actor === actor)
      if ('actor' in selection && focus && focusMatches(focus, choices.tracking?.concentration?.[0], choices.tracking?.soloFocusKey)
        && nextFocusReview(board, focus, resumed.pending?.movement, choices.tracking?.conditions?.some(condition => condition.id === 'dazed'))) return
      if ('actor' in selection && selection.delivery === 'glyph') {
        const tracked = resumed.pending?.glyphs ?? []
        if (preparing) {
          const active = tracked.filter(glyph => {
            const hero = resumed.party[glyph.actor - 1]
            const source = hero && companyChoices(data, hero, localDraft)
            return !!source && glyphActive(glyph, board.time.round, currentResources(deriveCharacter(source), source.tracking).hp,
              source.tracking?.soloFocusKey)
          })
          const glyph = prepareGlyph(board, choices, selection, key, active, resumed.pending?.movement)
          const expired = tracked.filter(entry => !active.includes(entry)).map(entry => entry.key)
          const next = glyph && append(current, { type: 'glyphPrepare', glyph, swordSorcery, ...(expired.length && { expired }) })
          return next && replace(data, next)
        }
        const glyph = tracked.find(entry => entry.key === selection.glyph)
        if (!glyph || glyph.actor !== actor || glyph.spellId !== selection.spellId
          || !glyphActive(glyph, board.time.round, currentResources(deriveCharacter(choices), choices.tracking).hp, choices.tracking?.soloFocusKey)) return
      }
      const partyLevels = 'actor' in selection && ['hold', 'sleep', 'aqua', 'control'].includes(selection.spellId) ? resumed.party.map(hero => {
        const member = companyChoices(data, hero, localDraft)
        return member ? deriveCharacter(member).level : null
      }) : undefined
      const invisibleHeroes = new Set(resumed.party.flatMap((id, index) => {
        const choices = companyChoices(data, id, localDraft)
        return choices?.tracking?.conditions?.some(condition => condition.id === 'invisible')
          || heroSpellConditionIds(resumed.pending?.spellHeroConditions, index + 1).includes('invisible') ? [index + 1] : []
      }))
      const plan = 'actor' in selection ? prepareCast(board, selection, choices, resumed.pending?.movement,
        skillHinderCount(resumed, id || undefined), partyLevels, invisibleHeroes, resumed.pending?.objectHolds)
        : selectedFocus && prepareFocusUpkeep(board, selectedFocus, selection, choices, skillHinderCount(resumed, id || undefined), resumed.pending?.movement)
      if (!plan || castAttacksCharmer(board, plan, plan.targets.map(target => target.token), resumed.pending?.spellHeroConditions)) return
      if (swordSorcery) plan.swordSorcery = swordSorcery
      if (plan.glyph && !plan.upkeep && !resumed.pending?.glyphs?.some(entry => glyphMatchesCast(entry, plan))) return
      const next = append(current, { type: 'spellCheck', cast: rollCast(key, plan) })
      return next && replace(data, next)
    }, preparing ? t('Confira o local do Glifo, os recursos e o Foco na ficha.', 'Check the Glyph’s location, sheet resources, and Trinket.')
      : 'key' in selection ? t('Confira a Concentração, os estados e a Mana disponível na ficha.', 'Check Focus, conditions, and available Mana on the sheet.')
      : t('Confira a Forma de Entrega, os alvos e os recursos da ficha.', 'Check the delivery, targets, and sheet resources.'), true)
    if (saved && preparing) await send({ type: 'glyphApply', key })
    return saved
  }
  const finishCast: HeroAttackActions['finishCast'] = key => {
    if (!campaign) return Promise.resolve(false)
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && entry.id === data.active)
      if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const resumed = replay(current.commands, current.icemarkReputation)
      const cast = resumed.pending?.spellCast
      const board = resumed.pending?.tactical
      if (!cast || !board || cast.key !== key) return
      const draft = readDraft()
      const effectCast = sleepAreaCast(board, cast, resumed.pending?.focusedSpells, resumed.pending?.movement)
      const warded = wardedCombatants(board, resumed.pending).heroes
      const recipients = new globalThis.Map<number, typeof cast.plan.targets[number] | undefined>([[cast.plan.actor, undefined]])
      if (castHits(cast)) for (const target of cast.plan.targets) {
        const marker = board.tokens.find(token => token.id === target.token)
        if (marker?.heroId !== undefined && target.relation !== 'guided' && target.relation !== 'immune') recipients.set(marker.heroId, target)
      }
      const sheets = new globalThis.Map<string, Decisions>()
      const focusLost: number[] = []
      const damagedHeroes: number[] = []
      const cleansedHeroes: number[] = []
      const fearImmuneHeroes: number[] = []
      const gripLost: number[] = []
      const cleansing = cast.plan.tracksCleanse && castCleanses(cast)
      for (const [actor, target] of recipients) {
        const id = resumed.party[actor - 1]
        const choices = id && companyChoices(data, id, draft)
        if (!id || !choices) return
        const sheet = deriveCharacter(choices)
        const activeForm = gmHeroForm(board, actor)
        const form = gmDruidProfile(activeForm)
        const armor = (form ? form.profile.armor ?? 0 : trackedStatistics(sheet, choices.tracking).armor ?? 0) + Number(warded.has(actor))
        const harm = target ? castHarm(cast, target, armor, sheet.draconicElement,
          { heroClass: sheet.heroClass?.id, level: sheet.level, form: activeForm }) : 0
        if (target && cleansing && choices.tracking?.conditions?.some(condition => cleansing.includes(condition.id))) cleansedHeroes.push(actor)
        const condition = target && effectCast.plan.targets.includes(target) && castSpellCondition(board, effectCast, target)
        const losesFocus = condition === 'paralyzed' || condition === 'unconscious' || condition === 'berserk'
        if (condition === 'frightened' && choices.tracking?.conditions?.some(status => status.id === 'berserk')) fearImmuneHeroes.push(actor)
        if (harm > 0 && resumed.pending?.spellHeroConditions?.some(effect =>
          effect.actor === actor && breaksOnDamage(effect.condition, effect.duration))) damagedHeroes.push(actor)
        if (!harm && !losesFocus && actor !== cast.plan.actor && !(target && (castBurn(cast, target) || castCleanses(cast)))) continue
        const updated = applyCastToSheet(choices, cast, actor === cast.plan.actor, harm, target, (current.origin ?? current.id) + ':' + cast.plan.actor)
        if (!updated) return
        if (updated.tracking?.hp === 0 && board.tokens.some(token => token.heroId === actor && token.grip?.kind === 'hero-grapple')) gripLost.push(actor)
        if (updated.tracking?.hp === 0 || losesFocus) focusLost.push(actor)
        const nextSheet = losesFocus && updated.tracking?.concentration?.length
          ? { ...updated, tracking: { ...updated.tracking, concentration: [], soloFocusKey: undefined } } : updated
        if (nextSheet !== choices) sheets.set(id, nextSheet)
      }
      const next = append(current, { type: 'spellApply', key, focusLost, damagedHeroes, cleansedHeroes, fearImmuneHeroes, gripLost })
      if (!next || !settleWardPayments(data, draft, resumed, key, sheets)) return
      return commitCombatSheets(data, next, draft, sheets)
    }, t('A Conjuração ainda está pendente. Confira se as fichas vinculadas estão disponíveis e confirme a mesma rolagem.',
      'The cast is still pending. Check the linked sheets and confirm the same roll.'), true)
  }
  const saveTactical: SaveTactical = (command, effect) => {
    if (!effect) {
      const pending = state?.pending
      const dice = battleRoundDice(pending?.tactical, command.board)
      const roundCountdowns = dice.map(sides => rollQuickDice([{ sides, count: 1 }]).groups[0]!.dice[0]![0]!)
      const rechargeDice = beastRechargeDice(pending?.beastRecharges, pending?.tactical, command.board)
      const beastRechargeFaces = rechargeDice.map(sides => rollQuickDice([{ sides, count: 1 }]).groups[0]!.dice[0]![0]!)
      const crowdControl = crowdTriggers(pending?.tactical, command.board, pending?.opposition, command.opposition, pending?.movement).flatMap(offer => {
        const hero = combatHeroes.find(hero => hero.id === state?.party[offer.actor - 1])
        if (hero && state && shakenInForest(state, hero.id)) return []
        const eligible = eligibleCrowdTargets(command.board, offer.actor, hero, pending?.movement, undefined, false)
        const targets = offer.targets.filter(target => eligible.includes(target))
        return targets.length ? [{ ...offer, targets }] : []
      })
      return send({ ...command, ...(roundCountdowns.length && { roundCountdowns }), ...(beastRechargeFaces.length && { beastRechargeFaces }),
        ...(crowdControl.length && { crowdControl }) })
    }
    const pending = state?.pending
    const incoming = pending?.opposition?.turn?.incoming
    if (!campaign || !state || !pending || incoming?.id !== effect.key) return Promise.resolve(false)
    return transact(data => {
      const current = data.campaigns.find(entry => entry.id === campaign.id && entry.id === data.active)
      if (!current || JSON.stringify(current.commands) !== JSON.stringify(campaign.commands)) return
      const draft = readDraft()
      let action = command
      let effects = [effect]
      if (incoming.parry && pending.tactical && pending.opposition) {
        const board = pending.tactical
        const defenderId = state.party[incoming.hero - 1]
        const defenderChoices = defenderId && companyChoices(data, defenderId, draft)
        const defender = defenderChoices && characterLink(defenderId, defenderChoices)
        const target = board.tokens.find(token => token.id === incoming.parry?.target)
        const recipientId = target?.heroId === undefined ? undefined : state.party[target.heroId - 1]
        const recipientChoices = recipientId && companyChoices(data, recipientId, draft)
        const recipient = recipientChoices && recipientId ? characterLink(recipientId, recipientChoices) : undefined
        if (!defender || !canParrySpell(incoming, defender, activeImbues(state)) || recipientId && !recipient) return
        const result = finishDefense(board, pending.opposition, defender, incoming.parry.choice, [], recipient, wardedCombatants(board, pending).enemies)
        action = { type: 'tactical', board: result.board, opposition: result.opposition }
        effects = result.redirectedEffect ? [result.effect, result.redirectedEffect] : [result.effect]
      }
      const focusLost = pending.focusedSpells?.flatMap(focus =>
        effects.some(effect => effect.hero === state.party[focus.plan.actor - 1] && losesCombatFocus(effect)) ? [focus.plan.actor] : [])
      const damagedHeroes = effects.flatMap(effect => {
        const actor = state.party.indexOf(effect.hero) + 1
        return actor && effect.nextHp < effect.hp && pending.spellHeroConditions?.some(entry =>
          entry.actor === actor && breaksOnDamage(entry.condition, entry.duration)) ? [actor] : []
      })
      const next = append(current, { ...action, focusLost, damagedHeroes })
      if (!next) return
      const updatedCampaign = replace(data, next)
      const contents = new globalThis.Map<string, string>()
      let nextDraft = draft
      const ward = incoming.ward
      const payer = ward && state.party[ward.actor - 1]
      if (ward && !payer) return
      const recipients = new Set([...effects.map(effect => effect.hero), ...(payer ? [payer] : [])])
      for (const id of recipients) {
        const choices = companyChoices(data, id, nextDraft)
        if (!choices) return
        const effect = effects.find(entry => entry.hero === id)
        const burningSource = effect?.burningSource && { ...effect.burningSource,
          source: effect.burningSource.source + ':' + (campaign.origin ?? campaign.id) + ':' + state.minute }
        const marker = pending.tactical && linkedToken(pending.tactical, { type: 'hero', id: state.party.indexOf(id) + 1 })
        const immune = protectedConditions(pending.spellProtections, marker?.id)
        let updated = effect ? applyCombatEffect(choices, { ...effect, burningSource,
          sickened: immune.has('sickened') ? undefined : effect.sickened,
          conditions: effect.conditions?.filter(condition => !immune.has(condition.id)),
        }) : choices
        if (updated && ward && id === payer) updated = payWardReaction(updated, ward, incoming.id)
        if (!updated) return
        if (updated === choices) continue
        if (isLocalSheetLink(id)) {
          nextDraft = updated
        } else {
          const content = serializeSheet(updated, english)
          if (!('backup' in readCharacterBackup(content))) return
          contents.set(id, content)
        }
      }
      const updated = { ...updatedCampaign, heroes: data.heroes.map(file => {
        const content = contents.get(file.id)
        return content === undefined ? file : { ...file, content }
      }) }
      if (nextDraft !== draft) {
        encodeLibrary(updated)
        // The linked draft keeps a receipt so a retry can finish the campaign write.
        if (!localSheet?.saveLinkedDraft(draft, nextDraft)) return
      }
      return updated

    }, t('Não foi possível registrar a defesa. Confira a ficha e recarregue a campanha para retomar da rolagem salva.',
      'The defense could not be recorded. Check the sheet and reload the campaign to resume from the saved roll.'), true)
  }
  useEffect(() => {
    const pending = state?.pending
    if (!state || defeated || forceOffer || !pending?.tactical || pending.attack || pending.spellCast || pending.beastArea || pending.opposition?.turn?.incoming
      || pending.burnReview || pending.glyphReview || pending.itemUse) return
    const ended = pending.focusedSpells?.find(focus => {
      if (!focus.plan.tracksWard) return false
      const caster = heroes.find(hero => hero.id === state.party[focus.plan.actor - 1])
      return !!caster && (caster.hp === 0 || focusBlocked(caster.conditionIds)
        || !focusMatches(focus, caster.casting?.focus, caster.casting?.focusKey))
    })
    if (ended) void send({ type: 'focusDrop', source: ended.key })
  }, [state, heroes, defeated, forceOffer])
  const localInspection = !!inspected && isLocalSheetLink(inspected)
  const inspectedFile = localInspection ? undefined : library.heroes.find(hero => hero.id === inspected)
  const inspectedBackup = inspectedFile && readCharacterBackup(inspectedFile.content)
  const draft = localInspection ? localState ?? readDraft() : undefined
  const sheet = draft && (inspected === localSheetLink(draft.name, draft.ancestry, draft.heroClass) || inspected === 'local-sheet')
    ? draft : inspectedBackup && 'backup' in inspectedBackup ? inspectedBackup.backup.state : undefined
  const inspectedCharacter = useMemo(() => sheet && deriveCharacter(sheet), [sheet])
  const changeBackup = (patch: Partial<Decisions>) => {
    if (!sheet || !inspectedFile) return Promise.resolve(false)
    return transact(data => {
      const content = serializeSheet({ ...sheet, ...patch }, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...data, heroes: data.heroes.map(file => file.id === inspectedFile.id ? { ...file, content } : file) }
    }, t('A ficha não pôde ser atualizada. Confira as escolhas e a capacidade.', 'The sheet could not be updated. Check its choices and capacity.'))
  }
  const editInspectedSheet = localInspection ? localSheet?.change : inspectedFile && changeBackup
  const changeSheet = editInspectedSheet && ((patch: Partial<Decisions>) => {
    if (inspected && state?.pending?.tactical && state.party.includes(inspected)
      && ['weapons', 'heldFocus', 'focusHand', 'armor'].some(key => Object.hasOwn(patch, key))) {
      setWarning(t('Durante o combate, use Trocar equipamento no tabuleiro. Vestir ou tirar armadura leva uma Cena.',
        'Use Change equipment on the board during combat. Donning or removing armor takes one Scene.'))
      return
    }
    return editInspectedSheet(patch)
  })
  const shoppers = heroes.filter(hero => hero.hp !== 0 && state?.party.includes(hero.id) && (!isLocalSheetLink(hero.id) || localSheet))
  const closeMarket = () => { setMarketOpen(false); setInspected(undefined) }
  const progressActions = localInspection ? localSheet : sheet && inspectedFile ? {
    xp: (total: number) => changeBackup({ progress: recordProgress(sheet.progress ?? initialProgress, { type: 'xp', total }) }),
    advance: (level: number, choices: LevelChoices) => {
      const next = advanceLevel(sheet, level, choices)
      if (next !== sheet) changeBackup({ progress: next.progress, tracking: next.tracking })
    },
  } : undefined
  const requiresCampaignXp = !!(state?.icemarkReputation && inspected && state.party.includes(inspected))
  const requirement = requiresCampaignXp && sheet && inspectedCharacter
    ? campaignAdvanceRequirement(sheet, inspectedCharacter.level + 1) : undefined
  const advanceGate = requirement && { allowed: requirement.allowed,
    explanation: requirement.progress.method === 'destiny'
      ? requirement.allowed ? t('Este avanço usa um marco de Destino.', 'This advancement uses one Destiny milestone.')
        : t('Você precisa de um marco de Destino para avançar.', 'You need a Destiny milestone to advance.')
      : requirement.required != null ? t('Custo do avanço', 'Advancement cost') + ' · ' + requirement.required + ' XP. '
        + t('XP disponível', 'Available XP') + ' · ' + requirement.progress.xp + '.'
        : t('Defina a meta de XP desta ficha para avançar.', 'Set the sheet’s XP target to advance.') }
  const advanceInCampaign = (level: number, choices: LevelChoices) => {
    const next = (prior: Decisions) => {
      const updated = { ...prior, progress: campaignProgress(prior) }
      const advanced = confirmAdvance(updated, level, choices)
      return advanced !== updated ? advanced : undefined
    }
    void transact(data => {
      if (localInspection) {
        const prior = readDraft()
        if (inspected !== localSheetLink(prior.name, prior.ancestry, prior.heroClass)) return
        const update = next(prior)
        if (!update || !localSheet?.saveLinkedDraft(prior, update)) return
        return data
      }
      const file = data.heroes.find(item => item.id === inspected)
      const current = file && readCharacterBackup(file.content)
      if (!file || !current || !('backup' in current)) return
      const update = next(current.backup.state)
      if (!update) return
      const content = serializeSheet(update, english)
      if (!('backup' in readCharacterBackup(content))) return
      return { ...data, heroes: data.heroes.map(item => item.id === inspected ? { ...item, content } : item) }
    }, undefined, true)
  }
  const offer = (entry: CampaignRecord) => {
    const draft = localState ?? readDraft()
    const activeId = localSheetLink(draft.name, draft.ancestry, draft.heroClass)
    const localId = entry.commands.find(command => command.type === 'link' && command.hero === activeId)
      ? activeId : draftLink
    const snapshot = entry.commands.some(command => command.type === 'link' && command.hero === localId)
      && characterLink(localId, draft) ? { id: localId, content: serializeSheet(draft, english) } : undefined
    downloadJson(exportCampaign(entry, library, snapshot), 'vagabond-solo-' + entry.id + '.json')
  }
  const importFile = async (file: File, hero = false) => {
    const invalid = hero ? t('Selecione um backup válido de uma ficha nomeada de Vagabond.', 'Select a valid backup of a named Vagabond sheet.')
      : t('Selecione um backup válido da Mesa Solo desta versão.', 'Select a valid Solo Table backup for this version.')
    try {
      if (file.size > (hero ? maxBackupBytes : maxSoloBytes)) { setWarning(invalid); return }
      const content = await file.text()
      const saved = await transact(data => hero ? addHeroFile(data, content, makeId) : importCampaign(data, content, makeId), invalid)
      if (saved && !hero) setTab('play')
    } catch { setWarning(invalid) }
  }
  const view = (next: typeof tabs[number][0]) => setTab(next)
  const openCampaign = (id: string) => {
    setRouteRequest(undefined)
    view('play')
    void transact(data => {
      if (id && !data.campaigns.some(entry => entry.id === id && !entry.archived)) return
      return { ...data, active: id || undefined }
    }, undefined, true)
  }

  const removeCampaign = async () => {
    if (!toDelete) return
    if (await transact(data => deleteCampaign(data, toDelete.id))) {
      setDeleting(undefined)
      if (campaign?.id === toDelete.id) view('play')
    }
  }

  return <main className="library-page solo-workspace" id="solo" tabIndex={-1} ref={workspace} data-tab={campaign ? tab : undefined}>
    <LibraryHeader title={t('Mesa Solo', 'Solo Table')} icon={<Compass size={23} />}>
      <QuickDiceRoller />
    </LibraryHeader>
    <div className="solo-library-layout" data-intake={!campaign || undefined}>
    <details className="solo-library" open={!campaign}>
      <summary>{campaign ? campaign.name : t('Campanhas locais', 'Local campaigns')}</summary>
      <div className="solo-library-body">
        {library.campaigns.some(entry => !entry.archived) && <label className="field">{t('Abrir campanha', 'Open campaign')}
          <select value={campaign?.id ?? ''} onChange={event => openCampaign(event.currentTarget.value)}>
            <option value="">{t('Escolha uma campanha', 'Choose a campaign')}</option>
            {library.campaigns.filter(entry => !entry.archived).map(entry => <option value={entry.id} key={entry.id}>{entry.name}</option>)}
          </select>
        </label>}
        <div className="solo-library-intake">
        <form className="solo-library-create" onSubmit={async event => {
          event.preventDefault()
          if (await transact(data => createCampaign(data, name, makeId, icemarkReputation ? true : undefined))) {
            setName('')
            setIcemarkReputation(false)
            setTab('play')
          }
        }}>
          <label className="field">{t('Nome da campanha', 'Campaign name')}
            <input maxLength={100} required value={name} onChange={event => setName(event.currentTarget.value)} />
          </label>
          <button className="button solo-primary"><Plus size={16} aria-hidden="true" />{t('Criar campanha', 'Create campaign')}</button>
          <label className="solo-map-grid-option"><input type="checkbox" checked={icemarkReputation}
            onChange={event => setIcemarkReputation(event.currentTarget.checked)} />
            {t('Reputação de Icemark', 'Icemark reputation')}</label>
        </form>
        <div className="solo-library-import">
          <label className="field">{t('Importar campanha', 'Import campaign')}
            <input type="file" accept=".json,application/json" onChange={event => {
              const file = event.currentTarget.files?.[0]
              event.currentTarget.value = ''
              if (file) void importFile(file)
            }} />
          </label>
        </div>
        </div>
        {campaign && <div className="solo-actions">
          <button type="button" className="button" onClick={() => offer(campaign)}><Download size={15} aria-hidden="true" />
            {t('Exportar campanha', 'Export campaign')}</button>
          <button type="button" className="button" onClick={async () => {
            const suffix = t(' (cópia)', ' (copy)')
            const copied = await transact(data => copyCampaign(data, campaign, campaign.name.slice(0, 100 - suffix.length) + suffix, makeId))
            if (copied) setTab('play')
          }}>{t('Duplicar campanha', 'Duplicate campaign')}</button>
          <button type="button" className="button" onClick={() => void transact(data => ({ ...replace(data, { ...campaign, archived: true }), active: undefined }))}>
            <FolderArchive size={16} aria-hidden="true" />{t('Arquivar campanha', 'Archive campaign')}</button>
          <button type="button" className="button solo-danger" onClick={() => setDeleting(campaign.id)}>
            <Trash2 size={16} aria-hidden="true" />{t('Excluir campanha', 'Delete campaign')}</button>
        </div>}
        {library.campaigns.some(entry => entry.archived) && <ul className="solo-records solo-archived" aria-label={t('Campanhas arquivadas', 'Archived campaigns')}>
          {library.campaigns.filter(entry => entry.archived).map(entry => <li key={entry.id}>
            <strong>{entry.name}</strong>
            <div className="solo-actions">
              <button type="button" className="button" onClick={async () => {
                if (await transact(data => replace(data, { ...entry, archived: false }, entry.id))) setTab('play')
              }}>{t('Desarquivar', 'Unarchive')}</button>
              <button type="button" className="button" onClick={() => offer(entry)}>{t('Exportar', 'Export')}</button>
              <button type="button" className="button solo-danger" onClick={() => setDeleting(entry.id)}
                aria-label={t('Excluir campanha ', 'Delete campaign ') + entry.name}>{t('Excluir', 'Delete')}</button>
            </div>
          </li>)}
        </ul>}
      </div>
    </details>
    {!campaign && <section className="solo-card" aria-labelledby="solo-library-map-heading">
      <h2 id="solo-library-map-heading">{t('Mapa de Icemark', 'Map of Icemark')}</h2>
      <IcemarkMap overview />
    </section>}
    </div>
    {stored.issue && <p className="warning" role="alert">{stored.issue === 'unreadable'
      ? t('O arquivo local de campanhas não pôde ser lido. O navegador preservou os dados originais.',
        'The local campaign library could not be read. The browser preserved the original data.')
      : t('O armazenamento local está indisponível.', 'Local storage is unavailable.')}</p>}
    {warning && <p className="warning" role="alert">{warning}</p>}
    {campaign && state && <IcemarkMapSelection key={campaign.id}>
      <div className="solo-navigation">
      <nav className="solo-tabs" aria-label={t('Áreas da Mesa Solo', 'Solo Table areas')}>
        {tabs.map(([id, pt, en, Icon]) => <button key={id} type="button" className="button" aria-pressed={tab === id}
          onClick={() => view(id)}><Icon aria-hidden="true" size={16} /><span>{t(pt, en)}{id === 'play' && state.pending
            ? <span aria-label={t('Procedimento pendente', 'Pending procedure')} className="solo-pending-dot" /> : null}</span></button>)}
      </nav>
      <CampaignStatus state={state} />
      {bleedingKey && <p className="warning" role="status">{t('Registrando perda de PV por Sangramento.', 'Recording HP lost to Bleeding.')}
        {warning && <button className="text-button" type="button" onClick={() => void settleBleeding()}>{t('Retomar registro', 'Resume recording')}</button>}
      </p>}
      </div>
      {tab === 'play' && forceOffer && <ForceOfNaturePrompt key={forceOffer} state={state}
        hero={heroes.find(hero => hero.id === forceOffer)} actor={state.party.indexOf(forceOffer) + 1}
        onResolve={form => resolveForceOfNature(forceOffer, form)} />}
      {tab === 'play' && defeated && !forceOffer && <section className="solo-card" aria-labelledby="solo-defeated-heading">
        <h2 id="solo-defeated-heading">{t('Companhia derrotada', 'Company defeated')}</h2>
        <p>{t('Todos os integrantes estão a 0 PV. A campanha está interrompida.', 'Every company member is at 0 HP. The campaign is halted.')}</p>
        <div className="solo-actions">
          {state.pending?.mining?.review && <button type="button" className="button solo-primary" onClick={() => void send({ type: 'confirm' })}>
            {t('Concluir registro da mineração', 'Finish recording the mining results')}</button>}
          {state.pending?.tactical && (state.pending.resolution?.ending === 'defeat'
            ? <button type="button" className="button solo-primary" onClick={() => void send({ type: 'confirm' })}>
              {t('Confirmar derrota', 'Confirm defeat')}</button>
            : <button type="button" className="button solo-primary" onClick={() => void send({ type: 'review', resolution: {
              outcome: 'failure', ending: 'defeat', note: t('Todos os integrantes da companhia caíram a 0 PV.', 'Every company member fell to 0 HP.'),
            } })}>{t('Registrar derrota', 'Record defeat')}</button>)}
          <button type="button" className="button" onClick={() => view('company')}>{t('Consultar companhia', 'View company')}</button>
        </div>
      </section>}
      {tab === 'play' && !defeated && !forceOffer && !state.pending?.tactical && state.continualForms?.some(form => form.forceOfNature && state.party.includes(form.hero))
        && <div className="solo-actions">{state.continualForms.flatMap(form => {
          const actor = state.party.indexOf(form.hero) + 1
          const hero = actor && form.forceOfNature && heroes.find(hero => hero.id === form.hero)
          return hero ? [<button className="button" type="button" key={form.hero} onClick={() => void send({ type: 'endPolymorph', actor })}>
            {hero.name} · {t('Voltar à forma original', 'Return to original form')}</button>] : []
        })}</div>}
      {tab === 'play' && !defeated && !forceOffer && <PlayArea key={campaign.id} state={state} heroes={combatHeroes} send={send} saveTactical={saveTactical} acceptRecruit={acceptRecruit} startAttack={startAttack} finishAttack={finishAttack} startCast={startCast} finishCast={finishCast}
        startBeastArea={startBeastArea} finishBeastArea={finishBeastArea}
        journeyPreview={journeyPreview} confirmJourney={confirmJourney} confirmBreather={confirmBreather} confirmHarvest={confirmHarvest} confirmMeat={confirmMeat} buyGatheringTool={buyGatheringTool} confirmPickpocket={confirmPickpocket} finishRoomSearch={finishRoomSearch} settleTension={settleTension} rerollLuck={rerollLuck} beginWoundCare={beginWoundCare} confirmHazard={confirmHazard}
        requestedDestination={routeRequest?.campaign === campaign.id ? routeRequest.destination : undefined}
        onPlanDestination={destination => setRouteRequest(destination ? { campaign: campaign.id, destination } : undefined)}
        onCompany={() => view('company')} onWorld={() => view('world')} onInspect={inspectHero}
        onMarket={shoppers.length ? () => { setInspected(shoppers[0]!.id); setMarketOpen(true) } : undefined} />}
      {tab === 'company' && <Company key={campaign.id} state={state} heroes={heroes} send={send} defeated={defeated}
        importHero={file => void importFile(file, true)} exportHero={id => heroDownload(library, id)} inspectHero={inspectHero} onPlay={() => view('play')} onRewards={rewardShares.length ? () => setRewardOpen(true) : undefined} />}
      {tab === 'missions' && <Missions state={state} />}
      {tab === 'world' && <World key={campaign.id} state={state} send={send} onPlay={() => view('play')}
        plannedDestination={routeRequest?.campaign === campaign.id ? routeRequest.destination : undefined}
        onTravel={!state.pending && available(state).includes('travel') && heroes.some(hero => state.party.includes(hero.id) && (hero.hp ?? 0) > 0 && (hero.speed ?? 0) > 0)
          ? destination => { setRouteRequest({ campaign: campaign.id, destination }); setTab('play') } : undefined} />}
      {tab === 'journal' && <Journal key={campaign.id} state={state} send={send} heroes={heroes} />}
    </IcemarkMapSelection>}
    {rewardOpen && campaign && <CampaignRewards key={campaign.id} shares={rewardShares} heroes={rewardHeroes}
      close={() => setRewardOpen(false)} inspectHero={id => { setRewardOpen(false); inspectHero(id) }} />}
    {toDelete && <PlayDialog title={t('Excluir campanha', 'Delete campaign')} critical open onClose={() => setDeleting(undefined)}>
      <div className="solo-delete-confirm">
        <p>{t('Excluir permanentemente', 'Permanently delete')} <strong>{toDelete.name}</strong>?</p>
        <p>{t('As fichas da Companhia continuarão disponíveis. Exporte a campanha aqui se quiser guardar uma cópia.',
          'Company sheets will stay available. Export the campaign here if you want to keep a copy.')}</p>
        {warning && <p className="warning" role="alert">{warning}</p>}
        <div className="solo-actions">
          <button className="button" type="button" onClick={() => setDeleting(undefined)}>{t('Cancelar', 'Cancel')}</button>
          <button className="button" type="button" onClick={() => offer(toDelete)}>{t('Exportar cópia', 'Export copy')}</button>
          <button className="button solo-delete-submit" type="button" onClick={() => void removeCampaign()}>
            {t('Excluir definitivamente', 'Delete permanently')}</button>
        </div>
      </div>
    </PlayDialog>}
    {marketOpen && sheet && inspectedCharacter && changeSheet && shoppers.some(hero => hero.id === inspected) && <InventoryShopCatalog key={inspected}
      title={t('Mercado', 'Market')} state={sheet} sheet={inspectedCharacter} change={changeSheet} close={closeMarket}
      shopper={shoppers.length > 1 ? <label className="field">{t('Comprar para', 'Shop for')}
        <select value={inspected} onChange={event => setInspected(event.currentTarget.value)}>
          {shoppers.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
        </select>
      </label> : <strong>{sheet.name}</strong>} />}
    {!marketOpen && sheet && inspected && <PlayDialog
      title={resting ? t('Descanso de ', 'Rest for ') + sheet.name : sheet.name || t('Ficha de personagem', 'Character sheet')} open wide className="solo-hero-dialog"
      onClose={() => setInspected(undefined)}>
      {!resting && <p className="solo-sheet-note quiet">{localInspection
        ? changeSheet ? t('Os ajustes são salvos na ficha local.', 'Changes are saved on the local sheet.')
          : t('Ficha local em consulta. Abra a Ficha para editar.', 'Local sheet preview. Open the Sheet to edit.')
        : t('Os ajustes são salvos nesta ficha da Companhia.', 'Changes are saved to this Company sheet.')}</p>}
      {localInspection && !changeSheet && <a className="solo-sheet-note" href="#ficha" target="_blank" rel="noopener">{t('Editar ficha local', 'Edit local sheet')}</a>}
      {warning && <p className="warning" role="alert">{warning}</p>}
      <div className="character-sheet solo-hero-sheet">
        {resting && inspectedCharacter ? <RestSheet state={sheet} sheet={inspectedCharacter} change={changeSheet} /> : <>
          {progressActions && inspectedCharacter && <PlayProgress state={sheet} sheet={inspectedCharacter}
            onXp={progressActions.xp} onAdvance={requiresCampaignXp ? advanceInCampaign : progressActions.advance} advanceGate={advanceGate} />}
          {renderSheet(sheet, changeSheet)}
        </>}
      </div>
    </PlayDialog>}
  </main>
}

function RestSheet({ state, sheet, change }: {
  state: Decisions; sheet: ReturnType<typeof deriveCharacter>; change?: (patch: Partial<Decisions>) => void | Promise<boolean>
}) {
  const t = useT()
  const ration = sheet.gear.lines.find(({ item }) => item.id === 'rations')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const consume = async () => {
    if (!ration?.carried || !change || saving) return
    const result = planInventoryChange(state, sheet, { id: ration.item.id, quantity: ration.quantity - 1, carried: ration.carried - 1 })
    if (result.error) {
      setMessage(t('Confira as rações na ficha.', 'Check rations on the sheet.'))
      return
    }
    setSaving(true)
    try {
      const saved = await change(result.patch)
      setMessage(saved === false ? t('Falha ao salvar o consumo.', 'Failed to save ration use.')
        : t('Uma ração consumida.', 'One ration consumed.'))
    } finally { setSaving(false) }
  }
  return <div className="solo-rest-sheet">
    <section className="solo-rest-food" aria-labelledby="solo-rest-food-heading">
      <span className="solo-rest-food-icon" aria-hidden="true"><Backpack size={21} /></span>
      <div>
        <h2 id="solo-rest-food-heading">{t('Alimentação', 'Food')}</h2>
        <p>{t('Rações na carga', 'Carried rations')} <strong>{ration?.carried ?? 0}</strong></p>
      </div>
      {change && <button type="button" className="button solo-primary" disabled={!ration?.carried || saving} onClick={() => void consume()}>
        {saving ? t('Salvando…', 'Saving…') : t('Consumir 1 ração', 'Consume 1 ration')}</button>}
      {message && <small role="status">{message}</small>}
    </section>
    <PlayResources state={state} sheet={sheet} change={change} confirmSteps showLuckRest />
  </div>
}


