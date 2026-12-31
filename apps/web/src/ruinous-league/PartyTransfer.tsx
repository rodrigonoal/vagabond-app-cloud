import { useState } from 'react'
import Button from '@mui/material/Button'
import { deriveCharacter } from '@vagabond/domain/character'
import { PlayDialog } from '../sheet/PlayDialog'
import { displayName, useLanguage, useT } from '../sheet/language'
import { planPartyTransfer, shareableItems } from './party-transfer'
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
  const [receipt, setReceipt] = useState('')
  const source = party.heroes.find(hero => hero.id === sender && !hero.fallen)
  const others = party.heroes.filter(hero => hero.id !== sender && !hero.fallen)
  if (!source || !others.length) return null
  const target = others.find(hero => hero.id === destination) ?? others[0]
  const options = open ? shareableItems(source.choices) : []
  const item = options.find(({ line }) => line.key === selection) ?? options[0]
  const plan = item && planPartyTransfer(party, sender, target.id, item.line.key, Number(quantity))
  const next = plan?.party
  const name = (hero: typeof target) => hero.choices.name.trim() || '#' + hero.id
  const label = (entry: typeof item) => displayName(language, entry.line.item) +
    (entry.line.metal ? ' · ' + displayName(language, entry.line.metal) : '')
  const title = t('Entregar item', 'Give item')
  return <>
    <Button aria-haspopup="dialog" aria-label={title + ' · ' + name(source)} onClick={() => {
      setOpen(true); setQuantity('1'); setReceipt('')
    }}>{title}</Button>
    {open && <PlayDialog open title={title + ' · ' + name(source)} onClose={() => setOpen(false)} footer={<>
      <Button onClick={() => setOpen(false)}>{t('Cancelar', 'Cancel')}</Button>
      <Button variant="contained" disabled={!next} onClick={() => {
        if (next && save(next)) {
          setReceipt(name(target) + ' · +' + quantity + ' ' + label(item))
          setOpen(false)
        }
      }}>{t('Entregar a ', 'Give to ') + name(target)}</Button>
    </>}>
      <div className="league-transfer">
        <p>{t('Só é possível entregar cópias na mochila, sem uso ou efeito ativo.', 'Hand over packed copies without active effects. Unequip an item first.')}</p>
        <label className="field">{t('Destinatário', 'Recipient')}
          <select value={target.id} onChange={(event) => choose(Number(event.target.value))}>
            {others.map(hero => {
              const gear = deriveCharacter(hero.choices).gear
              return <option key={hero.id} value={hero.id}>{name(hero)} · {gear.occupied}/{gear.capacity}</option>
            })}
          </select>
        </label>
        {item ? <>
          <label className="field">{t('Item', 'Item')}
            <select value={item.line.key} onChange={(event) => { select(event.target.value); setQuantity('1') }}>
              {options.map(entry => <option key={entry.line.key} value={entry.line.key}>{label(entry)} ×{entry.available}</option>)}
            </select>
          </label>
          <label className="field">{t('Quantidade', 'Quantity')}
            <input type="number" min={1} max={item.available} value={quantity} onChange={event => setQuantity(event.target.value)} />
          </label>
          {plan?.from && plan.to ? <div role="status">
            {[source, target].map((hero, index) => {
              const before = deriveCharacter(hero.choices).gear
              const after = index ? plan.to : plan.from
              const carried = (gear: typeof before) => gear.lines.find(line => line.key === item.line.key)?.carried ?? 0
              return <p key={hero.id}>{name(hero)} · {carried(before)} → {carried(after)}
                {' · '}{t('Carga', 'Load')} {before.occupied} → {after.occupied}/{after.capacity}</p>
            })}
          </div> : <p role="status">{plan?.error === 'distance' ? t('Aproxime os dois heróis.', 'Move the Heroes closer together.')
            : plan?.error === 'capacity' ? t('Carga cheia. Escolha outro herói.', 'Pack full. Choose another Hero.')
              : t('Confira a quantidade e a carga.', 'Check quantity and load.')}</p>}
        </> : <p>{t('Nenhum item disponível.', 'No items available.')}</p>}
      </div>
    </PlayDialog>}
    {receipt && <small role="status" className="league-receipt">{receipt}</small>}
  </>
}
