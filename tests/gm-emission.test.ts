import { describe, it, expect } from 'vitest'
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { lightPreference, equipForDarkness } from '@vagabond/domain/gm-npc-lights'
import { illumination } from '@vagabond/domain/gm-lights'
import { initialGmPresentationSettings, isPresentationMessage, projectGmScene } from '@vagabond/domain/gm-presentation'
import { gmBackup, initialGmTable, readGmBackup, type GmToken } from '@vagabond/domain/gm-table'
import { generateGmTacticalDraft } from '@vagabond/domain/gm-tactical-draft'
import { validSources } from '@vagabond/domain/light-items'
import { validLighting, reliefIndex } from '@vagabond/domain/gm-relief'
import { emissionFor, facades } from '../apps/web/src/sheet/gm-emission'
import { density, paintLightFilm, windowLights } from '../apps/web/src/sheet/gm-light-film'

const night = { profile: 'snow', ambient: 'dark', level: 'atmospheric' } as const
const house: GmToken = {
  id: 1,
  kind: 'object',
  name: '',
  scenery: 'lodge',
  symbol: 'box',
  color: 'ink',
  width: 3,
  height: 2,
  x: 3,
  y: 2,
  windowLight: true,
}
const light = { id: 'fixture', on: true, color: '#aa33ff', appearance: 'orb', squares: 2.5 } as const
describe('GM light sources', () => {
  it('lights the altar from its candle in darkness and respects explicit overrides in both views', () => {
    const encounter = initialGmTable().sessions[0].encounters[0]
    encounter.lighting = night
    encounter.surface = 'stone'
    const altar: GmToken = { ...house, scenery: 'altar', height: 1, publication: { visible: true, showTerrain: true } }
    for (const [options, feet] of [
      [{}, 5],
      [{ windowLight: false }, 0],
      [{ lights: [] }, 0],
      [{ lights: [{ id: 'candle-basic', on: false }] }, 0],
      [{ lights: [{ id: 'candle', on: true }] }, 5],
      [{ lights: [{ id: 'candle', on: true, band: 'near' }] }, 30],
    ] as [Partial<GmToken>, number][]) {
      encounter.tokens = [{ ...altar, ...options }]
      if (options.lights) expect(validSources(options.lights)).toBe(true)
      const scene = projectGmScene({ encounter, heroes: [] }, initialGmPresentationSettings, 'pt')
      for (const actors of [encounter.tokens, scene.tokens]) {
        const field = illumination(12, 9, actors, undefined, 'dark')
        expect(field.emitters.map((e) => e.feet)).toEqual(feet ? [feet] : [])
        expect(field.at({ x: 3, y: 3 }).condition).toBe(feet ? 'lit' : 'dark')
        expect(field.at({ x: 3, y: 4 }).condition).toBe(feet === 30 ? 'lit' : 'dark')
        expect(emissionFor(actors[0], night, !!feet).panes).toEqual([feet ? 'warm' : 'closed'])
      }
    }
  })
  it('round trips the visual controls, bounded custom radii and stationary sources without publishing extinguished lights', () => {
    const table = initialGmTable()
    const encounter = table.sessions[0].encounters[0]
    encounter.surface = 'snow'
    encounter.lighting = {
      ...night,
      windows: 'off',
      points: [
        { x: 2, y: 3, light },
        { x: 0, y: 0, light: { ...light, on: false } },
      ],
    }
    encounter.tokens = [{ ...house, lights: [light], publication: { visible: true } }]
    const saved = readGmBackup(gmBackup(table))!.sessions[0].encounters[0]
    expect(saved.lighting).toEqual(encounter.lighting)
    expect(saved.tokens[0].lights).toEqual([light])
    const scene = projectGmScene({ encounter: saved, heroes: [] }, initialGmPresentationSettings, 'pt')
    expect(scene.lighting?.points).toEqual([{ x: 2, y: 3, light }])
    expect(scene.tokens[0]).toMatchObject({ windowLight: true, lights: [light] })
    expect(isPresentationMessage({ type: 'scene', scene, revision: 1 })).toBe(true)
    const hidden = projectGmScene(
      { encounter: saved, heroes: [] },
      { ...initialGmPresentationSettings, background: false },
      'pt',
    )
    expect(hidden.lighting).toBeUndefined()
    expect(hidden.tokens.some((t) => t.lights || t.windowLight)).toBe(false)
    for (const bad of [
      { squares: 0 },
      { squares: -1 },
      { squares: NaN },
      { squares: Infinity },
      { band: 'near' },
      { color: 'url(a)' },
      { id: 'torch-basic' },
      { appearance: 'arbitrary' },
    ])
      expect(validSources([{ ...light, ...bad }])).toBe(false)
    expect(validLighting({ ...night, points: [{ x: 0, y: 9, light }] }, 10, 9)).toBe(false)
    expect(validLighting({ ...night, windows: 'random' })).toBe(false)
  })
  it('preserves the custom radius and a fixed directional beam after a turn, with the same wall blocking', () => {
    const source = {
      ...house,
      width: 1,
      height: 1,
      x: 4,
      y: 4,
      scenery: 'lighthouse' as const,
      lights: [{ ...light, beam: 'line' as const, direction: 'east' as const }],
    }
    const field = illumination(12, 9, [source], undefined, 'dark')
    expect(field.at({ x: 6, y: 4 }).count).toBe(1)
    expect(field.at({ x: 7, y: 4 }).count).toBe(0)
    expect(field.at({ x: 4, y: 5 }).count).toBe(0)
    expect(illumination(12, 9, [{ ...source, facing: 'west' }]).emitters[0].cells).toEqual(field.emitters[0].cells)
    expect(
      illumination(12, 9, [source, { ...house, id: 2, x: 5, y: 1, height: 7, width: 1, terrain: 'wall' }]).at({
        x: 6,
        y: 4,
      }).count,
    ).toBe(0)
  })
  it('chooses appropriate equipment from the printed senses, roles and occupied hands', () => {
    for (const id of [
      'wolf',
      'goblin',
      'zombie',
      'sellsword',
      'archer',
      'scout',
      'watchman',
      'skeleton-blazing-bones',
      'unknown',
    ])
      expect(lightPreference(id)).toBeUndefined()
    expect(lightPreference('trader')).toBe('lantern')
    for (const id of ['guard', 'bandit', 'skeleton']) expect(lightPreference(id)).toBe('either')
  })
  it('shares carried light within the party, preserves GM choices and varies by seed in total darkness only', () => {
    function generate(seed: number, ambient: 'lit' | 'dim' | 'dark' = 'dark') {
      return generateGmTacticalDraft(
        {
          seed,
          heroes: [],
          size: 'medium',
          mode: 'full',
          distance: 'standard',
          layout: { environment: 'room', ambient },
          manual: [{ profileId: 'guard', copies: 3 }],
        },
        gmAreaCoverage,
      ).board!
    }
    const ids = (b: ReturnType<typeof generate>) => b.tokens.flatMap((t) => t.lights ?? []).map((s) => s.id)
    expect(ids(generate(1))).toEqual(['hooded-lantern'])
    expect(ids(generate(2))).toEqual([])
    expect(ids(generate(5))).toEqual(['torch-basic'])
    expect(generate(5)).toEqual(generate(5))
    expect(ids(generate(5, 'lit'))).toEqual([])
    expect(ids(generate(5, 'dim'))).toEqual([])
    const b = generate(2)
    const enemies = b.tokens.filter((t) => t.enemyId)
    for (const t of enemies) t.lights = [{ id: 'torch-basic', on: false }]
    expect(equipForDarkness(b, 2)).toEqual(b)
  })
})
describe('light at a window', () => {
  it('varies occupancy deterministically, uses the street normal and reverses the glass with the plate', () => {
    const modes = Array.from(
      { length: 50 },
      (_, id) => emissionFor({ ...house, id, windowLight: undefined }, night, false).panes,
    )
    expect(modes.some((p) => p.every((m) => m === 'closed'))).toBe(true)
    expect(modes.some((p) => p.includes('closed') && p.includes('warm'))).toBe(true)
    const day = { ...night, ambient: 'lit' as const }
    expect(modes[13]).toEqual(emissionFor({ ...house, id: 13, windowLight: undefined }, day, false).panes)
    for (const name of Object.keys(facades)) {
      const h = { ...house, scenery: name as GmToken['scenery'], facing: 'east' as const }
      const original = windowLights(12, 9, [h])
      const mirror = windowLights(12, 9, [{ ...h, mirrored: true }])
      expect(original[0]).toMatchObject({ nx: 1, ny: 0, warm: true })
      expect(original[0].y + mirror[0].y).toBeCloseTo(6)
      expect(windowLights(12, 9, [{ ...h, windowLight: false }])).toHaveLength(0)
      expect(illumination(12, 9, [h], undefined, 'dark').emitters).toHaveLength(0)
    }
  })

  it('reflects only incident light, caps overlap, and blocks spill behind walls', () => {
    function render(surface: GmToken['surface'], count = 1, wall = false) {
      const actors: GmToken[] = [
        { ...house, scenery: 'warehouse' },
        ...(wall
          ? [{ ...house, scenery: undefined, id: 2, x: 0, y: 4, width: 12, height: 1, terrain: 'wall' as const }]
          : []),
      ]
      const pixels = new Uint8ClampedArray(12 * 9 * 4 * density * density)
      const pane = windowLights(12, 9, actors)[0]
      paintLightFilm(
        {
          actors,
          surface,
          columns: 12,
          rows: 9,
          windows: Array(count).fill(pane),
          field: illumination(12, 9, actors, undefined, 'dark'),
          ground: {
            at: reliefIndex(),
            shift: () => 0,
            inverse: (p) => p,
            base: () => 0,
            pitch: 0.58,
            relief: undefined,
          },
          lighting: night,
          cold: new Set(),
          decorations: [],
        },
        pixels,
      )
      const i = 4 * ((4 * density + 6) * 12 * density + 4 * density + 6)
      return [...pixels.slice(i, i + 4)]
    }
    const dry = render('stone')
    expect(dry[0]).toBeGreaterThan(dry[2])
    for (const material of ['snow', 'frost', 'water', 'ice', 'sea'] as const) {
      expect(render(material)[0]).toBeGreaterThan(dry[0])
      expect(render(material, 0)).toEqual([9, 13, 42, 150])
      expect(render(material, 1, true)).toEqual([9, 13, 42, 150])
      expect(render(material, 60)).toEqual(render(material, 12))
      expect(render(material, 60)[3]).toBeLessThan(211)
    }
  })
})
