import { expect, test } from 'vitest'
import { CardBatch, ShadowBatch, type Card } from '../apps/web/src/battlefield3d/cards3d'

function card(matIdx: number) {
  return { matIdx, shadowMatIdx: matIdx, renderOrder: 1, corners: new Float32Array(12), u0: matIdx / 10 } as Card
}

for (const batch of [new CardBatch([], 0, true), new ShadowBatch([])]) {
  test(batch.constructor.name + ' retains a pending atlas reorder while a second figure reacts', () => {
    const hero = card(1)
    const target = card(2)
    const other = card(3)
    const { geometry } = batch.mesh
    function expectUpload(start: number, count: number) {
      for (const attr of Object.values(geometry.attributes)) {
        if (!('updateRanges' in attr)) throw Error('Expected a standalone buffer')
        const stride = 4 * attr.itemSize
        expect(attr.updateRanges).toEqual([{ start: start * stride, count: count * stride }])
        attr.clearUpdateRanges() // renderer has consumed this frame
      }
    }
    function react(slot: number, c: Card) {
      batch.updateSlot(slot, c)
      batch.flushSlotUpdates()
    }

    batch.rebuild([target, other, hero], true)
    react(1, target)
    expectUpload(0, 3)
    expect(geometry.getAttribute('uv').getX(0)).toBeCloseTo(hero.u0)
    react(2, other)
    react(0, hero)
    expectUpload(0, 3)
    react(1, target)
    expectUpload(1, 1)
    batch.dispose()
  })
}
