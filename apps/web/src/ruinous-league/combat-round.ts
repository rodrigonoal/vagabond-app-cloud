import { gaseous, needsProfile, tickAnger, canLevitate, agePotions, revealPotionUser } from './potion-time'
import { resolveTar, tarContest, type TarContest, type TarCommand } from './tar'
import { detonate } from './flask-area'
import { beastAction, beastArea, beastRecharge, isBeastArea, shockAttack } from './beast-area'
import { gmFormHero, gmHeroForm } from '@vagabond/domain/gm-druid'
import { expandPotionForm, comboBonus, feralAction, followBeastCombo, formAttacks, syncForms, type BeastCombo } from './spell-form'
import { counterOptions, stopEnemySpell } from './spell-counter'
import { dispelPlan, endMagic } from './spell-dispel'
import { bindHex, endHex, hexChoicesForCast, syncHexes, type AwayHex } from './hero-hex'
import { gmBreath } from '@vagabond/domain/gm-breath'
import { escapePlants, sproutContest, expireRoundFields, upgradeField, isHazardousGround, isSpellField, syncSpellFields } from './spell-field'
import { validMirage, type GmMirage } from '@vagabond/domain/gm-table'
import { soundSpell, amplified, muted, relayVoices, grantSpeech, understandsOpposition, compelAnswer, voiceSpell, type Answer, type Inquiry } from './spell-speech'
import { doomActive, recordDoom } from './spell-doom'
import { blindByLight, recordGlow, moonExposure } from './spell-radiance'
import { liftHeight, recordTempo } from './spell-tempo'
import { applyAge, leechThroughRound } from './spell-leech'
import { endFearTurn } from './spell-fear'
import { charmsTarget, breakCharms, charm, charmerInArea, type CharmDamage, activeUngarmax, applyContinual, conditionFocus, dismissContinual, sustainedDamage, isAffliction } from './spell-affliction'
import { crossLeaguePortal, teleportTerrain, type PortalCheck, type PortalCommand } from './spell-portal'
import { displacedTarget, rollTargetCheck, targetTotal, type TargetRoll } from './displacement'
import { recordLeagueTravel } from './league-travel'
import { canHear, focusedSight, isSight, linkSense, perceptionFor, retainLinks, type LinkCommand, type SensoryLink, type Sight } from './hero-senses'
import { canMaintainFocus, protectionUpkeepCost, steadyAim } from './spell-focus'
import { gmMoveTo } from '@vagabond/domain/gm-facing'
import { rollRust } from './spell-rust'
import { orderBeing, summonedGroup, type BeingOrder, type BeingResult } from './summon-turn'
import { checkBeastMorale, syncSummons } from './spell-summon'
import { collectForge, syncForgedGear } from './spell-forge'
import { syncEnchantedGear, type EnchantedGear } from './spell-items'
import { leagueBlessed } from './spell-bless'
import { recordGuide, syncGuide } from './spell-guide'
import { resolveLeagueFade } from './spell-fade'
import { gmActionDistance } from '@vagabond/domain/gm-action-range'
import type { GmSave } from '@vagabond/domain/gm-action-range'
import { deriveCharacter } from '@vagabond/domain/character'
import { spellForCalculator } from '@vagabond/domain/spell-calculator'
import { rangeLimits } from '@vagabond/domain/gear'
import { gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import type { GmRouteRequest } from '@vagabond/domain/gm-path'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmMapSemantic } from '@vagabond/domain/gm-map-semantics'
import { gmBlink, gmTeleportLanding, gmImmobile, gmMovementCells, newGmMovement } from '@vagabond/domain/gm-movement'
import { gmAttackFlank, gmTokenSide, gmTokenSize } from '@vagabond/domain/gm-size'
import { gmAddTimedCondition, gmCountdownFace, gmFinishEffect, gmMoraleStatus, gmRecordMorale, gmStepCountdown } from '@vagabond/domain/gm-tactical-events'
import { gmLimits, linkedToken, nextGmId, patchGmEnemy } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmEnemy, GmHero, GmMovementMode, GmTimedEffect, GmToken } from '@vagabond/domain/gm-table'
import { edgedTotal } from '@vagabond/domain/quick-roll'
import type { QuickDiceResult } from '@vagabond/domain/quick-roll'
import { currentResources, modifierTotal, sheetConditionEffects, virtuosoBenefits } from '@vagabond/domain/sheet-tracking'
import type { VirtuosoBenefit } from '@vagabond/domain/sheet-tracking'
import { spendLeagueStudy } from './study'
import { criticalCast, awardCritical, checkAccomplishment, rollCombatCheck } from './combat-dice'
import { leagueLeylineFavor, restoreLeagueLeylineMana } from './combat-leyline'
import { rollLeagueReinforcement } from './enemy-reinforcements'
import type { ReinforcementRoll } from './enemy-reinforcements'
import { useGoldenNeedle } from './petrification'
import { drinkLeagueAntitoxin } from './antitoxin'
import { changeSpellbook, type SpellbookCommand } from './spellbook'
import { provisionPlan, type Provision } from './provision'
import { alchemyPlan, type Catalyze, type UseCost } from './alchemy'
import { type PotionShape, drinkLeagueRecovery, tickLeagueRegeneration } from './recovery-potions'
import type { RecoveryReceipt } from './recovery-potions'
import { sleepRounds, wakeSleeper } from './spell-sleep'
import { resolveEnemyDeath } from '@vagabond/domain/gm-remains'
import { douseLeagueBurns, expireLeagueCombatConditions, finishLeagueSicknessRound, frostburn, igniteLeagueSpell, leagueBurns, recordLeagueFreeze, recordLeagueRoundCondition, startLeagueBurnTurn } from './combat-conditions'
import { endPetrification, isLeagueRayEffect, isLeagueSuspendedEffect, leagueCombatHero, leaguePetrifiedHeroes, projectLeagueMagicConditions,
  recordLeagueCombatHero, restoreLeagueMagicConditions, standLeagueHero } from './combat-hero'
import { planEarth, type EarthCommand } from './spell-earth'
import { recordGuise } from './spell-morph'
import { syncShrink, recordShrink } from './spell-shrink'
import { advanceLeagueEscape, advanceSticky, stickyProfile, syncLeagueRestraints } from './combat-restraints'
import { turnLeagueHero } from './hero-facing'
import { endLeagueRage, lethalPrecision, leagueFeature, leagueVirtuoso, startLeagueRage } from './hero-features'
import { layHands, type HandsCommand, type HandsReceipt } from './lay-hands'
import { recordLeagueHands, recordLeagueBlink, recordLeagueInk, recordLeagueLanding, recordLeagueRevival } from './combat-ink'
import { prepareLeagueImbue } from './hero-imbue'
import type { EscapeCommand, EscapeSave, StickyCommand } from './combat-restraints'
import { leaveBrokenGear, applyLeagueRustTouch, corrodeLeagueDefense } from './combat-corrosion'
import type { CorrosionRoll } from './combat-corrosion'
import { gmEnemyActionAvailable } from '@vagabond/domain/gm-opposition'
import { gmActionConsequences } from '@vagabond/domain/gm-resolution'
import { diceTotal } from './enemy-defense'
import { fixedStrikeDamage, leagueCorrodingStrike, leagueEnemyActions, leagueRustTouch, leagueSupportsStrike } from './enemy-procedures'
import { aimLeagueAntimagic, squeezing, leagueGround, leagueCombatTerrain, leagueEnemyInAntimagic, leagueHeroInAntimagic, leagueParticipantMovement } from './enemy-antimagic'
import { acceptLeagueEnemySave, applyLeagueEnemyStrike, beginLeagueEnemyExchange, declineLeagueEnemyReaction, rollLeagueEnemySave, selectLeagueEnemySave } from './enemy-defense'
import { readLeagueScroll, type ReadScroll } from './enchantment'
import { changeLeagueHand } from './hero-hands'
import type { HandChange } from './hero-hands'
import type { EnemyExchange } from './enemy-defense'
import type { CombatAccomplishment } from './expedition-xp'
import { enemyPassReason, applyLeagueEnemyMove, planLeagueEnemyTurn, planLeagueMidlineRetreat, planLeaguePursuitMove } from './enemy-turn'
import { acceptLeagueWeaponCheck, applyLeagueWeaponAttack, beginLeagueWeaponAttack, leagueEquippedWeapons, leagueSecondWeapon, leagueShotBlock, rerollLeagueWeaponDamage, rollLeagueWeaponCheck } from './hero-attack'
import type { AttackRequest, LeagueWeaponAttack, ThrownWeapon } from './hero-attack'
import { leagueSpellResolutionProfile, acceptLeagueSpellCheck, applyLeagueSpellCast, beginLeagueSpellCast, rerollLeagueSpellDamage, rollLeagueSpellCheck } from './hero-spell'
import type { Breath, CastRequest, LeagueSpellCast, SpellReceipt } from './hero-spell'
import { isLeagueEnfleshEffect, leagueRestoration } from './spell-restoration'
import { protectedFromAffliction, activeLeagueWards, leagueFocusImmunities, hostileMana, hostileUpkeep, leagueWardUpkeep, planLeagueFocus, resolveLeagueLifeFocus, retainLeagueFocus,
  startLeagueFocus, syncHostileFocus, updateLeaguePaidFocus } from './spell-focus'
import type { LeagueFocus } from './spell-focus'
import type { Revival } from './revival'
import { confirmLeagueWardCheck, leagueWarded, leagueWardOptions, rollLeagueWardCheck } from './spell-ward'
import type { LeagueWard } from './spell-ward'
import { leagueCastWardKey, leagueCastWardOptions, nextLeagueCastWard } from './cast-ward'
import type { CastWard } from './cast-ward'
import { expireLeagueWater } from './spell-water'
import { leagueRecentDeaths, recordLeagueFalls } from './life-window'
import { leagueDice } from './league-dice'
import type { PartyHero } from './party-save'
import { advanceLeagueDoor } from './doors'
import type { DoorCheck, DoorCommand, DoorReceipt } from './doors'

import { releaseControl, syncControl, tryControl, type Control, type ControlCommand, type ControlSave } from './potion-control'

type Pending =
  | ControlSave
  | PortalCheck
  | TarContest
  | { kind: 'sticky'; blessing?: number; hero: number; enemy: number; check?: QuickDiceResult; resume?: EnemyExchange }
  | { kind: 'parley'; hero: number; check: QuickDiceResult }
  | { kind: 'surprise'; heroes: number[]; check?: QuickDiceResult }
  | { kind: 'escape'; blessing?: number; hero: number; save: EscapeSave; check: QuickDiceResult }
  | { kind: 'weapon'; attack: LeagueWeaponAttack; resume?: EnemyExchange }
  | { kind: 'cast'; cast: LeagueSpellCast; resume?: EnemyExchange; warding?: CastWard; hex?: number }
  | { kind: 'defense'; exchange: EnemyExchange }
  | { kind: 'context'; enemy: number; action: string }
  | { kind: 'ward-focus' }
  | { kind: 'freeze-focus'; struggle?: number; resume?: EnemyExchange; displacement?: number; check?: QuickDiceResult; damageSteps?: number }
  | DoorCheck

type Hold = { hero: number; kind: 'action' | 'move'; round: number; expires: number }
type StatusDamageLog = { round: number; hits: { hero: number; damage: number; cube?: [number, number] }[] }
type EnemyBurnLog = { round: number; hits: { enemy: number; damage: number }[]; doused?: number[] }

export type LeagueBattle = {
  enchanted?: EnchantedGear[]
  encounter: GmEncounter; heroes: PartyHero[]; random: number
  phase: 'surprise' | 'heroes' | 'enemies' | 'victory' | 'defeat' | 'withdrawn'
  awayHexes?: AwayHex[]
  formRounds?: Record<number, number>
  enemyFormRounds?: Record<number, number>
  breathRounds?: Record<number, number>
  potionHeights?: Record<number, number>
  effects: Record<number, GmTimedEffect[]>; skippedMoves: number[]; damagedGroups?: string[]; priorCasualties?: number[]; surrendered?: number[]; pending?: Pending
  checkMarks?: CombatAccomplishment[]
  withdrawal?: { exit: number; round: number; pursued: boolean }
  holds?: Hold[]
  heldDefense?: Record<number, string[]>
  missedFirstTurn?: number[]
  secondWeapons?: Record<number, string>
  beastCombos?: Record<number, BeastCombo>
  sneakUsed?: number[]
  thrownWeapons?: ThrownWeapon[]
  declinedPassage?: true
  contact?: { relay?: number; voices?: number; faces: number[]; speaker?: number; bonus?: number; passage?: true }
  hunterMarks?: Record<number, number>
  rageAttacks?: number[]
  rageDamage?: number[]
  lastHands?: HandsReceipt
  lastPerformance?: { hero: number; benefit: VirtuosoBenefit; difficulty: number; roll: QuickDiceResult; passed: boolean }
  actedBeforeRound?: number[]
  answers?: Answer[]
  countersUsed?: number[]
  surprisedEnemies?: true
  fallAfterTurn?: Record<number, number>
  control?: Control[]; controlPass?: true
  links?: SensoryLink[]
  focus?: LeagueFocus
  wards?: LeagueWard[]
  lastLanding?: { target: number; side: 'hero' | 'enemy'; faces: number[]; damage: number }[]
  lastBurn?: StatusDamageLog
  lastEnemyBurn?: EnemyBurnLog
  webHits?: { enemy: number; rolled: number; hp: number }[]
  passedEnemies?: { enemy: number; reason: 'adhere' | NonNullable<ReturnType<typeof enemyPassReason>> }[]
  investigations?: { enemy: number; point: GmPoint }[]
  shakenAwake?: { by: number; target: number }[]
  lastReinforcements?: { round: number; rolls: ReinforcementRoll[] }
  lastSickness?: StatusDamageLog
  lastEscape?: { hero: number; passed: boolean }
  lastRecovery?: RecoveryReceipt
  lastRegeneration?: RecoveryReceipt[]
  lastRevival?: Revival[]
  lastOrder?: BeingResult
  packCheck?: { caster: number; roll: number; target: number; passed: boolean }
  lastAttack?: LeagueWeaponAttack['receipt']; lastDefense?: EnemyExchange['last']; lastCast?: SpellReceipt
  lastDoor?: DoorReceipt
  doorDamageAttempts?: number
}

export type LeagueBattleCommand = HandsCommand | ControlCommand | LinkCommand | SpellbookCommand | TarCommand | Inquiry | BeingOrder | PortalCommand | EscapeCommand | StickyCommand
  | { kind: 'hunters-mark'; hero: number; target: number }
  | { kind: 'rage'; hero: number }
  | { kind: 'perform'; hero: number; benefit: VirtuosoBenefit; cost: 'action' | 'move' }
  | { kind: 'imbue-prepare'; hero: number; weapon: string; spell: string; steps: number }
  | { kind: 'altitude'; hero: number; feet: number }
  | { kind: 'movement-mode'; hero: number; mode: GmMovementMode }
  | { kind: 'turn'; hero: number; direction: -1 | 1 }
  | ReadScroll
  | { kind: 'ride-being'; being: number; hero: number; cost: 'action' | 'move' }
  | { kind: 'command-beings'; hero: number; cost: 'action' | 'move' }
  | { kind: 'collect-forge'; hero: number; token: number; cost: 'action' | 'move' }
  | ({ kind: 'hand-change'; cost: 'action' | 'move' } & HandChange)
  | { kind: 'resume-enemy-turn' }
  | { kind: 'passage' }
  | { kind: 'relay'; hero: number }
  | { kind: 'parley-roll'; hero: number; choice: Parameters<typeof rollCombatCheck>[4] }
  | { kind: 'parley-accept'; hero: number; takeLuck?: true }
  | { kind: 'surprise-roll'; hero: number; choice: Parameters<typeof rollCombatCheck>[4] }
  | { kind: 'surprise-accept'; hero: number; takeLuck?: true }
  | { kind: 'move'; hero: number; point: GmPoint; mode: GmMovementMode }
  | { kind: 'earth-focus'; hero: number; change: EarthCommand }
  | { kind: 'unstick'; hero: number }
  | { kind: 'rush'; hero: number }
  | { kind: 'stand'; hero: number }
  | { kind: 'blink'; hero: number; point: GmPoint }
  | { kind: 'sight'; hero: number; source: Sight; cost: 'action' | 'move' | 'focus' }
  | { kind: 'sharpshooter'; hero: number }
  | { kind: 'skip-move'; hero: number }
  | { kind: 'douse'; hero: number }
  | { kind: 'golden-needle'; hero: number; target: number }
  | (Provision & { cost: UseCost })
  | (Catalyze & { cost: UseCost })
  | { kind: 'antitoxin'; hero: number; cost?: UseCost }
  | { kind: 'recovery'; hero: number; key: string; cost?: UseCost; shape?: PotionShape }
  | { kind: 'end-turn' }
  | { kind: 'withdraw' }
  | { kind: 'hold-defense'; hero: number }
  | { kind: 'hold'; hero: number; choice: Hold['kind'] }
  | { kind: 'use-held-move'; hero: number }
  | { kind: 'weapon'; hero: number; request: AttackRequest }
  | { kind: 'weapon-roll'; choice: Parameters<typeof rollLeagueWeaponCheck>[1] }
  | { kind: 'weapon-cancel' }
  | { kind: 'weapon-accept'; benefit?: Parameters<typeof acceptLeagueWeaponCheck>[1] }
  | { kind: 'weapon-reroll-damage'; group: number; die: number; face: number }
  | { kind: 'weapon-apply' }
  | { kind: 'beast-area'; hero: number; aim?: GmPoint }
  | { kind: 'prepare-breath'; hero: number }
  | { kind: 'breath'; hero: number; aim: GmPoint; breath: Breath }
  | { kind: 'counterspell'; hero: number; source: number; tap?: number }
  | { kind: 'cast'; hero: number; request: CastRequest }
  | { kind: 'cast-roll'; choice: Parameters<typeof rollLeagueSpellCheck>[1] }
  | { kind: 'cast-cancel' }
  | { kind: 'cast-accept'; benefit?: Parameters<typeof acceptLeagueSpellCheck>[1] }
  | { kind: 'cast-reroll-damage'; group: number; die: number; face: number }
  | { kind: 'cast-apply'; hex?: number }
  | { kind: 'end-hex'; hero: number; spell?: string }
  | { kind: 'dismiss-continual'; name: string }
  | { kind: 'drop-focus'; hero: number; spell: string }
  | { kind: 'ward-upkeep'; caster: number; maintain: boolean }
  | { kind: 'freeze-upkeep-roll'; caster: number; choice: TargetRoll; damageSteps?: number; mirage?: GmMirage }
  | { kind: 'freeze-upkeep-accept'; caster: number; takeLuck?: true; damageCrit?: true; guideCrit?: true; shrinkCrit?: true; continual?: true; paralyze?: true; intense?: true; hour?: true; groundCrit?: true; blind?: true; vulnerable?: true }
  | { kind: 'freeze-upkeep-decline'; caster: number }
  | { kind: 'save-select'; key: string; save: GmSave }
  | { kind: 'save-roll'; key: string; choice: Parameters<typeof rollLeagueEnemySave>[2]; weapon?: string }
  | { kind: 'save-accept'; key: string; benefit?: Parameters<typeof acceptLeagueEnemySave>[2] }
  | { kind: 'save-apply'; key: string }
  | { kind: 'ward-roll'; key: string; caster: number; mana: number; choice: Parameters<typeof rollLeagueWardCheck>[4] }
  | { kind: 'ward-confirm'; key: string; takeLuck?: true }
  | { kind: 'ward-decline'; key: string }
  | { kind: 'decline-reaction'; hero: number }
  | DoorCommand

export const leagueBattleWards = (state: LeagueBattle) => activeLeagueWards(state.wards, state.focus, state.encounter.time.round)

export function leagueBattlePartyHero(state: LeagueBattle, hero: PartyHero) {
  const effects = state.effects[hero.id]
  if (leagueHeroInAntimagic(state.encounter, hero.id)) return projectLeagueMagicConditions(hero, effects)
  // A party member caught in an ally's Charm can still attack monsters.
  // Check harmful area casts against the actual caster separately.
  return effects?.some(effect => effect.charmCaster)
    ? projectLeagueMagicConditions(hero, effects.filter(effect => effect.charmCaster)) : hero
}

export function leagueBattleHeroes(state: LeagueBattle) {
  const wards = leagueBattleWards(state)
  return state.heroes.map((hero) => {
    const antimagic = leagueHeroInAntimagic(state.encounter, hero.id)
    const actor = leagueCombatHero(hero, state.effects[hero.id], leagueFocusImmunities(state.focus, hero.id), !antimagic && leagueWarded(wards, hero.id), antimagic)
    const sense = perceptionFor(state, hero.id)
    if (sense) Object.assign(actor, { focusedSight: sense })
    if (actor.combat && gmBreath(actor)) actor.combat.breathPrepared = !!state.breathRounds?.[hero.id]
    const form = !antimagic && gmHeroForm(state.encounter, hero.id)
    if (!form) return actor
    const shaped = gmFormHero(actor, form)
    if (shaped.combat && hero.potions?.some(p => p.id === 'potion-freedom')) {
      shaped.combat.immunities = [...new Set([...(shaped.combat.immunities ?? []), 'restrained' as const, 'paralyzed' as const])]
    }
    return leagueWarded(wards, hero.id) ? { ...shaped, armor: (shaped.armor ?? 0) + 1 } : shaped
  })
}
const hostile = (board: GmEncounter, enemy: GmEnemy) => {
  const token = linkedToken(board, { type: 'creature', id: enemy.id })
  return !!token && gmTokenSide(token) === 'opposition'
}

function finishIfDecided(state: LeagueBattle): LeagueBattle {
  state = syncSummons(syncForgedGear(syncLeagueRestraints(syncLeagueSpells(state))))
  // Thrown weapons and broken equipment can leave a hand without a hand-change command.
  for (const hero of state.heroes) {
    if (state.heldDefense?.[hero.id]) state = retainEquippedDefense(state, hero)
  }
  const standing = leagueBattleHeroes(state).some((hero) => (hero.hp ?? 0) > 0)
  const fighting = state.control?.length || state.encounter.enemies.some((enemy) => enemy.hp > 0 && hostile(state.encounter, enemy))
  if (standing && fighting) return state
  return expireLeagueCombatConditions(syncLeagueRestraints(syncLeagueSpells({ ...state, encounter: expireLeagueWater(state.encounter, true),
    phase: standing ? 'victory' : 'defeat', breathRounds: undefined, secondWeapons: undefined, beastCombos: undefined, pending: undefined, focus: undefined, wards: undefined })))
}

function resolveMorale(state: LeagueBattle, endOfRound = false): LeagueBattle {
  state = checkBeastMorale(state, endOfRound)
  let { encounter } = state
  // Remains persist on revisits. Only losses during this battle affect group size and Morale.
  const opposition = encounter.enemies.filter((enemy) => enemy.kind !== 'npc' && hostile(encounter, enemy)
    && !state.priorCasualties?.includes(enemy.id))
  const groups = new Map(opposition.sort((a, b) => a.id - b.id).map((enemy) => [enemy.group ?? '', enemy]))
  const surrendered = new Set(state.surrendered)
  const dice = leagueDice(state.random)
  for (const [group, enemy] of groups) {
    const view = { ...encounter, enemies: opposition }
    const damageFree = endOfRound && state.damagedGroups !== undefined && !state.damagedGroups.includes(group)
    const status = gmMoraleStatus(view, enemy, damageFree)
    if (status.target === undefined || !status.triggers.length || (status.prior?.passes ?? 0) >= 3) continue
    const roll = status.guaranteed ? undefined : dice.roll([{ sides: 6, count: 2 }]).groups[0].dice.flat().reduce((sum, face) => sum + face, 0)
    const { moraleRecords } = gmRecordMorale(view, enemy, damageFree, roll)
    if (roll === undefined || roll <= status.target) {
      encounter = { ...encounter, moraleRecords }
      continue
    }
    for (const member of opposition) {
      if ((member.group ?? '') === group && member.hp > 0 && member.morale !== null && !member.conditions.includes('berserk')) surrendered.add(member.id)
    }
    encounter = { ...encounter, moraleRecords }
  }
  if (surrendered.size !== (state.surrendered?.length ?? 0)) {
    encounter = { ...encounter, tokens: encounter.tokens.map((token) =>
      token.enemyId !== undefined && surrendered.has(token.enemyId) ? { ...token, side: 'neutral' } : token) }
  }
  return finishIfDecided({ ...state, encounter, random: dice.state, ...(surrendered.size > 0 && { surrendered: [...surrendered] }) })
}

export function beginLeagueBattle(encounter: GmEncounter, heroes: PartyHero[], random: number, surprised: readonly number[] = [],
  surpriseEnemies = false): LeagueBattle | undefined {
  if (encounter.grid?.mode === 'hex' || !heroes.length || !encounter.enemies.some((enemy) => hostile(encounter, enemy))
    || heroes.some(({ id }) => !encounter.heroIds.includes(id) || !linkedToken(encounter, { type: 'hero', id }))
    || surprised.some((id) => !heroes.some((hero) => hero.id === id))) return
  const effects: LeagueBattle['effects'] = {}
  for (const hero of heroes) {
    const active = leagueCombatHero(hero).conditions
    const entries = hero.sickness && active.includes('sickened') ? [...hero.sickness] : []
    if (hero.stoneCurse && active.includes('incapacitated')) entries.push({ id: nextGmId(entries), name: 'petrification',
      condition: 'incapacitated', ...hero.stoneCurse, timing: 'manual' })
    if (entries.length) effects[hero.id] = entries
  }
  encounter = aimLeagueAntimagic(encounter, heroes.map((hero) => leagueCombatHero(hero)))
  const priorCasualties = encounter.enemies.filter(enemy => !enemy.hp).map(enemy => enemy.id)
  const opened = finishIfDecided({ encounter: { ...encounter, moraleRecords: undefined, acted: { heroIds: [], enemyIds: [] }, time: { ...encounter.time, round: 1 },
    tokens: encounter.tokens.map((token) => ({ ...token, movement: undefined })) },
    heroes: heroes.map((hero) => hero.sickness || hero.stoneCurse ? { ...hero, sickness: undefined, stoneCurse: undefined } : hero),
    random: (random >>> 0) || 1, phase: 'heroes', effects, skippedMoves: [], damagedGroups: [], ...(priorCasualties.length && { priorCasualties }),
    ...(surpriseEnemies && { surprisedEnemies: true as const }) })
  if (opened.phase !== 'heroes') return opened
  const ready = { ...opened, heroes: opened.heroes.map((hero) => restoreLeagueLeylineMana(opened.encounter, hero)) }
  // A continual Amplify can still be active on a return to the same room.
  const opposition = encounter.enemies.filter(e => e.hp && hostile(encounter, e))
  if (surprised.length && opposition.length && opposition.every(e => amplified(ready, e))) return ready
  const checks = heroes.filter((hero) => surprised.includes(hero.id) && surpriseProfile(hero)).map(({ id }) => id)
  return checks.length ? { ...ready, phase: 'surprise', pending: { kind: 'surprise', heroes: checks } } : ready
}

export function beginLeagueContact(state: LeagueBattle, voices?: number): LeagueBattle {
  const opposition = state.encounter.enemies.filter((enemy) => enemy.hp && hostile(state.encounter, enemy))
  if (state.contact || state.declinedPassage || !opposition.length || (voices !== undefined ? !understandsOpposition(state, voices) : !opposition.every(({ profileId }) =>
    profileId && ['goblin', 'bugbear', 'ogre'].includes(profileId)))) return state
  const dice = leagueDice(state.random)
  const faces = dice.roll([{ sides: 6, count: 2 }]).groups[0].dice.flat()
  return { ...state, random: dice.state, contact: { faces, ...(voices && { voices }) } }
}

export function reactionTotal(contact: NonNullable<LeagueBattle['contact']>) {
  return contact.faces[0] + contact.faces[1] + (contact.bonus ?? 0)
}

export function canPassPeacefully(state: LeagueBattle) {
  return state.phase === 'heroes' && !state.pending && state.contact && reactionTotal(state.contact) >= 10
    && (state.contact.speaker !== undefined || (state.contact.voices ? understandsOpposition(state, state.contact.voices) : state.encounter.time.round === 1 && !state.encounter.acted?.heroIds.length))
}

export function parleyProfile(state: LeagueBattle, id: number) {
  const { contact, encounter } = state
  if (!canHear(state, id)) return
  if (contact?.voices && !understandsOpposition(state, id)) return
  if (contact && !contact.voices && !encounter.enemies.some(e => e.hp && hostile(encounter, e) && !muted(state, e))) return
  if (!contact || contact.speaker !== undefined || state.phase !== 'heroes' || encounter.acted?.heroIds.includes(id)
    || encounter.time.round === 1 && (reactionTotal(contact) <= 3 || state.missedFirstTurn?.includes(id))) return
  const hero = state.heroes.find((member) => member.id === id)
  const actor = linkedToken(encounter, { type: 'hero', id })
  if (!hero || !actor || hero.fallen) return
  const sheet = deriveCharacter(hero.choices)
  const { hp, luck } = currentResources(sheet, hero.choices.tracking)
  const { active } = sheetConditionEffects(sheet, hero.choices.tracking)
  const skill = sheet.skillList.find(({ id }) => id === 'influence')
  if (!hp || skill?.difficulty == null || active.has('incapacitated') || active.has('unconscious')) return
  const terrain = leagueCombatTerrain(encounter)
  const relay = relayVoices(state, id)[0]?.id
  const heard = !!relay || encounter.enemies.some((enemy) => {
    const target = linkedToken(encounter, { type: 'creature', id: enemy.id })
    return enemy.hp && hostile(encounter, enemy) && target && !leagueShotBlock(terrain, actor, target, rangeLimits.near)
  })
  return { hero, heard, relay, difficulty: skill.difficulty, luck: luck ?? 0, edgeBalance: -Number(active.has('confused')),
    presence: sheet.stats.find(({ id }) => id === 'presence')?.value ?? 0, critical: skill.socialCrit ?? 20 }
}

function resolveParley(state: LeagueBattle, command: Extract<LeagueBattleCommand, { kind: 'parley-roll' | 'parley-accept' }>): LeagueBattle | undefined {
  const { pending } = state
  if (pending && (pending.kind !== 'parley' || pending.hero !== command.hero)) return
  const profile = parleyProfile(state, command.hero)
  if (!profile?.heard) return
  const { hero } = profile
  if (command.kind === 'parley-roll') {
    const rolled = rollCombatCheck(hero, state.random, pending?.check, profile.edgeBalance, command.choice)
    return rolled && { ...state, random: rolled.random, heroes: state.heroes.map((entry) => entry === hero ? rolled.hero : entry),
      pending: { kind: 'parley', hero: hero.id, check: rolled.check } }
  }
  const group = pending?.check.groups[0]
  if (!pending || !group || command.takeLuck && group.dice[0][0] < profile.critical) return
  const speaker = awardCritical(hero, group.dice[0][0] >= profile.critical, command.takeLuck)
  if (!speaker) return
  const passed = edgedTotal(group.dice[0], group.edge, 0) >= profile.difficulty
  const mark = checkAccomplishment(pending.check, passed)
  const dice = leagueDice(state.random)
  const faces = dice.roll([{ sides: 6, count: 2 }]).groups[0].dice.flat()
  return { ...state, pending: undefined, heroes: state.heroes.map((entry) => entry === hero ? speaker : entry),
    encounter: markActed(state.encounter, 'heroIds', hero.id), random: dice.state,
    contact: { faces, speaker: hero.id, bonus: passed ? profile.presence : 0 },
    ...(mark && { checkMarks: [...new Set([...state.checkMarks ?? [], mark])] }) }
}

export function surpriseProfile(hero: PartyHero, state?: LeagueBattle) {
  const { choices } = hero
  const sheet = deriveCharacter(choices)
  const { hp, luck } = currentResources(sheet, choices.tracking)
  const detect = sheet.skillList.find(({ id }) => id === 'detect')
  const { active } = sheetConditionEffects(sheet, choices.tracking)
  if (hero.fallen || !hp || detect?.difficulty == null) return
  const loud = state?.encounter.enemies.some(e => e.hp && hostile(state.encounter, e) && amplified(state, e))
  return { difficulty: detect.difficulty, luck: luck ?? 0, ...(loud && { loud }),
    edgeBalance: Number(!!loud) + Number(sheet.countPerk('situational-awareness') > 0) - Number(active.has('confused')) }
}

function resolveSurprise(state: LeagueBattle, command: Extract<LeagueBattleCommand, { kind: 'surprise-roll' | 'surprise-accept' }>): LeagueBattle | undefined {
  const pending = state.pending
  if (state.phase !== 'surprise' || pending?.kind !== 'surprise' || pending.heroes[0] !== command.hero) return
  const hero = state.heroes.find(({ id }) => id === command.hero)
  const profile = hero && surpriseProfile(hero, state)
  if (!hero || !profile) return
  if (command.kind === 'surprise-roll') {
    const rolled = rollCombatCheck(hero, state.random, pending.check, profile.edgeBalance, command.choice)
    return rolled && { ...state, random: rolled.random, heroes: state.heroes.map((entry) => entry.id === hero.id ? rolled.hero : entry),
      pending: { ...pending, check: rolled.check } }
  }
  const group = pending.check?.groups[0]
  if (!group || command.takeLuck && group.dice[0][0] !== 20) return
  const updatedHero = awardCritical(hero, group.dice[0][0] === 20, command.takeLuck)
  if (!updatedHero) return
  const passed = edgedTotal(group.dice[0], group.edge, 0) >= profile.difficulty
  const mark = checkAccomplishment(pending.check, passed)
  const updated = { ...state, heroes: state.heroes.map((entry) => entry.id === hero.id ? updatedHero : entry),
    ...(!passed && { encounter: markActed(state.encounter, 'heroIds', hero.id), skippedMoves: [...state.skippedMoves, hero.id],
      missedFirstTurn: [...state.missedFirstTurn ?? [], hero.id] }),
    ...(mark && { checkMarks: [...new Set([...state.checkMarks ?? [], mark])] }),
  }
  const remaining = pending.heroes.slice(1)
  if (remaining.length) return { ...updated, pending: { kind: 'surprise', heroes: remaining } }
  const canAct = leagueBattleHeroes(updated).some(({ id, hp, conditions }) => !!hp && !gmImmobile(conditions) && !updated.missedFirstTurn?.includes(id))
  return canAct ? { ...updated, phase: 'heroes', pending: undefined } : beginEnemyTurn({ ...updated, pending: undefined })
}

function markActed(encounter: GmEncounter, side: 'heroIds' | 'enemyIds', actor: number): GmEncounter {
  const acted = encounter.acted ?? { heroIds: [], enemyIds: [] }
  return acted[side].includes(actor) ? encounter : { ...encounter, acted: { ...acted, [side]: [...acted[side], actor] } }
}

export function leagueCarriedHold(state: LeagueBattle, hero: number, kind: Hold['kind']) {
  return state.phase === 'heroes' && state.holds?.some((hold) => hold.hero === hero && hold.kind === kind
    && hold.expires === state.encounter.time.round && hold.round < state.encounter.time.round)
}

const currentHeldMove = (state: LeagueBattle, hero: number) => state.holds?.some((hold) =>
  hold.hero === hero && hold.kind === 'move' && hold.round === state.encounter.time.round)

function declareHold(state: LeagueBattle, id: number, kind: Hold['kind']): LeagueBattle | undefined {
  if (state.phase !== 'heroes' || state.pending || state.holds?.some(({ hero }) => hero === id)) return
  const hero = leagueBattleHeroes(state).find((entry) => entry.id === id)
  const token = linkedToken(state.encounter, { type: 'hero', id })
  if (!hero?.hp || hero.conditions.includes('berserk') || gmImmobile(hero.conditions) || !token) return
  const usedAction = state.encounter.acted?.heroIds.includes(id)
  if (kind === 'action' ? usedAction : state.skippedMoves.includes(id) || token.movement?.spent
    || !leagueParticipantMovement(state.encounter, token, hero).effective) return
  const round = state.encounter.time.round
  const partyHero = state.heroes.find(({ id: actor }) => actor === id)!
  const expires = round + Number(deriveCharacter(partyHero.choices).features.some(({ id: feature }) => feature === 'stalwart'))
  const encounter = kind === 'action' ? markActed(state.encounter, 'heroIds', id) : state.encounter
  return { ...state, encounter, holds: [...state.holds ?? [], { hero: id, kind, round, expires }] }
}

function withHeldDefense(state: LeagueBattle, id: number, weapons: string[]): LeagueBattle {
  const heldDefense = { ...state.heldDefense }
  if (weapons.length) heldDefense[id] = weapons
  else delete heldDefense[id]
  return { ...state, heldDefense: Object.keys(heldDefense).length ? heldDefense : undefined }
}

function retainEquippedDefense(state: LeagueBattle, hero: PartyHero) {
  const held = state.heldDefense?.[hero.id]
  if (!held) return state
  const equipment = leagueEquippedWeapons(hero, true)
  const kept = held.filter(key => equipment.includes(key))
  return kept.length === held.length ? state : withHeldDefense(state, hero.id, kept)
}

function sacrificeHold(state: LeagueBattle, id: number): LeagueBattle | undefined {
  const hold = state.holds?.find(hold => hold.hero === id)
  const hero = state.heroes.find(hero => hero.id === id)
  if (!hold || !hero || hero.choices.tracking?.wildShape) return
  const exchange = state.pending?.kind === 'defense' ? state.pending.exchange : undefined
  if (exchange ? exchange.roll || exchange.ward || exchange.incoming || exchange.queue[0]?.outcome ||
    (exchange.reaction !== undefined ? exchange.reaction !== id || !exchange.held : exchange.queue[0]?.target?.id !== id)
    : state.pending || state.phase !== 'heroes') return
  const weapons = leagueEquippedWeapons(hero, true)
  if (!weapons.length) return
  const updated = withHeldDefense({ ...state, holds: state.holds?.filter(row => row.hero !== id),
    skippedMoves: hold.kind === 'move' && hold.round === state.encounter.time.round && !state.skippedMoves.includes(id)
      ? [...state.skippedMoves, id] : state.skippedMoves }, id, weapons)
  return exchange?.reaction === id ? recordExchange(updated, declineLeagueEnemyReaction(exchange, id)) : updated
}

function heldMoveExchange(state: LeagueBattle, hero: number) {
  const exchange = state.pending?.kind === 'defense' ? state.pending.exchange : undefined
  return exchange?.held === 'move' && exchange.reaction === hero ? exchange : undefined
}

export function leagueBattleMoves(state: LeagueBattle, id: number, mode: GmMovementMode, route?: GmRouteRequest) {
  const held = heldMoveExchange(state, id)
  if ((!held && (state.phase !== 'heroes' || state.pending || currentHeldMove(state, id))) || state.skippedMoves.includes(id)) return []
  const heroes = leagueBattleHeroes(state)
  const hero = heroes.find((entry) => entry.id === id)
  const token = linkedToken(state.encounter, { type: 'hero', id })
  if (!hero || !token || state.potionHeights?.[id] && mode !== 'fly') return []
  const rules = leagueParticipantMovement(state.encounter, { ...token, movementMode: mode }, hero)
  const movement = token.movement
  if (rules.movementMode !== mode || (movement?.spent || movement?.extra) && token.movementMode !== mode
    || rules.dazed && state.encounter.acted?.heroIds.includes(id) && !movement?.dazedAction) return []
  const terrain = gmHeroForm(state.encounter, id)?.profileId === 'spider-giant' && !leagueHeroInAntimagic(state.encounter, id)
    ? { ...state.encounter, tokens: state.encounter.tokens.filter(t => !t.spiderWeb) } : state.encounter
  const ground = leagueGround(leagueCombatTerrain(terrain), { ...token, movementMode: mode }, hero)
  if (ground.stuck) return []
  return gmMovementCells(ground.board, token, { ...rules, stopAt: ground.stopAt }, heroes, route)
    .map((point) => ({ ...point, cost: point.cost * (rules.prone ? 2 : 1) }))
}

// The GM solver owns range, footprint, line of travel and occupied landing cells.
// Project maintained Blink for this round only. Dropping Focus revokes it immediately.
export function leagueBlinkPlan(state: LeagueBattle, id: number, heroes = leagueBattleHeroes(state)) {
  const held = heldMoveExchange(state, id)
  if ((!held && (state.phase !== 'heroes' || state.pending || currentHeldMove(state, id))) || state.skippedMoves.includes(id)) return
  const token = linkedToken(state.encounter, { type: 'hero', id })
  const hero = heroes.find(actor => actor.id === id)
  if (!token || !hero?.hp || token.movement?.extra || leagueHeroInAntimagic(state.encounter, id)) return
  const caster = Object.entries(state.focus ?? {}).find(([, entries]) => entries.some(entry =>
    entry.spell === 'blink' && entry.targets.includes(id)))
  const source = caster && linkedToken(state.encounter, { type: 'hero', id: Number(caster[0]) })
  const party = source ? heroes.map(actor => actor.id !== id ? actor : { ...actor,
    effects: [...actor.effects ?? [], { id: nextGmId(actor.effects ?? []), name: 'blink', timing: 'round' as const, remaining: 1, blinkCaster: source.id }] }) : heroes
  const board = teleportTerrain(leagueCombatTerrain(state.encounter))
  if (leagueGround(board, token, hero).stuck) return
  const accepts = gmTeleportLanding(board, token, party, true)
  if (!accepts) return
  return { accepts, token, board, party, held }
}

function blinkHero(state: LeagueBattle, id: number, point: GmPoint): LeagueBattle | undefined {
  const plan = leagueBlinkPlan(state, id)
  if (!plan) return
  const { board, token, party, held } = plan
  const moved = gmBlink(board, token, party, point)
  if (moved === token) return
  const encounter = { ...state.encounter, tokens: state.encounter.tokens.map(item => item.id === token.id ? moved : item) }
  recordLeagueBlink(encounter, token.id)
  const next = { ...state, encounter, skippedMoves: [...state.skippedMoves, id] }
  return held ? { ...next, holds: next.holds?.filter(hold => hold.hero !== id),
    pending: { kind: 'defense' as const, exchange: { ...held, encounter, heroes: leagueBattleHeroes(next), movedDuringHold: true } } } : next
}

function heroMove(state: LeagueBattle, command: Extract<LeagueBattleCommand, { kind: 'move' | 'rush' | 'stand' | 'skip-move' | 'unstick' }>): LeagueBattle | undefined {
  const held = command.kind === 'move' && heldMoveExchange(state, command.hero)
  if ((!held && (state.phase !== 'heroes' || state.pending || currentHeldMove(state, command.hero)))
    || state.skippedMoves.includes(command.hero)) return
  const heroes = leagueBattleHeroes(state)
  const hero = heroes.find(({ id }) => id === command.hero)
  const token = linkedToken(state.encounter, { type: 'hero', id: command.hero })
  if (!hero || !token) return
  const option = command.kind === 'move' ? { ...token, movementMode: command.mode } : token
  const rules = leagueParticipantMovement(state.encounter, option, hero)
  const speed = rules.effective
  if (rules.unable || !speed) return
  const usedAction = state.encounter.acted?.heroIds.includes(hero.id)
  const movement = token.movement ?? newGmMovement(token)
  if (command.kind === 'unstick') {
    if (usedAction || rules.dazed || !rules.remaining || !leagueGround(leagueCombatTerrain(state.encounter), token, hero).stuck) return
    const board = markActed(state.encounter, 'heroIds', hero.id)
    return { ...state, encounter: { ...board, tokens: board.tokens.map(entry => entry.id === token.id
      ? { ...token, movement: { ...movement, adhesiveAction: true } } : entry) } }
  }
  if ((command.kind === 'stand' || command.kind === 'rush') && leagueGround(leagueCombatTerrain(state.encounter), token, hero).stuck) return
  if (command.kind === 'stand') {
    if (!rules.prone || (rules.remaining ?? 0) < rules.standCost || rules.dazed && usedAction && !movement.dazedAction) return
    const board = rules.dazed ? markActed(state.encounter, 'heroIds', hero.id) : state.encounter
    return { ...state, heroes: state.heroes.map((entry) => entry.id === hero.id ? standLeagueHero(entry) : entry),
      effects: { ...state.effects, [hero.id]: state.effects[hero.id]?.filter(({ condition }) => condition !== 'prone') ?? [] },
      encounter: { ...board, tokens: board.tokens.map((entry) => entry.id === token.id
        ? { ...token, movementMode: rules.movementMode, movement: { ...movement, dazedAction: rules.dazed || movement.dazedAction,
          spent: movement.spent + rules.standCost } } : entry) } }
  }
  if (command.kind === 'skip-move') {
    return movement.spent || movement.extra ? undefined : { ...state, skippedMoves: [...state.skippedMoves, hero.id] }
  }
  if (command.kind === 'rush') {
    const carried = usedAction && leagueCarriedHold(state, hero.id, 'action')
    if (usedAction && !carried || rules.rushBlocked || rules.dazed) return
    const board = markActed(state.encounter, 'heroIds', hero.id)
    return { ...state, ...(carried && { holds: state.holds?.filter(({ hero: id }) => id !== hero.id) }),
      encounter: { ...board, tokens: board.tokens.map((entry) => entry.id === token.id
      ? { ...token, movementMode: rules.movementMode, movement: { ...movement, extra: movement.extra + (rules.rushSpeed ?? speed) } } : entry) } }
  }
  let route: GmPoint[] = []
  const choice = leagueBattleMoves(state, hero.id, command.mode, {
    destination: command.point, report: (anchors) => { route = anchors },
  }).find(({ x, y }) => x === command.point.x && y === command.point.y)
  if (!choice) return
  const board = rules.dazed ? markActed(state.encounter, 'heroIds', hero.id) : state.encounter
  const encounter = { ...board, tokens: board.tokens.map((entry) => entry.id === token.id
    ? recordLeagueTravel(token, { ...gmMoveTo(token, command.point), movementMode: command.mode, movement: { ...movement, dazedAction: rules.dazed || movement.dazedAction,
      spent: movement.spent + choice.cost } }, route) : entry) }
  const member = state.heroes.find(h => h.id === hero.id)
  let moved = { ...state, encounter: member && squeezing(encounter, token) ? expandPotionForm(encounter, member) : encounter }
  if (state.focus && hero.effects?.some(isLeagueRayEffect)) {
    const focus = retainLeagueFocus(state.focus, state.heroes.map((member) => leagueBattlePartyHero(moved, member)))
    if (focus !== state.focus) moved = syncLeagueSpells({ ...moved, focus })
  }
  return held ? { ...moved, holds: moved.holds?.filter(({ hero: id }) => id !== hero.id),
    pending: { kind: 'defense', exchange: { ...held, encounter: moved.encounter, heroes: leagueBattleHeroes(moved), movedDuringHold: true } } } : moved
}

function useCarriedMove(state: LeagueBattle, hero: number): LeagueBattle | undefined {
  if (state.pending || !leagueCarriedHold(state, hero, 'move') || state.skippedMoves.includes(hero)) return
  const { encounter } = state
  const token = linkedToken(encounter, { type: 'hero', id: hero })
  const actor = leagueBattleHeroes(state).find(({ id }) => id === hero)
  const rules = token && actor && leagueParticipantMovement(encounter, token, actor)
  if (!token || !rules || !rules.effective || rules.dazed && encounter.acted?.heroIds.includes(hero)) return
  const movement = token.movement ?? newGmMovement(token)
  const moved = { ...token, movementMode: rules.movementMode, movement: { ...movement, extra: movement.extra + rules.effective } }
  return { ...state, holds: state.holds?.filter(({ hero: id }) => id !== hero),
    encounter: { ...encounter, tokens: encounter.tokens.map((entry) => entry.id === token.id ? moved : entry) } }
}

export const leagueExits = (encounter: GmEncounter) => encounter.tokens.filter((token) =>
  token.publication?.visible !== false && gmMapSemantic(token) === 'start')

export function leagueWithdrawal(state: LeagueBattle) {
  if (state.phase !== 'heroes' || state.pending) return
  const { encounter } = state
  const heroes = leagueBattleHeroes(state).filter(({ hp }) => (hp ?? 0) > 0)
  const party = new Map<number, GmToken>()
  for (const hero of heroes) {
    const token = linkedToken(encounter, { type: 'hero', id: hero.id })
    const rules = token && leagueParticipantMovement(encounter, token, hero)
    if (hero.conditions.includes('berserk')) return { blocked: 'berserk', hero } as const
    if (encounter.acted?.heroIds.includes(hero.id)) return { blocked: 'action', hero } as const
    if (!token || !rules || rules.unable || !(rules.remaining && rules.remaining > 0)
      || state.skippedMoves.includes(hero.id) || currentHeldMove(state, hero.id)) return { blocked: 'move', hero } as const
    if (leagueGround(leagueCombatTerrain(encounter), token, hero).stuck) return { blocked: 'adhere', hero } as const
    const movement = token.movement ?? newGmMovement(token)
    party.set(token.id, { ...token, movement: { ...movement, spent: movement.spent + rules.remaining } })
  }
  if (!party.size) return
  // Heroes leave in succession, so the first Hero out can clear the doorway for the others.
  const terrain = leagueCombatTerrain(encounter)
  const path = { ...terrain, tokens: terrain.tokens.filter(({ id }) => !party.has(id)) }
  let obstruction: { blocked: 'line' | 'path'; hero: typeof heroes[number] } | undefined
  const exit = leagueExits(encounter).find((marker) => {
    // At a narrow door the last Hero can queue behind a companion already at the exit.
    const line = [marker]
    const waiting = new Set(party.keys())
    for (const front of line) {
      for (const id of waiting) {
        const token = party.get(id)!
        if (gmActionDistance(token, front) > rangeLimits.close) continue
        line.push(token)
        waiting.delete(id)
      }
    }
    for (const hero of heroes) {
      const token = linkedToken(encounter, { type: 'hero', id: hero.id })!
      if (waiting.has(token.id)) {
        obstruction ??= { blocked: 'line', hero }
        return false
      }
      const ground = leagueGround(path, token, hero)
      if (!gmFootprintsOverlap(token, marker)
        && !gmMovementCells(ground.board, token, { ...leagueParticipantMovement(encounter, token, hero), stopAt: ground.stopAt }, heroes)
          .some((point) => gmFootprintsOverlap({ ...token, ...point }, marker))) {
        obstruction ??= { blocked: 'path', hero }
        return false
      }
    }
    return true
  })
  return exit ? { exit, heroes: heroes.map(({ id }) => id), tokens: encounter.tokens.map((token) => party.get(token.id) ?? token) } : obstruction
}

// Vertical travel uses the normal Move budget, in the same 5 ft increments
// as the shared range solver. The potion provides no horizontal Fly Speed.
export function altitudePlan(state: LeagueBattle, id: number) {
  const member = state.heroes.find(h => h.id === id)
  const held = heldMoveExchange(state, id)
  if (!member || !canLevitate(member) || state.skippedMoves.includes(id)
    || !held && (state.pending || state.phase !== 'heroes' || currentHeldMove(state, id))
    || state.encounter.time.round === 1 && state.missedFirstTurn?.includes(id)) return
  const hero = leagueBattleHeroes(state).find(h => h.id === id)
  const token = linkedToken(state.encounter, { type: 'hero', id })
  if (!hero?.hp || !token || token.movement?.forfeited) return
  const rules = leagueParticipantMovement(state.encounter, token, hero)
  const movement = token.movement ?? newGmMovement(token)
  if (rules.prone || rules.unable || (rules.movementMode !== 'walk' && rules.movementMode !== 'fly')
    || rules.dazed && state.encounter.acted?.heroIds.includes(id) && !movement.dazedAction
    || leagueGround(leagueCombatTerrain(state.encounter), token, hero).stuck) return
  const from = token.levitating ?? 0
  const floor = leagueHeroInAntimagic(state.encounter, id) ? 0 : liftHeight(hero.effects)
  const options = Array.from({ length: 19 }, (_, i) => i * 5).filter(feet =>
    feet !== from && feet >= floor && Math.abs(feet - from) <= (rules.remaining ?? 0))
  return { token, from, options, movement, rules, held }
}

function changeAltitude(state: LeagueBattle, id: number, feet: number): LeagueBattle | undefined {
  const plan = altitudePlan(state, id)
  if (!plan?.options.includes(feet)) return
  const { token, from, movement, rules, held } = plan
  const cost = Math.abs(feet - from)
  const heights = { ...state.potionHeights }
  if (feet) heights[id] = feet
  else delete heights[id]
  const board = rules.dazed ? markActed(state.encounter, 'heroIds', id) : state.encounter
  const encounter = { ...board, tokens: board.tokens.map(t => t === token ? { ...t,
    levitating: feet || undefined, movementMode: rules.movementMode,
    movement: { ...movement, spent: movement.spent + cost, traveled: movement.traveled + cost, dazedAction: rules.dazed || movement.dazedAction },
  } : t) }
  const moved = { ...state, encounter, potionHeights: Object.keys(heights).length ? heights : undefined }
  return held ? { ...moved, holds: moved.holds?.filter(h => h.hero !== id),
    pending: { kind: 'defense', exchange: { ...held, encounter, heroes: leagueBattleHeroes(moved), movedDuringHold: true } } } : moved
}

function fallDice(board: GmEncounter, token: GmToken, to: number) {
  if (token.movementMode === 'fly' || token.movementMode === 'glide'
    || board.tokens.some(t => t.terrain === 'water' && gmFootprintsOverlap(t, token))) return 0
  return Math.max(0, Math.floor(((token.levitating ?? 0) - to) / 10))
}

export function potionFallRisks(state: LeagueBattle) {
  if (!state.potionHeights) return []
  return state.heroes.flatMap(hero => {
    if (hero.fallen || !state.potionHeights?.[hero.id] || !hero.potions?.some(p => p.id === 'potion-levitation' && p.rounds === 1)) return []
    const token = linkedToken(state.encounter, { type: 'hero', id: hero.id })
    if (!token?.levitating) return []
    const floor = leagueHeroInAntimagic(state.encounter, hero.id) ? 0 : liftHeight(state.effects[hero.id]?.filter(e =>
      e.name.startsWith('levitate-focus:') || e.timing !== 'round' || (e.remaining ?? 0) > 1))
    const dice = fallDice(state.encounter, token, floor)
    return dice ? [{ id: hero.id, feet: token.levitating, dice, land: altitudePlan(state, hero.id)?.options.includes(0) }] : []
  })
}

// Resolve changes of altitude once, on the same saved transition as the
// spell. Hovering uses walking speed. It is not a new flight movement mode.
function syncLevitation(state: LeagueBattle): LeagueBattle {
  const { encounter } = state
  const active = state.phase === 'heroes' || state.phase === 'enemies' || state.phase === 'surprise'
  if (!state.potionHeights && !encounter.tokens.some(t => t.levitating) && !Object.values(state.effects).some(list => liftHeight(list))
    && !encounter.enemies.some(e => liftHeight(e.effects))) return state
  const dice = leagueDice(state.random)
  const heroes = [...state.heroes], enemies = [...encounter.enemies], effects = { ...state.effects }
  const heights = { ...state.potionHeights }
  const hits: NonNullable<LeagueBattle['lastLanding']> = []
  const tokens = encounter.tokens.map(token => {
    const member = heroes.findIndex(h => h.id === token.heroId)
    const enemy = enemies.findIndex(e => e.id === token.enemyId)
    if (member < 0 && enemy < 0) return token
    const hero = member >= 0 ? leagueCombatHero(heroes[member], effects[heroes[member].id]) : undefined
    const actor = hero ?? enemies[enemy]
    const suppressed = hero ? leagueHeroInAntimagic(encounter, actor.id) : leagueEnemyInAntimagic(encounter, actor.id)
    const supported = hero && actor.hp && canLevitate(heroes[member]) && heights[hero.id] || 0
    if (hero && (!supported || !active)) delete heights[hero.id]
    const feet = active && actor.hp ? Math.max(supported, suppressed ? 0 : liftHeight(actor.effects)) : 0
    if (feet === (token.levitating ?? 0)) return token
    // A surviving drinker can descend safely when combat concludes. A
    // dose that runs out aloft uses the same fall as an expired spell.
    const count = fallDice(encounter, token, Math.max(feet, supported))
    if (count > 0 && actor.hp) {
      const faces = dice.roll([{ sides: 6, count }]).groups[0].dice.flat()
      const damage = Math.min(actor.hp, faces.reduce((a, b) => a + b, 0))
      const conditions = [...new Set([...actor.conditions, 'prone' as const])]
      if (hero) {
        const updated = { ...hero, hp: actor.hp - damage, conditions }
        effects[hero.id] = updated.effects ?? []
        heroes[member] = recordLeagueCombatHero(heroes[member], updated, hero.effects)
      } else {
        const foe = enemies[enemy]
        enemies[enemy] = resolveEnemyDeath(foe, wakeSleeper({ ...foe, hp: foe.hp - damage, conditions }))
      }
      hits.push({ target: actor.id, side: hero ? 'hero' : 'enemy', faces, damage })
    }
    return { ...token, levitating: feet || undefined }
  })
  const retained = Object.keys(heights).length
  if (!hits.length && retained === Object.keys(state.potionHeights ?? {}).length && tokens.every((t, i) => t === encounter.tokens[i])) return state
  const board = { ...encounter, tokens, enemies }
  const updated = { ...state, potionHeights: retained ? heights : undefined, encounter: board, heroes, effects, random: dice.state,
    ...(hits.length && { lastLanding: hits, fallAfterTurn: recordLeagueFalls(state, state.heroes, heroes) }) }
  const pending = state.pending
  return pending?.kind === 'defense' ? { ...updated, pending: { ...pending, exchange: { ...pending.exchange,
    encounter: board, heroes: leagueBattleHeroes(updated), random: dice.state } } } : updated
}

function syncLeagueSpells(state: LeagueBattle) {
  const frozen = syncControl(syncSpellFields(syncLevitation(syncShrink(syncForms(syncGuide(syncHostileFocus(state)))))))
  if (!Object.values(frozen.effects).some((effects) => effects.some((effect) => effect.name.startsWith('fade:')))
    && !Object.values(frozen.focus ?? {}).some((entries) => entries.some((entry) => entry.spell === 'fade'))) return frozen
  return { ...frozen, ...resolveLeagueFade(frozen) }
}

function nextFocusUpkeep(state: LeagueBattle): Pending | undefined {
  const { focus, encounter: { time: { round } } } = state
  if (leagueWardUpkeep(focus, round)) return { kind: 'ward-focus' }
  if (hostileUpkeep(focus, round)) return { kind: 'freeze-focus' }
}

function finishRound(state: LeagueBattle, withdrawn = false): LeagueBattle {
  const dice = leagueDice(state.random)
  const tick = <T extends GmHero | GmEnemy>(actor: T): T => (actor.effects ?? []).filter(({ timing, sicknessDamage }) => timing === 'round' && !sicknessDamage)
    .reduce((current, effect) => gmFinishEffect(current, effect, effect.die && dice.roll([{ sides: effect.die, count: 1 }]).groups[0].dice[0][0]), actor)
  const heroes = state.heroes.map((hero) => tick(leagueCombatHero(hero, state.effects[hero.id])))
  const enemies = state.encounter.enemies.map((enemy) => {
    const ticked = (enemy.effects ?? []).filter(e => e.sicknessDamage?.countdownOnly && e.die)
      .reduce((current, effect) => gmFinishEffect(current, effect, dice.roll([{ sides: effect.die!, count: 1 }]).groups[0].dice[0][0]), tick(enemy))
    const recharges = ticked.recharges?.flatMap((charge) => {
      if (!charge.die) return [charge]
      const lastRoll = dice.roll([{ sides: charge.die, count: 1 }]).groups[0].dice[0][0]
      const die = gmStepCountdown(charge.die, lastRoll)
      return die ? [{ ...charge, die, lastRoll }] : []
    })
    return { ...ticked, recharges }
  })
  const { encounter } = state
  const round = encounter.time.round + Number(!withdrawn)
  const sickness = heroes.map((hero) => finishLeagueSicknessRound(hero, dice))
  const regeneration: RecoveryReceipt[] = []
  const members = state.heroes.map((hero, index) => {
    const { actor } = sickness[index]
    if (!hero.choices.tracking?.regenerationPotion || !actor.hp) return { hero, actor }
    const ticked = tickLeagueRegeneration(recordLeagueCombatHero(hero, actor, state.effects[hero.id]), dice,
      leagueVirtuoso(state.effects[hero.id], 'inspiration'), doomActive(state, hero.id))
    if (!ticked) return { hero, actor }
    regeneration.push(ticked.receipt)
    return { hero: ticked.hero, actor: { ...actor, hp: ticked.hero.choices.tracking?.hp ?? actor.hp } }
  })
  const restored = members.map(({ actor }) => actor)
  const afterEnemyCounters = { ...encounter, enemies }
  const cubes = enemies.flatMap(enemy => {
    if (!enemy.hp || enemy.profileId !== 'gelatinous-cube') return []
    const token = linkedToken(afterEnemyCounters, { type: 'creature', id: enemy.id })
    return token ? [token] : []
  })
  const damagedGroups = new Set<string>()
  const burned: CharmDamage[] = []
  const burns = withdrawn ? [] : restored.map(hero => {
    // The party has already taken its turn on the initial cast. Only sustained
    // Frostburn is still burning at the next turn boundary, before upkeep.
    const sustained = state.effects[hero.id]?.filter(effect => effect.name.startsWith('frostburn-focus:')
      || effect.fieldContact && encounter.spellZones?.some(zone => zone.id === effect.fieldContact?.zone && zone.duration === 'focus'))
    const burn = startLeagueBurnTurn(hero, dice, leagueHeroInAntimagic(afterEnemyCounters, hero.id), sustained)
    for (const caster of burn.casters) burned.push({ caster, kind: 'hero', target: hero.id })
    const { actor } = burn
    const token = linkedToken(afterEnemyCounters, { type: 'hero', id: hero.id })
    const cube = token && cubes.find(other => gmFootprintsOverlap(other, token))
    for (const enemy of enemies) {
      if (burn.enemySources.includes(enemy.id) || actor.hp && cube?.enemyId === enemy.id) damagedGroups.add(enemy.group ?? '')
    }
    if (!actor.hp || !cube) return burn
    // Engulfer lasts only while sharing the space. The printed 2d4 is not a countdown.
    const [[a], [b]] = dice.roll([{ sides: 4, count: 2 }]).groups[0].dice
    const lost = Math.min(actor.hp, a + b)
    return { actor: { ...actor, hp: actor.hp - lost }, damage: burn.damage + lost, cube: [a, b] as [number, number] }
  })
  const standing = withdrawn ? restored : burns.map(({ actor }) => actor)
  const hits = burns.flatMap(burn => burn.damage > 0
    ? [{ hero: burn.actor.id, damage: burn.damage, ...('cube' in burn && { cube: burn.cube }) }] : [])
  const sickHits = sickness.flatMap(({ actor, damage }) => damage > 0 ? [{ hero: actor.id, damage }] : [])
  const afterDamage = members.map(({ hero }, index) => {
    const updated = recordLeagueCombatHero(hero, standing[index], state.effects[hero.id])
    return withdrawn ? updated : restoreLeagueLeylineMana(encounter, updated)
  })
  const afterTicks = { ...state, encounter: afterEnemyCounters, effects: Object.fromEntries(standing.map(({ id, effects }) => [id, effects ?? []])) }
  const recovery = withdrawn ? undefined : resolveLeagueLifeFocus(retainLeagueFocus(state.focus,
    afterDamage.map((hero) => leagueBattlePartyHero(afterTicks, hero))), afterDamage)
  const resolvedHeroes = (recovery?.heroes ?? afterDamage).map(hero => {
    const aged = agePotions(tickAnger(hero, dice, 1), 1)
    // An overlapping Enrage may have started while the potion owned Berserk.
    // Hand the status back to its surviving counters until the last one ends.
    const effects = afterTicks.effects[hero.id]
    if (!hero.anger?.die || aged.anger?.die || !effects?.some(e => e.condition === 'berserk')) return aged
    const tracking = aged.choices.tracking
    if (tracking?.conditions?.some(c => c.id === 'berserk')) return aged
    afterTicks.effects[hero.id] = effects.map(e => e.condition === 'berserk' ? { ...e, endsCondition: true } : e)
    return { ...aged, choices: { ...aged.choices, tracking: { ...tracking,
      conditions: [...tracking?.conditions ?? [], { id: 'berserk' as const, note: '' }] } } }
  })
  const solid = new Set(resolvedHeroes.filter((hero, index) => gaseous(state.heroes[index]) && !gaseous(hero)).map(h => h.id))
  const landing = new Set(resolvedHeroes.filter((hero, index) =>
    state.heroes[index].choices.tracking?.activePotions?.includes('potion-flying')
    && !hero.choices.tracking?.activePotions?.includes('potion-flying')).map(h => h.id))
  const priorActions = state.actedBeforeRound ?? (encounter.time.round > 1 ? encounter.heroIds : [])
  const currentActions = encounter.acted?.heroIds.filter((id) =>
    encounter.time.round > 1 || !state.missedFirstTurn?.includes(id)) ?? []
  const next: LeagueBattle = { ...state, ...(withdrawn && { breathRounds: undefined }), phase: withdrawn ? 'withdrawn' : 'heroes', random: dice.state, skippedMoves: [], damagedGroups: [...damagedGroups], sneakUsed: undefined, secondWeapons: undefined, beastCombos: undefined,
    pending: undefined,
    ...(!withdrawn && { actedBeforeRound: [...new Set([...priorActions, ...currentActions])] }),
    lastBurn: hits.length ? { round, hits } : undefined,
    lastSickness: sickHits.length ? { round, hits: sickHits } : undefined,
    lastEscape: undefined,
    lastRegeneration: regeneration.length ? regeneration : undefined,
    holds: withdrawn ? undefined : state.holds?.filter(({ expires }) => expires > encounter.time.round),
    focus: recovery?.focus && (state.control?.length || resolvedHeroes.some(h => focusedSight(recovery.focus, h.id) === 'potion-esp'))
      ? retainLeagueFocus(recovery.focus, resolvedHeroes) : recovery?.focus,
    answers: undefined, countersUsed: undefined, surprisedEnemies: undefined,
    wards: undefined,
    lastRevival: recovery?.revivals.length ? recovery.revivals : undefined,
    heroes: resolvedHeroes, fallAfterTurn: recordLeagueFalls(state, state.heroes, resolvedHeroes),
    effects: afterTicks.effects,
    encounter: { ...expireRoundFields(encounter), enemies,
      tokens: expireLeagueWater(encounter, withdrawn).tokens.map(token => {
        const landed = token.heroId && (landing.has(token.heroId) && token.movementMode === 'fly'
          || solid.has(token.heroId) && token.movementMode === 'phase')
          ? { ...token, movementMode: undefined } : token
        return withdrawn ? landed : { ...landed, movement: undefined }
      }),
      ...(!withdrawn && { acted: { heroIds: [], enemyIds: [] },
      time: { ...encounter.time, round },
    }) },
  }
  let settled = withdrawn && standing.some(({ hp }) => !!hp)
    ? expireLeagueCombatConditions(syncLeagueRestraints(syncLeagueSpells(next))) : finishIfDecided(breakCharms(next, burned))
  if (settled.phase === 'heroes') {
    for (const [caster, entries] of Object.entries(settled.focus ?? {})) {
      if (entries.some(e => e.spell === 'rust' && !e.enemies.length)) settled = finishIfDecided(rollRust(settled, Number(caster)))
    }
  }
  recordLeagueRevival(settled)
  return settled.phase === 'heroes' ? { ...settled, pending: nextFocusUpkeep(settled) } : settled
}

function useWindow(state: LeagueBattle, id: number, cost: UseCost, movePerk: string | null = 'deft-hands') {
  if (state.encounter.time.round === 1 && state.missedFirstTurn?.includes(id)) return
  const exchange = state.pending?.kind === 'defense' ? state.pending.exchange : undefined
  const resume = exchange?.reaction === id && exchange.held !== 'move' ? exchange : undefined
  if (!resume && (state.phase !== 'heroes' || state.pending)) return
  const carried = leagueCarriedHold(state, id, 'action')
  const member = state.heroes.find((entry) => entry.id === id)
  const hero = leagueBattleHeroes(state).find((actor) => actor.id === id)
  if (!member || !hero?.hp || gmImmobile(hero.conditions) || hero.conditions.includes('berserk')) return
  const acted = state.encounter.acted?.heroIds.includes(id)
  if (cost === 'action') {
    if (!resume && !carried && acted) return
    return { member, hero, resume, spent: { ...state,
      encounter: resume ? state.encounter : markActed(state.encounter, 'heroIds', id),
      ...((carried || resume?.held === 'action') && { holds: state.holds?.filter(hold => hold.hero !== id || hold.kind !== 'action') }) } }
  }
  if (cost !== 'move' || resume || hero.conditions.includes('dazed') && acted ||
    movePerk !== null && !deriveCharacter(member.choices).countPerk(movePerk)) return
  const spent = heroMove(state, { kind: 'skip-move', hero: id })
  if (!spent) return
  return { member, hero, resume: undefined, spent: hero.conditions.includes('dazed')
    ? { ...spent, encounter: markActed(spent.encounter, 'heroIds', id) } : spent }
}

export function canUse(state: LeagueBattle, id: number, cost: UseCost) {
  return !!useWindow(state, id, cost)
}

export function canProvision(state: LeagueBattle, id: number, kind: Provision['kind'], cost: UseCost) {
  return !state.secondWeapons?.[id] && !gmHeroForm(state.encounter, id)
    && !!useWindow(state, id, cost, kind === 'resourceful' ? 'resourceful' : 'deft-hands')
}

export function canQuicken(state: LeagueBattle, id: number) {
  const member = state.heroes.find(hero => hero.id === id)
  return member?.choices.heroClass === 'sorcerer' && !state.secondWeapons?.[id] && !member.choices.tracking?.wildShape
    && !gaseous(member) && leagueFeature(member, 'sorcerer-quickening') && !!useWindow(state, id, 'move', null)
}

export function canLayHands(state: LeagueBattle, id: number, cost: UseCost) {
  return !state.secondWeapons?.[id] && !!useWindow(state, id, cost, null)
}

function healByTouch(state: LeagueBattle, command: HandsCommand): LeagueBattle | undefined {
  if (state.secondWeapons?.[command.hero]) return
  const window = useWindow(state, command.hero, command.cost, null)
  if (!window) return
  const { spent, resume } = window
  const healed = layHands(spent, command, spent.random)
  if (!healed?.encounter || !healed.effects) return
  const { heroes, encounter, effects, random, receipt } = healed
  receipt.cost = command.cost === 'move' && window.hero.conditions.includes('dazed') ? 'both' : command.cost
  const next = { ...spent, heroes, encounter, effects, random, lastHands: receipt }
  recordLeagueHands(encounter, receipt)
  return resume ? recordExchange(next, { ...resume, random, encounter, reaction: undefined, held: undefined,
    heroes: leagueBattleHeroes(next) }) : next
}

export function canRecall(state: LeagueBattle, id: number, cost: UseCost) {
  return !!useWindow(state, id, cost, 'esoteric-recall')
}

function useSpellbook(state: LeagueBattle, command: SpellbookCommand): LeagueBattle | undefined {
  const id = command.hero
  if (state.secondWeapons?.[id] || gmHeroForm(state.encounter, id)
    || state.encounter.time.round === 1 && state.missedFirstTurn?.includes(id)) return
  const member = state.heroes.find(h => h.id === id)
  if (!member) return
  if (command.kind === 'page-master') {
    if (state.phase !== 'heroes' || state.pending) return
    const learned = changeSpellbook(member, command)
    return learned && { ...state, heroes: state.heroes.map(h => h === member ? learned : h) }
  }
  if (state.focus?.[id]?.some(effect => effect.spell === command.replacement.before)) return
  const window = useWindow(state, id, command.cost, 'esoteric-recall')
  const changed = window && changeSpellbook(member, command)
  if (!changed || !window) return
  const { spent, resume } = window
  const heroes = spent.heroes.map(h => h.id === id ? changed : h)
  const updated = finishIfDecided({ ...spent, heroes, focus: retainLeagueFocus(spent.focus, heroes) })
  return resume && updated.phase === 'enemies' ? recordExchange(updated, { ...resume,
    reaction: undefined, held: undefined, heroes: leagueBattleHeroes(updated) }) : updated
}

function useInCombat(state: LeagueBattle, command: Extract<LeagueBattleCommand,
  { kind: 'douse' | 'antitoxin' | 'recovery' | 'catalyze' | Provision['kind'] }>): LeagueBattle | undefined {
  const { hero: id, kind: remedy } = command
  const window = useWindow(state, id, command.kind === 'douse' ? 'action' : command.cost ?? 'action',
    command.kind === 'resourceful' ? 'resourceful' : 'deft-hands')
  if (!window) return
  const { member, hero, resume, spent } = window
  const effects = state.effects[id] ?? []
  const antimagic = leagueHeroInAntimagic(state.encounter, id)
  const acting = leagueBattlePartyHero(state, member)
  if (command.kind === 'recovery' && command.shape && gmHeroForm(state.encounter, id)) return
  const recovery = command.kind === 'recovery' ? drinkLeagueRecovery(acting, command.key, state.random,
    leagueVirtuoso(state.effects[hero.id], 'inspiration'), doomActive(state, hero.id), command.shape, true) : undefined
  let treatment: ReturnType<typeof drinkLeagueAntitoxin>
  if (recovery) {
    const free = recovery.hero.potions?.some(p => p.id === 'potion-freedom')
    treatment = { hero: restoreLeagueMagicConditions(recovery.hero, member, acting),
      effects: free ? effects.filter(e => e.condition !== 'restrained' && e.condition !== 'paralyzed') : effects }
  }
  else if (command.kind === 'resourceful' || command.kind === 'gold-sink') {
    if (state.secondWeapons?.[id] || gmHeroForm(state.encounter, id)) return
    const plan = provisionPlan(member, command)
    if ('hero' in plan) treatment = { hero: plan.hero, effects }
  }
  else if (command.kind === 'catalyze') {
    if (gmHeroForm(state.encounter, id)) return
    const crafted = alchemyPlan(member, command.item, command.mana)?.hero
    if (crafted) treatment = { hero: crafted, effects }
  }
  else if (remedy === 'antitoxin') treatment = drinkLeagueAntitoxin(member, effects)
  else if (remedy === 'douse' && leagueBurns(effects, antimagic).length) {
    const doused = douseLeagueBurns(leagueCombatHero(member, effects), antimagic)
    treatment = { hero: recordLeagueCombatHero(member, doused, leagueBurns(effects, antimagic)), effects: doused.effects ?? [] }
  }
  if (!treatment) return
  let thrownWeapons = spent.thrownWeapons
  if (recovery?.drops?.length) {
    const token = linkedToken(spent.encounter, { type: 'hero', id })
    if (!token || spent.encounter.tokens.length + (thrownWeapons?.length ?? 0) >= gmLimits.tokens ||
      (thrownWeapons?.length ?? 0) + recovery.drops.length > gmLimits.tokens) return
    thrownWeapons = [...thrownWeapons ?? [], ...recovery.drops.map(drop => ({ ...drop, x: token.x, y: token.y, shed: true as const }))]
  }
  const updated: LeagueBattle = { ...spent, thrownWeapons,
    ...(recovery && { random: recovery.random, lastRecovery: recovery.receipt }),
    effects: { ...state.effects, [id]: treatment.effects },
    heroes: state.heroes.map((entry) => entry.id === id ? treatment.hero : entry) }
  const synced = recovery?.drops ? finishIfDecided(updated) : treatment.hero.anger?.die && state.focus?.[id]?.length
    ? finishIfDecided({ ...updated, focus: retainLeagueFocus(state.focus, updated.heroes.map(h => leagueBattlePartyHero(updated, h))) })
    : command.kind === 'recovery' && command.shape ? syncForms(updated) : updated
  if (!resume || synced.phase === 'defeat' || synced.phase === 'victory') return synced
  return recordExchange(synced, { ...resume, random: synced.random, reaction: undefined, held: undefined,
    encounter: synced === updated ? resume.encounter : synced.encounter, heroes: leagueBattleHeroes(synced) })
}

function offerHeld(state: LeagueBattle, exchange: EnemyExchange): EnemyExchange {
  if (exchange.reaction !== undefined) return exchange
  const next = state.holds?.find((hold) => {
    if (hold.round !== exchange.encounter.time.round || exchange.offeredHolds?.includes(hold.hero)) return false
    const hero = exchange.heroes.find(({ id }) => id === hold.hero)
    if (!hero?.hp || hero.conditions.includes('berserk') || gmImmobile(hero.conditions)) return false
    if (hold.kind === 'action') return true
    const marker = linkedToken(exchange.encounter, { type: 'hero', id: hold.hero })
    return !!marker && (leagueParticipantMovement(exchange.encounter, marker, hero).remaining ?? 0) > 0
  })
  return next ? { ...exchange, reaction: next.hero, held: next.kind, offeredHolds: [...exchange.offeredHolds ?? [], next.hero] } : exchange
}

function beginEnemyTurn(state: LeagueBattle): LeagueBattle {
  state = endFearTurn(state)
  // Hero blast effects last until the end of the next heroes' turn.
  const expiring = (effect: GmTimedEffect) => effect.remaining === 1 && (effect.name === 'levin-shell' || effect.name === 'thunderstone')
  if (Object.values(state.effects).some(group => group.some(expiring))) {
    const effects = { ...state.effects }
    const heroes = state.heroes.map(hero => {
      const ending = effects[hero.id]?.filter(expiring)
      if (!ending?.length) return hero
      const actor = ending.reduce((current, effect) => gmFinishEffect(current, effect), leagueCombatHero(hero, effects[hero.id]))
      effects[hero.id] = actor.effects ?? []
      return recordLeagueCombatHero(hero, actor, ending)
    })
    state = { ...state, effects, heroes }
  }
  const { encounter } = state
  const dice = leagueDice(state.random)
  const hits: EnemyBurnLog['hits'] = []
  const burned: CharmDamage[] = []
  let board = encounter
  const moon = moonExposure(encounter, leagueBattleHeroes(state))
  for (const enemy of [...encounter.enemies].sort((a, b) => a.id - b.id)) {
    if (enemy.hp <= 0 || !hostile(encounter, enemy) && !state.control?.some(c => c.enemy === enemy.id) || !moon.has(enemy.id) && !leagueBurns(enemy.effects).length && !enemy.effects?.some(effect => effect.frostburn || effect.fieldContact?.die)) continue
    const { actor, damage, casters } = startLeagueBurnTurn(enemy, dice, leagueEnemyInAntimagic(board, enemy.id), enemy.effects,
      caster => Number(board.hexes?.some(row => row.heroId === caster && row.enemyId === enemy.id) === true &&
        state.heroes.some(hero => hero.id === caster && deriveCharacter(hero.choices).level >= 2)), moon.get(enemy.id))
    for (const caster of casters) burned.push({ caster, target: enemy.id })
    board = patchGmEnemy(board, enemy.id, () => resolveEnemyDeath(enemy, damage ? wakeSleeper(actor) : actor, 'fire'))
    if (damage > 0) hits.push({ enemy: enemy.id, damage })
  }
  const rolls: ReinforcementRoll[] = []
  if (!state.surprisedEnemies) {
    for (const enemy of [...board.enemies].sort((a, b) => a.id - b.id)) {
      if (!hostile(board, enemy)) continue
      const reinforced = rollLeagueReinforcement(board, enemy, dice)
      if (!reinforced) continue
      board = reinforced.encounter
      rolls.push(reinforced.roll)
    }
  }
  const heroes = state.heroes.map((hero) => state.rageAttacks?.includes(hero.id) || state.rageDamage?.includes(hero.id) ? hero : endLeagueRage(hero))
  const turn: LeagueBattle = { ...state, heroes, encounter: board, phase: 'enemies', random: dice.state, sneakUsed: undefined, secondWeapons: undefined, beastCombos: undefined,
    rageAttacks: undefined, rageDamage: undefined,
    lastReinforcements: rolls.length ? { round: encounter.time.round, rolls } : undefined,
    webHits: undefined, passedEnemies: undefined, investigations: undefined, shakenAwake: undefined, lastEnemyBurn: hits.length ? { round: encounter.time.round, hits } : undefined }
  return advanceEnemies(hits.length ? resolveMorale(breakCharms(turn, burned)) : turn)
}

// A foe with no attack in reach can spend its action shaking a nearby
// companion awake. No free attack or second turn for either creature.
function sleepingAlly(encounter: GmEncounter, enemy: GmEnemy) {
  if (gmImmobile(enemy.conditions) || enemy.conditions.includes('berserk') || enemy.conditions.includes('blinded')) return
  const actor = linkedToken(encounter, { type: 'creature', id: enemy.id })
  if (!actor) return
  return encounter.enemies.find(other => {
    if (!other.hp || !sleepRounds(other) || !hostile(encounter, other) || other.conditions.includes('invisible')) return false
    const token = linkedToken(encounter, { type: 'creature', id: other.id })
    return token && !leagueShotBlock(leagueCombatTerrain(encounter), actor, token, rangeLimits.close)
  })
}

// A bound archer can still shoot. When no hero is in reach, spend the
// enemy's Action on the object instead of passing forever (Alpha 6 p.132).
function attackBinding(state: LeagueBattle, enemy: GmEnemy) {
  const binding = enemy.effects?.find(effect => effect.webSource !== undefined)
  if (!binding || gmImmobile(enemy.conditions)) return
  const web = state.encounter.tokens.find(t => t.id === binding.webSource)
  if (!web?.spiderWeb) return
  const dice = leagueDice(state.random)
  for (const action of leagueEnemyActions(enemy)) {
    if (action.recharge || action.range?.area || action.kind === 'cast' || !gmEnemyActionAvailable(enemy, action)) continue
    const pool = gmActionConsequences(action).pool
    const rolled = pool?.length ? diceTotal(dice.roll(pool)) + (action.attackBonus ?? 0) : fixedStrikeDamage(action)
    if (!rolled) continue
    const hp = Math.max(0, web.spiderWeb.hp - Math.max(0, rolled - 1))
    const tokens = state.encounter.tokens.flatMap(t => t !== web ? [t] : hp && t.spiderWeb ? [{ ...t, spiderWeb: { ...t.spiderWeb, hp } }] : [])
    return syncLeagueRestraints({ ...state, random: dice.state, encounter: { ...state.encounter, tokens },
      webHits: [...state.webHits ?? [], { enemy: enemy.id, rolled, hp }] })
  }
}

function advanceEnemies(initial: LeagueBattle, replanningEnemy?: number): LeagueBattle {
  let state = finishIfDecided(initial)
  if (state.phase !== 'enemies') return state
  const withdrawing = state.withdrawal?.round === state.encounter.time.round
  for (const { id } of state.surprisedEnemies ? [] : [...state.encounter.enemies].sort((a, b) => a.id - b.id)) {
    const { encounter } = state
    const enemy = encounter.enemies.find(entry => entry.id === id)!
    if (enemy.hp <= 0 || !hostile(encounter, enemy) || encounter.acted?.enemyIds.includes(enemy.id)) continue
    const heroes = leagueBattleHeroes(state)
    const antimagic = leagueEnemyInAntimagic(encounter, enemy.id)
    const burns = leagueBurns(enemy.effects, antimagic)
    const douse = burns.length > 0 && !enemy.conditions.includes('berserk') && !gmImmobile(enemy.conditions)
      && enemy.hp <= burns.reduce((maximum, effect) => maximum + (effect.die ?? 0), 0)
    const plan = douse ? { kind: 'pass' as const } : planLeagueEnemyTurn(encounter, enemy, heroes, state.heroes)
    const lure = plan.kind === 'act' || plan.kind === 'area' ? plan.from.lure : plan.kind === 'move' ? plan.to.lure : undefined
    if (lure && !state.investigations?.some(entry => entry.enemy === id))
      state = { ...state, investigations: [...state.investigations ?? [], { enemy: id, point: lure }] }
    if (plan.kind === 'act' || plan.kind === 'area') {
      const exchange = beginLeagueEnemyExchange(encounter, heroes, enemy.id, state.random, state.heroes)
      if (withdrawing && state.withdrawal) state = { ...state, withdrawal: { ...state.withdrawal, pursued: true } }
      if (!exchange) return { ...state, pending: { kind: 'context', enemy: enemy.id, action: plan.gambit.id } }
      state = syncSpellFields({ ...state, encounter: exchange.encounter })
      const positioned = { ...exchange, encounter: state.encounter, heroes: exchange.encounter === encounter ? heroes : leagueBattleHeroes(state) }
      return { ...state, pending: { kind: 'defense', exchange: enemy.id === replanningEnemy ? positioned : offerHeld(state, positioned) } }
    }
    // A bound opponent still attacks if possible. With no legal attack
    // it spends its Action to force the grappler's Check (p. 13).
    const contest = !douse && !gmImmobile(enemy.conditions) && sproutContest(encounter, id)
    if (contest && state.heroes.some(hero => hero.id === contest.caster && !hero.fallen))
      return { ...state, pending: { kind: 'freeze-focus', struggle: id } }
    const tar = !douse && !gmImmobile(enemy.conditions) && tarContest(state, id)
    if (tar) return { ...state, pending: { kind: 'tar', hero: tar.hero.id, enemy: id } }
    const cut = !douse && attackBinding(state, enemy)
    if (cut) {
      state = endFearTurn({ ...cut, encounter: markActed(cut.encounter, 'enemyIds', id) }, id)
      continue
    }
    if (withdrawing && state.withdrawal && !douse && !lure) {
      const pursuit = planLeaguePursuitMove(encounter, enemy, heroes)
      const moved = pursuit?.mode ? applyLeagueEnemyMove(encounter, enemy, heroes, pursuit.point, pursuit.mode) : encounter
      state = { ...state, encounter: markActed(moved, 'enemyIds', enemy.id),
        withdrawal: { ...state.withdrawal, pursued: state.withdrawal.pursued || moved !== encounter } }
      state = endFearTurn(state, enemy.id)
      continue
    }
    if (plan.kind === 'context' && enemy.id !== replanningEnemy) return { ...state, pending: { kind: 'context', enemy: enemy.id, action: plan.action.id } }
    const move = plan.kind === 'move' ? plan.to : plan.kind === 'context' ? planLeaguePursuitMove(encounter, enemy, heroes) : undefined
    const ally = !lure && !douse && (plan.kind === 'move' || plan.kind === 'pass') ? sleepingAlly(encounter, enemy) : undefined
    const origin = move && linkedToken(encounter, { type: 'creature', id })
    const reason = !ally && !douse && (origin && leagueGround(leagueCombatTerrain(encounter), origin).stuck
      ? 'adhere' as const : plan.kind === 'pass' && enemyPassReason(encounter, enemy, heroes))
    const moved = ally ? patchGmEnemy(encounter, ally.id, wakeSleeper)
      : douse ? patchGmEnemy(encounter, enemy.id, (actor) => douseLeagueBurns(actor, antimagic))
      : move?.mode ? applyLeagueEnemyMove(encounter, enemy, heroes, move.point, move.mode) : aimLeagueAntimagic(encounter, heroes, enemy.id)
    const last = state.lastEnemyBurn
    state = { ...state, encounter: markActed(moved, 'enemyIds', enemy.id),
      ...(reason && { passedEnemies: [...state.passedEnemies ?? [], { enemy: enemy.id, reason }] }),
      ...(ally && { shakenAwake: [...state.shakenAwake ?? [], { by: enemy.id, target: ally.id }] }),
      ...(douse && { lastEnemyBurn: { round: encounter.time.round, hits: last?.hits ?? [], doused: [...last?.doused ?? [], enemy.id] } }) }
    if (enemy.id !== replanningEnemy && state.holds?.length) {
      const offered = offerHeld(state, { encounter: state.encounter, heroes: moved === encounter ? heroes : leagueBattleHeroes(state),
        enemyId: enemy.id, random: state.random, queue: [] })
      if (offered.held) return { ...state, pending: { kind: 'defense', exchange: offered } }
    }
    state = checkFieldEntry(endFearTurn(state, enemy.id))
    if (state.pending?.kind === 'freeze-focus') return state
  }
  if (withdrawing && !state.withdrawal?.pursued) return finishRound(state, true)
  const settled = resolveMorale(state, true)
  return settled.phase === 'enemies' ? finishRound(settled) : settled
}

function recordExchange(state: LeagueBattle, resolution: EnemyExchange, hit?: NonNullable<EnemyExchange['last']>['receipt']): LeagueBattle {
  const source = hit && resolution.encounter.enemies.find(({ id }) => id === resolution.enemyId)
  const action = source && leagueEnemyActions(source).find(({ id }) => id === hit?.action)
  const corroding = action && leagueCorrodingStrike(action)
  const rust = leagueRustTouch(action) && resolution.rustContact
  const dice = leagueDice(resolution.random)
  let corrosion: CorrosionRoll[] = []
  const heroes = state.heroes.map((hero) => {
    const resolved = resolution.heroes.find(({ id }) => id === hero.id)
    const updated = resolved ? recordLeagueCombatHero(hero, resolved) : hero
    if ((!corroding && !rust) || hit?.target?.type !== 'hero' || hit.target.id !== hero.id) return updated
    const contact = rust ? applyLeagueRustTouch(updated, rust, dice) : corrodeLeagueDefense(updated, hit, dice)
    corrosion = contact.rolls
    return contact.hero
  })
  if (corrosion.length && hit?.target?.type === 'hero')
    resolution = { ...resolution, encounter: leaveBrokenGear(resolution.encounter, hit.target.id, corrosion) }
  if (corrosion.length && resolution.last) resolution = { ...resolution, random: dice.state, last: { ...resolution.last, corrosion } }
  const effects = Object.fromEntries(resolution.heroes.map(({ id, effects }) => [id, effects ?? []]))
  const resolvedState = { ...state, effects, encounter: resolution.encounter }
  const focus = retainLeagueFocus(state.focus, heroes.map((hero) => leagueBattlePartyHero(resolvedState, hero)), hit)
  const checked = checkBeastMorale({ ...state, random: resolution.random, heroes, effects, focus, encounter: resolution.encounter })
  if (checked.random !== resolution.random) resolution = { ...resolution, random: checked.random }
  const synced = syncSummons(syncLeagueSpells(checked))
  const suspended = resolution.heroes.some((hero) => hero.effects?.some(isLeagueSuspendedEffect) && leagueHeroInAntimagic(resolution.encounter, hero.id))
  const queue = resolution.queue.filter(d => d.target?.type !== 'creature' ||
    synced.encounter.enemies.some(e => e.conjured && e.id === d.target?.id && e.hp))
  if (queue.length !== resolution.queue.length) {
    resolution = { ...resolution, queue, encounter: synced.encounter }
    if (!queue.length) {
      synced.encounter = markActed(synced.encounter, 'enemyIds', resolution.enemyId)
      resolution = { ...resolution, encounter: synced.encounter }
    }
  }
  const reconciled = !suspended && focus === state.focus && synced.encounter === resolution.encounter && !corrosion.some(({ broken }) => broken) ? resolution
    : { ...resolution, encounter: synced.encounter, heroes: leagueBattleHeroes(synced) }
  // A hit can break Focus between strikes. Action IDs are local to a
  // creature profile, so never resolve the old Combo on the restored body.
  const interrupted = source?.morphed && !synced.encounter.enemies.find(e => e.id === source.id)?.morphed
  const exchange = interrupted && reconciled.queue.length
    ? { ...reconciled, encounter: markActed(synced.encounter, 'enemyIds', source.id), queue: [], reaction: undefined, held: undefined }
    : reconciled.offeredHolds ? offerHeld(state, reconciled) : reconciled
  const updated = finishIfDecided({ ...synced, encounter: exchange.encounter, random: exchange.random,
    ...(hit && hit.confirmedDamage > 0 && hit.target?.type === 'hero' && { rageDamage: [...new Set([...state.rageDamage ?? [], hit.target.id])] }),
    fallAfterTurn: recordLeagueFalls(state, state.heroes, heroes),
    lastDefense: exchange.last ?? state.lastDefense,
    pending: { kind: 'defense', exchange } })
  if (updated.phase !== 'enemies' || exchange.reaction !== undefined) return updated
  if (exchange.queue.length) return exchange.movedDuringHold ? advanceEnemies({ ...updated, pending: undefined }, exchange.enemyId) : updated
  const enemy = exchange.encounter.enemies.find(({ id }) => id === exchange.enemyId)
  const retreat = exchange.last && enemy && planLeagueMidlineRetreat(exchange.encounter, enemy, exchange.heroes)
  const encounter = retreat?.mode && enemy
    ? applyLeagueEnemyMove(exchange.encounter, enemy, exchange.heroes, retreat.point, retreat.mode) : exchange.encounter
  const stepped = checkFieldEntry(endFearTurn({ ...updated, encounter, pending: undefined }, exchange.enemyId))
  return stepped.pending ? stepped : advanceEnemies(stepped)
}

function withSecondWeapon(state: LeagueBattle, id: number, weapon?: string, combo?: BeastCombo) {
  if (!weapon && !state.secondWeapons?.[id]) return state
  const secondWeapons = { ...state.secondWeapons }
  if (weapon) secondWeapons[id] = weapon
  else delete secondWeapons[id]
  const beastCombos = { ...state.beastCombos }
  if (combo) beastCombos[id] = combo
  else delete beastCombos[id]
  return { ...state, beastCombos: Object.keys(beastCombos).length ? beastCombos : undefined,
    secondWeapons: Object.keys(secondWeapons).length ? secondWeapons : undefined }
}

function finishHeroAction(state: LeagueBattle, applied: LeagueWeaponAttack | LeagueSpellCast, resume?: EnemyExchange) {
  const blast = applied.receipt && 'flask' in applied.receipt && applied.receipt.flask
    ? detonate(state, leagueBattleHeroes(state), applied as LeagueWeaponAttack) : undefined
  if (blast) {
    const weapon = applied as LeagueWeaponAttack
    applied = { ...weapon, encounter: blast.encounter, random: blast.random, hero: blast.party.find(h => h.id === weapon.hero.id)!,
      receipt: { ...weapon.receipt!, blast: blast.blast } }
  }
  const raw = applied.receipt
  const id = applied.hero.id
  const quickened = 'quickening' in applied.request && applied.request.quickening
  if (quickened) {
    // Movement remains available until the cast is committed, including through Ward.
    const payment = useWindow({ ...state, pending: undefined }, id, 'move', null)
    if (!payment) return
    state = { ...state, skippedMoves: payment.spent.skippedMoves }
    if (payment.hero.conditions.includes('dazed')) {
      applied = { ...applied, encounter: markActed(applied.encounter, 'heroIds', id) }
    }
  }
  const receipt = raw && ('mana' in raw ? {
    ...raw, ...(quickened && { quickening: true as const }),
    damage: raw.damage.map(hit => hit.hpLost && charmsTarget(state, id, hit.target, hit.kind === 'hero')
      ? { ...hit, brokeCharm: true as const } : hit),
    conditions: raw.conditions?.filter(({ kind, target, condition }) =>
      kind !== 'hero' || !protectedFromAffliction(state, target, condition)),
  } : raw.strike && raw.hpLost && charmsTarget(state, id, raw.strike.target) ? { ...raw, brokeCharm: true as const } : raw)
  if ('breath' in applied.request && applied.request.breath) {
    const breathRounds = { ...state.breathRounds }
    delete breathRounds[id]
    state = { ...state, breathRounds: Object.keys(breathRounds).length ? breathRounds : undefined,
      ...(applied.request.breath.cost === 'move' && { skippedMoves: [...state.skippedMoves, id] }),
      rageAttacks: [...new Set([...state.rageAttacks ?? [], id])] }
  }
  const following = !!state.secondWeapons?.[id]
  const consumed = !following && (resume?.held === 'action' || !resume && applied.reaction)
  const forms = receipt && 'mana' in receipt && receipt.forms
  const enemyForms = receipt && 'mana' in receipt && receipt.enemyForms
  const feral = forms && forms.includes(id) && !applied.hero.fallen && deriveCharacter(applied.hero.choices).features.some(f => f.id === 'feral-shift')
  const hit = receipt && 'strike' in receipt && receipt.strike?.hit ? receipt.strike.target : undefined
  const combo = 'weapon' in applied.request && !applied.hero.fallen
    ? followBeastCombo(state, applied.hero, applied.request.weapon, hit) : undefined
  const second = feral || combo ? feralAction : !following && 'weapon' in applied.request && !applied.hero.fallen
    ? leagueSecondWeapon(state.heroes.find((hero) => hero.id === id)!, applied.hero, applied.request) : undefined
  const actionId = 'weapon' in applied.request ? applied.request.weapon : applied.request.spell
  if (feral || 'weapon' in applied.request || isBeastArea(actionId)) state = withSecondWeapon(state, id, second, combo)
  const spell = 'spell' in applied.request ? applied.request.spell : undefined
  const protections = spell && leagueRestoration(spell)
  const focused = 'focus' in applied.request && applied.request.focus && !(receipt && 'mana' in receipt && receipt.continual)
  const upkeep = { paidThrough: state.encounter.time.round, ...('delivery' in applied.request && applied.request.delivery === 'aura' && { aura: true }) }
  const effects = blast?.effects ?? { ...state.effects }
  let focus = state.focus
  if (actionId.startsWith('beast-')) {
    if (isBeastArea(actionId)) state = { ...state, rageAttacks: [...new Set([...state.rageAttacks ?? [], id])] }
    const die = gmCountdownFace(beastAction(state.encounter, applied.hero, actionId)?.recharge)
    const active = effects[id] ?? []
    if (die) effects[id] = [...active, { id: nextGmId(active), name: 'recharge:' + actionId, timing: 'round', die }]
  }
  if (spell && protections && protections.length && receipt && 'restored' in receipt && receipt.restored) {
    if (focused && (spell === 'cure' || spell === 'hymn')) {
      focus = startLeagueFocus(focus, applied.hero, { spell, ...(receipt.restored.length > 1 && upkeep), targets: receipt.restored.map(({ target }) => target) })
    }
    const cleared = new Set<string>(protections)
    for (const { target } of receipt.restored) {
      const active = (effects[target] ?? []).filter(({ condition, name, immunities }) =>
        !(condition && cleared.has(condition)) && !(!focused && name === spell && immunities))
      effects[target] = focused || active.length >= gmLimits.counters ? active : [...active, {
        id: nextGmId(active), name: spell, timing: 'round', remaining: 1, immunities: [...protections],
      }]
    }
  }
  if ('scheduledLife' in applied && applied.scheduledLife) focus = startLeagueFocus(focus, applied.hero, applied.scheduledLife)
  const ward = 'ward' in applied ? applied.ward : undefined
  if (ward && focused) focus = startLeagueFocus(focus, applied.hero, {
    spell: 'ward', source: ward.source, targets: ward.targets, ...upkeep,
  })
  let resolvedHeroes = (blast?.party ?? state.heroes).map((hero) => hero.id === applied.hero.id ? revealPotionUser(restoreLeagueMagicConditions(applied.hero, hero, leagueBattlePartyHero(state, hero)))
    : ('allies' in applied ? applied.allies?.find(({ id }) => id === hero.id) : undefined) ?? hero)
  const summons = receipt && 'mana' in receipt && receipt.summons
  if (summons && focused) focus = startLeagueFocus(focus, applied.hero, { spell: summons.spell, targets: [applied.hero.id] })
  const forge = receipt && 'mana' in receipt && receipt.gear?.spell === 'forge' && receipt.gear
  if (forge && focused) focus = startLeagueFocus(focus, applied.hero, { spell: 'forge', targets: [forge.owner] })
  const enchant = receipt && 'mana' in receipt && receipt.gear?.spell === 'enchant' && receipt.gear
  if (enchant && focused) focus = startLeagueFocus(focus, applied.hero, { spell: 'enchant', targets: [enchant.owner] })
  const blessed = receipt && 'mana' in receipt && receipt.blessed
  if (blessed && focused) focus = startLeagueFocus(focus, applied.hero, { spell: 'bless', targets: blessed, ...(blessed.length > 1 && upkeep) })
  else if (blessed) {
    for (const id of blessed) {
      const current = effects[id] ?? []
      if (!current.some(effect => effect.name === 'bless') && current.length < gmLimits.counters)
        effects[id] = [...current, { id: nextGmId(current), name: 'bless', timing: 'round', remaining: 1 }]
    }
  }
  const blink = receipt && 'mana' in receipt && receipt.blink
  if (enemyForms && 'spell' in applied.request) {
    if (focused) focus = startLeagueFocus(focus, applied.hero, { ...upkeep, spell: 'polymorph', targets: forms || [],
      source: applied.request.source, enemies: enemyForms })
    else state = { ...state, enemyFormRounds: { ...state.enemyFormRounds,
      ...Object.fromEntries(enemyForms.map(target => [target, state.encounter.time.round])) } }
  }
  if (forms && !(focused && enemyForms)) {
    if (focused) focus = startLeagueFocus(focus, applied.hero, { spell: 'polymorph', targets: forms,
      ...(receipt && 'focusMana' in receipt && receipt.focusMana && upkeep) })
    else state = { ...state, formRounds: { ...state.formRounds, ...Object.fromEntries(forms.map(target => [target, state.encounter.time.round])) } }
  }
  if (blink && focused) focus = startLeagueFocus(focus, applied.hero, { spell: 'blink', targets: blink })
  else if (blink) {
    const source = linkedToken(applied.encounter, { type: 'hero', id: applied.hero.id })!
    for (const target of blink) {
      const current = effects[target] ?? []
      if (!current.some(effect => effect.blinkCaster === source.id) && current.length < gmLimits.counters)
        effects[target] = [...current, { id: nextGmId(current), name: 'blink', blinkCaster: source.id, timing: 'round', remaining: 1 }]
    }
  }
  const faded = receipt && 'mana' in receipt ? receipt.faded : undefined
  if (faded && focused) focus = startLeagueFocus(focus, applied.hero, { spell: 'fade', targets: faded, ...(faded.length > 1 && upkeep) })
  if (faded || effects[applied.hero.id]?.some((effect) => effect.name.startsWith('fade:'))) {
    const updated = resolveLeagueFade({ heroes: resolvedHeroes, effects, focus }, applied.hero.id, faded, focused)
    resolvedHeroes = updated.heroes
    Object.assign(effects, updated.effects)
    focus = updated.focus
  }
  if (protections && protections.includes('sickened') && receipt && 'restored' in receipt && receipt.restored) {
    const restored = receipt.restored
    resolvedHeroes = resolvedHeroes.map((hero) => {
      if (!restored.some(({ target }) => target === hero.id)) return hero
      const expiredVenom = state.effects[hero.id]?.find(({ sicknessDamage }) => sicknessDamage?.paralysis === true)
      if (!expiredVenom || effects[hero.id]?.some(({ condition }) => condition === 'paralyzed')) return hero
      const tracking = hero.choices.tracking
      return { ...hero, choices: { ...hero.choices, tracking: { ...tracking,
        conditions: tracking?.conditions?.filter(({ id }) => id !== 'paralyzed') } } }
    })
  }
  if (receipt && 'mana' in receipt && receipt.depetrified) {
    resolvedHeroes = resolvedHeroes.map((hero) => {
      if (!receipt.depetrified?.includes(hero.id)) return hero
      const cured = endPetrification(hero, effects[hero.id] ?? [])
      effects[hero.id] = cured.effects
      return cured.hero
    })
  }
  let board = applied.encounter
  const hex = receipt && 'mana' in receipt ? receipt.hex : undefined
  const ordinary = (entry: { kind: string; target: number }) => entry.kind === 'hero' || entry.target !== hex
  const appliedConditions = receipt && 'conditions' in receipt ? receipt.conditions?.filter(entry => spell === 'light' || ordinary(entry)) : undefined
  const doomed = receipt && 'mana' in receipt ? receipt.doomed?.filter(ordinary) : undefined
  const rust = focused && receipt && 'mana' in receipt && receipt.rust
  if (rust && 'spell' in applied.request) focus = startLeagueFocus(focus, applied.hero, {
    spell: 'rust', source: applied.request.source, paidThrough: board.time.round,
    targets: rust.targets, enemies: rust.enemies, objects: rust.objects })
  const speakers = receipt && 'mana' in receipt && receipt.speakers
  if (speakers && 'spell' in applied.request && voiceSpell(applied.request.spell)) {
    const voice = applied.request.spell
    if (focused) focus = startLeagueFocus(focus, applied.hero, { spell: voice, source: applied.request.source,
      paidThrough: board.time.round, targets: [], enemies: speakers })
    board = { ...board, enemies: board.enemies.map(e => speakers.includes(e.id) ? grantSpeech(e, id, !!focused, voice, !!(receipt && 'mana' in receipt && receipt.continual)) : e) }
  }
  const focusDoom = focused && !!doomed?.length
  if (doomed?.length && 'spell' in applied.request) {
    if (focusDoom) focus = startLeagueFocus(focus, applied.hero, { spell: 'doom', source: applied.request.source,
      paidThrough: board.time.round, ...(!!appliedConditions?.length && { vulnerable: true }),
      targets: doomed.filter(hit => hit.kind === 'hero').map(hit => hit.target),
      enemies: doomed.filter(hit => hit.kind === 'enemy').map(hit => hit.target) })
    else for (const { target, kind } of doomed) {
      if (kind === 'hero') effects[target] = recordDoom(effects[target])
      else board = patchGmEnemy(board, target, enemy => ({ ...enemy, effects: recordDoom(enemy.effects) }))
    }
  }
  const aura = receipt && 'mana' in receipt && receipt.glow
  const glow = aura && aura.recipients.some(ordinary) ? { ...aura, recipients: aura.recipients.filter(ordinary) } : undefined
  if (glow && 'spell' in applied.request) {
    if (focused) focus = startLeagueFocus(focus, applied.hero, { spell: glow.spell, source: applied.request.source,
      paidThrough: board.time.round, ...(applied.request.mode === 'both' && { damage: true }),
      targets: glow.recipients.filter(hit => hit.kind === 'hero').map(hit => hit.target),
      enemies: glow.recipients.filter(hit => hit.kind === 'enemy').map(hit => hit.target) })
    else for (const { target, kind } of glow.recipients) {
      if (kind === 'hero') effects[target] = recordGlow(effects[target], glow.spell, id)
      else board = patchGmEnemy(board, target, enemy => ({ ...enemy, effects: recordGlow(enemy.effects, glow.spell, id) }))
    }
  }
  const focusEarth = focused && receipt && 'mana' in receipt && receipt.earth
  if (focusEarth) focus = startLeagueFocus(focus, applied.hero, { spell: 'terraform', targets: [id],
    ground: focusEarth.cells, paidThrough: board.time.round })
  const disguises = receipt && 'mana' in receipt && receipt.disguises?.filter(ordinary)
  if (disguises && disguises.length && 'spell' in applied.request) {
    if (focused) focus = startLeagueFocus(focus, applied.hero, { ...upkeep, spell: 'morph', source: applied.request.source,
      targets: disguises.filter(hit => hit.kind === 'hero').map(hit => hit.target),
      enemies: disguises.filter(hit => hit.kind === 'enemy').map(hit => hit.target), disguises })
    else for (const { target, kind, profile } of disguises) {
      const duration = receipt && 'mana' in receipt && receipt.continual ? 'continual' : 'round'
      if (kind === 'hero') effects[target] = recordGuise(effects[target], id, profile, duration)
      else board = patchGmEnemy(board, target, enemy => ({ ...enemy, effects: recordGuise(enemy.effects, id, profile, duration) }))
    }
  }
  const shrunk = receipt && 'mana' in receipt && receipt.shrunk?.filter(ordinary)
  const focusShrink = shrunk && shrunk.length && focused && !receipt.shrinkCountdown
  if (shrunk && 'spell' in applied.request) {
    if (focusShrink) focus = startLeagueFocus(focus, applied.hero, { ...upkeep, spell: 'shrink', source: applied.request.source,
      targets: shrunk.filter(hit => hit.kind === 'hero').map(hit => hit.target),
      enemies: shrunk.filter(hit => hit.kind === 'enemy').map(hit => hit.target) })
    else for (const { target, kind } of shrunk) {
      if (kind === 'hero') effects[target] = recordShrink(effects[target], id, !!receipt.shrinkCountdown)
      else board = patchGmEnemy(board, target, enemy => ({ ...enemy, effects: recordShrink(enemy.effects, id, !!receipt.shrinkCountdown) }))
    }
  }
  const speed = receipt && 'mana' in receipt && receipt.tempo
  const tempo = speed && speed.recipients.some(ordinary) ? { ...speed, recipients: speed.recipients.filter(ordinary) } : undefined
  if (tempo && 'spell' in applied.request) {
    const movingSpell = tempo.levitate ? 'levitate' : 'tempo'
    if (focused) focus = startLeagueFocus(focus, applied.hero, { ...upkeep, spell: movingSpell, feet: tempo.feet,
      source: applied.request.source,
      targets: tempo.recipients.filter(hit => hit.kind === 'hero').map(hit => hit.target),
      enemies: tempo.recipients.filter(hit => hit.kind === 'enemy').map(hit => hit.target) })
    else for (const { target, kind } of tempo.recipients) {
      if (kind === 'hero') effects[target] = recordTempo(effects[target], tempo.feet, id, false, movingSpell)
      else board = patchGmEnemy(board, target, enemy => ({ ...enemy, effects: recordTempo(enemy.effects, tempo.feet, id, false, movingSpell) }))
    }
  }
  const drained = receipt && 'mana' in receipt && spell === 'leech' ? receipt.damage.filter(hit => hit.drained !== undefined) : []
  const sustained = drained.filter(hit => hit.kind === 'hero' || hit.target !== hex)
  const focusLeech = focused && sustained.length > 0
  for (const { target, aged, kind } of drained) {
    const bind = !focused && 'spell' in applied.request && applied.request.mode !== 'damage'
    if (kind === 'hero') {
      if (bind) effects[target] = leechThroughRound(effects[target], id)
      if (aged) resolvedHeroes = resolvedHeroes.map(hero => hero.id === target ? { ...hero, ageing: applyAge(hero.ageing, aged) } : hero)
    } else board = patchGmEnemy(board, target, enemy => {
      const current = bind && enemy.hp && target !== hex ? leechThroughRound(enemy.effects, id) : enemy.effects
      return { ...enemy, effects: aged ? applyAge(current, aged) : current }
    })
  }
  if (focusLeech && 'spell' in applied.request) {
    focus = startLeagueFocus(focus, applied.hero, { spell: 'leech', source: applied.request.source,
      paidThrough: board.time.round, ...(applied.request.mode === 'both' && { damage: true }),
      targets: sustained.filter(hit => hit.kind === 'hero').map(hit => hit.target),
      enemies: sustained.filter(hit => !hit.kind).map(hit => hit.target) })
  }
  const continual = receipt && 'mana' in receipt && receipt.continual
  const focusStatus = conditionFocus(spell) && focused && !continual && !!appliedConditions?.length
  if (focusStatus && 'spell' in applied.request) {
    const recipients = { source: applied.request.source, paidThrough: board.time.round,
      ...(spell === 'fear' && { fearOf: applied.request.fearOf }),
      targets: appliedConditions.filter(effect => effect.kind === 'hero').map(effect => effect.target),
      enemies: appliedConditions.filter(effect => effect.kind === 'enemy').map(effect => effect.target) }
    focus = startLeagueFocus(focus, applied.hero, spell === 'zap' ? { ...recipients, spell,
      ...(applied.request.mode === 'both' && { damage: true }), ...(appliedConditions[0].condition === 'paralyzed' && { paralysis: true }) }
      : spell === 'frostburn' ? { ...recipients, spell, ...(applied.request.mode === 'both' && { damage: true }),
        ...(appliedConditions[0].condition === 'burning' && appliedConditions[0].die === 6 && { intense: true }) }
      : { ...recipients, spell })
  }
  if (appliedConditions && spell && !focusDoom) {
    for (const effect of appliedConditions) {
      const { target, kind, condition } = effect
      // Morale checks count standing foes before the final Focus reconciliation.
      const inflict = <T extends GmHero | GmEnemy>(actor: T) => effect.condition === 'burning'
        ? effect.frostburn ? frostburn(actor, applied.hero.id, effect.die, !!focusStatus) : igniteLeagueSpell(actor, applied.hero.id, effect.die)
        : spell === shockAttack || spell === 'light' ? { ...gmAddTimedCondition(actor, condition, 4, 'round'),
          conditions: [...new Set([...actor.conditions, condition])] }
        : continual && isAffliction(spell) ? applyContinual(actor, spell, applied.hero.id, 'spell' in applied.request ? applied.request.fearOf : undefined)
        : spell === 'charm' ? charm(actor, applied.hero.id, focusStatus ? 'focus' : 'round')
        : recordLeagueRoundCondition(actor, condition, focusStatus ? spell === 'zap' && condition === 'paralyzed' ? 'zap-critical-focus' : spell + '-focus' : spell === 'apoplex' ? 'apoplex:' + applied.hero.id : spell)
      if (kind === 'enemy') board = patchGmEnemy(board, target, inflict)
      else resolvedHeroes = resolvedHeroes.map((hero) => {
        if (hero.id !== target) return hero
        const actor = inflict(leagueCombatHero(hero, effects[target]))
        effects[target] = actor.effects ?? []
        return recordLeagueCombatHero(hero, actor)
      })
    }
  }
  const guide = receipt && 'mana' in receipt && receipt.guided?.some(target => target !== hex) ? { ...receipt, guided: receipt.guided.filter(target => target !== hex) } : undefined
  const focusGuide = !!guide && focused && guide.guideRounds === 1
  if (guide?.guided && 'spell' in applied.request) {
    if (focusGuide) {
      focus = startLeagueFocus(focus, applied.hero, { spell: 'guide', source: applied.request.source,
        paidThrough: board.time.round, targets: [], enemies: guide.guided })
    } else {
      for (const id of guide.guided) board = patchGmEnemy(board, id, enemy => ({
        ...enemy, effects: recordGuide(enemy.effects, applied.hero, guide.guideRounds),
      }))
    }
  }
  const slowed = receipt && 'mana' in receipt ? receipt.slowed?.filter(ordinary) : undefined
  const focusFreeze = focused && spell === 'freeze' && receipt && 'mana' in receipt && (slowed?.length || receipt.water?.operation === 'freeze')
  if (focusFreeze && 'spell' in applied.request) {
    const previous = new Set(state.encounter.tokens.map(({ id }) => id))
    const ice = board.tokens.filter(({ id, spellIce }) => spellIce && !previous.has(id)).map(({ id }) => id)
    if (ice.length) board = { ...board, tokens: board.tokens.map((token) => token.spellIce && ice.includes(token.id)
      ? { ...token, spellIce: { ...token.spellIce, concentrated: true } } : token) }
    focus = startLeagueFocus(focus, applied.hero, { spell: 'freeze', source: applied.request.source, paidThrough: board.time.round,
      targets: slowed?.filter(({ kind }) => kind === 'hero').map(({ target }) => target) ?? [],
      enemies: slowed?.filter(({ kind }) => kind === 'enemy').map(({ target }) => target) ?? [],
      ice, ...(!ice.length && applied.request.mode === 'both' && { damage: true as const }) })
  }
  for (const { target, kind } of focusFreeze ? [] : slowed ?? []) {
    if (kind === 'hero') effects[target] = recordLeagueFreeze(effects[target])
    else board = patchGmEnemy(board, target, (enemy) => ({ ...enemy, effects: recordLeagueFreeze(enemy.effects) }))
  }
  const cloud = receipt && 'mana' in receipt && receipt.cloud
  const focusField = cloud && focused && !cloud.hour
  if (cloud && focusField && 'spell' in applied.request) {
    focus = startLeagueFocus(focus, applied.hero, { spell: cloud.spell, source: applied.request.source,
      paidThrough: board.time.round, targets: [], enemies: [], zone: cloud.zone,
      ...(!applied.check && { waiting: true }), ...(applied.request.mode === 'both' && { damage: true }) })
  }
  const maintenance = 'maintenance' in applied && applied.maintenance
  if (maintenance && focus && (spell === 'freeze' || sustainedDamage(spell))) {
    const upgrade = isSpellField(spell) && 'benefit' in applied && applied.benefit === 'effect'
      && focus[applied.hero.id]?.find(effect => effect.spell === spell)
    if (upgrade && 'zone' in upgrade) board = upgradeField(board, upgrade.zone)
    focus = updateLeaguePaidFocus(focus, applied.hero.id, spell, upgrade && spell === 'gas' ? undefined : board.time.round)
  }
  const retained = retainLeagueFocus(focus, resolvedHeroes.map((hero) => leagueBattlePartyHero({ ...state, effects, encounter: board }, hero)))
  const concentrating = (rust || (disguises || speakers || summons || forge || enchant || forms || enemyForms) && focused || focusField || focusFreeze || focusDoom || focusGuide || !!focusEarth || focusShrink || focusStatus || focusLeech || (!!tempo || !!glow) && focused) && retained?.[applied.hero.id]?.some(entry => entry.spell === spell)
  const doorAttack = receipt && 'door' in receipt && receipt.door && 'weapon' in applied.request
    ? { door: applied.request.target, result: receipt.defeated ? 'broken' as const : 'damaged' as const, noise: true, brokenPick: false }
    : undefined
  const damage: CharmDamage[] = !receipt ? [] : 'mana' in receipt
    ? receipt.damage.filter(hit => hit.hpLost > 0).map(hit => ({ target: hit.target, caster: id, kind: hit.kind }))
    : receipt.blast ? receipt.blast.filter(hit => hit.hpLost).map(({ target, kind }) => ({ target, caster: id, kind: kind === 'hero' ? kind : undefined }))
    : receipt.strike && receipt.hpLost ? [{ target: receipt.strike.target, caster: id }] : []
  const impacted = breakCharms({ ...state, encounter: board, random: applied.random, pending: undefined,
    effects, focus: retained,
    ...(enchant && { enchanted: [...state.enchanted ?? [], { owner: enchant.owner, caster: id, ...(!focused && { round: board.time.round }) }] }),
    ...(ward && !focused && { wards: [...state.wards?.filter(({ caster }) => caster !== applied.hero.id) ?? [], ward] }),
    ...(consumed && { holds: state.holds?.filter(({ hero }) => hero !== applied.hero.id) }),
    heroes: resolvedHeroes, fallAfterTurn: recordLeagueFalls(state, state.heroes, resolvedHeroes),
    ...(receipt && ('mana' in receipt ? { lastCast: concentrating ? { ...receipt, concentrated: true as const } : receipt, lastRevival: undefined }
      : { lastAttack: receipt })),
    ...(receipt && 'sneak' in receipt && receipt.sneak && { sneakUsed: [...new Set([...state.sneakUsed ?? [], applied.hero.id])] }),
    ...('weapon' in applied.request && !applied.request.ice && !applied.request.door && !applied.request.web && {
      rageAttacks: [...new Set([...state.rageAttacks ?? [], applied.hero.id])],
      ...(applied.request.mark && { hunterMarks: { ...state.hunterMarks, [applied.hero.id]: applied.request.target } }),
    }),
    ...(receipt && 'thrown' in receipt && receipt.thrown && { thrownWeapons: [...state.thrownWeapons ?? [], receipt.thrown] }),
    ...(doorAttack && { lastDoor: doorAttack, doorDamageAttempts: (state.doorDamageAttempts ?? 0) + 1 }),
    ...(receipt?.mark && { checkMarks: [...new Set([...state.checkMarks ?? [], receipt.mark])] }),
  }, damage)
  const resolved = 'removedMagic' in applied && applied.removedMagic
    ? syncEnchantedGear(syncSummons(syncForgedGear(syncLeagueSpells(endMagic(impacted, applied.removedMagic)))))
    : impacted
  const heard = speakers && spell === 'speak' ? beginLeagueContact(resolved, id)
    : state.contact?.voices && damage.length ? { ...resolved, contact: undefined, declinedPassage: true as const } : resolved
  const updated = resolveMorale(rust ? rollRust(heard, id, true) : heard)
  if (receipt) recordLeagueInk(state,applied,updated)
  if (maintenance && updated.phase === 'heroes') return { ...updated, pending: nextFocusUpkeep(updated) }
  if (resume && receipt && 'mana' in receipt && receipt.counter) {
    const spent = { ...updated, countersUsed: [...updated.countersUsed ?? [], id] }
    if (!receipt.counter.stopped) return resumeHeroAction(spent, resume)
    const action = resume.queue[0]?.action
    return resumeHeroAction(stopEnemySpell(spent, resume), { ...resume,
      queue: resume.queue.filter(strike => strike.action !== action),
      area: resume.area?.action === action ? undefined : resume.area })
  }
  const geometryChanged = receipt && ('mana' in receipt ? receipt.splits?.length || receipt.launch || receipt.pushed?.length || receipt.water || slowed?.length
    || receipt.iceDamage?.some(({ broken }) => broken) : receipt.split || (receipt.ice || receipt.door) && receipt.defeated)
  if (resume?.offeredHolds?.length && (geometryChanged || resume.rustContact || board.tokens.length !== updated.encounter.tokens.length)) {
    resume = { ...resume, movedDuringHold: true }
  }
  // Body contact on a landed punch or a successful Touch, never a weapon,
  // projectile, area, terrain or ally with the same numeric id.
  const enemy = receipt && 'strike' in receipt && receipt.strike?.hit && 'weapon' in applied.request && (applied.request.weapon === 'unarmed' || applied.request.weapon.startsWith('beast-'))
    ? receipt.strike.target : receipt && 'mana' in receipt && 'delivery' in applied.request && applied.request.delivery === 'touch'
      && applied.outcome !== 'fail' ? receipt.damage.find(hit => hit.kind !== 'hero')?.target : undefined
  if (enemy !== undefined && (updated.phase === 'heroes' || updated.phase === 'enemies') && stickyProfile(updated, id, enemy)) {
    return { ...updated, pending: { kind: 'sticky' as const, hero: id, enemy, resume } }
  }
  return resumeHeroAction(updated, resume, second ? id : undefined)
}

function resumeHeroAction(updated: LeagueBattle, resume?: EnemyExchange, reaction?: number) {
  if (!resume || updated.phase !== 'enemies') return updated
  const acting = updated.encounter.enemies.find(enemy => enemy.id === resume.enemyId)
  const prior = resume.encounter.enemies.find(enemy => enemy.id === resume.enemyId)
  const interrupted = !acting?.hp || acting.profileId !== prior?.profileId || acting.variant !== prior?.variant
    || acting.brokenWeapon !== prior?.brokenWeapon && leagueEnemyActions(prior).some(a => a.id === resume.queue[0]?.action && (a.kind === 'melee' || a.kind === 'ranged'))
    || !hostile(updated.encounter, acting) || gmImmobile(acting.conditions)
    || !leagueEnemyInAntimagic(updated.encounter, acting.id) && !!acting.effects?.some(effect =>
      effect.charmCaster && resume.queue.some(check => check.target?.id === effect.charmCaster))
  const heroes = leagueBattleHeroes(updated)
  const queue = interrupted ? [] : resume.queue.filter(({ target }) => target?.type === 'creature'
    ? updated.encounter.enemies.some(e => e.conjured && e.id === target.id && e.hp) : heroes.some(({ id, hp }) => target?.id === id && !!hp))
  const encounter = queue.length ? updated.encounter : markActed(updated.encounter, 'enemyIds', resume.enemyId)
  return recordExchange(updated, { ...resume, encounter, random: updated.random, heroes, queue, reaction, held: undefined })
}

function decideLeagueWardUpkeep(state: LeagueBattle, command: Extract<LeagueBattleCommand, { kind: 'ward-upkeep' }>): LeagueBattle | undefined {
  const { focus } = state
  const round = state.encounter.time.round
  const ward = leagueWardUpkeep(focus, round)
  if (!focus || !ward || ward.caster !== command.caster) return
  const caster = state.heroes.find(({ id }) => id === command.caster)
  if (!caster || caster.fallen) return
  const mana = currentResources(deriveCharacter(caster.choices), caster.choices.tracking).mana ?? 0
  const cost = protectionUpkeepCost(ward, caster)
  if (command.maintain && mana < cost) return
  const updatedFocus = updateLeaguePaidFocus(focus, command.caster, ward.spell, command.maintain ? round : undefined)
  const heroes = command.maintain ? state.heroes.map((hero) => hero.id === caster.id ? {
    ...hero, choices: { ...hero.choices, tracking: { ...hero.choices.tracking, mana: mana - cost } },
  } : hero) : state.heroes
  const updated = syncLeagueSpells({ ...state, heroes, focus: updatedFocus })
  if (ward.spell === 'fade' && !command.maintain) Object.assign(updated, resolveLeagueFade(updated))
  return { ...updated, pending: nextFocusUpkeep(updated) }
}

type HostileUpkeepCommand = Extract<LeagueBattleCommand, { kind: 'freeze-upkeep-roll' | 'freeze-upkeep-accept' | 'freeze-upkeep-decline' }>

export function leagueFreezeUpkeepDamageLimit(hero: PartyHero) {
  const sheet = deriveCharacter(hero.choices)
  const mana = currentResources(sheet, hero.choices.tracking).mana ?? 0
  const limit = (sheet.castMax ?? 0) + modifierTotal(hero.choices.tracking, 'cast-max')
  return Math.max(0, Math.min(18, mana - 1, limit - 1))
}

export function upkeepTargets(board: LeagueBattle['encounter'], upkeep: NonNullable<ReturnType<typeof hostileUpkeep>>,
  pending: Extract<Pending, { kind: 'freeze-focus' }>, difficulty: number) {
  const { enemies, targets } = upkeep
  const displaced = enemies.filter(id => displacedTarget(board, id))
  const retained = targetTotal(pending) >= difficulty ? enemies : enemies.filter(id => !displaced.includes(id))
  const ordinary = targets.length > 0 || displaced.length < enemies.length || upkeep.spell === 'freeze' && upkeep.ice.length > 0
  const pass = !leagueHeroInAntimagic(board, upkeep.caster) && targetTotal({ check: pending.check }) >= difficulty
    && (retained.length > 0 || ordinary)
  return { pass, retained, displaced, ordinary }
}

function finishStruggle(updated: LeagueBattle, struggle: number, held: boolean): LeagueBattle {
  const token = linkedToken(updated.encounter, { type: 'creature', id: struggle })
  let board = updated.encounter
  const enemy = board.enemies.find(e => e.id === struggle)!
  if (!held && token && !enemy.conditions.includes('dazed')) {
    const movement = token.movement ?? newGmMovement(token)
    const speed = leagueParticipantMovement(board, token, undefined, enemy).effective ?? 0
    board = { ...board, tokens: board.tokens.map(t => t.id !== token.id ? t : { ...t,
      movement: { ...movement, enabled: true, spent: Math.max(movement.spent, speed / 2 + movement.extra) } }) }
    const party = leagueBattleHeroes(updated)
    const pursuit = planLeaguePursuitMove(board, enemy, party)
    if (pursuit?.mode) board = applyLeagueEnemyMove(board, enemy, party, pursuit.point, pursuit.mode)
  }
  const moved = board.tokens.find(t => t.id === token?.id)
  const pursued = updated.withdrawal && moved && token && (moved.x !== token.x || moved.y !== token.y)
  const stepped = checkFieldEntry(endFearTurn({ ...updated, encounter: markActed(board, 'enemyIds', struggle),
    withdrawal: pursued ? { ...updated.withdrawal!, pursued: true } : updated.withdrawal }, struggle))
  return stepped.pending ? stepped : advanceEnemies(stepped)
}

function decideHostileUpkeep(state: LeagueBattle, command: HostileUpkeepCommand): LeagueBattle | undefined {
  const pending = state.pending
  const { focus } = state
  const round = state.encounter.time.round
  const struggle = pending?.kind === 'freeze-focus' ? pending.struggle : undefined
  const upkeep = struggle ? sproutContest(state.encounter, struggle) : hostileUpkeep(focus, round)
  const caster = state.heroes.find(({ id }) => id === command.caster)
  if (pending?.kind !== 'freeze-focus' || !struggle && !focus || upkeep?.caster !== command.caster || !caster || caster.fallen) return
  const sheet = deriveCharacter(caster.choices)
  const source = spellForCalculator(sheet, upkeep.spell)?.casts[upkeep.source]
  if (source?.difficulty == null) return
  const antimagic = leagueHeroInAntimagic(state.encounter, caster.id)
  const mana = currentResources(sheet, caster.choices.tracking).mana ?? 0
  const withCaster = (hero: PartyHero) => state.heroes.map((entry) => entry.id === hero.id ? hero : entry)
  const upkeepMana = struggle ? 0 : hostileMana(upkeep, caster)
  if (command.kind === 'freeze-upkeep-roll') {
    if (command.mirage !== undefined && (pending.check || upkeep.spell !== 'mirage' || !validMirage(command.mirage))) return
    const steps = command.damageSteps ?? 0
    if (!Number.isInteger(steps) || steps < 0 || (pending.check || !upkeep.damage ? steps !== 0 : steps > leagueFreezeUpkeepDamageLimit(caster))
      || !pending.check && mana < upkeepMana || antimagic && command.choice !== 'roll') return
    const { active } = sheetConditionEffects(sheet, caster.choices.tracking)
    const edge = leagueLeylineFavor(state.encounter, caster.id) - Number(active.has('confused')) - Number(active.has('blinded'))
    const rolled = rollTargetCheck({ hero: caster, random: state.random, check: pending.check, displacement: pending.displacement },
      edge, command.choice, upkeep.enemies.some(id => displacedTarget(state.encounter, id)))
    if (!rolled) return
    const hero = pending.check ? rolled.hero : { ...rolled.hero, choices: { ...rolled.hero.choices,
      tracking: { ...rolled.hero.choices.tracking, mana: mana - upkeepMana - steps } } }
    const encounter = command.mirage && upkeep.spell === 'mirage' ? { ...state.encounter,
      spellZones: state.encounter.spellZones?.map(z => z.id === upkeep.zone && command.mirage ? { ...z, mirage: { ...command.mirage, witnesses: [] } } : z) } : state.encounter
    return { ...state, encounter, random: rolled.random, heroes: withCaster(hero), pending: { ...pending, check: rolled.check,
      ...('displacement' in rolled && { displacement: rolled.displacement }), ...(steps > 0 && { damageSteps: steps }) } }
  }
  const roll = pending.check?.groups[0]
  const critical = !antimagic && criticalCast(caster, roll?.dice[0][0])
  if (command.kind === 'freeze-upkeep-accept' && (!roll || (command.takeLuck || command.damageCrit || command.guideCrit || command.shrinkCrit || command.continual || command.paralyze || command.intense || command.hour || command.groundCrit || command.blind || command.vulnerable) && !critical
    || command.groundCrit && (!('zone' in upkeep) || !isHazardousGround(upkeep.spell) && upkeep.spell !== 'adhere' || command.damageCrit || command.takeLuck
      || state.encounter.spellZones?.some(zone => zone.id === upkeep.zone && zone.critical))
    || command.hour && (upkeep.spell !== 'gas' || command.damageCrit || command.takeLuck)
    || command.blind && (upkeep.spell !== 'light' || command.damageCrit || command.takeLuck)
    || command.vulnerable && (upkeep.spell !== 'doom' || upkeep.vulnerable || command.takeLuck)
    || command.intense && (upkeep.spell !== 'frostburn' || upkeep.intense || command.damageCrit || command.takeLuck)
    || command.paralyze && (upkeep.spell !== 'zap' || upkeep.paralysis || command.damageCrit || command.takeLuck)
    || command.damageCrit && (!upkeep.damage || command.takeLuck)
    || command.continual && (!isAffliction(upkeep.spell) && !soundSpell(upkeep.spell) && upkeep.spell !== 'morph' || command.takeLuck)
    || command.shrinkCrit && (upkeep.spell !== 'shrink' || command.takeLuck)
    || command.guideCrit && (upkeep.spell !== 'guide' || command.takeLuck))
    || command.kind === 'freeze-upkeep-decline' && roll) return
  const { enemies, targets } = upkeep
  const { pass, retained } = upkeepTargets(state.encounter, upkeep, pending, source.difficulty)
  if (struggle && 'zone' in upkeep) {
    const held = pass && command.kind === 'freeze-upkeep-accept'
    const mark = checkAccomplishment(pending.check, held)
    const hero = awardCritical(caster, critical, command.kind === 'freeze-upkeep-accept' && command.takeLuck)
    const token = linkedToken(state.encounter, { type: 'creature', id: struggle })
    const released = !held && token ? escapePlants(state.encounter, token.id, upkeep.zone) : state.encounter
    const updated = syncLeagueSpells({ ...state, pending: undefined, encounter: released, heroes: withCaster(hero),
      ...(mark && { checkMarks: [...new Set([...state.checkMarks ?? [], mark])] }) })
    return finishStruggle(updated, struggle, held)
  }
  if (!focus) return
  const upgrade = pass && command.kind === 'freeze-upkeep-accept' && (command.paralyze || command.intense || command.hour || command.groundCrit || command.blind || command.vulnerable)
  const remaining: LeagueFocus = retained.length === enemies.length && !upgrade ? focus : { ...focus,
    [caster.id]: focus[caster.id].map(effect => effect.spell === upkeep.spell ? { ...effect, enemies: retained,
      ...(upgrade && effect.spell === 'doom' && { vulnerable: true as const }),
      ...(upgrade && effect.spell === 'frostburn' && { intense: true as const }),
      ...(upgrade && effect.spell === 'zap' && { paralysis: true as const }) } : effect) }
  if (pass && upkeep.damage && command.kind === 'freeze-upkeep-accept') {
    const wards = leagueBattleWards(state)
    const wardedAllies = state.heroes.filter(({ id }) => leagueWarded(wards, id, state.encounter)).map(({ id }) => id)
    const cast: LeagueSpellCast = { encounter: state.encounter, hero: caster, allies: state.heroes, random: state.random,
      check: pending.check, maintenance: { targets, enemies: retained }, ...(wardedAllies.length && { wardedAllies }),
      request: { spell: upkeep.spell, source: upkeep.source, delivery: 'remote', mode: 'damage', targets: [], damageSteps: pending.damageSteps ?? 0, tap: 0 } }
    const accepted = acceptLeagueSpellCheck(cast, upgrade ? 'effect' : command.damageCrit ? 'damage' : command.takeLuck ? 'luck' : undefined)
    return accepted && { ...state, focus: remaining, pending: { kind: 'cast', cast: accepted } }
  }
  const mark = checkAccomplishment(pending.check, pass)
  const hero = awardCritical(caster, critical, command.kind === 'freeze-upkeep-accept' && command.takeLuck)
  const extend = pass && command.kind === 'freeze-upkeep-accept' && (command.guideCrit || command.shrinkCrit || command.continual || command.hour)
  let encounter = state.encounter
  const effects = { ...state.effects }
  let heroes = withCaster(hero)
  const spell = upkeep.spell
  if (upkeep.spell === 'mirage' && pass) encounter = { ...encounter, spellZones: encounter.spellZones?.map(z =>
    z.id === upkeep.zone && z.mirage ? { ...z, mirage: { ...z.mirage, witnesses: retained } } : z) }
  if ('zone' in upkeep && pass && command.kind === 'freeze-upkeep-accept' && (command.hour || command.groundCrit))
    encounter = upgradeField(encounter, upkeep.zone)
  else if (pass && command.kind === 'freeze-upkeep-accept' && command.blind) {
    for (const id of retained) encounter = patchGmEnemy(encounter, id, enemy => blindByLight(enemy))
    heroes = heroes.map(member => {
      if (!targets.includes(member.id)) return member
      const next = blindByLight(leagueCombatHero(member, effects[member.id]), gmHeroForm(encounter, member.id))
      effects[member.id] = next.effects ?? []
      return recordLeagueCombatHero(member, next)
    })
  } else if (extend && spell === 'shrink') {
    for (const id of retained) encounter = patchGmEnemy(encounter, id, enemy =>
      ({ ...enemy, effects: recordShrink(enemy.effects, caster.id, true) }))
    for (const id of targets) effects[id] = recordShrink(effects[id], caster.id, true)
  } else if (extend && upkeep.spell === 'morph') {
    for (const { target, kind, profile } of upkeep.disguises) {
      if (kind === 'hero' && targets.includes(target)) effects[target] = recordGuise(effects[target], caster.id, profile, 'continual')
      if (kind === 'enemy' && retained.includes(target)) encounter = patchGmEnemy(encounter, target, enemy =>
        ({ ...enemy, effects: recordGuise(enemy.effects, caster.id, profile, 'continual') }))
    }
  } else if (extend && soundSpell(spell)) {
    for (const id of retained) encounter = patchGmEnemy(encounter, id, enemy => grantSpeech(enemy, caster.id, false, spell, true))
  } else if (extend && isAffliction(spell)) {
    for (const id of retained) encounter = patchGmEnemy(encounter, id, enemy => applyContinual(enemy, spell, caster.id, 'fearOf' in upkeep ? upkeep.fearOf : undefined))
    heroes = heroes.map(member => {
      if (!targets.includes(member.id)) return member
      const next = applyContinual(leagueCombatHero(member, effects[member.id]), spell, caster.id, 'fearOf' in upkeep ? upkeep.fearOf : undefined)
      effects[member.id] = next.effects ?? []
      return recordLeagueCombatHero(member, next)
    })
  } else if (extend) {
    for (const id of retained) encounter = patchGmEnemy(encounter, id, enemy => ({
      ...enemy, effects: recordGuide(enemy.effects, caster, 6),
    }))
  }
  let updated = syncLeagueSpells({ ...state, encounter, heroes, effects,
    focus: updateLeaguePaidFocus(remaining, caster.id, upkeep.spell, pass && !extend ? round : undefined),
    ...(mark && { checkMarks: [...new Set([...state.checkMarks ?? [], mark])] }) })
  if (pass && upkeep.spell === 'rust') updated = finishIfDecided(rollRust(updated, caster.id))
  const next = nextFocusUpkeep(updated)
  if (next?.kind === 'freeze-focus') return { ...updated, pending: { ...next, resume: pending.resume } }
  if (pending.resume) return { ...updated, pending: { kind: 'defense', exchange: { ...pending.resume,
    random: updated.random, encounter: updated.encounter, heroes: leagueBattleHeroes(updated) } } }
  if (updated.phase === 'enemies') return advanceEnemies({ ...updated, pending: undefined })
  return { ...updated, pending: next }
}

type WardCommand = Extract<LeagueBattleCommand, { kind: 'ward-roll' | 'ward-confirm' | 'ward-decline' }>
const isWardCommand = (command: LeagueBattleCommand): command is WardCommand =>
  command.kind === 'ward-roll' || command.kind === 'ward-confirm' || command.kind === 'ward-decline'

function updateCastWardHero(cast: LeagueSpellCast, hero: PartyHero, random: number): LeagueSpellCast {
  return { ...cast, random, hero: cast.hero.id === hero.id ? hero : cast.hero,
    allies: cast.allies?.map((ally) => ally.id === hero.id ? hero : ally) }
}

function resolveCastWard(state: LeagueBattle, pending: Extract<Pending, { kind: 'cast' }>, command: WardCommand): LeagueBattle | undefined {
  const { warding } = pending
  if (!warding || command.key !== leagueCastWardKey(warding.target)) return
  const wards = leagueBattleWards(state)
  const options = leagueCastWardOptions(pending.cast, wards, warding.target)
  const { ward } = warding
  let cast = pending.cast
  let updated = state
  if (command.kind === 'ward-roll') {
    const option = options.find(({ hero }) => hero.id === command.caster)
    const rolled = option && rollLeagueWardCheck(ward, cast.random, option, command.mana, command.choice)
    if (!rolled) return
    cast = updateCastWardHero(cast, rolled.hero, rolled.random)
    return { ...state, heroes: state.heroes.map((hero) => hero.id === rolled.hero.id ? rolled.hero : hero),
      pending: { ...pending, cast, warding: { ...warding, ward: rolled.ward } } }
  }
  const resolved = [...warding.resolved]
  if (command.kind === 'ward-confirm' && ward !== true) {
    const option = options.find(({ hero }) => hero.id === ward.caster)
    const confirmed = option && confirmLeagueWardCheck(ward, cast.random, option, command.takeLuck)
    if (!confirmed) return
    cast = updateCastWardHero(cast, confirmed.hero, confirmed.random)
    updated = { ...state, heroes: state.heroes.map((hero) => hero.id === confirmed.hero.id ? confirmed.hero : hero),
      ...(confirmed.mark && { checkMarks: [...new Set([...state.checkMarks ?? [], confirmed.mark])] }) }
    resolved.push({ target: warding.target, reduction: confirmed.reduction })
  } else if (command.kind === 'ward-decline' && ward === true) {
    resolved.push({ target: warding.target })
  } else return
  const next = nextLeagueCastWard(cast, wards, resolved)
  if (next) return { ...updated, pending: { ...pending, cast, warding: next } }
  const result = applyLeagueSpellCast(cast, resolved, updated)
  const applied = result && pending.hex !== undefined ? bindHex(result, pending.hex, updated.awayHexes) : result
  return applied && finishHeroAction(updated, applied, pending.resume)
}

function updateExchangeWardHero(exchange: EnemyExchange, hero: PartyHero): GmHero[] {
  const tracking = hero.choices.tracking
  return exchange.heroes.map((actor) => actor.id === hero.id && actor.combat ? {
    ...actor, conditions: leagueCombatHero(hero).conditions.includes('invisible') ? actor.conditions : actor.conditions.filter(c => c !== 'invisible'),
    mana: tracking?.mana ?? actor.mana, combat: { ...actor.combat, luck: tracking?.luck ?? actor.combat.luck },
  } : actor)
}

export function canResumeLeagueEnemyTurn(state: Pick<LeagueBattle, 'phase' | 'encounter' | 'pending'>) {
  const { phase, encounter, pending } = state
  if (phase !== 'enemies' || pending?.kind !== 'context') return false
  const enemy = encounter.enemies.find(({ id }) => id === pending.enemy)
  return !!enemy && (pending.action === 'manual'
    || !!enemy.morphed && leagueEnemyActions(enemy).some(action => action.id === pending.action && leagueSupportsStrike(action))
    || enemy.profileId === 'gelatinous-cube' && pending.action === 'creature-0'
    || enemy.profileId === 'mimic' && pending.action === 'creature-1'
    || (enemy.profileId === 'spider-giant' || enemy.profileId === 'basilisk') && ['creature-0', 'creature-1'].includes(pending.action)
    || enemy.profileId === 'dungeonheart' && !!enemy.reinforcementTable && pending.action === 'creature-1')
}

function checkFieldEntry(state: LeagueBattle): LeagueBattle {
  if (!state.encounter.spellZones?.some(zone => zone.duration === 'focus' && isSpellField(zone.kind))) return syncSpellFields(state)
  const updated = syncSpellFields(syncHostileFocus(state))
  const { pending } = updated
  if (pending && pending.kind !== 'defense') return updated
  const upkeep = hostileUpkeep(updated.focus, updated.encounter.time.round)
  return upkeep && 'waiting' in upkeep && upkeep.waiting
    ? { ...updated, pending: { kind: 'freeze-focus', resume: pending?.exchange } } : updated
}

export function advanceLeagueBattle(state: LeagueBattle, command: LeagueBattleCommand): LeagueBattle | undefined {
  if (state.heroes.some(needsProfile)) return
  if (state.lastOrder || state.packCheck) state = { ...state, lastOrder: undefined, packCheck: undefined }
  let resolved = resolveCommand(state.lastLanding ? { ...state, lastLanding: undefined } : state, command)
  // Sharpshooter lasts across rounds until a change of position, including
  // a held Move, teleportation or displacement. Turning in place is free.
  if (resolved?.focus && resolved.encounter.tokens !== state.encounter.tokens) {
    for (const [key, entries] of Object.entries(resolved.focus)) {
      if (!entries.some(entry => entry.spell === steadyAim)) continue
      const id = Number(key)
      const before = state.encounter.tokens.find(t => t.heroId === id)
      const after = resolved.encounter.tokens.find(t => t.heroId === id)
      if (before?.x !== after?.x || before?.y !== after?.y || before?.levitating !== after?.levitating)
        resolved = { ...resolved, focus: updateLeaguePaidFocus(resolved.focus!, id, steadyAim) }
    }
  }
  const result = resolved && checkFieldEntry(syncForms(resolved))
  const bound = result && (result.encounter.hexes || result.awayHexes) ? syncHexes(result) : result
  const lifted = bound && syncLevitation(syncShrink(bound))
  const settled = lifted && (lifted !== bound || lifted.lastLanding && (lifted.phase === 'heroes' || lifted.phase === 'enemies'))
    ? finishIfDecided(lifted) : lifted
  const final = settled?.lastLanding && !settled.heroes.some(hero => !hero.fallen) && settled.phase !== 'defeat'
    ? { ...settled, phase: 'defeat' as const, pending: undefined } : settled
  const traveler = command.kind === 'portal-cross' ? command.token
    : command.kind === 'portal-accept' && state.pending?.kind === 'portal-check' ? state.pending.token : undefined
  if (final?.lastLanding) recordLeagueLanding(final)
  if (final && traveler) {
    const before = state.encounter.tokens.find(t => t.id === traveler)
    const after = final.encounter.tokens.find(t => t.id === traveler)
    if (before && after && (before.x !== after.x || before.y !== after.y)) recordLeagueBlink(final.encounter, traveler)
  }
  return final && syncControl(retainLinks(syncSummons(syncEnchantedGear(syncForgedGear(final)))))
}

export function controlPayment(state: LeagueBattle, id: number, cost: UseCost) {
  if (state.phase !== 'heroes' || state.pending && state.pending.kind !== 'control' || state.secondWeapons?.[id]) return
  return useWindow(state.pending ? { ...state, pending: undefined } : state, id, cost, null)?.spent
}

function resolveCommand(state: LeagueBattle, command: LeagueBattleCommand): LeagueBattle | undefined {
  if (command.kind === 'control-roll' || command.kind === 'control-accept') {
    const attempt = state.pending?.kind === 'control' ? state.pending : command.kind === 'control-roll' ? command : undefined
    const paid = attempt && controlPayment(state, attempt.hero, attempt.cost)
    if (!paid) return
    const result = tryControl(state, command)
    if (!result || command.kind === 'control-roll') return result
    return finishIfDecided({ ...result, skippedMoves: paid.skippedMoves, holds: paid.holds,
      encounter: { ...result.encounter, acted: paid.encounter.acted } })
  }
  if (state.pending?.kind === 'control') return
  if (command.kind === 'command-control' || command.kind === 'control-passage') {
    const bond = state.control?.find(c => c.hero === command.hero)
    const round = state.encounter.time.round
    if (!bond || state.pending || state.phase !== 'heroes') return
    if (command.kind === 'control-passage') {
      if (bond.commanded !== round || bond.acted === round || state.encounter.enemies.some(e => e.hp && hostile(state.encounter, e))) return
      return finishIfDecided({ ...releaseControl(state, bond, true), controlPass: true })
    }
    const paid = controlPayment(state, command.hero, command.cost)
    if (!paid || bond.commanded === round) return
    return { ...paid, control: state.control?.map(c => c === bond ? { ...c, commanded: round } : c) }
  }
  if (command.kind === 'portal-cross' || command.kind === 'portal-reroll' || command.kind === 'portal-accept') {
    const next = crossLeaguePortal(state, leagueBattleHeroes(state), command)
    if (!next || next.encounter === state.encounter) return next
    return syncLeagueRestraints(next)
  }
  if (command.kind === 'end-hex') {
    if (state.pending || state.phase !== 'heroes') return
    const encounter = endHex(state.encounter, command.hero, command.spell)
    const row = state.awayHexes?.find(entry => entry.hero === command.hero)
    if (encounter === state.encounter && (!row || command.spell && !row.spells.some(e => e.spell === command.spell))) return
    const away = state.awayHexes?.flatMap(entry => {
      if (entry !== row) return [entry]
      const spells = command.spell ? entry.spells.filter(e => e.spell !== command.spell) : []
      return spells.length ? [{ ...entry, spells }] : []
    })
    return { ...state, encounter, awayHexes: away?.length ? away : undefined }
  }
  if (command.kind === 'tar-roll' || command.kind === 'tar-accept' || command.kind === 'tar-release') {
    if (state.pending?.kind !== 'tar') return
    const next = resolveTar(state, state.pending, command)
    if (!next || next.pending) return next
    return finishStruggle(next, state.pending.enemy, !!tarContest(next, state.pending.enemy))
  }
  if (state.pending?.kind === 'tar') return
  if (command.kind === 'sticky-roll' || command.kind === 'sticky-accept') {
    if (state.pending?.kind !== 'sticky') return
    const updated = advanceSticky(state, command)
    return updated && command.kind === 'sticky-accept' ? resumeHeroAction(updated, state.pending.resume) : updated
  }
  if (state.pending?.kind === 'sticky') return
  if (command.kind === 'relay') {
    if (state.phase !== 'heroes' || state.pending || state.contact || state.declinedPassage || !relayVoices(state, command.hero).length ||
      !understandsOpposition(state, command.hero)) return
    const requested = beginLeagueContact(state, command.hero)
    return requested.contact && { ...requested, contact: { ...requested.contact, relay: relayVoices(state, command.hero)[0].id } }
  }
  if (command.kind === 'ask') return compelAnswer(state, command)
  if (command.kind === 'parley-roll' || command.kind === 'parley-accept') return resolveParley(state, command)
  if (command.kind === 'passage') {
    if (!state.contact || !canPassPeacefully(state)) return
    const tokens = state.encounter.tokens.map((token) => token.enemyId !== undefined && gmTokenSide(token) === 'opposition'
      ? { ...token, side: 'neutral' as const } : token)
    return finishIfDecided({ ...state, contact: { ...state.contact, passage: true }, encounter: { ...state.encounter, tokens } })
  }
  if ((state.contact?.speaker !== undefined || state.contact?.voices && command.kind === 'end-turn') && canPassPeacefully(state))
    state = { ...state, contact: undefined, declinedPassage: true }
  if (command.kind === 'resume-enemy-turn') {
    return canResumeLeagueEnemyTurn(state) ? advanceEnemies({ ...state, pending: undefined }) : undefined
  }
  if (command.kind === 'surprise-roll' || command.kind === 'surprise-accept') return resolveSurprise(state, command)
  if (state.phase === 'surprise') return
  if (state.phase === 'victory' || state.phase === 'defeat' || state.phase === 'withdrawn') return
  if (state.phase === 'enemies' && state.pending?.kind === 'defense' && state.pending.exchange.reaction !== undefined
    && state.secondWeapons?.[state.pending.exchange.reaction] && command.kind !== 'weapon' && command.kind !== 'decline-reaction') return
  if (command.kind === 'beast-area') {
    const id = command.hero
    const member = state.heroes.find(h => h.id === id)
    const second = state.secondWeapons?.[id]
    if (state.phase !== 'heroes' || state.pending || !member || second && second !== feralAction || state.beastCombos?.[id]
      || state.encounter.time.round === 1 && state.missedFirstTurn?.includes(id)) return
    const hero = leagueBattlePartyHero(state, member)
    const move = beastArea(state.encounter, hero)
    if (!move || beastRecharge(state.effects[id], move.id) || move.recharge && state.effects[id]?.length >= gmLimits.counters) return
    const wards = leagueBattleWards(state)
    const wardedAllies = state.heroes.filter(h => leagueWarded(wards, h.id, state.encounter)).map(h => h.id)
    const cast: LeagueSpellCast = { hero, encounter: state.encounter, random: state.random, allies: state.heroes,
      ...(second && { reaction: true as const }), ...(wardedAllies.length && { wardedAllies }),
      request: { spell: move.id, delivery: move.delivery, aim: command.aim, source: 0, targets: [], damageSteps: 0, tap: 0 } }
    const plan = leagueSpellResolutionProfile(cast)
    if (plan?.kind !== 'damage' || charmerInArea(state, id, plan.targets)) return
    return { ...state, pending: { kind: 'cast', cast } }
  }
  if (command.kind === 'prepare-breath' || command.kind === 'breath') {
    const id = command.hero
    const actor = leagueBattleHeroes(state).find(h => h.id === id)
    if (state.phase !== 'heroes' || state.pending || !actor?.hp || !gmBreath(actor) || gmImmobile(actor.conditions)
      || state.secondWeapons?.[id] || state.encounter.time.round === 1 && state.missedFirstTurn?.includes(id)) return
    const round = state.encounter.time.round
    const prepared = state.breathRounds?.[id]
    if (command.kind === 'prepare-breath') {
      if (prepared || state.encounter.acted?.heroIds.includes(id) || actor.conditions.includes('berserk')) return
      return { ...state, encounter: markActed(state.encounter, 'heroIds', id), breathRounds: { ...state.breathRounds, [id]: round } }
    }
    if (!prepared || prepared >= round || command.breath.cost === 'move' &&
      (actor.conditions.includes('dazed') || !heroMove(state, { kind: 'skip-move', hero: id }))) return
    const hero = leagueBattlePartyHero(state, state.heroes.find(h => h.id === id)!)
    const wards = leagueBattleWards(state)
    const wardedAllies = state.heroes.filter(h => leagueWarded(wards, h.id, state.encounter)).map(h => h.id)
    const cast: LeagueSpellCast = { hero, encounter: state.encounter, random: state.random, allies: state.heroes,
      ...(wardedAllies.length && { wardedAllies }),
      ...(leagueBlessed(state, id) && { blessed: true }),
      request: { spell: 'draken-breath', breath: command.breath, delivery: 'cone', aim: command.aim, source: 0, targets: [], damageSteps: 0, tap: 0 } }
    const plan = leagueSpellResolutionProfile(cast)
    if (plan?.kind !== 'damage' || charmerInArea(state, id, plan.targets)) return
    return { ...state, pending: { kind: 'cast', cast } }
  }
  if (command.kind === 'imbue-prepare') {
    if (state.phase !== 'heroes' || state.pending || leagueHeroInAntimagic(state.encounter, command.hero)
      || state.encounter.time.round === 1 && state.missedFirstTurn?.includes(command.hero)) return
    const hero = state.heroes.find(({ id }) => id === command.hero)
    const prepared = hero && prepareLeagueImbue(hero, command.weapon, command.spell, command.steps)
    if (!hero || !prepared) return
    const details = hero.choices.tracking?.details
    const changing = details?.['imbued-spell'] && (details['imbued-spell'] !== command.spell
      || details['imbued-weapon'] !== command.weapon || Number(details['league-imbue-steps'] ?? 0) !== command.steps)
    const spent = prepared.continual === 'enspell' && changing ? heroMove(state, { kind: 'skip-move', hero: hero.id })
      : !state.encounter.acted?.heroIds.includes(hero.id) ? { ...state, encounter: markActed(state.encounter, 'heroIds', hero.id) } : undefined
    return spent && { ...spent, heroes: state.heroes.map((entry) => entry === hero ? prepared.hero : entry) }
  }
  if (command.kind === 'hunters-mark' || command.kind === 'rage' || command.kind === 'perform') {
    if (state.phase !== 'heroes' || state.pending || state.encounter.time.round === 1 && state.missedFirstTurn?.includes(command.hero)) return
    const hero = state.heroes.find(({ id }) => id === command.hero)
    if (!hero) return
    const actor = leagueCombatHero(hero)
    if (!actor.hp || gmImmobile(actor.conditions)) return
    if (command.kind === 'rage') {
      const raging = state.rageDamage?.includes(hero.id) && startLeagueRage(hero)
      return raging ? { ...state, heroes: state.heroes.map((entry) => entry === hero ? raging : entry) } : undefined
    }
    if (actor.conditions.includes('berserk')) return
    if (command.kind === 'hunters-mark') {
      const enemy = state.encounter.enemies.find(({ id, hp }) => id === command.target && hp > 0)
      if (!enemy || !hostile(state.encounter, enemy) || state.hunterMarks?.[hero.id] === enemy.id || !leagueFeature(hero, 'hunters-mark')) return
      const spent = heroMove(state, { kind: 'skip-move', hero: hero.id })
      return spent && { ...spent, hunterMarks: { ...state.hunterMarks, [hero.id]: enemy.id } }
    }
    if (!virtuosoBenefits.includes(command.benefit) || !leagueFeature(hero, 'virtuoso')) return
    const usedAction = state.encounter.acted?.heroIds.includes(hero.id)
    const spent = command.cost === 'move' ? heroMove(state, { kind: 'skip-move', hero: hero.id })
      : command.cost === 'action' && !usedAction ? { ...state, encounter: markActed(state.encounter, 'heroIds', hero.id) } : undefined
    const difficulty = deriveCharacter(hero.choices).skillList.find(({ id }) => id === 'performance')?.difficulty
    if (!spent || difficulty == null) return
    const rolled = rollCombatCheck(hero, state.random, undefined, -Number(actor.conditions.includes('confused')), 'roll')
    if (!rolled) return
    const [group] = rolled.check.groups
    const passed = edgedTotal(group.dice[0], group.edge, 0) >= difficulty
    const effects = passed ? Object.fromEntries(state.heroes.map(({ id }) => {
      const prior = state.effects[id] ?? []
      const name = `virtuoso-${command.benefit}`
      return [id, prior.length >= gmLimits.counters || prior.some((entry) => entry.name === name) ? prior
        : [...prior, { id: nextGmId(prior), name, timing: 'round' as const, remaining: 1 }]]
    })) : state.effects
    const performer = awardCritical(hero, group.dice[0][0] === 20, true)
    return { ...spent, effects, random: rolled.random, heroes: spent.heroes.map(h => h.id === hero.id ? performer : h),
      lastPerformance: { hero: hero.id, benefit: command.benefit, difficulty, passed, roll: rolled.check } }
  }
  if (command.kind === 'altitude') return changeAltitude(state, command.hero, command.feet)
  if (command.kind === 'movement-mode') {
    const { hero: id, mode } = command
    if (state.phase !== 'heroes' || state.pending || state.skippedMoves.includes(id) || currentHeldMove(state, id)
      || state.encounter.time.round === 1 && state.missedFirstTurn?.includes(id)) return
    const hero = leagueBattleHeroes(state).find(h => h.id === id)
    const token = linkedToken(state.encounter, { type: 'hero', id })
    if (!hero?.hp || !token || token.movement?.spent || token.movement?.extra || token.movement?.forfeited) return
    const movement = leagueParticipantMovement(state.encounter, token, hero)
    if (movement.unable || movement.prone || movement.movementMode === mode || !movement.modes.includes(mode)
      || movement.dazed && state.encounter.acted?.heroIds.includes(id)
      || leagueGround(leagueCombatTerrain(state.encounter), token, hero).stuck) return
    return { ...state, encounter: { ...state.encounter, tokens: state.encounter.tokens.map(t =>
      t === token ? { ...t, movementMode: mode } : t) } }
  }
  if (command.kind === 'turn') {
    if (state.phase !== 'heroes' || state.pending || state.encounter.time.round === 1 && state.missedFirstTurn?.includes(command.hero)) return
    const hero = leagueBattleHeroes(state).find(({ id }) => id === command.hero)
    if (!hero?.hp || gmImmobile(hero.conditions)) return
    const encounter = turnLeagueHero(state.encounter, hero.id, command.direction)
    return encounter && syncLeagueRestraints({ ...state, encounter })
  }
  const pending = state.pending
  if (command.kind === 'golden-needle') {
    const { hero, target } = command
    if (state.phase !== 'heroes' || pending || state.encounter.acted?.heroIds.includes(hero)
      || state.encounter.time.round === 1 && state.missedFirstTurn?.includes(hero)) return
    const plan = useGoldenNeedle(state.heroes, hero, target, state.effects[target] ?? [], state.encounter)
    return plan && { ...state, heroes: plan.heroes, effects: { ...state.effects, [target]: plan.effects },
      encounter: markActed(state.encounter, 'heroIds', hero) }
  }
  if (command.kind === 'read-scroll') {
    if (state.phase !== 'heroes' || pending || state.encounter.acted?.heroIds.includes(command.hero)
      || state.encounter.time.round === 1 && state.missedFirstTurn?.includes(command.hero)
      || leagueHeroInAntimagic(state.encounter, command.hero)) return
    const member = state.heroes.find(({ id, fallen }) => id === command.hero && !fallen)
    const actor = leagueBattleHeroes(state).find(({ id }) => id === command.hero)
    if (!member || !actor?.hp || gmImmobile(actor.conditions) || actor.conditions.includes('berserk')) return
    const choices = readLeagueScroll(member.choices, command.weapon)
    if (!choices) return
    const equipped = { ...member, choices }
    return { ...retainEquippedDefense(state, equipped), heroes: state.heroes.map(entry => entry === member ? equipped : entry),
      encounter: markActed(state.encounter, 'heroIds', member.id) }
  }
  if (command.kind === 'move-being' || command.kind === 'strike-being') {
    const next = orderBeing(state, leagueBattleHeroes(state), command)
    if (next && command.kind === 'strike-being' && next.control?.some(c => c.enemy === command.being))
      return resolveMorale({ ...next, encounter: markActed(next.encounter, 'enemyIds', command.being) })
    return next && command.kind === 'strike-being' ? resolveMorale(next) : next
  }
  if (command.kind === 'ride-being' || command.kind === 'command-beings' || command.kind === 'hand-change' || command.kind === 'collect-forge') {
    if (state.phase !== 'heroes' || pending) return
    const member = state.heroes.find(({ id }) => id === command.hero)
    const hero = leagueBattleHeroes(state).find(({ id }) => id === command.hero)
    if (!member || !hero?.hp || gmImmobile(hero.conditions) || hero.conditions.includes('berserk') || member.choices.tracking?.wildShape) return
    const usedAction = state.encounter.acted?.heroIds.includes(hero.id)
    const dazed = hero.conditions.includes('dazed')
    if ((command.cost === 'action' || dazed) && usedAction) return
    const spent = command.cost === 'move' ? heroMove(state, { kind: 'skip-move', hero: hero.id }) : state
    if (!spent) return
    if (command.kind === 'ride-being') {
      const board = command.cost === 'action' || dazed ? markActed(spent.encounter, 'heroIds', hero.id) : spent.encounter
      const mount = board.enemies.find(e => e.id === command.being)
      const beast = linkedToken(board, { type: 'creature', id: command.being })
      const rider = linkedToken(board, { type: 'hero', id: hero.id })
      if (!mount?.conjured || mount.conjured.rider || !mount.hp || !beast || !rider || beast.grapple || rider.grapple ||
        board.enemies.some(e => e.conjured?.rider === hero.id) || hero.conditions.includes('restrained') ||
        gmImmobile(mount.conditions) || leagueEnemyInAntimagic(board, mount.id) ||
        leagueShotBlock(leagueCombatTerrain(board), rider, beast, rangeLimits.close) ||
        gmTokenSize(beast, board.enemies, [hero]) <= gmTokenSize(rider, board.enemies, [hero])) return
      return { ...spent, encounter: { ...board, enemies: board.enemies.map(e => e !== mount ? e :
        { ...e, conjured: { ...mount.conjured!, rider: hero.id } }), tokens: board.tokens.map(t =>
          t !== rider ? t : gmMoveTo(t, { x: beast.x, y: beast.y })) } }
    }
    if (command.kind === 'command-beings') {
      const group = summonedGroup(state, command.hero)
      const round = state.encounter.time.round
      if (!group.length || group.every(e => e.conjured?.commanded === round)) return
      const board = command.cost === 'action' || dazed ? markActed(spent.encounter, 'heroIds', hero.id) : spent.encounter
      return { ...spent, encounter: { ...board, enemies: board.enemies.map(e => e.conjured?.caster === command.hero
        ? { ...e, conjured: { ...e.conjured, commanded: round } } : e) } }
    }
    if (command.kind === 'collect-forge') {
      const picked = collectForge(spent, member, command.token)
      if (!picked) return
      return command.cost === 'action' || dazed ? { ...picked, encounter: markActed(picked.encounter, 'heroIds', hero.id) } : picked
    }
    const equipped = spent && changeLeagueHand(member, command.hand, command.item)
    if (!spent || !equipped) return
    const second = spent.secondWeapons?.[hero.id]
    const changed = second && second !== feralAction && !leagueEquippedWeapons(equipped).includes(second) ? withSecondWeapon(spent, hero.id) : spent
    return { ...retainEquippedDefense(changed, equipped), heroes: spent.heroes.map((entry) => entry === member ? equipped : entry),
      encounter: command.cost === 'action' || dazed ? markActed(spent.encounter, 'heroIds', hero.id) : spent.encounter }
  }
  if (command.kind === 'escape-roll' || command.kind === 'escape-accept') {
    const updated = advanceLeagueEscape(state, command)
    if (!updated || command.kind === 'escape-roll') return updated
    return { ...updated, encounter: markActed(updated.encounter, 'heroIds', command.hero) }
  }
  if (pending?.kind === 'escape') return
  if (command.kind === 'door-open' || command.kind === 'door-pick' || command.kind === 'door-roll'
    || command.kind === 'door-cancel' || command.kind === 'door-accept') return advanceLeagueDoor(state, command)
  if (pending?.kind === 'door-check') return
  if (pending?.kind === 'ward-focus') return command.kind === 'ward-upkeep' ? decideLeagueWardUpkeep(state, command) : undefined
  if (pending?.kind === 'freeze-focus') return command.kind === 'freeze-upkeep-roll' || command.kind === 'freeze-upkeep-accept'
    || command.kind === 'freeze-upkeep-decline' ? decideHostileUpkeep(state, command) : undefined
  if (command.kind === 'dismiss-continual') return dismissContinual(state, command.name)
  if (command.kind === 'earth-focus') {
    const active = state.focus?.[command.hero]?.find(effect => effect.spell === 'terraform')
    const caster = leagueBattleHeroes(state).find(h => h.id === command.hero)
    const round = state.encounter.time.round
    if (!active || !caster?.hp || pending || state.phase !== 'heroes' || active.paidThrough >= round
      || caster.conditions.includes('incapacitated') || caster.conditions.includes('dazed')) return
    const plan = planEarth(state.encounter, command.hero, active.ground, command.change)
    if (!plan) return
    return { ...state, encounter: { ...state.encounter, tokens: plan.tokens, relief: plan.relief },
      focus: updateLeaguePaidFocus(state.focus!, command.hero, 'terraform', round),
      lastCast: { earth: plan.change, mana: 0, hp: 0, refund: 0, damage: [], concentrated: true } }
  }
  if (command.kind === 'link-sense') return linkSense(state, command)
  if (command.kind === 'sight') {
    const { hero, source, cost } = command
    const member = state.heroes.find(h => h.id === hero)
    if (!member || state.pending || state.phase !== 'heroes' || state.secondWeapons?.[hero] || !isSight(source)
      || state.encounter.time.round === 1 && state.missedFirstTurn?.includes(hero)
      || !canMaintainFocus(leagueBattlePartyHero(state, member)) || focusedSight(state.focus, hero) === source) return
    const perk = source.slice('ability-'.length)
    const spent = source === 'potion-esp'
      ? cost === 'focus' && member.potions?.some(p => p.id === source) && state
      : cost !== 'focus' && deriveCharacter(member.choices).countPerk(perk) && useWindow(state, hero, cost, perk)?.spent
    if (!spent) return
    const focus = startLeagueFocus(state.focus, member, { spell: source, targets: [hero] })
    if (focus !== state.focus) return finishIfDecided({ ...spent, focus })
    return
  }
  if (command.kind === 'sharpshooter') {
    const member = state.heroes.find(h => h.id === command.hero)
    if (!member || state.pending || state.phase !== 'heroes' || state.secondWeapons?.[member.id]
      || state.encounter.time.round === 1 && state.missedFirstTurn?.includes(member.id)
      || !deriveCharacter(member.choices).countPerk('sharpshooter') || !canMaintainFocus(leagueBattlePartyHero(state, member))
      || state.focus?.[member.id]?.some(f => f.spell === steadyAim)) return
    const spent = heroMove(state, { kind: 'skip-move', hero: member.id })
    if (!spent) return
    const focus = startLeagueFocus(state.focus, member, { spell: steadyAim, targets: [member.id] })
    if (focus !== state.focus) return finishIfDecided({ ...spent, focus })
    return
  }
  if (command.kind === 'drop-focus') {
    const defense = pending?.kind === 'defense' ? pending : undefined
    if (!defense && (state.phase !== 'heroes' || pending)) return
    if (command.spell === 'ward' && defense?.exchange.ward) return
    const previous = state.focus?.[command.hero]
    if (defense && command.spell === 'levitate' && previous?.some(e => e.spell === 'levitate' && e.feet >= 10)) return
    if (defense && command.spell === 'polymorph' && previous?.some(effect => effect.spell === 'polymorph' &&
      'enemies' in effect && effect.enemies.includes(defense.exchange.enemyId))) return
    const remaining = previous?.filter(({ spell }) => spell !== command.spell)
    if (!remaining || remaining.length === previous?.length) return
    const focus = { ...state.focus }
    if (remaining.length) focus[command.hero] = remaining
    else delete focus[command.hero]
    const updated = syncEnchantedGear(syncForgedGear(syncLeagueSpells({ ...state, focus: Object.keys(focus).length ? focus : undefined })))
    return defense ? { ...updated, pending: { ...defense, exchange: { ...defense.exchange,
      encounter: updated.encounter, heroes: leagueBattleHeroes(updated) } } } : updated
  }
  if (command.kind === 'lay-hands') return healByTouch(state, command)
  if (command.kind === 'recall' || command.kind === 'page-master') return useSpellbook(state, command)
  if (command.kind === 'douse' || command.kind === 'antitoxin' || command.kind === 'recovery' || command.kind === 'catalyze'
    || command.kind === 'resourceful' || command.kind === 'gold-sink')
    return useInCombat(state, command)
  if (command.kind === 'hold-defense') return sacrificeHold(state, command.hero)
  if (command.kind === 'hold') return declareHold(state, command.hero, command.choice)
  if (command.kind === 'blink') return blinkHero(state, command.hero, command.point)
  if (command.kind === 'use-held-move') return useCarriedMove(state, command.hero)
  if (command.kind === 'unstick' || command.kind === 'move' || command.kind === 'rush' || command.kind === 'stand' || command.kind === 'skip-move') return heroMove(state, command)
  if (command.kind === 'end-turn') {
    return state.phase === 'heroes' && !pending ? beginEnemyTurn(state) : undefined
  }
  if (command.kind === 'withdraw') {
    const ready = leagueWithdrawal(state)
    if (!ready || 'blocked' in ready) return
    const { encounter } = state
    return beginEnemyTurn({ ...state,
      withdrawal: { exit: ready.exit.id, round: encounter.time.round, pursued: false },
      encounter: { ...encounter, tokens: ready.tokens, acted: { heroIds: ready.heroes, enemyIds: encounter.acted?.enemyIds ?? [] } } })
  }
  if (command.kind === 'counterspell') {
    if (pending?.kind !== 'defense') return
    const option = counterOptions(state, pending.exchange).find(o => o.hero === command.hero && o.request.source === command.source && o.request.tap === (command.tap ?? 0))
    const hero = state.heroes.find(h => h.id === command.hero)
    if (!hero || !option?.available) return
    const cast = beginLeagueSpellCast(state.encounter, hero, option.request, state.random, true, state.heroes, undefined, undefined,
      undefined, { valor: leagueVirtuoso(state.effects[hero.id], 'valor') })
    return cast && { ...state, pending: { kind: 'cast', cast, resume: pending.exchange } }
  }
  if (command.kind === 'weapon' || command.kind === 'cast') {
    if (command.kind === 'cast' && command.request.counter !== undefined) return
    const resume = pending?.kind === 'defense' && pending.exchange.reaction === command.hero && pending.exchange.held !== 'move'
      ? pending.exchange : undefined
    if (!resume && (pending || state.phase !== 'heroes')) return
    const carried = !resume && state.encounter.acted?.heroIds.includes(command.hero) && leagueCarriedHold(state, command.hero, 'action')
    const member = state.heroes.find(({ id }) => id === command.hero)
    if (!member) return
    const hero = leagueBattlePartyHero(state, member)
    if (command.kind === 'cast') {
      if (command.request.quickening && !canQuicken(state, hero.id)) return
      if (command.request.willing && command.request.spell === 'apoplex' && command.request.targets.some(target => protectedFromAffliction(state, target, 'berserk'))) return
      if (command.request.focus && !planLeagueFocus(state.focus, hero, command.request.spell)?.next) return
      const deaths = command.request.spell === 'life' ? leagueRecentDeaths(state, state.heroes) : undefined
      const petrified = isLeagueEnfleshEffect(command.request.spell, command.request.mode) ? leaguePetrifiedHeroes(state.effects, state.heroes) : undefined
      const wards = leagueBattleWards(state)
      const wardedAllies = state.heroes.filter(({ id }) => leagueWarded(wards, id, state.encounter)).map(({ id }) => id)
      const cast = beginLeagueSpellCast(state.encounter, hero, command.request, state.random, resume || carried && !command.request.quickening ? true : undefined,
        state.heroes, deaths, wardedAllies, petrified, {
          sight: perceptionFor(state, hero.id),
          valor: leagueVirtuoso(state.effects[hero.id], 'valor'), inspiration: leagueVirtuoso(state.effects[hero.id], 'inspiration'),
        })
      if (cast && command.request.spell === 'dispel') {
        const profile = leagueSpellResolutionProfile(cast)
        if (profile?.kind !== 'damage' || !dispelPlan(state, hero.id, command.request, profile.targets,
          profile.sheet.level + (command.request.effectSteps ?? 0)).length) return
      }
      if (cast && state.effects[hero.id]?.some(effect => effect.charmCaster)) {
        const profile = leagueSpellResolutionProfile(cast)
        if (profile?.kind === 'damage' && charmerInArea(state, hero.id, profile.targets)) return
      }
      return cast && { ...state, pending: { kind: 'cast', cast, resume } }
    }
    const second = state.secondWeapons?.[hero.id]
    if (command.request.weapon.startsWith('beast-') && (beastRecharge(state.effects[hero.id], command.request.weapon)
      || state.effects[hero.id]?.length >= gmLimits.counters && beastAction(state.encounter, hero, command.request.weapon)?.recharge)) return
    if (second && (second === feralAction ? !command.request.weapon.startsWith('beast-')
      : second !== command.request.weapon || !leagueEquippedWeapons(hero).includes(second))) return
    const combo = state.beastCombos?.[hero.id]
    if (combo && formAttacks(state.encounter, hero).find(a => a.id === combo.source)?.steps?.[combo.index] !== command.request.weapon) return
    const object = command.request.ice || command.request.door || command.request.web
    if (command.request.mark && (object || !leagueFeature(hero, 'hunters-mark'))) return
    const raging = command.request.rage && !object ? startLeagueRage(hero) : undefined
    if (command.request.rage && !raging) return
    const foe = !object && linkedToken(state.encounter, { type: 'creature', id: command.request.target })
    const attack = beginLeagueWeaponAttack(state.encounter, raging || hero, command.request, state.random, resume || carried || second ? true : undefined,
      state.sneakUsed?.includes(hero.id) ? true : undefined, {
        flanked: !!foe && gmAttackFlank(state.encounter, leagueBattleHeroes(state),
          linkedToken(state.encounter, { type: 'hero', id: hero.id }), foe).length > 0,
        sight: perceptionFor(state, hero.id),
        steady: state.focus?.[hero.id]?.some(f => f.spell === steadyAim),
        marked: !object && (command.request.mark === true || state.hunterMarks?.[hero.id] === command.request.target),
        valor: leagueVirtuoso(state.effects[hero.id], 'valor'),
        ungarmax: activeUngarmax(state, hero.id),
        comboBonus: object ? undefined : comboBonus(state.encounter, hero.id, combo, command.request.target, command.request.weapon),
      })
    return attack && { ...state, pending: { kind: 'weapon', attack, resume } }
  }
  if (pending?.kind === 'weapon') {
    const { attack, resume } = pending
    if (command.kind === 'weapon-cancel') {
      return attack.check ? undefined : { ...state, pending: resume && { kind: 'defense', exchange: resume } }
    }
    if (command.kind === 'weapon-apply') {
      const applied = applyLeagueWeaponAttack(attack, doomActive(state, attack.hero.id),
        lethalPrecision(state, attack.request.target, attack.request.mark ? attack.hero.id : undefined))
      return applied && finishHeroAction(state, applied, resume)
    }
    const next = command.kind === 'weapon-roll' ? rollLeagueWeaponCheck(attack, command.choice)
      : command.kind === 'weapon-accept' ? acceptLeagueWeaponCheck(attack, command.benefit)
      : command.kind === 'weapon-reroll-damage' ? rerollLeagueWeaponDamage(attack, command.group, command.die, command.face) : undefined
    if (!next) return
    const held = state.heldDefense?.[attack.hero.id]
    const updated = next.damage && held?.includes(attack.request.weapon)
      ? withHeldDefense(state, attack.hero.id, held.filter(weapon => weapon !== attack.request.weapon)) : state
    return { ...updated, pending: { ...pending, attack: next } }
  }
  if (pending?.kind === 'cast') {
    const { cast, resume } = pending
    if (pending.warding) return isWardCommand(command) ? resolveCastWard(state, pending, command) : undefined
    if (command.kind === 'cast-cancel') {
      return cast.check || cast.damage ? undefined : { ...state, pending: resume && { kind: 'defense', exchange: resume } }
    }
    if (command.kind === 'cast-apply') {
      const { hex } = command
      if (hex !== undefined && !hexChoicesForCast(state, cast).includes(hex)) return
      const warding = nextLeagueCastWard(cast, leagueBattleWards(state), [])
      if (warding) return { ...state, pending: { ...pending, warding, hex } }
      const result = applyLeagueSpellCast(cast, [], state)
      const applied = result && hex !== undefined ? bindHex(result, hex, state.awayHexes) : result
      return applied && finishHeroAction(state, applied, resume)
    }
    const next = command.kind === 'cast-roll' ? rollLeagueSpellCheck(cast, command.choice)
      : command.kind === 'cast-accept' ? acceptLeagueSpellCheck(cast, command.benefit)
      : command.kind === 'cast-reroll-damage' ? rerollLeagueSpellDamage(cast, command.group, command.die, command.face) : undefined
    return next && { ...state, pending: { ...pending, cast: next } }
  }
  if (pending?.kind !== 'defense') return
  const { exchange } = pending
  const defending = exchange.queue[0]?.target
  const defender = defending?.type === 'hero' ? state.heroes.find(({ id }) => id === defending.id) : undefined
  const wards = leagueWardOptions(leagueBattleWards(state), state.heroes, defender?.id, state.encounter)
  if (exchange.ward && !isWardCommand(command)) return
  let wardResponse: EnemyExchange | undefined
  if (isWardCommand(command)) {
    if (!exchange.ward || exchange.queue[0]?.key !== command.key) return
    if (command.kind === 'ward-decline' && exchange.ward === true) {
      wardResponse = applyLeagueEnemyStrike({ ...exchange, ward: undefined }, command.key)
    } else if (command.kind === 'ward-roll') {
      const option = wards.find(({ hero }) => hero.id === command.caster)
      const rolled = option && rollLeagueWardCheck(exchange.ward, exchange.random, option, command.mana, command.choice)
      if (rolled) state = { ...state, heroes: state.heroes.map(hero => hero.id === rolled.hero.id ? rolled.hero : hero) }
      wardResponse = rolled && { ...exchange, random: rolled.random, ward: rolled.ward, heroes: updateExchangeWardHero(exchange, rolled.hero) }
    } else if (command.kind === 'ward-confirm' && exchange.ward !== true) {
      const caster = exchange.ward.caster
      const option = wards.find(({ hero }) => hero.id === caster)
      const confirmed = option && confirmLeagueWardCheck(exchange.ward, exchange.random, option, command.takeLuck)
      if (confirmed) state = { ...state, heroes: state.heroes.map(hero => hero.id === caster ? confirmed.hero : hero) }
      wardResponse = confirmed && applyLeagueEnemyStrike({ ...exchange, random: confirmed.random, ward: undefined,
        heroes: updateExchangeWardHero(exchange, confirmed.hero), incoming: { ...exchange.incoming, ward: confirmed.reduction },
        ...(confirmed.mark && { checkMarks: [...new Set([...exchange.checkMarks ?? [], confirmed.mark])] }),
      }, command.key)
    }
  }
  const held = defender && state.heldDefense?.[defender.id]
  const next = command.kind === 'save-roll' ? rollLeagueEnemySave(exchange, command.key, command.choice, defender, command.weapon, held, !!defender && leagueBlessed(state, defender.id))
    : command.kind === 'save-select' ? selectLeagueEnemySave(exchange, command.key, command.save)
    : command.kind === 'save-accept' ? acceptLeagueEnemySave(exchange, command.key, command.benefit, defender, held)
    : command.kind === 'save-apply' ? applyLeagueEnemyStrike(exchange, command.key, wards.some(({ mana }) => mana > 0),
      state.actedBeforeRound, state.missedFirstTurn)
    : command.kind === 'decline-reaction' && exchange.reaction === command.hero ? declineLeagueEnemyReaction(exchange, command.hero) : wardResponse
  if (!next) return
  // Exchange actors carry HP, Mana and Luck. Study batches live only on the party copy.
  if (command.kind === 'save-roll' && command.choice === 'study') {
    const paid = defender && spendLeagueStudy(defender)
    if (!paid) return
    state = { ...state, heroes: state.heroes.map(hero => hero.id === paid.id ? paid : hero) }
  }
  const source = state.encounter.enemies.find(({ id }) => id === exchange.enemyId)
  const group = source?.group ?? ''
  const damagedGroups = source && next.last !== exchange.last && (next.last?.receipt.confirmedDamage ?? 0) > 0
    && state.damagedGroups && !state.damagedGroups.includes(group) ? [...state.damagedGroups, group] : state.damagedGroups
  const marks = next.last !== exchange.last ? next.last?.checkMarks : undefined
  const checkMarks = marks?.length ? [...new Set([...state.checkMarks ?? [], ...marks])] : state.checkMarks
  if (command.kind === 'decline-reaction') state = withSecondWeapon(state, command.hero)
  // A successful Guard rolls all equipped Defense weapons. A missed check rolls none.
  if (command.kind === 'save-accept' && defender && held && next.incoming?.guard) state = withHeldDefense(state, defender.id, [])
  return recordExchange({ ...state, damagedGroups, checkMarks }, next, next.last !== exchange.last ? next.last?.receipt : undefined)
}
