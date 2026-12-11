import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import Button from '@mui/material/Button'
import { Crosshair, X } from 'lucide-react'
import { Section } from './controls'
import { useT } from './language'
import { MechanicalText } from './MechanicalText'
import type { SheetProps } from './PeopleSheet'
import { PlayDialog } from './PlayDialog'

export function PlayHunterMark({ sheet, state, change, incapacitated, children }: SheetProps & {
  incapacitated: boolean
  children: (action: ReactNode, panel: ReactNode) => ReactNode
}) {
  const t = useT()
  const trigger = useRef<HTMLButtonElement>(null)
  const [draft, setDraft] = useState<string>()
  const mark = state.tracking?.details?.['hunters-mark']
  const record = (target?: string) => {
    const details = { ...state.tracking?.details }
    if (target) details['hunters-mark'] = target
    else delete details['hunters-mark']
    change({ tracking: { ...state.tracking, details } })
  }
  const title = t('Marca do Caçador', 'Hunter’s Mark')
  const remove = t('Remover marca', 'Remove mark')
  const target = draft?.trim()
  const precision = Math.floor(sheet.level / 4)
  const action = <button ref={trigger} type="button" className="play-calculator-button play-mark-button" aria-haspopup="dialog"
    disabled={incapacitated} onClick={() => setDraft(mark ?? '')}>
    <Crosshair size={16} aria-hidden="true" />{t('Marcar alvo', 'Mark target')}
  </button>
  const panel = mark && <Section id="marca-do-cacador-jogo" title={title} icon={<Crosshair size={20} aria-hidden="true" />} active lead={
    <button type="button" className="icon-action" aria-label={remove} title={remove} onClick={() => {
      trigger.current?.focus()
      record()
    }}><X size={16} aria-hidden="true" /></button>
  }>
    <p className="play-effect-target">
      <span className="quiet">{t('Alvo marcado', 'Marked target')}</span>
      <strong>{mark}</strong>
    </p>
    <details className="play-effect-rules">
      <summary>{t('Efeitos da Marca', 'Mark effects')}</summary>
      <ul className="mechanics-list">
        <li><MechanicalText text={t('Contra a Marca, armas com Afiada ou Brutal ganham a outra propriedade.',
          'Against the Mark, weapons with Keen or Vicious gain the other property.')} /></li>
        <li><MechanicalText text={t('Contra a Marca, se um Bônus elevar o resultado acima da faixa de Crítico, o ataque também é um Crítico.',
          'Against the Mark, also Crit if a Bonus pushes the result above your Crit range.')} /></li>
        <li><MechanicalText text={t('Em Testes para rastrear a Marca, role 2d20 e use o maior.',
          'On Checks to track the Mark, roll 2d20 and take the higher.')} /></li>
        {precision > 0 && <li><MechanicalText text={t(`No seu Turno, você e seus aliados causam +${precision} de dano à Marca.`,
          `On your Turn, you and your allies deal +${precision} damage to the Mark.`)} /></li>}
        {sheet.level >= 6 && <li><MechanicalText text={t('Perceba a Marca ou Seres feridos a alcance Distante como com Visão às cegas.',
          'Within Far, sense the Mark or injured Beings as if by Blindsight.')} /></li>}
        {sheet.level >= 10 && <li><MechanicalText text={t('A Marca tem Fraqueza contra seus ataques.',
          'The Mark is Weak to your attacks.')} /></li>}
      </ul>
    </details>
  </Section>
  return <>
    {children(action, panel)}
    {draft !== undefined && <PlayDialog title={title} mechanic="mark" open onClose={() => setDraft(undefined)} footer={
      <Button variant="contained" disabled={incapacitated || !target} onClick={() => {
        if (incapacitated || !target) return
        record(target)
        setDraft(undefined)
      }}>{t('Confirmar alvo', 'Confirm target')}</Button>
    }>
      <p className="quiet">{t('Declare a Marca ao atacar o alvo ou abrir mão do Movimento.', 'Declare the Mark when attacking the target or skipping your Move.')}</p>
      <label className="field">{t('Alvo', 'Target')}<input value={draft} maxLength={120} onChange={(event) => setDraft(event.target.value)} /></label>
      {mark && target && target !== mark && <p className="quiet" role="status">{t('A nova Marca substitui a anterior.', 'The new Mark replaces the previous one.')}</p>}
    </PlayDialog>}
  </>
}
