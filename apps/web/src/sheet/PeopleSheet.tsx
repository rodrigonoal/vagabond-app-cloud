import { Dices, Eraser, Info, Star } from 'lucide-react'
import useMediaQuery from '@mui/material/useMediaQuery'
import classReference from '@vagabond/rulebook/class-reference.json' with { type: 'json' }
import { perkTitles, titleCase, traitTitles } from '@vagabond/rulebook/editorial-names'
import { ancestryDie, classDie, rollAncestry, rollClass, rolledAncestry, rolledClass } from '@vagabond/rulebook/creation-rolls'
import { draconicElements, elementName, traitText } from '@vagabond/rulebook/draconic'
import { ancestries, classes, perks } from '@vagabond/rulebook/people'
import type { Requirement } from '@vagabond/rulebook/people'
import { classHelp, describeAncestry, describeClass, summarizeAncestry } from '@vagabond/rulebook/people-help'
import { characterName, englishPeopleNames } from '@vagabond/rulebook/character-names'
import { englishPeopleText } from '@vagabond/rulebook/people-en'
import type { Character } from '@vagabond/domain/character'
import { deriveCharacter } from '@vagabond/domain/character'
import { arrays, beingTypes, money, skillIds, skills, statIds, stats } from '@vagabond/domain/choices'
import { keyAttributeGroups, suggestAttributes, suggestTrainings } from '@vagabond/domain/creation-suggestions'
import type { Decisions, Issue, PerkDecision, Skill, Stat } from '@vagabond/domain/choices'
import { ancestryTrainingSkills, perkById, perkRequirementsForSlot } from '@vagabond/domain/abilities'
import { jesterPaths } from '@vagabond/domain/progress'
import { EditorSection, RandomSelectField, SelectField, TextBlocks } from './controls'
import { ClickOnlyHelp, HelperText } from './HelperText'
import { assignedSpellIds, SpellPicker } from './SpellPicker'
import { MechanicalText } from './MechanicalText'
import { perkAcquisition, perkRequirementText, perkSourceText } from './perk-text'
import { displayName, englishSkills, englishStats, englishTypes, localizedSkillList, useLanguage, useT } from './language'
import type { Language } from './language'
import { ancestryMarker, RuleMarkers } from './RuleMarker'
import { ClassIndicators, Complexity, useClassMarkers } from './ClassIndicators'
import { ClassReference } from './ClassReference'
import { AncestryReference } from './AdditionalReferences'
import { useAncestryTraitMarkers } from './identity-icons'
import { PerkPurposeIcons, perkSelectOptions, usePerkCatalogChoices } from './PerkIndicators'
import { AttributeHint, ruleHintHoverDelay, SkillLabel, skillAttributeTag, skillHelpText } from './SheetLabels'
import { CatalogChooser } from './CatalogChooser'
import { nightRpgPreview } from './night-rpg-preview'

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

function classFeatureEntry(entry: Character['features'][number], language: Language, origin?: string) {
  return {
    ...abilityEntry(entry, language), source: perkSourceText(language, origin, entry.level),
    indicator: <PerkPurposeIcons entry={entry} />,
  }
}

export const statOptions = (english: boolean) => statIds.map((id) => ({ id, name: english ? englishStats[id] : stats[id] }))
export const skillOptions = (english: boolean) => {
  const language = english ? 'en' : 'pt'
  return localizedSkillList(language, skillIds.map((id) => ({ id, ...skills[id] })))
    .map(({ id, stat, name }) => ({ id, name: `${skillAttributeTag(stat, language)} ${name}` }))
}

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
  if (field === 'ritual-dagger') return 'The Athame must be in your inventory and requires the Athame perk.'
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
  const classMarkersFor = useClassMarkers()
  const ancestryTraitsFor = useAncestryTraitMarkers()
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
  return <EditorSection id="identidade" issues={sheet.issues} title={t('Identidade', 'Identity')} lead={genderChoice}>
    <div className="field-grid identity-choices">
      <div>
        {nightRpgPreview ? <div id="ancestry" tabIndex={-1}>
          <CatalogChooser id="ancestry-input" label={t('Ancestralidade', 'Ancestry')} kind="ancestries" value={state.ancestry ?? ''}
            randomLabel={t(`Rolar ${ancestryDie} · Ancestralidade`, `Roll ${ancestryDie} · Ancestry`)} draw={() => rolledAncestry(rollAncestry())}
            choices={ancestries.map((entry) => {
              const marker = ancestryMarker(entry, language)
              return { id: entry.id, name: titleCase(characterName(entry, gender, english)), markers: [...marker ? [marker] : [], ...ancestryTraitsFor(entry)],
                preview: describeAncestry(entry, english), keywords: [entry.name, entry.original],
                metadata: english ? englishTypes[entry.type] ?? entry.type : entry.type, rules: <AncestryReference entry={entry} /> }
            })}
            selected={ancestry && <p className="catalog-chooser-row"><span className="marked-title">
              {selectedAncestryMarker && <RuleMarkers markers={[selectedAncestryMarker]} />}
              <strong>{titleCase(characterName(ancestry, gender, english))}</strong></span></p>}
            onChange={(id) => change({ ancestry: id })} />
        </div> : <><SelectField id="ancestry" label={t('Ancestralidade', 'Ancestry')} value={state.ancestry}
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
        </div>}</>}
        {ancestry?.id === 'draken' && <div className="draconic-element">
          <SelectField id="resistance" label={t('Elemento dracônico', 'Draconic element')} value={sheet.draconicElement}
            options={draconicElements.map((id) => ({ id, name: elementName(id, language === 'en') }))}
            onChange={(id) => change({ resistance: id as Decisions['resistance'] })}
            roll={{ dice: 'd4', option: (result) => draconicElements[result - 1] }} />
        </div>}
      </div>
      <div>
        {nightRpgPreview ? <div id="heroClass" tabIndex={-1}>
          <CatalogChooser id="heroClass-input" label={t('Classe', 'Class')} kind="classes" value={state.heroClass ?? ''}
            randomLabel={t(`Rolar ${classDie} · Classe`, `Roll ${classDie} · Class`)} draw={() => rolledClass(rollClass())}
            choices={classes.map((entry) => ({ id: entry.id, name: titleCase(characterName(entry, gender, english)),
              markers: classMarkersFor(entry), preview: describeClass(entry, gender, english), keywords: [entry.name, entry.original],
              metadata: <Complexity value={classHelp[entry.id].complexity} />,
              rules: <ClassReference entry={entry} description={describeClass(entry, gender, english)} gender={gender} /> }))}
            selected={heroClass && <p className="catalog-chooser-row"><span className="marked-title">
              <RuleMarkers markers={classMarkersFor(heroClass)} />
              <strong>{titleCase(characterName(heroClass, gender, english))}</strong></span></p>}
            onChange={selectClass} />
        </div> : <><SelectField id="heroClass" label={t('Classe', 'Class')} value={state.heroClass} options={classes.map((entry) => ({
          id: entry.id, name: titleCase(characterName(entry, gender, english)), indicators: <ClassIndicators entry={entry} />,
        })).sort((a, b) => a.name.localeCompare(b.name, language))} onChange={selectClass} descriptionId={sheet.heroClass ? 'class-help' : undefined}
          roll={{ dice: classDie, option: rolledClass, draw: rollClass }} />
        {heroClass && <div className="choice-description" id="class-help">
          <p>{describeClass(heroClass, gender, english)}</p>
          <ClassIndicators entry={heroClass} />
        </div>}</>}
      </div>
    </div>
    {!nightRpgPreview && (ancestry || sheet.heroClass) && <details className="identity-extra">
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
          <TextBlocks entries={[...sheet.features.map((entry) => classFeatureEntry(entry, language)), ...granted.filter(({ group }) => group === 'class')]} />
        </section>}
      </div>
    </details>}
  </EditorSection>
}

const editorStatOrder: readonly Stat[] = ['might', 'dexterity', 'awareness', 'presence', 'reason', 'luck']

export function Attributes({ state, sheet, change }: SheetProps) {
  const t = useT()
  const english = useLanguage() === 'en'
  const array = state.array === null ? undefined : arrays[state.array]
  const heroClass = sheet.heroClass
  const priorities = heroClass && keyAttributeGroups[heroClass.id]?.flat()
  const className = heroClass && titleCase(characterName(heroClass, state.gender, english))
  const nameOf = (id: Stat) => (english ? englishStats : stats)[id]
  const assigned = Object.values(state.base)
  const hasAssignedScores = assigned.some((value) => value !== undefined)
  const availableScores = array?.map((value) => {
    const index = assigned.indexOf(value)
    if (index === -1) return value
    assigned.splice(index, 1)
    return null
  })
  const remaining = availableScores?.filter((value) => value !== null) ?? []
  const scoreStatus = `${remaining.length} ${remaining.length === 1 ? t('valor por distribuir', 'score to assign')
    : t('valores por distribuir', 'scores to assign')}${remaining.length ? `: ${remaining.join(', ')}` : ''}`
  return <EditorSection id="atributos" issues={sheet.issues} title={t('Atributos', 'Stats')} lead={availableScores && <span role="status">
    <span className="sr-only">{scoreStatus}</span>
    <span className="attribute-budget" title={scoreStatus} aria-hidden="true">
      {availableScores.map((value, index) => <span key={index} data-used={value === null || undefined}>{value ?? '—'}</span>)}
    </span>
  </span>}>
    <div className="attribute-toolbar" data-has-array={Boolean(array)}>
      <SelectField id="array" label={t('Valores', 'Scores')} value={state.array === null ? '' : String(state.array)}
        options={arrays.map((entries, index) => ({ id: String(index), name: entries.join(' / ') }))}
        roll={{ dice: 'd8', option: (result) => String(result - 1) }}
        onChange={(value) => change({ array: value === '' ? null : Number(value) })} />
      <button className="dice-button" type="button" data-action="bulk" disabled={!array || !heroClass}
        aria-describedby={array && !heroClass ? 'attribute-suggestion-status' : undefined} onClick={() => {
          if (array && heroClass) change(suggestAttributes(array, heroClass, state, Math.random))
        }}><Dices aria-hidden="true" size={17} /> {t('Distribuir atributos', 'Assign stats')}</button>
      <button className="dice-button" type="button" data-action="clear" disabled={!hasAssignedScores} onClick={() => change({ base: {} })}>
        <Eraser size={17} aria-hidden="true" /> {t('Limpar atributos', 'Clear stats')}
      </button>
    </div>
    {array && !heroClass && <p className="unavailable-reason" id="attribute-suggestion-status">
      {t('Escolha uma classe para usar a distribuição sugerida.', 'Choose a class to use the suggested allocation.')}
    </p>}
    <div className="stat-grid" data-has-array={Boolean(array)}>
      {[...sheet.stats].sort((a, b) => editorStatOrder.indexOf(a.id) - editorStatOrder.indexOf(b.id)).map(({ id, value, base }) => {
        const values = [...new Set(base === null ? remaining : [...remaining, base])].sort((a, b) => b - a)
        const hasBonus = base !== null && value !== base
        return <div key={id} className="stat-cell" data-stat={id} data-empty={base === null || undefined}
          data-key={priorities?.includes(id) || undefined}>
          <strong aria-hidden={!hasBonus}><span className="sr-only">{t('Total', 'Total')} </span>{value ?? '—'}</strong>
          <SelectField id={id} label={nameOf(id)} labelContent={<AttributeHint stat={id} name={nameOf(id)} />}
            value={base === null ? '' : String(base)} disabled={!array}
            blank={t('Base', 'Base')} options={values.map((n) => ({ id: String(n), name: String(n) }))}
            onChange={(next) => change({ base: { ...state.base, [id]: next === '' ? undefined : Number(next) } })} />
        </div>
      })}
    </div>
    {!nightRpgPreview && className && priorities && <small className="quiet attribute-priorities">
      {t(`Atributos-chave de ${className}`, `Key stats for ${className}`)} · {priorities.map(nameOf).join(', ')}
    </small>}
    {state.ancestry === 'human' && <SelectField id="potential" label={t(`${traitTitles['strong-potential']} (+1)`, 'Strong Potential (+1)')} value={state.potential}
      options={statOptions(english).filter(({ id }) => (state.base[id] ?? 0) < 7)} onChange={(value) => change({ potential: value as Decisions['potential'] })} />}
  </EditorSection>
}

export function Training({ state, sheet, change }: SheetProps) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const touchHelp = useMediaQuery('(max-width: 70rem) and (hover: none)')
  const count = sheet.trainingCount ?? 0
  const classTrainingSlots = Array.from({ length: sheet.heroClass?.extraTrainings ?? 0 }, (_, index) => index)
  const options = skillOptions(english)
  const orderedSkills = localizedSkillList(language, sheet.skillList)
  const trainingIssues = new Set(sheet.issues.filter(({ area }) => area === 'treinos').map(({ field }) => field))
  const chosen = new Map<Skill, number>()
  const invalid: { slot: number; skill: Skill }[] = []
  for (const [index, skill] of Object.entries(state.trainings)) {
    if (!skill) continue
    if (trainingIssues.has(`train-${index}`)) invalid.push({ slot: Number(index), skill })
    else chosen.set(skill, Number(index))
  }
  // Class training choices live in the same star table; they fill first because their slots never depend on Reason or ancestry.
  const classChosen = new Map<Skill, number>()
  const invalidClass: { slot: number; skill: Skill }[] = []
  for (const [index, skill] of Object.entries(state.classTrainings ?? {})) {
    if (!skill) continue
    if (trainingIssues.has(`class-train-${index}`) && sheet.issues.some(({ field, severity }) => field === `class-train-${index}` && severity === 'error')) {
      invalidClass.push({ slot: Number(index), skill })
    } else classChosen.set(skill, Number(index))
  }
  const openClassSlot = classTrainingSlots.find((index) => !state.classTrainings?.[index])
  const openSlot = Array.from({ length: count }, (_, index) => index).find((index) => !state.trainings[index])
  const ancestryOptions = ancestryTrainingSkills(sheet.ancestry)
  const hasFreeAncestryTraining = sheet.ancestry?.trainingsChoice === true
  const hasRestrictedAncestryTraining = !hasFreeAncestryTraining && ancestryOptions.length > 0
  const ancestryChoice = hasFreeAncestryTraining && !trainingIssues.has('ancestryTraining') ? state.ancestryTraining : ''
  const openAncestrySlot = hasFreeAncestryTraining && !ancestryChoice
  const ancestryPending = ancestryOptions.length > 0 && !state.ancestryTraining
  const hasOpenTraining = ancestryPending || classTrainingSlots.some((index) => !state.classTrainings?.[index]) || openSlot !== undefined
  const canFill = Boolean(sheet.heroClass) && sheet.stats.every(({ value }) => value !== null) && hasOpenTraining
  const canClear = chosen.size > 0 || invalid.length > 0 || classChosen.size > 0 || invalidClass.length > 0
    || (ancestryOptions.length > 0 && Boolean(state.ancestryTraining))
  const removeTraining = (slot: number) => {
    const trainings = { ...state.trainings }
    delete trainings[slot]
    change({ trainings })
  }
  const removeClassTraining = (slot: number) => {
    const classTrainings = { ...state.classTrainings }
    delete classTrainings[slot]
    change({ classTrainings })
  }
  const skillName = (id: Skill) => english ? englishSkills[id] : skills[id].name
  const rows = orderedSkills.map(({ id, name, stat, difficulty, trained, text, sources, socialCrit }) => {
    const slot = chosen.get(id)
    const classSlot = classChosen.get(id)
    const fromAncestryChoice = ancestryChoice === id
    const granted = trained && slot === undefined && classSlot === undefined && !fromAncestryChoice
    const sourceText = sources.map((source) => source === 'Razão' ? t('Escolha de Razão', 'Reason choice')
      : english ? englishSource(source) : source).join(', ')
    const description = skillHelpText(language, id, text)
    const help = <>
      <p><MechanicalText interactive={false} text={description} /></p>
      {socialCrit !== undefined && <p><MechanicalText interactive={false} text={t('Crítico em testes sociais de Influência', 'Critical on social Influence Checks')} /> · {socialCrit}+</p>}
      {id === 'craft' && <p><MechanicalText interactive={false} text={t('Valor que pode fabricar por Jornada', 'Value you can craft per Shift')} /> · {sheet.craftLimit === null ? '—' : money(sheet.craftLimit, english)}. {t('Use ferramentas ou um ambiente adequado e materiais no valor de pelo menos metade do valor dos itens.', 'Use suitable tools or a workspace and materials worth at least half the value of the items.')}</p>}
      <p><small><MechanicalText interactive={false} text={`${t('Atributo', 'Stat')}: ${(english ? englishStats : stats)[stat]}${sourceText ? ` · ${t('Treinamento', 'Training')}: ${sourceText}` : ''}`} /></small></p>
    </>
    const training = <label className="skill-training-option">
          <span className="skill-training-star">
            <input type="checkbox" value={id} checked={trained}
              disabled={granted || (!trained && openClassSlot === undefined && !openAncestrySlot && openSlot === undefined)}
              aria-label={t(`Treinar: ${name}`, `Train: ${name}`)}
              aria-description={granted ? `${t('Treinamento concedido', 'Granted training')} · ${sourceText}. ${description}` : description}
              onChange={(event) => {
                if (!event.target.checked) {
                  if (classSlot !== undefined) removeClassTraining(classSlot)
                  else if (fromAncestryChoice) change({ ancestryTraining: '' })
                  else if (slot !== undefined) removeTraining(slot)
                } else if (openClassSlot !== undefined) {
                  change({ classTrainings: { ...state.classTrainings, [openClassSlot]: id } })
                } else if (openAncestrySlot) {
                  change({ ancestryTraining: id })
                } else if (openSlot !== undefined) {
                  change({ trainings: { ...state.trainings, [openSlot]: id } })
                }
              }} />
            <Star size={16} fill={granted ? 'var(--markerSocial)' : trained ? 'currentColor' : 'none'} aria-hidden="true" />
          </span>
          <SkillLabel name={name} stat={stat} trained={trained} emphasized showTraining={false} />
        </label>
    return <tr key={id}>
      <td>{touchHelp ? training : <HelperText focusVisibleOnly interactive={false} hoverDelay={ruleHintHoverDelay} text={help}>
        {training}
      </HelperText>}</td>
      <td>{touchHelp ? <div className="skill-training-detail">
        <span>{difficulty ?? '—'}</span>
        <ClickOnlyHelp>
          <HelperText text={help} interactive={false}>
            <button type="button" className="icon-action" aria-label={t(`Regras de ${name}`, `Rules for ${name}`)}>
              <Info size={16} aria-hidden="true" />
            </button>
          </HelperText>
        </ClickOnlyHelp>
      </div> : difficulty ?? '—'}</td>
    </tr>
  })
  const midpoint = Math.ceil(rows.length / 2)
  const budget = count + Number(hasFreeAncestryTraining) + classTrainingSlots.length
  const used = chosen.size + Number(Boolean(ancestryChoice)) + classChosen.size
  const trainingStatus = `${used}/${budget} ${t('Treinamentos escolhidos', 'Trainings chosen')}`
  return <EditorSection id="treinos" issues={sheet.issues} blocked={!sheet.ancestry || !sheet.heroClass || sheet.trainingCount === null}
    title={t('Treinamentos e perícias', 'Training and skills')} lead={
    <span id="skill-training-count" role="status">
      {sheet.trainingCount === null && <>{t('Razão pendente', 'Reason pending')}{budget > 0 && ' · '}</>}
      {(sheet.trainingCount !== null || budget > 0) && <span className={budget > 0 ? 'sr-only' : undefined}>{trainingStatus}</span>}
      {budget > 0 && <span className="skill-training-budget" title={trainingStatus} aria-hidden="true">
        {Array.from({ length: budget }, (_, index) => <Star key={index} size={16}
          fill={index < used ? 'none' : 'currentColor'} />)}
      </span>}
    </span>
  }>
    <div className="dice-control suggestion-controls">
      <button className="dice-button" type="button" data-action="bulk" disabled={!canFill} onClick={() => {
          change(suggestTrainings(state, sheet, Math.random))
        }}><Dices aria-hidden="true" size={17} /> {t('Preencher treinos livres', 'Fill open training slots')}</button>
      <button className="dice-button" type="button" data-action="clear" disabled={!canClear}
        onClick={() => change({ trainings: {}, ancestryTraining: '', classTrainings: {} })}>
        <Eraser size={17} aria-hidden="true" /> {t('Limpar treinos livres', 'Clear free trainings')}
      </button>
    </div>
    {(invalid.length > 0 || invalidClass.length > 0) && <div className="choice-list">
      {invalid.map(({ slot, skill }) => <button key={slot} id={`train-${slot}`} className="text-button" type="button" onClick={() => removeTraining(slot)}>
        {slot >= count ? t('Retirar treino sem vaga', 'Remove training without a slot')
          : t('Retirar treino duplicado', 'Remove duplicate training')} · {skillName(skill)}
      </button>)}
      {invalidClass.map(({ slot, skill }) => <button key={`class-${slot}`} id={`class-train-${slot}`} className="text-button" type="button"
        onClick={() => removeClassTraining(slot)}>
        {slot >= classTrainingSlots.length ? t('Retirar treino sem vaga', 'Remove training without a slot')
          : t('Retirar treino duplicado', 'Remove duplicate training')} · {skillName(skill)}
      </button>)}
    </div>}
    <div className="skill-training-columns" id="skill-training-table">
      {[rows.slice(0, midpoint), rows.slice(midpoint)].map((column, index) =>
        <table key={index} className="rule-table skill-training-table" aria-describedby="skill-training-count">
          <thead className="sr-only"><tr><th scope="col">{t('Perícia', 'Skill')}</th><th scope="col">{t('Efetiva', 'Effective')}</th></tr></thead>
          <tbody>{column}</tbody>
        </table>)}
    </div>
    {hasRestrictedAncestryTraining && <SelectField id="ancestryTraining" label={t('Treinamento de ancestralidade', 'Ancestry training')} value={state.ancestryTraining}
      options={options.filter(({ id }) => ancestryOptions.includes(id))} onChange={(id) => change({ ancestryTraining: id as Skill | '' })} />}
  </EditorSection>
}

const localizedPerkSlots: Record<string, string> = { ancestry: 'Aptitude perk', 'ancestry-beefy': 'Beefy perk' }
export function englishSource(source: string): string {
  return englishPeopleNames.get(source)
    ?? ({ 'Razão': 'Reason', 'Gratuito': 'Free', 'Compra avulsa': 'Purchase', 'Recebido em jogo': 'Received in play',
      'Fabricado em jogo': 'Crafted in play', 'Lembrado com Sempre preparado': 'Recalled with Resourceful',
      'Habilidade Inata': 'Innate perk', 'Habilidade de Aptidão': 'Aptitude perk' } as Record<string, string>)[source]
    ?? (source.startsWith('Habilidade de ') ? `Class perk (${englishSource(source.slice('Habilidade de '.length))})`
      : source.replace('Estilo de combate · ', 'Fighting Style · ').replace('Razão · ', 'Reason · ').replace(/Nível (?=\d)/, 'Level '))
}

export function Abilities({ state, sheet, knownSheet, change }: SheetProps & { knownSheet: Character }) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  const perkChoices = usePerkCatalogChoices()
  const heroClass = sheet.heroClass && displayName(language, sheet.heroClass)
  const ancestry = sheet.ancestry && displayName(language, sheet.ancestry)
  const slotSource = (slot: string) => {
    const { group, level } = perkAcquisition(slot)
    return perkSourceText(language, group === 'class' ? heroClass : group === 'ancestry' ? ancestry : undefined, level)
  }
  const perkDetails = (entry: Character['perks'][number]['entry'], slot: string, requirements: Requirement[] = []) => ({
    ...abilityEntry(entry, language), id: slot, source: slotSource(slot),
    indicator: <PerkPurposeIcons entry={entry} source />,
    related: !!requirements.length && <p className="quiet"><strong>{t('Pré-requisitos', 'Prerequisites')}</strong> · {requirements.map((rule) => perkRequirementText(rule, language)).join(' · ')}</p>,
  })
  const setPerk = (slot: string, value: PerkDecision | undefined) => {
    const perks = { ...state.perks }
    if (value) perks[slot] = value
    else delete perks[slot]
    change({ perks })
  }
  const pending = sheet.perkSlots.filter(({ id }) => !sheet.perks.some(({ slot }) => slot === id)).length
  const perkSlots = [...sheet.perkSlots].sort((a, b) => Number(b.id === 'initial') - Number(a.id === 'initial'))
  const fixedPerks = knownSheet.perks.filter(({ decision }) => !decision)
  const ancestryLearned = [
    ...fixedPerks.filter(({ slot }) => perkAcquisition(slot).group === 'ancestry').map(({ entry, slot }) => perkDetails(entry, slot)),
    ...ancestryTraitEntries(sheet, language).filter(({ id }) => id !== 'ascendancy')
      .map((entry) => ({ ...entry, source: ancestry })),
  ].sort((a, b) => a.name.localeCompare(b.name, language))
  const progression = knownSheet.heroClass && classReference[knownSheet.heroClass.id as keyof typeof classReference]
  const acquisitionLevels = new Map(progression?.features.map(({ name, levels }) => [name, levels[0]] as const))
  const classLearned = [
    ...knownSheet.features.map((feature) => ({
      entry: classFeatureEntry(feature, language, heroClass),
      acquiredAt: acquisitionLevels.get(feature.original) ?? feature.level,
    })),
    ...fixedPerks.filter(({ slot }) => perkAcquisition(slot).group === 'class')
      .map(({ entry, slot }) => ({ entry: perkDetails(entry, slot), acquiredAt: 1 })),
  ].sort((a, b) => a.acquiredAt - b.acquiredAt).map(({ entry }) => entry)
  const learned = [...ancestryLearned, ...classLearned]
  const assignedSpells = assignedSpellIds(state, sheet)
  return <EditorSection id="habilidades" issues={knownSheet.issues} blocked={!sheet.ancestry || !sheet.heroClass}
    title={t('Habilidades', 'Perks')} lead={pending ? t(`${pending} por escolher`, `${pending} to choose`) : undefined}>
    {sheet.heroClass?.id === 'bard' && <p className="quiet">{t(
      'Versatilidade dispensa os pré-requisitos de atributo das habilidades gerais.',
      'Well-Versed waives perk stat prerequisites.',
    )}</p>}
    <div className="choice-list">
      {perkSlots.map((slot) => {
        const decision = state.perks[slot.id]
        const entry = decision && perkById.get(decision.id)
        const label = english ? localizedPerkSlots[slot.id] ?? englishSource(slot.label) : slot.label
        const fieldId = `perk-${slot.id}`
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
        const variantOptions = entry?.choice === 'attribute' ? statOptions(english)
          : entry?.choice === 'training' ? optionsTraining()
          : entry?.choice === 'being-type' ? Object.entries(beingTypes).map(([id, name]) => ({ id, name: english ? `${id[0].toUpperCase()}${id.slice(1)}` : name }))
          : []
        function optionsTraining() {
          return skillOptions(english).filter(({ id }) => !sheet.trainings.has(id) || decision?.variant === id)
        }
        return <div key={slot.id}>
          <div className="perk-picker" id={fieldId} data-selected-id={decision?.id ?? ''}>
            {nightRpgPreview ? <CatalogChooser id={`${fieldId}-input`} label={label} kind="perks" value={decision?.id ?? ''}
              randomLabel={t('Sortear habilidade', 'Randomize perk')}
              emptyText={t('Nenhuma habilidade elegível', 'No eligible perks')}
              choices={perkChoices([...eligible, ...unavailable], slot, (item) => unavailable.includes(item) ? preview.perkReasons(item, slot) : [])}
              selected={entry && <TextBlocks key={entry.id} entries={[perkDetails(entry, slot.id, perkRequirementsForSlot(entry, slot))]} />}
              onChange={(id) => setPerk(slot.id, id ? { id } : undefined)} />
            : <><RandomSelectField id={`${fieldId}-input`} label={label} value={decision?.id ?? ''} options={options} catalog
              blank={eligible.length ? undefined : t('Nenhuma habilidade elegível', 'No eligible perks')}
              randomLabel={t('Sortear habilidade', 'Randomize perk')}
              onChange={(id) => setPerk(slot.id, id ? { id } : undefined)} />
            {entry && <TextBlocks key={entry.id} entries={[perkDetails(entry, slot.id, perkRequirementsForSlot(entry, slot))]} />}</>}
          </div>
          {entry && decision && entry.choice === 'spell' && <SpellPicker id={`perk-spell-${slot.id}`} label={t(`Feitiço de ${titleCase(perkTitles['magical-secret'])}`, 'Magical Secret spell')} value={decision.variant ?? ''}
            summary={knownSheet.spells.find(({ choiceSlot }) => choiceSlot === fieldId)}
            available={(spell) => !sheet.spells.some(({ entry }) => entry.id === spell.id) || spell.id === sheet.heroClass?.casting?.requiredSpell}
            canRoll={(spell) => !assignedSpells.has(spell.id)}
            onChange={(id) => setPerk(slot.id, { ...decision, variant: id || undefined })} />}
          {entry && decision && variantOptions.length > 0 && <SelectField id={`variant-${slot.id}`} label={`${t('Escolha de', 'Choice for')} ${displayName(language, entry)}`} value={decision.variant ?? ''}
            options={variantOptions} onChange={(id) => setPerk(slot.id, { ...decision, variant: id || undefined })} />}
        </div>
      })}
      {sheet.heroClass?.id === 'jester' && <SelectField id="jester-path" label={t('Foice e Alaúde', 'Sickle & Lute')}
        value={state.jesterPath ?? ''} options={[
          { id: 'virtuoso', name: 'Virtuoso' },
          { id: 'sneak-attack', name: t('Ataque Furtivo', 'Sneak Attack') },
        ]} onChange={(id) => change({ jesterPath: jesterPaths.find((path) => path === id) })} />}
    </div>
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
    {learned.length > 0 && <>
      <h3 className="known-perks-heading">{t('Habilidades Aprendidas', 'Known Perks')}</h3>
      <TextBlocks entries={learned} />
    </>}
  </EditorSection>
}
