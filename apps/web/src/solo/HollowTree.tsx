import { Dices } from 'lucide-react'
import { useRef, useState } from 'react'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import type { Command, SoloState } from './engine'
import { canFight } from './opposition'
import type { HeroLink } from './PlayArea'

export function HollowTree({ state, heroes, send }: {
  state: SoloState; heroes: HeroLink[]; send: (command: Command) => Promise<boolean>
}) {
  const t = useT()
  const [selected, setSelected] = useState('')
  const [busy, setBusy] = useState(false)
  const saving = useRef(false)
  const members = heroes.filter(canFight)
  const recipient = members.find(hero => hero.id === selected) ?? members[0]
  const tree = state.pending?.hollowTree
  const sting = tree?.face === 6
  const silver = tree?.silver
  const roll = !!tree && !sting && silver === undefined
  const act = async (command: Command) => {
    if (saving.current) return
    saving.current = true
    setBusy(true)
    try { await send(command) } finally { saving.current = false; setBusy(false) }
  }
  return <>
    <p>{t('Uma abertura no tronco oco tem espaço para uma mão. É escuro demais para ver o que há dentro.',
      'An opening in the hollow trunk is just wide enough for a hand. It is too dark to see inside.')}</p>
    {tree?.face !== undefined && <div className="solo-review">
      <small>{t('Busca', 'Search')} · d6 → {tree.face}</small>
      <p>{sting ? t('Um escorpião ferroa quem pôs a mão no tronco. A vítima fica Enjoada por veneno.',
        'A scorpion stings whoever reached into the trunk. The poison leaves the victim Sickened.')
        : silver === undefined ? t('Você encontra uma caixa com moedas de prata.', 'You find a box of silver coins.')
        : t(silver + (silver === 1 ? ' prata na caixa.' : ' pratas na caixa.'), silver + ' silver in the box.')}</p>
    </div>}
    {(sting || silver !== undefined) && <label className="field">
      {sting ? t('Quem pôs a mão no tronco?', 'Who reached into the trunk?') : t('Quem recolhe as moedas?', 'Who collects the coins?')}
      <select value={recipient?.id ?? ''} disabled={busy || !recipient} onChange={event => setSelected(event.currentTarget.value)}>
        {members.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
      </select>
    </label>}
    <div className="solo-actions">
      {!tree && <>
        <button type="button" className="button solo-primary" disabled={busy || !members.length}
          onClick={() => void act({ type: 'searchHollowTree' })}>{t('Investigar a abertura', 'Search the opening')}</button>
        <button type="button" className="button" disabled={busy}
          onClick={() => void act({ type: 'wildernessChoice' })}>{t('Seguir viagem', 'Continue traveling')}</button>
      </>}
      {roll && <button type="button" className="button solo-primary" disabled={busy} onClick={() => void act({ type: 'roll',
        face: rollQuickDice([{ sides: 6, count: 1 }]).groups[0]!.dice[0]![0]! })}>
        <Dices size={16} aria-hidden="true" />
        {tree.face === undefined ? t('Rolar busca · d6', 'Roll search · d6') : t('Rolar pratas · d6', 'Roll silver · d6')}
      </button>}
      {(sting || silver !== undefined) && <button type="button" className="button solo-primary" disabled={busy || !recipient}
        onClick={() => recipient && void act({ type: 'resolveHollowTree', hero: recipient.id })}>
        {sting ? t('Registrar ferroada', 'Record the sting') : t('Recolher as moedas', 'Collect the coins')}
      </button>}
      {silver !== undefined && <button type="button" className="button" disabled={busy}
        onClick={() => void act({ type: 'resolveHollowTree' })}>{t('Deixar as moedas', 'Leave the coins')}</button>}
    </div>
  </>
}
