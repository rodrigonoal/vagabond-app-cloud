import { useRef, useState } from 'react'
import Button from '@mui/material/Button'
import {
  Angry, ArrowDown, Ban, Brain, Eye, EyeOff, Flame, Ghost, HeartHandshake,
  Link2, LockKeyhole, Moon, Plus, ShieldOff, Skull, Wind, X, Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { statusRules } from '@vagabond/rulebook/status'
import { addSheetConditions, sheetConditionEffects, sheetConditionIds } from '@vagabond/domain/sheet-tracking'
import type { SheetConditionId } from '@vagabond/domain/sheet-tracking'
import type { CreatureProfile } from '@vagabond/rulebook/creature-profiles'
import { Section } from './controls'
import { HelperText } from './HelperText'
import { useLanguage, useT } from './language'
import type { SheetProps } from './PeopleSheet'
import { PlayDialog } from './PlayDialog'

const visuals = {
  berserk: [Angry, 'red'], blinded: [EyeOff, 'blue'], burning: [Flame, 'red'],
  charmed: [HeartHandshake, 'violet'], confused: [Brain, 'violet'], dazed: [Zap, 'blue'],
  frightened: [Ghost, 'violet'], incapacitated: [Ban, 'red'], invisible: [Eye, 'blue'],
  paralyzed: [LockKeyhole, 'blue'], prone: [ArrowDown, 'blue'], restrained: [Link2, 'blue'],
  sickened: [Skull, 'green'], suffocating: [Wind, 'red'], unconscious: [Moon, 'violet'],
  vulnerable: [ShieldOff, 'red'],
} satisfies Record<SheetConditionId, [LucideIcon, string]>

export function PlayConditions({ sheet, state, change, shape }: Omit<SheetProps, 'change'> & {
  change?: SheetProps['change']; shape?: CreatureProfile
}) {
  const language = useLanguage()
  const t = useT()
  const addButton = useRef<HTMLButtonElement>(null)
  const [selection, setSelection] = useState<SheetConditionId[]>()
  const [pendingNotes, setPendingNotes] = useState<Partial<Record<SheetConditionId, string>>>({})
  const recorded = state.tracking?.conditions ?? []
  const effects = sheetConditionEffects(sheet, state.tracking, shape)
  const active = new Map([...effects.active].map((id) => [id, new Set<string>()]))
  for (const { id, note } of recorded) {
    if (note.trim()) active.get(id)?.add(note.trim())
  }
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
  const available = sheetConditionIds.filter((id) => !active.has(id) && !effects.immune.has(id))
    .sort((left, right) => name(left).localeCompare(name(right), language))
  const close = () => { setSelection(undefined); setPendingNotes({}) }
  const add = () => {
    const newConditions = (selection ?? []).filter((id) => available.includes(id)).map((id) => ({ id, note: pendingNotes[id]?.trim() ?? '' }))
    if (newConditions.length) {
      change?.({ tracking: addSheetConditions(sheet, state.tracking, newConditions) })
    }
    close()
  }
  const remove = (id: SheetConditionId) => {
    addButton.current?.focus()
    change?.({ tracking: { ...state.tracking, conditions: recorded.filter((entry) => entry.id !== id) } })
  }

  return <Section id="estados-jogo" title={t('Estados', 'Conditions')} lead={change &&
    <button ref={addButton} type="button" className="play-condition-add" aria-haspopup="dialog"
      aria-label={t('Adicionar estados', 'Add conditions')} onClick={() => setSelection([])}>
      <Plus size={16} aria-hidden="true" />{t('Adicionar', 'Add')}
    </button>
  }>
    {active.size > 0 ? <ul className="play-condition-list">
      {[...active].map(([id, notes]) => {
        const [Icon, tone] = visuals[id]
        return <li key={id} data-tone={tone}>
          <HelperText text={<>
            <p>{statusRules[id][language].text}</p>
            {notes.size > 0 && <p>{[...notes].join(' · ')}</p>}
            {!recorded.some((entry) => entry.id === id) && !notes.size &&
              <p>{t('Efeito de outro estado. Remova o estado de origem para encerrar este efeito.', 'Caused by another condition. Remove the source condition to end this effect.')}</p>}
            {(id === 'burning' || id === 'suffocating') && <p>{manual[id]}</p>}
          </>} toggle>
            <span className="play-condition-label" tabIndex={0}><Icon size={16} aria-hidden="true" />{name(id)}</span>
          </HelperText>
          {change && recorded.some((entry) => entry.id === id) && <button type="button" onClick={() => remove(id)}
            aria-label={t(`Remover ${name(id)}`, `Remove ${name(id)}`)}><X size={16} aria-hidden="true" /></button>}
        </li>
      })}
    </ul> : <p className="quiet play-condition-empty">{t('Nenhum estado ativo.', 'No active conditions.')}</p>}
    {active.has('burning') && <p className="quiet">{manual.burning}</p>}
    {active.has('suffocating') && <p className="quiet">{manual.suffocating}</p>}
    <PlayDialog title={t('Adicionar estados', 'Add conditions')} open={selection !== undefined} onClose={close} footer={
      <Button variant="contained" onClick={add} disabled={!selection?.length}>{t('Adicionar', 'Add')}</Button>
    }>
      {available.length ? <div className="play-condition-options">
        {available.map((id) => {
          const [Icon, tone] = visuals[id]
          const rule = statusRules[id][language]
          return <label key={id} data-tone={tone}>
            <input type="checkbox" checked={selection?.includes(id) ?? false} aria-description={rule.text} onChange={(event) => {
              const checked = event.currentTarget.checked
              setSelection((prior) => checked ? [...(prior ?? []), id] : prior?.filter((value) => value !== id))
            }} />
            <HelperText text={rule.text}>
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
    </PlayDialog>
  </Section>
}
