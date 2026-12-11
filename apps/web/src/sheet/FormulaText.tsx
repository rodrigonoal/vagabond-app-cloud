import { ArrowDown, ArrowUp, Compass, Dices, HeartPulse, Shield, Sparkles } from 'lucide-react'
import { alchemyDamage, effectOfAlchemyItem } from '@vagabond/rulebook/alchemy-effects'
import { alchemyItemUse } from '@vagabond/rulebook/magic'
import type { AlchemyItem, AlchemyKind } from '@vagabond/rulebook/magic'
import { englishAlchemyItems, englishAlchemyItemUse } from '@vagabond/rulebook/magic-en'
import { money } from '@vagabond/domain/choices'
import { displayName, useLanguage, useT } from './language'
import { MechanicalParagraphs } from './MechanicalText'
import { damageTypes, RuleMarkers } from './RuleMarker'
import type { RuleMarker } from './RuleMarker'
import { categoryOfAlchemyItem } from '@vagabond/rulebook/function-categories'
import { functionCategoryMarker } from './identity-icons'
import { nightRpgPreview } from './night-rpg-preview'
import { BookPages } from './BookPages'
import type { CatalogChoice } from './CatalogChooser'

export function alchemyKindName(kind: AlchemyKind, english: boolean) {
  return english ? englishAlchemyItemUse[kind].name : kind
}

export function alchemyDescription(entry: AlchemyItem, english: boolean) {
  return english ? englishAlchemyItems[entry.id] ?? entry.description : entry.description
}

export function useFormulaMarkers() {
  const t = useT()
  const effects = {
    healing: { icon: HeartPulse, label: t('Recupera PV', 'Restores HP'), tone: 'healing' },
    mana: { icon: Sparkles, label: t('Recupera Mana', 'Restores Mana'), tone: 'mana' },
    protection: { icon: Shield, label: t('Proteção', 'Protection'), tone: 'protection' },
    buff: { icon: ArrowUp, label: t('Fortalecimento', 'Buff'), tone: 'healing' },
    debuff: { icon: ArrowDown, label: t('Enfraquecimento', 'Debuff'), tone: 'fire' },
    utility: { icon: Compass, label: t('Utilidade', 'Utility'), tone: 'blunt' },
  }
  const damageLabels = {
    hit: t('Dano', 'Damage'),
    countdown: t('Dano da condição', 'Condition damage'),
  }
  const english = useLanguage() === 'en'
  return (entry: AlchemyItem): RuleMarker[] => {
    const damage = alchemyDamage[entry.id]
    const category = nightRpgPreview && categoryOfAlchemyItem(entry.id)
    const effect = !category && effectOfAlchemyItem(entry.id)
    const markers: RuleMarker[] = category ? [functionCategoryMarker(category, english)] : []
    if (damage) {
      const style = damage.type && damageTypes[damage.type]
      const type = damage.type && style ? `${t(damage.type, style.name)} · ` : ''
      markers.push({ icon: style ? style.icon : Dices, tone: style ? style.tone : 'blunt',
        label: `${damageLabels[damage.trigger ?? 'hit']}: ${type}${damage.dice}`, amount: damage.dice })
    }
    if (effect) markers.push(effects[effect])
    return markers
  }
}

/** Alchemical formulas as catalog choices, reusing the Reference description, markers, type and price. */
export function useFormulaCatalogChoices() {
  const language = useLanguage()
  const english = language === 'en'
  const markersFor = useFormulaMarkers()
  return (entries: readonly AlchemyItem[]): CatalogChoice[] => entries.map((entry) => ({
    id: entry.id, name: displayName(language, entry), markers: markersFor(entry), preview: alchemyDescription(entry, english),
    keywords: [entry.name, entry.original],
    metadata: [entry.kind && alchemyKindName(entry.kind, english), money(entry.price, english)].filter(Boolean).join(' · '),
    rules: <FormulaText entry={entry} />,
  }))
}

/** The chosen formula as a compact Play-style row with its full text on demand. */
export function FormulaDetails({ entry }: { entry: AlchemyItem }) {
  const english = useLanguage() === 'en'
  return <details className="reference catalog-detail">
    <summary><FormulaTitle entry={entry} /><small>{money(entry.price, english)}</small></summary>
    <div className="catalog-description"><FormulaText entry={entry} /></div>
  </details>
}

export function FormulaTitle({ entry }: { entry: AlchemyItem }) {
  const language = useLanguage()
  const markersFor = useFormulaMarkers()
  return <span className="formula-title"><strong>{displayName(language, entry)}</strong><RuleMarkers markers={markersFor(entry)} /></span>
}

export function FormulaText({ entry }: { entry: AlchemyItem }) {
  const english = useLanguage() === 'en'
  const t = useT()
  const kind = entry.kind
  return <div className="spell-text">
    <p className="quiet">{kind && `${alchemyKindName(kind, english)} · `}{money(entry.price, english)}{entry.singleUse ? ` · ${t('Uso único', 'Single use')}` : ''}</p>
    <MechanicalParagraphs text={alchemyDescription(entry, english)} />
    {kind && <MechanicalParagraphs text={t(alchemyItemUse[kind], englishAlchemyItemUse[kind].description)} />}
    {!entry.homebrew && <BookPages pages={[entry.page]} />}
  </div>
}
