import Button from '@mui/material/Button'
import { Sunrise, TriangleAlert } from 'lucide-react'
import { useT, useLanguage } from '../sheet/language'
import { LeagueExplorationClocks } from './LeagueExplorationClocks'
import { collapseCauses, explorationClockLimit } from './exploration-clock'
import { leagueDate } from './town-time'
import type { Exploration } from './exploration'
import type { PartyHero } from './party-save'

export function LeagueCollapse({ room, heroes, recover }: { room: Exploration; heroes: PartyHero[]; recover: () => void }) {
  const t = useT()
  const language = useLanguage()
  if (!room.collapse) return null
  const { cause, from, dawn } = room.collapse
  const returning = heroes.filter(hero => hero.dungeonDeathDawn !== undefined)
  const day = leagueDate(dawn).day
  return <section className="league-collapse" aria-labelledby="league-collapse-heading">
    <div>
      <h2 id="league-collapse-heading"><TriangleAlert aria-hidden="true" /> {t('Desabamento', 'Collapse')}</h2>
      <LeagueExplorationClocks progress={room.progress} />
      {cause && from !== undefined && <>
        <strong>{collapseCauses[cause][language === 'en' ? 1 : 0]} · {from} → {explorationClockLimit}/{explorationClockLimit}</strong>
        <p>{cause === 'petrification' ? t('O grupo não conseguiu sair antes do desabamento.', 'The party could not leave before collapse.')
          : cause === 'force' ? t('Mesmo se a porta resistir, cada golpe avança o relógio.',
          'Each blow advances the clock, even if the door holds.') : t('A ação preencheu o último segmento.', 'The action filled the last segment.')}</p>
      </>}
    </div>
    <div>
      <h3><Sunrise aria-hidden="true" /> Llerirell · {t(`Dia ${day}`, `Day ${day}`)}</h3>
      <p>{t('Ressurreição ao amanhecer', 'Resurrection at dawn')}</p>
      <strong>{(returning.length ? returning : heroes).map(({ id, choices }) => choices.name.trim() || `#${id}`).join(', ')}</strong>
      <Button variant="contained" onClick={recover}>{t('Avançar até o amanhecer', 'Advance to dawn')}</Button>
    </div>
  </section>
}
