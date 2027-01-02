import { Toast } from '../sheet/Toast'
import Button from '@mui/material/Button'
import { useState } from 'react'
import { deriveCharacter } from '@vagabond/domain/character'
import { money } from '@vagabond/domain/choices'
import { itemById, purchasePrice } from '@vagabond/domain/gear'
import { currentResources, planSheetRecovery } from '@vagabond/domain/sheet-tracking'
import { PlayDialog } from '../sheet/PlayDialog'
import { displayName, useLanguage, useT } from '../sheet/language'
import type { PartySave } from './party-save'
import { spendCarriedRation } from './nourishment'
import { advanceTownTime, leagueDate } from './town-time'

const mealId = 'horrible-meal'
const lodgingId = 'horrible-lodging'
const meal = itemById.get(mealId)
const lodging = itemById.get(lodgingId)
const mealPrice = purchasePrice({ id: mealId, quantity: 1 })
const lodgingPrice = purchasePrice({ id: lodgingId, quantity: 1 })

export function TownRest({ party, close, save, camp = false }: {
  party: PartySave; close: () => void; save: (party: PartySave) => boolean; camp?: boolean
}) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const [saveError, setSaveError] = useState(false)
  const [water, setWater] = useState(false)
  const title = camp ? t('Descansar na estrada', 'Rest on the road') : t('Descansar em Llerirell', 'Rest in Llerirell')
  if (!meal || !lodging || mealPrice === null || lodgingPrice === null) return <PlayDialog title={title} open onClose={close}>
    <p role="alert">{t('A refeição ou a estadia está indisponível.', 'The meal or lodging is unavailable.')}</p>
  </PlayDialog>
  const { day } = leagueDate(party.elapsedShifts)
  const end = leagueDate(party.elapsedShifts + 1)
  const plans = party.heroes.map((hero) => {
    const sheet = deriveCharacter(hero.choices)
    const before = currentResources(sheet, hero.choices.tracking)
    const consumed = camp && spendCarriedRation(hero.choices, sheet)
    const choices = { ...hero.choices, ...consumed }
    const awaitingDawn = hero.dungeonDeathDawn !== undefined
    const canRest = !hero.fallen && before.fatigue < 5
    const cost = camp || awaitingDawn ? 0 : mealPrice + (hero.lodgingDay === day ? 0 : lodgingPrice)
    const next = canRest && (camp ? !!consumed : cost <= before.currency)
      ? { ...hero, lodgingDay: camp ? hero.lodgingDay : day, travelShifts: 0,
        choices: { ...choices, tracking: { ...choices.tracking, currency: before.currency - cost } } }
      : undefined
    return { hero, before, awaitingDawn, canRest, cost, next }
  })
  const nextHeroes = plans.flatMap(({ hero, next, awaitingDawn }) => next ? [next] : awaitingDawn ? [hero] : [])
  const elapsed = plans.some(({ next }) => next) && nextHeroes.length === party.heroes.length
    ? advanceTownTime({ ...party, heroes: nextHeroes }, 1) : undefined
  const nextParty = elapsed && { ...elapsed, heroes: elapsed.heroes.map((hero) => {
    if (hero.fallen || !plans.some(({ next }) => next?.id === hero.id)) return hero
    const sheet = deriveCharacter(hero.choices)
    const tracking = planSheetRecovery(sheet, hero.choices.tracking, 'rest')
    return tracking ? { ...hero, choices: { ...hero.choices, tracking } } : hero
  }) }
  const total = plans.reduce((sum, { cost }) => sum + cost, 0)

  return <PlayDialog title={title} open wide onClose={close} footer={<>
    <Button onClick={close}>{t('Cancelar', 'Cancel')}</Button>
    <Button variant="contained" disabled={!nextParty || camp && !water} onClick={() => {
      if (!nextParty || camp && !water) return
      if (save(nextParty)) close()
      else setSaveError(true)
    }}>{camp ? t('Consumir rações e descansar', 'Consume rations and rest') : t('Pagar e descansar', 'Pay and rest')}</Button>
  </>}>
    {camp ? <>
      <p>{t('Cada herói consome uma ração antes de Descansar por uma Jornada.', 'Each Hero consumes one ration before Resting for one Shift.')}</p>
      <label className="check-field"><input type="checkbox" checked={water} onChange={(event) => setWater(event.target.checked)} />
        {t('O grupo tem água para beber.', 'The party has water to drink.')}</label>
    </> : <>
      <p>{t('O grupo faz uma refeição e Descansa por uma Jornada. A estadia é cobrada uma vez por dia.',
        'The party eats a meal and Rests for one Shift. Lodging is charged once per day.')}</p>
      <p className="quiet">{displayName(language, meal)} · {money(mealPrice, english)}{' · '}
        {displayName(language, lodging)} · {money(lodgingPrice, english)}</p>
    </>}
    {party.heroes.some(({ sickness, fallen }) => sickness && !fallen) && <p className="warning">
      {t('O dano por enjoo é resolvido antes da recuperação do Descanso.', 'Sickness damage is resolved before Rest restores resources.')}</p>}
    <ul className="league-rest-list">
      {plans.map(({ hero, before, awaitingDawn, canRest, cost, next }) => {
        const rested = nextParty?.heroes.find(({ id }) => id === hero.id)
        const after = rested && currentResources(deriveCharacter(rested.choices), rested.choices.tracking)
        const dice = hero.choices.tracking?.counters?.study ?? 0
        const remaining = rested?.choices.tracking?.counters?.study ?? 0
        const hit = nextParty?.lastSickness?.hits.find(({ hero: id }) => id === hero.id)
        return <li key={hero.id}>
          <strong>{hero.choices.name.trim() || t('Herói sem nome', 'Unnamed Hero')} · {awaitingDawn
            ? t('Ressurreição em Llerirell', 'Resurrection in Llerirell') : camp ? t('1 ração', '1 ration') : money(cost, english)}</strong>
          {hit && <p className="warning">{t(`Enjoado · ${hit.damage} PV perdidos`, `Sickened · ${hit.damage} HP lost`)}
            {hit.fallen && t(' · Morreu durante o descanso.', ' · Died while resting.')}</p>}
          {after && <dl className="reference-facts league-hero-resources">
            {before.currency !== after.currency && <div><dt>{t('Saldo', 'Balance')}</dt>
              <dd>{money(before.currency, english)} → {money(after.currency, english)}</dd></div>}
            {dice !== remaining && <div><dt>{t('Dados de Estudo', 'Studied Dice')}</dt><dd>{dice} → {remaining}</dd></div>}
            {before.hp !== after.hp && <div><dt>{t('PV', 'HP')}</dt><dd>{before.hp} → {after.hp}</dd></div>}
            {before.mana !== after.mana && <div><dt>Mana</dt><dd>{before.mana} → {after.mana}</dd></div>}
            {before.luck !== after.luck && <div><dt>{t('Sorte', 'Luck')}</dt><dd>{before.luck} → {after.luck}</dd></div>}
            {before.fatigue !== after.fatigue && <div><dt>{t('Fadiga', 'Fatigue')}</dt><dd>{before.fatigue} → {after.fatigue}</dd></div>}
          </dl>}
          {rested && !rested.fallen && !!hero.choices.tracking?.counters?.['esoteric-recall'] && !rested.choices.tracking?.counters?.['esoteric-recall'] &&
            <p>{t('Repertório flexível · próxima troca sem Fadiga', 'Esoteric Recall · next swap costs no Fatigue')}</p>}
          {rested && !!hero.choices.tracking?.temporarySpells?.length && !rested.choices.tracking?.temporarySpells?.length &&
            <p>{t('Terminam os feitiços estudados nesta Jornada.', 'Spells studied for this Shift expire.')}</p>}
          {!next && !awaitingDawn && <p className="warning">{canRest ? camp ? t('Sem rações na carga.', 'No carried rations.') : t('Saldo insuficiente.', 'Insufficient funds.')
            : t('Este herói não pode Descansar.', 'This Hero cannot Rest.')}</p>}
        </li>
      })}
    </ul>
    <p>{!camp && t(`Total do grupo: ${money(total, english)}. `, `Party total: ${money(total, english)}. `)}
      {t(`Término no dia ${end.day}, Jornada ${end.shift}.`, `Ends on Day ${end.day}, Shift ${end.shift}.`)}</p>
    {saveError && <Toast severity="error" onDismiss={() => setSaveError(false)}>{t('O Descanso não foi salvo.', 'The Rest was not saved.')}</Toast>}
  </PlayDialog>
}
