import { Dices } from 'lucide-react'
import { useState } from 'react'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import { CheckDice } from './CheckDice'
import { LuckReroll } from './LuckReroll'
import type { RerollLuck } from './LuckReroll'
import type { Command, SoloState } from './engine'
import { canHelpMireEscape, hungryMireSides, mireEscapeDifficulty } from './icemark-hungry-mire'
import { canFight } from './opposition'
import type { HeroLink } from './PlayArea'

export function HungryMireProcedure({ state, heroes, send, reroll }: {
  state: SoloState; heroes: HeroLink[]; send: (command: Command) => Promise<boolean>; reroll: RerollLuck
}) {
  const t = useT()
  const [picked, setPicked] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const mire = state.pending?.hungryMire
  const roll = state.pending?.check
  const able = state.party.flatMap(id => {
    const hero = heroes.find(candidate => candidate.id === id)
    return hero && canFight(hero) && hero.mightTest != null ? [hero] : []
  })
  const victim = able.find(hero => hero.id === mire?.victim)
  const helpers = able.filter(hero => hero.id !== mire?.victim && canHelpMireEscape(hero.mightTest))
  const selected = helpers.filter(hero => picked.includes(hero.id)).map(hero => hero.id)
  const act = async (command: Command) => {
    if (busy) return
    setBusy(true)
    try { await send(command) } finally { setBusy(false) }
  }
  if (!mire) {
    const sides = hungryMireSides(able)
    return <>
      <p>{t('O chão da floresta cede. Sob a lama, cipós espinhosos se torcem à espera de quem cair.',
        'The forest floor gives way. Thorny vines writhe below the mud, waiting for whoever falls in.')}</p>
      <button className="button solo-primary" type="button" disabled={busy || !able.length} onClick={() => {
        let face: number
        do {
          face = rollQuickDice([{ sides, count: 1 }]).groups[0]!.dice[0]![0]!
        } while (face > able.length)
        void act({ type: 'mireVictim', members: able.map(hero => hero.id), face })
      }}><Dices size={16} aria-hidden="true" />{t('Sortear quem cai', 'Draw who falls')} · d{sides}</button>
    </>
  }
  const victimName = heroes.find(hero => hero.id === mire.victim)?.name ?? mire.victim
  const difficulty = roll?.difficulty ?? (victim?.mightTest == null ? undefined : mireEscapeDifficulty(victim.mightTest, selected.length))
  return <>
    <p role="status"><strong>{victimName}</strong> {t('está preso no lamaçal.', 'is trapped in the mire.')}
      {' · d' + mire.sides + ' ' + mire.face}</p>
    {!roll && helpers.length > 0 && <fieldset className="solo-inline">
      <legend>{t('Quem ajuda? Cada ajudante reduz a dificuldade em 1.', 'Who helps? Each helper lowers the difficulty by 1.')}</legend>
      {helpers.map(hero => <label key={hero.id}>
        <input type="checkbox" checked={selected.includes(hero.id)} disabled={busy} onChange={event => {
          const checked = event.currentTarget.checked
          setPicked(ids => checked ? [...ids, hero.id] : ids.filter(id => id !== hero.id))
        }} />{hero.name}
      </label>)}
    </fieldset>}
    {difficulty === undefined && <p className="quiet">{t('Confira a ficha de quem está preso.', 'Check the trapped member’s sheet.')}</p>}
    {difficulty !== undefined && !state.pending?.luckReroll && <CheckDice key={mire.victim} kind="wildernessSkill" roll={roll}
      actors={[{ id: mire.victim, name: victimName, difficulty }]} label={t('Rolar Força', 'Roll Might')}
      onRoll={check => send({ type: 'mireAttempt', helpers: selected, roll: check })} />}
    {roll && <LuckReroll state={state} heroes={heroes} reroll={reroll} />}
    {roll && !state.pending?.luckReroll && <button className="button solo-primary" type="button" disabled={busy}
      onClick={() => void act({ type: 'recordMireCheck' })}>{t('Registrar tentativa', 'Record attempt')}</button>}
  </>
}
