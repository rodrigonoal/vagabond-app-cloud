import { useState } from 'react'
import Button from '@mui/material/Button'
import { deriveCharacter } from '@vagabond/domain/character'
import { spellForCalculator } from '@vagabond/domain/spell-calculator'
import { useT } from '../sheet/language'
import { leagueCombatHero } from './combat-hero'
import type { ExplorationCommand } from './exploration'
import type { PartyHero } from './party-save'

type Cure = Extract<ExplorationCommand, { kind: 'explore-cure' }>
export function LeagueExplorationCure({ caster, heroes, valid, submit }: {
  caster: PartyHero; heroes: PartyHero[]; valid: (command: Cure) => boolean; submit: (command: Cure) => boolean;
}) {
  const t = useT()
  const [delivery, setDelivery] = useState<Cure['delivery']>('touch')
  const [target, setTarget] = useState(caster.id)
  const [steps, setSteps] = useState(0)
  if (!spellForCalculator(deriveCharacter(caster.choices), 'cure')?.casts.some(({ difficulty }) => difficulty !== null)) return null
  const willing = heroes.map((hero) => leagueCombatHero(hero)).filter(({ hp }) => !!hp)
  const command: Cure = { kind: 'explore-cure', hero: caster.id, target, delivery, steps }
  return <details className="league-combat-controls league-cast-setup">
    <summary className="league-cast-label">{t('Conjurar Cura', 'Cast Cure')}</summary>
    <div className="league-combat-fields">
      <label className="field">{t('Alvo da Cura', 'Cure target')}<select value={target} onChange={(event) => setTarget(Number(event.target.value))}>
        {willing.map(({ id, name, hp, maxHp }) => <option key={id} value={id}>{name} · {hp}/{maxHp} {t('PV', 'HP')}</option>)}
      </select></label>
      <label className="field">{t('Entrega', 'Delivery')}<select value={delivery} onChange={(event) => setDelivery(event.target.value as Cure['delivery'])}>
        <option value="touch">{t('Toque', 'Touch')}</option><option value="remote">{t('Remota', 'Remote')}</option>
      </select></label>
      <label className="field">{t('Dados de cura', 'Healing dice')}<input type="number" min="0" max="18" value={steps}
        onChange={(event) => setSteps(event.target.valueAsNumber || 0)} /></label>
    </div>
    <Button variant="outlined" disabled={!valid(command)} onClick={() => submit(command)}>{t('Conjurar Cura · 1 Cena', 'Cast Cure · 1 Scene')}</Button>
  </details>
}
