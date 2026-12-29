import { Plate } from './Plate'
import { ChoiceField, ChoiceOption, Selection } from './Selection'
import { useMemo, useRef, useState } from 'react'
import Button from '@mui/material/Button'
import { ChevronUp, PencilLine } from 'lucide-react'
import type { Perk } from '@vagabond/rulebook/people'
import { englishPeopleText } from '@vagabond/rulebook/people-en'
import { perkById } from '@vagabond/domain/abilities'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Character } from '@vagabond/domain/character'
import { sessionCriteria, sessionXpQuestions } from '@vagabond/rulebook/session-xp'
import { beingTypes, coin, money } from '@vagabond/domain/choices'
import type { Decisions, PerkDecision } from '@vagabond/domain/choices'
import { initialProgress, jesterFinales, sessionXp, supportedLevel, treasureGoal } from '@vagabond/domain/progress'
import type { LevelChoices, ProgressState, SessionProgress } from '@vagabond/domain/progress'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { trackedStatistics } from '@vagabond/domain/tracked-statistics'
import { EditorSection, integerOptions, QuantityField, SelectField, TextBlocks } from './controls'
import { displayName, englishSkills, useLanguage, useT } from './language'
import { skillOptions, statOptions } from './PeopleSheet'
import { PlayDialog } from './PlayDialog'
import { SpellPicker } from './SpellPicker'
import { PerkPurposeIcons, usePerkCatalogChoices } from './PerkIndicators'
import { perkSourceText } from './perk-text'
import { CatalogChooser } from './CatalogChooser'
import { useFormulaCatalogChoices } from './FormulaText'
import { alchemyItems } from '@vagabond/rulebook/magic'

const alchemyById = new Map(alchemyItems.map((item) => [item.id, item]))

export function CreateProgress({ state, sheet, awaitingBase, change }: {
  state: Decisions; sheet: Character; awaitingBase: boolean; change: (progress: ProgressState) => void
}) {
  const t = useT()
  const progress = state.progress ?? initialProgress
  const advances = progress.advances ?? []
  if (!advances.length) return null
  if (awaitingBase) return <EditorSection id="progressao" issues={sheet.issues} blocked title={t('Avanços de nível', 'Level advancements')}>
    <p className="quiet">{t('Conclua a ficha de nível 1 para liberar os avanços.', 'Complete the level 1 sheet to unlock advancements.')}</p>
  </EditorSection>

  return <EditorSection id="progressao" issues={sheet.issues} blocked={!sheet.heroClass} title={t('Avanços de nível', 'Level advancements')}>
    {!sheet.heroClass && <p className="quiet">{t('Escolha uma classe para preencher os avanços.', 'Choose a class to fill in advancements.')}</p>}
    {sheet.heroClass && <div className="creation-levels">
      {advances.map(({ choices }, index) => {
        const level = index + 2
        const pending = sheet.issues.some((issue) => issue.area === 'progressao' && issue.field.startsWith(`level-${level}-`))
        return <details className="reference" key={level} name="creation-advances">
          <summary>{t(`Nível ${level}`, `Level ${level}`)}{pending && <small>{t('Revisar escolhas', 'Review choices')}</small>}</summary>
          <CreateLevel state={state} progress={progress} index={index} choices={choices} change={(next) => change({
            ...progress, advances: advances.map((advance, slot) => slot === index ? { ...advance, choices: next } : advance),
          })} />
        </details>
      })}
    </div>}
  </EditorSection>
}

function CreateLevel({ state, progress, index, choices, change }: {
  state: Decisions; progress: ProgressState; index: number; choices: LevelChoices; change: (choices: LevelChoices) => void
}) {
  const language = useLanguage()
  const prior = useMemo(() => ({ ...state, progress: { ...progress, advances: progress.advances?.slice(0, index) } }), [state, progress, index])
  const sheet = useMemo(() => deriveCharacter(prior), [prior])
  const preview = useMemo(() => deriveCharacter(prior, choices), [prior, choices])
  return <div className="advance-form creation-level-fields">
    <AdvancementChoices state={prior} sheet={sheet} preview={preview} choices={choices} prefix={`level-${index + 2}`}
      classOrigin={sheet.heroClass && displayName(language, sheet.heroClass)}
      update={(patch) => change({ ...choices, ...patch })} />
  </div>
}

type ProgressProps = {
  state: Decisions; sheet: Character; onXp: (xp: number, session?: SessionProgress, apply?: boolean) => void
  onAdvance: (level: number, choices: LevelChoices) => void
  advanceGate?: { allowed: boolean; explanation: string }
  onSetCreationLevel?: (level: number) => void
}

export function PlayProgress({ state, sheet, onXp, onAdvance, advanceGate, onSetCreationLevel }: ProgressProps) {
  const t = useT()
  const xpButton = useRef<HTMLButtonElement>(null)
  const [dialog, setDialog] = useState<'xp' | 'level'>()
  const xp = state.progress?.xp ?? 0
  const displayedLevel = onSetCreationLevel ? 1 + (state.progress?.advances?.length ?? 0) : sheet.level
  const level = t(`Nível ${displayedLevel}`, `Level ${displayedLevel}`)
  const close = () => setDialog(undefined)
  return <div className="character-progress">
    {onSetCreationLevel || sheet.level < supportedLevel ? <button className="character-edition" type="button" aria-haspopup="dialog"
      aria-label={onSetCreationLevel ? t('Editar nível', 'Edit level') : undefined}
      onClick={() => setDialog('level')}>{level}<ChevronUp size={15} aria-hidden="true" /></button>
      : <span className="character-edition">{level}</span>}
    <button ref={xpButton} className="character-xp" type="button" aria-haspopup={onSetCreationLevel ? undefined : 'dialog'}
      aria-label={onSetCreationLevel ? undefined : t(`Editar XP · ${xp} XP`, `Edit XP · ${xp} XP`)}
      disabled={!!onSetCreationLevel} onClick={() => setDialog('xp')}>
      {xp} XP<PencilLine size={13} aria-hidden="true" />
    </button>
    {dialog === 'xp' && <XpEditor xp={xp} session={state.progress?.session} close={close} save={onXp} />}
    {dialog === 'level' && (onSetCreationLevel ?
      <PlayDialog title={t('Editar nível', 'Edit level')} open onClose={close}>
        <ChoiceField className="field" label={t('Nível do personagem', 'Character level')}>
          <Selection value={displayedLevel} onChange={(selectedValue) => {
            onSetCreationLevel(Number(selectedValue))
            close()
          }}>{integerOptions(1, supportedLevel).map(({ id, name }) => <ChoiceOption key={id} value={id}>{name}</ChoiceOption>)}</Selection>
        </ChoiceField>
      </PlayDialog> : <AdvanceEditor state={state} sheet={sheet} close={close} gate={advanceGate} save={(choices) => {
      const next = sheet.level + 1
      onAdvance(next, choices)
      close()
      if (next === supportedLevel) requestAnimationFrame(() => xpButton.current?.focus())
    }} />)}
  </div>
}

function XpEditor({ xp, session, close, save }: {
  xp: number; session?: SessionProgress; close: () => void; save: ProgressProps['onXp']
}) {
  const t = useT()
  const [text, setText] = useState(String(xp))
  const [answers, setAnswers] = useState(session?.answers ?? [])
  const [amount, setAmount] = useState(String((session?.treasure ?? 0) / coin.gold))
  const value = Number(text)
  const [whole, fraction = ''] = amount.split(/[.,]/)
  const treasure = Number(whole) * coin.gold + Number(fraction.padEnd(4, '0'))
  const validGold = /^\d*(?:[.,]\d{0,4})?$/.test(amount) && /\d/.test(amount) && Number.isSafeInteger(treasure)
  const validXp = text !== '' && Number.isSafeInteger(value) && value >= 0
  const draft = { answers, treasure }
  const earned = sessionXp(draft)
  const final = value + earned
  const changed = value !== xp || treasure !== (session?.treasure ?? 0) ||
    answers.length !== (session?.answers.length ?? 0) || answers.some(id => !session?.answers.includes(id))
  const submit = (apply: boolean) => {
    if (!validXp || !validGold || (apply && !Number.isSafeInteger(final))) return
    save(value, draft, apply)
    close()
  }
  return <PlayDialog title={t('Editar XP', 'Edit XP')} open onClose={close} className="xp-dialog" footer={<>
    <Button type="submit" form="play-xp-form" variant="outlined" disabled={!validXp || !validGold || !changed}>
      {t('Salvar progresso', 'Save progress')}
    </Button>
    <Button type="button" variant="contained" disabled={!validXp || !validGold || !Number.isSafeInteger(final) || (!changed && !earned && !treasure)}
      onClick={() => submit(true)}>{t('Aplicar XP', 'Apply XP')}</Button>
  </>}>
    <form id="play-xp-form" className="xp-form" noValidate onSubmit={event => {
      event.preventDefault()
      if (changed) submit(false)
    }}>
      <QuantityField label={t('XP atual', 'Current XP')} min={0} value={text} onChange={setText}
        onStep={next => {
          if (!Number.isSafeInteger(next) || next < 0) return
          setText(String(next))
          if (next !== xp) save(next)
        }} />
      <fieldset>
        <legend>{t('Experiência da sessão', 'Session experience')}</legend>
        {sessionCriteria.map(id => id === 'treasure' ? <div key={id} className="xp-treasure">
          <input type="checkbox" aria-label={t(...sessionXpQuestions.treasure)} checked={validGold && treasure >= treasureGoal}
            onChange={event => setAmount(event.target.checked ? '50' : '0')} />
          <label>
            <input type="text" inputMode="decimal" aria-label={t('Tesouro em ouros', 'Treasure in gold')}
              aria-invalid={!validGold} value={amount} onChange={event => setAmount(event.target.value)} />
            {t('/ 50 ouros em tesouros saqueados', '/ 50 gold worth of treasure looted')}
          </label>
        </div> : <label key={id}>
          <input type="checkbox" checked={answers.includes(id)}
            onChange={event => setAnswers(event.target.checked ? [...answers, id] : answers.filter(answer => answer !== id))} />
          {t(...sessionXpQuestions[id])}
        </label>)}
      </fieldset>
      <dl aria-live="polite">
        <dt>{t('XP da sessão', 'Session XP')}</dt><dd>{validGold ? '+' + earned : '—'}</dd>
        <dt>{t('XP final', 'Final XP')}</dt><dd>{validGold && validXp && Number.isSafeInteger(final) ? final : '—'}</dd>
      </dl>
    </form>
  </PlayDialog>
}

export function AdvanceEditor({ state, sheet, close, save, gate }: {
  state: Decisions; sheet: Character; close: () => void; save: (choices: LevelChoices) => void
  gate?: { allowed: boolean; explanation: string }
}) {
  const t = useT()
  const language = useLanguage()
  const level = sheet.level + 1
  const [choices, setChoices] = useState<LevelChoices>({})
  const preview = useMemo(() => deriveCharacter(state, choices), [state, choices])
  const update = (patch: Partial<LevelChoices>) => setChoices((prior) => {
    const updated = { ...prior, ...patch }
    if (updated.training && ('stat' in patch || 'perk' in patch || 'fightingStyle' in patch)) {
      const trainings = deriveCharacter(state, updated).previewChoices?.trainingOptions ?? []
      if (!trainings.includes(updated.training)) delete updated.training
    }
    return updated
  })
  const title = t(`Avançar para o nível ${level}`, `Advance to level ${level}`)
  const canAdvance = sheet.ready && preview.ready && (gate?.allowed ?? true)

  return <PlayDialog title={title} open wide className="advancement-dialog" onClose={close} footer={<>
    <Button type="button" onClick={close}>{t('Cancelar', 'Cancel')}</Button>
    <Button type="submit" form="advance-form" variant="contained" disabled={!canAdvance}>{t('Confirmar avanço', 'Confirm advancement')}</Button>
  </>}>
    <form className="advance-form" id="advance-form" noValidate onSubmit={(event) => {
      event.preventDefault()
      if (canAdvance) save(choices)
    }}>
      <figure className="advance-banner">
        <Plate id={sheet.heroClass?.id ?? 'valley'} />
        <strong>{t('Nível', 'Level')} {level}</strong>
        <figcaption>{state.name || (sheet.heroClass && displayName(language, sheet.heroClass))}</figcaption>
      </figure>
      {gate && <p role="status" className={gate.allowed ? 'quiet' : 'warning'}>{gate.explanation}</p>}
      {!sheet.ready ? <p>{t('Complete a ficha em Editar para avançar.', 'Complete the character in Edit before advancing.')}</p>
        : <AdvancementChoices state={state} sheet={sheet} preview={preview} choices={choices} prefix="advance" update={update} />}
    </form>
  </PlayDialog>
}

function AdvancementChoices({ state, sheet, preview, choices, prefix, classOrigin, update }: {
  state: Decisions; sheet: Character; preview: Character; choices: LevelChoices; prefix: string; classOrigin?: string
  update: (patch: Partial<LevelChoices>) => void
}) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const options = preview.previewChoices!
  const level = preview.level
  const advancePerkLabels = { perk: t('Habilidade geral', 'Perk'), fightingStyle: t('Estilo de combate', 'Fighting Style') }
  const perkFields = (['perk', 'fightingStyle'] as const).flatMap((field) => {
    const choicesForField = options.perks.find((entry) => entry.field === field)
    return choicesForField ?? (choices[field] ? [{ field, options: [], unavailable: [] }] : [])
  })
  const classFeatures = preview.features.filter((feature) => feature.level === level)
  const formulaChoices = useFormulaCatalogChoices()
  const chosenFormula = choices.formula ? (preview.formulaOptions ?? []).find(({ id }) => id === choices.formula) ?? alchemyById.get(choices.formula) : undefined
  return <>
    <AdvanceGains sheet={sheet} preview={preview} state={state} />
    {(options.statOptions.length > 0 || choices.stat) && <SelectField id={`${prefix}-stat`} label={t('Atributo a aumentar', 'Stat to increase')}
      value={choices.stat ?? ''} options={statOptions(english).filter(({ id }) => options.statOptions.includes(id))}
      onChange={(id) => update({ stat: (id || undefined) as LevelChoices['stat'] })} />}
    {preview.heroClass?.id === 'jester' && level === 10 && <SelectField id={`${prefix}-jesterFinale`}
      label={t('Grande Final', 'Finale')} value={choices.jesterFinale ?? ''} options={[
        { id: 'climax', name: t('Clímax', 'Climax') },
        { id: 'lethal-weapon', name: t('Arma Letal', 'Lethal Weapon') },
      ]} onChange={(id) => update({ jesterFinale: jesterFinales.find((finale) => finale === id) })} />}
    {(options.spellOptions.length > 0 || choices.spell) && <SpellPicker id={`${prefix}-spell`} label={t('Novo feitiço de classe', 'New class spell')}
      value={choices.spell ?? ''} available={({ id }) => options.spellOptions.some((entry) => entry.id === id)}
      canRoll={({ id }) => options.spellOptions.some((entry) => entry.id === id)} onChange={(id) => update({ spell: id || undefined })}
      summary={preview.spells.find(({ choiceSlot }) => choiceSlot === `level-${level}`)} />}
    {(!!preview.formulaOptions?.length || choices.formula) && (<CatalogChooser id={`${prefix}-formula`} label={t('Nova fórmula', 'New formula')} kind="alchemy" value={choices.formula ?? ''}
        randomLabel={t('Sortear fórmula', 'Randomize formula')} emptyText={t('Nenhuma fórmula elegível', 'No eligible formulas')}
        choices={formulaChoices(chosenFormula && !preview.formulaOptions?.includes(chosenFormula)
          ? [chosenFormula, ...(preview.formulaOptions ?? [])] : preview.formulaOptions ?? [])}
        selectedMetadata={chosenFormula && money(chosenFormula.price, english)}
        onChange={(id) => update({ formula: id || undefined })} />)}
    {perkFields.map(({ field, options: perks, unavailable }) => <LevelPerk key={field} prefix={prefix} field={field} label={advancePerkLabels[field]}
      perks={perks} unavailable={unavailable} value={choices[field]} preview={preview} change={(value) => update({ [field]: value })} />)}
    {(options.trainingOptions.length > 0 || choices.training) && <SelectField id={`${prefix}-training`} label={t('Novo treino de Razão', 'New Reason training')}
      value={choices.training ?? ''} options={skillOptions(english).filter(({ id }) => options.trainingOptions.includes(id))}
      onChange={(id) => update({ training: (id || undefined) as LevelChoices['training'] })} />}
    {classFeatures.length > 0 && <TextBlocks entries={classFeatures.map((feature) => ({
      id: feature.id, name: displayName(language, feature),
      text: english ? feature.englishText ?? englishPeopleText[`${feature.page}:${feature.original}`] ?? feature.text : feature.text,
      source: classOrigin && perkSourceText(language, classOrigin, feature.level),
      indicator: <PerkPurposeIcons entry={feature} />,
    }))} />}
    {preview.issues.some(({ severity, area, field }) => severity === 'error' && area === 'progressao' && field.startsWith(`level-${level}-`)) &&
      <p role="status" className="warning">{t('Revise as escolhas indisponíveis para este nível.', 'Review the unavailable choices for this level.')}</p>}
  </>
}

function AdvanceGains({ sheet, preview, state }: { sheet: Character; preview: Character; state: Decisions }) {
  const t = useT()
  const resources = currentResources(sheet, state.tracking)
  const next = currentResources(preview, state.tracking)
  const castMax = trackedStatistics(sheet, state.tracking).castMax
  const nextCastMax = trackedStatistics(preview, state.tracking).castMax
  const { sneakAttackDice } = sheet
  const { sneakAttackDice: nextSneakAttackDice } = preview
  const english = useLanguage() === 'en'
  const gains = [
    ...statOptions(english).map(({ id, name }) => ({ id, name, before: sheet.attributes[id], after: preview.attributes[id] })),
    ...preview.skillList.map(skill => ({
      id: skill.id, name: english ? englishSkills[skill.id] : skill.name,
      before: sheet.skillList.find(previous => previous.id === skill.id)?.difficulty, after: skill.difficulty,
    })),
    { id: 'hp', name: t('PV máximos', 'Max HP'), before: resources.maxHp, after: next.maxHp },
    { id: 'mana', name: t('Mana máxima', 'Max Mana'), before: resources.maxMana, after: next.maxMana },
    { id: 'mana', name: t('Limite por feitiço', 'Casting limit'), before: castMax, after: nextCastMax },
    { id: 'load', name: t('Espaços na carga', 'Carrying slots'), before: sheet.gear.capacity, after: preview.gear.capacity },
    { id: 'sneak', name: t('Ataque furtivo', 'Sneak Attack'), before: sneakAttackDice && `${sneakAttackDice}d4`, after: nextSneakAttackDice && `${nextSneakAttackDice}d4` },
  ].filter(({ before, after }) => after != null && before !== after)
  return gains.length > 0 && <dl className="advance-gains" aria-label={t('O que muda', 'Changes')} aria-live="polite">{gains.map(({ id, name, before, after }) => <div key={name} data-resource={id}>
    <dt>{name}</dt><dd>{before ?? '—'} <span aria-hidden="true">→</span><strong>{after}</strong></dd>
  </div>)}</dl>
}

function LevelPerk({ prefix, field, label, perks, unavailable, value, preview, change }: {
  prefix: string; field: 'perk' | 'fightingStyle'; label: string; perks: Perk[]; unavailable: Perk[]
  value?: PerkDecision; preview: Character; change: (value: PerkDecision | undefined) => void
}) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const entry = value && perkById.get(value.id)
  const slot = `level-${preview.level}${field === 'fightingStyle' ? '-fighter' : ''}`
  const perkSlot = field === 'fightingStyle' ? { mode: 'fighter' as const } : undefined
  const perkChoices = usePerkCatalogChoices()
  const variants = entry?.choice === 'attribute' ? statOptions(english).filter(({ id }) => id === value?.variant || (preview.attributes[id] ?? 7) < 7)
    : entry?.choice === 'training' ? skillOptions(english).filter(({ id }) => id === value?.variant || !preview.trainings.has(id))
      : entry?.choice === 'being-type' ? Object.entries(beingTypes).filter(([id]) => !preview.perks.some((perk) =>
        perk.slot !== slot && perk.entry.id === entry.id && perk.decision?.variant === id))
        .map(([id, name]) => ({ id, name: t(name, `${id[0].toUpperCase()}${id.slice(1)}`) })) : []
  const selectVariant = (variant: string) => { if (value) change({ ...value, variant: variant || undefined }) }
  const reasonSlot = { id: slot, label: '', mode: perkSlot?.mode ?? 'normal' as const }
  const catalogUnavailable = entry && !perks.includes(entry) && !unavailable.includes(entry) ? [...unavailable, entry] : unavailable
  return <div className="advance-perk">
    <CatalogChooser id={`${prefix}-${field}`} label={label} kind="perks" value={value?.id ?? ''}
      randomLabel={t('Sortear habilidade', 'Randomize perk')} emptyText={t('Nenhuma habilidade elegível', 'No eligible perks')}
      choices={perkChoices([...perks, ...catalogUnavailable], perkSlot, (item) => catalogUnavailable.includes(item) ? preview.perkReasons(item, reasonSlot) : [])}
      onChange={(id) => change(id ? { id } : undefined)} />
    {entry?.choice === 'spell' ? <SpellPicker id={`${prefix}-${field}-variant`} label={t('Feitiço da habilidade', 'Perk spell')}
      value={value?.variant ?? ''} available={({ id }) => !preview.spells.some(({ entry }) => entry.id === id)}
      canRoll={() => true} onChange={selectVariant} summary={preview.spells.find(({ choiceSlot }) => choiceSlot === `perk-${slot}`)} />
      : entry?.choice && <SelectField id={`${prefix}-${field}-variant`} label={t('Escolha da habilidade', 'Perk choice')}
        value={value?.variant ?? ''} options={variants} onChange={selectVariant} />}
  </div>
}
