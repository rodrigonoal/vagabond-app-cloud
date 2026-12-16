import { expect, it } from 'vitest'
import { readCharacterBackup } from '@vagabond/domain/backup'
import { serializeSheet } from '../apps/web/src/export/sheet'
import { buyer } from './fixtures/purchases'

it('round trips the lights in both hands and rejects a second copy the hero does not own', () => {
  const heldLights = { left: 'lamp', right: 'torch-basic' }
  const state = { ...buyer, heldLights, purchases: Object.values(heldLights).map(id => ({ id, quantity: 1 })) }
  const data = serializeSheet(state)
  expect(readCharacterBackup(data)).toMatchObject({ backup: { state: { heldLights } } })
  const raw = JSON.parse(data)
  raw.estado.heldLights.right = 'lamp'
  expect(readCharacterBackup(JSON.stringify(raw))).toEqual({ error: 'choices' })
  raw.estado.purchases.find((item: { id: string }) => item.id === 'lamp').quantity = 2
  expect(readCharacterBackup(JSON.stringify(raw))).toMatchObject({
    backup: { state: { heldLights: { left: 'lamp', right: 'lamp' } } },
  })
})
