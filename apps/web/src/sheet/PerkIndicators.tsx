import { ArrowUp, Cog, FlaskConical, HeartPlus, Shield, Swords, TriangleAlert } from 'lucide-react'
import type { Feature, Perk } from '@vagabond/rulebook/people'
import { purposeOfPerk } from '@vagabond/rulebook/perk-purposes'
import type { PerkPurpose } from '@vagabond/rulebook/perk-purposes'
import { perkRequirementsForSlot } from '@vagabond/domain/abilities'
import type { PerkSlot } from '@vagabond/domain/abilities'
import { displayName, useLanguage, useT } from './language'
import type { Language } from './language'
import { perkRequirementText } from './perk-text'
import type { RuleMarker } from './RuleMarker'
import { RuleMarkers } from './RuleMarker'
import { englishPeopleText } from '@vagabond/rulebook/people-en'
import type { CatalogChoice } from './CatalogChooser'
import { MechanicalParagraphs } from './MechanicalText'
import { BookPages } from './BookPages'

export const homebrewMarker = { icon: FlaskConical, tone: 'homebrew', label: 'Homebrew', iconOnly: true } satisfies RuleMarker

export function HomebrewPerkMarker() {
  return <RuleMarkers markers={[homebrewMarker]} />
}

export const isSpellRequirement = (rule: Perk['requires'][number]) => rule.kind === 'spell' || rule.kind === 'object-spell'

export function usePerkPurposeMarkers() {
  const t = useT()
  const purposes = {
    defense: { icon: Shield, tone: 'perk-defense', label: t('Defensiva', 'Defensive') },
    offense: { icon: Swords, tone: 'perk-offense', label: t('Ofensiva', 'Offensive') },
    support: { icon: HeartPlus, tone: 'perk-support', label: t('Suporte', 'Support') },
    utility: { icon: Cog, tone: 'perk-utility', label: t('Utilidade', 'Utility') },
    advancement: { icon: ArrowUp, tone: 'perk-advancement', label: t('Avanço', 'Advancement') },
    flaw: { icon: TriangleAlert, tone: 'perk-flaw', label: t('Defeitos', 'Flaws') },
  } satisfies Record<PerkPurpose, RuleMarker>
  return (entry: Feature): RuleMarker[] => {
    const purpose = purposeOfPerk(entry.id)
    return purpose ? [{ ...purposes[purpose], lead: true as const }] : []
  }
}

export function PerkPurposeIcons({ entry, source = false, tooltips = true }: {
  entry: Feature | Perk; source?: boolean; tooltips?: boolean
}) {
  const markersFor = usePerkPurposeMarkers()
  const markers = markersFor(entry)
  if (source && 'homebrew' in entry && entry.homebrew) markers.push(homebrewMarker)
  return <RuleMarkers markers={markers} tooltips={tooltips} />
}

const statAbbreviations = {
  pt: { might: 'FOR', dexterity: 'DEX', awareness: 'PER', reason: 'RAZ', presence: 'CAR', luck: 'SOR' },
  en: { might: 'MGT', dexterity: 'DEX', awareness: 'AWR', reason: 'RSN', presence: 'PRE', luck: 'LCK' },
}

type RequirementSlot = Pick<PerkSlot, 'mode' | 'grantedChoices'>

export function PerkRequirements({ entry, slot }: { entry: Perk; slot?: RequirementSlot }) {
  const t = useT()
  const language = useLanguage()
  const requirements = perkRequirementsForSlot(entry, slot)
  if (!requirements.length) return null
  return <span className="perk-requirement-chips">
    {requirements.map((rule) => {
      const full = perkRequirementText(rule, language)
      const label = rule.kind === 'stat' ? `${statAbbreviations[language][rule.stat]} ${rule.min}+`
        : rule.kind === 'chosen-stat' ? t('Atributo < 7', 'Stat < 7')
        : rule.kind === 'object-spell' ? t('Feitiço que crie objetos', 'Object-creating spell')
        : rule.kind === 'spell' && !rule.any.length ? t('Qualquer feitiço', 'Any spell') : full
      return <span className="perk-requirement-chip" key={full} title={label === full ? undefined : full}>
        {label !== full && <span className="sr-only">{full}</span>}
        <span aria-hidden={label !== full || undefined}>{label}</span>
      </span>
    })}
  </span>
}

/** Perks as catalog choices, reusing the Reference text, purpose markers, prerequisites and book pages. */
export function usePerkCatalogChoices() {
  const language = useLanguage()
  const markersFor = usePerkPurposeMarkers()
  return (entries: Perk[], slot?: RequirementSlot, reasonsFor?: (entry: Perk) => string[]): CatalogChoice[] => entries.map((entry) => {
    const text = language === 'en' ? entry.englishText ?? englishPeopleText[`${entry.page}:${entry.original}`] ?? entry.text : entry.text
    const reasons = reasonsFor?.(entry) ?? []
    return {
      id: entry.id, name: displayName(language, entry), markers: markersFor(entry), preview: text,
      keywords: [entry.name, entry.original],
      prerequisites: perkRequirementsForSlot(entry, slot).length > 0 ? <PerkRequirements entry={entry} slot={slot} /> : undefined,
      unavailable: reasons.length ? reasons.join(' ') : undefined,
      rules: <><MechanicalParagraphs text={text} />{!entry.homebrew && <BookPages pages={[entry.page]} />}</>,
    }
  })
}

export function perkSelectOptions(entries: Perk[], language: Language, slot?: RequirementSlot, unavailable: Perk[] = []) {
  const unavailableIds = new Set(unavailable.map(({ id }) => id))
  return [...entries, ...unavailable].map((entry) => ({
    id: entry.id, name: displayName(language, entry), disabled: unavailableIds.has(entry.id),
    titleIndicators: <PerkPurposeIcons entry={entry} tooltips={false} />,
    indicators: <PerkRequirements entry={entry} slot={slot} />,
  })).sort((a, b) => Number(a.disabled) - Number(b.disabled) || a.name.localeCompare(b.name, language))
}
