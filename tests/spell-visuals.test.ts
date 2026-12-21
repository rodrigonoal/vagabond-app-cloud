import { expect, test } from 'vitest'
import { spells, deliveries } from '../packages/rulebook/src/magic'
import { acceptsImpact, impactResults, projectImpact, spellVisual, spellVisuals } from '../packages/domain/src/gm-combat-effect'
import { projectGmScene, initialGmPresentationSettings } from '@vagabond/domain/gm-presentation'
import { spellMatrix } from '../scripts/battlefield/spell-matrix'
import { liveFixture } from './fixtures/gm-live'

test('calculator coverage and public outcome transport across all deliveries and modes', () => {
  const {table,encounter} = liveFixture()
  const scene = projectGmScene({encounter,heroes:table.heroes},initialGmPresentationSettings,'pt')
  const [source, recipient] = scene.tokens.filter(token => token.kind !== 'object' && !token.remains)
  expect(spellMatrix).toHaveLength(spells.length*deliveries.length*3)
  let packets = 0
  let suppressed = 0
  for (const row of spellMatrix) {
    const {visual,delivery:method,mode,id} = row
    expect(row.valid,`${id}/${method}/${mode}`).toBe(mode === 'effect' || !!row.damageBase)
    if (!row.valid) continue
    expect(visual).toBe(id)
    expect(row.delayed).toBe(method === 'glyph' || method === 'imbue')
    expect(row.widened).toBe(method === 'line')
    expect(!!row.damageDice).toBe(mode !== 'effect' || id === 'missile')
    for (const result of impactResults) {
      const event = { attacker:source.id,targets:[recipient.id],damageType:'magic' as const,visual,method,mode,result }
      const projected = projectImpact(event,scene)
      if (['amplify','babble','speak','truth'].includes(id)) {
        expect(projected).toBeUndefined()
        expect(acceptsImpact({...event,type:'impact',revision:2,sequence:3},scene,2,2)).toBe(false)
        suppressed++
        continue
      }
      expect(projected).toEqual(event)
      expect(acceptsImpact({...projected,type:'impact',revision:2,sequence:3},scene,2,2)).toBe(true)
      packets++
    }
  }
  expect(suppressed).toBe(4 * deliveries.length * impactResults.length)
  console.info(`${spellMatrix.length} estimates, ${(packets+suppressed)/impactResults.length} accepted by calculator, ${packets} projected and ${suppressed} suppressed outcome packets`)
})

test('visual IDs exactly cover the current localized spell catalog without duplicates', () => {
  expect([...spellVisuals].sort()).toEqual(spells.map(spell => spell.id).sort())
  expect(new Set(spellVisuals).size).toBe(spellVisuals.length)
  expect(spells.find(spell => spell.original === 'Disguise')?.id).toBe('morph')
  expect(spellVisual('disguise')).toBeUndefined()
  expect(spellVisual('__proto__')).toBeUndefined()
  expect(deliveries.map(delivery => delivery.id).sort()).toEqual([
    'aura','cone','cube','glyph','imbue','line','remote','sphere','touch',
  ])
})