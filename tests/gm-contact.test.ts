import { it, expect } from 'vitest'
import { bodyContact, materialField, waterBank } from '../apps/web/src/sheet/gm-contact'
import { reliefIndex } from '@vagabond/domain/gm-relief'

const figure = { kind: 'hero', x: 2, y: 2 }
const pool = { kind: 'object', x: 1, y: 1, width: 4, height: 3, surface: 'water' as const }
const field = materialField([pool], 'grass')
it('keeps actors on supported surfaces regardless of material paint order', () => {
  const deck = { kind: 'object', x: 2, y: 2, scenery: 'footbridge' as const }
  for (const tokens of [
    [deck, pool],
    [pool, deck],
  ]) {
    const ground = materialField(tokens, 'sand')
    expect(waterBank(ground,2,2,6,5)).toBeUndefined()
    expect(waterBank(ground,3,2,6,5)).toEqual({left:true,right:false,back:false,front:false})
    expect(waterBank(ground,2,1,6,5)).toEqual({left:false,right:false,back:true,front:true})
    expect(bodyContact(figure, undefined, ground)).toBeUndefined()
    expect(bodyContact({ ...figure, width: 2 }, undefined, ground)).toBeUndefined()
    expect(bodyContact({ ...figure, x: 3 }, undefined, ground)?.material).toBe('water')
  }
  const level = reliefIndex([{ ...figure, level: 1, material: 'bridge', walkable: true, rim: 'climb' }])
  expect(waterBank(materialField([pool], 'snow', level),2,2,6,5)).toBeUndefined()
  expect(waterBank(materialField([], 'sea'),0,0,18,15)).toEqual({left:false,right:false,back:false,front:false})
  expect(bodyContact(figure, undefined, materialField([pool], 'snow', level))).toBeUndefined()
})
it('uses actual travel posture, preserving the silhouette of a swimmer and the feet of a flying creature', () => {
  const body = (id: string) => bodyContact(figure, id, field)!
  const wading = body('bandit').depth
  expect(body('harpy').depth).toBe(wading)
  expect(bodyContact({ ...figure, movementMode: 'fly' }, 'harpy', field)?.depth).toBe(0)
  expect(bodyContact({ ...figure, movementMode: 'fly' }, undefined, field)?.depth).toBe(0)
  expect(bodyContact({ ...figure, movementMode: 'swim' }, undefined, field)!.depth).toBeGreaterThan(wading)
  expect(bodyContact({ ...figure, width: 2, height: 2 }, 'dragon-young', field)!.depth).toBeLessThan(wading)
  expect(body('electric-eel').depth).toBeLessThan(wading)
  expect(body('electric-eel').depth).toBeGreaterThan(0)
  expect(bodyContact(figure, undefined, materialField([], 'snow'))!.depth).toBeLessThan(wading)
  expect(bodyContact(figure, undefined, materialField([], 'ice'))!.reflection).toBeGreaterThan(0)
  expect(bodyContact(figure, undefined, materialField([], 'stone'))).toBeUndefined()
})
