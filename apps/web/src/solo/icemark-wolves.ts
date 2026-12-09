import type { Text } from './catalog'
import type { EnemyGroup } from './icemark-missions'

export const wolfHuntTitle: Text = ['Afastar os lobos das colinas', 'Drive off the wolves in the hills']

const wolf = { profile: 'wolf', name: ['Lobo', 'Wolf'] } as const
const leader = { profile: 'wolf', name: ['Lobo alfa', 'Wolf Leader'] } as const
const dire = { profile: 'wolf-dire', name: ['Lobo atroz', 'Dire Wolf'] } as const

// Icemark p. 420. A duplicate leader or dire wolf leaves that slot open.
export function wolfPack(count: number, faces: readonly number[], icemarkProfiles = false) {
  let wolves = 0
  let leads = false
  let direWolf = false
  for (const face of faces) {
    if (wolves + Number(leads) + Number(direWolf) === count) break
    if (face === 9) leads = true
    else if (face === 10) direWolf = true
    else wolves++
  }
  const roster: EnemyGroup[] = []
  if (leads) roster.push({ ...leader, profile: icemarkProfiles ? 'wolf-icemark-leader' : leader.profile, count: 1 })
  if (wolves) roster.push({ ...wolf, profile: icemarkProfiles ? 'wolf-icemark' : wolf.profile, count: wolves })
  if (direWolf) roster.push({ ...dire, profile: icemarkProfiles ? 'wolf-icemark-dire' : dire.profile, count: 1 })
  return { roster, remaining: count - wolves - Number(leads) - Number(direWolf) }
}

export const wolfFang: Text = ['Presa de lobo', 'Wolf Fang']
const wolfBlood: Text = ['Sangue de lobo', 'Wolf Blood']
const wolfHide: Text = ['Pele de lobo', 'Wolf Hide']
export const wolfSpoils = (face: number) => face <= 2 ? wolfBlood : face <= 4 ? wolfFang : wolfHide

export function wolfCraftMaterials(faces: readonly number[]) {
  return [wolfBlood, wolfFang, wolfHide].map(name => ({
    name, note: ['Ofício · Icemark p. 420', 'Craft · Icemark p. 420'] as Text,
    quantity: faces.filter(face => wolfSpoils(face) === name).length,
  })).filter(item => item.quantity > 0)
}
