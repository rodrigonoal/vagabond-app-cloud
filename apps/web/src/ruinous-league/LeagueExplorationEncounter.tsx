import { DiceResults } from '../sheet/DiceResults'
import { useT } from '../sheet/language'
import type { ExplorationEncounterRoll } from './exploration-encounters'

export function LeagueExplorationEncounter({ roll, history }: { roll?: ExplorationEncounterRoll; history?: boolean }) {
  const t = useT()
  if (!roll) return null
  const result = {
    quiet: t('Nenhum encontro.', 'No encounter.'),
    encounter: roll.tracked ? t('Encontro localizado pelo rastreamento.', 'Encounter found by tracking.')
      : roll.distracted ? t('Encontro com inimigos distraídos.', 'Encounter with distracted enemies.') : t('Encontro!', 'Encounter!'),
    blocked: t('Encontro sem espaço livre no mapa.', 'Encounter without free space on the map.'),
  }[roll.result]
  return <section className="league-combat-controls" aria-label={t('Encontro aleatório', 'Random encounter')}>
    {history && <strong>{t('Última rolagem de encontro', 'Last encounter roll')}</strong>}
    <p role="status">{roll.noise && t('Ruído · ', 'Noise · ')}{result}</p>
    <DiceResults result={{ capped: false, groups: [{ sides: 6, dice: roll.faces.map((face) => [face]) }] }} />
  </section>
}
