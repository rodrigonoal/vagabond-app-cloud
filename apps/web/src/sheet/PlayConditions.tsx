import { useRef, useState } from 'react'
import Button from '@mui/material/Button'
import { Plus, Sparkles, X } from 'lucide-react'
import { statusRules } from '@vagabond/rulebook/status'
import { addSheetConditions, endLocalSpell, sheetConditionEffects, sheetConditionIds } from '@vagabond/domain/sheet-tracking'
import type { SheetConditionId } from '@vagabond/domain/sheet-tracking'
import type { CreatureProfile } from '@vagabond/rulebook/creature-profiles'
import { Section } from './controls'
import { HelperText } from './HelperText'
import { useLanguage, useT } from './language'
import type { SheetProps } from './PeopleSheet'
import { PlayDialog } from './PlayDialog'
import { spellItemTargetName } from './spell-targets'
import { conditionVisuals } from './condition-visuals'

export function PlayConditions({ sheet, state, change, shape }: Omit<SheetProps, 'change'> & {
  change?: SheetProps['change']; shape?: CreatureProfile
}) {
  const language = useLanguage()
  const t = useT()
  const addButton = useRef<HTMLButtonElement>(null)
  const [selection, setSelection] = useState<SheetConditionId[]>()
  const [pendingNotes, setPendingNotes] = useState<Partial<Record<SheetConditionId, string>>>({})
  const [sourceEdit, setSourceEdit] = useState<{ id: SheetConditionId; notes: string[] }>()
  const recorded = state.tracking?.conditions ?? []
  const effects = sheetConditionEffects(sheet, state.tracking, shape)
  const localSpells = state.tracking?.localSpellEffects
  const invisibleSpell = localSpells?.fade?.target === 'self'
  const briefEffects = (['bless', 'enchant', 'ward', 'tempo'] as const).flatMap((id) => {
    const effect = localSpells?.[id]
    if (!effect || effect.sustained) return []
    const { target } = effect
    if (target === 'self') return [{ id, target: t('Em mim', 'On myself'), minute: effect.minute }]
    const label = spellItemTargetName(sheet, language, target)
    return label ? [{ id, target: label, minute: undefined }] : []
  })
  const active = new Map([...effects.active].map((id) => [id, new Set<string>()]))
  for (const { id, note } of recorded) {
    if (note.trim()) active.get(id)?.add(note.trim())
  }
  if (invisibleSpell) active.get('invisible')?.add(localSpells?.fade?.sustained
    ? t('Invisibilidade · encerre ao atacar, conjurar ou quando o Cd4 acabar.',
      'Fade · end this when you attack, cast, or the Cd4 runs out.')
    : t('Invisibilidade · até o fim da rodada ou até atacar ou conjurar.',
      'Fade · until the end of the Round or until you attack or cast.'))
  if (!shape && sheet.gear.restrained) active.get('restrained')?.add(t('A armadura exige mais Força.', 'The armor requires more Might.'))
  const name = (id: SheetConditionId) => statusRules[id][language].name
  const noteFields = {
    burning: t('Fonte e dano por turno', 'Source and damage per turn'),
    sickened: t('Fonte e efeitos adicionais', 'Source and additional effects'),
    charmed: t('Quem causou o efeito', 'Who caused the effect'),
  }
  const noteIds = ['burning', 'sickened', 'charmed'] as const
  const manual = {
    burning: t('Aplique o dano manualmente em PV no início do turno. Registre as fontes e os danos na anotação.', 'Apply the damage to HP manually at the start of the turn. Record its sources and damage in the note.'),
    suffocating: t('Resolva a rolagem por rodada na mesa e ajuste a Fadiga manualmente.', 'Resolve the roll each round at the table and adjust Fatigue manually.'),
  }
  const available = sheetConditionIds.filter((id) =>
    !active.has(id) && !effects.immune.has(id) && !(id === 'berserk' && active.has('incapacitated')))
    .sort((left, right) => name(left).localeCompare(name(right), language))
  const close = () => { setSelection(undefined); setPendingNotes({}) }
  const newConditions = (selection ?? []).filter((id) => available.includes(id)).map((id) => ({ id, note: pendingNotes[id]?.trim() ?? '' }))
  const application = newConditions.length ? addSheetConditions(sheet, state.tracking, newConditions) : undefined
  const endsFocus = application && state.tracking?.concentration?.some((id) => !application.concentration?.includes(id))
  const edit = (id: SheetConditionId) => setSourceEdit({ id, notes: recorded.filter((entry) => entry.id === id).map(({ note }) => note) })
  const add = () => {
    if (application) change?.({ tracking: application })
    close()
  }
  const remove = (id: SheetConditionId) => {
    addButton.current?.focus()
    change?.({ tracking: id === 'invisible' && invisibleSpell ? endLocalSpell(state.tracking, 'fade')
      : { ...state.tracking, conditions: recorded.filter((entry) => entry.id !== id) } })
  }
  const saveSources = () => {
    if (!sourceEdit) return
    const { id, notes } = sourceEdit
    const sources = notes.map((note) => ({ id, note }))
    const first = recorded.findIndex((entry) => entry.id === id)
    if (first < 0) return setSourceEdit(undefined)
    if (!sources.length) addButton.current?.focus()
    change?.({ tracking: { ...state.tracking, conditions: recorded.flatMap((entry, index) =>
      entry.id !== id ? [entry] : index === first ? sources : []) } })
    setSourceEdit(undefined)
  }

  return <Section id="estados-jogo" title={t('Estados', 'Conditions')} lead={change &&
    <button ref={addButton} type="button" className="play-condition-add" aria-haspopup="dialog"
      aria-label={t('Adicionar estados', 'Add conditions')} onClick={() => setSelection([])}>
      <Plus size={16} aria-hidden="true" />{t('Adicionar', 'Add')}
    </button>
  }>
    {(active.size > 0 || briefEffects.length > 0) && <ul className="play-condition-list">
      {[...active].map(([id, notes]) => {
        const Icon = conditionVisuals[id]
        return <li key={id} className="condition-chip" data-condition={id}>
          {change && recorded.some((entry) => entry.id === id) ? <button type="button" className="play-condition-label"
            aria-haspopup="dialog" onClick={() => edit(id)}>
            <Icon size={16} aria-hidden="true" />{name(id)}
          </button> : <HelperText text={<>
            <p>{statusRules[id][language].text}</p>
            {notes.size > 0 && <p>{[...notes].join(' · ')}</p>}
            {!recorded.some((entry) => entry.id === id) && !notes.size &&
              <p>{t('Efeito de outro estado. Remova o estado de origem para encerrar este efeito.', 'Caused by another condition. Remove the source condition to end this effect.')}</p>}
            {(id === 'burning' || id === 'suffocating') && <p>{manual[id]}</p>}
          </>} toggle>
            <button type="button" className="play-condition-label"><Icon size={16} aria-hidden="true" />{name(id)}</button>
          </HelperText>}
          {change && (recorded.some((entry) => entry.id === id) || id === 'invisible' && invisibleSpell) && <button type="button"
            onClick={() => recorded.filter((entry) => entry.id === id).length > 1 ? edit(id) : remove(id)}
            aria-label={t(`Remover ${name(id)}`, `Remove ${name(id)}`)}><X size={16} aria-hidden="true" /></button>}
        </li>
      })}
      {briefEffects.map(({ id, target, minute }) => {
        const label = { bless: t('Bênção', 'Bless'), enchant: t('Encantar', 'Enchant'),
          ward: t('Escudo Arcano', 'Ward'), tempo: t('(Des)Acelerar', 'Tempo'), }[id]
        return <li key={id} data-tone="violet">
          <span className="play-condition-label"><Sparkles size={16} aria-hidden="true" />
            {label} · {target} · {minute ? t('1 minuto', '1 Minute') : t('Até o fim da rodada', 'Until the end of the Round')}
          </span>
          {change && <button type="button" onClick={() => change({ tracking: endLocalSpell(state.tracking, id) })}
            aria-label={t(`Encerrar ${label}`, `End ${label}`)}><X size={16} aria-hidden="true" /></button>}
        </li>
      })}
    </ul>}
    {active.has('suffocating') && <p className="quiet">{manual.suffocating}</p>}
    {sourceEdit && <PlayDialog title={name(sourceEdit.id)} open onClose={() => setSourceEdit(undefined)} footer={<>
      <Button onClick={() => setSourceEdit(undefined)}>{t('Cancelar', 'Cancel')}</Button>
      <Button variant="contained" onClick={saveSources}>{t('Salvar fontes', 'Save sources')}</Button>
    </>}>
      <p>{statusRules[sourceEdit.id][language].text}</p>
      {sourceEdit.id === 'burning' && <p>{manual.burning}</p>}
      {sourceEdit.id === 'invisible' && invisibleSpell && <p>{t('Invisibilidade da magia é registrada separadamente.',
        'Invisibility from the spell is recorded separately.')}</p>}
      {sourceEdit.notes.map((note, index) => <div key={index} className="play-condition-source">
        <label className="field">{t('Fonte', 'Source')} {index + 1}
          <input value={note} maxLength={1000} onChange={(event) => {
            const value = event.currentTarget.value
            setSourceEdit((prior) => prior && { ...prior, notes: prior.notes.map((old, i) => i === index ? value : old) })
          }} />
        </label>
        <button type="button" className="text-button" onClick={() => setSourceEdit((prior) =>
          prior && { ...prior, notes: prior.notes.filter((_, i) => i !== index) })}>
          {t('Retirar fonte', 'Remove source')} {index + 1}
        </button>
      </div>)}
      <button type="button" className="text-button" onClick={() => setSourceEdit((prior) =>
        prior && { ...prior, notes: [...prior.notes, ''] })}>{t('Adicionar fonte', 'Add source')}</button>
    </PlayDialog>}
    <PlayDialog title={t('Adicionar estados', 'Add conditions')} open={selection !== undefined} onClose={close} footer={
      <Button variant="contained" onClick={add} disabled={!selection?.length}>{t('Adicionar', 'Add')}</Button>
    }>
      {available.length ? <div className="play-condition-options">
        {available.map((id) => {
          const Icon = conditionVisuals[id]
          const rule = statusRules[id][language]
          return <label key={id} data-condition={id}>
            <input type="checkbox" checked={selection?.includes(id) ?? false} aria-description={rule.text} onChange={(event) => {
              const checked = event.currentTarget.checked
              setSelection((prior) => checked ? [...(prior ?? []), id] : prior?.filter((value) => value !== id))
            }} />
            <HelperText text={rule.text} interactive={false}>
              <span className="play-condition-option-name"><Icon size={16} aria-hidden="true" />{rule.name}</span>
            </HelperText>
          </label>
        })}
      </div> : <p>{t('Nenhum outro estado disponível.', 'No other conditions available.')}</p>}
      {noteIds.filter((id) => selection?.includes(id)).map((id) => <label key={id} className="field">
        {name(id)} · {noteFields[id]} ({t('opcional', 'optional')})
        <input maxLength={1000} value={pendingNotes[id] ?? ''} onChange={(event) => {
          const value = event.currentTarget.value
          setPendingNotes((prior) => ({ ...prior, [id]: value }))
        }} />
      </label>)}
      {endsFocus && <p className="warning" role="status">{t('Isso encerra a Concentração registrada.', 'This ends recorded Focus.')}</p>}
    </PlayDialog>
  </Section>
}
