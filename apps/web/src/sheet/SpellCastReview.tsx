import { useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Button from '@mui/material/Button'
import { planConcentration, spellSupportsConcentration } from '@vagabond/domain/concentration'
import { spellById } from '@vagabond/domain/abilities'
import type { Character } from '@vagabond/domain/character'
import { planHex } from '@vagabond/domain/hex'
import type { LocalSpellEffect, LocalSpellId } from '@vagabond/domain/sheet-tracking'
import type { ActiveHex } from '@vagabond/domain/hex'
import { beastSpell, planRaisedGroup, raiseSpell } from '@vagabond/domain/play-creatures'
import type { RaisedBody, RaisedGroup } from '@vagabond/domain/play-creatures'
import { CompactStepper } from './CompactStepper'
import { extraTargetFocus, focusCost, paragonDiscount, type DeliveryId, type estimateSpell, type SpellMode } from '@vagabond/domain/spell-calculator'
import type { Spell } from '@vagabond/rulebook/magic'
import { displayName, englishSkills, useLanguage, useT } from './language'
import type { Skill } from '@vagabond/domain/choices'
import { HexTarget } from './PlayHex'
import { canMakePolymorphContinual, polymorphFormsAt } from '@vagabond/domain/player-creatures'
import type { PolymorphEffect } from '@vagabond/domain/player-creatures'
import { SpellPicker } from './SpellPicker'
import { CreaturePicker } from './CreaturePicker'
import { RaisedCreaturePicker } from './PlayCreatures'
import { spellDamageDicePool } from '@vagabond/domain/quick-roll'
import { QuickDiceRoller } from './QuickDiceRoller'

export type CastReviewView = 'review' | 'form' | 'creatures' | 'extra'

type Cost = NonNullable<ReturnType<typeof estimateSpell>>['cast']
export type CastRecord = { cast?: true; focusMana?: number; usedStored?: { item: string; copy: number; index: number }; itemCharges?: { item: string; copy: number; cost: number }; cost?: Pick<Cost, 'mana' | 'hp'>; focus?: { active: readonly string[]; spellId: string; delivery: DeliveryId }; hex?: ActiveHex; raised?: RaisedGroup; beasts?: RaisedGroup
  snarerootGlyph?: true; triggeredGlyph?: { spellId: string; snareroot: boolean }; supplemental?: { primary: string; extra: string }; localTarget?: { id: LocalSpellId } & LocalSpellEffect; polymorph?: PolymorphEffect & { form: string } }

export function SpellCastReview({ sheet, spell, mode, cost, availableMana, maxTargets, forcePayment, chargePayment, noCastingCheck, damageDice, delivery, active, focusBlocked, hex, account, heroId, raiseLevel, hasSustainedRaise, localTarget, targetLabel, polymorphUpcast, extracurricular, activation, skill, footer, onRecord, view, onView, tapPreview }: {
  sheet: Character; spell: Spell; mode: SpellMode; cost: Cost; delivery: DeliveryId; active: readonly string[]
  availableMana: number; maxTargets?: number
  forcePayment?: boolean; chargePayment?: boolean; noCastingCheck?: boolean
  damageDice?: NonNullable<ReturnType<typeof estimateSpell>>['damageDice']
  focusBlocked?: boolean
  localTarget?: CastRecord['localTarget']
  targetLabel?: string
  polymorphUpcast?: number
  extracurricular?: boolean
  activation?: { delivery: 'glyph' | 'imbue'; snareroot: boolean }
  hex?: ActiveHex
  raiseLevel?: number
  hasSustainedRaise?: boolean
  account?: string; heroId?: string; footer: HTMLElement | null; onRecord: (record: CastRecord) => void
  view: CastReviewView; onView: (view: CastReviewView, trigger?: HTMLButtonElement) => void
  skill?: { id: Skill; name: string; difficulty: number | null }
  tapPreview?: { before: { hp: number | null; maxHp: number | null }; after: { hp: number | null; maxHp: number | null } }
}) {
  const t = useT()
  const language = useLanguage()
  const outcomeName = useId()
  const extraId = useId()
  const recorded = useRef(false)
  const [extra, setExtra] = useState<string>()
  const missileEffect = noCastingCheck || spell.id === 'missile' && mode !== 'damage'
  const [dice, setDice] = useState<'waiting' | 'rolling' | 'rolled' | 'skipped'>(activation?.delivery === 'imbue' || missileEffect ? 'skipped' : 'waiting')
  const [outcome, setOutcome] = useState<'success' | 'failure'>()
  const [pay, setPay] = useState(cost.mana + cost.hp > 0 && !cost.missingMana && !cost.missingHp)
  const [focus, setFocus] = useState(false)
  const [targets, setTargets] = useState(maxTargets ?? 1)
  const [unwilling, setUnwilling] = useState(false)
  const [payFocus, setPayFocus] = useState(true)
  const [tempoCritical, setTempoCritical] = useState(false)
  const [form, setForm] = useState('')
  const [continual, setContinual] = useState(false)
  const [hexTarget, setHexTarget] = useState<string>()
  const [bodies, setBodies] = useState<RaisedBody[]>([])
  const canPay = cost.mana + cost.hp > 0 && !cost.missingMana && !cost.missingHp
  const canResolve = missileEffect || dice === 'rolled' || dice === 'skipped'
  const plan = outcome === 'success' && mode !== 'damage' && activation?.delivery !== 'imbue' && spellSupportsConcentration(spell)
    ? planConcentration(sheet, active, spell.id) : undefined
  const polymorphSelf = outcome === 'success' && polymorphUpcast !== undefined
  const forms = polymorphSelf ? polymorphFormsAt(sheet.level, sheet.features.some(({ id }) => id === 'feral-shift'), polymorphUpcast) : []
  const chosenForm = forms.find(({ id }) => id === form)
  const canAffectOthers = (!localTarget && !polymorphSelf) || delivery !== 'touch'
  const shapechanger = polymorphSelf && sheet.countPerk('shapechanger') > 0
  const canHex = outcome === 'success' && mode !== 'damage' && canAffectOthers && sheet.heroClass?.id === 'witch'
  const hexPlan = canHex && hexTarget !== undefined ? planHex(sheet, hex, hexTarget, { spellId: spell.id, delivery }) : undefined
  const focusRecord = !focusBlocked && !tempoCritical && !continual && focus && plan?.next ? { active: plan.next, spellId: spell.id, delivery: activation?.delivery === 'glyph' ? 'cube' as const : delivery } : undefined
  const perTarget = !!focusRecord && extraTargetFocus(spell.id)
  const upkeep = perTarget ? focusCost(spell.id, targets, unwilling,
    delivery === 'aura' ? paragonDiscount(sheet.heroClass?.id, sheet.level) : 0) : 0
  const spending = !!(pay || activation || forcePayment) && canPay
  // Charges and scrolls pay for the Cast only. Focus spends the hero's Mana.
  const enoughMana = availableMana >= upkeep + (spending && !chargePayment ? cost.mana : 0)
  const beast = spell.id === beastSpell
  const raise = (spell.id === raiseSpell || beast) && outcome === 'success' && mode !== 'damage' && raiseLevel !== undefined
  const raised = raise && hexTarget === undefined ? planRaisedGroup(sheet, bodies, raiseLevel, !!focusRecord, beast ? 'beasts' : 'raised') : undefined
  const canRecord = canResolve && (!upkeep || !payFocus || enoughMana) && !!outcome && (!hexPlan || !!hexPlan.hex)
    && (!raise || hexTarget !== undefined || !bodies.length || !!raised)
    && (!polymorphSelf || forms.some(({ id }) => id === form))
  const extracurricularAvailable = extracurricular && outcome === 'success' && !!skill && sheet.spells.some(({ entry }) => entry.id !== spell.id)
  const extraSpell = extracurricularAvailable && extra && spellById.get(extra)
  const payLabel = [cost.mana > 0 && cost.mana + (chargePayment ? t(' cargas', ' charges') : ' Mana'), cost.hp > 0 && cost.hp + ' ' + t('PV', 'HP')].filter(Boolean).join(' + ')

  return <>
    <section className="casting-resolution" hidden={view !== 'review'}>
    {view === 'review' && footer && createPortal(
    <Button variant="contained" disabled={!canRecord} onClick={() => {
      if (!canRecord || recorded.current) return
      recorded.current = true
      onRecord({
        cast: true,
        supplemental: extraSpell ? { primary: spell.id, extra: extraSpell.id } : undefined,
        triggeredGlyph: activation?.delivery === 'glyph' ? { spellId: spell.id, snareroot: activation.snareroot } : undefined,
        ...(payFocus && upkeep > 0 && { focusMana: upkeep }),
        cost: spending ? { mana: cost.mana, hp: cost.hp } : undefined,
        focus: focusRecord,
        hex: hexPlan?.hex,
        ...(beast ? { beasts: raised } : { raised }),
        polymorph: polymorphSelf ? { form, upcast: polymorphUpcast,
          duration: continual ? 'continual' : focusRecord ? 'focus' : 'round', skill: skill?.id } : undefined,
        localTarget: outcome === 'success' && localTarget ? { ...localTarget, ...(tempoCritical && { minute: true }) } : undefined,
      })
    }}>{t('Confirmar resultado', 'Confirm result')}</Button>, footer)}
    {(dice !== 'skipped' || missileEffect && damageDice) && <div className="casting-review-roller">
      <QuickDiceRoller account={account} heroId={heroId}
        embedded={{ initialPool: missileEffect && damageDice ? spellDamageDicePool(damageDice) : [{ sides: 20, count: 1 }],
          onRollState: (rolling) => {
          if (missileEffect) return
          setDice(rolling ? 'rolling' : 'rolled')
          if (rolling) { setOutcome(undefined); setFocus(false); setTempoCritical(false); setContinual(false); setForm(''); setExtra(undefined); setHexTarget(undefined); setBodies([]) }
        } }} />
      {dice === 'waiting' && !missileEffect && <button className="text-button" type="button" onClick={() => setDice('skipped')}>
        {t('Resolver sem rolar', 'Resolve without rolling')}
      </button>}
    </div>}
    <div className="casting-review-result">
      <div className="casting-check">
        {activation?.delivery === 'imbue' && <strong>{t('Use o Teste do ataque que acertou', 'Use the Attack Check that hit')}</strong>}
        {missileEffect && activation?.delivery !== 'imbue' && <strong>{t('Sem Teste de Conjuração', 'No Casting Check')}</strong>}
        {skill && activation?.delivery !== 'imbue' && !missileEffect && <strong>{language === 'en' ? englishSkills[skill.id] : skill.name}</strong>}
        {skill && activation?.delivery !== 'imbue' && !missileEffect && skill.difficulty !== null && <span>{t('Dificuldade', 'Difficulty')} <strong>{skill.difficulty}</strong></span>}
        {targetLabel && <span>{t('Registrar efeito', 'Record effect')} · <strong>{targetLabel}</strong></span>}
        <span className="casting-check-cost">{t('Custo', 'Cost')} <strong>{payLabel || '0 Mana'}</strong></span>
      </div>
      {spell.id === 'life' && sheet.features.some(({ id }) => id === 'luminary-life-giver') && <p className="quiet">
        {t('Doador de Vida · Reviver pode afetar quem tem 5 de Fadiga. O alvo volta com 4 e não ganha Fadiga do feitiço.',
          'Life-Giver · Life can revive a target with 5 Fatigue. They return with 4 and gain no Fatigue from the spell.')}
      </p>}
      {canResolve && <>
        <div className="casting-outcome-choices" role="radiogroup" aria-label={t('Resultado da Conjuração', 'Casting result')}>
          <label data-outcome="success"><input type="radio" name={outcomeName} checked={outcome === 'success'}
            onChange={() => setOutcome('success')} />{t('Funcionou', 'Succeeded')}</label>
          <label data-outcome="failure"><input type="radio" name={outcomeName} checked={outcome === 'failure'}
            onChange={() => { setOutcome('failure'); setFocus(false); setHexTarget(undefined); setBodies([]) }} />{t('Falhou', 'Failed')}</label>
        </div>
        <div className="casting-consequences" role="group"
          aria-label={t('Consequências ao confirmar', 'Consequences on confirmation')}>
          {cost.mana + cost.hp > 0 && <>
            <label className="check-field">
              <input type="checkbox" checked={(pay || !!activation || !!forcePayment) && canPay} disabled={!canPay || !!activation || forcePayment} onChange={(event) => setPay(event.target.checked)} />
              {t('Gastar', 'Spend')} {payLabel}
            </label>
            {tapPreview && canPay && (pay || activation || forcePayment) && <p className="quiet">
              {t('Drenagem Vital · PV atuais / máximos', 'Tap · Current / maximum HP')} · {tapPreview.before.hp}/{tapPreview.before.maxHp}
              {' → '}{tapPreview.after.hp}/{tapPreview.after.maxHp}
            </p>}
            {!canPay && <p className="warning">{t('Recursos insuficientes para registrar o custo na ficha.',
              'Not enough resources to record the cost on the sheet.')}</p>}
          </>}
          {polymorphSelf && <>
            <button type="button" className="casting-choice" onClick={(event) => onView('form', event.currentTarget)}>
              {chosenForm ? displayName(language, chosenForm) : t('Escolher uma fera', 'Choose a Beast')}
            </button>
            {canMakePolymorphContinual(sheet) && <label className="check-field">
              <input type="checkbox" checked={continual} onChange={(event) => {
                setContinual(event.target.checked)
                if (event.target.checked) { setFocus(false); setHexTarget(undefined) }
              }} />{t('Sou o único alvo · duração contínua', 'I am the sole Target · continual duration')}
            </label>}
          </>}
          {plan && !continual && <>
            {localTarget?.id === 'tempo' && <label className="check-field">
              <input type="checkbox" checked={tempoCritical} onChange={(event) => {
                setTempoCritical(event.target.checked)
                if (event.target.checked) setFocus(false)
              }} />{t('Crítico · 1 minuto', 'Critical · 1 Minute')}
            </label>}
            <label className="check-field">
              <input type="checkbox" checked={!focusBlocked && !tempoCritical && focus && !!plan.next} disabled={focusBlocked || tempoCritical || !plan.next} onChange={(event) => {
                setFocus(event.target.checked)
                if (event.target.checked) setHexTarget(undefined)
              }} />
              {active.includes(spell.id) ? t('Atualizar entrega da concentração', 'Update Focus delivery') : t('Concentrar', 'Focus')}
            </label>
            {focusBlocked ? <p className="quiet">{t('Atordoado: não pode manter Concentração.', 'Dazed: cannot Focus.')}</p>
              : !plan.next && <p className="quiet">{t('Encerre a concentração em um feitiço antes de adicionar outro.',
              'End Focus on a spell before adding another.')}</p>}
            {focus && polymorphSelf && <p className="quiet">{shapechanger
              ? t('Metamorfo · sem custo de manutenção.', 'Shapechanger · no maintenance cost.')
              : t('Concentração · pague 1 Mana por turno na mesa.', 'Focus · pay 1 Mana each turn at the table.')}</p>}
            {perTarget && <>
              {maxTargets !== 1 && <div className="casting-stepper">
                <span>{t('Alvos em Concentração', 'Focused Targets')}</span>
                <div className="casting-stepper-controls">
                  <CompactStepper label={t('Alvos em Concentração', 'Focused Targets')} value={targets}
                    decreaseLabel={t('Diminuir alvos em Concentração', 'Decrease Focused Targets')}
                    increaseLabel={t('Aumentar alvos em Concentração', 'Increase Focused Targets')}
                    onDecrease={targets > 1 ? () => setTargets(targets - 1) : undefined}
                    onIncrease={targets < (maxTargets ?? Number.MAX_SAFE_INTEGER) ? () => setTargets(targets + 1) : undefined} />
                </div>
              </div>}
              <label className="check-field"><input type="checkbox" checked={unwilling} onChange={event => setUnwilling(event.target.checked)} />
                {t('Há alvo involuntário', 'Includes an unwilling Target')}</label>
              <p className="quiet">{t('Concentração por rodada', 'Focus per Round')} · {upkeep} Mana
                {unwilling && t(' e Teste de Conjuração', ' and a Cast Check')}</p>
              {upkeep > 0 && <label className="check-field"><input type="checkbox" checked={payFocus} onChange={event => setPayFocus(event.target.checked)} />
                {t('Gastar agora pela primeira rodada', 'Spend now for the first Round')} · {upkeep} Mana</label>}
              {upkeep > 0 && payFocus && !enoughMana && <p className="warning">{t('Mana insuficiente para manter os alvos selecionados.',
                'Not enough Mana to maintain the selected Targets.')}</p>}
            </>}
            {focus && plan.replaces && <p role="status">{t('Isso encerra a concentração anterior.', 'This ends your previous Focus.')}</p>}
          </>}
          {outcome === 'success' && (localTarget || polymorphSelf && !continual) && canAffectOthers && <p className="quiet">
            {t('Resolva os demais alvos na mesa.', 'Resolve any other targets at the table.')}
          </p>}
          {outcome === 'success' && (localTarget || polymorphSelf && !continual) && !focusRecord && <p className="quiet">
            {tempoCritical ? t('Encerre o efeito na ficha após 1 minuto.', 'End the effect on the sheet after 1 Minute.')
              : t('Encerre o efeito na ficha ao fim da rodada.', 'End the effect on the sheet at the end of the Round.')}
          </p>}
          {extracurricularAvailable && <>
            <label className="check-field"><input type="checkbox" checked={extra !== undefined}
              onChange={(event) => setExtra(event.target.checked ? '' : undefined)} />
              {t('Disciplina Extracurricular · 1 Dado de Estudo', 'Extracurricular · 1 Studied Die')}
            </label>
            {extra !== undefined && <button type="button" className="casting-choice" onClick={(event) => onView('extra', event.currentTarget)}>
              {extraSpell ? displayName(language, extraSpell) : t('Efeito adicional', 'Additional effect')}
            </button>}
          </>}
          {canHex && <>
            <label className="check-field"><input type="checkbox" checked={hexTarget !== undefined} onChange={(event) => {
              setHexTarget(event.target.checked ? hex?.target ?? '' : undefined)
              if (event.target.checked) setFocus(false)
            }} />{t('Aplicar Maldição', 'Apply Hex')}</label>
            {hexTarget !== undefined && <HexTarget target={hexTarget} onChange={setHexTarget} plan={hexPlan} transfers={sheet.level >= 4} />}
          </>}
          {raise && hexTarget === undefined && <button type="button" className="casting-choice"
            onClick={(event) => onView('creatures', event.currentTarget)}>
            {beast ? t('Gerenciar feras invocadas', 'Manage summoned Beasts') : t('Gerenciar mortos despertos', 'Manage raised dead')}
            {bodies.length > 0 && ' · ' + bodies.length}
          </button>}
          {!beast && raised?.sustained && hasSustainedRaise && <p className="quiet" role="status">{
            t('Concentrar nesta Conjuração substitui os mortos mantidos pela Conjuração anterior.',
              'Focusing on this Casting replaces the undead sustained by the previous Casting.')
          }</p>}
        </div>
      </>}
    </div>
  </section>
  {view === 'form' && <CreaturePicker inline label={t('Forma da fera', 'Beast form')}
    profiles={forms} use="druid" value={form} onChange={(id) => { setForm(id); onView('review') }} />}
  {view === 'creatures' && raise && <RaisedCreaturePicker inline level={raiseLevel} beast={beast}
    explosive={!beast && sheet.countPerk('infesting-burst') > 0} bodies={bodies} onChange={setBodies} />}
  {view === 'extra' && <SpellPicker inline id={extraId} label={t('Efeito adicional', 'Additional effect')} value={extra ?? ''}
    available={(candidate) => candidate.id !== spell.id && sheet.spells.some(({ entry }) => entry.id === candidate.id)}
    canRoll={() => false} onChange={(id) => { setExtra(id); onView('review') }} />}
  </>
}
