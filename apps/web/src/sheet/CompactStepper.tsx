import { Minus, Plus } from 'lucide-react'

export function CompactStepper({ label, value, decreaseLabel, increaseLabel, onDecrease, onIncrease }: {
  label: string; value: string | number; decreaseLabel: string; increaseLabel: string
  onDecrease?: () => void; onIncrease?: () => void
}) {
  return <>
    <button type="button" className="icon-action" disabled={!onDecrease} aria-label={decreaseLabel}
      onClick={onDecrease}><Minus size={16} aria-hidden="true" /></button>
    <output aria-label={label}>{value}</output>
    <button type="button" className="icon-action" disabled={!onIncrease} aria-label={increaseLabel}
      onClick={onIncrease}><Plus size={16} aria-hidden="true" /></button>
  </>
}
