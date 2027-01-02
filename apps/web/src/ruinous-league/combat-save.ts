import { validHandsLog } from './lay-hands'
import { tarContest } from './tar'
import { flaskItem, flaskSource, physicalSource, weaponFlask } from './alchemy-flask'
import { validGuise } from './spell-morph'
import { soundSpell, voiceSpell } from './spell-speech'
import { spellById } from '@vagabond/domain/abilities'
import { counterOptions } from './spell-counter'
import type { EnemyExchange } from './enemy-defense'
import { dispelPlan } from './spell-dispel'
import { beastRecharge, isBeastArea } from './beast-area'
import { gmDruidProfile } from '@vagabond/domain/gm-druid'
import { comboBonus, feralAction, formAttacks, type BeastCombo } from './spell-form'
import { hexLimit } from '@vagabond/domain/hex'
import { activeHexSpells, canHex, validHexSpell, type HexSpell } from './hero-hex'
import { leagueBlessed } from './spell-bless'
import { leagueSpellResolutionProfile, leagueBeastProfile, leagueBreathProfile, type LeagueSpellCast } from './hero-spell'
import { sproutContest, isSpellField, isHazardousGround } from './spell-field'
import { isGlow } from './spell-radiance'
import { launching } from './spell-kinesis'
import { castBeing, summonsBeing, syncSummons } from './spell-summon'
import { syncForgedGear } from './spell-forge'
import { syncEnchantedGear, gearSpell, validPieces } from './spell-items'
import { earthPoint, validEarth } from './spell-earth'
import { validTempo, validLift } from './spell-tempo'
import { usesHitDice } from './spell-hd'
import { leagueEquippedWeapons } from './hero-attack'
import { skillIds } from '@vagabond/domain/choices'
import { virtuosoBenefits } from '@vagabond/domain/sheet-tracking'
import { deriveCharacter } from '@vagabond/domain/character'
import { itemById, metalById } from '@vagabond/domain/gear'
import { spellConcentrationLimit } from '@vagabond/domain/concentration'
import { feetPerSquare } from '@vagabond/domain/distance'
import { gmCreatureActions } from '@vagabond/domain/gm-action-range'
import { gmMapSemantic } from '@vagabond/domain/gm-map-semantics'
import { gmTokenSide } from '@vagabond/domain/gm-size'
import { gmLimits, isGmEncounter, isGmHero, isGmResolutionDraft, isGmResolutionReceipt, isGmTimedEffects, linkedToken } from '@vagabond/domain/gm-table'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { quickDiceCountLimit, quickDiceExplosionLimit, quickDiceFaces } from '@vagabond/domain/quick-roll'
import type { QuickDiceFace } from '@vagabond/domain/quick-roll'
import { travelDetails, type PortalCheck } from './spell-portal'
import { canQuicken, leagueBattleHeroes, canResumeLeagueEnemyTurn, parleyProfile, controlPayment, type LeagueBattle } from './combat-round'
import { validRecoveredCopies } from './recovered-gear'
import type { Purchase } from '@vagabond/domain/choices'
import { validExpeditionStock } from './expedition-stock'
import { activeUngarmax, conditionFocus, sustainedDamage, isAffliction } from './spell-affliction'
import { leagueEscapeProfile, stickyProfile } from './combat-restraints'
import { displacedTarget } from './displacement'
import { displacedCast } from './hero-spell'
import { isLeagueEnfleshEffect, isLeagueSupportSpell } from './spell-restoration'
import { leaguePetrifiedHeroes } from './combat-hero'
import { leagueHeroInAntimagic } from './enemy-antimagic'
import { isControl } from './control-dose'
import { controlProfile, syncControl, type ControlSave } from './potion-control'
import { isSight, perceptionFor, validLinks } from './hero-senses'
import { steadyAim, protectedFromAffliction, activeLeagueWards, hostileUpkeep, leagueWardUpkeep, planLeagueFocus, supportsLeagueFocus } from './spell-focus'
import type { LeagueFocus } from './spell-focus'
import { leagueRecentDeaths } from './life-window'
import type { RecoveryReceipt } from './recovery-potions'
import { leagueRustTouch, leagueSaveChoices, leagueSpiderBite } from './enemy-procedures'
import type { PartyHero } from './party-save'
import { isAreaDelivery } from './spell-area'
import { spellForCalculator } from '@vagabond/domain/spell-calculator'
import { leagueWarded } from './spell-ward'
import type { LeagueWard } from './spell-ward'
import { isLeagueMissile, combinesLeagueFreezeDamage, leagueCastDamagesIce, leagueSpellProfile, supportsLeagueSpellMode } from './hero-spell'
import type { CastRequest } from './hero-spell'
import { isLeagueWaterOperation } from './spell-water'
import { leagueDoorProfile } from './doors'
import { isLeaguePushSpell } from './spell-push'

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const integer = (value: unknown, min: number, max = Number.MAX_SAFE_INTEGER): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max
const optional = (value: unknown, check: (item: unknown) => boolean) => value === undefined || check(value)
const sides = (value: unknown): value is QuickDiceFace => quickDiceFaces.some((face) => face === value && face !== 66)
const bool = (value: unknown) => typeof value === 'boolean'
const outcome = (value: unknown) => value === 'pass' || value === 'fail' || value === 'critical'
const seed = (value: unknown) => integer(value, 1, 0xffff_ffff)
const combatMark = (value: unknown) => value === 'failed' || value === 'hindered'
const combatMarks = (value: unknown) => Array.isArray(value) && value.length <= 2 && new Set(value).size === value.length
  && value.every(combatMark)
const holdKind = (value: unknown) => value === 'action' || value === 'move'

function damageModifiers(value: unknown) {
  return record(value) && integer(value.fixed, Number.MIN_SAFE_INTEGER) && integer(value.perDie, Number.MIN_SAFE_INTEGER)
    && optional(value.armorIgnored, (amount) => integer(amount, 0))
}

function dicePool(value: unknown) {
  return Array.isArray(value) && value.length > 0 && value.length <= quickDiceFaces.length && value.every((group: unknown) =>
    record(group) && sides(group.sides) && integer(group.count, 0, quickDiceCountLimit)
    && optional(group.damage, damageModifiers) && optional(group.explosion, (rule) => record(rule)
      && integer(rule.from, 1, group.sides as number) && integer(rule.to, rule.from, group.sides as number)
      && optional(rule.also, (face) => integer(face, 1, group.sides as number))))
}

function roll(value: unknown) {
  return record(value) && bool(value.capped) && Array.isArray(value.groups) && value.groups.length > 0
    && value.groups.length <= quickDiceFaces.length && value.groups.every((group: unknown) => {
      if (!record(group) || !sides(group.sides) || !Array.isArray(group.dice) || group.dice.length > quickDiceCountLimit) return false
      const { sides: max } = group
      return group.dice.every((chain: unknown) => Array.isArray(chain) && chain.length > 0 && chain.length <= quickDiceExplosionLimit + 1
        && chain.every((face: unknown) => integer(face, 1, max))) && optional(group.damage, damageModifiers)
        && optional(group.edge, (edge) => max === 20 && record(edge) && (edge.kind === 'favor' || edge.kind === 'hinder')
          && Array.isArray(edge.faces) && edge.faces.length === (group.dice as unknown[]).length
          && edge.faces.every((face: unknown) => integer(face, 1, 6)))
    })
}

export function checkRoll(value: unknown) {
  if (!roll(value) || !record(value) || !Array.isArray(value.groups) || value.groups.length !== 1) return false
  const [group] = value.groups
  return group.sides === 20 && group.dice.length === 1 && group.dice[0].length === 1
}

function wardReduction(value: unknown) {
  if (!roll(value) || !record(value) || !Array.isArray(value.groups) || value.groups.length !== 1) return false
  const [group] = value.groups
  return group.sides === 6 && group.dice.length > 0 && group.dice.every((chain: unknown[]) => chain.length === 1)
    && group.edge === undefined && group.damage === undefined
}

function revivalRoll(value: unknown) {
  if (!roll(value) || !record(value) || !Array.isArray(value.groups) || value.groups.length !== 1) return false
  const [group] = value.groups
  return group.sides === 6 && group.dice.length > 0 && group.dice.length <= 18
    && group.damage?.healing === true && group.damage.fixed === 0 && group.damage.perDie === 0
}

export function isLeagueRecovery(value: unknown): value is RecoveryReceipt {
  return record(value) && optional(value.inTown, flag => flag === true) && integer(value.hero, 1) && integer(value.restored, 0) && integer(value.penalty, 0)
    && typeof value.item === 'string' && (value.resource === 'hp' && /^potion-(?:healing|regeneration)-(?:i|ii|iii)$/.test(value.item)
      || value.resource === 'mana' && /^potion-mana-(?:i|ii|iii)$/.test(value.item)) && roll(value.roll)
}

function strikeDice(value: unknown) {
  return record(value) && optional(value.guard, roll) && optional(value.damage, roll) && optional(value.weakness, roll)
    && optional(value.ward, roll) && optional(value.venom, roll)
}

const strikeKey = (value: unknown) => typeof value === 'string' && value.length > 0 && value.length <= 160

function comboState(value: unknown) {
  if (!record(value) || !strikeKey(value.first) || !strikeKey(value.second) || value.first === value.second
    || !optional(value.firstHit, (hit) => hit === true) || !record(value.followUp)) return false
  const { followUp } = value
  if (followUp.restrain !== undefined) return followUp.restrain === true && followUp.key === undefined
    && followUp.triggered === undefined && followUp.dice === undefined
  if (followUp.key === undefined) return followUp.triggered === undefined && dicePool(followUp.dice)
  return strikeKey(followUp.key) && followUp.key !== value.first && followUp.key !== value.second && followUp.dice === undefined
    && optional(followUp.triggered, (triggered) => triggered === true && value.firstHit === true)
}

const corrosionLog = (value: unknown) => Array.isArray(value) && value.length > 0 && value.length <= gmLimits.counters
  && value.every((roll) => record(roll) && typeof roll.item === 'string' && itemById.has(roll.item)
    && integer(roll.face, 1, 6) && roll.broken === (roll.face === 1))

function exchangeLog(value: unknown) {
  return record(value) && isGmResolutionReceipt(value.receipt) && strikeDice(value) && optional(value.potionReduction, n => integer(n, 1)) && optional(value.checkMarks, combatMarks)
    && (value.fatigue === undefined ? value.fatigueRoll === undefined : integer(value.fatigue, 0, 5)
      && (value.fatigue === 1 && value.fatigueRoll === undefined || roll(value.fatigueRoll)))
    && optional(value.corrosion, corrosionLog)
    && optional(value.petrified, (flag) => flag === true && record(value.receipt) && value.receipt.confirmedCondition === 'incapacitated')
}

const thrownWeapon = (value: unknown) => record(value) && integer(value.x, 0, gmLimits.maxGrid - 1)
  && integer(value.y, 0, gmLimits.maxGrid - 1) && optional(value.shed, flag => flag === true) && validExpeditionStock([value.item]) && record(value.item) && value.item.quantity === 1
  && (value.preserved === undefined || value.shed === true && validRecoveredCopies([value.preserved], [value.item as Purchase]))

const validDamageSummary = (value: unknown) => record(value) && integer(value.rolled, Number.MIN_SAFE_INTEGER)
  && optional(value.scaled, n => integer(n, Number.MIN_SAFE_INTEGER))
  && optional(value.precision, n => integer(n, 1))
  && integer(value.armor, Number.MIN_SAFE_INTEGER) && integer(value.dealt, 0) && optional(value.fixed, flag => flag === true)
  && optional(value.blocked, flag => flag === true)

// Early Eureka saves updated the sheet counter without dating the new die.
export function savedEurekaHero(battle: unknown) {
  const attack = record(battle) && battle.lastAttack
  if (record(attack) && attackLog(attack) && attack.eureka && record(attack.strike) && attack.strike.hit && attack.dice)
    return attack.strike.hero
}

function attackLog(value: unknown) {
  return record(value) && integer(value.hpLost, 0) && bool(value.defeated)
    && optional(value.dice, dice => record(value.strike) && record(dice) && checkRoll(dice.check)
      && Number.isSafeInteger(dice.difficulty) && optional(dice.displacement, face => integer(face, 1, 4))
      && optional(dice.damage, roll) && optional(dice.critical, flag => flag === true))
    && optional(value.brokeCharm, flag => flag === true && integer(value.hpLost, 1))
    && optional(value.woke, flag => flag === true && !value.defeated && integer(value.hpLost, 1)) && optional(value.mark, combatMark)
    && optional(value.damageSummary, validDamageSummary)
    && optional(value.ice, (ice) => ice === true && integer(value.hpLost, 0, 4))
    && optional(value.door, (door) => door === true && value.ice === undefined && integer(value.hpLost, 0, 1000))
    && optional(value.web, (web) => web === true && value.ice === undefined && value.door === undefined && integer(value.hpLost, 0, 4))
    && optional(value.strike, (strike) => record(strike) && integer(strike.hero, 1) && integer(strike.target, 1)
      && optional(strike.source, source => physicalSource(source) || typeof value.flask === 'string' && flaskItem(value.flask) && source === flaskSource(value.flask))
      && bool(strike.hit) && bool(strike.immune) && !value.ice && !value.door && !value.web)
    && optional(value.sneak, (dice) => integer(dice, 1, 4) && !value.ice && !value.door && !value.web)
    && optional(value.thrown, thrownWeapon)
    && optional(value.imbue, (entry) => record(entry) && typeof entry.spell === 'string' && integer(entry.mana, 0) && bool(entry.passed))
    && optional(value.flanked, (flag) => flag === true && !value.ice && !value.door && !value.web)
    && optional(value.beast, entry => record(entry) && record(value.strike) && value.strike.hit === true
      && optional(entry.pulled, feet => typeof feet === 'number' && feet > 0 && feet <= 30)
      && optional(entry.healed, hp => integer(hp, 1, Number(value.hpLost)))
      && optional(entry.status, s => s === 'restrained' || s === 'blinded' || s === 'paralyzed')
      && optional(entry.immune, flag => flag === true))
    && optional(value.flask, item => typeof item === 'string' && flaskItem(item) && value.thrown === undefined)
    && optional(value.blast, hits => (value.flask === 'levin-shell' || value.flask === 'thunderstone') &&
      record(value.strike) && value.strike.hit === true && Array.isArray(hits) && hits.length <= gmLimits.tokens &&
      hits.every(hit => record(hit) && (hit.kind === 'hero' || hit.kind === 'enemy') && integer(hit.target, 1)
        && integer(hit.hpLost, 0) && optional(hit.precision, n => hit.kind === 'enemy' && integer(n, 1)) && optional(hit.split, flag => flag === true && hit.kind === 'enemy')
        && optional(hit.status, s => s === 'dazed' && value.flask === 'levin-shell' || s === 'deafened' && value.flask === 'thunderstone')))
    && optional(value.bound, flag => flag === true && value.flask === 'tanglefoot-bag' && record(value.strike) && value.strike.hit === true)
    && optional(value.eureka, flag => flag === true)
    && optional(value.haymaker, (flag) => flag === true && !value.defeated && !value.ice && !value.door && !value.web)
    && optional(value.split, (id) => integer(id, 1) && value.defeated === false && !value.ice && !value.door && !value.web)
    && optional(value.corrosion, corrosionLog)
}

const validDisguises = (entries: unknown) => Array.isArray(entries) && entries.length > 0 && entries.length <= gmLimits.tokens &&
  entries.every(e => record(e) && integer(e.target, 1) && (e.kind === 'hero' || e.kind === 'enemy') && validGuise([e.profile]))

function castLog(value: unknown, board: GmEncounter) {
  return record(value) && integer(value.mana, 0) && integer(value.hp, 0) && integer(value.refund, 0, value.mana)
    && optional(value.quickening, flag => flag === true && !value.breath && !value.beastArea && !value.counter)
    && optional(value.hex, id => integer(id, 1))
    && optional(value.beastArea, id => isBeastArea(id) && !value.mana && !value.hp && !value.antimagic && !value.breath)
    && optional(value.breath, breath => record(breath) && (breath.cost === 'action' || breath.cost === 'move')
      && (breath.save === 'will' || breath.save === 'fortitude') && !value.mana && !value.hp && !value.antimagic)
    && optional(value.antimagic, (flag) => flag === true && value.mark === 'failed')
    && optional(value.enemyBeast, id => Array.isArray(value.enemyForms) && typeof id === 'string' && !!gmDruidProfile({ profileId: id, variant: 0 }))
    && optional(value.enemyForms, ids => Array.isArray(ids) && ids.length > 0 && ids.length <= 20
      && new Set(ids).size === ids.length && ids.every(id => integer(id, 1)))
    && optional(value.forms, ids => Array.isArray(ids) && ids.length > 0 && ids.length <= 20
      && new Set(ids).size === ids.length && ids.every(id => integer(id, 1)))
    && optional(value.summons, s => record(s) && summonsBeing(s.spell) && Array.isArray(s.ids)
      && s.ids.length > 0 && s.ids.length <= 22 && s.ids.every(id => integer(id, 1)) && new Set(s.ids).size === s.ids.length)
    && optional(value.concentrated, (flag) => flag === true && (Array.isArray(value.enemyForms) || Array.isArray(value.forms) || record(value.water) && value.water.operation === 'freeze'
      || record(value.glow) || record(value.cloud) && !value.cloud.hour
      || record(value.summons) || record(value.rust) || record(value.earth) || record(value.gear) && (value.gear.spell === 'enchant' || value.gear.spell === 'forge')
      || validDisguises(value.disguises)
      || Array.isArray(value.shrunk) && value.shrunk.length > 0 && !value.shrinkCountdown
      || Array.isArray(value.speakers) && value.speakers.length > 0
      || Array.isArray(value.doomed) && value.doomed.length > 0
      || record(value.tempo) && Array.isArray(value.tempo.recipients) && value.tempo.recipients.length > 0
      || Array.isArray(value.damage) && value.damage.some(hit => record(hit) && hit.drained !== undefined)
      || Array.isArray(value.slowed) && value.slowed.length > 0 || Array.isArray(value.guided) && value.guided.length > 0
      || Array.isArray(value.conditions) && value.conditions.some(entry => record(entry) && (entry.condition === 'burning' && entry.frostburn === true || entry.condition === 'paralyzed' || entry.condition === 'dazed' || entry.condition === 'berserk' || entry.condition === 'blinded' || entry.condition === 'charmed' || entry.condition === 'frightened' || entry.condition === 'confused'))))
    && optional(value.continual, flag => flag === true && !value.concentrated && (validDisguises(value.disguises) || soundSpell(value.voice) && Array.isArray(value.speakers) || Array.isArray(value.conditions)
      && value.conditions.some(entry => record(entry) && (entry.condition === 'berserk' || entry.condition === 'blinded' || entry.condition === 'charmed' || entry.condition === 'frightened' || entry.condition === 'confused'))))
    && optional(value.asleep, ids => Array.isArray(ids) && ids.length <= 20 && new Set(ids).size === ids.length
      && ids.every(id => integer(id, 1)))
    && (value.guided === undefined ? value.guideRounds === undefined : Array.isArray(value.guided)
      && value.guided.length <= gmLimits.tokens && value.guided.every(id => integer(id, 1))
      && (value.guideRounds === 1 || value.guideRounds === 6))
    && optional(value.focusMana, (mana) => integer(mana, 1, value.mana as number))
    && optional(value.mark, combatMark)
    && Array.isArray(value.damage) && value.damage.length <= 200
    && optional(value.damageSummary, entries => Array.isArray(entries) && Array.isArray(value.damage)
      && entries.length === value.damage.length && entries.every(validDamageSummary))
    && value.damage.every((hit: unknown) => record(hit) && integer(hit.target, 1) && integer(hit.hpLost, 0)
      && optional(hit.immune, (flag) => flag === true && hit.hpLost === 0)
      && (hit.drained === undefined ? hit.aged === undefined : integer(hit.drained, 0, Math.floor(Number(hit.hpLost) / 2))
        && (hit.hpLost === 0 ? hit.aged === undefined : integer(hit.aged, Number(hit.hpLost) + 1, Number(hit.hpLost) + 6)))
      && optional(hit.brokeCharm, flag => flag === true && integer(hit.hpLost, 1))
      && optional(hit.woke, flag => flag === true && !hit.defeated && hit.kind === undefined && integer(hit.hpLost, 1))
      && optional(hit.defeated, flag => flag === true && hit.kind === undefined && integer(hit.hpLost, 1))
      && optional(hit.kind, (kind) => kind === 'hero'))
    && optional(value.splits, (splits) => Array.isArray(splits) && splits.length > 0 && new Set(splits).size === splits.length
      && Array.isArray(value.damage) && splits.every((id) => integer(id, 1)
        && (value.damage as unknown[]).some((hit) => record(hit) && hit.target === id && hit.kind === undefined)))
    && optional(value.iceDamage, (hits) => Array.isArray(hits) && hits.length <= gmLimits.tokens
      && hits.every((hit) => record(hit) && integer(hit.target, 1) && integer(hit.hpLost, 1, 4) && bool(hit.broken)))
    && optional(value.pushed, (pushed) => Array.isArray(pushed) && pushed.length <= 200
      && pushed.every((item) => record(item) && integer(item.target, 1) && (item.kind === 'hero' || item.kind === 'enemy')
        && typeof item.feet === 'number' && Number.isFinite(item.feet) && item.feet > 0 && item.feet <= 95
        && record(item.to) && integer(item.to.x, 0) && integer(item.to.y, 0)))
    && optional(value.water, (water) => record(water) && (water.operation === 'fill' || water.operation === 'drain' || water.operation === 'freeze')
      && integer(water.cells, 1, gmLimits.maxGrid ** 2) && optional(water.temporary, (temporary) => temporary === true && water.operation === 'fill'))
    && optional(value.restored, (hits) => Array.isArray(hits) && hits.length <= 200
      && hits.every((hit: unknown) => record(hit) && integer(hit.target, 1) && integer(hit.hp, 0)))
    && optional(value.blessed, ids => Array.isArray(ids) && ids.length > 0 && ids.length <= gmLimits.tokens
      && new Set(ids).size === ids.length && ids.every(id => integer(id, 1)))
    && optional(value.blink, ids => Array.isArray(ids) && ids.length > 0 && ids.length <= gmLimits.tokens
      && new Set(ids).size === ids.length && ids.every(id => integer(id, 1)))
    && optional(value.faded, (ids) => Array.isArray(ids) && ids.length > 0 && ids.length <= 200
      && new Set(ids).size === ids.length && ids.every((id) => integer(id, 1)))
    && optional(value.depetrified, (ids) => Array.isArray(ids) && ids.length > 0 && ids.length <= 200
      && new Set(ids).size === ids.length && ids.every((id) => integer(id, 1)))
    && optional(value.glow, glow => record(glow) && isGlow(glow.spell) && Array.isArray(glow.recipients)
      && glow.recipients.length > 0 && glow.recipients.length <= gmLimits.tokens && glow.recipients.every(item => record(item)
        && integer(item.target, 1) && (item.kind === 'hero' || item.kind === 'enemy')))
    && optional(value.tempo, effect => record(effect) && (effect.levitate === true ? validLift(effect.feet) : effect.levitate === undefined && validTempo(effect.feet)) && Array.isArray(effect.recipients)
      && effect.recipients.length <= gmLimits.tokens && effect.recipients.every(item => record(item)
        && integer(item.target, 1) && (item.kind === 'hero' || item.kind === 'enemy')))
    && optional(value.dispersed, flag => flag === true)
    && optional(value.cloud, cloud => record(cloud) && isSpellField(cloud.spell) && integer(cloud.zone, 1)
      && optional(cloud.critical, flag => flag === true && isHazardousGround(cloud.spell))
      && integer(cloud.cells, 1, gmLimits.maxGrid ** 2) && optional(cloud.hour, flag => cloud.spell === 'gas' && flag === true))
    && optional(value.rust, r => record(r) && [r.targets, r.enemies, r.objects].every(ids => Array.isArray(ids)
      && ids.every(id => integer(id, 1))) && optional(r.rolls, rolls => Array.isArray(rolls) && rolls.every(d =>
        record(d) && integer(d.face, 1, 6) && typeof d.item === 'string' && itemById.has(d.item)
          && (integer(d.enemy, 1) || integer(d.object, 1) || integer(d.hero, 1) && integer(d.copy, 1)))))
    && optional(value.gear, g => record(g) && integer(g.owner, 1) && typeof g.spell === 'string' && !!gearSpell(g.spell, 'effect')
      && optional(g.floor, p => g.spell === 'forge' && earthPoint(p, board))
      && optional(g.powers, powers => g.spell === 'enchant' && Array.isArray(powers) && powers.length <= 18
        && powers.every(p => record(p) && typeof p.id === 'string' && integer(p.value, 1)))
      && (g.spell === 'junk' ? integer(g.silver, 1, 91) : g.silver === undefined)
      && Array.isArray(g.items) && Array.isArray(g.copies) && Array.isArray(g.metals)
      && (g.spell === 'animate' ? Array.isArray(g.animated) && g.animated.length === g.items.length
        && g.animated.every(id => integer(id, 1)) && new Set(g.animated).size === g.animated.length : g.animated === undefined)
      && g.copies.length === g.items.length && g.metals.length === g.items.length
      && g.copies.every(n => integer(n, g.spell === 'mend' || !!g.floor ? 0 : 1))
      && g.metals.every(id => typeof id === 'string' && (!id || metalById.has(id)))
      && g.items.length > 0 && g.items.length <= 19 && g.items.every(id => typeof id === 'string' && itemById.has(id)))
    && optional(value.launch, l => record(l) && integer(l.target, 1) && earthPoint(l.to, board)
      && optional(l.struck, id => integer(id, 1)) && optional(l.damage, n => integer(n, 0)))
    && optional(value.earth, e => record(e) && validEarth(e, board) && Array.isArray(e.cells)
      && e.cells.length > 0 && e.cells.length <= board.rows * board.columns && e.cells.every(p => earthPoint(p, board)))
    && optional(value.disguises, validDisguises)
    && optional(value.shrinkCountdown, flag => flag === true && Array.isArray(value.shrunk))
    && optional(value.shrunk, entries => Array.isArray(entries) && entries.length <= gmLimits.tokens
      && entries.every(item => record(item) && integer(item.target, 1) && (item.kind === 'hero' || item.kind === 'enemy')))
    && optional(value.counter, c => record(c) && integer(c.enemy, 1) && typeof c.stopped === 'boolean')
    && optional(value.dispelled, list => Array.isArray(list) && list.length > 0 && list.every(v =>
      typeof v === 'string' && (v === 'petrification' || spellById.has(v))))
    && optional(value.ashes, entries => Array.isArray(entries) && entries.length > 0 && entries.length <= gmLimits.enemies
      && entries.every(e => record(e) && integer(e.enemy, 1) && typeof e.item === 'string' && !!itemById.get(e.item)?.weapon
        && !itemById.get(e.item)?.relic && itemById.get(e.item)?.metal !== true))
    && optional(value.voice, voice => voiceSpell(voice) && Array.isArray(value.speakers))
    && optional(value.speakers, ids => Array.isArray(ids) && ids.length > 0 && ids.length <= gmLimits.enemies
      && ids.every(id => integer(id, 1)) && new Set(ids).size === ids.length)
    && optional(value.doomed, entries => Array.isArray(entries) && entries.length <= gmLimits.tokens
      && entries.every(item => record(item) && integer(item.target, 1) && (item.kind === 'hero' || item.kind === 'enemy')))
    && optional(value.slowed, (slowed) => Array.isArray(slowed) && slowed.length <= 200
      && slowed.every((item) => record(item) && integer(item.target, 1) && (item.kind === 'hero' || item.kind === 'enemy')))
    && optional(value.conditions, (conditions) => Array.isArray(conditions) && conditions.length <= 200
      && conditions.every((condition) => record(condition) && integer(condition.target, 1)
        && (condition.kind === 'hero' || condition.kind === 'enemy')
        && (condition.condition === 'burning' ? (condition.die === 4 || condition.die === 6) && optional(condition.frostburn, flag => flag === true)
          : (condition.condition === 'vulnerable' || condition.condition === 'berserk' || condition.condition === 'dazed' || condition.condition === 'blinded' || condition.condition === 'charmed' || condition.condition === 'frightened' || condition.condition === 'confused' || condition.condition === 'paralyzed' || condition.condition === 'unconscious'
            && condition.kind === 'enemy' && Array.isArray(value.asleep) && value.asleep.includes(condition.target)) && condition.die === undefined)))
    && optional(value.wards, (wards) => Array.isArray(wards) && wards.length <= 200
      && new Set(wards.map((item) => record(item) && item.target)).size === wards.length
      && wards.every((item) => record(item) && integer(item.target, 1) && wardReduction(item.reduction)))
    && optional(value.revived, (ids) => Array.isArray(ids) && ids.length <= 200 && new Set(ids).size === ids.length
      && ids.every((id) => integer(id, 1) && Array.isArray(value.restored) && value.restored.some((hit) => hit.target === id && hit.hp > 0)))
}

function sameParticipants(board: unknown, main: GmEncounter) {
  return isGmEncounter(board) && board.id === main.id && board.time.round === main.time.round && board.grid?.mode !== 'hex'
    && board.heroIds.length === main.heroIds.length && board.heroIds.every((id) => main.heroIds.includes(id))
}

function exchange(value: unknown, main: GmEncounter) {
  if (!record(value) || !sameParticipants(value.encounter, main) || !seed(value.random)
    || !integer(value.enemyId, 1) || !Array.isArray(value.queue) || value.queue.length > 30
    || !Array.isArray(value.heroes) || value.heroes.length !== main.heroIds.length) return false
  const enemy = main.enemies.find(({ id }) => id === value.enemyId)
  const actions = gmCreatureActions(enemy)
  const [strike] = value.queue
  const action = actions.find(({ id }) => id === strike?.action)
  const choices = action && !strike.outcome ? leagueSaveChoices(action) : []
  const heroIds = value.heroes.filter(isGmHero).map(({ id }) => id)
  const activeHero = (id: unknown) => heroIds.some((hero) => hero === id)
  const { offeredHolds } = value
  const { queue } = value
  return !!enemy && heroIds.length === main.heroIds.length && new Set(heroIds).size === heroIds.length && heroIds.every((id) => main.heroIds.includes(id))
    && value.queue.every((draft: unknown) => isGmResolutionDraft(draft) && actions.some(({ id }) => id === draft.action)
      && (draft.target?.type === 'hero' && activeHero(draft.target.id) || draft.target?.type === 'creature'
        && main.enemies.some(e => e.id === draft.target?.id && e.conjured && e.hp)))
    && new Set(value.queue.map(({ key }) => key)).size === value.queue.length
    && (value.queue.length > 0 || value.reaction !== undefined)
    && (leagueRustTouch(action) ? record(value.rustContact) && queue.length === 1 && strike.outcome === 'fail'
      && typeof value.rustContact.item === 'string' && itemById.has(value.rustContact.item)
      && typeof value.rustContact.key === 'string' && value.rustContact.key.length <= 160
      && (value.rustContact.key === value.rustContact.item || value.rustContact.key.startsWith(`${value.rustContact.item}@`))
      && integer(value.rustContact.copy, 1) : value.rustContact === undefined)
    && optional(value.blessing, face => !!value.roll && !value.guardWeapon && integer(face, 1, 4))
    && optional(value.roll, checkRoll) && optional(value.reaction, activeHero) && optional(value.earnedReaction, activeHero) && optional(value.last, exchangeLog)
    && (value.selectedSave === undefined ? !choices.length || value.roll === undefined
      : choices.some((save) => save === value.selectedSave) && (value.guardWeapon === undefined || value.selectedSave === 'reflex'))
    && optional(value.guardWeapon, (weapon) => typeof weapon === 'string' && weapon.length > 0 && weapon.length <= 160
      && !!value.roll && strike?.defense === 'save' && strike.outcome === undefined)
    && optional(value.incoming, (incoming) => strikeDice(incoming) && record(incoming)
      && (strike?.defense === 'guard' || value.ward !== undefined)
      && (incoming.venom === undefined || leagueSpiderBite(action) && strike.secondary === 'fail' && value.ward !== undefined))
    && optional(value.ward, (ward) => !!strike?.outcome && !value.roll && value.reaction === undefined
      && (ward === true || record(ward) && activeHero(ward.caster) && integer(ward.mana, 1, quickDiceCountLimit) && checkRoll(ward.check)))
    && optional(value.checkMarks, (marks) => !!strike?.outcome && combatMarks(marks))
    && optional(value.combo, comboState)
    && optional(value.area, (area) => record(area) && record(area.geometry)
      && isAreaDelivery(area.geometry.delivery) && integer(area.geometry.sizeFeet, 1,
        Math.max(200, Math.ceil(Math.hypot(main.columns - 1, main.rows - 1) * feetPerSquare)))
      && optional(area.geometry.lineWidthSteps, (width) => integer(width, 0, 30))
      && (area.geometry.delivery === 'aura' ? area.geometry.aim === undefined : record(area.geometry.aim)
        && integer(area.geometry.aim.x, 0, main.columns - 1) && integer(area.geometry.aim.y, 0, main.rows - 1))
      && actions.some(({ id, range }) => id === area.action && range?.area === (area.geometry as Record<string, unknown>).delivery)
      && optional(area.mixed, (mixed) => mixed === true)
      && (area.mixed === true || queue.every((draft) => draft.action === area.action)) && optional(area.damage, roll) && optional(area.weakness, roll)
      && optional(area.fatigueRoll, roll)
      && optional(area.used, (used) => used === true))
    && optional(offeredHolds, (offered) => Array.isArray(offered) && new Set(offered).size === offered.length && offered.every(activeHero))
    && optional(value.held, (kind) => holdKind(kind) && activeHero(value.reaction)
      && Array.isArray(offeredHolds) && offeredHolds.includes(value.reaction))
    && optional(value.movedDuringHold, (moved) => moved === true && Array.isArray(offeredHolds) && offeredHolds.length > 0)
}

export function readLeagueBattle(value: unknown, heroes: PartyHero[], readHero: (value: unknown) => PartyHero | undefined): LeagueBattle | undefined {
  if (!record(value) || !isGmEncounter(value.encounter) || value.encounter.grid?.mode === 'hex'
    || !seed(value.random) || !record(value.effects) || !Array.isArray(value.skippedMoves)
    || !['surprise', 'heroes', 'enemies', 'victory', 'defeat', 'withdrawn'].some((phase) => phase === value.phase)) return
  const { encounter, pending } = value
  if (value.surprisedEnemies !== undefined && (value.surprisedEnemies !== true || encounter.time.round !== 1
    || value.phase === 'enemies' || value.phase === 'withdrawn')) return
  if (encounter.tokens.some(({ waterUntilRound, spellIce }) => {
    const expires = waterUntilRound ?? spellIce?.untilRound
    return expires !== undefined && (expires !== encounter.time.round || value.phase !== 'heroes' && value.phase !== 'enemies')
  })) return
  const away = value.awayHexes
  if (away !== undefined && (!Array.isArray(away) || away.length > heroes.length || !away.every(entry => {
    if (!record(entry) || !Array.isArray(entry.spells) || !entry.spells.length) return false
    const hero = heroes.find(h => h.id === entry.hero)
    return hero?.choices.heroClass === 'witch' && entry.spells.length <= hexLimit(deriveCharacter(hero.choices).level)
      && entry.spells.every(effect => record(effect) && typeof effect.spell === 'string' && validHexSpell(effect as HexSpell))
  }))) return
  if (encounter.hexes?.some(row => {
    const hero = heroes.find(h => h.id === row.heroId)
    return !hero || hero.choices.heroClass !== 'witch' || row.spells.length > hexLimit(deriveCharacter(hero.choices).level)
      || !row.spells.length || new Set(row.spells).size !== row.spells.length
      || activeHexSpells(encounter, row.heroId).filter(validHexSpell).length !== row.spells.length
  })) return
  const formRounds = value.formRounds
  if (formRounds !== undefined && (!record(formRounds) || !Object.entries(formRounds).every(([key, round]) =>
    round === encounter.time.round && encounter.druidForms?.some(f => String(f.heroId) === key)))) return
  if (value.potionHeights !== undefined && (!record(value.potionHeights) || !Object.entries(value.potionHeights).every(([key, feet]) =>
    integer(feet, 5, 90) && Number(feet) % 5 === 0 && heroes.some(h => String(h.id) === key && h.potions?.some(p => p.id === 'potion-levitation')
      && (encounter.tokens.find(t => t.heroId === h.id)?.levitating ?? 0) >= Number(feet))))) return
  const breathRounds = value.breathRounds
  if (breathRounds !== undefined && (!record(breathRounds) || !Object.entries(breathRounds).every(([key, round]) =>
    heroes.some(h => String(h.id) === key && deriveCharacter(h.choices).natural) && integer(round, 1, encounter.time.round)))) return
  const wardDecision = record(pending) && pending.kind === 'ward-focus'
  const freezeDamage = record(pending) && pending.kind === 'cast' && record(pending.cast) && record(pending.cast.maintenance)
  const freezeDecision = record(pending) && (pending.kind === 'freeze-focus' || wardDecision || freezeDamage)
  const ids = heroes.map(({ id }) => id)
  const heroId = (id: unknown) => ids.some((hero) => hero === id)
  if (value.answers !== undefined && (!Array.isArray(value.answers) || value.answers.length > gmLimits.enemies ||
    !value.answers.every(a => record(a) && integer(a.enemy, 1) && (a.defense || a.attacks)
      && optional(a.defense, d => record(d) && integer(d.hp, 1) && (d.armor === null || integer(d.armor, 0)) && (d.morale === null || integer(d.morale, 0)))
      && optional(a.attacks, rows => Array.isArray(rows) && rows.length > 0 && rows.length <= 64 &&
        rows.every(row => Array.isArray(row) && row.length === 2 && row.every(n => typeof n === 'string' && n.length <= 200))))
    || new Set(value.answers.map(a => a.enemy)).size !== value.answers.length)) return
  if (value.countersUsed !== undefined && (!Array.isArray(value.countersUsed) || value.countersUsed.some(id => !heroId(id))
    || new Set(value.countersUsed).size !== value.countersUsed.length)) return
  const { fallAfterTurn } = value
  if (!optional(value.wards, (wards) => (value.phase === 'heroes' || value.phase === 'enemies') && Array.isArray(wards)
    && wards.length <= ids.length && new Set(wards.map((ward) => record(ward) && ward.caster)).size === wards.length
    && wards.every((ward) => {
      if (!record(ward) || !integer(ward.source, 0) || !Array.isArray(ward.targets) || !ward.targets.length
        || new Set(ward.targets).size !== ward.targets.length || !ward.targets.every(heroId)) return false
      const caster = heroes.find(({ id }) => id === ward.caster)
      return !!caster && spellForCalculator(deriveCharacter(caster.choices), 'ward')?.casts[ward.source]?.difficulty != null
    }))) return
  if (!optional(fallAfterTurn, (falls) => record(falls) && Object.entries(falls).every(([key, turn]) =>
    heroes.some(({ id, fallen }) => fallen && String(id) === key) && integer(turn, 0, encounter.time.round)))) return
  const recentFalls = leagueRecentDeaths({ encounter, phase: 'heroes', fallAfterTurn: fallAfterTurn as LeagueBattle['fallAfterTurn'] }, heroes)
  if (!optional(value.focus, (focus) => (value.phase === 'heroes' || value.phase === 'enemies') && record(focus)
    && Object.entries(focus).every(([key, spells]) => {
      const caster = heroes.find(({ id, fallen }) => !fallen && String(id) === key)
      if (!caster || !Array.isArray(spells) || !spells.length) return false
      const sheet = deriveCharacter(caster.choices)
      const abilities = spells.filter(e => record(e) && typeof e.spell === 'string' && (e.spell === steadyAim || isSight(e.spell) || isControl(e.spell)))
      if (abilities.length > 1) return
      const ability = abilities.length > 0
      const limit = spellConcentrationLimit(sheet)
      return spells.length <= limit + Number(ability && limit > 1)
        && new Set(spells.map((entry) => record(entry) && entry.spell)).size === spells.length
        && spells.every((entry) => record(entry) && typeof entry.spell === 'string' && supportsLeagueFocus(entry.spell)
          && Array.isArray(entry.targets) && (entry.spell === steadyAim || isSight(entry.spell) || isControl(entry.spell)
            ? (entry.spell === 'potion-esp' || isControl(entry.spell) ? caster.potions?.some(p => p.id === entry.spell)
              : sheet.countPerk(entry.spell.slice('ability-'.length)) > 0) && entry.targets.length === 1 && entry.targets[0] === caster.id
              && entry.aura === undefined && entry.paidThrough === undefined
            : sheet.spells.some(({ entry: known }) => known.id === entry.spell))
          && (entry.targets.length > 0 || entry.spell === 'freeze' || voiceSpell(entry.spell) || entry.spell === 'guide' || isSpellField(entry.spell) || isGlow(entry.spell) || entry.spell === 'doom' || entry.spell === 'leech' || entry.spell === 'rust' || entry.spell === 'morph' || entry.spell === 'shrink' || entry.spell === 'levitate' || entry.spell === 'tempo' || entry.spell === 'polymorph' && Array.isArray(entry.enemies) || conditionFocus(entry.spell)) && new Set(entry.targets).size === entry.targets.length && entry.targets.every(heroId)
          && (entry.spell === 'life' ? optional(entry.healing, revivalRoll) && entry.targets.every((target) => recentFalls.includes(target)
            && heroes.some((hero) => hero.id === target && (hero.choices.tracking?.fatigue ?? 0) < 5)) : entry.healing === undefined)
          && (entry.spell === 'freeze' || voiceSpell(entry.spell) || entry.spell === 'guide' || isSpellField(entry.spell) || isGlow(entry.spell) || entry.spell === 'doom' || entry.spell === 'leech' || entry.spell === 'rust' || entry.spell === 'morph' || entry.spell === 'shrink' || entry.spell === 'levitate' || entry.spell === 'tempo' || entry.spell === 'polymorph' && Array.isArray(entry.enemies) || conditionFocus(entry.spell) || entry.spell === 'ward' ? integer(entry.source, 0) && spellForCalculator(sheet, entry.spell)?.casts[entry.source]?.difficulty != null
            && integer(entry.paidThrough, Math.max(1, encounter.time.round - Number(entry.spell === 'ward' || entry.spell === 'tempo' && Array.isArray(entry.enemies) && !entry.enemies.length ? wardDecision : freezeDecision)), encounter.time.round)
            && entry.targets.every((target) => heroes.some(({ id, fallen }) => id === target && !fallen))
            : entry.source === undefined && (entry.paidThrough === undefined || entry.spell !== 'life'
              && integer(entry.paidThrough, entry.targets.length === 1 ? 1 : Math.max(1, encounter.time.round - Number(wardDecision)), encounter.time.round)))
          && (entry.spell === 'rust' ? Array.isArray(entry.objects) && entry.objects.every(id => encounter.tokens.some(t =>
            t.forged && t.id === id)) : entry.objects === undefined)
          && (entry.spell !== 'terraform' ? entry.ground === undefined : Array.isArray(entry.ground)
            && entry.targets.length === 1 && entry.targets[0] === caster.id && integer(entry.paidThrough, 1, encounter.time.round)
            && entry.ground.length > 0 && entry.ground.length <= encounter.columns * encounter.rows
            && entry.ground.every(p => earthPoint(p, encounter)))
          && (entry.spell !== 'blink' || entry.paidThrough === undefined && entry.aura === undefined
            && entry.targets.every(target => heroes.some(hero => hero.id === target && !hero.fallen)))
          && (isSpellField(entry.spell) ? encounter.spellZones?.some(zone => zone.id === entry.zone && zone.kind === entry.spell &&
            zone.caster === caster.id && zone.duration === 'focus') : entry.zone === undefined)
          && (entry.spell === 'fear' ? integer(entry.fearOf, 1) : entry.fearOf === undefined)
          && (entry.spell === 'morph' ? validDisguises(entry.disguises) : entry.disguises === undefined)
          && (entry.spell === 'levitate' ? validLift(entry.feet) : entry.spell === 'tempo' ? validTempo(entry.feet) : entry.feet === undefined)
          && optional(entry.intense, flag => flag === true && entry.spell === 'frostburn')
          && optional(entry.waiting, flag => flag === true && isSpellField(entry.spell) && entry.paidThrough === encounter.time.round)
          && optional(entry.vulnerable, flag => flag === true && entry.spell === 'doom')
          && optional(entry.paralysis, flag => flag === true && entry.spell === 'zap')
          && optional(entry.aura, value => value === true)
          && (entry.spell === 'freeze' ? Array.isArray(entry.ice) && Array.isArray(entry.enemies)
            && new Set(entry.ice).size === entry.ice.length && new Set(entry.enemies).size === entry.enemies.length
            && (entry.ice.length ? entry.targets.length === 0 && entry.enemies.length === 0 : entry.targets.length > 0 || entry.enemies.length > 0)
            && entry.ice.every((id) => encounter.tokens.some((token) => token.id === id && token.spellIce?.concentrated))
            && entry.enemies.every((id) => encounter.enemies.some((enemy) => enemy.id === id && enemy.hp > 0))
            && (entry.paidThrough === encounter.time.round || entry.enemies.length > 0 || entry.targets.some((target) => target !== caster.id))
            && optional(entry.damage, (flag) => flag === true && Array.isArray(entry.ice) && entry.ice.length === 0)
            : voiceSpell(entry.spell) || entry.spell === 'guide' || isSpellField(entry.spell) || isGlow(entry.spell) || entry.spell === 'doom' || entry.spell === 'leech' || entry.spell === 'rust' || entry.spell === 'morph' || entry.spell === 'shrink' || entry.spell === 'levitate' || entry.spell === 'tempo' || entry.spell === 'polymorph' && Array.isArray(entry.enemies) || conditionFocus(entry.spell) ? (entry.targets.length === 0 || entry.spell === 'rust' || entry.spell === 'morph' || entry.spell === 'shrink' || entry.spell === 'levitate' || entry.spell === 'doom' || entry.spell === 'tempo' || entry.spell === 'polymorph' || isAffliction(entry.spell) || isGlow(entry.spell) || sustainedDamage(entry.spell)) && entry.ice === undefined
              && optional(entry.damage, flag => sustainedDamage(entry.spell) && flag === true)
              && Array.isArray(entry.enemies) && (isSpellField(entry.spell) || entry.spell === 'rust' && Array.isArray(entry.objects) && entry.objects.length || entry.targets.length + entry.enemies.length > 0) && new Set(entry.enemies).size === entry.enemies.length
              && entry.enemies.every(id => encounter.enemies.some(enemy => enemy.id === id && enemy.hp > 0))
            : entry.ice === undefined && entry.enemies === undefined && entry.damage === undefined))
    }))) return
  const focus = value.focus as LeagueFocus | undefined
  if (!validLinks({ ...value, heroes } as LeagueBattle)) return
  const enemyFormRounds = value.enemyFormRounds
  if (enemyFormRounds !== undefined && (!record(enemyFormRounds) || !Object.entries(enemyFormRounds).every(([key, round]) =>
    round === encounter.time.round && encounter.enemies.some(e => String(e.id) === key && e.morphed)))) return
  for (const entries of Object.values(focus ?? {})) {
    for (const effect of entries) {
      if (effect.spell !== 'polymorph') continue
      if (effect.targets.some(id => !encounter.druidForms?.some(f => f.heroId === id))) return
      if ('enemies' in effect && (!effect.enemies.length || effect.enemies.some(id => !encounter.enemies.some(e => e.id === id && e.morphed)))) return
    }
  }
  if (encounter.enemies.some(enemy => enemy.morphed && (!enemy.hp ||
    !Object.values(focus ?? {}).some(entries => entries.some(e => e.spell === 'polymorph' && 'enemies' in e && e.enemies.includes(enemy.id))) &&
    (!record(enemyFormRounds) || !enemyFormRounds[String(enemy.id)])))) return
  if (encounter.druidForms?.some(form => !heroes.some(h => h.id === form.heroId && !h.fallen) ||
    !heroes.some(h => h.id === form.heroId && h.choices.tracking?.potionForm === form.profileId
      && (h.potions?.find(p => p.id === 'potion-polymorph')?.variant ?? 0) === form.variant) &&
    !Object.values(focus ?? {}).some(entries => entries.some(e => e.spell === 'polymorph' && e.targets.includes(form.heroId))) &&
    (!record(formRounds) || !formRounds[String(form.heroId)]))) return
  const focusedIce = Object.values(focus ?? {}).flatMap((spells) => spells.flatMap((entry) => entry.spell === 'freeze' ? entry.ice : []))
  if (new Set(focusedIce).size !== focusedIce.length
    || encounter.tokens.some(({ id, spellIce }) => spellIce?.concentrated && !focusedIce.includes(id))) return
  const statusDamage = (log: unknown) => record(log) && log.round === encounter.time.round && Array.isArray(log.hits)
    && log.hits.length > 0 && log.hits.length <= ids.length && new Set(log.hits.map((hit) => record(hit) && hit.hero)).size === log.hits.length
    && log.hits.every((hit) => record(hit) && heroId(hit.hero) && integer(hit.damage, 1)
      && optional(hit.cube, faces => Array.isArray(faces) && faces.length === 2 && faces.every(face => integer(face, 1, 4))))
  const enemyId = (id: unknown) => encounter.enemies.some((enemy) => enemy.id === id)
  const reinforcements = (log: unknown) => record(log) && integer(log.round, Math.max(1, encounter.time.round - 1), encounter.time.round)
    && Array.isArray(log.rolls) && log.rolls.length > 0
    && new Set(log.rolls.map((roll) => record(roll) && roll.summoner)).size === log.rolls.length
    && log.rolls.every((roll) => {
      if (!record(roll) || !integer(roll.gate, 1, 4)) return false
      const summoner = encounter.enemies.find(({ id }) => id === roll.summoner)
      if (!summoner?.reinforcementTable) return false
      if (roll.gate === 1) return roll.faces === undefined && roll.spawned === undefined
      const { faces, spawned } = roll
      if (!Array.isArray(faces) || faces.length < 1 || faces.length > 2 || !faces.every((face) => integer(face, 1, 6))) return false
      return spawned === undefined || spawned !== summoner.id && encounter.enemies.some(({ id, profileId }) =>
        id === spawned && profileId === summoner.reinforcementTable![Math.max(...faces) - 1])
    })
  const enemyBurn = (log: unknown) => record(log) && integer(log.round, Math.max(1, encounter.time.round - 1), encounter.time.round)
    && Array.isArray(log.hits) && log.hits.length <= encounter.enemies.length && new Set(log.hits.map((hit) => record(hit) && hit.enemy)).size === log.hits.length
    && log.hits.every((hit) => record(hit) && enemyId(hit.enemy) && integer(hit.damage, 1))
    && optional(log.doused, (ids) => Array.isArray(ids) && ids.length > 0 && new Set(ids).size === ids.length && ids.every(enemyId))
  const { holds } = value
  const { missedFirstTurn } = value
  const skipped = value.skippedMoves
  if (missedFirstTurn !== undefined && (!Array.isArray(missedFirstTurn) || new Set(missedFirstTurn).size !== missedFirstTurn.length
    || !missedFirstTurn.every((id) => heroId(id) && (encounter.time.round > 1 || encounter.acted?.heroIds.includes(id) && skipped.includes(id))))) return
  if (!optional(value.actedBeforeRound, (acted) => encounter.time.round > 1 && Array.isArray(acted)
    && new Set(acted).size === acted.length && acted.every(heroId))) return
  if (holds !== undefined && (!Array.isArray(holds) || holds.length > ids.length || new Set(holds.map((hold) => record(hold) && hold.hero)).size !== holds.length
    || !holds.every((hold) => record(hold) && heroId(hold.hero) && holdKind(hold.kind)
      && integer(hold.round, 1, encounter.time.round) && integer(hold.expires, Math.max(hold.round, encounter.time.round), hold.round + 1)))) return
  if (value.heldDefense !== undefined && (!record(value.heldDefense) ||
    !Object.entries(value.heldDefense).every(([key, weapons]) => {
      const member = heroes.find(({ id }) => String(id) === key)
      if (!member || !Array.isArray(weapons) || !weapons.length || new Set(weapons).size !== weapons.length) return false
      const equipped = leagueEquippedWeapons(member, true)
      return weapons.every(weapon => equipped.includes(weapon))
    }))) return
  const secondWeapons = value.secondWeapons
  const combos = new Map<number, { combo: BeastCombo; weapon: string }>()
  if (value.beastCombos !== undefined) {
    if (!record(value.beastCombos)) return
    for (const [key, c] of Object.entries(value.beastCombos)) {
      const member = heroes.find(h => String(h.id) === key)
      if (!member || !record(c) || !record(secondWeapons) || secondWeapons[key] !== feralAction ||
        !integer(c.index, 1, 31) || (c.victim !== undefined && !encounter.enemies.some(e => e.id === c.victim))) return
      const weapon = formAttacks(encounter, member).find(a => a.id === c.source)?.steps?.[c.index]
      if (!weapon) return
      combos.set(member.id, { combo: c as BeastCombo, weapon })
    }
  }
  if (secondWeapons !== undefined) {
    if (!record(secondWeapons) || !Object.entries(secondWeapons).every(([key, weapon]) => {
      const member = heroes.find(({ id }) => String(id) === key)
      if (!member || typeof weapon !== 'string' || (weapon === feralAction
        ? !encounter.druidForms?.some(f => f.heroId === member.id) || !combos.has(member.id) && member.choices.heroClass !== 'druid'
        : !leagueEquippedWeapons(member).includes(weapon))) return false
      if (value.phase === 'heroes') return encounter.acted?.heroIds.includes(member.id)
      if (value.phase !== 'enemies' || !record(pending)) return false
      const window = pending.kind === 'defense' ? pending.exchange : pending.kind === 'weapon' || pending.kind === 'freeze-focus' ? pending.resume : undefined
      return record(window) && window.reaction === member.id
    })) return
  }
  const enemyGroups = new Set(encounter.enemies.map(({ group }) => group ?? ''))
  const neutralEnemies = new Set(encounter.tokens.filter((token) => gmTokenSide(token) === 'neutral').map(({ enemyId }) => enemyId))
  const bonds = value.control
  if (!optional(value.controlPass, flag => flag === true && neutralEnemies.size > 0)) return
  if (bonds !== undefined && (!Array.isArray(bonds) || !bonds.length || bonds.length > heroes.length ||
    !bonds.every(b => record(b) && heroId(b.hero) && enemyId(b.enemy) && isControl(b.potion)
      && neutralEnemies.has(Number(b.enemy)) && optional(b.commanded, r => integer(r, 1, encounter.time.round))
      && [b.acted, b.moved].every(r => r === undefined || b.commanded !== undefined && integer(r, 1, Number(b.commanded)))) ||
    new Set(bonds.map(b => b.enemy)).size !== bonds.length || new Set(bonds.map(b => b.hero)).size !== bonds.length)) return
  const controlled = { ...value, heroes } as LeagueBattle
  if (syncControl(controlled) !== controlled || Object.entries(focus ?? {}).some(([id, entries]) =>
    entries.some(e => isControl(e.spell) && !controlled.control?.some(b => b.hero === Number(id) && b.potion === e.spell)))) return
  const { withdrawal } = value
  if (withdrawal !== undefined && (!record(withdrawal) || !integer(withdrawal.round, 1, encounter.time.round) || !bool(withdrawal.pursued)
    || !encounter.tokens.some((token) => token.id === withdrawal.exit && token.publication?.visible !== false && gmMapSemantic(token) === 'start')
    || value.phase === 'heroes' && withdrawal.round === encounter.time.round)) return
  if (value.phase === 'withdrawn' && (!record(withdrawal) || withdrawal.pursued || withdrawal.round !== encounter.time.round)) return
  if (!ids.length || encounter.heroIds.length !== ids.length || !encounter.heroIds.every((id) =>
    heroId(id) && linkedToken(encounter, { type: 'hero', id })) || !value.skippedMoves.every(heroId)
    || new Set(value.skippedMoves).size !== value.skippedMoves.length
    || !optional(value.sneakUsed, (ids) => Array.isArray(ids) && ids.every(heroId) && new Set(ids).size === ids.length)
    || !optional(value.rageAttacks, (ids) => Array.isArray(ids) && ids.every(heroId) && new Set(ids).size === ids.length)
    || !optional(value.rageDamage, (ids) => Array.isArray(ids) && ids.every(heroId) && new Set(ids).size === ids.length)
    || !optional(value.hunterMarks, (marks) => record(marks) && Object.entries(marks).every(([id, target]) =>
      heroId(Number(id)) && encounter.enemies.some((enemy) => enemy.id === target)))
    || !optional(value.lastHands, r => validHandsLog(r) && !!r.cost && heroId(r.hero) && (r.creature || heroId(r.target)))
    || !optional(value.lastPerformance, (performance) => record(performance) && heroId(performance.hero)
      && virtuosoBenefits.some((benefit) => benefit === performance.benefit) && integer(performance.difficulty, 0)
      && checkRoll(performance.roll) && bool(performance.passed))
    || !optional(value.thrownWeapons, (drops) => Array.isArray(drops) && drops.length <= gmLimits.tokens && drops.every(thrownWeapon)
      && drops.every(({ x, y }) => x < encounter.columns && y < encounter.rows))
    || encounter.tokens.some(({ pieces }) => pieces && !validPieces(pieces))
    || encounter.tokens.some(({ spiderWeb }) => spiderWeb && (spiderWeb.enemy !== undefined ? !enemyId(spiderWeb.enemy) : !heroId(spiderWeb.hero)))
    || encounter.enemies.some(enemy => enemy.effects?.some(effect => effect.webSource !== undefined
      && !encounter.tokens.some(token => token.id === effect.webSource && token.spiderWeb?.enemy === enemy.id)))
    || !Object.entries(value.effects).every(([id, effects]) => heroId(Number(id)) && isGmTimedEffects(effects)
      && effects.every(({ webSource }) => webSource === undefined
        || encounter.tokens.some((token) => token.id === webSource && token.spiderWeb?.hero === Number(id))))
    || !optional(value.damagedGroups, (groups) => Array.isArray(groups) && new Set(groups).size === groups.length
      && groups.every((group) => typeof group === 'string' && enemyGroups.has(group)))
    || !optional(value.declinedPassage, flag => flag === true && value.contact === undefined)
    || !optional(value.contact, (contact) => record(contact) && Array.isArray(contact.faces) && contact.faces.length === 2
      && optional(contact.voices, heroId)
      && optional(contact.relay, id => integer(id, 1) && heroId(contact.voices))
      && contact.faces.every((face) => integer(face, 1, 6))
      && (contact.speaker === undefined ? contact.bonus === undefined : heroId(contact.speaker) && integer(contact.bonus, 0, 20))
      && optional(contact.passage, (flag) => flag === true && value.phase === 'victory'))
    || !optional(value.priorCasualties, (ids) => Array.isArray(ids) && new Set(ids).size === ids.length
      && ids.every((id) => integer(id, 1) && encounter.enemies.some((enemy) => enemy.id === id && (enemy.hp === 0 || enemy.conjured?.spell === 'raise'))))
    || !optional(value.surrendered, (enemies) => Array.isArray(enemies) && new Set(enemies).size === enemies.length
      && enemies.every((id) => integer(id, 1) && neutralEnemies.has(id) && encounter.enemies.some((enemy) => enemy.id === id)))
    || !optional(value.checkMarks, combatMarks)
    || !optional(value.webHits, entries => Array.isArray(entries) && entries.length <= gmLimits.enemies
      && entries.every(entry => record(entry) && enemyId(entry.enemy) && integer(entry.rolled, 1) && integer(entry.hp, 0, 4)))
    || !optional(value.passedEnemies, entries => Array.isArray(entries) && entries.length <= gmLimits.enemies
      && entries.every(entry => record(entry) && enemyId(entry.enemy) && ['unseen', 'immobile', 'charmed', 'adhere', 'height'].some(r => entry.reason === r)))
    || !optional(value.investigations, entries => Array.isArray(entries) && entries.length <= gmLimits.enemies
      && entries.every(entry => record(entry) && enemyId(entry.enemy) && earthPoint(entry.point, encounter)))
    || !optional(value.shakenAwake, entries => Array.isArray(entries) && entries.length <= gmLimits.enemies
      && entries.every(entry => record(entry) && enemyId(entry.by) && enemyId(entry.target) && entry.by !== entry.target))
    || !optional(value.lastLanding, log => Array.isArray(log) && log.length > 0 && log.length <= gmLimits.tokens &&
      log.every(hit => record(hit) && (hit.side === 'hero' ? heroId(hit.target) : hit.side === 'enemy' && enemyId(hit.target))
        && integer(hit.damage, 1, 54) && Array.isArray(hit.faces) && hit.faces.length > 0 && hit.faces.length <= 9 && hit.faces.every(f => integer(f, 1, 6))))
    || !optional(value.lastBurn, statusDamage) || !optional(value.lastEnemyBurn, enemyBurn) || !optional(value.lastSickness, statusDamage)
    || !optional(value.lastEscape, (escape) => record(escape) && heroId(escape.hero) && bool(escape.passed))
    || !optional(value.lastReinforcements, reinforcements)
    || !optional(value.lastRecovery, (recovery) => isLeagueRecovery(recovery) && heroId(recovery.hero))
    || !optional(value.lastRegeneration, (entries) => Array.isArray(entries) && entries.length > 0 && entries.length <= ids.length
      && entries.every((entry) => isLeagueRecovery(entry) && heroId(entry.hero) && entry.item.startsWith('potion-regeneration-')))
    || !optional(value.lastRevival, (entries) => Array.isArray(entries) && entries.length > 0 && entries.length <= ids.length
      && new Set(entries.map((entry) => record(entry) && entry.target)).size === entries.length
      && entries.every((entry) => record(entry) && heroId(entry.target) && integer(entry.hp, 1)))
    || !optional(value.lastAttack, attackLog) || !optional(value.lastDefense, exchangeLog) || !optional(value.lastCast, cast => castLog(cast, encounter))
    || !optional(value.doorDamageAttempts, (attempts) => integer(attempts, 1))
    || !optional(value.lastDoor, (door) => record(door) && encounter.tokens.some(({ id, door: status }) => id === door.door && status)
      && (door.result === 'opened' ? door.noise === false && door.brokenPick === false
        : door.noise === true && (door.result === 'failed' ? bool(door.brokenPick)
          : (door.result === 'damaged' || door.result === 'broken') && door.brokenPick === false)))) return
  if (value.phase === 'surprise') {
    if (encounter.time.round !== 1 || !record(pending) || pending.kind !== 'surprise' || !Array.isArray(pending.heroes)
      || !pending.heroes.length || new Set(pending.heroes).size !== pending.heroes.length || !pending.heroes.every((id) =>
        heroId(id) && !encounter.acted?.heroIds.includes(id)) || !optional(pending.check, checkRoll)) return
  } else if (pending !== undefined) {
    if (!record(pending) || value.phase !== 'heroes' && value.phase !== 'enemies') return
    if (pending.kind === 'portal-check') {
      if (value.phase !== 'heroes' || !checkRoll(pending.check) || !integer(pending.zone, 1) || !integer(pending.token, 1)
        || !record(pending.point) || !integer(pending.point.x, 0, encounter.columns - 1) || !integer(pending.point.y, 0, encounter.rows - 1)) return
      const party = leagueBattleHeroes({ ...value, heroes } as LeagueBattle)
      const route = travelDetails(encounter, party, heroes, pending as PortalCheck)
      if (!route?.unwilling || (route.displaced ? !integer(pending.displacement, 1, 4) : pending.displacement !== undefined)) return
    } else if (pending.kind === 'control') {
      if (value.phase !== 'heroes' || !heroId(pending.hero) || !enemyId(pending.enemy) || !isControl(pending.potion)
        || pending.cost !== 'move' && pending.cost !== 'action' || !checkRoll(pending.check)
        || !optional(pending.blessing, n => integer(n, 1, 4))
        || !controlProfile(controlled, pending as ControlSave)
        || !controlPayment(controlled, Number(pending.hero), pending.cost)) return
    } else if (pending.kind === 'parley') {
      if (!heroId(pending.hero) || !checkRoll(pending.check)
        || !parleyProfile({ ...value, heroes } as LeagueBattle, Number(pending.hero))?.heard) return
    } else if (pending.kind === 'tar') {
      if (value.phase !== 'enemies' || !heroId(pending.hero) || !enemyId(pending.enemy) || !optional(pending.check, checkRoll)
        || encounter.acted?.enemyIds.includes(Number(pending.enemy))
        || tarContest({ ...value, heroes } as LeagueBattle, Number(pending.enemy))?.hero.id !== pending.hero) return
    } else if (pending.kind === 'sticky') {
      if (!optional(pending.blessing, face => !!pending.check && integer(face, 1, 4))) return
      if (!heroId(pending.hero) || !enemyId(pending.enemy) || !optional(pending.check, checkRoll)
        || !stickyProfile({ ...value, heroes } as LeagueBattle, Number(pending.hero), Number(pending.enemy))
        || (value.phase === 'enemies' ? !record(pending.resume) || pending.resume.reaction !== pending.hero
          || pending.resume.held === 'move' || !exchange(pending.resume, encounter) : pending.resume !== undefined)) return
    } else if (pending.kind === 'escape') {
      if (!optional(pending.blessing, face => !!pending.check && integer(face, 1, 4))) return
      if (value.phase !== 'heroes' || !heroId(pending.hero) || pending.save !== 'fortitude' && pending.save !== 'reflex'
        || !checkRoll(pending.check) || !leagueEscapeProfile({ ...value, heroes } as LeagueBattle, Number(pending.hero), pending.save)) return
    } else if (pending.kind === 'door-check') {
      if (value.phase !== 'heroes' || !heroId(pending.hero) || !integer(pending.door, 1) || !optional(pending.check, checkRoll)) return
      const profile = leagueDoorProfile({ ...value, heroes } as LeagueBattle, Number(pending.hero), pending.door)
      if (profile?.door.door !== 'locked' || !profile.pick || profile.difficulty == null || !profile.handFree || !profile.actionReady) return
    } else if (pending.kind === 'ward-focus') {
      if (value.phase !== 'heroes' || encounter.acted?.heroIds.length || !leagueWardUpkeep(focus, encounter.time.round)) return
    } else if (pending.kind === 'freeze-focus') {
      const struggle = pending.struggle
      if (struggle !== undefined && (!integer(struggle, 1) || value.phase !== 'enemies' ||
        encounter.acted?.enemyIds.includes(struggle) || pending.resume !== undefined)) return
      const upkeep = struggle ? sproutContest(encounter, Number(struggle)) : hostileUpkeep(focus, encounter.time.round)
      if (struggle && !heroes.some(hero => hero.id === upkeep?.caster && !hero.fallen &&
        spellForCalculator(deriveCharacter(hero.choices), 'sprout')?.casts[upkeep.source]?.difficulty != null)) return
      const entry = upkeep && 'waiting' in upkeep && upkeep.waiting
      if (!entry && !struggle && (value.phase !== 'heroes' || encounter.acted?.heroIds.length)
        || pending.resume !== undefined && (!entry || value.phase !== 'enemies' || !exchange(pending.resume, encounter))
        || leagueWardUpkeep(focus, encounter.time.round) || !upkeep || !optional(pending.check, checkRoll)
        || !optional(pending.displacement, face => !!pending.check && integer(face, 1, 4)
          && upkeep.enemies.some(id => displacedTarget(encounter, id)))
        || !optional(pending.damageSteps, (steps) => !!upkeep.damage && !!pending.check && integer(steps, 1, 18))) return
    } else if (pending.kind === 'context') {
      const enemy = encounter.enemies.find(({ id }) => id === pending.enemy)
      if (value.phase !== 'enemies' || !enemy || typeof pending.action !== 'string'
        || !gmCreatureActions(enemy).some(({ id }) => id === pending.action)
          && !canResumeLeagueEnemyTurn({ phase: value.phase, encounter, pending: { kind: 'context', enemy: enemy.id, action: pending.action } })) return
    } else if (pending.kind === 'defense') {
      if (value.phase !== 'enemies' || !exchange(pending.exchange, encounter)) return
    } else if (pending.kind === 'weapon' || pending.kind === 'cast') {
      const { resume } = pending
      const attack = pending.kind === 'weapon' ? pending.attack : pending.cast
      if (!record(attack) || !sameParticipants(attack.encounter, encounter) || !seed(attack.random) || !record(attack.request)
        || !record(attack.hero) || !heroId(attack.hero.id) || !readHero(attack.hero) || attack.receipt !== undefined
        || attack.scheduledLife !== undefined || attack.ward !== undefined) return
      const attacker = attack.hero.id
      const sameSight = JSON.stringify(attack.sight) === JSON.stringify(perceptionFor({ ...value, heroes } as LeagueBattle, Number(attacker)))
      if (attack.sight !== undefined && !sameSight) return
      const { request } = attack
      const breathing = pending.kind === 'cast' && request.spell === 'draken-breath'
      if (breathing ? !record(request.breath) || !record(breathRounds) || value.phase !== 'heroes'
        || !integer(breathRounds[String(attacker)], 1, encounter.time.round - 1) || !Array.isArray(request.targets)
        || !record(request.aim) || request.breath.cost === 'move' && value.skippedMoves.includes(attacker)
        : request.breath !== undefined) return
      const upkeep = freezeDamage ? hostileUpkeep(focus, encounter.time.round) : undefined
      const maintained = attack.maintenance
      if (maintained !== undefined) {
        if (!record(maintained) || !upkeep?.damage || upkeep.caster !== attacker || value.phase !== 'heroes'
          || encounter.acted?.heroIds.length || pending.kind !== 'cast' || request.spell !== upkeep.spell
          || request.source !== upkeep.source || request.delivery !== 'remote' || request.mode !== 'damage' || request.tap !== 0
          || request.focus !== undefined || request.water !== undefined || resume !== undefined || attack.reaction !== undefined
          || !Array.isArray(request.targets) || request.targets.length !== 0
          || !Array.isArray(maintained.targets) || JSON.stringify(maintained.targets) !== JSON.stringify(upkeep.targets)
          || !Array.isArray(maintained.enemies) || JSON.stringify(maintained.enemies) !== JSON.stringify(upkeep.enemies)
          || !attack.check || attack.outcome !== 'pass' && attack.outcome !== 'critical') return
      }
      const iceTargets = Array.isArray(request.iceTargets) ? request.iceTargets : []
      const restoration = pending.kind === 'cast' && typeof request.spell === 'string' && (request.willing === true || !request.hostile && isLeagueSupportSpell(request.spell, request.mode))
      const enflesh = pending.kind === 'cast' && isLeagueEnfleshEffect(request.spell, request.mode)
      const throwing = pending.kind === 'cast' && launching(request.spell, request.mode)
      const pushing = pending.kind === 'cast' && typeof request.spell === 'string' && isLeaguePushSpell(request.spell)
      const water = pending.kind === 'cast' && isLeagueWaterOperation(request.spell, request.water)
      const combinedFreeze = water && combinesLeagueFreezeDamage(request.spell, request.water, request.mode)
      const warded = pending.kind === 'cast' && !restoration && (!water || combinedFreeze) && (throwing || isAreaDelivery(request.delivery) || !!maintained)
        ? ids.filter((id) => leagueWarded(activeLeagueWards(value.wards as LeagueWard[] | undefined, focus, encounter.time.round), id, encounter)) : []
      if (warded.length ? !Array.isArray(attack.wardedAllies) || attack.wardedAllies.length !== warded.length
        || !warded.every((id) => (attack.wardedAllies as unknown[]).includes(id)) : attack.wardedAllies !== undefined) return
      if (pending.kind === 'cast' && request.spell === 'life') {
        const recent = leagueRecentDeaths({ encounter, phase: String(value.phase), fallAfterTurn: fallAfterTurn as LeagueBattle['fallAfterTurn'] }, heroes)
        if (!Array.isArray(attack.deaths) || !recent.length || attack.deaths.length !== recent.length
          || !recent.every((id) => (attack.deaths as unknown[]).includes(id))) return
      } else if (attack.deaths !== undefined) return
      const attackIce = pending.kind === 'weapon' && request.ice === true
      const attackDoor = pending.kind === 'weapon' && request.door === true
      const attackWeb = pending.kind === 'weapon' && request.web === true
      if (pending.kind === 'weapon') {
        const combo = combos.get(Number(attacker))
        const bonus = !attackIce && !attackDoor && !attackWeb && typeof request.weapon === 'string'
          ? comboBonus(encounter, Number(attacker), combo?.combo, Number(request.target), request.weapon) : undefined
        if (combo && request.weapon !== combo.weapon || attack.comboBonus !== bonus || bonus === 'bite' && attack.check !== undefined) return
        const flask = typeof request.weapon === 'string' && weaponFlask(request.weapon)
        // Older equipped bottles used the physical damage picker.
        if (flask && !request.thrown && physicalSource(request.source)) request.source = flaskSource(flask)
        if (typeof request.weapon !== 'string' || !skillIds.some((skill) => skill === request.skill)
          || (flask ? request.source !== flaskSource(flask) : !physicalSource(request.source))
          || !optional(request.ice, (ice) => ice === true && request.door === undefined)
          || !optional(request.door, (door) => door === true)
          || !optional(request.web, (web) => web === true && request.ice === undefined && request.door === undefined)
          || !optional(request.thrown, (flag) => flag === true)
          || !optional(request.mark, (flag) => flag === true)
          || !optional(request.rage, (flag) => flag === true)
          || !optional(request.imbue, (flag) => flag === true)
          || !optional(request.dustedKnuckle, (flag) => flag === true && request.skill === 'brawl')
          || !optional(attack.ungarmax, flag => flag === true && activeUngarmax({ ...value, heroes } as LeagueBattle, Number(attacker)))
          || !optional(attack.flanked, (flag) => flag === true && !attackIce && !attackDoor && !attackWeb)
          || !sameSight
          || !!attack.steady !== !!focus?.[Number(attacker)]?.some(f => f.spell === steadyAim)
          || !optional(attack.steady, flag => flag === true)
          || !optional(attack.marked, (flag) => flag === true)
          || !optional(attack.sneakUnavailable, (flag) => flag === true)
          || (attackIce || attackDoor || attackWeb ? !encounter.tokens.some(({ id, spellIce, doorDurability, spiderWeb, publication }) =>
            id === request.target && (attackIce ? spellIce : attackDoor ? doorDurability : spiderWeb) && publication?.visible !== false)
            : !encounter.enemies.some(({ id }) => id === request.target))
          || !optional(request.ammunition, (item) => typeof item === 'string')) return
      } else if (typeof request.spell !== 'string' || request.delivery !== 'touch' && request.delivery !== 'remote' && !isAreaDelivery(request.delivery)
        || !Array.isArray(request.targets) || (water && !combinedFreeze ? request.targets.length > 0
          : !castBeing(request.spell, request.mode) && request.spell !== 'portal' && request.spell !== 'mirage' && !(request.spell === 'terraform' && request.mode === 'effect') && !maintained && !isAreaDelivery(request.delivery) && !request.targets.length && !iceTargets.length)
        || request.targets.length + iceTargets.length > (request.delivery === 'touch' ? 1 : combinedFreeze && request.delivery === 'remote' ? 19 : 20)
        || !optional(request.iceTargets, (targets) => Array.isArray(targets) && targets.length > 0
          && leagueCastDamagesIce(request.spell, request.mode) && !water
          && (!isAreaDelivery(request.delivery) || request.delivery === 'aura')
          && new Set(targets).size === targets.length
          && targets.every((id) => encounter.tokens.some((token) => token.id === id && token.spellIce && token.publication?.visible !== false)))
        || new Set(request.targets).size !== request.targets.length
        || !request.targets.every((target: unknown) => restoration || request.partyMagic === true || pushing && request.pushAllies === true
          ? heroId(target) : encounter.enemies.some(({ id }) => id === target))
        || !optional(request.aim, (cell) => record(cell) && integer(cell.x, 0, encounter.columns - 1) && integer(cell.y, 0, encounter.rows - 1))
        || ![request.areaSteps, request.lineWidthSteps, request.lineHeightSteps].every((steps) => optional(steps, (n) => integer(n, 0, 18)))
        || (throwing || restoration || request.partyMagic || pushing || water || maintained || isAreaDelivery(request.delivery)) && !Array.isArray(attack.allies)
        || !optional(attack.allies, (allies) => Array.isArray(allies) && allies.length === ids.length
          && new Set(allies.map((ally) => record(ally) && ally.id)).size === allies.length
          && allies.every((ally) => record(ally) && heroId(ally.id) && !!readHero(ally)))
        || !integer(request.source, 0) || !integer(request.damageSteps, 0, 18) || !integer(request.tap, 0)
        || !optional(request.mode, (mode) => typeof request.spell === 'string' && supportsLeagueSpellMode(request.spell, mode)
          && (mode !== 'effect' || request.damageSteps === 0))
        || (request.spell === 'terraform' && (request.mode === 'effect' || request.mode === 'both')
          ? !validEarth(request.earth, encounter) : request.earth !== undefined)
        || !optional(request.water, () => water && (request.mode === undefined || request.mode === 'effect'
          || combinedFreeze && request.delivery !== 'touch'))
        || !optional(request.temporaryWater, (temporary) => water && request.water === 'fill' && temporary === true)
        || (request.spell === 'fear' ? !integer(request.fearOf, 1) : request.fearOf !== undefined)
        || !optional(request.faster, value => request.spell === 'tempo' && value === true)
        || (request.spell === 'mirage' ? attack.damage ||
          !leagueSpellProfile(encounter, readHero(attack.hero)!, request as CastRequest, attack.reaction === true ? true : undefined, heroes)?.available
          : request.mirage !== undefined)
        || (request.spell === 'morph' ? !validGuise(request.guise) || attack.damage ||
          !leagueSpellProfile(encounter, readHero(attack.hero)!, request as CastRequest, attack.reaction === true ? true : undefined, heroes)?.available
          : request.guise !== undefined)
        || !optional(request.hostile, flag => (request.spell === 'polymorph' || request.spell === 'disintegrate' && request.mode === 'effect') && flag === true)
        || request.variant !== undefined && (request.spell !== 'polymorph' || !Number.isSafeInteger(request.variant))
        || (request.spell === 'polymorph' ? typeof request.beast !== 'string' : request.beast !== undefined)
        || !optional(request.effectSteps, (steps) => (castBeing(request.spell, request.mode) || throwing || typeof request.spell === 'string' && gearSpell(request.spell, request.mode) || request.spell === 'polymorph' || request.spell === 'disintegrate' && request.mode === 'both' || request.spell === 'dispel' || request.spell === 'adhere' || usesHitDice(request.spell) || request.spell === 'levitate' || request.spell === 'tempo') && integer(steps, 0, 18))
        || !optional(request.pushSizeSteps, (steps) => pushing && !water && integer(steps, 0, 5))
        || !optional(request.pushDistanceSteps, (steps) => pushing && !water && integer(steps, 0, 18))
        || !optional(request.pushLength, (length) => pushing && !water && integer(length, 1, 1 + Number(request.pushDistanceSteps ?? 0)))
        || !optional(request.willing, selected => selected === true && (request.spell === 'rust' && request.mode === 'effect' || request.spell === 'apoplex' || request.spell === 'tempo' || request.spell === 'morph' || request.spell === 'shrink' || request.spell === 'levitate' || request.spell === 'shade' || isGlow(request.spell) && request.mode === 'effect') && !attack.damage && !attack.check
          && attack.outcome === 'pass' && Array.isArray(request.targets)
          && (request.spell !== 'apoplex' || !request.targets.some(id => protectedFromAffliction({ ...value, heroes } as LeagueBattle, id, 'berserk')))
          && !!leagueSpellProfile(encounter, readHero(attack.hero)!, request as CastRequest, attack.reaction === true ? true : undefined,
            attack.allies as PartyHero[])?.available)
        || !optional(request.pushAllies, (selected) => pushing && !water && selected === true && (!isAreaDelivery(request.delivery) || request.delivery === 'aura'))
        || !optional(request.focus, (selected) => selected === true && typeof request.spell === 'string'
          && !!planLeagueFocus(focus, heroes.find(({ id }) => id === attacker)!, request.spell)?.next)
        || !optional(request.healingSteps, (steps) => integer(steps, 0, 18))) return
      // Earlier saves with a rolled Check keep the result they saw.
      if (attack.displacement !== undefined && (!integer(attack.displacement, 1, 4) || !attack.check
        || (pending.kind === 'weapon' ? attackIce || attackDoor || attackWeb || !displacedTarget(encounter, Number(request.target))
          : !displacedCast(encounter, request as CastRequest)))) return
      if (throwing ? !earthPoint(request.destination, encounter) || !leagueSpellProfile(encounter,
        readHero(attack.hero)!, request as CastRequest, attack.reaction === true ? true : undefined, heroes)?.available
        : request.destination !== undefined) return
      if (pending.kind === 'cast' && typeof request.spell === 'string' && !request.hostile && gearSpell(request.spell, request.mode)
        ? !record(request.gear) || !heroId(request.gear.owner) || !Array.isArray(request.gear.items) || request.gear.items.length > 19
          || !leagueSpellProfile(encounter, readHero(attack.hero)!, request as CastRequest,
            attack.reaction === true ? true : undefined, heroes)?.available
        : request.gear !== undefined) return
      if (attack.removedMagic !== undefined) return
      if (request.counter !== undefined) {
        if (pending.kind !== 'cast' || request.spell !== 'dispel' || request.counter !== true || request.magic !== undefined ||
          request.partyMagic !== undefined || request.damageSteps !== 0 || attack.damage || !exchange(resume, encounter) ||
          !counterOptions({ ...value, heroes } as LeagueBattle, resume as EnemyExchange).some(o =>
            o.available && o.hero === attacker && o.request.tap === request.tap && o.request.delivery === request.delivery && o.request.source === request.source
            && o.request.effectSteps === request.effectSteps && Array.isArray(request.targets)
            && request.targets.length === 1 && request.targets[0] === o.request.targets[0])) return
      } else if (pending.kind === 'cast' && request.spell === 'dispel') {
        const profile = leagueSpellProfile(encounter, readHero(attack.hero)!, request as CastRequest,
          attack.reaction === true ? true : undefined, heroes)
        if (request.partyMagic !== undefined && request.partyMagic !== true || attack.damage || profile?.kind !== 'damage' ||
          !profile.available || !dispelPlan({ ...value, heroes } as LeagueBattle, Number(attacker), request as CastRequest,
            profile.targets, profile.sheet.level + Number(request.effectSteps ?? 0)).length) return
      } else if (request.partyMagic !== undefined || request.magic !== undefined) return
      if (request.spell === 'disintegrate' && (request.mode === 'both' || request.hostile) &&
        !leagueSpellProfile(encounter, readHero(attack.hero)!, request as CastRequest, attack.reaction === true ? true : undefined, heroes)?.available) return
      if (request.spell === 'polymorph' && (!Array.isArray(attack.allies) || !leagueSpellProfile(encounter,
        readHero(attack.hero)!, request as CastRequest, attack.reaction === true ? true : undefined, attack.allies as PartyHero[])?.available)) return
      if (enflesh) {
        const petrified = leaguePetrifiedHeroes(value.effects as LeagueBattle['effects'], heroes)
        if (!petrified.length || !Array.isArray(attack.petrified) || attack.petrified.length !== petrified.length
          || !petrified.every((id) => (attack.petrified as unknown[]).includes(id)) || attack.damage !== undefined || attack.benefit !== undefined
          || !leagueSpellProfile(encounter, readHero(attack.hero)!, request as CastRequest, attack.reaction === true ? true : undefined,
            heroes, undefined, [], petrified)?.available) return
      } else if (attack.petrified !== undefined) return
      if (pending.kind === 'cast' && usesHitDice(request.spell) && (attack.damage || attack.benefit === 'damage'
        || !leagueSpellProfile(encounter, readHero(attack.hero)!, request as CastRequest, attack.reaction === true ? true : undefined,
          attack.allies as PartyHero[] | undefined)?.available)) return
      const missile = pending.kind === 'cast' && isLeagueMissile(request.spell, request.mode)
      if (missile) {
        const profile = leagueSpellProfile(encounter, readHero(attack.hero)!, request as CastRequest,
          attack.reaction === true ? true : undefined, attack.allies as PartyHero[] | undefined)
        if (profile?.kind !== 'damage' || !profile.available || !profile.bolts || attack.check || attack.benefit
          || attack.outcome !== (profile.antimagic ? 'fail' : 'pass')) return
        const hits = !profile.antimagic && profile.targets.some(({ weak, immune }) => weak || !immune)
        if (hits !== !!attack.damage) return
        if (hits) {
          if (!record(attack.damage) || !Array.isArray(attack.damage.groups)) return
          const [group] = attack.damage.groups
          if (!record(group) || !Array.isArray(group.dice) || group.dice.length !== profile.damage?.count
            || group.sides !== profile.damage?.sides) return
        }
      } else if (request.bolts !== undefined) return
      if (pending.kind === 'cast' && (request.spell === 'portal'
        ? attack.check || attack.outcome !== 'pass' : request.portal !== undefined)) return
      const summoning = castBeing(request.spell, request.mode)
      if (pending.kind === 'cast' && (summoning ? !Array.isArray(request.summons) ||
        request.mode !== 'both' && (attack.check || attack.outcome !== 'pass') ||
        !leagueSpellProfile(encounter, readHero(attack.hero)!, request as CastRequest, attack.reaction === true ? true : undefined, heroes)?.available
        : request.summons !== undefined)) return
      const emptyField = pending.kind === 'cast' && (summoning && request.mode !== 'both' || isSpellField(request.spell) || (request.spell === 'terraform' || request.spell === 'rust' && !request.willing) && request.mode === 'effect') && !attack.check && attack.outcome === 'pass'
      if (emptyField) {
        const profile = leagueSpellProfile(encounter, readHero(attack.hero)!, request as CastRequest,
          attack.reaction === true ? true : undefined, attack.allies as PartyHero[] | undefined)
        if (profile?.kind !== 'damage' || profile.targets.length || !profile.available || attack.damage || attack.benefit) return
      }
      const fireWithoutCheck = pending.kind === 'cast' && !attack.check && attack.outcome && leagueCastDamagesIce(request.spell, request.mode)
      if (fireWithoutCheck) {
        const profile = leagueSpellProfile(encounter, readHero(attack.hero)!, request as CastRequest,
          attack.reaction === true ? true : undefined, attack.allies as PartyHero[] | undefined)
        if (profile?.kind !== 'damage' || !profile.targets.every(({ kind }) => kind === 'ice') || !attack.damage || attack.benefit !== undefined) return
      }
      if (!optional(attack.check, checkRoll) || !optional(attack.damage, roll) || !optional(attack.pool, dicePool)
        || !optional(attack.outcome, outcome) || !optional(attack.benefit, (choice) => choice === 'luck' || choice === 'damage'
          || choice === 'effect' && pending.kind === 'cast' && (maintained && (upkeep?.spell === 'light' || upkeep?.spell === 'adhere' || isHazardousGround(upkeep?.spell) || upkeep?.spell === 'gas' || upkeep?.spell === 'zap' && upkeep.paralysis === true
            || upkeep?.spell === 'frostburn' && upkeep.intense === true) || request.mode === 'both' || request.mode === 'effect' || request.spell === 'morph' || request.spell === 'shrink' || request.spell === 'doom' || request.spell === 'guide' || request.spell === 'sleep' || soundSpell(request.spell) || isAffliction(request.spell)))
        || !!attack.damage !== !!attack.pool || (restoration ? attack.check !== undefined || attack.outcome !== 'pass'
          : !missile && attack.outcome && !attack.check && (!(pending.kind === 'weapon' && attack.comboBonus === 'bite' || pushing || water && !combinedFreeze || attackIce || attackDoor || attackWeb || emptyField || fireWithoutCheck) || attack.outcome !== 'pass'))
        || (attackIce || attackDoor || attackWeb) && (attack.check !== undefined || attack.benefit !== undefined || !!attack.outcome !== !!attack.damage)) return
      if (breathing) {
        const blessed = !!leagueBlessed({ ...value, heroes } as LeagueBattle, Number(attacker))
        if (attack.blessed !== (blessed || undefined) || (blessed && attack.check ? !integer(attack.blessing, 1, 4)
          : attack.blessing !== undefined) || !leagueBreathProfile(attack as LeagueSpellCast)) return
      } else if (attack.blessed !== undefined || attack.blessing !== undefined) return
      if (!breathing && pending.kind === 'cast' && attack.check && leagueHeroInAntimagic(encounter, Number(attacker))
        && (attack.benefit !== undefined || attack.damage !== undefined || attack.outcome && attack.outcome !== 'fail')) return
      if (!optional(pending.warding, (warding) => pending.kind === 'cast' && !!attack.damage && !!attack.outcome
        && record(warding) && warded.includes(warding.target as number) && Array.isArray(warding.resolved)
        && warding.resolved.length < warded.length && new Set(warding.resolved.map((item) => record(item) && item.target)).size === warding.resolved.length
        && warding.resolved.every((item) => record(item) && warded.includes(item.target as number) && item.target !== warding.target
          && optional(item.reduction, wardReduction))
        && (warding.ward === true || record(warding.ward) && heroId(warding.ward.caster)
          && integer(warding.ward.mana, 1, quickDiceCountLimit) && checkRoll(warding.ward.check)))) return
      if (pending.hex !== undefined && (pending.kind !== 'cast' || !pending.warding || typeof request.spell !== 'string'
        || !canHex(request.spell) || !encounter.enemies.some(enemy => enemy.id === pending.hex))) return
      const second = record(secondWeapons) && secondWeapons[String(attacker)]
      if (request.quickening !== undefined && (request.quickening !== true || pending.kind !== 'cast' || breathing
        || maintained || request.counter || attack.reaction || isBeastArea(request.spell)
        || !canQuicken({ ...value, heroes, pending: undefined } as LeagueBattle, Number(attacker))
        || !leagueSpellResolutionProfile(attack as LeagueSpellCast)?.available)) return
      const natural = pending.kind === 'cast' ? request.spell : request.weapon
      if (typeof natural === 'string' && natural.startsWith('beast-') &&
        beastRecharge((value.effects as LeagueBattle['effects'])[Number(attacker)], natural)) return
      if (pending.kind === 'cast' && isBeastArea(request.spell)) {
        if (value.phase !== 'heroes' || second && second !== feralAction || !!second !== !!attack.reaction
          || record(value.beastCombos) && value.beastCombos[String(attacker)] || !leagueBeastProfile(attack as LeagueSpellCast)) return
      } else if (second && (pending.kind !== 'weapon' || (second === feralAction ? typeof request.weapon !== 'string' || !request.weapon.startsWith('beast-') : request.weapon !== second) || attack.reaction !== true)) return
      if (value.phase === 'heroes') {
        const carried = holds?.some((hold) => hold.hero === attacker && hold.kind === 'action'
          && hold.round < encounter.time.round && hold.expires === encounter.time.round)
        if (resume !== undefined || attack.reaction !== undefined && (attack.reaction !== true || !carried && !second)) return
      } else if (attack.reaction !== true || !exchange(resume, encounter) || !record(resume)
        || (request.counter ? resume.reaction !== undefined : resume.reaction !== attack.hero.id) || resume.held === 'move') return
    } else return
  } else if (value.phase === 'enemies') return
  const battle = { ...value, heroes } as LeagueBattle
  if (!optional(value.packCheck, r => record(r) && heroId(r.caster) && integer(r.roll, 2, 12) && integer(r.target, 0)
    && typeof r.passed === 'boolean')) return
  if (!optional(value.lastOrder, r => record(r) && integer(r.being, 1) && integer(r.target, 1) && integer(r.damage, 0) && optional(r.precision, n => integer(n, 1))
    && optional(r.leadership, v => v === true && !r.mana) && integer(r.mana, 0, 1) && typeof r.hit === 'boolean' && integer(r.face, 1, 20) && integer(r.difficulty, -100))) return
  if (syncSummons(battle) !== battle || syncForgedGear(battle) !== battle) return
  if (encounter.enemies.some(e => e.conjured && (!heroId(e.conjured.caster) || e.conjured.object && !heroId(e.conjured.object.owner) ||
    !encounter.tokens.some(t => t.enemyId === e.id && t.side === 'party')))) return
  if (value.enchanted !== undefined && (!Array.isArray(value.enchanted) || !value.enchanted.length
    || value.enchanted.length > heroes.length || !value.enchanted.every(e => record(e) && heroId(e.owner) && heroId(e.caster)
      && optional(e.round, n => n === encounter.time.round))
    || new Set(value.enchanted.map(e => e.owner)).size !== value.enchanted.length || syncEnchantedGear(battle) !== battle)) return
  return battle
}
