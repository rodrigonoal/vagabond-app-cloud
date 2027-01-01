import Button from '@mui/material/Button'
import { useState } from 'react'
import type { altitudePlan } from './combat-round'
import type { PartyHero } from './party-save'
import type { GmMovementMode } from '@vagabond/domain/gm-table'
import { gmFormatMovement } from '@vagabond/domain/gm-path'
import { useLanguage, useT } from '../sheet/language'
import type { leagueParticipantMovement } from './enemy-antimagic'

export function LeagueMovement({ rules, mode, choose, exploring, locked }: {
  rules: ReturnType<typeof leagueParticipantMovement>; mode: GmMovementMode; exploring?: boolean; locked?: boolean
  choose: (mode: GmMovementMode) => void
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  if (rules.modes.length < 2) return null
  const labels = { walk: t('Caminhada', 'Walk'), fly: t('Voo', 'Fly'), climb: t('Escalada', 'Climb'),
    swim: t('Natação', 'Swim'), cling: t('Aderência', 'Cling'), glide: t('Planar', 'Glide'), phase: t('Atravessar frestas', 'Seep through cracks') }
  return <label className="field league-buyer" data-exploring={exploring}>
    {t('Deslocamento', 'Movement mode')}
    <select aria-label={t('Deslocamento', 'Movement mode')} value={mode} disabled={locked || rules.unable || rules.prone}
      onChange={event => choose(event.target.value as GmMovementMode)}>
      {rules.modes.map(id => <option key={id} value={id}>{labels[id]} · {gmFormatMovement(rules.speeds[id]!, english)}</option>)}
    </select>
    {mode === 'phase' && <small>{t('Atravesse frestas e termine em uma casa livre.', 'Seep through cracks and end on an open cell.')}</small>}
    {exploring && (mode === 'fly' || mode === 'glide') &&
      <small>{t('Pousa no destino. Pode acionar armadilhas ao pousar.', 'Lands at the destination. Landing may trigger traps.')}</small>}
    {locked && <small>{t('Mude antes de se deslocar na próxima rodada.', 'Change before moving next round.')}</small>}
  </label>
}

export function LeagueAltitude({ plan, hero, change }: {
  plan: ReturnType<typeof altitudePlan>; hero: PartyHero; change: (feet: number) => void
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const [picked, setPicked] = useState<number>()
  const dose = hero.potions?.find(p => p.id === 'potion-levitation')
  if (!dose) return null
  const fmt = (feet: number) => gmFormatMovement(feet, english)
  if (!plan?.options.length) return <small>{t('Levitação · sem Movimento vertical disponível.', 'Levitation · no vertical movement available.')}</small>
  const { from, options, rules } = plan
  const to = picked !== undefined && options.includes(picked) ? picked : options[0]
  const dice = Math.floor(to / 10)
  const price = fmt(Math.abs(to - from))
  return <div className="league-altitude">
    <label className="field">{t('Altura', 'Height')} · {fmt(from)}
      <select value={to} onChange={event => setPicked(Number(event.target.value))}>
        {options.map(feet => <option value={feet} key={feet}>{feet ? fmt(feet) : t('Piso', 'Ground')}</option>)}
      </select>
    </label>
    <Button variant="outlined" color={dice && dose.rounds === 1 ? 'error' : 'primary'} onClick={() => change(to)}>
      {to > from ? t('Subir', 'Rise') : to ? t('Descer', 'Descend') : t('Pousar', 'Land')} · −{price}
      {rules.dazed && !plan.movement.dazedAction && t(' e 1 Ação', ' and 1 Action')}
    </Button>
    <small>{t('No ar, pouse antes de andar.', 'While aloft, land before walking.')}
      {!!dice && t(' Se expirar no ar, queda de ' + dice + 'd6 sem Armadura.', ' If it expires aloft, fall for ' + dice + 'd6 ignoring Armor.')}
      {dose.rounds === 1 && <strong>{t(' Última rodada!', ' Last round!')}</strong>}
    </small>
  </div>
}
