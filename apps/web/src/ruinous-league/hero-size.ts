import { gmSizes, type GmHero, type GmEncounter } from '@vagabond/domain/gm-table'
import { gmTokenSize } from '@vagabond/domain/gm-size'
import { beastSize } from '../sheet/beast-display'

export function heroSizeLabel(hero: GmHero, english: boolean, encounter?: GmEncounter) {
  const marker = encounter?.tokens.find(t => t.heroId === hero.id)
  const size = gmSizes[encounter && marker ? gmTokenSize(marker, encounter.enemies, [hero]) : hero.combat?.size ?? 1]
  return beastSize(size[0].toUpperCase() + size.slice(1), english)
}
