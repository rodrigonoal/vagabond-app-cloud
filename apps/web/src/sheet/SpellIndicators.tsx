import { ArrowDown, ArrowUp, Compass } from 'lucide-react'
import type { Spell } from '@vagabond/rulebook/magic'
import { effectsOfSpell } from '@vagabond/rulebook/spell-effects'
import type { SpellEffect } from '@vagabond/rulebook/spell-effects'
import { displayName, useLanguage, useT } from './language'
import { damageTypes, RuleMarkers } from './RuleMarker'
import type { RuleMarker } from './RuleMarker'
import { categoryOfSpell } from '@vagabond/rulebook/function-categories'
import { functionCategoryMarker } from './identity-icons'
import { nightRpgPreview } from './night-rpg-preview'

const effectIcons = { buff: ArrowUp, debuff: ArrowDown, utility: Compass }

export function useSpellEffectLabels(): Record<SpellEffect, string> {
  const t = useT()
  return {
    buff: t('Fortalecimento', 'Buff'),
    debuff: t('Enfraquecimento', 'Debuff'),
    utility: t('Utilidade', 'Utility'),
  }
}

export function useSpellMarkers() {
  const t = useT()
  const labels = useSpellEffectLabels()
  const english = useLanguage() === 'en'
  return ({ id, damageBase }: Spell) => {
    const category = nightRpgPreview && categoryOfSpell(id)
    const markers: RuleMarker[] = category ? [functionCategoryMarker(category, english)] : []
    if (damageBase) {
      const style = damageTypes[damageBase]
      markers.push({ ...style, label: `${t('Dano', 'Damage')}: ${t(damageBase, style.name)}` })
    }
    // The functional category replaces the older buff/debuff/utility tags in the preview.
    if (!category) for (const effect of effectsOfSpell(id)) {
      markers.push({ icon: effectIcons[effect], tone: effect, label: labels[effect] })
    }
    return markers
  }
}

export function SpellTitle({ entry }: { entry: Spell }) {
  const language = useLanguage()
  const markersFor = useSpellMarkers()
  return <span className="spell-title">
    <strong>{displayName(language, entry)}</strong><RuleMarkers markers={markersFor(entry)} />
  </span>
}
