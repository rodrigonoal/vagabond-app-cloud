import { spells } from '@vagabond/rulebook/magic'
import type { Spell } from '@vagabond/rulebook/magic'
import type { Character } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { RandomSelectField } from './controls'
import { RuleMarkers } from './RuleMarker'
import { SpellTitle, useSpellMarkers } from './SpellIndicators'
import { SpellText } from './SpellText'
import { displayName, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'

export function assignedSpellIds(state: Decisions, sheet: Character) {
  const secrets = sheet.perkSlots.flatMap(({ id }) => {
    const perk = state.perks[id]
    return perk?.id === 'magical-secret' && perk.variant ? [perk.variant] : []
  })
  return new Set([...Object.values(state.spells), ...sheet.spells.map(({ entry }) => entry.id), ...secrets])
}

type LearnedSpell = Character['spells'][number]

export function SpellDetails({ spell, source, inline = false }: {
  spell: LearnedSpell; source?: string; inline?: boolean
}) {
  const t = useT()
  const { entry, ancestryDeliveryDiscount, casts } = spell
  return <details className={inline ? 'reference catalog-detail' : undefined}>
    <summary><SpellTitle entry={entry} />{source && <small>{source}</small>}</summary>
    <div className={inline ? 'catalog-description' : undefined}>
      <SpellText entry={entry} showDamage={!inline} />
      {Boolean(ancestryDeliveryDiscount) && <p className="quiet">
        {t('Afinidade ancestral: 1 Mana de desconto na Forma de Entrega.', 'Ancestry affinity: 1 Mana discount on Delivery.')}
      </p>}
      {casts.some(({ discount }) => discount) && <p className="quiet">
        <MechanicalText text={t('1 Mana de desconto na Forma de Entrega, uma vez por rodada.', '1 Mana discount on Delivery, once per Round.')} />
      </p>}
    </div>
  </details>
}

export function SpellPicker({ id, label, value, available, canRoll, onChange, descriptionId, summary, summarySource }: {
  id: string; label: string; value: string; available: (spell: Spell) => boolean;
  canRoll: (spell: Spell) => boolean; onChange: (id: string) => void; descriptionId?: string
  summary?: LearnedSpell; summarySource?: string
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
  return <div id={id} className="spell-picker" data-selected-id={value}>
    <RandomSelectField id={`${id}-input`} label={label} value={value} options={options} onChange={onChange} catalog
      blank={options.length ? undefined : t('Nenhum feitiço elegível', 'No eligible spells')}
      descriptionId={descriptionId} randomLabel={t('Sortear feitiço', 'Randomize spell')}
      randomChoices={choices.filter(canRoll).map(({ id }) => id)} />
    {summary && <SpellDetails key={summary.entry.id} spell={summary} source={summarySource} inline />}
  </div>
}
