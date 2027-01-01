import { leagueWebShot } from './enemy-procedures'
import { beastAction, beastArea, isBeastArea } from './beast-area'
import { gestureCue } from '../sheet/gm-gesture-cue'
import { effectField, stageArea } from '../sheet/gm-effect-field'
import { gmAreaBounds } from '@vagabond/domain/gm-area-geometry'
import type { GmTacticalAction } from '@vagabond/domain/gm-action-range'
import { spellVisual, type CombatEffect } from '@vagabond/domain/gm-combat-effect'
import { linkedToken, type GmEncounter } from '@vagabond/domain/gm-table'
import { gmSpellDamageType, heldKey, handMagic } from '@vagabond/domain/weapon-magic'
import { isAreaDelivery, leagueSpellArea, leagueAreaCells, leagueAreaPredicate, type FixedArea } from './spell-area'
import { gasHalfDamage, isLeagueMissile } from './hero-spell'
import type { LeagueSpellCast } from './hero-spell'
import { leagueThrowAppearance } from './hero-attack'
import type { LeagueWeaponAttack } from './hero-attack'
import type { LeagueBattle } from './combat-round'
import { leagueCombatHero } from './combat-hero'
import { leagueHeroInAntimagic } from './enemy-antimagic'

// Receipts restored from storage don't carry a visual cue.
const playback = new WeakMap<object, CombatEffect[]>()
export function takeLeagueInk(receipt?: object) {
  if (!receipt) return []
  // Corrosion can append another result to a defense without changing the strike.
  const key = 'receipt' in receipt && receipt.receipt && typeof receipt.receipt === 'object' ? receipt.receipt : receipt
  const events = playback.get(key)
  playback.delete(key)
  return events ?? []
}
export function linkOrderInk(receipt: object, order: object) {
  const events = playback.get(receipt)
  if (events) playback.set(order, events)
}

// GM's Adhere motif already draws the threads and web at contact.
const webShotCue = { visual: 'adhere', method: 'remote', mode: 'effect', gesture: 'cast' } as const

export function recordLeagueInk(
  state: LeagueBattle,
  action: LeagueSpellCast | LeagueWeaponAttack,
  updated: LeagueBattle,
) {
  const board: GmEncounter = state.encounter,
    id = action.hero.id
  const source = linkedToken(board, { type: 'hero', id })
  if (!source || source.publication?.visible === false) return
  const attacker = source.id,
    request = action.request
  if ('weapon' in request) {
    const receipt = updated.lastAttack
    if (!receipt?.strike || receipt === state.lastAttack) return
    const target = linkedToken(board, { type: 'creature', id: request.target })
    const hero = state.heroes.find((h) => h.id === id)
    if (!hero || !target || target.publication?.visible === false) return
    const combat = leagueCombatHero(request.thrown ? leagueThrowAppearance(hero, request.weapon) : hero).combat
    const hand = (['right', 'left'] as const).find((h) => heldKey(combat?.loadout?.[h]) === request.weapon)
    const prop = hand && combat?.sprite?.[hand]
    const attack = combat?.attacks.find(a => a.weapon === request.weapon)
    const natural = request.weapon.startsWith('beast-') && beastAction(board, hero, request.weapon)
    const cue = natural ? leagueWebShot(natural) ? webShotCue : gestureCue(natural) : gestureCue({id:request.thrown?'throw-league':'attack', kind: attack?.ranged ? 'ranged':'melee', weapon:request.weapon,
      names:attack?.names ?? [request.weapon,request.weapon]},combat)
    const element = !hand || leagueHeroInAntimagic(board, id) ? undefined : handMagic(combat)?.[hand]
    const charge = receipt.strike.hit && receipt.imbue?.passed ? spellVisual(receipt.imbue.spell) : undefined
    // The first target owns the flight. Other recipients share the hit cue.
    const extra = receipt.blast?.flatMap(hit => {
      const token = linkedToken(board, { type: hit.kind === 'hero' ? 'hero' : 'creature', id: hit.target })
      return token && token.id !== target.id && token.publication?.visible !== false ? [{ id: token.id, lost: hit.hpLost }] : []
    }) ?? []
    const hurt = [ ...(receipt.hpLost ? [target.id] : []), ...extra.filter(hit => hit.lost).map(hit => hit.id) ]
    playback.set(receipt, [
      {
        attacker,
        targets: [target.id, ...extra.map(hit => hit.id)],
        ...(extra.length && hurt.length ? { hurt } : {}),
        damageType: request.source,
        result: !receipt.strike.hit ? 'miss' : hurt.length ? 'damage' : receipt.strike.immune ? 'immune' : 'contact',
        ...(receipt.defeated || receipt.damageSummary?.precision || request.mark ? { cues: [
          ...(receipt.defeated ? ['defeat' as const] : []),
          ...(receipt.damageSummary?.precision ? ['precision' as const] : request.mark ? ['hunters-mark' as const] : []),
        ] } : {}),
        ...(charge && {visual:charge,method:'imbue',mode:'damage'}),
        ...(receipt.strike.hit && action.outcome === 'critical' && {critical:true}),
        ...cue,
        ...(request.thrown && cue.gesture !== 'card' && prop && hand && {flight: { hand, prop, element, returning: !receipt.thrown && !receipt.flask }}),
      },
    ])
    return
  }
  const receipt = updated.lastCast
  if (!receipt || receipt === state.lastCast) return
  const events: CombatEffect[] = []
  const beast = isBeastArea(request.spell) ? beastArea(board, action.hero) : undefined
  const damageType = beast?.element ?? (request.breath ? leagueCombatHero(action.hero).combat?.halfDamageType ?? 'magic' : gmSpellDamageType(request.spell) ?? 'magic')
  if (request.breath || beast) {
    const miss = action.outcome === 'fail' && !gasHalfDamage(action as LeagueSpellCast)
    const area = leagueSpellArea(board, id, request, damageType === 'fire', beast)
    const feet = beast?.sizeFeet ?? 15
    const cue = effectField(board, undefined, source, { feet, size: feet, area: beast?.delivery ?? 'cone', centered: 'actor' }, request.aim, false, area?.cells)
    for (const [index, hit] of receipt.damage.entries()) {
      const target = linkedToken(board, { id: hit.target, type: hit.kind === 'hero' ? 'hero' : 'creature' })
      if (!target || target.publication?.visible === false) continue
      events.push({ attacker, targets: [target.id], damageType, gesture: 'breath',
        result: miss ? 'miss' : hit.immune ? 'immune' : hit.hpLost ? 'damage' : 'contact',
        ...(action.outcome === 'critical' && { critical: true }),
        ...(!miss && { cues: ['breath', ...(hit.defeated ? ['defeat' as const] : []),
          ...(receipt.damageSummary?.[index]?.precision ? ['precision' as const] : [])] }) })
    }
    playback.set(receipt, stageArea(events.length ? events : [{ attacker, targets: [], damageType, gesture: 'breath', result: 'contact' }], cue))
    return
  }
  const visual = spellVisual(request.spell)
  if (receipt.antimagic || action.outcome === 'fail') {
    if (visual) playback.set(receipt,[{ attacker, targets:[], damageType, visual, method:request.delivery, mode:request.mode, result:'miss', gesture:'cast' }])
    return
  }
  const { delivery, aim } = request
  if (receipt.summons) {
    const targets = updated.encounter.tokens.filter(t => t.enemyId && receipt.summons!.ids.includes(t.enemyId)).map(t => t.id)
    events.push({ attacker, targets, damageType, visual, gesture: 'cast', method: delivery, mode: 'effect', result: 'contact' })
  } else if (request.portal) {
    events.push({ attacker, targets: [], damageType, visual, method: delivery, mode: 'effect', result: 'contact',
      field: { shape: 'cube', origin: request.portal.first, cells: [request.portal.first, request.portal.exit] } })
  } else if (isAreaDelivery(delivery)) {
    const area = leagueSpellArea(board, id, request, !!request.iceTargets)
    const p = (delivery === 'sphere' || delivery === 'cube') && aim ? aim : source
    if (area?.cells.length)
      events.push({
        attacker,
        targets: [],
        damageType,
        result: 'contact',
        field: {
          shape: request.spell === 'instant-wall' ? 'wall' : delivery,
          origin: { x: p.x, y: p.y },
          cells: area.cells,
        },
      })
  }
  for (const [index, entry] of receipt.damage.entries()) {
    const target = linkedToken(board, { type: entry.kind === 'hero' ? 'hero' : 'creature', id: entry.target })
    if (!target || target.publication?.visible === false) continue
    events.push({
      attacker,
      targets: [target.id],
      damageType,
      ...(entry.kind !== 'hero' && receipt.hex === entry.target && { cues: ['hex'] }),
      ...(entry.hpLost && entry.drained !== undefined && { drain: entry.drained ? 'return' as const : 'loss' as const }),
      ...(entry.hpLost && entry.kind === 'hero' && updated.heroes.some(h => h.id === entry.target && h.fallen) && { cues: ['down'] }),
      ...(entry.hpLost && entry.kind !== 'hero' && updated.encounter.enemies.some(e => e.id === entry.target && e.remains) && { cues: ['defeat'] }),
      ...(receipt.damageSummary?.[index]?.precision && { cues: ['precision', ...(entry.defeated ? ['defeat' as const] : []),
        ...(receipt.hex === entry.target ? ['hex' as const] : [])] }),
      ...(isLeagueMissile(request.spell, request.mode) && {
        bolts: request.bolts?.[request.targets.indexOf(entry.target)] ?? (request.targets.length === 1 ? request.damageSteps + 1 : 1),
      }),
      result: entry.immune ? 'immune' : entry.hpLost ? 'damage' : 'contact',
      delivery: isAreaDelivery(delivery) ? 'wave' : delivery,
    })
  }
  const recipients = new Set(receipt.restored?.map(entry => entry.target))
  if (receipt.gear) recipients.add(receipt.gear.owner)
  if (request.willing) for (const entry of receipt.shrunk ?? []) recipients.add(entry.target)
  if (request.willing) for (const entry of receipt.tempo?.recipients ?? []) recipients.add(entry.target)
  if (request.willing) for (const entry of receipt.conditions ?? []) {
    if (entry.kind === 'hero') recipients.add(entry.target)
  }
  for (const hero of receipt.blessed ?? []) recipients.add(hero)
  for (const hero of receipt.forms ?? []) recipients.add(hero)
  for (const hero of receipt.blink ?? []) recipients.add(hero)
  for (const hero of receipt.faded ?? []) recipients.add(hero)
  for (const hero of receipt.depetrified ?? []) recipients.add(hero)
  if ('ward' in action && action.ward) {
    for (const hero of action.ward.targets) recipients.add(hero)
  }
  for (const hero of recipients) {
    const target = linkedToken(updated.encounter, { type: 'hero', id: hero })
    if (!target || target.publication?.visible === false) continue
    const recovered = receipt.restored?.find(entry => entry.target === hero)?.hp
    events.push({ attacker, targets: [target.id], damageType, result: 'contact',
      ...(recovered && { cues: ['heal'], recovered }),
      delivery: isAreaDelivery(delivery) ? 'wave' : delivery })
  }
  // A non-damaging spell still has a caster. Don't invent a target or an impact.
  if (!events.length && !receipt.damage.length) events.push({attacker, targets:[], damageType:'magic', result:'contact'})
  if (events.length) {
    if (visual) for (const event of events) {
      event.visual = visual
      event.method = delivery
      if (event.drain) event.mode = 'both'
      else if (request.mode) event.mode = request.mode
      if (action.outcome === 'critical') event.critical = true
    }
    if (request.quickening) events[0].cues = [...events[0].cues ?? [], 'sorcerer-quickening']
    events[0].gesture = request.spell === 'missile' ? 'missile' : 'cast'
    playback.set(receipt, events)
  }
}

export function recordLeagueBlink(board: GmEncounter, token: number) {
  playback.set(board, [{ attacker: token, targets: [token], visual: 'blink',
    method: 'touch', mode: 'effect', damageType: 'magic', result: 'contact' }])
}

export function recordLeagueLanding({ encounter, lastLanding }: LeagueBattle) {
  if (!lastLanding) return
  const hits: CombatEffect[] = []
  for (const { side, target } of lastLanding) {
    const actor = linkedToken(encounter, { type: side === 'hero' ? 'hero' : 'creature', id: target })
    if (!actor || actor.publication?.visible === false) continue
    const down = side === 'enemy' && !encounter.enemies.find(enemy => enemy.id === target)?.hp
    hits.push({ attacker: actor.id, method: 'touch', targets: [actor.id], hurt: [actor.id], damageType: 'blunt',
      result: 'damage', cues: [down ? 'defeat' : 'condition'] })
  }
  if (hits.length) playback.set(lastLanding, hits)
}

export function recordLeagueHands(board: GmEncounter, receipt: import('./lay-hands').HandsReceipt) {
  const source = linkedToken(board, { type: 'hero', id: receipt.hero })
  const target = linkedToken(board, { type: receipt.creature ? 'creature' : 'hero', id: receipt.target })
  if (!source || !target || !receipt.restored) return
  playback.set(receipt, [{ attacker: source.id, targets: [target.id], damageType: 'magic',
    cues: ['revelator-lay-on-hands', 'heal'], recovered: receipt.restored, result: 'contact' }])
}

export function recordLeagueRevival({ encounter, lastRevival }: LeagueBattle) {
  if (!lastRevival) return
  const targets: number[] = []
  for (const { target, hp } of lastRevival) {
    const token = linkedToken(encounter, { type: 'hero', id: target })
    if (hp > 0 && token && token.publication?.visible !== false) targets.push(token.id)
  }
  if (targets.length) playback.set(lastRevival, [{
    attacker: 0, targets, cues: ['heal'], visual: 'life', delivery: 'wave', damageType: 'magic', result: 'contact',
  }])
}

export function recordLeagueDefense(
  board: GmEncounter, enemy: number, last: NonNullable<LeagueBattle['lastDefense']>,
  action: GmTacticalAction, result: CombatEffect['result'], down: boolean, area?: { geometry: FixedArea; used?: true },
) {
  const { receipt } = last
  if (receipt.target?.type !== 'hero' && receipt.target?.type !== 'creature') return
  const source = linkedToken(board, { type: 'creature', id: enemy })
  const target = linkedToken(board, { type: receipt.target.type, id: receipt.target.id })
  if (!source || !target || source.publication?.visible === false || target.publication?.visible === false) return
  const guarded = receipt.defense === 'guard'
  const impact: CombatEffect = {
    attacker: source.id, targets: [target.id], damageType: receipt.damageType ?? 'untyped',
    result: guarded && !receipt.confirmedDamage ? 'resist' : result,
    hurt: receipt.confirmedDamage ? [target.id] : [],
    ...(guarded && { guard: true }),
    ...(down ? { cues: ['down'] } : receipt.confirmedCondition ? { cues: ['condition'] }
      : !receipt.confirmedDamage && receipt.confirmedOutcome !== 'fail' ? { cues: ['save'] } : {}),
    ...(!area?.used && (leagueWebShot(action) ? webShotCue : gestureCue(action))),
  }
  if (area && !area.used) {
    const { delivery, aim, sizeFeet } = area.geometry
    const origin = (delivery === 'sphere' || delivery === 'cube') && aim ? aim : { x: source.x, y: source.y }
    const visible = { ...board, tokens: board.tokens.filter(t => t.publication?.visible !== false) }
    const covers = leagueAreaPredicate(visible, source, area.geometry)
    const cells = covers && leagueAreaCells(visible, covers)
    const bounds = delivery === 'cone' && gmAreaBounds({ tool: delivery, origin, end: aim, sizeFeet, steps: 0, widthSteps: 0, heightSteps: 0 })
    if (cells?.length) {
      playback.set(receipt, stageArea([impact], { field: { shape: delivery, origin, cells,
        ...(bounds && aim && { cone: { aim, length: bounds.width, width: bounds.height } }) } }))
      return
    }
  }
  playback.set(receipt, [area?.used ? { ...impact, delivery: 'wave' } : impact])
}
