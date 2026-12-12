import { ArrowDown, ArrowUp, Compass, Dices, HeartPulse, Shield, Sparkles } from 'lucide-react'
import { alchemyDamage, alchemyHealing, effectOfAlchemyItem } from '@vagabond/rulebook/alchemy-effects'
import { alchemyItems, alchemyItemUse } from '@vagabond/rulebook/magic'
import type { AlchemyItem, AlchemyKind } from '@vagabond/rulebook/magic'
import { englishAlchemyItems, englishAlchemyItemUse } from '@vagabond/rulebook/magic-en'
import { damageRollText, printedDamageRoll } from '@vagabond/domain/attack-dice'
import { damageDicePool } from '@vagabond/domain/quick-roll'
import { openQuickDice } from './QuickDiceRoller'
import { money } from '@vagabond/domain/choices'
import { displayName, useLanguage, useT } from './language'
import { MechanicalParagraphs } from './MechanicalText'
import { damageTypes, RuleMarkers } from './RuleMarker'
import type { RuleMarker } from './RuleMarker'
import { categoryOfAlchemyItem } from '@vagabond/rulebook/function-categories'
import { functionCategoryMarker } from './identity-icons'
import { BookPages } from './BookPages'
import type { CatalogChoice } from './CatalogChooser'

export function alchemyKindName(kind: AlchemyKind, english: boolean) {
  return english ? englishAlchemyItemUse[kind].name : kind
}

export function weaponOilEffect(id: string, english: boolean) {
  const item = alchemyItems.find((entry) => entry.id === id && entry.kind === 'Óleo')
  return item ? alchemyDescription(item, english) : english
    ? 'Confirm with the GM whether the flask has the same effect as basic oil.'
    : 'Confirme com a mesa se o frasco tem o mesmo efeito do óleo básico.'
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
    const category = categoryOfAlchemyItem(entry.id)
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
    metadata: <FormulaMetadata entry={entry} />,
    rules: <FormulaText entry={entry} />,
  }))
}

export function FormulaTitle({ entry }: { entry: AlchemyItem }) {
  const language = useLanguage()
  const markersFor = useFormulaMarkers()
  return <span className="formula-title"><strong>{displayName(language, entry)}</strong><RuleMarkers markers={markersFor(entry)} /></span>
}

export function FormulaMetadata({ entry }: { entry: AlchemyItem }) {
  const english = useLanguage() === 'en'
  return <span>{entry.kind && alchemyKindName(entry.kind, english) + ' · '}<span className="reference-measure" data-value="cost">{money(entry.price, english)}</span></span>
}

export function FormulaText({ entry, potency = 0 }: { entry: AlchemyItem; potency?: number }) {
  const english = useLanguage() === 'en'
  const t = useT()
  const kind = entry.kind
  const healing = alchemyHealing[entry.id]
  const notation = healing ?? alchemyDamage[entry.id]?.dice
  const baseRoll = potency && notation ? printedDamageRoll(notation.replace(/^Cd/, 'd')) : undefined
  const roll = baseRoll && { ...baseRoll, exploding: true, countdown: notation?.startsWith('Cd'), bonus: (baseRoll.bonus ?? 0) + potency }
  return <div className="spell-text">
    <p className="quiet"><FormulaMetadata entry={entry} />{entry.singleUse ? ` · ${t('Uso único', 'Single use')}` : ''}</p>
    <MechanicalParagraphs text={alchemyDescription(entry, english)} />
    {roll && <button type="button" className="play-calculator-button" onClick={() => openQuickDice(damageDicePool(roll)
      .map((group) => group.damage && healing ? { ...group, damage: { ...group.damage, healing: true } } : group))}>
      <Dices size={16} aria-hidden="true" />{t('Potência', 'Potency')} · {damageRollText(roll)}
    </button>}
    {kind && <MechanicalParagraphs text={t(alchemyItemUse[kind], englishAlchemyItemUse[kind].description)} />}
    {!entry.homebrew && <BookPages pages={[entry.page]} />}
  </div>
}
