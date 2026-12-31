import Button from '@mui/material/Button'
import type { GmToken } from '@vagabond/domain/gm-table'
import { useT } from '../sheet/language'
import { isLeagueExteriorDoor, leaguePassage } from './exploration'
import type { Exploration, ExplorationCommand } from './exploration'
import { encounterDangerDice, explorationClockLimit } from './exploration-clock'
import { explorationCellIndex } from './exploration-visibility'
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
  const { exterior, accessible, advances, known } = passageInfo(room, door.id)
  const now = room.progress ?? 0
  const projected = now + Number(advances)
  const currentDice = encounterDangerDice(now)
  const dice = encounterDangerDice(projected)
  const tracked = room.tracks === 'found' && (room.tracksRoom === undefined ? !known : room.tracksRoom === known)
  return <div className="league-passage">
    <strong>{name(room, door)} · {door.x + 1}, {door.y + 1}</strong>
    {accessible && <p>{t('Travessia · 1 Cena', 'Crossing · 1 Scene')} · {advances
      ? t('+1 segmento', '+1 segment') : t('sem avanço', 'no clock advance')}
      {!exterior && projected < explorationClockLimit && t(' · risco de encontro', ' · encounter risk')}</p>}
    {accessible && !exterior && (projected >= explorationClockLimit
      ? <strong>{t('36/36 · Desabamento fatal', '36/36 · Lethal collapse')}</strong>
      : <p><strong>{dice !== currentDice && currentDice + 'd6 → '}{dice}d6</strong>{tracked
        ? t(' · Rastros encontrados. Os inimigos estarão surpresos.', ' · Tracks found. Enemies will be surprised.')
        : t(' · Um resultado 1 em qualquer dado indica encontro. Outros eventos ainda podem ocorrer.',
          ' · A 1 on any die signals an encounter. Other events can still occur.')}</p>)}
    {door.door === 'closed' && <p>{t('Abrir não gasta tempo.', 'Opening takes no time.')}</p>}
    {door.door !== 'open' && <p>{t('Forçar ou usar gazua', 'Force or pick')} · {room.conclusion
      ? t('1 Cena', '1 Scene') : t('1 Cena e +1 segmento por tentativa', '1 Scene and +1 segment per attempt')}</p>}
  </div>
}

// Traverse discovered connections only. Never infer a shortcut through a secret door.
function routeToStairs(room: Exploration, visibleDoors: GmToken[]) {
  if (!room.entry || room.entry.room === room.current) return []
  const known = new Set(room.visited)
  const links = new Map<number, number[]>()
  for (const pair of room.passages) {
    if (!pair.every(end => {
      if (end.room === room.current) return visibleDoors.some(door => door.id === end.door)
      const area = room.rooms.find(r => r.id === end.room)
      const door = area?.tokens.find(t => t.id === end.door)
      return known.has(end.room) && area && door && door.publication?.visible !== false
        && (!room.fog || room.fog[area.id]?.includes(explorationCellIndex(area.columns, door)))
    })) continue
    const [a, b] = pair
    links.set(a.room, [...links.get(a.room) ?? [], b.room])
    links.set(b.room, [...links.get(b.room) ?? [], a.room])
  }
  const queue = [[room.current]]
  const seen = new Set([room.current])
  for (const path of queue) {
    for (const next of links.get(path[path.length - 1]) ?? []) {
      if (seen.has(next)) continue
      if (next === room.entry.room) return [...path.slice(1), next]
      seen.add(next)
      queue.push([...path, next])
    }
  }
  return []
}

export function PassageList({ room, doors, selected, choose }: {
  room: Exploration; doors: GmToken[]; selected?: number; choose: (id: number) => void
}) {
  const t = useT()
  const name = usePassageName()
  if (!doors.length) return null
  const route = routeToStairs(room, doors)
  return <section className="league-passages" aria-label={t('Passagens visíveis', 'Visible passages')}>
    <p>{t('Inspecionar é grátis. Mover no mapa custa 1 Cena (10 min)', 'Inspect for free. Moving on the map costs 1 Scene (10 min)')}
      {!room.conclusion && t(' e +1 segmento', ' and +1 segment')}.</p>
    <div className="league-party-actions">{doors.map((door) =>
      <Button key={door.id} variant="outlined" aria-pressed={selected === door.id} onClick={() => choose(door.id)}>
        {name(room, door)} · {door.x + 1}, {door.y + 1}
      </Button>)}</div>
    {route.length > 0 && <p>{t('Volta à escada', 'Back to the stairs')} · {route.join(' → ')}</p>}
    {doors.filter(({ id }) => leagueFrontier(room, id)).length > 1 &&
      <p>{t('Todas as saídas inexploradas têm as mesmas chances.', 'All unexplored exits have the same odds.')}</p>}
  </section>
}
