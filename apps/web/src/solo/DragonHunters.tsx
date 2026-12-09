import { useRef, useState } from 'react'
import { useT } from '../sheet/language'
import type { Command } from './engine'
import { dragonScaleInventory, dragonScalePrice } from './icemark-commerce'
import type { HeroLink } from './PlayArea'

export function DragonHunters({ heroes, send }: {
  heroes: HeroLink[]; send: (command: Command) => Promise<boolean>
}) {
  const t = useT()
  const [selected, setSelected] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [busy, setBusy] = useState(false)
  const saving = useRef(false)
  const scales = heroes.flatMap(hero => dragonScaleInventory(hero.inventory).map(item => ({ hero, item, id: hero.id + ':' + item.key })))
  const sale = scales.find(scale => scale.id === selected) ?? scales[0]
  const amount = Number(quantity)
  const limit = Math.min(sale?.item.carried ?? 0, 9999)
  const valid = Number.isInteger(amount) && amount >= 1 && amount <= limit
  const sell = async () => {
    if (saving.current || !sale || !valid) return
    saving.current = true
    setBusy(true)
    try {
      if (await send({ type: 'sellDragonScales', hero: sale.hero.id, item: sale.item.key, name: sale.item.name[0],
        amount, key: 'dragon-scale-' + crypto.randomUUID() })) setQuantity('1')
    } finally {
      saving.current = false
      setBusy(false)
    }
  }
  return <>
    <p>{t('Caçadores na estrada oferecem 20 pratas por escama de dragão.', 'Hunters on the road offer 20 silver per dragon scale.')}</p>
    <p className="solo-next">{t('Eles perguntam, em tom de desafio, se a companhia já enfrentou um dragão. Citam Xarthuun, de quem só ouviram rumores.',
      'They ask mockingly whether the company has ever faced a dragon. They mention Xarthuun, whom they know only by rumor.')}</p>
    {sale ? <div className="solo-inline">
      <label className="field">{t('Escamas na carga', 'Carried scales')}
        <select value={sale.id} disabled={busy} onChange={event => { setSelected(event.currentTarget.value); setQuantity('1') }}>
          {scales.map(scale => <option key={scale.id} value={scale.id}>
            {scale.hero.name} · {t(...scale.item.name)} · ×{scale.item.carried}
          </option>)}
        </select>
      </label>
      {limit > 1 && <label className="field">{t('Quantidade', 'Quantity')}
        <input type="number" min={1} max={limit} value={quantity} disabled={busy} onChange={event => setQuantity(event.currentTarget.value)} />
      </label>}
      <button type="button" className="button solo-primary" disabled={busy || !valid} onClick={() => void sell()}>
        {valid ? t('Vender · ' + amount * dragonScalePrice + ' pratas', 'Sell · ' + amount * dragonScalePrice + ' silver') : t('Vender', 'Sell')}
      </button>
    </div> : <p className="quiet">{t('A companhia não tem escamas na carga.', 'The company has no carried scales.')}</p>}
    <div className="solo-actions">
      <button type="button" className="button" disabled={busy} onClick={() => void send({ type: 'wildernessChoice' })}>
        {t('Seguir viagem', 'Continue traveling')}
      </button>
    </div>
  </>
}
