import { spells } from '@vagabond/rulebook/magic'
import type { Spell } from '@vagabond/rulebook/magic'
import type { Character } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { SpellTitle, useSpellMarkers } from './SpellIndicators'
import { SpellText } from './SpellText'
import { displayName, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { CatalogChooser } from './CatalogChooser'
import { englishSpells } from '@vagabond/rulebook/magic-en'

export function assignedSpellIds(state: Decisions, sheet: Character) {
  const secrets = sheet.perkSlots.flatMap(({ id }) => {
    const perk = state.perks[id]
    return perk?.id === 'magical-secret' && perk.variant ? [perk.variant] : []
  })
  return new Set([...Object.values(state.spells), ...sheet.spells.map(({ entry }) => entry.id), ...secrets])
}

type LearnedSpell = Character['spells'][number]

export function SpellDetails({ spell, source }: {
  spell: LearnedSpell; source?: string
}) {
  return <details>
    <summary><SpellTitle entry={spell.entry} />{source && <small>{source}</small>}</summary>
    <div>
      <SpellText entry={spell.entry} />
      <SpellDiscounts spell={spell} />
    </div>
  </details>
}

function SpellDiscounts({ spell }: { spell: LearnedSpell }) {
  const t = useT()
  return <>
    {Boolean(spell.ancestryDeliveryDiscount) && <p className="quiet">
      {t('Afinidade ancestral: 1 Mana de desconto na Forma de Entrega.', 'Ancestry affinity: 1 Mana discount on Delivery.')}
    </p>}
    {spell.casts.some(({ discount }) => discount) && <p className="quiet">
      <MechanicalText text={t('1 Mana de desconto na Forma de Entrega, uma vez por rodada.', '1 Mana discount on Delivery, once per Round.')} />
    </p>}
  </>
}

export function SpellPicker({ id, label, value, available, canRoll, onChange, summary, summarySource, inline }: {
  id: string; label: string; value: string; available: (spell: Spell) => boolean;
  canRoll: (spell: Spell) => boolean; onChange: (id: string) => void
  summary?: LearnedSpell; summarySource?: string; inline?: boolean
}) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  const markersFor = useSpellMarkers()
  const choices = spells.filter((spell) => spell.id === value || available(spell))
    .sort((a, b) => displayName(language, a).localeCompare(displayName(language, b), english ? 'en' : 'pt-BR'))
  return <div id={id} className="spell-picker" data-selected-id={value}>
    <CatalogChooser id={`${id}-input`} label={label} kind="spells" value={value} inline={inline}
      randomLabel={t('Sortear feitiço', 'Randomize spell')} emptyText={t('Nenhum feitiço elegível', 'No eligible spells')}
      randomChoices={choices.filter(canRoll).map(({ id }) => id)}
      choices={choices.map((spell) => ({
        id: spell.id, name: displayName(language, spell), markers: markersFor(spell),
        preview: (english ? englishSpells[spell.id] ?? spell : spell).description,
        keywords: [spell.name, spell.original, ...(spell.aliases ?? [])],
        rules: <><SpellText entry={spell} showDamage={false} />
          {summary?.entry.id === spell.id && <SpellDiscounts spell={summary} />}</>,
      }))}
      selectedMetadata={summarySource}
      onChange={onChange} />
  </div>
}
