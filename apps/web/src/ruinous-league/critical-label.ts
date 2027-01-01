import type { useT } from '../sheet/language'
import type { PartyHero } from './party-save'
import { criticalLuck } from './combat-dice'

type Translate = ReturnType<typeof useT>

export function gainLuckLabel(t: Translate, hero?: PartyHero, confirm = false) {
  const count = criticalLuck(hero)
  return confirm ? t('Confirmar e ganhar ' + count + ' Sorte', 'Confirm and gain ' + count + ' Luck')
    : t('Ganhar ' + count + ' Sorte', 'Gain ' + count + ' Luck')
}

export function knackLabel(t: Translate, hero?: PartyHero) {
  return criticalLuck(hero, false) ? t(' · +1 Sorte', ' · +1 Luck') : ''
}
