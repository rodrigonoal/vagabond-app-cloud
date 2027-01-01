import { useLayoutEffect, useRef, useState } from 'react'
import Button from '@mui/material/Button'
import { money } from '@vagabond/domain/choices'
import { deriveCharacter } from '@vagabond/domain/character'
import { PlayDialog } from '../sheet/PlayDialog'
import { displayName, useLanguage, useT } from '../sheet/language'
import { denominations, planPartyTransfer, shareableItems, wallet } from './party-transfer'
import type { PartySave } from './party-save'

export function PartyTransfer({ party, sender, save }: {
  party: PartySave; sender: number; save: (next: PartySave) => boolean
}) {
  const t = useT()
  const language = useLanguage()
  const [open, setOpen] = useState(false)
  const [selection, select] = useState('')
  const [destination, choose] = useState<number>()
  const [quantity, setQuantity] = useState('1')
  const [receipt, setReceipt] = useState<{ party: PartySave; message: string }>()
  const feedback = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (receipt?.party === party) feedback.current?.scrollIntoView({ block: 'nearest' })
  }, [party, receipt])
  const source = party.heroes.find(hero => hero.id === sender && !hero.fallen)
  const others = party.heroes.filter(hero => hero.id !== sender && !hero.fallen)
  if (!source || !others.length) return null
  const target = others.find(hero => hero.id === destination) ?? others[0]
  const options = open ? shareableItems(source.choices) : []
  const item = options.find(({ line }) => line.key === selection) ?? options[0]
  const currency = (amount: number) => money(amount, language === 'en')
  const key = denominations.has(selection) ? selection : item?.line.key ?? 'coin:silver'
  const unit = denominations.get(key)
  const plan = open ? planPartyTransfer(party, sender, target.id, key, Number(quantity)) : undefined
  const next = plan?.party
  const name = (hero: typeof target) => hero.choices.name.trim() || '#' + hero.id
  const label = (entry: typeof item) => displayName(language, entry.line.item) +
    (entry.line.metal ? ' · ' + displayName(language, entry.line.metal) : '')
  const title = t('Entregar item', 'Give item')
  return <>
    <Button aria-haspopup="dialog" aria-label={title + ' · ' + name(source)} onClick={() => {
      setOpen(true); setQuantity('1'); setReceipt(undefined)
    }}>{title}</Button>
    {open && <PlayDialog open title={title + ' · ' + name(source)} onClose={() => setOpen(false)} footer={<>
      <Button onClick={() => setOpen(false)}>{t('Cancelar', 'Cancel')}</Button>
      <Button variant="contained" disabled={!next} onClick={() => {
        if (next && save(next)) {
          setReceipt({ party: next, message: name(source) + ' → ' + name(target) + ' · ' +
            (unit ? currency(Number(quantity) * unit) : quantity + ' ' + label(item)) })
          setOpen(false)
        }
      }}>{t('Entregar a ', 'Give to ') + name(target)}</Button>
    </>}>
      <div className="league-transfer">
        <p>{t('Entregue moedas ou itens na mochila, sem uso ou efeito ativo.', 'Give coins or packed items without active effects. Unequip an item first.')}</p>
        <label className="field">{t('Destinatário', 'Recipient')}
          <select value={target.id} onChange={(event) => choose(Number(event.target.value))}>
            {others.map(hero => {
              const gear = deriveCharacter(hero.choices).gear
              return <option key={hero.id} value={hero.id}>{name(hero)} · {gear.occupied}/{gear.capacity}</option>
            })}
          </select>
        </label>
          <label className="field">{t('Item', 'Item')}
            <select value={key} onChange={(event) => { select(event.target.value); setQuantity('1') }}>
              {options.map(entry => <option key={entry.line.key} value={entry.line.key}>{label(entry)} ×{entry.available}</option>)}
              <option value="coin:silver">{t('Prata', 'Silver')}</option>
              <option value="coin:gold">{t('Ouro', 'Gold')}</option>
              <option value="coin:copper">{t('Cobre', 'Copper')}</option>
            </select>
          </label>
          <label className="field">{t('Quantidade', 'Quantity')}
            <input type="number" min={1} max={unit ? Math.floor(wallet(source.choices) / unit) : item?.available} value={quantity} onChange={event => setQuantity(event.target.value)} />
          </label>
          {plan?.balances ? <div role="status">
            {[source, target].map((hero, index) => <p key={hero.id}>
              {name(hero)} · {currency(wallet(hero.choices))} → {currency(plan.balances[index])}
            </p>)}
          </div> : plan?.from && plan.to ? <div role="status">
            {[source, target].map((hero, index) => {
              const before = deriveCharacter(hero.choices).gear
              const after = index ? plan.to : plan.from
              const carried = (gear: typeof before) => gear.lines.find(line => line.key === item.line.key)?.carried ?? 0
              return <p key={hero.id}>{name(hero)} · {carried(before)} → {carried(after)}
                {' · '}{t('Carga', 'Load')} {before.occupied} → {after.occupied}/{after.capacity}</p>
            })}
          </div> : <p role="status">{plan?.error === 'distance' ? t('Aproxime os dois heróis.', 'Move the Heroes closer together.')
            : plan?.error === 'funds' ? t('Saldo insuficiente.', 'Insufficient funds.') + ' ' + currency(wallet(source.choices))
            : plan?.error === 'capacity' ? t('Carga cheia. Escolha outro herói.', 'Pack full. Choose another Hero.')
              : t('Confira a quantidade e a carga.', 'Check quantity and load.')}</p>}
      </div>
    </PlayDialog>}
    {receipt?.party === party && <small ref={feedback} role="status" className="league-receipt">{receipt.message}</small>}
  </>
}
