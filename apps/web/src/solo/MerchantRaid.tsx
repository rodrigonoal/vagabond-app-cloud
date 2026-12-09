import { Dices } from 'lucide-react'
import { useState } from 'react'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import { locationFor } from './engine'
import type { Command, SoloState } from './engine'
import { activeMerchantRaids, atRoadRequestSite, merchantRaidName } from './icemark-merchant-raid'

type Send = (command: Command) => Promise<boolean>

export function MerchantRaidOffer({ state, send }: { state: SoloState; send: Send }) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  const outside = state.pending?.merchantRaidRoll
  const act = async (command: Command) => {
    setBusy(true)
    try { await send(command) } finally { setBusy(false) }
  }
  return <>
    <p>{t('Uma família de mercadores pede ajuda. Bandidos saquearam sua caravana e levaram todos os seus bens.',
      'A merchant family asks for help. Bandits raided their caravan and took all their goods.')}</p>
    {outside && <p role="status">{t('O sorteio apontou para fora do mapa disponível. Role novamente.',
      'The roll pointed outside the available map. Roll again.')}</p>}
    <div className="solo-actions">
      <button className="button solo-primary" type="button" disabled={busy || !state.party.length} onClick={() => {
        const [distance, direction] = rollQuickDice([{ sides: 6, count: 2 }]).groups[0]!.dice.map(chain => chain[0]!)
        void act({ type: 'merchantRaid', action: 'accept', key: 'raid-' + crypto.randomUUID(), distance: distance!, direction: direction! })
      }}><Dices size={16} aria-hidden="true" />{outside ? t('Sortear acampamento novamente · 2d6', 'Roll for the camp again · 2d6')
        : t('Ajudar a família e sortear acampamento · 2d6', 'Help the family and roll for the camp · 2d6')}</button>
      <button className="button" type="button" disabled={busy} onClick={() => void act({ type: 'wildernessChoice' })}>
        {t('Seguir viagem', 'Continue traveling')}
      </button>
    </div>
  </>
}

export function MerchantRaidCards({ state, send, onRoute }: {
  state: SoloState; send: Send; onRoute?: (destination: string) => void
}) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  if (state.pending?.merchantRaidKey || state.pending?.tactical) return null
  return activeMerchantRaids(state).map(raid => {
    const place = locationFor(state, raid.camp)
    if (!place) return null
    const arrived = atRoadRequestSite(state, raid.camp)
    return <section className="solo-card" key={raid.key}>
      <h2>{t(...merchantRaidName)}</h2>
      <p>{t('A família acompanha a companhia até recuperar os bens.', 'The family travels with the company until their goods are recovered.')}</p>
      <p><strong>{t('Acampamento dos bandidos', 'Bandit camp')}</strong> · {t(...place.name)}</p>
      {arrived ? <button className="button solo-primary" type="button" disabled={busy || !state.party.length} onClick={async () => {
        setBusy(true)
        try { await send({ type: 'merchantRaid', action: 'battle', key: raid.key }) } finally { setBusy(false) }
      }}>{t('Confrontar os bandidos da caravana', 'Confront the caravan raiders')}</button>
        : onRoute && state.current !== raid.camp && <button className="text-button" type="button" onClick={() => onRoute(raid.camp)}>
          {t('Traçar rota até o acampamento dos bandidos', 'Plan a route to the bandit camp')}
        </button>}
    </section>
  })
}
