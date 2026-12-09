import { Dices } from 'lucide-react'
import { useState } from 'react'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import { CheckDice } from './CheckDice'
import { checkPassed } from './checks'
import type { Command, SoloState } from './engine'
import { bloodTrailNeedsDie, feyCharmName } from './icemark-blood-trails'
import { towerBonusText } from './icemark-towers'
import { LuckReroll } from './LuckReroll'
import type { RerollLuck } from './LuckReroll'
import { canFight } from './opposition'
import type { HeroLink } from './PlayArea'

export function BloodTrailProcedure({ state, event, heroes, send, reroll }: {
  state: SoloState; event: number; heroes: HeroLink[]; send: (command: Command) => Promise<boolean>; reroll: RerollLuck
}) {
  const t = useT()
  const [picked, setPicked] = useState('')
  const [busy, setBusy] = useState(false)
  const pending = state.pending!
  const trail = pending.bloodTrail
  const hasPatient = event === 93 || !!trail
  const roll = pending.check
  const medics = heroes.flatMap(hero => canFight(hero) && hero.medicine != null
    ? [{ id: hero.id, name: hero.name, difficulty: hero.medicine }] : [])
  const donors = heroes.filter(hero => (hero.woundSupplies?.bandage ?? 0) > 0)
  const payer = donors.find(hero => hero.id === picked) ?? donors[0]
  const die = bloodTrailNeedsDie(event, trail)
  const act = async (command: Command) => {
    if (busy) return false
    setBusy(true)
    try { return await send(command) } finally { setBusy(false) }
  }
  if (die) return <>
    <p>{die === 'crows'
      ? t('O viajante sussurra um aviso sobre aves negras e morre.', 'The traveler whispers a warning about black birds and dies.')
      : t('O viajante agradece e oferece a bolsa de pratas antes de adormecer.', 'The traveler thanks you and offers a purse of silver before falling asleep.')}</p>
    <button className="button solo-primary" type="button" disabled={busy} onClick={() => {
      const face = rollQuickDice([{ sides: 6, count: 1 }]).groups[0]!.dice[0]![0]!
      void act({ type: 'bloodTrailDie', face })
    }}><Dices size={16} aria-hidden="true" />
      {die === 'crows' ? t('Ver o que se aproxima · d6', 'See what is approaching · d6')
        : t('Contar as pratas · d6', 'Count the silver · d6')}
    </button>
  </>
  return <>
    <p>{event === 93 ? t('Uma pessoa feérica ferida por flechas jaz à beira da estrada. Ainda respira.',
      'A Fey traveler wounded by arrows lies by the road, still breathing.')
      : !trail ? t('Gotas de sangue e pegadas recentes marcam a neve.', 'Drops of blood and fresh footprints mark the snow.')
      : event === 71 ? t('As pegadas levam a um viajante ferido por mordidas de lobo.', 'The tracks lead to a traveler wounded by wolf bites.')
        : t('As pegadas levam a um viajante gravemente ferido.', 'The tracks lead to a critically wounded traveler.')}</p>
    {hasPatient && !roll && payer && medics.length > 0 && <label className="field">{t('De qual ficha sai a bandagem?', 'Whose sheet supplies the bandage?')}
      <select value={payer.id} disabled={busy} onChange={event => setPicked(event.currentTarget.value)}>
        {donors.map(donor => <option key={donor.id} value={donor.id}>{donor.name}</option>)}
      </select>
    </label>}
    {hasPatient && !pending.luckReroll && (roll || payer && medics.length > 0) && <CheckDice kind="wildernessSkill" actors={medics}
      roll={roll} favorSource={towerBonusText(state, 'healer')} label={t('Usar 1 bandagem e rolar Medicina', 'Use 1 bandage and roll Medicine')}
      onRoll={check => payer ? act({ type: 'bloodTrailMedicine', roll: check, payer: payer.id }) : Promise.resolve(false)} />}
    {roll && <LuckReroll state={state} heroes={heroes} reroll={reroll} />}
    {hasPatient && !roll && (!payer || !medics.length) && <p className="quiet">{!payer
      ? t('O socorro exige uma bandagem na carga da companhia.', 'First aid requires a bandage in the company’s carried gear.')
      : t('O socorro exige um integrante capaz de testar Medicina.', 'First aid requires a member who can make a Medicine check.')}</p>}
    <div className="solo-actions">
      {!hasPatient && <button className="button solo-primary" type="button" disabled={busy} onClick={() => void act({ type: 'followBloodTrail' })}>
        {t('Seguir os rastros de sangue', 'Follow the blood trail')}
      </button>}
      {!roll && <button className="button" type="button" disabled={busy} onClick={() => void act({ type: 'wildernessChoice' })}>
        {t('Seguir viagem', 'Continue traveling')}
      </button>}
      {roll && !pending.luckReroll && <button className="button solo-primary" type="button" disabled={busy}
        onClick={() => void act({ type: 'recordBloodTrail' })}>{event === 58 && checkPassed(roll)
          ? t('Registrar socorro e receber 10 pratas', 'Record aid and collect 10 silver')
          : event === 93 && checkPassed(roll) ? t('Receber', 'Receive') + ' ' + t(feyCharmName[0], feyCharmName[1])
            : t('Registrar tratamento', 'Record treatment')}</button>}
    </div>
  </>
}
