import type { CombatEffect } from '@vagabond/domain/gm-combat-effect'
import { linkedToken, type GmEncounter } from '@vagabond/domain/gm-table'
import { gmSpellDamageType, heldKey, handMagic } from '@vagabond/domain/weapon-magic'
import { isAreaDelivery, leagueSpellArea } from './spell-area'
import type { LeagueSpellCast } from './hero-spell'
import type { LeagueWeaponAttack } from './hero-attack'
import type { LeagueBattle } from './combat-round'
import { leagueCombatHero } from './combat-hero'
import { leagueHeroInAntimagic } from './enemy-antimagic'

// Receipts restored from storage don't carry a visual cue.
const playback = new WeakMap<object, CombatEffect[]>()
export function takeLeagueInk(receipt?: object) {
  if (!receipt) return []
  const events = playback.get(receipt)
  playback.delete(receipt)
  return events ?? []
}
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
    if (!request.thrown || !receipt?.strike || receipt === state.lastAttack) return
    const target = linkedToken(board, { type: 'creature', id: request.target })
    const hero = state.heroes.find((h) => h.id === id)
    if (!hero || !target || target.publication?.visible === false) return
    const combat = leagueCombatHero(hero).combat
    const hand = (['right', 'left'] as const).find((h) => heldKey(combat?.loadout?.[h]) === request.weapon)
    const prop = hand && combat?.sprite?.[hand]
    if (!prop || !hand) return
    const element = leagueHeroInAntimagic(board, id) ? undefined : handMagic(combat)?.[hand]
    playback.set(receipt, [
      {
        attacker,
        targets: [target.id],
        damageType: request.source,
        result: !receipt.strike.hit ? 'miss' : receipt.strike.immune ? 'immune' : receipt.hpLost ? 'damage' : 'contact',
        flight: { hand, prop, element, returning: !receipt.thrown },
      },
    ])
    return
  }
  const receipt = updated.lastCast
  if (!receipt || receipt === state.lastCast || receipt.antimagic || action.outcome === 'fail') return
  const events: CombatEffect[] = []
  const damageType = gmSpellDamageType(request.spell) ?? 'magic'
  const { delivery, aim } = request
  if (isAreaDelivery(delivery)) {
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
  for (const entry of receipt.damage) {
    const target = linkedToken(board, { type: entry.kind === 'hero' ? 'hero' : 'creature', id: entry.target })
    if (!target || target.publication?.visible === false) continue
    events.push({
      attacker,
      targets: [target.id],
      damageType,
      result: entry.immune ? 'immune' : entry.hpLost ? 'damage' : 'contact',
      delivery: isAreaDelivery(delivery) ? 'wave' : delivery,
    })
  }
  if (events.length) playback.set(receipt, events)
}
