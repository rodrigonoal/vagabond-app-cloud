import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { gmReferenceProfileById } from '../packages/rulebook/src/gm-reference-profiles'
import fits from '../apps/web/src/art/creature-fit.json'
import extra from '../apps/web/src/art/titio-fit.json'
import { creatureFinish } from '../apps/web/src/art/creature-materials'
import { emission } from '../apps/web/src/battlefield/materials'

test('the illustrated review covers all profiles and variants', () => {
  const file=readFileSync('docs/sprite-studies/production/combat/vfx/integration/inventory.md','utf8')
  const rows=file.split('\n').filter(line=>line.includes('](catalog-')).map(line=>line.split(' | '))
  const ids=new Set([...gmReferenceProfileById.keys(),...Object.keys(fits),...Object.keys(extra)])
  expect(rows.map(row=>row[0].slice(2))).toEqual([...ids].sort())
  for(const [id,,,kind] of rows)
    expect(creatureFinish(id.slice(2).split('/')[0])?.kind??'ordinary').toBe(kind)
})

test('localized highlights exclude outlines, whites, and ordinary actors',()=>{
  expect(emission('bandit')).toBeUndefined()
  for (const id of ['elemental-fire','magmot','will-o-wisp','blink-dog','ice-maw','electric-eel']) {
    const {test}=emission(id)!
    expect(test(28,16,44)).toBe(false)
    expect(test(251,251,251)).toBe(false)
  }
  expect(emission('magmot')!.test(255,116,43)).toBe(true)
  expect(emission('blink-dog')!.test(54,225,230)).toBe(true)
  expect(emission('living-statue-crystal')!.test(255,180,52)).toBe(false)
})
