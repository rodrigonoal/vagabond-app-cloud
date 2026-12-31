import { useState } from 'react'
import Button from '@mui/material/Button'
import type { Decisions } from '@vagabond/domain/choices'
import type { Character } from '@vagabond/domain/character'
import { displayName, useLanguage, useT } from '../sheet/language'
import { scrollTargets } from './enchantment'

export function LeagueEnchantment({ state, sheet, mode, read }: {
  state: Decisions; sheet: Character; mode: 'town' | 'combat' | 'ruins' | 'conclusion'
  read?: (weapon: string) => boolean
}) {
  const language = useLanguage()
  const t = useT()
  const [receipt, setReceipt] = useState('')
  const [error, setError] = useState(false)
  const options = scrollTargets(state, sheet)
  if (!options && !receipt) return null
  const cost = mode === 'town' ? t('Aplicar com o equipamento', 'Apply with equipment')
    : mode === 'combat' ? t('1 Ação', '1 Action')
    : mode === 'ruins' ? t('1 Cena · +1 segmento', '1 Scene · +1 segment') : t('1 Cena', '1 Scene')
  return <section className="league-scroll">
    {receipt && <strong role="status">{receipt} · +1 {t('de dano', 'damage')} · {mode === 'town'
      ? t('Aguardando aplicação', 'Pending application') : t('Pergaminho consumido', 'Scroll consumed')}</strong>}
    {options && <>
      <strong>{displayName(language, options.scroll.item)} ×{options.scroll.carried}</strong>
      <span>{t('Regra da Liga · Consome um pergaminho e concede +1 de dano permanente a uma arma em mãos.',
        'League ruling · Consume one scroll to give a held weapon +1 damage permanently.')}</span>
      {!options.targets.length ? <span>{t('Equipe uma arma comum sem efeitos ativos.', 'Equip an ordinary weapon without active effects.')}</span>
        : !read ? <span>{t('Aguarde uma Ação livre fora de antimagia.', 'Wait for a free Action outside antimagic.')}</span>
          : options.targets.map(({ weapon, line, copy }) => {
            const name = displayName(language, line.item) + (line.metal ? ' · ' + displayName(language, line.metal) : '')
              + (line.carried > 1 ? ' #' + copy : '')
            return <Button key={weapon} variant="outlined" onClick={() => {
              const ok = read(weapon)
              setError(!ok)
              if (ok) setReceipt(name)
            }}>{t('Encantar ', 'Enchant ')}{name} · {cost}</Button>
          })}
      {error && <span role="alert">{t('O encantamento não foi aplicado. Confira a carga e o turno.',
        'Enchantment was not applied. Check your load and turn.')}</span>}
    </>}
  </section>
}
