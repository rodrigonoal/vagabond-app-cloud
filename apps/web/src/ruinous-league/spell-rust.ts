import { deriveCharacter } from '@vagabond/domain/character'
import { itemById } from '@vagabond/domain/gear'
import type { GmEncounter, GmEnemy } from '@vagabond/domain/gm-table'
import { corrodeGear, leaveBrokenGear } from './combat-corrosion'
import type { LeagueBattle } from './combat-round'
import { leagueEnemyInAntimagic, leagueHeroInAntimagic } from './enemy-antimagic'
import { leagueDice } from './league-dice'
import type { PartyHero } from './party-save'
import { isAreaDelivery, leagueSpellArea, type CastGeometry } from './spell-area'

export type RustTargets = { targets: number[]; enemies: number[]; objects: number[] }
export type RustRoll = { hero?: number; enemy?: number; object?: number; item: string; copy?: number; face: number }
export type RustFocus = RustTargets & { spell: 'rust'; source: number; paidThrough: number; damage?: never }
export type RustReceipt = RustTargets & { rolls?: RustRoll[] }

// Only use a weapon the encounter actually names, with its normal material
// unless an upgrade is recorded. Do not assign gear to generic attacks.
export function disintegrableWeapon(enemy: GmEnemy) {
  if (enemy.brokenWeapon || enemy.morphed || enemy.hp <= 0) return
  const id = enemy.weapon ?? (enemy.profileId === 'ogre' ? 'greatclub'
    : enemy.profileId === 'goblin' && enemy.goblinRole === 'mage' ? 'staff' : undefined)
  const item = id && itemById.get(id)
  if (item && item.weapon && !item.relic && item.metal !== true && item.slots !== null)
    return { enemy: enemy.id, item: item.id, slots: item.slots }
}

// A generic stat block's Armor and 'Weapon' have no implied material.
function metalWeapon(enemy: GmEnemy) {
  if (enemy.brokenWeapon || enemy.morphed || enemy.hp <= 0) return
  const id = enemy.weapon ?? (enemy.profileId === 'goblin' && enemy.goblinRole === 'warrior' ? 'dagger'
    : enemy.profileId === 'bugbear' ? 'morningstar' : undefined)
  const item = id && itemById.get(id)
  if (item && !item.relic && item.metal === true) return item.id
}

function metalGear(hero: PartyHero) {
  if (hero.fallen || hero.choices.tracking?.wildShape) return []
  const { gear } = deriveCharacter(hero.choices)
  return gear.lines.flatMap(({ item, key, carried, metal }) => {
    if (!carried || item.relic || !itemById.has(item.id) || !metal && (item.metal !== true || item.id === 'light-armor')) return []
    return Array.from({ length: carried }, (_, i) => ({ key, copy: i + 1, item: item.id }))
      .filter(({ copy }) => !gear.enchantments.has(key + '-' + copy)
        && !gear.attacks.some(a => a.id === key + '-' + copy && a.notes.some(n => n.id === 'weapon-bonus')))
  })
}

export function rustObjects(board: GmEncounter, caster: number, draft: CastGeometry) {
  if (!isAreaDelivery(draft.delivery) || draft.delivery === 'aura') return []
  return leagueSpellArea(board, caster, draft)?.tokens.flatMap(t => t.forged && t.publication?.visible !== false ? [t.id] : []) ?? []
}

export function rustPlan(board: GmEncounter, party: readonly PartyHero[], selected: RustTargets) {
  const exposed = party.flatMap(h => selected.targets.includes(h.id) && !leagueHeroInAntimagic(board, h.id)
    ? metalGear(h).map(e => ({ ...e, hero: h.id })) : [])
  const weapons = board.enemies.flatMap(e => {
    const item = selected.enemies.includes(e.id) && metalWeapon(e)
    return item && !leagueEnemyInAntimagic(board, e.id) ? [{ enemy: e.id, item }] : []
  })
  const loose = board.tokens.flatMap(t => {
    const item = t.forged && itemById.get(t.forged.item)
    return item && selected.objects.includes(t.id) && item.metal === true && item.id !== 'light-armor' ? [{ object: t.id, item: item.id }] : []
  })
  if (!exposed.length && !weapons.length && !loose.length) return
  return { exposed, weapons, loose, selection: { targets: [...new Set(exposed.map(v => v.hero))],
    enemies: weapons.map(v => v.enemy), objects: loose.map(v => v.object) } }
}

export function rollRust(state: LeagueBattle, caster: number, first = false): LeagueBattle {
  const entry = state.focus?.[caster]?.find(e => e.spell === 'rust')
  if (!entry || entry.paidThrough !== state.encounter.time.round) return state
  const plan = rustPlan(state.encounter, state.heroes, entry)
  if (!plan) return state
  const dice = leagueDice(state.random)
  const rolls: RustRoll[] = []
  let encounter = state.encounter
  const heroes = state.heroes.map(h => {
    const contacts = plan.exposed.filter(e => e.hero === h.id)
    if (!contacts.length) return h
    const result = corrodeGear(h, contacts, dice)
    result.rolls.forEach((r, i) => rolls.push({ hero: h.id, copy: contacts[i].copy, item: r.item, face: r.face }))
    encounter = leaveBrokenGear(encounter, h.id, result.rolls)
    return result.hero
  })
  for (const target of [...plan.weapons, ...plan.loose]) {
    const [[face]] = dice.roll([{ sides: 6, count: 1 }]).groups[0].dice
    rolls.push({ ...target, face })
    if (face !== 1) continue
    if ('enemy' in target) encounter = { ...encounter, enemies: encounter.enemies.map(enemy =>
      enemy.id === target.enemy ? { ...enemy, brokenWeapon: target.item } : enemy) }
    else encounter = { ...encounter, tokens: encounter.tokens.filter(token => token.id !== target.object) }
  }
  const receipt = first && state.lastCast ? state.lastCast
    : { damage: [], mana: Number(!!entry.enemies.length), hp: 0, refund: 0, concentrated: true as const }
  return { ...state, encounter, heroes, random: dice.state, lastCast: { ...receipt, rust: { ...plan.selection, rolls } } }
}
