import { gmDruidBeasts } from '@vagabond/domain/gm-druid'
import { gmProfileSize, gmTokenSize } from '@vagabond/domain/gm-size'
import { gmLimits, gmSizes, nextGmId, type GmEncounter, type GmHero, type GmTimedEffect } from '@vagabond/domain/gm-table'
import { leagueEnemyInAntimagic, leagueHeroInAntimagic } from './enemy-antimagic'
import { leagueCombatHero } from './combat-hero'
import type { PartyHero } from './party-save'

export type Disguise = { target: number; kind: 'hero' | 'enemy'; profile: string }

// Morph borrows the shared creature artwork alone. HD and polymorph limits
// don't apply. Use the same printed size table for both sides.
export const disguisesBySize = gmSizes.map(size =>
  gmDruidBeasts.filter(profile => gmProfileSize({ profileId: profile.id }) === size))
const sizeOf = (profile: string) => disguisesBySize.findIndex(list => list.some(p => p.id === profile))
export function validGuise(value: unknown): value is string[] {
  return Array.isArray(value) && value.length > 0 && value.length <= gmSizes.length &&
    value.every(id => typeof id === 'string' && sizeOf(id) >= 0) && new Set(value.map(sizeOf)).size === value.length
}

export function assignGuise(board: GmEncounter, party: readonly PartyHero[], masks: string[],
  targets: readonly { kind: string; id: number }[]): Disguise[] {
  const heroes = party.map(hero => leagueCombatHero(hero))
  return targets.flatMap<Disguise>(({ kind, id }) => {
    const token = board.tokens.find(t => kind === 'hero' ? t.heroId === id : t.enemyId === id)
    if (!token || token.publication?.visible === false || (kind !== 'hero' && kind !== 'enemy')) return []
    const size = gmTokenSize(token, board.enemies, heroes)
    const profile = masks.find(mask => sizeOf(mask) === size)
    return profile ? [{ target: id, kind, profile }] : []
  })
}

export function recordGuise(prior: GmTimedEffect[] = [], caster: number, profile: string, duration: 'continual' | 'round' | 'focus') {
  const name = (duration === 'continual' ? 'continual:morph' : duration === 'focus' ? 'morph-focus' : 'morph') + ':' + caster + ':' + profile
  if (prior.length >= gmLimits.counters || prior.some(e => e.name === name)) return prior
  const effect: GmTimedEffect = { id: nextGmId(prior), name, ...(duration === 'continual'
    ? { timing: 'manual' as const } : { timing: 'round' as const, remaining: 1 }) }
  return [...prior, effect]
}

function maskOf(effects?: GmTimedEffect[]) {
  return effects?.findLast(e => /^(?:continual:)?morph(?:-focus)?:/.test(e.name))?.name.split(':').at(-1)
}

export function visibleDisguises(board: GmEncounter, heroes: GmHero[]) {
  const active: Disguise[] = []
  for (const token of board.tokens) {
    if (token.publication?.visible === false || !token.heroId && !token.enemyId) continue
    const actor = token.heroId ? heroes.find(h => h.id === token.heroId) : board.enemies.find(e => e.id === token.enemyId)
    const profileId = maskOf(actor?.effects)
    if (!actor?.hp || !profileId || sizeOf(profileId) !== gmTokenSize(token, board.enemies, heroes)) continue
    if (token.heroId && !leagueHeroInAntimagic(board, token.heroId))
      active.push({ kind: 'hero', target: token.heroId, profile: profileId })
    else if (token.enemyId && !leagueEnemyInAntimagic(board, token.enemyId))
      active.push({ kind: 'enemy', target: token.enemyId, profile: profileId })
  }
  return active
}

// This copy goes to GmMap only. The original profiles, links, actions,
// occupied cells, movement modes and saves stay on the real board.
export function projectDisguises(board: GmEncounter, heroes: GmHero[]) {
  let forms = board.druidForms
  let enemies = board.enemies
  for (const { kind, target, profile } of visibleDisguises(board, heroes)) {
    if (kind === 'hero') {
      forms = [...(forms ?? []).filter(f => f.heroId !== target), { heroId: target, profileId: profile, variant: 0 }]
    } else {
      enemies = enemies.map(e => e.id !== target ? e : { ...e, profileId: profile, variant: 0, goblinRole: undefined })
    }
  }
  return forms === board.druidForms && enemies === board.enemies ? board : { ...board, enemies, druidForms: forms }
}
