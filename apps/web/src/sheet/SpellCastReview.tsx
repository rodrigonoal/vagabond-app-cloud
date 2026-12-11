import { useId, useState } from 'react'
import Button from '@mui/material/Button'
import { planConcentration, spellSupportsConcentration } from '@vagabond/domain/concentration'
import type { Character } from '@vagabond/domain/character'
import { planHex } from '@vagabond/domain/hex'
import type { ActiveHex } from '@vagabond/domain/hex'
import { planRaisedGroup, raiseSpell } from '@vagabond/domain/play-creatures'
import type { RaisedBody, RaisedGroup } from '@vagabond/domain/play-creatures'
import type { DeliveryId, estimateSpell, SpellMode } from '@vagabond/domain/spell-calculator'
import type { Spell } from '@vagabond/rulebook/magic'
import { displayName, useLanguage, useT } from './language'
import { PlayDialog } from './PlayDialog'
import { HexTarget } from './PlayHex'
import { RaisedCreaturePicker } from './PlayCreatures'
import { QuickDiceRoller } from './QuickDiceRoller'

type Cost = NonNullable<ReturnType<typeof estimateSpell>>['cast']
export type CastRecord = { cost?: Pick<Cost, 'mana' | 'hp'>; focus?: { active: readonly string[]; spellId: string; delivery: DeliveryId }; hex?: ActiveHex; raised?: RaisedGroup }

export function SpellCastReview({ sheet, spell, mode, cost, delivery, active, focusBlocked, hex, account, heroId, raiseLevel, hasSustainedRaise, onClose, onRecord }: {
  sheet: Character; spell: Spell; mode: SpellMode; cost: Cost; delivery: DeliveryId; active: readonly string[]
  focusBlocked?: boolean
  hex?: ActiveHex
  raiseLevel?: number
  hasSustainedRaise?: boolean
  account?: string; heroId?: string; onClose: () => void; onRecord: (record: CastRecord) => void
}) {
  const t = useT()
  const language = useLanguage()
  const outcomeName = useId()
  const [dice, setDice] = useState<'waiting' | 'rolling' | 'rolled' | 'skipped'>('waiting')
  const [outcome, setOutcome] = useState<'success' | 'failure'>()
  const [pay, setPay] = useState(cost.mana + cost.hp > 0 && !cost.missingMana && !cost.missingHp)
  const [focus, setFocus] = useState(false)
  const [hexTarget, setHexTarget] = useState<string>()
  const [bodies, setBodies] = useState<RaisedBody[]>([])
  const canPay = cost.mana + cost.hp > 0 && !cost.missingMana && !cost.missingHp
  const canResolve = dice === 'rolled' || dice === 'skipped'
  const plan = outcome === 'success' && mode !== 'damage' && spellSupportsConcentration(spell)
    ? planConcentration(sheet, active, spell.id) : undefined
  const canHex = outcome === 'success' && mode !== 'damage' && sheet.heroClass?.id === 'witch'
  const hexPlan = canHex && hexTarget !== undefined ? planHex(sheet, hex, hexTarget, { spellId: spell.id, delivery }) : undefined
  const focusRecord = !focusBlocked && focus && plan?.next ? { active: plan.next, spellId: spell.id, delivery } : undefined
  const raise = spell.id === raiseSpell && outcome === 'success' && mode !== 'damage' && raiseLevel !== undefined
  const raised = raise && hexTarget === undefined ? planRaisedGroup(sheet, bodies, raiseLevel, !!focusRecord) : undefined
  const canRecord = canResolve && !!outcome && (!hexPlan || !!hexPlan.hex)
    && (!raise || hexTarget !== undefined || !bodies.length || !!raised)
  const heading = t('Conjurar', 'Cast')

  return <PlayDialog title={`${heading} · ${displayName(language, spell)}`} mechanic="magic" open wide onClose={onClose} footer={
    <Button variant="contained" disabled={!canRecord} onClick={() => {
      if (!canRecord) return
      onRecord({
        cost: pay && canPay ? { mana: cost.mana, hp: cost.hp } : undefined,
        focus: focusRecord,
        hex: hexPlan?.hex,
        raised,
      })
    }}>{t('Confirmar resultado', 'Confirm result')}</Button>
  }>
    {dice !== 'skipped' && <QuickDiceRoller account={account} heroId={heroId}
      embedded={{ initialPool: [{ sides: 20, count: 1 }], onRollState: (rolling) => {
        setDice(rolling ? 'rolling' : 'rolled')
        if (rolling) { setOutcome(undefined); setFocus(false); setHexTarget(undefined); setBodies([]) }
      } }} />}
    {dice === 'waiting' && <button className="text-button" type="button" onClick={() => setDice('skipped')}>
      {t('Resolver sem rolar', 'Resolve without rolling')}
    </button>}
    {canResolve && <>
      <fieldset>
        <legend>{t('Qual foi o resultado?', 'What was the result?')}</legend>
        <label className="check-field"><input type="radio" name={outcomeName} checked={outcome === 'success'}
          onChange={() => setOutcome('success')} />{t('Funcionou', 'Succeeded')}</label>
        <label className="check-field"><input type="radio" name={outcomeName} checked={outcome === 'failure'}
          onChange={() => { setOutcome('failure'); setFocus(false); setHexTarget(undefined); setBodies([]) }} />{t('Falhou', 'Failed')}</label>
      </fieldset>
      {cost.mana + cost.hp > 0 && <>
        <label className="check-field">
          <input type="checkbox" checked={pay && canPay} disabled={!canPay} onChange={(event) => setPay(event.target.checked)} />
          {t('Gastar', 'Spend')} {[cost.mana > 0 && `${cost.mana} Mana`, cost.hp > 0 && `${cost.hp} ${t('PV', 'HP')}`].filter(Boolean).join(' + ')}
        </label>
        {!canPay && <p className="warning">{t('Recursos insuficientes para registrar o custo na ficha.',
          'Not enough resources to record the cost on the sheet.')}</p>}
      </>}
      {plan && <>
        <label className="check-field">
          <input type="checkbox" checked={!focusBlocked && focus && !!plan.next} disabled={focusBlocked || !plan.next} onChange={(event) => {
            setFocus(event.target.checked)
            if (event.target.checked) setHexTarget(undefined)
          }} />
          {active.includes(spell.id) ? t('Atualizar entrega da concentração', 'Update Focus delivery') : t('Concentrar', 'Focus')}
        </label>
        {focusBlocked ? <p className="quiet">{t('Atordoado: não pode manter Concentração.', 'Dazed: cannot Focus.')}</p>
          : !plan.next && <p className="quiet">{t('Encerre a concentração em um feitiço antes de adicionar outro.',
          'End Focus on a spell before adding another.')}</p>}
        {focus && plan.replaces && <p role="status">{t('Isso encerra a concentração anterior.', 'This ends your previous Focus.')}</p>}
      </>}
      {canHex && <>
        <label className="check-field"><input type="checkbox" checked={hexTarget !== undefined} onChange={(event) => {
          setHexTarget(event.target.checked ? hex?.target ?? '' : undefined)
          if (event.target.checked) setFocus(false)
        }} />{t('Aplicar Maldição', 'Apply Hex')}</label>
        {hexTarget !== undefined && <HexTarget target={hexTarget} onChange={setHexTarget} plan={hexPlan} transfers={sheet.level >= 4} />}
      </>}
      {raise && hexTarget === undefined && <RaisedCreaturePicker level={raiseLevel} explosive={sheet.countPerk('infesting-burst') > 0}
        bodies={bodies} onChange={setBodies} />}
      {raised?.sustained && hasSustainedRaise && <p className="quiet" role="status">{
        t('Concentrar nesta Conjuração substitui os mortos mantidos pela Conjuração anterior.',
          'Focusing on this Casting replaces the undead sustained by the previous Casting.')
      }</p>}
    </>}
  </PlayDialog>
}
