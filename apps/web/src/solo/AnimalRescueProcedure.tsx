import { useState } from 'react'
import { Dices } from 'lucide-react'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import { CheckDice } from './CheckDice'
import { houndTamingDifficulty, tamedBeastName, wolfTamingDifficulty } from './icemark-animal-companions'
import { LuckReroll } from './LuckReroll'
import type { RerollLuck } from './LuckReroll'
import type { Command, SoloState } from './engine'
import type { HeroLink } from './PlayArea'
import { canFight } from './opposition'

export function AnimalRescueProcedure({ state, heroes, send, reroll, hound = false }: {
  state: SoloState; heroes: HeroLink[]; send: (command: Command) => Promise<boolean>; reroll: RerollLuck; hound?: boolean
}) {
  const t = useT()
  const [pickedHero, setHero] = useState('')
  const [pickedPayer, setPayer] = useState('')
  const [busy, setBusy] = useState(false)
  const rescue = state.pending?.animalRescue
  const taming = hound || !!rescue?.strength
  const tamingDifficulty = hound ? houndTamingDifficulty : wolfTamingDifficulty
  const test = taming ? rescue?.taming : rescue?.freeing
  const roll = state.pending?.check
  const rollHero = heroes.find(hero => hero.id === test?.actor)
  const actors = heroes.flatMap(hero => {
    const score = taming ? hero.survival : hero.mightTest
    return canFight(hero) && score != null ? [{ ...hero, difficulty: taming ? tamingDifficulty(score) : score }] : []
  })
  const actor = actors.find(hero => hero.id === pickedHero) ?? actors[0]
  const payers = heroes.filter(hero => (hero.rations ?? 0) > 0)
  const payer = payers.find(hero => hero.id === pickedPayer) ?? payers.find(hero => hero.id === actor?.id) ?? payers[0]
  const act = async (command: Command) => {
    if (busy) return
    setBusy(true)
    try { await send(command) } finally { setBusy(false) }
  }
  if (hound && rescue?.handling) {
    const name = rescue.nameRoll && tamedBeastName(rescue.nameRoll)
    return <>
      <p>{t('O cão ganhou confiança e fica junto à companhia.', 'The hound trusts the company and stays close.')}</p>
      {name && <p role="status"><strong>{t(...name)}</strong> · T25 · {rescue.nameRoll?.join(' + ')}</p>}
      <div className="solo-actions">
        <button type="button" className="button solo-primary" disabled={busy}
          onClick={() => void act({ type: 'adoptHound', generated: name ? true : undefined })}>
          {name ? t('Adotar com esse nome', 'Adopt with this name') : t('Adotar o cão', 'Adopt the hound')}
        </button>
        {!name ? <button type="button" className="button" disabled={busy} onClick={() => {
          const faces = rollQuickDice([{ sides: 10, count: 2 }]).groups[0]!.dice.map(chain => chain[0]!)
          void act({ type: 'rollPool', faces })
        }}><Dices size={16} aria-hidden="true" />{t('Sortear nome · T25', 'Draw a name · T25')}</button>
          : <button type="button" className="button" disabled={busy}
            onClick={() => void act({ type: 'adoptHound' })}>{t('Adotar sem nome', 'Adopt without a name')}</button>}
      </div>
    </>
  }
  if (test) return <>
    <p>{taming ? t('A ração foi oferecida. Aproxime-se com calma.', 'The ration was offered. Approach calmly.')
      : t('Abra as mandíbulas da armadilha antes que o lobo consiga morder.', 'Pry open the jaws before the wolf can bite.')}</p>
    {!state.pending?.luckReroll && <CheckDice key={taming ? 'tame' : 'free'} kind="wildernessSkill" survival={taming} roll={roll}
      actors={[{ id: test.actor, name: rollHero?.name ?? test.actor, difficulty: test.difficulty }]}
      label={taming ? t('Rolar Sobrevivência', 'Roll Survival') : t('Rolar Força', 'Roll Might')}
      onRoll={check => send({ type: 'checkRoll', roll: check })} />}
    {roll && <LuckReroll state={state} heroes={heroes} reroll={reroll} />}
    {roll && !state.pending?.luckReroll && <button className="button solo-primary" type="button" disabled={busy}
      onClick={() => void act({ type: hound ? 'recordHoundCheck' : 'recordWolfCheck' })}>{t('Registrar teste', 'Record check')}</button>}
  </>
  return <>
    <p>{hound ? t('Um cão faminto se encolhe na neve. Se oferecer uma ração, você pode tentar ganhar a confiança dele com Sobrevivência, com dificuldade reduzida em 2.',
      'A hungry hound cowers in the snow. Offer a ration to try to earn its trust with a Survival Check at difficulty reduced by 2.')
      : taming ? t('Com a armadilha aberta, o lobo hesita. Você pode deixá-lo ir ou oferecer uma ração.',
      'With the trap open, the wolf hesitates. You can let it go or offer a ration.')
      : t('Um lobo está preso pelas mandíbulas de uma armadilha de caça. Libertá-lo exige um teste de Força.',
        'A wolf is caught in the jaws of a hunting trap. Freeing it requires a Might check.')}</p>
    {actors.length > 0 && <div className="solo-inline">
      <label className="field">{taming ? t('Quem oferece a ração?', 'Who offers the ration?') : t('Quem abre a armadilha?', 'Who opens the trap?')}
        <select value={actor?.id} onChange={event => setHero(event.currentTarget.value)}>
          {actors.map(hero => <option value={hero.id} key={hero.id}>{hero.name} · {hero.difficulty}</option>)}
        </select>
      </label>
      {taming && payer && <label className="field">{t('De qual ficha sai a ração?', 'Whose sheet supplies the ration?')}
        <select value={payer.id} onChange={event => setPayer(event.currentTarget.value)}>
          {payers.map(hero => <option value={hero.id} key={hero.id}>{hero.name} · {hero.rations} {t('na carga', 'carried')}</option>)}
        </select>
      </label>}
    </div>}
    {taming && !payer && <p className="quiet">{t('A companhia não tem rações na carga.', 'The company has no carried rations.')}</p>}
    <div className="solo-actions">
      {actor && (!taming || payer) && <button className="button solo-primary" type="button" disabled={busy}
        onClick={() => void act(taming ? { type: hound ? 'offerHoundRation' : 'offerWolfRation', actor: actor.id, difficulty: actor.difficulty, payer: payer!.id }
          : { type: 'beginWolfTrap', actor: actor.id, difficulty: actor.difficulty })}>
        {taming ? t('Oferecer 1 ração', 'Offer 1 ration') : t('Tentar libertar o lobo', 'Try to free the wolf')}
      </button>}
      <button className="button" type="button" disabled={busy} onClick={() => void act({ type: 'wildernessChoice' })}>
        {!hound && taming ? t('Deixar o lobo partir', 'Let the wolf go') : t('Seguir viagem', 'Continue traveling')}</button>
    </div>
  </>
}
