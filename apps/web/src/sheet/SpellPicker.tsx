import { spells } from '@vagabond/rulebook/magic'
import type { Spell } from '@vagabond/rulebook/magic'
import type { Character } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { RandomSelectField } from './controls'
import { RuleMarkers } from './RuleMarker'
import { SpellTitle, useSpellMarkers } from './SpellIndicators'
import { SpellText } from './SpellText'
import { displayName, useLanguage, useT } from './language'

export function assignedSpellIds(state: Decisions, sheet: Character) {
  const secrets = sheet.perkSlots.flatMap(({ id }) => {
    const perk = state.perks[id]
    return perk?.id === 'magical-secret' && perk.variant ? [perk.variant] : []
  })
  return new Set([...Object.values(state.spells), ...sheet.spells.map(({ entry }) => entry.id), ...secrets])
}

export function SpellPicker({ id, label, value, available, canRoll, onChange, descriptionId, showSummary = false }: {
  id: string; label: string; value: string; available: (spell: Spell) => boolean;
  canRoll: (spell: Spell) => boolean; onChange: (id: string) => void; descriptionId?: string; showSummary?: boolean
}) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  const markersFor = useSpellMarkers()
  const choices = spells.filter((spell) => spell.id === value || available(spell))
    .sort((a, b) => displayName(language, a).localeCompare(displayName(language, b), english ? 'en' : 'pt-BR'))
  const options = choices.map((spell) => ({
    id: spell.id,
    name: displayName(language, spell),
    indicators: <RuleMarkers markers={markersFor(spell)} tooltips={false} />,
  }))
  const selectedSpell = showSummary ? choices.find((spell) => spell.id === value) : undefined
  return <div id={id} className="spell-picker" data-selected-id={value}>
    <RandomSelectField id={`${id}-input`} label={label} value={value} options={options} onChange={onChange} catalog
      blank={options.length ? undefined : t('Nenhum feitiço elegível', 'No eligible spells')}
      descriptionId={descriptionId} randomLabel={t('Sortear feitiço', 'Randomize spell')}
      randomChoices={choices.filter(canRoll).map(({ id }) => id)} />
    {selectedSpell && <details className="reference catalog-detail" key={selectedSpell.id}>
      <summary><SpellTitle entry={selectedSpell} /></summary>
      <div className="catalog-description"><SpellText entry={selectedSpell} showDamage={false} /></div>
    </details>}
  </div>
}
