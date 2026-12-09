import { useState } from 'react'
import { Calculator, Eye, EyeOff } from 'lucide-react'
import { englishSkillDescriptions } from '@vagabond/rulebook/locale'
import { englishPeopleText } from '@vagabond/rulebook/people-en'
import { traitText } from '@vagabond/rulebook/draconic'
import { glossary } from '@vagabond/rulebook/glossary'
import { spellById } from '@vagabond/domain/abilities'
import type { Character } from '@vagabond/domain/character'
import { beingTypes, money, skills, stats } from '@vagabond/domain/choices'
import type { Skill } from '@vagabond/domain/choices'
import { Section, TextBlocks } from './controls'
import { MechanicalText } from './MechanicalText'
import { FormulaText, FormulaTitle } from './FormulaText'
import { englishSource } from './PeopleSheet'
import { SpellText } from './SpellText'
import { SpellTitle } from './SpellIndicators'
import { displayName, englishSkills, englishStats, useLanguage, useT } from './language'
import { BookPages } from './BookPages'
import { creatureReferencePages } from './reference-routes'
import { PerkPurposeIcons } from './PerkIndicators'
import { AttributeHint, SkillLabel } from './SheetLabels'
import { playTalentVisibility } from './perk-play-visibility'
import type { PlayTalentVisibility } from './perk-play-visibility'
import { perkAcquisition, perkSourceText } from './perk-text'

const perkCreatureUse = { conjurer: 'summon', familiar: 'familiar', 'animal-companion': 'companion' } as const

export function PlaySkills({ sheet, desktop }: { sheet: Character; desktop: boolean }) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  const sortedSkills = [...sheet.skillList].sort((a, b) => Number(b.trained) - Number(a.trained))
  const list = <ul className="play-skill-list">{sortedSkills.map((skill) => <li key={skill.id}>
    <details>
      <summary><SkillLabel name={english ? englishSkills[skill.id] : skill.name} stat={skill.stat} trained={skill.trained} emphasized /></summary>
      <p><MechanicalText text={english ? englishSkillDescriptions[skill.id] : skill.text} /></p>
      {skill.socialCrit !== undefined && <p>{t('Crítico em testes sociais de Influência', 'Critical on social Influence Checks')} · {skill.socialCrit}+</p>}
      {skill.id === 'craft' && <p>{t('Valor que pode fabricar por Jornada', 'Value you can craft per Shift')} · {sheet.craftLimit === null ? '—' : money(sheet.craftLimit, english)}</p>}
      {skill.sources.length > 0 && <small className="quiet">{skill.sources.map((source) => english ? englishSource(source) : source).join(' · ')}</small>}
      <BookPages pages={[20, 21]} />
    </details>
    <span className="skill-difficulty">{skill.difficulty ?? '—'}</span>
  </li>)}</ul>
  return <Section id="pericias-jogo" title={t('Perícias', 'Skills')}>
    {desktop ? <div className="play-skill-table">{list}</div> : <details className="reference play-skill-toggle">
      <summary>{t('Todas as perícias', 'All skills')}</summary>{list}
    </details>}
  </Section>
}

export function PlayMagic({ sheet, castMax, openCalculator }: {
  sheet: Character; castMax: number | null; openCalculator?: () => void
}) {
  const language = useLanguage()
  const t = useT()
  const english = language === 'en'
  return <Section id="magia-jogo" title={t('Feitiços', 'Spells')} lead={openCalculator &&
    <button className="play-calculator-button" type="button" aria-haspopup="dialog"
      aria-label={t('Abrir calculadora de magia', 'Open spell calculator')} onClick={openCalculator}>
      <Calculator size={17} aria-hidden="true" />{t('Calculadora', 'Calculator')}
    </button>
  }>
    {castMax !== null && <p className="play-cast-limit">{t(glossary.casting.castMax, 'Max Mana per Spell')} <strong>{castMax}</strong></p>}
    <div className="text-blocks known-spells">{sheet.spells.map(({ entry, source, casts, temporary, ancestryDeliveryDiscount }) => <details key={entry.id}>
      <summary><SpellTitle entry={entry} /><small>{temporary ? t('Até o fim da Jornada', 'Until the end of the Shift') : english ? englishSource(source) : source}</small></summary>
      <SpellText entry={entry} />
      {Boolean(ancestryDeliveryDiscount) && <p className="quiet">
        {t('Afinidade ancestral: 1 Mana de desconto na Forma de Entrega.', 'Ancestry affinity: 1 Mana discount on Delivery.')}
      </p>}
      {casts.some(({ discount }) => discount) && <p className="quiet">
        <MechanicalText text={t('1 Mana de desconto na Forma de Entrega, uma vez por rodada.', '1 Mana discount on Delivery, once per Round.')} />
      </p>}
    </details>)}</div>
  </Section>
}

export function PlayAlchemy({ sheet }: { sheet: Character }) {
  const t = useT()
  return sheet.formulas.length > 0 && <Section id="alquimia-jogo" title={t('Fórmulas alquímicas', 'Alchemical formulas')}>
    <div className="text-blocks">{sheet.formulas.map((entry) => <details key={entry.id}>
      <summary><FormulaTitle entry={entry} /></summary><FormulaText entry={entry} />
    </details>)}</div>
  </Section>
}

export function PlayTraits({ sheet }: { sheet: Character }) {
  const language = useLanguage()
  const t = useT()
  const [showHidden, setShowHidden] = useState(false)
  const english = language === 'en'
  const ancestry = sheet.ancestry && displayName(language, sheet.ancestry)
  const heroClass = sheet.heroClass && displayName(language, sheet.heroClass)
  const localize = (entry: Character['features'][number] | Character['perks'][number]['entry']) => ({
    name: displayName(language, entry), text: english ? entry.englishText ?? englishPeopleText[`${entry.page}:${entry.original}`] ?? entry.text : entry.text,
  })
  const groupOrder = { class: 0, general: 1, ancestry: 2 }
  const perks = new Map<string, { name: string; text: string; group: keyof typeof groupOrder; origin?: string; level?: number;
    count: number; granted?: boolean; entry: Character['perks'][number]['entry']; visibility: PlayTalentVisibility;
    creatureUse?: typeof perkCreatureUse[keyof typeof perkCreatureUse] }>()
  for (const { entry, slot, decision } of sheet.perks) {
    const { group, level } = perkAcquisition(slot)
    const origin = group === 'ancestry' ? ancestry : group === 'class' ? heroClass : undefined
    const variant = decision?.variant
    const key = `${entry.id}:${variant ?? ''}:${group}`
    const previous = perks.get(key)
    if (previous) {
      previous.count++
      if (level && (!previous.level || level > previous.level)) previous.level = level
      continue
    }
    const localized = localize(entry)
    const chosenSpell = variant && entry.choice === 'spell' ? spellById.get(variant) : undefined
    const choice = !variant ? undefined : entry.choice === 'attribute' ? (english ? englishStats : stats)[variant as keyof typeof stats]
      : entry.choice === 'training' ? (english ? englishSkills[variant as Skill] : skills[variant as Skill]?.name)
        : chosenSpell ? displayName(language, chosenSpell) : entry.choice === 'being-type' ? t(beingTypes[variant as keyof typeof beingTypes], variant) : undefined
    const creatureUse = perkCreatureUse[entry.id as keyof typeof perkCreatureUse]
    perks.set(key, { ...localized, name: [localized.name, choice].filter(Boolean).join(' · '), group, origin, level, count: 1,
      granted: slot.startsWith('ancestry-'), entry, visibility: playTalentVisibility(entry.id, sheet, variant), creatureUse })
  }
  const entries = [
    ...sheet.traits.map((entry) => ({ id: entry.id, name: displayName(language, entry),
      text: traitText(entry, sheet.draconicElement, english), source: ancestry, group: groupOrder.ancestry,
      indicator: <PerkPurposeIcons entry={entry} />,
      sortLevel: 0, visibility: playTalentVisibility(entry.id, sheet) })),
    ...sheet.features.map((entry) => ({ id: entry.id, ...localize(entry), source: perkSourceText(language, heroClass, entry.level),
      indicator: <PerkPurposeIcons entry={entry} />,
      group: groupOrder.class, sortLevel: entry.level, visibility: playTalentVisibility(entry.id, sheet) })),
    ...[...perks].map(([id, perk]) => ({ id, name: perk.count > 1 ? `${perk.name} ×${perk.count}` : perk.name,
      text: perk.text, source: perk.granted ? [t('Talento concedido', 'Granted perk'), perk.origin].filter(Boolean).join(' · ')
        : perkSourceText(language, perk.origin, perk.level),
      indicator: <PerkPurposeIcons entry={perk.entry} source />,
      group: groupOrder[perk.group],
      visibility: perk.visibility,
      related: perk.creatureUse && <p><a href={`#${creatureReferencePages[perk.creatureUse]}`}>
        {t('Ver criaturas elegíveis', 'See eligible creatures')}</a></p>,
      sortLevel: perk.group === 'class' ? (perk.level ?? 1) : 0 })),
  ].sort((a, b) => a.group - b.group || a.sortLevel - b.sortLevel || a.name.localeCompare(b.name, language))
  const hasHidden = entries.some(({ visibility }) => visibility !== 'Operational')
  const VisibilityIcon = showHidden ? Eye : EyeOff
  return entries.length > 0 && <Section id="habilidades-jogo" title={t('Talentos', 'Perks')} lead={hasHidden &&
    <button type="button" className="icon-action" aria-label={t('Mostrar talentos ocultos', 'Show hidden perks')}
      aria-pressed={showHidden} onClick={() => setShowHidden(!showHidden)}>
      <VisibilityIcon size={18} aria-hidden="true" />
    </button>
  }>
    <TextBlocks entries={entries.map((entry) => ({ ...entry, hidden: entry.visibility !== 'Operational' && !showHidden }))} />
  </Section>
}

export function PlayAttributes({ sheet }: { sheet: Character }) {
  const english = useLanguage() === 'en'
  const t = useT()
  return <details id="atributos-jogo" className="sheet-section reference play-attributes">
    <summary><h2>{t('Atributos', 'Stats')}</h2></summary>
    <dl className="play-stats">{sheet.stats.map(({ id, name, value }) =>
      <div key={id}><dt><AttributeHint stat={id} name={english ? englishStats[id] : name} /></dt><dd>{value ?? '—'}</dd></div>)}</dl>
  </details>
}
