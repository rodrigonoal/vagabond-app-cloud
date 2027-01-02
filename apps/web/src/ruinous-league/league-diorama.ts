import { withGlow } from './spell-radiance'
import { ancestries } from '@vagabond/rulebook/people'
import { randomAppearance } from '@vagabond/domain/appearance'
import type { Portrait } from '@vagabond/domain/sprite'
import type { ExplorationMerchant } from './exploration-merchants'
import { sourceBand, type GmLightSource } from '@vagabond/domain/light-items'
import type { GmConditionLight } from '@vagabond/domain/gm-relief'
import type { GmEncounter, GmHero, GmToken } from '@vagabond/domain/gm-table'

// Use the roll that created the stock. Cosmetic rolls must never advance encounter dice.
export function leagueMerchants(board: GmEncounter, merchants: readonly ExplorationMerchant[] = []) {
  const portraits = new Map<number, Portrait>()
  for (const { room, token, portraitSeed } of merchants) {
    if (
      room !== board.id ||
      !board.tokens.some((t) => t.id === token && t.kind === 'npc' && t.publication?.visible !== false)
    )
      continue
    const seed = (portraitSeed ?? Math.imul(room, 2654435761) ^ Math.imul(token, 2246822519)) >>> 0
    const ancestry = ancestries[seed % ancestries.length].id
    const identity = { ancestry, gender: seed & 0x10000 ? ('masculine' as const) : ('feminine' as const) }
    portraits.set(token, { ...identity, appearance: randomAppearance(identity, seed) })
  }
  return portraits
}

export type LeagueLamps = Record<string, 'off' | 'close' | 'near' | 'cone' | 'line'>

export function leagueLights(hero: GmHero, choices: LeagueLamps) {
  return (hero.combat?.heldLights ?? []).map((held, index) => {
    const key = [hero.id, held.slot, held.id, index].join('/')
    const mode = choices[key]
    const beam = held.id === 'bullseye-lantern'
    const range = sourceBand({ ...held, on: true })
    const selection = mode ?? (beam ? 'cone' : (range ?? 'near'))
    const source: GmLightSource = { ...held, on: selection !== 'off' }
    if (selection === 'cone' || selection === 'line') source.beam = selection
    if (!range && (selection === 'near' || selection === 'close')) source.band = selection
    return { key, selection, range, beam, source }
  })
}

// A generated storage barrier has no stock. Reserve the treasure chest for
// interactive caches. Keep the saved obstacle, footprint and terrain intact.
export function leagueScenery(token: GmToken): GmToken {
  return token.kind === 'object' && token.scenery === 'chest' && token.terrain === 'wall'
    && token.mapRole === 'barrier' && !token.name && !token.door && token.publication?.visible !== false
    ? { ...token, scenery: 'crate' }
    : token
}

// The shared scene joins basalt into a continuous wall only on a material
// surface. A bare grid instead scales a single rock to the width of the wall.
export function leagueTactical(board: GmEncounter): GmEncounter {
  if (board.surface || board.underlay || board.grid?.mode === 'hex') return board
  return board.tokens.some(t => t.publication?.visible !== false && t.scenery === 'basalt' && t.terrain === 'wall')
    ? { ...board, surface: 'stone' }
    : board
}

// Project the already revealed room. Never regenerate terrain, consume dice,
// move features or write ambient and carried-light preferences into a save.
export function leagueDiorama(
  board: GmEncounter,
  heroes: GmHero[],
  outdoors: boolean,
  ambient: GmConditionLight,
  lamps: LeagueLamps,
): GmEncounter {
  if (board.grid?.mode === 'hex' || board.underlay) return board
  const visible = board.tokens.filter((t) => t.publication?.visible !== false)
  const cave = visible.some(
    (t) =>
      t.scenery === 'stalagmite' ||
      t.scenery === 'grotto' ||
      t.scenery === 'crystal' ||
      (t.scenery === 'boulder' && !outdoors),
  )
  const tokens = visible.map((t): GmToken => {
    if (t.heroId !== undefined && t.lights === undefined) {
      const hero = heroes.find((h) => h.id === t.heroId)
      if (hero?.combat?.heldLights?.length) return { ...t, lights: leagueLights(hero, lamps).map((l) => l.source) }
    }
    if (t.kind !== 'object' || t.scenery || t.surface || t.spellIce || t.spiderWeb) return t
    if (t.door) return { ...t, doorway: t.doorway ?? 'arch' }
    // DOM labels fade behind nearby miniatures. The GM floor material
    // stays visible across the entire patch, including under the actor.
    if (t.terrain === 'difficult') return { ...t, surface: 'dirt' }
    if (t.terrain === 'water') return { ...t, surface: 'water' }
    if (t.terrain === 'wall' && t.mapRole === 'obstacle' && (t.width ?? 1) === 1 && (t.height ?? 1) === 1)
      return { ...t, scenery: outdoors ? 'boulder' : cave ? 'stalagmite' : 'pillar' }
    return t
  })
  return withGlow({
    ...board,
    tokens,
    surface: board.surface ?? (outdoors ? 'grass' : 'stone'),
    lighting: {
      profile: cave ? 'cavern' : outdoors ? 'forest' : 'dungeon',
      level: 'atmospheric',
      ...board.lighting,
      ambient,
    },
  }, heroes)
}
