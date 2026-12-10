import { coin } from '@vagabond/domain/choices'
import { useT } from './language'

export function supplyLotValue(input: string) {
  const match = /^(\d+)(?:[.,](\d{1,4}))?$/.exec(input.trim())
  if (!match) return 0
  const value = Number(match[1]) * coin.gold + Number((match[2] ?? '').padEnd(4, '0'))
  if (!Number.isSafeInteger(value)) return 0
  return value === coin.gold ? undefined : value
}

export function SupplyLotField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const t = useT()
  return <label className="field">{t('Valor do lote (em ouro)', 'Lot value (in gold)')}
    <input type="text" inputMode="decimal" value={value} onChange={(event) => onChange(event.target.value)} />
  </label>
}
