import type { GearItem } from '@vagabond/rulebook/gear'
import type { useT } from './language'

export function shopCategory(item: GearItem) {
  if (item.relic) return 'relics'
  if (item.weapon || item.ammunition) return 'weapons'
  if (item.armor) return 'armor'
  if (item.category === 'alchemy') return 'alchemy'
  return item.category === 'Animais, montarias e transporte' ? 'transport' : 'gear'
}

export function shopCategories(t: ReturnType<typeof useT>) {
  return {
    relics: t('Relíquias', 'Relics'),
    weapons: t('Armas', 'Weapons'), armor: t('Armaduras', 'Armor'), alchemy: t('Alquimia', 'Alchemy'),
    gear: t('Equipamentos', 'Gear'), transport: t('Animais e transporte', 'Animals and transport'),
  }
}
