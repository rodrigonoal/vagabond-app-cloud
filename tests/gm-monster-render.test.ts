import { test, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { gmEncounterCreatures, creatureVariants } from '@vagabond/rulebook/gm-creatures'
import { gmFacings } from '@vagabond/domain/gm-facing'
import { gmCreatureFootprint, gmOrientFootprint } from '@vagabond/domain/gm-size'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import {
  monsterPlate,
  monsterAnatomy,
  monsterPose,
  mountedHeight,
  registrations,
} from '../apps/web/src/art/monster-render'
import { figureAnchor } from '../apps/web/src/sheet/GmSceneArt'

const dragons = ['dragon-ancient', 'dragon-elder', 'dragon-hatchling', 'dragon-young', 'zombie-dragon']
const priority = [
  'sea-serpent',
  'shark-megalodon',
  'slug-giant',
  'alligator-crocodile',
  'snake-giant-poisonous',
  'purple-worm',
  'whale-blue',
  'whale-killer',
  'shark-great-white',
  'alligator-crocodile-giant',
  'snake-giant-constrictor',
  'wyvern',
]
test('all dedicated poses are independent lossless miniatures', () => {
  const keys = new Set<string>()
  for (const id of Object.keys(registrations)) {
    expect(gmEncounterCreatures.some((p) => p.id === id)).toBe(true)
    for (const direction of gmFacings) {
      const key = monsterPlate(id, direction)
      if (!key) continue
      keys.add(key.split('/')[1] + '.webp')
      const data = readFileSync('apps/web/public/miniatures/' + key + '.webp')
      expect(data.toString('ascii', 12, 16)).toBe('VP8L')
    }
  }
  expect([...keys].sort()).toEqual(readdirSync('apps/web/public/miniatures/facings').sort())
  for (const id of [...dragons, ...priority]) {
    expect(monsterPlate(id, 'north')).toBe('facings/' + id + '-north')
    expect(monsterPlate(id, 'south')).toBe('facings/' + id + '-south')
    expect(monsterPlate(id, 'east')).toEqual(monsterPlate(id, 'west'))
    expect(monsterPlate(id, 'west')).toBe(dragons.includes(id) ? 'facings/' + id + '-west' : undefined)
  }
  expect(monsterAnatomy('wyvern')).toBe('winged')
  expect(
    gmEncounterCreatures
      .filter((p) => monsterAnatomy(p.id) === 'dragon')
      .map((p) => p.id)
      .sort(),
  ).toEqual(dragons)
})
test('all variants and facings preserve the tactical cells and keep supports within the base', () => {
  for (const p of gmEncounterCreatures)
    for (const [variant] of creatureVariants(p).entries()) {
      const shape = gmCreatureFootprint({ profileId: p.id, variant })!
      for (const facing of gmFacings) {
        const t = gmOrientFootprint(shape, facing)
        const before = gmFootprintCells({ ...t, x: 3, y: 4 })
        for (const pitch of [1, 0.58]) {
          const pose = monsterPose(p.id, facing, t.height, pitch)
          const anchor = figureAnchor(t, pose, mountedHeight(p.id))
          if (pose) {
            expect(anchor?.y).toBeGreaterThan(0)
            expect(anchor?.y).toBeLessThanOrEqual(t.height)
            expect(pose.top + pose.span * pose.support).toBeCloseTo(pose.y * pitch)
            if (['massive', 'dragon'].includes(pose.posture))
              expect(pose.bottom).toBeLessThanOrEqual(t.height * pitch + 0.001)
          }
          if (['horse-riding', 'horse-war', 'horse-draft', 'mastodon', 'elephant'].includes(p.id)) {
            expect(anchor!.x).toBeCloseTo(t.width / 2)
            expect(anchor!.y).toBeCloseTo(t.height / 2)
          }
          expect(gmFootprintCells({ ...t, x: 3, y: 4 })).toEqual(before)
        }
      }
    }
  expect(figureAnchor({ width: 1, height: 2 })).toMatchObject({ x: 0.5, y: 1 })
  expect(figureAnchor({ width: 2, height: 1 })).toMatchObject({ x: 1, y: 0.5 })
})
