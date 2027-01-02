import { deriveCharacter } from '@vagabond/domain/character'
import { itemById } from '@vagabond/domain/gear'
import { gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { gmLimits, linkedToken, nextGmId, type GmEncounter, type GmEnemy, type GmToken } from '@vagabond/domain/gm-table'
import { planInventoryReceipt } from '@vagabond/domain/sheet-inventory'
import { spellForCalculator } from '@vagabond/domain/spell-calculator'
import type { LeagueBattle } from './combat-round'
import { leagueAntimagicCoverage, leagueCombatTerrain } from './enemy-antimagic'
import { nearestLeagueEnemyMarker } from './enemy-placement'
import type { CastRequest } from './hero-spell'
import type { PartyHero } from './party-save'
import type { GearResult } from './spell-items'

export function animateObjects(board: GmEncounter, caster: PartyHero, request: CastRequest, gear: GearResult) {
  const carrier = linkedToken(board, { type: 'hero', id: gear.owner })
  const difficulty = spellForCalculator(deriveCharacter(caster.choices), 'animate')?.casts[request.source]?.difficulty
  if (!carrier || difficulty == null || board.enemies.some(e =>
    e.conjured?.caster === caster.id && e.conjured.spell === 'animate')) return
  const suppressed = leagueAntimagicCoverage(board)
  const visible = gmSquareVisibility(leagueCombatTerrain(board))
  const ids: number[] = []
  let encounter = board
  for (const [index, key] of gear.items.entries()) {
    const item = itemById.get(key)
    if (!item || encounter.enemies.length >= gmLimits.enemies || encounter.tokens.length >= gmLimits.tokens) return
    const metal = gear.metals[index] || undefined
    const object = { owner: gear.owner, item: key, metal, copy: gear.copies[index] }
    const id = nextGmId([...encounter.enemies, ...encounter.heroIds.map(id => ({ id }))])
    const name = item.name
    // p.10 gives material and size categories. Use bulk to distinguish
    // handheld gear from larger packs when there is no explicit Size.
    const largePack = (item.slots ?? 0) >= 3
    const hp = largePack ? 4 : 1
    const armor = metal || item.metal === true ? 3 : /stone|bone|chain/.test(key) ? 2
      : /cloth|paper|glass|book|scroll|robe|silk|mirror|bottle|vial/.test(key) ? 0 : 1
    const symbol = item.weapon ? 'sword' : item.armor ? 'shield' : 'box'
    const token: GmToken = { id: nextGmId(encounter.tokens), enemyId: id, name, x: 0, y: 0,
      size: largePack ? 'medium' : 'small', kind: 'npc', movementMode: 'fly', speeds: { fly: 30 }, side: 'party', color: 'cyan', symbol }
    // A marker directly behind a standing sprite obscures its face.
    // Prefer clean adjacent cells, keeping the legal fallback in a crowd.
    const allowed = (p: GmToken) => !suppressed?.(p) && visible(carrier, p)
    const marker = nearestLeagueEnemyMarker(encounter, carrier, token, p =>
      Math.max(Math.abs(p.x - carrier.x), Math.abs(p.y - carrier.y)) === 1 && allowed(p)
      && !encounter.tokens.some(t => t.kind !== 'object' && p.x === t.x && (p.y + 1 === t.y || t.enemyId && ids.includes(t.enemyId) && p.y === t.y + 1)))
      ?? nearestLeagueEnemyMarker(encounter, carrier, token, allowed)
    if (!marker) return
    ids.push(id)
    encounter = { ...encounter, tokens: [...encounter.tokens, marker], enemies: [...encounter.enemies, {
      id, name, kind: 'npc', color: 'cyan', symbol, hp, maxHp: hp, armor, attacks: '', conditions: [], morale: null,
      conjured: { spell: 'animate', caster: caster.id, difficulty, source: request.source, object,
        round: request.focus ? undefined : board.time.round },
    }] }
  }
  return { encounter, ids }
}

// Called once when the actor is removed. A destroyed object can only
// return via Mend. A full pack leaves surviving gear at its last square.
export function releaseObjects(state: LeagueBattle, ended: GmEnemy[], tokens: GmToken[]) {
  let { heroes, thrownWeapons } = state
  for (const enemy of ended) {
    const object = enemy.conjured?.object
    if (!object) continue
    const at = linkedToken(state.encounter, { type: 'creature', id: enemy.id })
    if (!at) continue
    const { x, y } = at
    const { item, metal } = object
    if (!enemy.hp) {
      tokens.push({ id: at.id, x, y, kind: 'object', color: 'steel', symbol: 'sword', name: 'Fragmentos', pieces: { item, metal } })
      continue
    }
    const purchase = { id: item, metal, quantity: 1 }
    const owner = heroes.find(h => h.id === object.owner)
    const patch = owner && planInventoryReceipt(owner.choices, deriveCharacter(owner.choices), purchase).patch
    if (patch) heroes = heroes.map(h => h === owner ? { ...h, choices: { ...h.choices, ...patch } } : h)
    else thrownWeapons = [...(thrownWeapons ?? []), { item: purchase, x, y }]
  }
  return { ...state, heroes, thrownWeapons }
}
