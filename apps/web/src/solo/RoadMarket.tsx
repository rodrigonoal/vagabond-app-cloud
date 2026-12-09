import { useRef, useState } from 'react'
import { coin } from '@vagabond/domain/choices'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useLanguage, useT } from '../sheet/language'
import { isDwarvenRoadMarket, roadsideWildernessLots } from './engine'
import type { Command, SoloState } from './engine'
import { applyMerchantPayment, dwarvenHospitalityFatigue, ownsRoadMarketMule, roadMarketInventory, roadMarketSaleSilver, roadMarketSaleSides } from './icemark-commerce'
import type { HeroLink } from './PlayArea'

export function RoadMarket({ state, heroes, send }: {
  state: SoloState; heroes: HeroLink[]; send: (command: Command) => Promise<boolean>
}) {
  const t = useT()
  const [selected, setSelected] = useState('')
  const english = useLanguage() === 'en'
  const [lotKey, setLotKey] = useState('')
  const [itemKey, setItemKey] = useState('')
  const [origin, setOrigin] = useState<keyof typeof roadMarketSaleSides>('used')
  const [busy, setBusy] = useState(false)
  const saving = useRef(false)
  const members = heroes.filter(hero => state.party.includes(hero.id) && (hero.hp ?? 0) > 0)
  const dwarves = isDwarvenRoadMarket(state)
  const hasMule = !dwarves && heroes.some(hero => state.party.includes(hero.id) && ownsRoadMarketMule(hero.inventory))
  const trader = members.find(hero => hero.id === selected) ?? members[0]
  const inventory = dwarves ? [] : roadMarketInventory(trader?.inventory)
  const item = inventory.find(entry => entry.key === itemKey) ?? inventory[0]
  const lots = roadsideWildernessLots(state) ?? []
  const lot = lots.find(entry => entry.key === lotKey) ?? lots[0]
  if (!lot) return null
  const quote = state.pending?.roadMarketQuote
  const muleUnavailable = lot.key === 'T19-mule' && hasMule
  const canPay = trader && (trader.currency ?? 0) >= lot.silver * coin.silver
  const full = dwarves && canPay && trader?.inventory && !applyMerchantPayment(trader.inventory, { silver: -lot.silver, lot }, english)
  const canBuy = canPay && !muleUnavailable && !full
  const act = async (command: Command) => {
    if (saving.current) return
    saving.current = true
    setBusy(true)
    try { await send(command) } finally { saving.current = false; setBusy(false) }
  }
  const silver = (value: number) => t(value + ' pratas', value + ' silver')
  return <>
    <p>{dwarves ? t('Os mercadores anões abrem a carroça para vender provisões e ferramentas.', 'The dwarven merchants open their wagon to sell supplies and tools.')
      : t('Uma caravana entre cidades e fortalezas convida a companhia a negociar.', 'A caravan traveling between cities and fortresses invites the company to trade.')}</p>
    {dwarves && (state.pending?.dwarvenHospitality ? <p className="solo-review" role="status">{t('A companhia já recebeu a hospitalidade dos anões.', 'The company has received the dwarves’ hospitality.')}</p>
      : <p className="quiet">{t('Na primeira compra, a hospitalidade dos anões remove até ' + dwarvenHospitalityFatigue + ' Fadiga de cada integrante ativo.',
        'On the first purchase, the dwarves’ hospitality clears up to ' + dwarvenHospitalityFatigue + ' Fatigue for each active member.')}</p>)}
    {!quote && trader && <>
      {members.length > 1 && <label className="field">{t('Quem negocia?', 'Who trades?')}
        <select value={trader.id} onChange={event => { setSelected(event.currentTarget.value); setItemKey('') }}>
          {members.map(hero => <option value={hero.id} key={hero.id}>{hero.name} · {silver((hero.currency ?? 0) / coin.silver)}</option>)}
        </select>
      </label>}
      <div className="solo-inline">
        <label className="field">{dwarves ? t('Mercadorias dos anões', 'Dwarven goods') : t('Mercadoria da caravana', 'Caravan goods')}
          <select value={lot.key} onChange={event => setLotKey(event.currentTarget.value)}>
            {lots.map(entry => <option key={entry.key} value={entry.key}>
              {entry.quantity && entry.quantity > 1 ? entry.quantity + ' × ' : ''}{t(...entry.name)} · {silver(entry.silver)}
            </option>)}
          </select>
        </label>
        <button type="button" className="button solo-primary" disabled={busy || !canBuy}
          onClick={() => void act({ type: 'npcTrade', hero: trader.id, lot: lot.key, key: 'trade-' + crypto.randomUUID() })}>
          {t('Comprar', 'Buy')} · {silver(lot.silver)}
        </button>
      </div>
      {muleUnavailable ? <p>{t('A companhia já tem uma mula.', 'The company already owns a mule.')}</p>
        : lot.key === 'T19-mule' || dwarves && lot.description[0] !== lot.name[0] ? <p>{t(...lot.description)}</p> : null}
      {full && <p className="quiet">{t('Libere espaço na carga da ficha escolhida para comprar este lote.', 'Free space in the selected character’s load to buy this lot.')}</p>}
      {dwarves && !canPay && <p className="quiet">{t('A ficha escolhida precisa de mais moedas para esta compra.', 'The selected character needs more coin for this purchase.')}</p>}
      {item && <div className="solo-inline">
        <label className="field">{t('Item na carga para vender', 'Carried item to sell')}
          <select value={item.key} onChange={event => setItemKey(event.currentTarget.value)}>
            {inventory.map(entry => <option key={entry.key} value={entry.key}>{t(...entry.name)} · ×{entry.carried}</option>)}
          </select>
        </label>
        <label className="field">{t('Origem do item', 'Item origin')}
          <select value={origin} onChange={event => setOrigin(event.currentTarget.value as typeof origin)}>
            <option value="used">{t('Usado ou saqueado · d6', 'Used or looted · d6')}</option>
            <option value="crafted">{t('Fabricado · d10', 'Crafted · d10')}</option>
            <option value="gathered">{t('Coletado · 3 pratas', 'Gathered · 3 silver')}</option>
          </select>
        </label>
        <button type="button" className="button" disabled={busy} onClick={() => {
          const sides = roadMarketSaleSides[origin]
          void act({ type: 'roadMarketQuote', hero: trader.id, item: item.key, name: item.name, origin,
            face: sides ? rollQuickDice([{ sides, count: 1 }]).groups[0]!.dice[0]![0]! : undefined })
        }}>{t('Pedir oferta', 'Get an offer')}</button>
      </div>}
    </>}
    {quote && <div className="solo-review">
      <p><strong>{t(...quote.name)}</strong> · {silver(roadMarketSaleSilver(quote))}</p>
      <div className="solo-actions">
        <button type="button" className="button solo-primary" disabled={busy}
          onClick={() => void act({ type: 'roadMarketSale', key: 't19-sale-' + crypto.randomUUID() })}>{t('Vender item', 'Sell item')}</button>
        <button type="button" className="button" disabled={busy}
          onClick={() => void act({ type: 'roadMarketDecline' })}>{t('Recusar oferta', 'Decline offer')}</button>
      </div>
    </div>}
    {!members.length && <p>{t('Vincule uma ficha apta para negociar.', 'Link a character sheet to trade.')}</p>}
    <div className="solo-actions">
      <button type="button" className="button" disabled={busy}
        onClick={() => void act({ type: 'wildernessChoice' })}>{t('Seguir viagem', 'Continue traveling')}</button>
    </div>
  </>
}
