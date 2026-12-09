import { merchantLot } from './icemark-commerce'
import type { HazardSpec } from './icemark-wilderness-supplies'

export type MerchantChest = {
  opener: string
  face?: number
  biteResolved?: true
  loot?: number
  claim?: { hero?: string; key?: string }
}

export const merchantChestSnake = {
  title: ['Cobra no baú', 'Snake in the chest'],
  description: ['Uma cobra sai do baú e morde quem o abriu. A mordida causa d6 de dano e o veneno deixa a vítima Enjoada.',
    'A snake emerges from the chest and bites whoever opened it. The bite deals d6 damage and its venom leaves the victim Sickened.'],
  directHit: true,
  venom: true,
} as const satisfies HazardSpec & { venom: true }

export const merchantChestBite = (chest?: MerchantChest) => !!chest && (chest.face === 4 || chest.face === 5) && !chest.biteResolved

export function merchantChestDie(chest?: MerchantChest) {
  if (!chest || chest.loot !== undefined || merchantChestBite(chest)) return
  return chest.face === 6 ? 10 : 6
}

export function merchantChestReward(chest?: MerchantChest) {
  if (chest?.loot === undefined) return
  return chest.face === 6 ? { silver: 0, lot: merchantLot({ kind: 'alchemist', face: chest.loot }) } : { silver: chest.loot }
}
