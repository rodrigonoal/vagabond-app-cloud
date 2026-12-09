import { Dices } from 'lucide-react'
import { useState } from 'react'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import { CheckDice } from './CheckDice'
import { PhysicalDungeonDice } from './DungeonPassages'
import { miningDice, miningOutcome } from './engine'
import type { Command, SoloState } from './engine'
import { LuckReroll } from './LuckReroll'
import type { RerollLuck } from './LuckReroll'
import { miningDamage, miningDifficulty, miningOre, miningSaveKind, miningTrouble } from './mining'
import { canFight } from './opposition'
import type { HeroLink } from './PlayArea'
import { dustAt } from './woodcutting'

export function MiningProcedure({ state, heroes, headingId, send, reroll, inspect }: {
  state: SoloState; heroes: HeroLink[]; headingId: string; send: (command: Command) => Promise<boolean>
  reroll: RerollLuck; inspect: (id: string) => void
}) {
  const t = useT()
  const p = state.pending!
  const { check, face, faces, mining } = p
  const [picked, setPicked] = useState('')
  const [selectedHelpers, setHelpers] = useState<string[]>([])
  const [dustChoice, setDust] = useState(0)
  const [survive, setSurvive] = useState(false)
  const [busy, setBusy] = useState(false)
  const miners = heroes.filter(hero => state.party.includes(hero.id) && hero.pickaxe && hero.survival != null && canFight(hero))
  const lead = miners.find(hero => hero.id === picked) ?? miners[0]
  const helpers = miners.filter(hero => hero.id !== lead?.id && hero.survivalTrained)
  const assisting = helpers.filter(hero => selectedHelpers.includes(hero.id)).map(hero => hero.id)
  const actor = heroes.find(hero => hero.id === check?.actor)
  const kind = miningSaveKind(face)
  const difficulty = kind && actor?.saves?.[kind === 'miningWill' ? 'will' : 'reflex']
  const ore = faces && miningOre(faces)
  const dust = ore ? dustAt(faces) : []
  const incident = miningTrouble(face)
  const dice = miningDice(state)
  const extra = mining?.extra
  const outcome = miningOutcome(state)
  const harm = Math.max(0, (outcome?.damage ?? 0) - (actor?.armor ?? 0))
  const plotArmor = actor?.hp && harm >= actor.hp && (actor.luck ?? 0) > 1
  const labels = {
    ore: t('Rolar tipo de minério', 'Roll ore type'),
    quantity: t('Rolar quantidade', 'Roll quantity'),
    trouble: t('Rolar incidente', 'Roll mining trouble'),
    ambush: t('Verificar emboscada', 'Check for an ambush'),
    damage: t('Revelar dano', 'Reveal damage'),
  }
  const sendRoll = async (rolled: number[]) => {
    if (busy) return
    setBusy(true)
    try { await send(rolled.length === 1 ? { type: 'roll', face: rolled[0]! } : { type: 'rollPool', faces: rolled }) }
    finally { setBusy(false) }
  }
  const finish = async (leaveFind = false) => {
    if (busy) return
    setBusy(true)
    try {
      await send(mining?.review ? { type: 'confirm' } : { type: 'miningReview', key: 'mining-' + crypto.randomUUID(),
        dust: dust.length && !leaveFind ? dustChoice : undefined, survive: survive && plotArmor ? true : undefined,
        leaveFind: leaveFind ? true : undefined })
    } finally { setBusy(false) }
  }
  const exposedDamage = (face === 4 || face === 6 || face === 8) && extra !== undefined ? miningDamage(face, extra) : undefined
  const expression = dice && (dice.kind === 'ore' ? 'd100' : 'd' + dice.sides)

  return <section className="solo-procedure" aria-labelledby={headingId}>
    <h2 id={headingId} tabIndex={-1}>{t('Minerar', 'Mine')}</h2>
    <p>{t('Uma Jornada · 6 h', 'One Shift · 6 h')}{p.gatheringBonus && (' · ' + t('Veios ricos · rendimento dobrado', 'Rich veins · double yield'))}</p>
    {!check && <>
      {lead ? <>
        {miners.length > 1 && <label className="field">{t('Quem conduz a escavação?', 'Who leads the mining?')}
          <select value={lead.id} onChange={event => { setPicked(event.currentTarget.value); setHelpers([]) }}>
            {miners.map(hero => <option value={hero.id} key={hero.id}>{hero.name}</option>)}
          </select>
        </label>}
        {!!helpers.length && <fieldset className="solo-inline">
          <legend>{t('Cada ajudante treinado com picareta reduz a dificuldade em 3.', 'Each trained helper with a pickaxe lowers the difficulty by 3.')}</legend>
          {helpers.map(hero => <label key={hero.id}>
            <input type="checkbox" checked={selectedHelpers.includes(hero.id)} onChange={event => {
              const checked = event.currentTarget.checked
              setHelpers(ids => checked ? [...ids, hero.id] : ids.filter(id => id !== hero.id))
            }} /> {hero.name}
          </label>)}
        </fieldset>}
        <CheckDice key={lead.id} kind="mining" actors={[{ id: lead.id, name: lead.name, difficulty: miningDifficulty(lead.survival!, assisting.length) }]}
          label={t('Rolar Sobrevivência', 'Roll Survival')} physical
          onRoll={roll => send({ type: 'miningCheck', roll, assistants: assisting })} />
      </> : <p>{t('Alguém apto a testar Sobrevivência precisa levar uma picareta na carga.', 'An eligible miner needs to carry a pickaxe.')}</p>}
      <button className="text-button solo-cancel" type="button" onClick={() => void send({ type: 'cancel' })}>{t('Voltar às ações', 'Back to actions')}</button>
    </>}
    {check && <>
      <CheckDice kind="mining" roll={check} actors={actor ? [{ id: actor.id, name: actor.name, difficulty: check.difficulty! }] : []} onRoll={async () => false} />
      {!incident && <LuckReroll state={state} heroes={heroes} reroll={reroll} />}
      {incident && <div className="solo-consequence">
        <strong>{t(incident.title[0], incident.title[1])} · d10 {face}</strong><p>{t(incident.detail[0], incident.detail[1])}</p>
        {incident.kind === 'ambush' && extra !== undefined && <p>{t('A companhia não foi atacada.', 'The company was not attacked.')}</p>}
      </div>}
      {ore && <p role="status">{t(ore[2][0], ore[2][1])}</p>}
      {exposedDamage !== undefined && <p role="status">{t('Dano rolado', 'Damage rolled')} · {exposedDamage}</p>}
      {dice && <div className="solo-actions">
        <button className="button solo-primary" type="button" disabled={busy} onClick={() => {
          const sides = dice.sides
          const rolled = sides === 3 ? [Math.floor(Math.random() * 3) + 1]
            : rollQuickDice([{ sides, count: dice.count }]).groups[0]!.dice.map(chain => chain[0]!)
          void sendRoll(rolled)
        }}><Dices size={16} aria-hidden="true" />{labels[dice.kind]} · {expression}</button>
        <PhysicalDungeonDice count={dice.count} sides={dice.sides} busy={busy} expression={expression!} record={async rolled => { await sendRoll(rolled) }} />
      </div>}
      {!dice && kind && actor && difficulty != null && <CheckDice key={kind} kind={kind} actors={[{ id: actor.id, name: actor.name, difficulty }]}
        roll={mining?.save} label={kind === 'miningWill' ? t('Rolar Vontade', 'Roll Will') : t('Rolar Reflexos', 'Roll Reflex')}
        physical onRoll={roll => send({ type: 'checkRoll', roll })} />}
      {mining?.save && <LuckReroll state={state} heroes={heroes} reroll={reroll} actor={mining.save.actor} />}
      {outcome && <div className="solo-actions">
        {!!outcome.quantity && <p>{outcome.quantity} {t('unidades de minério', 'units of ore')}</p>}
        {dust.length > 0 && <label className="field">{t('Pó de Runa', 'Rune Dust')}
          <select value={mining?.review?.dust ?? dustChoice} disabled={busy || !!mining?.review} onChange={event => setDust(Number(event.currentTarget.value))}>
            {dust.map((kind, index) => <option value={index} key={kind[1]}>{t(...kind)}</option>)}
          </select>
        </label>}
        {harm > 0 && <p>{harm} {t('de dano após Armadura', 'damage after Armor')}</p>}
        {!!plotArmor && <label className="solo-check-label">
          <input type="checkbox" checked={mining?.review ? !!mining.review.survive : survive} disabled={busy || !!mining?.review}
            onChange={event => setSurvive(event.currentTarget.checked)} />
          {t('Gastar 1 Sorte em Armadura de Enredo', 'Spend 1 Luck on Plot Armor')}
        </label>}
        <button type="button" className="button solo-primary" disabled={busy} onClick={() => void finish()}>
          {mining?.review ? t('Concluir registro', 'Finish recording') : t('Concluir mineração', 'Finish mining')}
        </button>
        {ore && !mining?.review && <button type="button" className="button" disabled={busy} onClick={() => void finish(true)}>
          {t('Deixar o achado na mina', 'Leave the find in the mine')}
        </button>}
        {actor && <button type="button" className="button" onClick={() => inspect(actor.id)}>{t('Consultar ficha', 'Open sheet')}</button>}
      </div>}
    </>}
  </section>
}
