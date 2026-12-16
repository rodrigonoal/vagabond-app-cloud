import { sourceBand, type GmLightSource } from '@vagabond/domain/light-items'
import type { GmConditionLight } from '@vagabond/domain/gm-relief'
import type { GmEncounter, GmHero, GmToken } from '@vagabond/domain/gm-table'

export type LeagueLamps = Record<string, 'off' | 'close' | 'near' | 'cone' | 'line'>

export function leagueLights(hero: GmHero, choices: LeagueLamps) {
  return (hero.combat?.heldLights ?? []).map((held, index) => {
    const key = [hero.id, held.slot, held.id, index].join('/')
    const mode = choices[key]
    const beam = held.id === 'bullseye-lantern'
    const range = sourceBand({ ...held, on: true })
    const selection = mode ?? (beam || !range ? 'off' : range)
    const source: GmLightSource = { ...held, on: selection !== 'off' }
    if (selection === 'cone' || selection === 'line') source.beam = selection
    if (!range && (selection === 'near' || selection === 'close')) source.band = selection
    return { key, selection, range, beam, source }
  })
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
    if (t.terrain === 'water') return { ...t, surface: 'water' }
    if (t.terrain === 'wall' && t.mapRole === 'obstacle' && (t.width ?? 1) === 1 && (t.height ?? 1) === 1)
      return { ...t, scenery: outdoors ? 'boulder' : cave ? 'stalagmite' : 'pillar' }
    return t
  })
  return {
    ...board,
    tokens,
    surface: board.surface ?? (outdoors ? 'grass' : 'stone'),
    lighting: {
      profile: cave ? 'cavern' : outdoors ? 'forest' : 'dungeon',
      level: 'atmospheric',
      ...board.lighting,
      ambient,
    },
  }
}
