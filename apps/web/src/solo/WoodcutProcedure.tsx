import { useState } from 'react'
import { Axe, Dices } from 'lucide-react'
import { coin } from '@vagabond/domain/choices'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import { CheckDice } from './CheckDice'
import { checkPassed, checkTotal } from './checks'
import { nextWoodSave, woodCanReview, woodDice, woodGathered } from './engine'
import type { Command, SoloState } from './engine'
import { rollPercentile } from './icemark-missions'
import { LuckReroll } from './LuckReroll'
import type { RerollLuck } from './LuckReroll'
import { canFight } from './opposition'
import type { HeroLink } from './PlayArea'
import { dustAt, lumberAxe, lumberAxePrice, woodAt, woodTrouble } from './woodcutting'

import { sickleName, sicklePrice } from './foraging'

type Send = (command: Command) => Promise<boolean>

export function GatheringToolShop({ heroes, buy, tool }: {
  heroes: HeroLink[]; buy: (hero: string, tool: 'woodAxe' | 'forageSickle') => Promise<boolean>; tool: 'woodAxe' | 'forageSickle'
}) {
  const t = useT()
  const [opened, setOpened] = useState(false)
  const [recipient, setRecipient] = useState('')
  const [busy, setBusy] = useState(false)
  const axe = tool === 'woodAxe'
  const price = axe ? lumberAxePrice : sicklePrice
  const buyers = heroes.filter(hero => (hero.hp ?? 0) > 0 && (hero.currency ?? 0) >= price * coin.silver)
  const buyer = buyers.find(hero => hero.id === recipient) ?? buyers[0]
  if (!opened) return <button type="button" className="button" onClick={() => setOpened(true)}>
    <Axe size={15} aria-hidden="true" />{axe ? t('Comprar machado de lenhador', 'Buy a Lumber Axe') : t('Comprar foice de coleta', 'Buy a Foraging Sickle')}
  </button>
  return <form className="solo-inline" onSubmit={async event => {
    event.preventDefault()
    if (!buyer || busy) return
    setBusy(true)
    try { if (await buy(buyer.id, tool)) setOpened(false) } finally { setBusy(false) }
  }}>
    <strong>{t(...(axe ? lumberAxe : sickleName))} · {price} {t('pratas', 'silver')}</strong>
    {!buyer ? <p className="quiet">{t('Um integrante precisa ter o valor da compra na ficha.', 'A company member needs enough money on their sheet.')}</p>
      : <label className="field">{t('Quem compra?', 'Who buys it?')}
        <select value={buyer.id} onChange={event => setRecipient(event.currentTarget.value)}>
          {buyers.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
        </select>
      </label>}
    <div className="solo-actions">
      <button className="button solo-primary" disabled={busy || !buyer}>{t('Confirmar compra', 'Confirm purchase')}</button>
      <button type="button" className="text-button solo-cancel" onClick={() => setOpened(false)}>{t('Cancelar', 'Cancel')}</button>
    </div>
  </form>
}

export function WoodcutProcedure({ state, heroes, headingId, send, reroll }: {
  state: SoloState; heroes: HeroLink[]; headingId: string; send: Send; reroll: RerollLuck
}) {
  const t = useT()
  const p = state.pending!
  const { check, face, faces, wood } = p
  const cutters = heroes.filter(hero => state.party.includes(hero.id) && canFight(hero) && hero.lumberAxe && hero.survival != null)
    .sort((a, b) => a.survival! - b.survival!)
  const assistants = cutters.filter(hero => hero.survivalTrained)
  const [lead, setLead] = useState('')
  const [help, setHelp] = useState<string[]>([])
  const [dustChoice, setDustChoice] = useState(0)
  const [busy, setBusy] = useState(false)
  const leader = cutters.find(hero => hero.id === lead) ?? cutters[0]
  const aid = assistants.filter(hero => hero.id !== leader?.id && help.includes(hero.id))
  const actor = heroes.find(hero => hero.id === check?.actor)
  const trouble = face === undefined ? undefined : woodTrouble[face - 1]
  const dice = woodDice(state)
  const savior = heroes.find(hero => hero.id === nextWoodSave(state))
  const difficulty = savior?.saves?.[face === 4 ? 'will' : 'reflex']
  const dust = dustAt(faces)
  const quantity = woodGathered(state)
  const labels = {
    type: t('Rolar tipo de madeira · d100', 'Roll wood type · d100'),
    yield: t('Rolar quantidade · d6', 'Roll quantity · d6'),
    trouble: t('Rolar incidente · d6', 'Roll woodcutting trouble · d6'),
    damage: t('Rolar dano · d6', 'Roll damage · d6'),
  }
  const record = async (command: Command) => {
    if (busy) return
    setBusy(true)
    try { await send(command) } finally { setBusy(false) }
  }
  return <section className="solo-procedure" aria-labelledby={headingId}>
    <h2 id={headingId} tabIndex={-1}>{t('Cortar madeira', 'Cut wood')}</h2>
    {state.pending?.gatheringBonus && <p>{t('Floresta rica em madeira · rendimento dobrado', 'Timber-Rich Forest · double yield')}</p>}
    <p>{t('Uma Jornada · 6 h', 'One Shift · 6 h')}</p>
    {!check && leader && <>
      {cutters.length > 1 && <label className="field">{t('Quem conduz o corte?', 'Who leads the cutting?')}
        <select value={leader.id} onChange={event => setLead(event.currentTarget.value)}>
          {cutters.map(hero => <option value={hero.id} key={hero.id}>{hero.name}</option>)}
        </select>
      </label>}
      {assistants.some(hero => hero.id !== leader.id) && <fieldset className="solo-inline">
        <legend>{t('Assistência · concede Vantagem e expõe ao incidente', 'Assistance · grants Favor and exposes helpers to trouble')}</legend>
        {assistants.filter(hero => hero.id !== leader.id).map(hero => <label key={hero.id}>
          <input type="checkbox" checked={aid.includes(hero)} onChange={event => {
            const checked = event.currentTarget.checked
            setHelp(previous => checked ? [...previous, hero.id] : previous.filter(id => id !== hero.id))
          }} /> {hero.name}
        </label>)}
      </fieldset>}
      <CheckDice key={leader.id + (aid.length > 0)} kind="woodcutting" initialMode={aid.length ? 'favor' : 'normal'}
        actors={[{ id: leader.id, name: leader.name, difficulty: leader.survival! }]} label={t('Rolar Sobrevivência', 'Roll Survival')}
        onRoll={roll => send({ type: 'woodCheck', roll, assistants: aid.map(hero => hero.id) })} />
    </>}
    {!check && !leader && <p>{t('Para cortar, leve um machado de lenhador na carga de alguém apto a testar Sobrevivência.',
      'Carry a Lumber Axe on a company member who can make a Survival Check.')}</p>}
    {!check && <button className="text-button solo-cancel" onClick={() => void send({ type: 'cancel' })} type="button">{t('Voltar às opções', 'Back to options')}</button>}
    {check && !p.luckReroll && <CheckDice kind="woodcutting" roll={check}
      actors={actor ? [{ id: actor.id, name: actor.name, difficulty: check.difficulty! }] : []} onRoll={async () => false} />}
    {(!p.luckReroll || !p.luckReroll.actor) && <LuckReroll state={state} heroes={heroes} reroll={reroll} />}
    {faces && <div className="solo-consequence" role="status">
      <strong>{t(...woodAt(faces))}</strong> · {t('d100', 'd100')} {rollPercentile(faces)}
      {quantity > 0 && <p>{quantity} {t('peças na carga ao concluir', 'pieces added to the load on completion')}</p>}
      {dust.length === 1 && <p>{t('Pó de Runa', 'Rune Dust')} · {t(...dust[0]!)}</p>}
      {dust.length > 1 && <label className="field">{t('Escolha o Pó de Runa', 'Choose the Rune Dust')}
        <select value={wood?.dust ?? dustChoice} disabled={!!wood?.key} onChange={event => setDustChoice(Number(event.currentTarget.value))}>
          {dust.map((name, index) => <option key={name[0]} value={index}>{t(...name)}</option>)}
        </select>
      </label>}
    </div>}
    {trouble && <div className="solo-consequence">
      <strong>{t(...trouble.label)} · d6 {face}</strong><p>{t(...trouble.guide)}</p>
      {wood?.damage && <p>{t('Dano antes da Armadura', 'Damage before Armor')} · {Math.max(1, wood.damage - 2)}</p>}
      {wood?.saves?.map(roll => <div key={roll.actor}>
        <p>{heroes.find(hero => hero.id === roll.actor)?.name} · {checkTotal(roll)} · {checkPassed(roll) ? t('Êxito', 'Success') : t('Fracasso', 'Failure')}</p>
        {(!p.luckReroll || p.luckReroll.actor === roll.actor) && <LuckReroll state={state} heroes={heroes} actor={roll.actor} reroll={reroll} />}
      </div>)}
    </div>}
    {savior && difficulty != null && !p.luckReroll && <CheckDice key={savior.id} kind="woodTrouble"
      actors={[{ id: savior.id, name: savior.name, difficulty }]} label={face === 4 ? t('Rolar Vontade', 'Roll Will') : t('Rolar Reflexo', 'Roll Reflex')}
      onRoll={roll => send({ type: 'woodSave', roll })} />}
    {dice && <button className="button solo-primary" disabled={busy} type="button" onClick={() => {
      const rolled = rollQuickDice([{ sides: dice.sides, count: dice.count }]).groups[0]!.dice.map(chain => chain[0]!)
      void record(dice.count === 1 ? { type: 'roll', face: rolled[0]! } : { type: 'rollPool', faces: rolled })
    }}><Dices size={16} aria-hidden="true" />{labels[dice.kind]}</button>}
    {(woodCanReview(state) || wood?.key) && <button className="button solo-primary" disabled={busy} type="button"
      onClick={() => void record(wood?.key ? { type: 'confirm' } : { type: 'woodReview', key: 'wood-' + crypto.randomUUID(), dust: dustChoice })}>
      {t('Concluir corte', 'Finish woodcutting')}
    </button>}
  </section>
}
