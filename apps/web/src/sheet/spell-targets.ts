import type { Character } from '@vagabond/domain/character'
import { outsideInventory } from '@vagabond/domain/gear'
import type { DeliveryId } from '@vagabond/domain/spell-calculator'
import { customGearId } from '@vagabond/domain/custom-gear'
import type { OwnedImbueTarget } from '@vagabond/domain/sheet-tracking'
import { displayName, useLanguage } from './language'

export const selfCastSpells: ReadonlySet<string> = new Set(['bless', 'fade', 'ward', 'tempo', 'polymorph'])

// Touch explicitly permits the caster. These areas can also include the caster or their gear.
export const localTargetDeliveries: ReadonlySet<DeliveryId> = new Set(['touch', 'aura', 'cube', 'sphere'])

type Language = ReturnType<typeof useLanguage>

function spellTargetItems(sheet: Character, language: Language) {
  return [
    ...sheet.gear.lines.map(({ key, item, metal, quantity, carried }) => ({
      key, quantity, carried, weapon: !!item.weapon, armor: !!item.armor, external: !!outsideInventory(item), name: [displayName(language, item), metal && displayName(language, metal)]
        .filter(Boolean).join(' · '),
    })),
    ...sheet.gear.customItems.map(({ id, name, quantity, carried }) => ({
      key: customGearId(id), name, quantity, carried, weapon: false, armor: false, external: false,
    })),
  ]
}

export function eligibleSpellItems(sheet: Character, language: Language, spellId: 'bless' | 'enchant') {
  return spellTargetItems(sheet, language).filter(({ carried, external, weapon }) =>
    carried > 0 && !external && (spellId === 'enchant' || weapon))
}

export function spellItemTargetName(sheet: Character, language: Language, target: OwnedImbueTarget) {
  const { item, copy } = target
  const dagger = sheet.gear.ritualDagger
  if (dagger?.line.key === item && dagger.copy === copy) return displayName(language, dagger.item)
  const line = spellTargetItems(sheet, language).find(({ key, quantity }) => key === item && copy <= quantity)
  return line && line.name + (line.quantity > 1 ? ` (${copy})` : '')
}
