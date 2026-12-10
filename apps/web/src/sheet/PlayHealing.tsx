import { useId, useState } from 'react'
import Button from '@mui/material/Button'
import { currentResources, planSheetHealing, sheetHealing } from '@vagabond/domain/sheet-tracking'
import { rollDice } from '@vagabond/rulebook/roll-dice'
import { useT } from './language'
import { PlayDialog } from './PlayDialog'
import type { SheetProps } from './PeopleSheet'

export function PlayHealing({ sheet, state, change }: SheetProps) {
  const t = useT()
  const targetField = useId()
  const [dialog, setDialog] = useState<'lay-on-hands' | 'second-wind' | 'new-shift'>()
  const [rolled, setRolled] = useState<number>()
  const [self, setSelf] = useState(true)
  const [result, setResult] = useState<string>()
  const tracking = state.tracking
  const used = Boolean(tracking?.counters?.['second-wind'])
  const lay = sheetHealing(sheet, 'lay-on-hands')
  const second = sheetHealing(sheet, 'second-wind')
  if (!lay && !second) return null

  const layTitle = t('Imposição de Mãos', 'Lay on Hands')
  const secondTitle = t('Retomar o Fôlego', 'Second Wind')
  const shiftTitle = t('Nova Jornada', 'New Shift')
  const open = (next: typeof dialog) => { setRolled(undefined); setSelf(true); setDialog(next) }
  const close = () => setDialog(undefined)
  const ability = dialog === 'lay-on-hands' ? lay : dialog === 'second-wind' ? second : undefined
  const kind = dialog === 'lay-on-hands' || dialog === 'second-wind' ? dialog : undefined
  const plan = kind && planSheetHealing(sheet, tracking, kind, rolled ?? 1, self)
  const hp = currentResources(sheet, tracking).hp
  const states = t('Cego, Paralisado e Enjoado', 'Blinded, Paralyzed, and Sickened')
  return <div className="play-ability-controls">
    <div className="play-heading-actions">
      {lay && <button className="play-calculator-button" type="button" aria-haspopup="dialog" onClick={() => open('lay-on-hands')}>{layTitle}</button>}
      {second && <button className="play-calculator-button" type="button" aria-haspopup="dialog" disabled={used} onClick={() => open('second-wind')}>{secondTitle}</button>}
      {second && used && <button className="text-button" type="button" aria-haspopup="dialog" onClick={() => open('new-shift')}>{shiftTitle}</button>}
    </div>
    {second && used && <p className="quiet">{t('Retomar o Fôlego: usado nesta Jornada.', 'Second Wind: used this Shift.')}</p>}
    {result && <p role="status">{result}</p>}
    {dialog === 'new-shift' && <PlayDialog title={shiftTitle} open onClose={close} footer={
      <Button variant="contained" onClick={() => {
        const counters = { ...tracking?.counters }
        delete counters['second-wind']
        change({ tracking: { ...tracking, counters } })
        setResult(undefined)
        close()
      }}>{t('Confirmar nova Jornada', 'Confirm new Shift')}</Button>
    }><p>{t('Confirme que uma nova Jornada começou para liberar Retomar o Fôlego.', 'Confirm a new Shift has started to restore Second Wind.')}</p></PlayDialog>}
    {kind && ability && <PlayDialog title={kind === 'lay-on-hands' ? layTitle : secondTitle} open onClose={close} footer={
      <Button variant="contained" disabled={rolled === undefined || !plan} onClick={() => {
        if (rolled === undefined || !plan) return
        change({ tracking: plan.tracking })
        const gained = (plan.tracking.hp ?? hp ?? 0) - (hp ?? 0)
        setResult(self ? t(`Recuperou ${gained} PV.`, `Recovered ${gained} HP.`)
          : t(`Cura para o alvo: ${plan.healing} PV. Aplique na ficha dele.`, `Healing for the target: ${plan.healing} HP. Apply it on their sheet.`))
        close()
      }}>{t('Confirmar cura', 'Confirm healing')}</Button>
    }>
      <p>{t('Use sua Ação ou abra mão do Movimento.', 'Use your Action or skip your Move.')} {ability.manaCost > 0
        ? t('Custo: 1 Mana ao confirmar.', 'Cost: 1 Mana on confirmation.')
        : t('Uma vez por Jornada.', 'Once per Shift.')}</p>
      {kind === 'lay-on-hands' && <fieldset>
        <legend>{t('Quem recebe a cura?', 'Who receives the healing?')}</legend>
        <label className="check-field"><input type="radio" name={targetField} checked={self} onChange={() => setSelf(true)} />{t('Você', 'Yourself')}</label>
        <label className="check-field"><input type="radio" name={targetField} checked={!self} onChange={() => setSelf(false)} />{t('Outro ser Imediato', 'Another Close Being')}</label>
      </fieldset>}
      {ability.cures && <p className="quiet">{t(`Também remove os estados: ${states}.`, `Also removes these Statuses: ${states}.`)}</p>}
      <button className="play-calculator-button" type="button" disabled={rolled !== undefined || !plan}
        onClick={() => setRolled(rollDice(ability.dice).value)}>{t('Rolar cura', 'Roll healing')} · {ability.dice} + {ability.bonus}</button>
      {rolled !== undefined && plan && <p role="status">{t('Cura rolada', 'Healing rolled')} · {rolled} + {ability.bonus}
        {plan.penalty > 0 && ` − ${plan.penalty} (${t('Enjoado', 'Sickened')})`} = {plan.healing} {t('PV', 'HP')}</p>}
      {!plan && <p className="warning" role="status">{ability.manaCost > (currentResources(sheet, tracking).mana ?? 0)
        ? t('Mana insuficiente.', 'Not enough Mana.')
        : t('O personagem não pode usar essa habilidade agora.', 'This character cannot use this ability right now.')}</p>}
    </PlayDialog>}
  </div>
}
