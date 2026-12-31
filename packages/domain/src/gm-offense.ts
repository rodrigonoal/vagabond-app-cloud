import { extraTargetFocus, focusCost, paragonDiscount } from './spell-calculator'
import { winterTargetAllowed } from './gm-resolution'
import { winterArms, winterProtection, severArm } from './gm-winter'
import { bullyWeapon, wieldedBeing, reconcileGrapples } from './gm-grapple'
import { gmAttackFlank, gmFlankers, gmFlankVulnerable } from './gm-size'
import type { GmPoint } from './gm-grid'
import { raiseProfile, spellBodies } from './gm-spell-forms'
import { spellGround, syncSpellZones } from './gm-spell-zones'
import { narrativeSpells, spellVisual } from './gm-combat-effect'
import { gmIsAttack, gmProtectedArmor } from './gm-resolution'
import { heldThrow, releaseWeapon } from './gm-equipment'
import { resolveEnemyDeath } from './gm-remains'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { spellById } from './abilities'
import { spellConcentrationLimit, spellSupportsConcentration } from './concentration'
import { printedDamageRoll } from './attack-dice'
import type { GmTacticalAction } from './gm-action-range'
import type { CombatCue, CombatEffect } from './gm-combat-effect'
import { gmFormConditions, gmHeroForm } from './gm-druid'
import { gmBreath } from './gm-breath'
import { gmAttackDamageType, gmSpellDamageType } from './gm-hero-combat'
import {
  gmActionConsequences,
  gmDamageAfterProtection,
  gmHeroDamageDefense,
  gmMatchingRecipient,
  gmRecipientImmune,
  gmResolutionPreview,
  gmResolutionRecipients,
  newGmResolution,
  rollGmEnemyDamage,
} from './gm-resolution'
import type { GmResolutionDraft, GmResolutionRecipient } from './gm-resolution'
import { heldKey } from './weapon-magic'
import { gmParticipantMovement } from './gm-movement'
import { gmLimits, linkedToken, nextGmId, patchGmEncounter } from './gm-table'
import type {
  GmCondition,
  GmCountdownFace,
  GmEncounter,
  GmEnemy,
  GmHero,
  GmLink,
  GmTable,
  GmTimedEffect,
} from './gm-table'
import { gmFinishEffect, gmTacticalConditions } from './gm-tactical-events'
import { estimateSpell, type DeliveryId, type SpellMode, type TableCaster } from './spell-calculator'

export type DamageKind = CombatEffect['damageType']
export type Report = { roll?: number; difficulty?: number; modifier?: number; outcome?: GmResolutionDraft['outcome'] }
export type StrikeTarget = GmLink &
  Report & {
    name: string
    defense?: 'normal' | 'half' | 'immune' | 'weak' | 'absorb'
    armor?: number
    reduction?: number
    final?: number
    arm?: number
    wardPenalty?: number
    sunlight?: boolean
    condition?: GmCondition | 'none'
    duration?: number
    countdown?: GmCountdownFace
    secondary?: GmResolutionDraft['secondary']
    damage?: number
    bolts?: number
  }
export type StrikePart = { type: DamageKind; raw?: number; weak?: number; dice?: number }
export type Strike = Report & {
  preparation?: { token?:number; hand?:'left'|'right' }
  releaseFocus?: boolean
  aim?: GmPoint
  area?: GmPoint[]
  publicArea?: GmPoint[]
  portalExit?: GmPoint
  portalSide?: number
  water?: 'fill' | 'drain' | 'push'
  objectId?: number
  concentrate?: boolean
  beast?: string
  explosive?: boolean
  infect?: boolean
  recall?: boolean
  actor: GmLink
  action: GmTacticalAction
  targets: StrikeTarget[]
  parts: StrikePart[]
  delivery: DeliveryId
  deliverySteps?: number
  lineWidthSteps?: number
  lineHeightSteps?: number
  damageSteps?: number
  effectSteps?: number
  source?: number
  mode?: SpellMode
  mana?: number
  tap?: number
  arcaneSurge?: boolean
  quickening?: boolean
  favorSneak?: boolean
  mark?: boolean
  criticalEffect?: boolean
  piercing?: number
  bonus?: number
  relic?: boolean
  metal?: string
  exceptionTarget?: number
  resourcesOnly?: boolean
  manual?: boolean
  override?: boolean
}
export const isRestoration = (id?: string) => id === 'cure' || id === 'hymn'
export const attackIndex = (id: string) => /^(?:throw|weapon)-(\d+)$/.exec(id)?.[1]
export const spellOf = (action: GmTacticalAction) => (action.id.startsWith('spell-') ? action.id.slice(6) : undefined)
export function gmOffenseTargets(encounter: GmEncounter, heroes: readonly GmHero[], actor: GmLink, action?: GmTacticalAction) {
  if (action?.id === 'spell-raise') return encounter.enemies.flatMap(enemy => raiseProfile(enemy)
    ? [{ type:'creature' as const,id:enemy.id,name:enemy.name,participant:enemy,token:linkedToken(encounter,{type:'creature',id:enemy.id}) } as GmResolutionRecipient & { type:'creature' }] : [])
  return gmResolutionRecipients(encounter, heroes, actor.type === 'creature' ? actor.id : -1).filter(
    (r): r is GmResolutionRecipient & { type: GmLink['type'] } =>
      r.type !== 'marker' && !(r.participant && 'remains' in r.participant && r.participant.remains),
  )
}

export function startStrike(actor: GmLink, action: GmTacticalAction, delivery: DeliveryId, hero?: GmHero): Strike {
  const spell = spellOf(action)
  const rules = gmActionConsequences(action)
  const attack = action.id === 'draken-breath' ? gmBreath(hero) : hero?.combat?.attacks[Number(attackIndex(action.id))]
  const type = action.id.startsWith('bully-') ? 'blunt' :
    gmSpellDamageType(spell) ??
    rules.damageType ??
    (attack?.cone ? hero?.combat?.halfDamageType : undefined) ??
    (attack && gmAttackDamageType(attack.names)) ??
    'untyped'
  return {
    actor,
    action,
    delivery,
    targets: [],
    parts: [{ type }],
    ...(spell && actor.type === 'hero' && { outcome: 'pass' as const }),
    mode: spell && gmSpellDamageType(spell) &&
      !['gas','light','moon','terraform','kinesis','hand','sprout','fog','adhere','enflesh','goop','rust'].includes(spell)
      ? 'damage' : 'effect',
    piercing: attack?.piercing,
    metal: attack?.metal,
    relic: attack?.relic || !!action.attackBonus,
    bonus: hero ? (action.attackBonus ?? attack?.bonus) : undefined,
  }
}

export function gmCastCost(hero: GmHero, request: Strike) {
  const spellId = spellOf(request.action)
  const combat = hero.combat
  if (!spellId || !combat?.spells.includes(spellId)) return
  const source = combat.spellCasting?.find((entry) => entry.id === spellId)
  const selected = source?.checks[request.source ?? 0]
  const caster: TableCaster = {
    heroClass: { id: combat.classId },
    level: hero.level ?? 1,
    mana: hero.maxMana ?? null,
    hp: hero.hp,
    castMax: combat.castMax ?? hero.maxMana ?? null,
    countPerk: (id) => combat.perks.filter((k) => k === id).length,
    instrument: !!combat.instrument,
    gear: { castingEquipment: { ready: combat.handsReady !== false }, relicSpellDamage: combat.spellBonus },
    known: [{ id: spellId, discount: source?.deliveryDiscount, elven: !!selected?.discount }],
  }
  const { delivery, damageSteps, effectSteps, tap } = request
  const deliverySteps =
    delivery === 'remote'
      ? Math.max(0, request.targets.length - 1)
      : request.deliverySteps
  return estimateSpell(
    caster,
    {
      spellId,
      delivery,
      deliverySteps,
      damageSteps,
      effectSteps,
      lineWidthSteps: request.lineWidthSteps,
      lineHeightSteps: request.lineHeightSteps,
      mode: request.mode ?? 'damage',
      hpPayment: tap,
      arcaneSurge: request.arcaneSurge,
      quickening: request.quickening,
      elvenDiscount: !!selected?.discount,
    },
    { currentMana: hero.mana, conditionIds: hero.conditions.filter((c) => c !== 'fatigued') },
  )
}

const absorb: Record<string, DamageKind> = {
  'golem-iron': 'fire',
  'golem-clay': 'acid',
  'golem-flesh': 'shock',
  'shambling-mound': 'shock',
}

function protection(recipient: GmResolutionRecipient, part: StrikePart, strike: Strike) {
  const type = part.type === 'untyped' ? undefined : part.type
  if (recipient.type === 'hero') {
    const { defense, half } = gmHeroDamageDefense(recipient.participant as GmHero, recipient.form, type, strike.relic)
    return { ...defense, half, absorb: false }
  }
  const enemy = recipient.participant as GmEnemy
  const profile = gmReferenceProfileById.get(enemy.profileId ?? '')
  const physical = type === 'slash' || type === 'blunt' || type === 'pierce'
  const matches = (list?: string) =>
    !!type &&
    !!list
      ?.toLowerCase()
      .split(/[,;]\s*/)
      .some((key) => {
        if (key === type || (key === 'fogo' && type === 'fire')) return true
        if (!physical) return false
        if (/silvered|prateadas/.test(key)) return strike.metal === 'silver'
        if (key === 'adamant weapons') return strike.metal === 'adamant'
        if (key.includes('ferro frio')) return strike.metal === 'cold-iron'
        if (key === 'damage from axes') return /axe/i.test(strike.action.names[1])
        if (key === 'physical') return true
        return (
          !strike.relic &&
          (key === type + ' from non-relics' ||
            key.startsWith('physical from non-relics') ||
            key.startsWith('physical from weapons weaker'))
        )
      })
  return {
    immune: !!enemy.raisedBy && type === 'poison' || matches(profile?.stats.Immune),
    weak: !!enemy.raisedBy && strike.metal==='silver' || matches(profile?.stats.Weak),
    half: enemy.profileId === 'snallygaster' && type === 'poison',
    absorb: !!enemy.profileId && absorb[enemy.profileId] === type && !!type,
    reduction: 0,
  }
}

function reported(report: Report, difficulty?: number | null, critical = 20) {
  if (report.outcome) return report.outcome
  const dc = report.difficulty ?? difficulty
  if (report.roll === undefined || dc == null) return
  if (report.roll >= critical) return 'critical'
  if (report.roll + (report.modifier ?? 0) < dc) return 'fail'
  return 'pass'
}

const numberOK = (n: number | undefined, min = 0) =>
  n === undefined || (Number.isInteger(n) && n >= min && n <= gmLimits.number)
const validReport = (r: Report) =>
  numberOK(r.roll, 1) &&
  (r.roll ?? 1) <= 20 &&
  numberOK(r.difficulty, -gmLimits.number) &&
  numberOK(r.modifier, -gmLimits.number)

export function reviewStrike(encounter: GmEncounter, heroes: readonly GmHero[], strike: Strike) {
  const { actor, action, targets, parts } = strike
  const player = actor.type === 'hero'
  const hero = player
    ? heroes.find((h) => h.id === actor.id && !h.archived && encounter.heroIds.includes(h.id))
    : undefined
  const enemy = !player ? encounter.enemies.find((e) => e.id === actor.id) : undefined
  const caster = hero ?? enemy
  if (
    !caster ||
    (player && (hero?.combat?.fatigue ?? 0) >= 5) ||
    (strike.manual && action.id !== 'direct') ||
    caster.hp === 0 ||
    !parts.length ||
    !validReport(strike) ||
    ![strike.tap, strike.mana, strike.piercing, strike.damageSteps, strike.effectSteps, strike.deliverySteps].every(
      (v) => numberOK(v),
    ) ||
    !numberOK(strike.bonus, -gmLimits.number) ||
    !parts.every((p) => numberOK(p.raw) && numberOK(p.weak, 1) && numberOK(p.dice, 1))
  )
    return
  const source = linkedToken(encounter, actor)
  const combat = hero?.combat
  const spell = spellOf(action)
  const checks = combat?.spellCasting?.find((entry) => entry.id === spell)?.checks
  const grip = source && player ? wieldedBeing(encounter, heroes, source.id) : undefined
  const maul = action.id.startsWith('bully-') ? grip : undefined
  if (action.id.startsWith('bully-') && (!maul || action.id !== 'bully-' + maul.held.id || targets.length > 1 || parts[0].type !== 'blunt')) return
  if (grip && attackIndex(action.id) !== undefined) return
  const breath = action.id === 'draken-breath'
  const equipped = combat?.attacks[Number(attackIndex(action.id))]
  const singleAttack = source && equipped && !strike.manual && !spell && !breath && targets.length === 1
  const sneakDice = singleAttack && !source.sneakSpent && (equipped.sneak || equipped.ranged) ? combat?.sneakDice : undefined
  const canMark = !!(singleAttack && targets[0].type === 'creature' && (combat?.hunter || combat?.classId === 'hunter'))
  if ((strike.favorSneak && !sneakDice) || (strike.mark && !canMark)) return
  const weapon = breath ? gmBreath(hero) : maul ? bullyWeapon(maul.hero) : combat?.attacks[Number(attackIndex(action.id))]
  if (breath ? !weapon || !combat?.breathPrepared || hero?.conditions.includes('incapacitated') : weapon?.cone) return
  if(action.weapon && action.weapon!==weapon?.weapon)return
  const cards = combat?.perks.includes('cardistry') && /card|deck|tarot|baralho/i.test((action.weapon ?? '') + action.names.join(' '))
  const release = hero && action.id.startsWith('throw-') && !cards ? heldThrow(hero,Number(attackIndex(action.id))) : undefined
  if(action.weapon && action.id.startsWith('throw-') && !cards && !release)return
  const magic = !!spell || action.kind === 'cast'
  const restore = isRestoration(spell)
  const effect = !!spell && strike.mode !== 'damage'
  const missile = effect && spell === 'missile'
  const rules = gmActionConsequences(action)
  const cast = hero && spell ? gmCastCost(hero, strike) : undefined
  if (spell && !cast) return
  const preparing = !!strike.preparation
  const focus=source?.spellFocus?.find(item=>item.spell===spell)
  const glyph=focus?.glyph===undefined ? undefined : encounter.overlays?.find(area=>area.id===focus.glyph && area.tool==='glyph')
  const holderCombat=focus?.holder===undefined ? undefined : heroes.find(item=>item.id===focus.holder)?.combat
  const aura=strike.releaseFocus && strike.delivery==='aura' ? focus?.aura : undefined
  const releasing=strike.releaseFocus && !preparing && !!focus && (aura ? strike.mode===focus.mode && !strike.concentrate && strike.mana===undefined &&
    (strike.deliverySteps??0)===aura.deliverySteps && (strike.effectSteps??0)===aura.effectSteps : strike.delivery==='glyph' ? !!glyph &&
    strike.aim?.x===glyph.origin.x && strike.aim?.y===glyph.origin.y : strike.delivery==='imbue' && !!focus.weapon &&
    [heldKey(holderCombat?.loadout?.left),heldKey(holderCombat?.loadout?.right)].includes(focus.weapon) &&
    !!holderCombat?.weaponMagic?.some(entry=>entry.weapon===focus.weapon && entry.spell===spell))
  if (strike.releaseFocus && !releasing) return
  const entry=spell && spellById.get(spell)
  const maintaining=!!(preparing || strike.concentrate && entry && spellSupportsConcentration(entry,strike.delivery))
  const limit=spellConcentrationLimit({level:hero?.level??1,heroClass:{id:combat?.classId}})
  const focusFull=maintaining && (!!focus || (source?.spellFocus?.length??0)>=limit)
  const slots = combat?.loadout
  const imbued = spell && strike.delivery === 'imbue' && !preparing && combat?.weaponMagic?.some(entry =>
    entry.spell === spell && [heldKey(slots?.left),heldKey(slots?.right)].includes(entry.weapon))
  const canSurge = !!(imbued && combat?.classId === 'magus' && (hero?.level ?? 0) >= 4 && source &&
    source.surgeRound !== encounter.time.round && targets.length === 1 && !strike.resourcesOnly)
  const move = combat?.classId === 'sorcerer' && source ? gmParticipantMovement(source,hero) : undefined
  const canQuicken = !!(spell && move && source && (hero?.level ?? 0) >= 2 && !preparing && !cast?.prep &&
    !move.unable && move.effective !== 0 && !(source.movement?.enabled && source.movement.spent) &&
    source.quickeningRound !== encounter.time.round && !strike.resourcesOnly)
  if ((strike.arcaneSurge && !canSurge) || (strike.quickening && !canQuicken) ||
      ((strike.arcaneSurge || strike.quickening) && strike.mana !== undefined)) return
  const holder = preparing ? encounter.tokens.find(t=>t.id===strike.preparation?.token)?.heroId : undefined
  const kit = heroes.find(h=>h.id===holder)?.combat?.loadout
  const weaponKey = kit && heldKey(strike.preparation?.hand ? kit[strike.preparation.hand] : kit.right ?? kit.left)
  if (preparing && (!strike.resourcesOnly || !cast?.prep)) return
  const preparationValid = !preparing || (strike.delivery==='glyph'
    ? strike.aim && strike.aim.x>=0 && strike.aim.y>=0 && strike.aim.x<encounter.columns && strike.aim.y<encounter.rows &&
      (encounter.overlays?.length??0)<gmLimits.overlays && !encounter.overlays?.some(o=>o.tool==='glyph' &&
        Math.max(Math.abs(o.origin.x-strike.aim!.x),Math.abs(o.origin.y-strike.aim!.y))<=1)
    : strike.delivery==='imbue' && !!weaponKey && /-\d+$/.test(weaponKey))
  const contested = strike.delivery==='aura' && targets.some(target=>target.type==='creature' &&
    encounter.enemies.some(enemy=>enemy.id===target.id && !enemy.raisedBy && enemy.kind!=='npc') &&
    (encounter.tokens.find(token=>token.enemyId===target.id)?.side??'opposition')==='opposition')
  const paid = aura?.paidRound===encounter.time.round
  const previous = paid ? aura?.wardTargets??[] : []
  const wardTargets = strike.delivery==='aura' && effect && extraTargetFocus(spell) ? [...new Set([...previous,...targets.flatMap(target=>{
    const token=linkedToken(encounter,target)
    return token ? [token.id] : []
  })])] : undefined
  const discount = strike.delivery === 'aura' ? paragonDiscount(combat?.classId, hero?.level ?? 1) : 0
  const initialFocus = spell && maintaining && !preparing && effect && extraTargetFocus(spell)
    ? focusCost(spell, targets.length, false, discount) : 0
  const upkeep = spell && aura ? Math.max(0,
    focusCost(spell, wardTargets?.length ?? 0, contested || !!(paid && aura.contested), discount)
      - (paid ? focusCost(spell, previous.length, !!aura.contested, discount) : 0)) : 0
  const mana = strike.mana ?? (aura ? upkeep + (strike.damageSteps??0) :
    initialFocus + (preparing ? 0 : cast?.cast.mana ?? 0) + (imbued || releasing ? 0 : cast?.prep?.mana ?? 0))
  const tap = strike.tap ?? 0
  const difficulty =
    strike.difficulty ??
    (spell
      ? (checks?.[strike.source ?? 0]?.difficulty ?? combat?.castCheck?.difficulty)
      : action.id.startsWith('beast-')
        ? combat?.castCheck?.difficulty
        : weapon?.difficulty)
  const check = restore || missile || strike.manual ? 'pass' : reported(spell && strike.roll !== undefined ? {...strike,outcome:undefined} : strike, difficulty, weapon?.crit)
  const consumes = mana > 0 || tap > 0
  const insufficient = consumes && (!hero || mana > (hero.mana ?? 0) || tap > (hero.hp ?? 0))
  const daily = /([0-9]+)\/Day/i.exec(action.header ?? '')
  const spent = enemy?.dailyUses?.find((u) => u.action === action.id)?.spent ?? 0
  const limited =
    !!enemy?.recharges?.some((r) => r.action === action.id) ||
    (!!daily && spent >= Number(daily[1])) ||
    (!!cast &&
      (!preparing && (aura ? mana > (combat?.castMax??0) : cast.cast.exceedsLimit) || !imbued && !releasing && !!cast.prep?.exceedsLimit || !cast.handsReady || !!cast.prohibitingConditions.length))
  const deals = restore
    ? false
    : spell
      ? !!cast?.damageDice
      : player || rules.dealsHp || action.id === 'manual' || parts[0].raw !== undefined
  const attack = !strike.manual && !restore && (!!weapon || gmIsAttack(action))
  const hindered =
    attack && !weapon?.cleave && source && gmFlankVulnerable(hero) && gmFlankers(encounter, source, heroes).length > 0
  const recipients = gmOffenseTargets(encounter, heroes, actor, action)
  const conditions = hero ? gmFormConditions(hero.conditions, gmHeroForm(encounter, hero.id)) : caster.conditions
  const seen = new Set<string>()
  // A single reported hit. Both bodies resolve their own armor, weaknesses and death rules.
  const collateral: StrikeTarget | undefined = maul && targets.length && check && check !== 'fail' ? {
    ...(maul.held.heroId !== undefined ? { type: 'hero', id: maul.held.heroId } : { type: 'creature', id: maul.held.enemyId! }),
    name: maul.being.name, damage: targets[0].damage,
  } : undefined
  const canInfect = player && weapon && 'bite' in weapon && weapon.bite && source && !source.biteSpent && !strike.manual
  const victims = collateral ? [...targets, collateral] : targets
  const rows = victims.map((target) => {
    const recipient = gmMatchingRecipient(recipients, target)
    const entity = recipient?.participant
    const key = target.type + '-' + target.id
    if (
      !recipient ||
      (maul && target !== collateral && (recipient.token === maul.carrier || recipient.token === maul.held)) ||
      !entity ||
      seen.has(key) ||
      !validReport(target) || !numberOK(target.wardPenalty) || (target.wardPenalty??0)>4 ||
      !numberOK(target.armor, -gmLimits.number) ||
      ![target.damage, target.reduction, target.final].every((v) => numberOK(v)) ||
      !numberOK(target.duration, 1)
    )
      return
    seen.add(key)
    const monster = target.type === 'creature' ? (entity as GmEnemy) : undefined
    const profile = gmReferenceProfileById.get(monster?.profileId ?? '')
    const text = profile?.actions.join(' ') ?? ''
    const magicWard = magic && (monster?.profileId==='titio-homem-de-ferro' || monster?.profileId==='titio-doce')
    if (target.arm && (!monster || !winterArms(monster).includes(target.arm))) return
    const armTarget = monster && target.arm && winterArms(monster).includes(target.arm) ? target.arm : undefined
    const armPenalty = armTarget ? (monster?.profileId==='titio-boneco'?1:3) : 0
    const ward = magicWard ? target.wardPenalty??0 : magic ? Number(/Magic Ward [IVX]+:.*?difficulty by (\d+)/i.exec(text)?.[1] ?? 0) : 0
    const defense =
      enemy &&
      gmResolutionPreview(
        {
          ...newGmResolution(action, 'preview'),
          ...target,
          damage: undefined,
          target,
          reduction: 0,
          modifier: target.modifier ?? 0,
          defense: 'save',
        },
        action,
        enemy,
        recipient,
      )
    const outcome = player
      ? strike.outcome && strike.roll === undefined || restore || !(ward+armPenalty) || difficulty == null || missile || check==='critical'
        ? check
        : (strike.roll ?? 0) + (strike.modifier ?? 0) < difficulty + ward + armPenalty && strike.roll !== undefined
          ? 'fail'
          : check
      : strike.manual
        ? 'fail'
        : defense?.outcome
    const hit = !!outcome && (player ? outcome !== 'fail' : outcome === 'fail' || !!defense?.halfDamage)
    const hp =
      entity.hp == null ? null : Math.max(0, entity.hp - (hero?.id === target.id && target.type === 'hero' ? tap : 0))
    const flankers = target !== collateral && attack && recipient.token ? gmAttackFlank(encounter, heroes, source, recipient.token) : []
    const vulnerable = !!flankers.length && gmFlankVulnerable(target.type === 'hero' ? (entity as GmHero) : undefined)
    let extra = flankers.length ? 2 : 0
    const primary = parts[0]
    const armor = target.armor ?? gmProtectedArmor(entity)
    const details = parts.map((p, i) => {
      const auto = protection(recipient, p, strike)
      const mode = restore ? 'normal' : i === 0 ? target.defense : undefined
      const weak = mode ? mode === 'weak' : auto.weak
      const absorbed = mode ? mode === 'absorb' : auto.absorb && !weak
      const immune = mode ? mode === 'immune' : auto.immune && !weak && !absorbed
      const half = mode ? mode === 'half' : auto.half
      const needed = hit && deals && (!immune || restore)
      const raw = i === 0 ? (target.damage ?? (missile && targets.length > 1 ? undefined : p.raw)) : p.raw
      const missing = needed && (raw === undefined || (!restore && weak && p.weak === undefined))
      const dice =
        p.dice ??
        (i ? 1 : (cast?.damageDice?.count ?? (rules.damageDice || printedDamageRoll(weapon?.damage)?.count || 1)))
      const rage =
        (target.type === 'hero' && (entity as GmHero).combat?.rageReduction) ||
        (monster?.profileId === 'berserker' && entity.conditions.includes('berserk'))
      const penalty = !restore && conditions.includes('frightened') ? 2 * (dice + Number(weak)) : 0
      const flank = needed && !absorbed && !immune ? extra : 0
      extra -= flank
      const bonus = (!i ? (strike.bonus ?? cast?.damageDice?.bonus ?? 0) : 0) + flank
      const base = needed ? Math.max(0, (raw ?? 0) + (weak && !restore ? (p.weak ?? 0) : 0) + bonus - penalty) : 0
      const reduction = restore || !base ? 0 : auto.reduction + (rage ? dice : 0)
      const amount = Math.max(0, base - reduction)
      return {
        type: p.type,
        raw,
        needed,
        missing,
        bonus,
        penalty,
        perDieReduction: !!rage,
        weak,
        immune,
        absorbed,
        half,
        base,
        reduction,
        amount,
      }
    })
    const damaging = details.filter((d) => !d.immune && !d.absorbed && !restore)
    const weak = damaging.some((d) => d.weak)
    const blocked = details.every((d) => d.immune)
    const gain = details.reduce((sum, d) => sum + (restore || d.absorbed ? d.amount : 0), 0)
    // A weak component ignores protection. Charge armor just once against the remaining components.
    const sneak = strike.favorSneak && hit && target !== collateral ? sneakDice : undefined
    const rating = Math.min(armor, 0) + Math.max(0, armor - (strike.piercing ?? 0) - (sneak ?? 0))
    const shield = damaging.some((d) => !d.weak) && hit && deals ? rating : 0
    const afterSave = (n: number) => (defense?.halfDamage ? Math.floor(n / 2) : n)
    const reduced = (list: typeof details, applies: boolean) => {
      const normal = list.filter((d) => !d.half)
      const resistant = list.filter((d) => d.half)
      const adjusted = (group: typeof details) =>
        Math.max(
          0,
          afterSave(group.reduce((sum, d) => sum + d.base, 0)) - group.reduce((sum, d) => sum + d.reduction, 0),
        )
      const normalAmount = adjusted(normal)
      const halfAmount = adjusted(resistant)
      const cost = applies ? shield : 0
      return normal.length
        ? gmDamageAfterProtection(normalAmount, cost, 0) +
            Math.floor(Math.max(0, halfAmount - Math.max(0, cost - normalAmount)) / 2)
        : Math.floor(gmDamageAfterProtection(halfAmount, cost, 0) / 2)
    }
    const total = (components: typeof damaging) =>
      reduced(
        components.filter((d) => !d.weak),
        true,
      ) +
      reduced(
        components.filter((d) => d.weak),
        false,
      )
    const before = total(damaging)
    const dealt = hit && deals ? Math.max(0, before - (target.reduction ?? 0)) : 0
    const precision = dealt > 0 && !restore && target.type === 'creature' && combat?.classId === 'hunter'
      && (source?.markedEnemy === target.id || strike.mark && target !== collateral) ? Math.floor((hero?.level ?? 1) / 4) : 0
    const damage = dealt + precision
    const zombie = monster?.profileId === 'zombie-boomer' || /\bZombie: It can't be reduced below 1 HP/i.test(text)
    const winterFloor = winterProtection(encounter,monster) || (monster?.profileId==='titio-quebra-nozes' && !weak && !target.sunlight && !monster.winter?.sunlight && !(player&&outcome==='critical'))
    const floor =
      winterFloor || monster?.profileId === 'angel' ||
      (!weak && (monster?.profileId === 'troll' || (zombie && !target.sunlight && !(player && outcome === 'critical'))))
    const healing = restore || (gain > 0 && !damage)
    const change = hit && deals ? (target.final !== undefined ? (healing ? target.final : -target.final) : gain - damage) : 0
    const cureDisease = monster?.profileId==='titio-geleia' && spell==='cure' && hit
    const next = cureDisease ? 0 :
      hp == null
        ? null
        : Math.max(
            floor && hp > 0 && (winterFloor || target.final === undefined) ? 1 : 0,
            Math.min(entity.maxHp ?? gmLimits.number, hp + change),
          )
    // For mixed hits, ignore trailing components that added no damage after protection.
    let type = primary.type
    if (monster && hp && next === 0) {
      for (let i = damaging.length - 1; i >= 0; i--) {
        if (damaging[i].amount > 0 && total(damaging.slice(0, i)) < before) {
          type = damaging[i].type
          break
        }
      }
    }
    const critical = player && outcome === 'critical' && strike.criticalEffect !== false
    const specialStatus = enemy && /and (Burning|Dazed) \(Cd4, or Cd6 if failed as a 1\)/.exec(action.procedure ?? '')
    const standard: GmCondition | undefined = specialStatus
      ? specialStatus[1] === 'Burning'
        ? 'burning'
        : 'dazed'
      : effect && spell === 'fade' ? 'invisible'
      : effect && (spell === 'burn' || spell === 'frostburn')
        ? 'burning'
        : effect && spell === 'zap'
          ? critical
            ? 'paralyzed'
            : 'dazed'
          : effect && spell === 'color'
            ? 'blinded'
            : effect && spell === 'charm'
              ? 'charmed'
              : effect && spell === 'fear'
                ? 'frightened'
                : effect && spell === 'confuse'
                  ? 'confused'
                  : effect && spell === 'apoplex'
                    ? 'berserk'
                    : defense?.condition
    const infection = !!canInfect && strike.infect && target === targets[0] && change < 0 && hp != null && next != null && next < hp && !target.condition
    const chosen = infection ? 'sickened' : target.condition === 'none' ? undefined : (target.condition ?? standard)
    const immune = chosen && gmRecipientImmune(recipient, chosen)
    const applied = hit && (!blocked || target.final !== undefined) && !details[0].absorbed &&
      (!['burn','zap','frostburn'].includes(spell ?? '') || !details[0].immune)
    const condition =
      applied && !immune && (!defense?.halfDamage || outcome === 'fail' || target.condition) ? chosen : undefined
    const cleanup: GmCondition[] =
      applied && spell === 'cure'
        ? ['blinded', 'sickened']
        : applied && spell === 'hymn'
          ? ['berserk', 'frightened']
          : []
    const slow =
      applied && effect && (spell === 'freeze' || (spell === 'frostburn' && !critical)) && target.condition !== 'none'
    const timed: GmTimedEffect[] = []
    const countdown = infection ? 4 :
      target.countdown ??
      (!target.duration && condition && condition === standard
        ? specialStatus
          ? target.roll === 1
            ? 6
            : 4
          : spell === 'burn' || spell === 'frostburn'
            ? critical
              ? 6
              : 4
            : defense?.rules.duration ?? rules.duration
        : undefined)
    if (condition && (countdown || target.duration || effect)) {
      const continualCharm = spell === 'charm' && condition === 'charmed' && critical
      const sustained = effect && (continualCharm || (maintaining || aura) && (
        spell === 'fade' && condition === 'invisible' || spell === 'charm' && condition === 'charmed'))
      timed.push({
        id: 1,
        name: '',
        condition,
        ...(enemy?.profileId==='zombie-boomer' && condition==='sickened' && countdown &&
          { name:'Enjoado · dano', sicknessDamage:{interval:1 as const,untilRoll:1} }),
        ...(source && effect && spell === 'fade' && condition === 'invisible' && { fadeCaster: source.id }),
        ...(source && effect && spell === 'charm' && condition === 'charmed' && { charmCaster: source.id, ...(continualCharm && { continualCharm: true as const }) }),
        ...(spell==='frostburn' && condition==='burning' && {frostburn:true as const}),
        endsCondition:
          !entity.conditions.includes(condition) ||
          !!entity.effects?.some((e) => e.condition === condition && e.endsCondition),
        timing: sustained ? 'manual' : countdown && condition === 'burning' ? 'turn-start' : rules.timing,
        ...(!sustained && (countdown ? { die: countdown } : { remaining: target.duration ?? 1 })),
      })
    }
    if (applied && effect && spell === 'leech' && hp!=null && next!=null && hp>next)
      timed.push({ id: 1, name: 'Envelhecimento · 1d6 + '+(hp-next)+' anos', timing: 'shift', remaining: 1 })
    if (applied && effect && spell === 'ward' && hero)
      timed.push({ id: 1, name: 'Escudo Arcano · +1', timing: 'round', remaining: 1, wardCaster: hero.id })
    if (applied && effect && spell === 'blink' && source && !preparing)
      timed.push({ id: 1, name: spellById.get(spell)!.name, blinkCaster: source.id,
        ...(maintaining || aura ? {timing:'manual' as const} : {timing:'round' as const, remaining:1}) })
    if (slow || cleanup.length)
      timed.push({
        id: 1,
        name: spellById.get(spell!)!.name,
        timing: 'round',
        remaining: 1,
        ...(cleanup.length ? { immunities: cleanup } : { speedPenalty: 10 }),
      })
    const update = <T extends GmHero | GmEnemy>(current: T): T => {
      let result = cleanup.length
        ? gmTacticalConditions(
            current,
            current.conditions.filter((id) => !cleanup.includes(id)),
          )
        : current
      if (source && hp != null && next != null && hp > next) {
        for (const fx of result.effects ?? []) {
          if (fx.charmCaster === source.id) result = gmFinishEffect(result, fx, undefined, true)
        }
      }
      if (condition && !result.conditions.includes(condition))
        result = { ...result, conditions: [...result.conditions, condition] }
      for (const fx of timed) {
        const active = result.effects ?? []
        result = { ...result, effects: [...active, { ...fx, id: nextGmId(active) }] }
      }
      if (armTarget && hp!=null && next!=null && hp-next >= (monster?.profileId==='titio-boneco'?2:6) && 'attacks' in result)
        return {...severArm(result,armTarget),hp:next} as T
      return { ...result, hp: next, ...('remains' in result && next && { remains: undefined }) }
    }
    const special = damaging.some((d) => d.reduction || d.half) || defense?.halfDamage || !!target.reduction
    const result: CombatEffect['result'] = !hit
      ? 'miss'
      : target.final !== undefined
        ? !target.final
          ? 'contact'
          : healing
            ? 'absorb'
            : 'damage'
        : healing
          ? 'absorb'
          : blocked
            ? 'immune'
            : weak
              ? 'weak'
              : special
                ? 'resist'
                : damage
                  ? 'damage'
                  : 'contact'
    const unresolved =
      !!(magicWard && player && strike.roll!==undefined && !target.wardPenalty && !missile && !restore) ||
      !!(enemy && !winterTargetAllowed(encounter,enemy,action,recipient)) ||
      !outcome ||
      details.some((d) => d.missing) ||
      (defense?.needsSecondary && !target.condition) ||
      (entity.effects?.length ?? 0) + timed.length > gmLimits.counters ||
      (deals && hit && hp == null)
    return {
      cleansed: cleanup.some(status => entity.conditions.includes(status)),
      sneak, infected: infection && condition === "sickened", target, flankers, vulnerable, hindered, magicWard, armPenalty,
      hp,
      next,
      damage,
      gain,
      outcome,
      result,
      details,
      shield,
      ward,
      zombie,
      floor,
      condition,
      immune,
      cleanup,
      slow,
      countdown,
      defense,
      unresolved,
      update,
      hit,
      token: recipient.token,
      type,
    }
  })
  const results = rows.filter((r): r is NonNullable<typeof r> => !!r)
  const recovered =
    spell === 'leech' && effect && hero?.hp != null
      ? Math.min(
          Math.max(0, (hero.maxHp ?? gmLimits.number) - hero.hp + tap),
          results.reduce(
            (total, row) =>
              total + (row.hp != null && row.next != null ? Math.floor(Math.max(0, row.hp - row.next) / 2) : 0),
            0,
          ),
        )
      : 0
  const refund =
    spell &&
    !strike.resourcesOnly && combat?.perks.includes('quality-assurance') &&
    strike.mode === 'damage' &&
    results.every((r) => r.next === r.hp)
      ? Math.floor(mana / 2)
      : 0
  const cost = mana - refund
  const resourcesOnly = strike.resourcesOnly === true
  if (resourcesOnly && (!spell || targets.length || !check || !player)) return
  const bodySpell = !resourcesOnly && (spell === 'raise' || spell === 'polymorph')
  const bodies = bodySpell && hero && spellBodies(encounter,heroes,hero,{...strike,targets: strike.targets.filter(t=>results.some(r=>r.target===t && r.hit))})
  const groundSpell = !resourcesOnly && effect && (spell === 'gas' || spell === 'aqua' || spell === 'portal')
  const ground = groundSpell && spellGround(encounter, heroes, {...strike,outcome:check})
  const allocations = missile && !resourcesOnly ? targets.map(target => target.bolts ?? 1) : []
  if (allocations.length) allocations[0] = (cast?.damageDice?.count ?? 0) - allocations.slice(1).reduce((sum,count) => sum+count,0)
  const ready = preparationValid && (!focusFull || check==='fail') &&
    (!bodySpell || check==='fail' || !!bodies) && (!groundSpell || !!ground && !!check) &&
    allocations.every(count => Number.isSafeInteger(count) && count > 0) &&
    (targets.length > 0 || groundSpell && !deals || resourcesOnly) &&
    (!strike.exceptionTarget || resourcesOnly) &&
    victims.length === results.length &&
    !insufficient &&
    (!limited || strike.override) &&
    results.every((r) => !r.unresolved)
  return {
    collateral: collateral && results.find(row => row.target === collateral),
    bodies: check && check !== 'fail' ? bodies : undefined, ready: !!ready, ground: check && check !== 'fail' ? ground : undefined,
    recovered, allocations, preparationValid, holder, weaponKey, focusFull, maintaining, glyph, aura, upkeep, wardTargets, contested: contested || !!(paid && aura?.contested),
    caster,
    check,
    difficulty,
    cost,
    mana,
    refund,
    tap,
    cast,
    insufficient,
    limited,
    deals,
    restore,
    rules,
    canInfect, weapon, release, sneakDice, canMark, markBenefit: equipped?.markBenefit,
    canSurge, canQuicken, move,
    checks,
    spell,
    source,
    results,
  }
}

// One damage roll per enemy action, shared by its targets. Only the primary component
// has a printed dice pool. Extra components and all player rolls come from the table.
export function prepareEnemyStrike(
  encounter: GmEncounter,
  heroes: readonly GmHero[],
  next: Strike,
  previous?: Strike,
  reroll = false,
): Strike {
  if (next.actor.type !== 'creature' || !next.targets.length) return next
  const review = reviewStrike(encounter, heroes, next)
  if (!review?.rules.pool) return next
  const [first, ...others] = next.parts
  const needs = review.results.filter((r) => r.details[0].needed)
  const before = previous && reviewStrike(encounter, heroes, previous)?.results.filter((r) => r.details[0].needed)
  const rollBase =
    needs.some((r) => r.target.damage === undefined) &&
    (reroll || (first.raw === undefined && !before?.some((r) => r.target.damage === undefined)))
  const rollWeak =
    needs.some((r) => r.details[0].weak) &&
    (reroll || (first.weak === undefined && !before?.some((r) => r.details[0].weak)))
  const raw = rollBase ? (reroll ? undefined : review.rules.average) ?? rollGmEnemyDamage(next.action) : first.raw
  const weak = rollWeak ? rollGmEnemyDamage(next.action, true) : first.weak
  return { ...next, parts: [{ ...first, raw, weak }, ...others] }
}

// Each preview belongs to one immutable desk snapshot. Reapplying it on a later
// revision, including a cloud replacement, is a no-op. Effects are never saved.
export function endSpellFocus(table:GmTable, sessionId:number, board:GmEncounter, actor:number, spell:string) {
  const source=board.tokens.find(token=>token.heroId===actor)
  const focus=source?.spellFocus?.find(item=>item.spell===spell)
  if (!source || !focus || !table.sessions.some(session=>session.id===sessionId && session.encounters.includes(board))) return table
  const releaseEffect = <T extends GmHero | GmEnemy>(participant: T): T => {
    for (const effect of participant.effects ?? []) {
      if (effect.timing === 'manual' && (spell === 'blink' && effect.blinkCaster === source.id
        || spell === 'fade' && effect.fadeCaster === source.id || spell === 'charm' && !effect.continualCharm && effect.charmCaster === source.id)) {
        participant = gmFinishEffect(participant, effect, undefined, true)
      }
    }
    return participant
  }
  const heroes=table.heroes.map(releaseEffect).map(hero=>{
    if (hero.id!==focus.holder || !hero.combat?.weaponMagic) return hero
    const weaponMagic=hero.combat.weaponMagic.flatMap(entry=>{
      if (entry.weapon!==focus.weapon || entry.spell!==spell) return [entry]
      const {spell:removed,...rest}=entry
      return Object.keys(rest).length>1 ? [rest] : []
    })
    return {...hero,combat:{...hero.combat,weaponMagic}}
  })
  return syncSpellZones(patchGmEncounter({...table,heroes},sessionId,board.id,current=>({...current,
    overlays:current.overlays?.filter(item=>item.tool!=='glyph' || item.id!==focus.glyph),
    enemies:current.enemies.map(releaseEffect),
    spellZones:current.spellZones?.filter(zone=>zone.kind!==spell || zone.duration!=='focus' || zone.caster!==actor),
    tokens:current.tokens.map(token=>token===source?{...token,spellFocus:token.spellFocus?.filter(item=>item!==focus)}:token),
  })))
}

export function planStrike(table: GmTable, sessionId: number, board: GmEncounter, strike: Strike) {
  const review = reviewStrike(board, table.heroes, strike)
  if (!review?.ready || !table.sessions.find((s) => s.id === sessionId)?.encounters.includes(board)) return
  const { actor, action } = strike
  const reveal = <T extends GmHero | GmEnemy>(participant: T): T => {
    if (!strike.preparation && (review.spell || review.weapon || gmIsAttack(action))) {
      for (const effect of participant.effects ?? []) {
        if (effect.fadeCaster) participant = gmFinishEffect(participant, effect, undefined, true)
      }
    }
    return participant
  }
  const effects: CombatEffect[] = []
  const visual = spellVisual(review.spell)
  const silent = visual && narrativeSpells.has(visual)
  const depleted = new Set<CombatEffect>()
  let recovery = review.recovered
  for (const row of review.results) {
    if (silent) continue
    const loss = review.spell === 'leech' && strike.mode !== 'damage' && row.hp != null && row.next != null
      ? Math.max(0,row.hp-row.next) : 0
    const returned = Math.min(recovery, Math.floor(loss/2))
    recovery -= returned
    const drain = returned ? 'return' : loss ? 'loss' : undefined
    const bolts = review.allocations[strike.targets.indexOf(row.target)]
    if (!review.source || !row.token) continue
    const cues: CombatCue[] = []
    if (strike.mark && review.source.markedEnemy !== row.target.id) cues.push('hunters-mark')
    const recovered = row.next != null && row.hp != null && row.next > row.hp ? row.next - row.hp : undefined
    if (row.hit) {
      if (row.sneak && row.result !== 'immune' && row.target.final === undefined) cues.push('sneak-attack')
      if (review.canMark && review.markBenefit && (strike.mark || review.source.markedEnemy === row.target.id)) cues.push('precision')
      if (recovered) cues.push('heal')
      if (row.condition) cues.push('condition')
      if (row.cleansed) cues.push('cleanse')
      if (row.shield > 0 && row.target.final === undefined && row.details.some(part => !part.weak && part.amount > 0)) cues.push('armor')
      if (row.defense?.halfDamage && row.target.final === undefined) cues.push('save')
      if (row.flankers.length && row.details.some(part => part.needed && !part.absorbed && !part.immune) && row.target.final === undefined) cues.push('flank')
      if (review.tap) cues.push('tap')
      if (strike.arcaneSurge) cues.push('magus-arcane-surge')
      if (strike.quickening) cues.push('sorcerer-quickening')
      if (action.id === 'draken-breath') cues.push('breath')
      if (action.id.startsWith('bully-')) cues.push('bully')
    }
    const previous = effects.find((f) => !depleted.has(f) && f.result === row.result && f.damageType === row.type && f.drain === drain && f.bolts === bolts &&
      f.recovered === recovered && (f.cues?.join() ?? '') === cues.join() && row.next !== 0)
    if (previous) previous.targets.push(row.token.id)
    else effects.push({ attacker: review.source.id, targets: [row.token.id], damageType: row.type, result: row.result,
      ...(cues.length && {cues}), ...(recovered && {recovered}), ...(drain && {drain}), ...(bolts && {bolts}) })
    if (row.next === 0) depleted.add(effects[effects.length - 1])
  }
  const emptySphere = strike.resourcesOnly && strike.delivery === 'sphere' && strike.aim && !strike.preparation
  if (visual && !silent && review.source && !review.results.length && (emptySphere || !strike.resourcesOnly && (review.ground || review.check === 'fail'))) {
    effects.push({ attacker: review.source.id, targets: [], damageType: strike.parts[0]?.type ?? 'magic',
      result: review.check === 'fail' ? 'miss' : 'contact' })
  }
  for (const effect of effects) {
    if (visual) {
      effect.visual = visual
      effect.mode = strike.mode ?? 'effect'
      effect.method = strike.delivery
    }
    if (review.check === 'critical' && effect.result !== 'miss') effect.critical = true
  }
  const {release}=review
  const returning=release?.recall==='automatic'||release?.recall==='willed'&&!!strike.recall
  if(release&&effects.length)effects[0].flight={prop:release.prop,hand:release.hand,element:release.element,returning}
  const heroes = table.heroes.map((hero) => {
    const row = review.results.find((r) => r.target.type === 'hero' && r.target.id === hero.id)
    const current = actor.type === 'hero' && actor.id === hero.id ? reveal(hero) : hero
    let next = row ? row.update(current) : current
    if (strike.delivery==='imbue' && strike.preparation && hero.id===review.holder && hero.combat && review.weaponKey) {
      const magic = hero.combat.weaponMagic ?? []
      const weapon = review.weaponKey
      const prior = magic.find(entry=>entry.weapon===weapon)
      next = {...hero,combat:{...hero.combat,weaponMagic:[...magic.filter(entry=>entry!==prior),{...prior,weapon,spell:review.spell}]}}
    }
    if (actor.type !== 'hero' || actor.id !== hero.id) return next
    return {
      ...(release&&!returning?releaseWeapon(next,release):next),
      ...(action.id === 'draken-breath' && next.combat && { combat: { ...next.combat, breathPrepared: false } }),
      ...(review.cost && { mana: hero.mana! - review.cost }),
      ...((review.recovered || (!row && review.tap)) && {
        hp: (row?.next ?? hero.hp! - review.tap) + review.recovered,
      }),
    }
  })
  const changed = patchGmEncounter({ ...table, heroes }, sessionId, board.id, (encounter) => ({
    ...(review.ground || encounter),
    ...(strike.preparation && strike.delivery==='glyph' && strike.aim && {overlays:[...encounter.overlays??[],{
      id:nextGmId(encounter.overlays??[]),tool:'glyph' as const,origin:{x:strike.aim.x,y:strike.aim.y},
      steps:0,widthSteps:0,heightSteps:0,name:action.names[0],opacity:.65,color:'purple' as const,public:false,
    }]}),
    ...((strike.mark || strike.favorSneak || strike.arcaneSurge || strike.quickening || review.results.some(row=>row.infected)) && {tokens:encounter.tokens.map(token=>
      token.id===review.source?.id ? {...token,
        ...(strike.arcaneSurge && {surgeRound:encounter.time.round}),
        ...(strike.quickening && {quickeningRound:encounter.time.round,
          ...(token.movement?.enabled && review.move?.effective !== undefined && {
            movement:{...token.movement,spent:review.move.effective + token.movement.extra}
          })}),
        ...(strike.mark && {markedEnemy:strike.targets[0].id}),
        ...(review.results.some(row=>row.sneak) && {sneakSpent:true as const}),
        ...(review.results.some(row=>row.infected) && {biteSpent:true as const})} : token)}),
    enemies: encounter.enemies.map((enemy) => {
      const row = review.results.find((r) => r.target.type === 'creature' && r.target.id === enemy.id)
      if (actor.type !== 'creature' || actor.id !== enemy.id)
        return row ? resolveEnemyDeath(enemy, row.update(enemy), row.type) : enemy
      if (enemy.profileId === 'zombie-boomer' && action.id === 'creature-0')
        return resolveEnemyDeath(enemy, {...enemy,hp:0,pendingResolution:undefined})
      const { recharge } = review.rules
      const daily = /(\d+)\/Day/i.exec(action.header ?? '')
      const spent = enemy.dailyUses?.find((u) => u.action === action.id)?.spent ?? 0
      return {
        ...reveal(enemy),
        pendingResolution: undefined,
        ...(recharge !== undefined &&
          !enemy.recharges?.some((r) => r.action === action.id) && {
            recharges: [...(enemy.recharges ?? []), { action: action.id, die: recharge }],
          }),
        ...(daily &&
          spent < Number(daily[1]) && {
            dailyUses: [
              ...(enemy.dailyUses?.filter((u) => u.action !== action.id) ?? []),
              { action: action.id, spent: spent + 1 },
            ],
          }),
      }
    }),
  }))
  const bodies = review.bodies
  const transformed = bodies ? patchGmEncounter(changed,sessionId,board.id,()=>bodies) : changed
  const resolved=transformed.sessions.find(session=>session.id===sessionId)?.encounters.find(item=>item.id===board.id)
  const consume=strike.releaseFocus && (strike.delivery==='glyph' || review.aura && review.check==='fail') && resolved && review.spell
  const released=consume ? endSpellFocus(transformed,sessionId,resolved!,actor.id,consume) : transformed
  const spell=review.spell
  const focused=spell && (review.maintaining || review.aura) && review.check!=='fail' && review.source ?
    patchGmEncounter(released,sessionId,board.id,current=>({...current,tokens:current.tokens.map(token=>token.id!==review.source!.id?token:{...token,
      spellFocus:[...(token.spellFocus??[]).filter(item=>item.spell!==spell),{spell,mode:strike.mode??'effect',
        ...(strike.delivery==='aura' && {aura:{deliverySteps:strike.deliverySteps??0,damageSteps:strike.damageSteps??0,
          effectSteps:strike.effectSteps??0,paidRound:board.time.round,wardTargets:review.wardTargets,contested:review.contested}}),
        ...(strike.preparation && strike.delivery==='glyph' && {glyph:nextGmId(board.overlays??[])}),
        ...(strike.preparation && strike.delivery==='imbue' && {holder:review.holder,weapon:review.weaponKey}),
      }],
    })})) : released
  const next = syncSpellZones(reconcileGrapples(focused))
  const committed = next.sessions.find(session => session.id === sessionId)?.encounters.find(encounter => encounter.id === board.id)
  for (const [index, effect] of effects.entries()) {
    if (index && visual) effect.followup = true
    const target = board.tokens.find(token => token.id === effect.targets[0])
    if (target?.enemyId && committed?.enemies.some(enemy => enemy.id === target.enemyId && enemy.remains) &&
        board.enemies.some(enemy => enemy.id === target.enemyId && !enemy.remains)) (effect.cues ??= []).push('defeat')
  }
  const defenses=review.spell && review.deals && !review.restore ? review.results.filter(row=>row.hit &&
    ['weak','absorb','immune','resist'].includes(row.result)).map(row=>({name:row.target.name,result:row.result})) : []
  return { effects, next, defenses, apply: (current: GmTable) => (current === table ? next : current) }
}
