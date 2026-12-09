import { Dices } from 'lucide-react'
import { useState } from 'react'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import { CheckDice } from './CheckDice'
import { PhysicalDungeonDice } from './DungeonPassages'
import { hazardActors } from './HazardProcedure'
import { LuckReroll } from './LuckReroll'
import type { RerollLuck } from './LuckReroll'
import { checkPassed } from './checks'
import { preview } from './engine'
import type { Command, SoloState } from './engine'
import { dungeonTrap } from './icemark-traps'
import type { HeroLink } from './PlayArea'

export function DungeonTrapProcedure({ state, heroes, headingId, send, rerollLuck }: {
  state: SoloState; heroes: HeroLink[]; headingId: string; send: (command: Command) => Promise<boolean>; rerollLuck: RerollLuck
}) {
  const t = useT()
  const pending = state.pending!
  const check = pending.check
  const failed = check && !checkPassed(check)
  const trap = dungeonTrap(pending.survey?.trap)
  const [busy, setBusy] = useState(false)
  const canIdentify = failed && !trap && !pending.luckReroll
  const disarmers = heroes.flatMap(hero => state.party.includes(hero.id) && hero.finesse != null
    && (hero.id === check?.actor || (hero.hp ?? 0) > 0
      && !hero.conditionIds?.some(condition => ['incapacitated', 'unconscious', 'paralyzed'].includes(condition)))
    ? [{ id: hero.id, name: hero.name, difficulty: hero.finesse }] : [])
  const exposed = canIdentify ? hazardActors(state, heroes, false) : undefined
  const ready = !pending.luckReroll && preview(state)
  const commit = async (command: Command) => {
    if (busy) return
    setBusy(true)
    try { await send(command) } finally { setBusy(false) }
  }
  const reveal = async (face: number) => {
    if (!exposed?.some(actor => actor.hero === check?.actor)) return
    const result = dungeonTrap(face)!
    const targets = result.target === 'company' || result.effect === 'alarm' ? exposed : result.target === 'disarmer'
      ? exposed.filter(actor => actor.hero === check?.actor) : []
    const actors = targets.map(actor => {
      const hero = heroes.find(candidate => candidate.id === actor.hero)
      return { ...actor, autoFail: result.target && !result.save || actor.autoFail ? true as const : undefined,
        favor: result.effect === 'poison' && hero?.poisonSaveFavor ? true as const : actor.favor }
    })
    await commit({ type: 'dungeonTrap', face, actors })
  }

  return <div className="solo-procedure">
    <h2 id={headingId} tabIndex={-1}>{trap ? t(...trap.name) : t('Desarmar a armadilha', 'Disarm the trap')}</h2>
    {!trap && <p>{t('Um clique revelou uma armadilha. Escolha quem tenta desarmá-la com Acuidade. Uma falha aciona a T48 e avança a Tensão.',
      'A click revealed a trap. Choose someone to disarm it with Finesse. Failure triggers T48 and increases Tension.')}</p>}
    {(disarmers.length > 0 || check) && <CheckDice kind="disarm" actors={disarmers} roll={check}
      label={t('Rolar Acuidade', 'Roll Finesse')} physical onRoll={roll => send({ type: 'checkRoll', roll })} />}
    {!disarmers.length && !check && <p>{t('Vincule uma ficha apta a testar Acuidade.', 'Link a character who can make a Finesse Check.')}</p>}
    <LuckReroll state={state} heroes={heroes} reroll={rerollLuck} />
    {canIdentify && (exposed?.some(actor => actor.hero === check?.actor)
      ? <div className="solo-review">
        <button className="button solo-primary" type="button" disabled={busy}
          onClick={() => void reveal(rollQuickDice([{ sides: 10, count: 1 }]).groups[0]!.dice[0]![0]!)}>
          <Dices size={16} aria-hidden="true" />{t('Rolar armadilha · T48 · d10', 'Roll trap · T48 · d10')}</button>
        <PhysicalDungeonDice count={1} sides={10} expression="d10" busy={busy} record={faces => reveal(faces[0]!)} />
      </div> : <p>{t('Confira as fichas vinculadas antes de resolver a armadilha.', 'Check the linked sheets before resolving the trap.')}</p>)}
    {ready && <div className="solo-review">
      {trap && <p>T48 · {pending.survey?.trap}</p>}
      {ready.detail && <p>{t(...ready.detail)}</p>}
      {ready.reminder && <p>{t(...ready.reminder)}</p>}
      {check?.d20 === 20 && <p>+1 {t('Sorte', 'Luck')}</p>}
      <button className="button solo-primary" type="button" disabled={busy}
        onClick={() => void commit({ type: 'confirm' })}>{t('Confirmar entrada', 'Confirm entry')}</button>
    </div>}
  </div>
}
