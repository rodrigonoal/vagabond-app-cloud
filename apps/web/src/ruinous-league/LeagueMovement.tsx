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
    swim: t('Natação', 'Swim'), cling: t('Aderência', 'Cling'), glide: t('Planar', 'Glide'), phase: t('Fase', 'Phase') }
  return <label className="field league-buyer">
    {t('Deslocamento', 'Movement mode')}
    <select value={mode} disabled={locked || rules.unable || rules.prone}
      onChange={event => choose(event.target.value as GmMovementMode)}>
      {rules.modes.map(id => <option key={id} value={id}>{labels[id]} · {gmFormatMovement(rules.speeds[id]!, english)}</option>)}
    </select>
    {exploring && (mode === 'fly' || mode === 'glide') &&
      <small>{t('Pousa no destino. Pode acionar armadilhas ao pousar.', 'Lands at the destination. Landing may trigger traps.')}</small>}
    {locked && <small>{t('Mude antes de se deslocar na próxima rodada.', 'Change before moving next round.')}</small>}
  </label>
}
