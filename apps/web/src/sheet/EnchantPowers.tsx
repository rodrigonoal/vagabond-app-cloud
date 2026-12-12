import { useState } from 'react'
import { X } from 'lucide-react'
import { relicPowerById, relicPowerIsBonus } from '@vagabond/rulebook/relic-powers'
import type { RelicPowerValue } from '@vagabond/rulebook/relic-powers'
import { enchantManaRequired, enchantOptions, relicPowerNeedsBond } from '@vagabond/domain/relic-equipment'
import type { GearItem } from '@vagabond/rulebook/gear'
import { displayName, useLanguage, useT } from './language'

export function RelicPowerLabels({ powers }: { powers: readonly RelicPowerValue[] }) {
  const language = useLanguage()
  return <>{powers.map(({ id, value }) => {
    const power = relicPowerById.get(id)
    return power && displayName(language, power) + (relicPowerIsBonus(id) ? ' +' + value
      : power.goldPerRank || (power.gold?.length ?? 0) > 1 ? ' ' + (['I', 'II', 'III', 'IV', 'V'][value - 1] ?? value) : '')
  }).filter(Boolean).join(' · ')}</>
}

export function EnchantPowers({ item, canFocus, mana, limit, powers, change }: {
  item: GearItem; canFocus: boolean; mana: number; limit: number
  powers: RelicPowerValue[]; change: (powers: RelicPowerValue[]) => void
}) {
  const t = useT()
  const language = useLanguage()
  const [showStronger, setShowStronger] = useState(false)
  const [available, stronger] = enchantOptions(item, Math.max(mana, limit), canFocus).reduce<[RelicPowerValue[], RelicPowerValue[]]>(
    (groups, entry) => {
      groups[enchantManaRequired([entry]) <= mana ? 0 : 1].push(entry)
      return groups
    }, [[], []])
  const describe = ({ id, value }: RelicPowerValue) => {
    const power = relicPowerById.get(id)!
    const selected = powers.some((entry) => entry.id === id && entry.value === value)
    const next = powers.filter((entry) => entry.id !== id)
    if (!selected) next.push({ id, value })
    const extra = Math.max(0, enchantManaRequired(next) - mana)
    return <button key={id + ':' + value} type="button" className="casting-choice enchant-power-choice" aria-pressed={selected}
      disabled={!selected && extra > 0} onClick={() => change(next)}>
      <strong><RelicPowerLabels powers={[{ id, value }]} /></strong>
      <small>{power.text[language]}{relicPowerNeedsBond(id) && ' · ' + t('Exige Vínculo.', 'Requires Bonding.')}</small>
      {!selected && extra > 0 && <small>{t('Mais', 'Add')} {extra} Mana</small>}
    </button>
  }
  return <div className="enchant-power-controls">
    {powers.length > 0 && <div className="casting-modes" aria-label={t('Poderes concedidos', 'Granted Powers')}>
      {powers.map((power) => <button key={power.id} type="button" className="casting-choice" aria-pressed="true"
        onClick={() => change(powers.filter(({ id }) => id !== power.id))}>
        <RelicPowerLabels powers={[power]} /><X size={14} aria-hidden="true" />
      </button>)}
    </div>}
    <div className="enchant-power-list">
      {available.map(describe)}
      {available.length === 0 && <p className="quiet">{t('Aumente a amplificação para liberar poderes.', 'Increase Upcast Mana to unlock Powers.')}</p>}
      {stronger.length > 0 && <button type="button" className="text-button" aria-expanded={showStronger}
        onClick={() => setShowStronger(!showStronger)}>
        {t('Poderes que exigem mais Mana', 'Powers requiring more Mana')}
      </button>}
      {showStronger && stronger.map(describe)}
    </div>
  </div>
}
