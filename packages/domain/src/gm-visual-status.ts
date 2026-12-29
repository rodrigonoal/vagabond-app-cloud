import { hexLimit } from './hex'
import { narrativeSpells, spellVisual } from './gm-combat-effect'
import type { GmEncounter, GmHero, GmToken } from './gm-table'
import type { Portrait } from './sprite'

export const auraTones = ['burn','zap','cold','poison','grove','dawn','dusk','wind'] as const
export type ActiveAura = { tone: typeof auraTones[number]; radius: number }

export function activeAuras(token:GmToken): ActiveAura[] | undefined {
  const auras:ActiveAura[]=[]
  for (const focus of token.spellFocus??[]) {
    const spell=spellVisual(focus.spell)
    if (!focus.aura || !spell || narrativeSpells.has(spell)) continue
    const tone = spell==='zap' ? 'zap' : ['burn','erupt','forge'].includes(spell) ? 'burn' :
      ['freeze','frostburn','ward','aqua'].includes(spell) ? 'cold' : ['gas','goop'].includes(spell) ? 'poison' :
      ['cure','hymn','life','mend','sprout'].includes(spell) ? 'grove' : ['bless','light','guide'].includes(spell) ? 'dawn' :
      ['fear','doom','raise','shade','leech'].includes(spell) ? 'dusk' : 'wind'
    auras.push({tone,radius:2+focus.aura.deliverySteps})
  }
  return auras.length ? auras : undefined
}

export const gmHarpyFlight = (id: string, mode?: GmToken['movementMode']) =>
  id === 'harpy' && (mode === 'fly' || mode === 'glide')

// Portraits are shared by all encounters. The movement mode belongs to this marker.
export function gmPortraitPose(sprite: Portrait, mode?: GmToken['movementMode']): Portrait {
  const airborne = gmHarpyFlight(sprite.ancestry, mode)
  if (airborne && (sprite.left || sprite.right || sprite.both)) {
    const { left: _left, right: _right, both: _both, ...body } = sprite
    return { ...body, airborne }
  }
  return airborne === !!sprite.airborne ? sprite : { ...sprite, airborne }
}

export const gmBarbarian = (hero?: GmHero) => hero?.combat?.classId ? hero.combat.classId === 'barbarian'
  : /^(b[áa]rbar[oa]|barbarian)$/i.test(hero?.heroClass.trim() ?? '')
export const gmWitch = (hero: GmHero) => hero.combat?.classId ? hero.combat.classId === 'witch'
  : /^(brux[ao]|witch)$/i.test(hero.heroClass.trim())

export const gmRageBlocked = (states: readonly string[]) =>
  states.some(id => id === 'incapacitated' || id === 'unconscious' || id === 'paralyzed')

export function barbarianRage(hero: GmHero | undefined, states: readonly string[]) {
  return hero?.hp !== 0 && gmBarbarian(hero) && states.includes('berserk') && !gmRageBlocked(states) && !states.includes('invisible')
}

// A null enemy explicitly ends a Hex copied from the sheet for this encounter.
export function gmSetHex(board: GmEncounter, hero: GmHero, enemyId: number | null, spell?: string): GmEncounter {
  if (!gmWitch(hero) || !board.heroIds.includes(hero.id)) return board
  if (enemyId !== null && !board.enemies.some(e => e.id === enemyId && e.hp > 0 && !e.remains)) return board
  const level = hero.level ?? 1
  const prior = board.hexes?.find(row => row.heroId === hero.id)
  const keep = enemyId !== null && (level >= 4 || prior?.enemyId === enemyId)
  const spells = keep ? prior?.spells ?? [] : []
  if (spell && (!hero.combat?.spells.includes(spell) || enemyId === null)) return board
  const next = spell && !spells.includes(spell) ? [...spells, spell] : spells
  if (next.length > hexLimit(level)) return board
  const hexes = board.hexes?.filter(row => row.heroId !== hero.id) ?? []
  if (enemyId !== null || hero.combat?.hexTarget) hexes.push({heroId: hero.id, enemyId, spells: next})
  return { ...board, hexes: hexes.length ? hexes : undefined }
}

const key = (name?: string) => name?.trim().toLowerCase()

// The sheet records one free-text Hex target per witch. Never guess which of two
// identically named creatures it is. The GM can also attach a timed Hex directly.
export function hexStatuses(board: GmEncounter, heroes: readonly GmHero[], disclose?: (token: GmToken) => boolean) {
  const result = new Set<number>()
  const casters = new Set<number>()
  const enemies = new Map(board.enemies.map(enemy => [enemy.id, enemy]))
  const candidates = board.tokens.filter(t => t.enemyId !== undefined && !enemies.get(t.enemyId)?.remains)
  for (const token of candidates) {
    if (enemies.get(token.enemyId!)?.effects?.some(e => /^(hex|maldição)$/i.test(e.name.trim()))) result.add(token.id)
  }
  for (const hero of heroes) {
    const target = key(hero.combat?.hexTarget)
    const local = board.hexes?.find(row => row.heroId === hero.id)
    if ((!local && !target) || hero.archived || !gmWitch(hero) || !board.heroIds.includes(hero.id)) continue
    const source = board.tokens.find(t => t.heroId === hero.id)
    if (disclose && (!source || !disclose(source) || hero.conditions.includes('invisible'))) continue
    const matches = local ? candidates.filter(t => t.enemyId === local.enemyId) : candidates.filter(t => key(enemies.get(t.enemyId!)?.name) === target ||
      key(t.name) === target || key(t.publication?.name) === target)
    if (matches.length !== 1) continue
    const token = matches[0]
    const enemy = enemies.get(token.enemyId!)
    if (!enemy?.hp || (disclose && (!disclose(token) || enemy.conditions.includes('invisible')))) continue
    result.add(token.id)
    if (source && hero.hp !== 0 && !hero.conditions.includes('invisible')) casters.add(source.id)
  }
  return { targets: result, casters }
}

export function hexedTokens(...args: Parameters<typeof hexStatuses>) {
  return hexStatuses(...args).targets
}
