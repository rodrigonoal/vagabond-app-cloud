import { Toast } from '../sheet/Toast'
import { useState } from 'react'
import Button from '@mui/material/Button'
import { Coins } from 'lucide-react'
import { deriveCharacter } from '@vagabond/domain/character'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { money } from '@vagabond/domain/choices'
import type { SheetProps } from '../sheet/PeopleSheet'
import { PlayDialog } from '../sheet/PlayDialog'
import { ChoiceField, ChoiceOption, Selection } from '../sheet/Selection'
import { displayName, useLanguage, useT } from '../sheet/language'
import { expeditionSaleOffers, planExpeditionSale } from './expedition-sale'

export function TownMarket({ state, sheet, change }: Omit<SheetProps, 'change'> & {
  change: (patch: Partial<SheetProps['state']>) => boolean
}) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState('')
  const [error, setError] = useState(false)
  const stock = open ? expeditionSaleOffers(state, sheet) : []
  const sale = stock.find(({ line }) => line.key === selected)

  const patch = sale && planExpeditionSale(state, sheet, sale)
  const after = patch && deriveCharacter({ ...state, ...patch })
  const sell = () => {
    if (!sale) return
    if (!patch || !change(patch)) {
      setError(true)
      return
    }
    setOpen(false)
  }

  return <>
    <Button aria-haspopup="dialog" startIcon={<Coins size={16} aria-hidden="true" />}
      onClick={() => { setSelected(''); setError(false); setOpen(true) }}>{t('Vender item', 'Sell item')}</Button>
    {open && <PlayDialog title={t('Vender em Llerirell', 'Sell in Llerirell')} open onClose={() => setOpen(false)} footer={<>
      <Button onClick={() => setOpen(false)}>{t('Cancelar', 'Cancel')}</Button>
      <Button variant="contained" disabled={!sale} onClick={sell}>{sale
        ? t(`Vender por ${money(sale.offer, english)}`, `Sell for ${money(sale.offer, english)}`)
        : t('Vender', 'Sell')}</Button>
    </>}>
      <p><strong>{state.name}</strong> · {t('Saldo', 'Balance')} {money(currentResources(sheet, state.tracking).currency, english)}
        {after && patch && ' → ' + money(currentResources(after, patch.tracking).currency, english)}
        {' · '}{t('Carga', 'Load')} {sheet.gear.occupied}{after && ' → ' + after.gear.occupied}/{sheet.gear.capacity}</p>
      <p>{t('A oferta é metade do valor do item, arredondada para baixo. Desequipe o item antes de vender.',
        'The offer is half the item’s value, rounded down. Unequip the item before selling.')}</p>
      {stock.length > 0 ? <ChoiceField label={t('Item para vender', 'Item to sell')}>
        <Selection value={sale?.line.key ?? ''} onChange={(value) => { setSelected(value); setError(false) }}>
          <ChoiceOption value="">{t('Escolher item', 'Choose item')}</ChoiceOption>
          {stock.map(({ line, offer }) => <ChoiceOption key={line.key} value={line.key}>
            {displayName(language, line.item)}{line.metal && ` · ${displayName(language, line.metal)}`} · {money(offer, english)}
          </ChoiceOption>)}
        </Selection>
      </ChoiceField> : <p className="quiet">{t('Nenhum item disponível para venda.', 'No items available to sell.')}</p>}
      {error && <Toast severity="error" onDismiss={() => setError(false)}>{t('A venda não foi registrada.', 'The sale was not recorded.')}</Toast>}
    </PlayDialog>}
  </>
}
