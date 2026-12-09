import type { Text } from './catalog'
import type { HuntTerrain } from './hunting'
import type { WarbandFamily } from './icemark-warband'

// Icemark v1.4, T2 p. 427. The second row in every daytime column opens T4.
type Kind = 'rats' | 'spider' | 'npc' | 'rimehorn' | 'maw' | 'bandit' | 'skraeth' | 'wolf' | 'skulkrin' | 'troll'
  | 'dragon' | 'hound' | 'ulrok' | 'giant' | 'gnasher' | 'treant'
const columns: Record<HuntTerrain, readonly Kind[]> = {
  plains: ['rats', 'npc', 'rimehorn', 'maw', 'bandit', 'skraeth', 'wolf', 'skulkrin', 'troll', 'dragon'],
  mountain: ['spider', 'npc', 'bandit', 'hound', 'skulkrin', 'wolf', 'wolf', 'ulrok', 'troll', 'giant'],
  forest: ['spider', 'npc', 'spider', 'gnasher', 'bandit', 'skraeth', 'wolf', 'skulkrin', 'treant', 'treant'],
  hill: ['rats', 'npc', 'bandit', 'hound', 'wolf', 'skulkrin', 'maw', 'ulrok', 'troll', 'dragon'],
}

const groups: Record<Exclude<Kind, 'npc'>, [profile: string, name: Text, family?: WarbandFamily]> = {
  rats: ['frost-rat', ['Rato da Geada', 'Frost Rat']],
  spider: ['spider-giant', ['Aranha de Icemark', 'Icemark Spider']],
  rimehorn: ['rimehorn', ['Chifre da Geada', 'Rimehorn']],
  maw: ['ice-maw', ['Fauce de Gelo', 'Ice Maw']],
  bandit: ['bandit', ['Bandido', 'Bandit'], 'bandit'],
  skraeth: ['goblin', ['Skraeth’khar', 'Skraeth’khar'], 'skraeth'],
  wolf: ['wolf-icemark', ['Lobo de Icemark', 'Icemark Wolf']],
  skulkrin: ['goblin', ['Skulkrin', 'Skulkrin'], 'skulkrin'],
  troll: ['troll', ['Troll do Gelo', 'Ice Troll'], 'troll'],
  dragon: ['dragon-young', ['Dragão', 'Dragon']],
  hound: ['frost-hound', ['Cão da Geada', 'Frost Hound']],
  ulrok: ['orc', ['Ulrok', 'Ulrok'], 'ulrok'],
  giant: ['giant', ['Gigante de Pedra da Montanha', 'Mountain Stone Giant'], 'giant'],
  gnasher: ['bone-gnasher', ['Roedor de Ossos', 'Bone Gnasher']],
  treant: ['treant', ['Ente de Fangrim', 'Fangrim Treant']],
}

export function daytimeEncounter(terrain: HuntTerrain, companySize: number, face: number, farorn = false) {
  const kind = columns[terrain][face - 1]
  if (!kind || kind === 'npc') return
  const [profile, title, family] = groups[kind]
  const n = Math.max(3, companySize)
  const count = kind === 'rats' ? n + 2 : kind === 'dragon' ? Math.max(2, n - 3) : kind === 'giant' ? Math.max(2, n - 2)
    : terrain === 'hill' && kind === 'wolf' ? n + 1 : kind === 'treant' && face === 9 ? Math.max(2, n - 1) : n
  const name: Text = kind === 'treant' && farorn ? ['Ente de Farorn', 'Farorn Treant'] : title
  return { family, roster: [{ profile, name, count }], count }
}
