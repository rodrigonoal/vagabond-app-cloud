import { readFileSync, readdirSync } from 'node:fs'
import { expect, test } from 'vitest'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { gmCreatureFootprint, gmProfileSize } from '@vagabond/domain/gm-size'
import { gmPrintFootprint } from '@vagabond/domain/gm-footprint'
import fits from '../apps/web/src/art/creature-fit.json'
import { figures } from '../apps/web/src/art/creature-catalog'

test('all rulebook miniatures resolve to their own plate or their registered portrait', () => {
  const manifest = JSON.parse(readFileSync('tests/fixtures/bestiary-manifest.json', 'utf8'))
  expect(manifest.map((row: { id: string }) => row.id).sort()).toEqual(
    [...gmReferenceProfileById.values()].filter(p=>p.source!=='titio').map(p=>p.id).sort()
  )
  const assets = new Map<string, string>()
  for (const { id, fit, required, validation, tactical, variants = [] } of manifest) {
    expect(validation, id).toBe('approved')
    expect(fits, id).toHaveProperty(id, fit)
    for (const [variant, shape] of [tactical, ...variants].entries()) {
      const enemy = { profileId: id, variant }
      expect(gmProfileSize(enemy), id).toBe(shape.size)
      expect(gmPrintFootprint(gmCreatureFootprint(enemy)!), id).toBe(shape.pattern)
      if (variant) expect(fits).toHaveProperty(id + '/' + variant, shape.fit)
    }
    if (!fit.key) {
      expect(required.portrait, id).toBeTruthy()
      expect(figures.get(id), id).toEqual(required)
      continue
    }
    const plate = required.sheet + '/' + required.slot
    expect(required.key, id).toBe(fit.key)
    if (assets.has(fit.key)) expect(assets.get(fit.key), id).toBe(plate)
    assets.set(fit.key, plate)
  }
  expect(
    readdirSync('apps/web/public/miniatures')
      .filter((name) => name.endsWith('.webp'))
      .sort()
  ).toEqual([...assets.keys()].map((key) => key + '.webp').sort())
})
