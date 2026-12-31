import Button from '@mui/material/Button'
import type { GmToken } from '@vagabond/domain/gm-table'
import { useT } from '../sheet/language'
import { isLeagueExteriorDoor, leaguePassage } from './exploration'
import type { Exploration, ExplorationCommand } from './exploration'
import { explorationClockLimit } from './exploration-clock'
import { leagueFrontier } from './exploration-rooms'

// Only disclose a connection after the destination has been visited.
export function passageInfo(room: Exploration, id: number) {
  const exterior = isLeagueExteriorDoor(room, id)
  const passage = leaguePassage(room, id)
  const known = passage && room.visited.includes(passage.room) ? passage.room : undefined
  const accessible = exterior || !!passage || !!leagueFrontier(room, id)
  return { exterior, known, accessible, advances: accessible && !known && !exterior && !room.conclusion }
}

export function collapseRisk(room: Exploration, command: ExplorationCommand) {
  if (room.conclusion || room.progress !== explorationClockLimit - 1) return false
  // Once dice have been rolled the attempt cannot be cancelled. Warn before the first roll.
  switch (command.kind) {
    case 'travel-room': return passageInfo(room, command.door).advances
    case 'breather': return !room.respiteRooms?.includes(room.current)
    case 'knock-roll': return !room.knock?.check
    case 'track-roll': return !room.tracking?.check
    case 'door-roll': return !room.check?.check
    case 'pickpocket-roll': return !room.pickpocket?.check
    case 'explore-move': case 'door-break': case 'container-search': case 'search-area':
    case 'read-scroll': case 'imbue-prepare': case 'explore-cure': return true
    default: return false
  }
}

function usePassageName() {
  const t = useT()
  return (room: Exploration, door: GmToken) => {
    const { known, exterior, accessible } = passageInfo(room, door.id)
    if (exterior) return t('Exterior', 'Outside')
    if (known) return t('Área ', 'Area ') + known
    return accessible ? t('Inexplorada', 'Unexplored') : t('Sem passagem', 'No passage')
  }
}

export function PassagePreview({ room, door }: { room: Exploration; door: GmToken }) {
  const t = useT()
  const name = usePassageName()
  const { exterior, accessible, advances } = passageInfo(room, door.id)
  return <div className="league-passage">
    <strong>{name(room, door)} · {door.x + 1}, {door.y + 1}</strong>
    {accessible && <p>{t('Travessia · 1 Cena', 'Crossing · 1 Scene')} · {advances
      ? t('+1 segmento', '+1 segment') : t('sem avanço', 'no clock advance')}
      {!exterior && t(' · risco de encontro', ' · encounter risk')}</p>}
    {door.door === 'closed' && <p>{t('Abrir não gasta tempo.', 'Opening takes no time.')}</p>}
    {door.door !== 'open' && <p>{t('Forçar ou usar gazua', 'Force or pick')} · {room.conclusion
      ? t('1 Cena', '1 Scene') : t('1 Cena e +1 segmento por tentativa', '1 Scene and +1 segment per attempt')}</p>}
  </div>
}

export function PassageList({ room, doors, selected, choose }: {
  room: Exploration; doors: GmToken[]; selected?: number; choose: (id: number) => void
}) {
  const t = useT()
  const name = usePassageName()
  if (!doors.length) return null
  return <section className="league-passages" aria-label={t('Passagens visíveis', 'Visible passages')}>
    <p>{t('Inspecionar é grátis. Mover no mapa custa 1 Cena (10 min)', 'Inspect for free. Moving on the map costs 1 Scene (10 min)')}
      {!room.conclusion && t(' e +1 segmento', ' and +1 segment')}.</p>
    <div className="league-party-actions">{doors.map((door) =>
      <Button key={door.id} variant="outlined" aria-pressed={selected === door.id} onClick={() => choose(door.id)}>
        {name(room, door)} · {door.x + 1}, {door.y + 1}
      </Button>)}</div>
    {doors.filter(({ id }) => leagueFrontier(room, id)).length > 1 &&
      <p>{t('Todas as saídas inexploradas têm as mesmas chances.', 'All unexplored exits have the same odds.')}</p>}
  </section>
}
