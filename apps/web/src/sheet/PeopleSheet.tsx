import { Dices } from 'lucide-react'
import { perkTitles, titleCase, traitTitles } from '@vagabond/rulebook/editorial-names'
import classReference from '@vagabond/rulebook/class-reference.json' with { type: 'json' }
import { ancestryDie, classDie, rollAncestry, rollClass, rolledAncestry, rolledClass } from '@vagabond/rulebook/creation-rolls'
import { draconicElements, elementName, traitText } from '@vagabond/rulebook/draconic'
import { ancestries, classes, perks } from '@vagabond/rulebook/people'
import { describeClass, summarizeAncestry } from '@vagabond/rulebook/people-help'
import { characterName, englishPeopleNames } from '@vagabond/rulebook/character-names'
import { englishPeopleText } from '@vagabond/rulebook/people-en'
import { englishSkillDescriptions } from '@vagabond/rulebook/locale'
import type { Character } from '@vagabond/domain/character'
import { deriveCharacter } from '@vagabond/domain/character'
import { arrays, beingTypes, money, skillIds, skills, statIds, stats } from '@vagabond/domain/choices'
import { assignClassAttributes, attributePriorities, suggestTrainings } from '@vagabond/domain/creation-suggestions'
import type { Decisions, Issue, PerkDecision, Skill, Stat } from '@vagabond/domain/choices'
import { ancestryTrainingSkills, perkById, perkRequirementsForSlot, perkSlotTrainings } from '@vagabond/domain/abilities'
import { jesterPaths } from '@vagabond/domain/progress'
import { RandomSelectField, Section, SelectField, TextBlocks } from './controls'
import { assignedSpellIds, SpellPicker } from './SpellPicker'
import { MechanicalParagraphs } from './MechanicalText'
import { perkAcquisition, perkRequirementText, perkSourceText } from './perk-text'
import { displayName, englishSkills, englishStats, englishTypes, useLanguage, useT } from './language'
import type { Language } from './language'
import { ancestryMarker, RuleMarkers } from './RuleMarker'
import { ClassIndicators } from './ClassIndicators'
import { PerkPurposeIcons, perkSelectOptions } from './PerkIndicators'
import { AttributeHint, attributeEffects, SkillLabel, skillAttributeTag } from './SheetLabels'

export type SheetProps = { state: Decisions; sheet: Character; change: (patch: Partial<Decisions>) => void }

function ancestryTraitEntries(sheet: Character, language: Language) {
  return sheet.traits.map((entry) => ({
    id: entry.id, name: displayName(language, entry),
    text: traitText(entry, sheet.draconicElement, language === 'en'),
    indicator: <PerkPurposeIcons entry={entry} />,
  }))
}

function abilityEntry(entry: Character['features'][number] | Character['perks'][number]['entry'], language: Language) {
  return {
    id: entry.id, name: displayName(language, entry),
    text: language === 'en' ? entry.englishText ?? englishPeopleText[`${entry.page}:${entry.original}`] ?? entry.text : entry.text,
  }
}

function classFeatureEntries(sheet: Character, language: Language, origin?: string) {
  return sheet.features.map((entry) => ({
    ...abilityEntry(entry, language), source: perkSourceText(language, origin, entry.level),
    indicator: <PerkPurposeIcons entry={entry} />,
  }))
}

export const statOptions = (english: boolean) => statIds.map((id) => ({ id, name: english ? englishStats[id] : stats[id] }))
export const skillOptions = (english: boolean) => skillIds.map((id) => {
  const { name, stat } = skills[id]
  return { id, name: `${skillAttributeTag(stat, english ? 'en' : 'pt')} ${english ? englishSkills[id] : name}` }
})

export function englishIssue({ area, field, severity }: Issue) {
  if (area === 'progressao') return `Review the advancement choice for level ${field.split('-')[1]}.`
  if (field === 'ancestry') return 'Choose an ancestry.'
  if (field === 'resistance') return 'Choose the Draken’s element.'
  if (field === 'heroClass') return 'Choose a class.'
  if (field === 'array') return 'Choose a stat array.'
  if (Object.hasOwn(englishStats, field)) return `Assign an available value to ${englishStats[field as Stat]}.`
  if (field === 'potential') return 'Choose a stat below 7 for Strong Potential.'
  if (field === 'ancestryTraining') return 'Choose an available ancestry training.'
  if (field.startsWith('train-') || field.startsWith('class-train-')) return severity === 'error' ? 'Review this training for duplicates or an unavailable slot.' : 'Choose an additional training.'
  if (field === 'jester-path') return 'Choose the first Sickle & Lute Feature.'
  if (field.startsWith('perk-')) return severity === 'error' ? 'Review this perk’s prerequisites and choices.' : 'Choose a perk.'
  if (field === 'damage-base') return 'At least one class spell needs a damage base.'
  if (field === 'spell-overlap') return 'Record the GM’s ruling for the redundant spell grant.'
  if (field.startsWith('spell-')) return 'Choose an available spell for this slot.'
  if (field === 'ancestryCastSkill') return 'Choose a casting skill for the ancestry spell.'
  if (field === 'elfSkill') return 'Choose a casting skill for the elven spell.'
  if (field.startsWith('formula')) return 'Choose unique formulas within the limit and fill each available slot.'
  if (field === 'balance') return 'Purchases exceed available wealth.'
  if (field === 'capacity') return 'Reduce the inventory to fit within capacity.'
  if (field === 'wielding') return 'Use at most two hands and three slots for equipped weapons.'
  if (field === 'held-focus') return 'Choose a valid Trinket from your carried gear.'
  if (field === 'ritual-dagger') return 'The ritual dagger must be carried and requires the Athame perk.'
  if (field.startsWith('slots-')) return 'Enter the item’s slot cost as ruled by your GM.'
  if (field.startsWith('buy-')) return 'Review the item, metal and quantity for this purchase.'
  if (field.startsWith('metal-')) return 'Record the GM’s decision about this metal variant.'
  return 'Review this equipment selection.'
}

export function Identity({ state, sheet, change, selectClass }: SheetProps & { selectClass: (id: string) => void }) {
  const language = useLanguage()
  const t = useT()
  const ancestry = sheet.ancestry
  const selectedAncestryMarker = ancestry && ancestryMarker(ancestry, language)
  const heroClass = classes.find(({ id }) => id === state.heroClass)
  const gender = state.gender ?? 'masculine'
  const english = language === 'en'
  const trainings = (origin: string) => [...sheet.trainings].filter(([, sources]) => sources.includes(origin))
    .map(([id]) => english ? englishSkills[id] : skills[id].name).join(', ')
  const granted = sheet.perks.flatMap(({ entry, slot }) => {
    const { group, level } = perkAcquisition(slot)
    if (group === 'general') return []
    return [{ ...abilityEntry(entry, language), id: slot, group,
      source: perkSourceText(language, undefined, level), indicator: <PerkPurposeIcons entry={entry} source /> }]
  })
  const ancestryTraining = ancestry && trainings(ancestry.name)
  const classTraining = sheet.heroClass && trainings(sheet.heroClass.name)
  const genderChoice = <span className="gender-choice" role="radiogroup" aria-label={t('Gênero do personagem', 'Character gender')}>
    {(['masculine', 'feminine'] as const).map((value) => <label key={value}>
      <input type="radio" name="character-gender" value={value} className="sr-only" checked={gender === value}
        onChange={() => change({ gender: value })} />
      <span>{value === 'masculine' ? t('Masculino', 'Masculine') : t('Feminino', 'Feminine')}</span>
    </label>)}
  </span>
  return <Section id="identidade" title={t('Identidade', 'Identity')} lead={genderChoice}>
    <div className="field-grid identity-choices">
      <div>
        <SelectField id="ancestry" label={t('Ancestralidade', 'Ancestry')} value={state.ancestry}
          options={ancestries.map((entry) => {
            const marker = ancestryMarker(entry, language)
            return {
              id: entry.id, name: titleCase(characterName(entry, gender, english)),
              indicators: <span className="ancestry-option-details">
                {marker && <RuleMarkers markers={[{ ...marker, iconOnly: true }]} />}
                <small>{english ? englishTypes[entry.type] ?? entry.type : entry.type}</small>
              </span>,
            }
          })}
          onChange={(id) => change({ ancestry: id })} descriptionId={ancestry ? 'ancestry-help' : undefined}
          roll={{ dice: ancestryDie, option: rolledAncestry, draw: rollAncestry }} />
        {ancestry && <div className="choice-description" id="ancestry-help">
          <p>{summarizeAncestry(ancestry.id, gender, english)}</p>
          {selectedAncestryMarker && <RuleMarkers markers={[{ ...selectedAncestryMarker, iconOnly: true }]} />}
        </div>}
        {ancestry?.id === 'draken' && <div className="draconic-element">
          <SelectField id="resistance" label={t('Elemento dracônico', 'Draconic element')} value={sheet.draconicElement}
            options={draconicElements.map((id) => ({ id, name: elementName(id, language === 'en') }))}
            onChange={(id) => change({ resistance: id as Decisions['resistance'] })}
            roll={{ dice: 'd4', option: (result) => draconicElements[result - 1] }} />
        </div>}
      </div>
      <div>
        <SelectField id="heroClass" label={t('Classe', 'Class')} value={state.heroClass} options={classes.map((entry) => ({
          id: entry.id, name: titleCase(characterName(entry, gender, english)), indicators: <ClassIndicators entry={entry} />,
        }))} onChange={selectClass} descriptionId={sheet.heroClass ? 'class-help' : undefined}
          roll={{ dice: classDie, option: rolledClass, draw: rollClass }} />
        {heroClass && <div className="choice-description" id="class-help">
          <p>{describeClass(heroClass, gender, english)}</p>
          <ClassIndicators entry={heroClass} />
        </div>}
      </div>
    </div>
    {(ancestry || sheet.heroClass) && <details className="identity-extra">
      <summary>{t('Habilidades e treinamentos', 'Traits, perks and training')}</summary>
      <div className="identity-origins">
        {ancestry && <section className="identity-origin" aria-label={t('Ancestralidade', 'Ancestry')}>
          <dl className="identity-facts">
            <div><dt>{t('Tipo', 'Being type')}</dt><dd>{t(ancestry.type, englishTypes[ancestry.type] ?? ancestry.type)}</dd></div>
            <div><dt>{t('Tamanho', 'Size')}</dt><dd>{t(ancestry.size, 'Medium')}</dd></div>
            {ancestryTraining && <div className="identity-training"><dt>{t('Treinamentos', 'Training')}</dt><dd>{ancestryTraining}</dd></div>}
          </dl>
          <TextBlocks entries={[...ancestryTraitEntries(sheet, language), ...granted.filter(({ group }) => group === 'ancestry')]} />
        </section>}
        {sheet.heroClass && <section className="identity-origin" aria-label={t('Classe', 'Class')}>
          {classTraining && <dl className="identity-facts">
            <div className="identity-training"><dt>{t('Treinamentos', 'Training')}</dt><dd>{classTraining}</dd></div>
          </dl>}
          <TextBlocks entries={[...classFeatureEntries(sheet, language), ...granted.filter(({ group }) => group === 'class')]} />
        </section>}
      </div>
    </details>}
  </Section>
}

export function Attributes({ state, sheet, change }: SheetProps) {
  const t = useT()
  const english = useLanguage() === 'en'
  const array = state.array === null ? undefined : arrays[state.array]
  const heroClass = sheet.heroClass
  const priorities = classReference[heroClass?.id as keyof typeof classReference]?.stats as Stat[] | undefined
  const low = heroClass && attributePriorities[heroClass.id]?.low
  const nameOf = (id: Stat) => (english ? englishStats : stats)[id]
  const remaining: number[] = array ? [...array] : []
  for (const value of Object.values(state.base)) if (remaining.includes(value)) remaining.splice(remaining.indexOf(value), 1)
  return <Section id="atributos" title={t('Atributos', 'Stats')} lead={array && `${remaining.length} ${t('valores por distribuir', 'scores to assign')}`}>
    <div className="attribute-toolbar" data-has-array={Boolean(array)}>
      <SelectField id="array" label={t('Valores', 'Scores')} value={state.array === null ? '' : String(state.array)}
        options={arrays.map((entries, index) => ({ id: String(index), name: entries.join(' / ') }))}
        roll={{ dice: 'd8', option: (result) => String(result - 1) }}
        onChange={(value) => change({ array: value === '' ? null : Number(value) })} />
      <button className="dice-button" type="button" disabled={!array || !heroClass}
        aria-describedby={array && !heroClass ? 'attribute-suggestion-status' : undefined} onClick={() => {
          if (array && heroClass) change({ base: assignClassAttributes(array, heroClass, state.potential, Math.random) })
        }}><Dices aria-hidden="true" size={17} /> {t('Distribuir atributos', 'Assign stats')}</button>
    </div>
    {array && !heroClass && <p className="unavailable-reason" id="attribute-suggestion-status">
      {t('Escolha uma classe para usar a distribuição sugerida.', 'Choose a class to use the suggested allocation.')}
    </p>}
    <div className="stat-grid" data-has-array={Boolean(array)}>
      {sheet.stats.map(({ id, value, base }) => {
        const values = [...new Set(base === null ? remaining : [...remaining, base])].sort((a, b) => b - a)
        const hasBonus = base !== null && value !== base
        return <div key={id} className="stat-cell">
          <strong aria-hidden={!hasBonus}><span className="sr-only">{t('Total', 'Total')} </span>{value ?? '—'}</strong>
          <SelectField id={id} label={nameOf(id)} labelContent={<AttributeHint stat={id} name={nameOf(id)} />}
            value={base === null ? '' : String(base)} disabled={!array}
            blank={t('Base', 'Base')} options={values.map((n) => ({ id: String(n), name: String(n) }))}
            onChange={(next) => change({ base: { ...state.base, [id]: next === '' ? undefined : Number(next) } })} />
        </div>
      })}
    </div>
    {priorities && <small className="quiet attribute-priorities">
      {t('Atributos-chave da classe', 'Key class stats')} · {priorities.map(nameOf).join(', ')}
      {low && <> · {t('Menor prioridade sugerida', 'Suggested lowest priority')} · {nameOf(low)}</>}
    </small>}
    {state.ancestry === 'human' && <SelectField id="potential" label={t(`${traitTitles['strong-potential']} (+1)`, 'Strong Potential (+1)')} value={state.potential}
      options={statOptions(english).filter(({ id }) => (state.base[id] ?? 0) < 7)} onChange={(value) => change({ potential: value as Decisions['potential'] })} />}
    <details className="reference attribute-reference">
      <summary>{t('Atributos', 'Stats')}</summary>
      <dl>
        {statIds.map((id) => <div key={id}><dt>{nameOf(id)}</dt><dd>{attributeEffects[id][english ? 1 : 0]}</dd></div>)}
      </dl>
    </details>
  </Section>
}

export function Training({ state, sheet, change }: SheetProps) {
  const t = useT()
  const english = useLanguage() === 'en'
  const count = sheet.trainingCount ?? 0
  const classTrainingSlots = Array.from({ length: sheet.heroClass?.extraTrainings ?? 0 }, (_, index) => index)
  const options = skillOptions(english)
  const orphaned = Object.keys(state.trainings).map(Number).filter((slot) => slot >= count)
  const remaining = sheet.issues.filter(({ field }) => field.startsWith('train-') && Number(field.slice(6)) < count).length
  const ancestryOptions = ancestryTrainingSkills(sheet.ancestry)
  const ancestryPending = ancestryOptions.length > 0 && !state.ancestryTraining
  const hasOpenTraining = ancestryPending || classTrainingSlots.some((index) => !state.classTrainings?.[index])
    || Array.from({ length: count }, (_, index) => !state.trainings[index]).some(Boolean)
  const fillUnavailable = !sheet.heroClass || sheet.stats.some(({ value }) => value === null)
    ? t('Escolha a classe e complete os atributos.', 'Choose a class and finish assigning stats.')
    : !hasOpenTraining ? t('Nenhuma vaga de treino livre.', 'No open training slots.') : null
  return <Section id="treinos" title={t('Treinamentos e perícias', 'Training and skills')} lead={sheet.trainingCount === null ? t('Razão pendente', 'Reason pending') : `${remaining} ${t('escolhas de Razão restantes', 'Reason choices remaining')}`}>
    <div className="dice-control suggestion-controls">
      <button className="dice-button" type="button" disabled={Boolean(fillUnavailable)}
        aria-describedby={fillUnavailable ? 'training-suggestion-status' : undefined} onClick={() => {
          change(suggestTrainings(state, sheet, Math.random))
        }}><Dices aria-hidden="true" size={17} /> {t('Preencher treinos livres', 'Fill open training slots')}</button>
      {fillUnavailable && <small className="unavailable-reason" id="training-suggestion-status">{fillUnavailable}</small>}
    </div>
    <div className="field-grid">
      {ancestryOptions.length > 0 && <SelectField id="ancestryTraining" label={t('Treinamento de ancestralidade', 'Ancestry training')} value={state.ancestryTraining}
        options={options.filter(({ id }) => ancestryOptions.includes(id) && (sheet.ancestry?.trainingsChoice !== true
          || !sheet.trainings.has(id) || state.ancestryTraining === id))} onChange={(id) => change({ ancestryTraining: id as Skill | '' })} />}
      {classTrainingSlots.map((index) => <SelectField key={`class-${index}`} id={`class-train-${index}`}
        label={`${t('Treinamento de classe', 'Class training')} ${index + 1}`} value={state.classTrainings?.[index] ?? ''}
        options={options.filter(({ id }) => !sheet.trainings.has(id) || state.classTrainings?.[index] === id)}
        onChange={(id) => {
          const classTrainings = { ...state.classTrainings }
          if (id) classTrainings[index] = id as Skill
          else delete classTrainings[index]
          change({ classTrainings })
        }} />)}
      {Array.from({ length: count }, (_, index) => <SelectField key={index} id={`train-${index}`} label={`${t('Treinamento de Razão', 'Reason training')} ${index + 1}`} value={state.trainings[index] ?? ''}
        options={options.filter(({ id }) => !sheet.trainings.has(id) || state.trainings[index] === id)}
        onChange={(id) => {
          const trainings = { ...state.trainings }
          if (id) trainings[index] = id as Skill
          else delete trainings[index]
          change({ trainings })
        }} />)}
    </div>
    {orphaned.map((index) => <button key={index} id={`train-${index}`} className="text-button" type="button" onClick={() => {
      const trainings = { ...state.trainings }
      delete trainings[index]
      change({ trainings })
    }}>{t('Retirar treino sem vaga', 'Remove training without a slot')} {index + 1}</button>)}
    <details className="reference skill-reference"><summary>{t('Perícias', 'Skills')}</summary>
      <table className="rule-table"><thead><tr><th>{t('Perícia', 'Skill')}</th><th>{t('Base', 'Base')}</th><th>{t('Efetiva', 'Effective')}</th></tr></thead>
        <tbody>{sheet.skillList.map(({ id, name, stat, base, difficulty, trained, text, sources, socialCrit }) => <tr key={id}>
          <td><details><summary><SkillLabel name={english ? englishSkills[id] : name} stat={stat} trained={trained} emphasized /></summary>
            <p>{english ? englishSkillDescriptions[id] : text}</p>
            {socialCrit !== undefined && <p>{t('Crítico em testes sociais de Influência', 'Critical on social Influence Checks')} · {socialCrit}+</p>}
            {id === 'craft' && <p>{t('Valor que pode fabricar por Jornada', 'Value you can craft per Shift')} · {sheet.craftLimit === null ? '—' : money(sheet.craftLimit, english)}. {t('Use ferramentas ou um ambiente adequado e materiais no valor de pelo menos metade do valor dos itens.', 'Use suitable tools or a workspace and materials worth at least half the value of the items.')}</p>}
            <small>{english ? englishStats[stat] : stats[stat]}{sources.length > 0 && ` · ${english ? sources.map(englishSource).join(', ') : sources.join(', ')}`}</small></details></td>
          <td>{base ?? '—'}</td><td>{difficulty ?? '—'}</td>
        </tr>)}</tbody>
      </table>
    </details>
  </Section>
}

const localizedPerkSlots: Record<string, string> = { initial: 'Starting perk', ancestry: 'Aptitude perk', 'ancestry-beefy': 'Beefy perk' }
export function englishSource(source: string): string {
  return englishPeopleNames.get(source)
    ?? ({ 'Razão': 'Reason', 'Gratuito': 'Free', 'Compra avulsa': 'Purchase', 'Recebido em jogo': 'Received in play',
      'Fabricado em jogo': 'Crafted in play', 'Lembrado com Sempre preparado': 'Recalled with Resourceful',
      'Habilidade inicial': 'Starting perk', 'Habilidade de Aptidão': 'Aptitude perk' } as Record<string, string>)[source]
    ?? (source.startsWith('Habilidade de ') ? `Class perk (${englishSource(source.slice('Habilidade de '.length))})`
      : source.replace('Estilo de combate · ', 'Fighting Style · ').replace('Razão · ', 'Reason · ').replace(/Nível (?=\d)/, 'Level '))
}

export function Abilities({ state, sheet, change }: SheetProps) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  const heroClass = sheet.heroClass && displayName(language, sheet.heroClass)
  const ancestry = sheet.ancestry && displayName(language, sheet.ancestry)
  const slotSource = (slot: string) => {
    const { group, level } = perkAcquisition(slot)
    return perkSourceText(language, group === 'class' ? heroClass : group === 'ancestry' ? ancestry : undefined, level)
  }
  const setPerk = (slot: string, value: PerkDecision | undefined) => {
    const perks = { ...state.perks }
    if (value) perks[slot] = value
    else delete perks[slot]
    change({ perks })
  }
  const pending = sheet.perkSlots.filter(({ id }) => !sheet.perks.some(({ slot }) => slot === id)).length
  const skillName = (id: Skill) => english ? englishSkills[id] : skills[id].name
  const assignedSpells = assignedSpellIds(state, sheet)
  return <Section id="habilidades" title={t('Habilidades', 'Perks')} lead={pending ? t(`${pending} por escolher`, `${pending} to choose`) : undefined}>
    {sheet.heroClass?.id === 'jester' && <SelectField id="jester-path" label={t('Foice e Alaúde', 'Sickle & Lute')}
      value={state.jesterPath ?? ''} options={[
        { id: 'virtuoso', name: 'Virtuoso' },
        { id: 'sneak-attack', name: t('Ataque Furtivo', 'Sneak Attack') },
      ]} onChange={(id) => change({ jesterPath: jesterPaths.find((path) => path === id) })} />}
    <TextBlocks entries={classFeatureEntries(sheet, language, heroClass)} />
    <TextBlocks entries={[
      ...sheet.perks.filter(({ decision }) => !decision).map(({ entry, slot }) => ({ ...entry,
        name: displayName(language, entry), text: t(entry.text, englishPeopleText[`${entry.page}:${entry.original}`] ?? entry.text),
        indicator: <PerkPurposeIcons entry={entry} source />,
        source: slotSource(slot) })),
      ...ancestryTraitEntries(sheet, language).filter(({ id }) => id !== 'ascendancy')
        .map((entry) => ({ ...entry, source: ancestry })),
    ]} />
    {sheet.heroClass?.id === 'bard' && <p className="quiet">{t(
      'Versatilidade dispensa os pré-requisitos de atributo das habilidades gerais.',
      'Well-Versed waives perk stat prerequisites.',
    )}</p>}
    {sheet.objectRulingCandidates.length > 0 && <details className="reference">
      <summary>{t('Arma Instantânea · Decisão da Mesa', 'Instant Weapon · GM Ruling')}</summary>
      {sheet.objectRulingCandidates.map(({ entry: spell, pt, en }) => {
        const key = `object-spell-${spell.id}`
        return <div key={key} className="catalog-description">
          <p className="quiet">{t(pt, en)}</p>
          <SelectField id={key} label={`${displayName(language, spell)} · ${t('decisão da mesa', 'GM ruling')}`} value={state.rulings[key] ?? ''}
            options={[{ id: 'confirmed', name: t('A mesa confirmou que este feitiço cria um Objeto', 'The GM ruled that this spell creates an Object') }]}
            onChange={(value) => change({ rulings: { ...state.rulings, [key]: value } })} />
        </div>
      })}
    </details>}
    <div className="choice-list">
      {sheet.perkSlots.map((slot) => {
        const decision = state.perks[slot.id]
        const entry = decision && perkById.get(decision.id)
        const label = english ? localizedPerkSlots[slot.id] ?? englishSource(slot.label) : slot.label
        const source = slotSource(slot.id)
        const fieldId = `perk-${slot.id}`
        const training = slot.mode === 'normal' ? undefined : perkSlotTrainings[slot.mode]
        const otherRequirements = slot.mode === 'witch'
          ? t('Os demais pré-requisitos da habilidade também se aplicam.', 'The other perk prerequisites also apply.')
          : t('A vaga dispensa os demais pré-requisitos.', 'This slot waives the other prerequisites.')
        const otherPerks = { ...state.perks }
        delete otherPerks[slot.id]
        const preview = decision ? deriveCharacter({ ...state, perks: otherPerks }) : sheet
        const strict = slot.mode !== 'normal' || Boolean(slot.grantedChoices)
        const eligible: typeof perks[number][] = []
        const unavailable: typeof perks[number][] = []
        for (const item of perks) {
          if (preview.perkReasons(item, slot).length === 0) eligible.push(item)
          else if (!strict) unavailable.push(item)
        }
        const options = perkSelectOptions(eligible, language, slot, unavailable)
        const requirements = entry && perkRequirementsForSlot(entry, slot).map((rule) => perkRequirementText(rule, language))
        const variantOptions = entry?.choice === 'attribute' ? statOptions(english)
          : entry?.choice === 'training' ? optionsTraining()
          : entry?.choice === 'being-type' ? Object.entries(beingTypes).map(([id, name]) => ({ id, name: english ? `${id[0].toUpperCase()}${id.slice(1)}` : name }))
          : []
        function optionsTraining() {
          return skillOptions(english).filter(({ id }) => !sheet.trainings.has(id) || decision?.variant === id)
        }
        return <div key={slot.id}>
          <div className="perk-picker" id={fieldId} data-selected-id={decision?.id ?? ''}>
            {training && <p id={`${fieldId}-training`} className="perk-slot-requirement">
              <strong>{t('Treinamento', 'Training')}: {training.map(skillName).join(t(' ou ', ' or '))}</strong>
              {' '}<span>{otherRequirements}</span>
            </p>}
            <RandomSelectField id={`${fieldId}-input`} label={label} value={decision?.id ?? ''} options={options} catalog
              blank={eligible.length ? undefined : t('Nenhuma habilidade elegível', 'No eligible perks')}
              randomLabel={t('Sortear habilidade', 'Randomize perk')}
              descriptionId={training ? `${fieldId}-training` : undefined}
              onChange={(id) => setPerk(slot.id, id ? { id } : undefined)} />
            {entry && <details key={entry.id} className="reference catalog-detail">
              <summary><span className="marked-title">
                <span>{displayName(language, entry)}</span>
                <PerkPurposeIcons entry={entry} source />
              </span>{source && <small>{source}</small>}</summary>
              <div className="catalog-description">
                <MechanicalParagraphs text={t(entry.text, entry.englishText ?? englishPeopleText[`${entry.page}:${entry.original}`] ?? entry.text)} />
                {!!requirements?.length && <p className="quiet"><strong>{t('Pré-requisitos', 'Prerequisites')}</strong> · {requirements.join(' · ')}</p>}
              </div>
            </details>}
          </div>
          {entry && decision && entry.choice === 'spell' && <SpellPicker id={`perk-spell-${slot.id}`} label={t(`Feitiço de ${titleCase(perkTitles['magical-secret'])}`, 'Magical Secret spell')} value={decision.variant ?? ''}
            available={(spell) => !sheet.spells.some(({ entry }) => entry.id === spell.id) || spell.id === sheet.heroClass?.casting?.requiredSpell}
            canRoll={(spell) => !assignedSpells.has(spell.id)}
            onChange={(id) => setPerk(slot.id, { ...decision, variant: id || undefined })} />}
          {entry && decision && variantOptions.length > 0 && <SelectField id={`variant-${slot.id}`} label={`${t('Escolha de', 'Choice for')} ${displayName(language, entry)}`} value={decision.variant ?? ''}
            options={variantOptions} onChange={(id) => setPerk(slot.id, { ...decision, variant: id || undefined })} />}
        </div>
      })}
    </div>
  </Section>
}
