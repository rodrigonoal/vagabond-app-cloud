import { DiceResults } from '../sheet/DiceResults'
import { useT } from '../sheet/language'
import type { DoorReceipt } from './doors'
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

export function LeagueDoorImpact({ door, hp, roll }: { door: DoorReceipt; hp?: number; roll?: ExplorationEncounterRoll }) {
  const t = useT()
  if (!door.noise && !door.quiet) return null
  const remaining = door.result === 'broken' ? 0 : hp
  return <div role="status" className="league-receipt league-door-impact">
    <strong>{door.quiet ? <>{t('Silêncio · ', 'Mute · ')}{door.result === 'broken' ? t('Porta quebrada', 'Door broken')
      : door.result === 'opened' ? t('Porta aberta', 'Door opened') : door.brokenPick ? t('Gazua quebrada', 'Broken pick')
      : t('A porta resistiu', 'Door held')}{t(' · sem teste de ruído', ' · no noise check')}</>
      : door.result === 'broken' ? t('A porta quebrou e fez barulho.', 'The door broke and made noise.')
      : door.result === 'damaged' ? t('A porta resistiu. O golpe fez barulho.', 'The door held. The blow made noise.')
      : door.knock ? t('A magia abriu a fechadura com uma batida forte.', 'The spell opened the lock with a loud knock.')
      : door.brokenPick ? t('A gazua quebrou e a tentativa fez barulho.', 'The lockpick broke and the attempt made noise.')
      : t('A fechadura resistiu e a tentativa fez barulho.', 'The lock held and the attempt made noise.')}</strong>
    {remaining !== undefined && door.hpLost !== undefined && <span>
      {t('Porta', 'Door')} · {remaining + door.hpLost} → {remaining} {t('PV', 'HP')}
    </span>}
    {!door.quiet && roll?.noise && <span>{roll.result === 'encounter' ? t('O ruído atraiu inimigos', 'Noise attracted enemies')
      : roll.result === 'blocked' ? t('Sem espaço para inimigos', 'No room for enemies') : t('Nenhum encontro', 'No encounter')} · {roll.faces.join(' · ')}</span>}
  </div>
}
