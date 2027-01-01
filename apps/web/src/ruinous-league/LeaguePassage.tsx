import { ExpeditionGoals } from './ExpeditionGoals'
import type { Expedition } from './expedition-xp'
import Button from '@mui/material/Button'
import type { GmToken } from '@vagabond/domain/gm-table'
import { useT } from '../sheet/language'
import { isLeagueExteriorDoor, leaguePassage } from './exploration'
import type { Exploration, ExplorationCommand } from './exploration'
import { encounterDangerDice, explorationClockLimit } from './exploration-clock'
import { explorationCellIndex } from './exploration-visibility'
import { doorSilence } from './exploration-knock'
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
    case 'end-stone': return command.method !== 'needle'
    case 'breather': return !room.respiteRooms?.includes(room.current)
    case 'knock-roll': return !room.knock?.check
    case 'track-roll': return !room.tracking?.check
    case 'door-roll': return !room.check?.check
    case 'pickpocket-roll': return !room.pickpocket?.check
    case 'explore-move': case 'door-break': case 'container-search': case 'search-area':
    case 'armor-change': case 'read-scroll': case 'imbue-prepare': case 'explore-cure': return true
    default: return false
  }
}

function useDirection(room: Exploration) {
  const t = useT()
  const area = room.rooms.find(candidate => candidate.id === room.current)
  return (door: GmToken) => {
    if (!area) return ''
    if (door.y === 0) return t('Norte', 'North')
    if (door.x === area.columns - 1) return t('Leste', 'East')
    if (door.y === area.rows - 1) return t('Sul', 'South')
    if (door.x === 0) return t('Oeste', 'West')
    return ''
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

export function PassagePreview({ room, door, approaching }: { room: Exploration; door: GmToken; approaching?: boolean }) {
  const t = useT()
  const name = usePassageName()
  const direction = useDirection(room)
  const { exterior, accessible, advances, known } = passageInfo(room, door.id)
  const now = room.progress ?? 0
  const atDoor = now + Number(approaching && !room.conclusion)
  const locked = !room.conclusion && door.door === 'locked'
  const projected = atDoor + Number(locked) + Number(advances)
  const beforeCrossing = atDoor + Number(locked)
  const currentDice = encounterDangerDice(now)
  const dice = encounterDangerDice(projected)
  const tracked = room.tracks === 'found' && (room.tracksRoom === undefined ? !known : room.tracksRoom === known)
  return <div className="league-passage">
    <strong>{direction(door) && direction(door) + ' · '}{name(room, door)} · {door.x + 1}, {door.y + 1}</strong>
    {approaching && !room.conclusion && <strong>{atDoor >= explorationClockLimit
      ? t('Aproximar · 36/36 · Desabamento fatal', 'Approach · 36/36 · Lethal collapse')
      : t(`Aproximar · ${now} → ${atDoor}/36`, `Approach · ${now} → ${atDoor}/36`)}</strong>}
    {door.door !== 'open' && atDoor < explorationClockLimit && <>
      <p>{door.door === 'closed' ? t('Arrombar', 'Break') : t('Forçar ou usar gazua', 'Force or pick')} · {room.conclusion
        ? t('1 Cena', '1 Scene') : t(`1 Cena · ${atDoor} → ${atDoor + 1}/36 por tentativa`, `1 Scene · ${atDoor} → ${atDoor + 1}/36 per attempt`)}</p>
      {!room.conclusion && (atDoor + 1 >= explorationClockLimit
        ? <strong>{t('36/36 · Desabamento fatal', '36/36 · Lethal collapse')}</strong>
        : doorSilence(room, door.id) ? <strong>{t('Silêncio · sem teste de ruído', 'Mute · no noise check')}</strong>
        : (room.generatedEncounters || room.patrols?.some(p => p.room === room.current)) && <p>
          {locked ? t('Golpe ou falha com gazua · Ruído', 'Blow or failed pick · Noise') : t('Golpe · Ruído', 'Blow · Noise')} · {encounterDangerDice(atDoor + 1)}d6
          {t(' · risco de encontro', ' · encounter risk')}
        </p>)}
    </>}
    {accessible && beforeCrossing < explorationClockLimit && <p>{locked && t('Após destrancar · ', 'After unlocking · ')}{t('Travessia · 1 Cena', 'Crossing · 1 Scene')} · {advances
      ? t('+1 segmento', '+1 segment') : t('sem avanço', 'no clock advance')}
      {advances && <strong> · {beforeCrossing} → {projected}/36</strong>}
      {!exterior && projected < explorationClockLimit && t(' · risco de encontro', ' · encounter risk')}</p>}
    {accessible && beforeCrossing < explorationClockLimit && !exterior && (projected >= explorationClockLimit
      ? <strong>{t('Desabamento fatal', 'Lethal collapse')}</strong>
      : <p><strong>{dice !== currentDice && currentDice + 'd6 → '}{dice}d6</strong>{tracked
        ? t(' · Rastros encontrados. Os inimigos estarão surpresos.', ' · Tracks found. Enemies will be surprised.')
        : t(' · Um 1 em qualquer dado indica encontro. Outros eventos são possíveis.',
          ' · A 1 on any die means an encounter. Other events are possible.')}</p>)}
    {door.door === 'closed' && <p>{t('Abrir não gasta tempo.', 'Opening takes no time.')}</p>}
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

export function PassageList({ room, expedition, doors, selected, choose }: {
  room: Exploration; expedition?: Expedition; doors: GmToken[]; selected?: number; choose: (id: number) => void
}) {
  const t = useT()
  const name = usePassageName()
  const direction = useDirection(room)
  if (!doors.length) return null
  const route = routeToStairs(room, doors)
  return <section className="league-passages league-combat-controls league-decision" aria-label={t('Passagens visíveis', 'Visible passages')}>
    <div className="league-passage-title">
      <h3>{t('Passagens', 'Passages')} <small>{t('· Inspecione grátis', '· Inspect for free')}</small></h3>
      {expedition && <ExpeditionGoals expedition={expedition} />}
    </div>
    <div className="league-party-actions">{doors.map((door) =>
      <Button key={door.id} variant="outlined" aria-pressed={selected === door.id} onClick={() => choose(door.id)}>
        {direction(door) && <strong>{direction(door)}</strong>}
        <span>{name(room, door)} · {door.x + 1}, {door.y + 1}</span>
      </Button>)}</div>
    {route.length > 0 && <p>{t('Volta à escada', 'Back to the stairs')} · {route.join(' → ')}</p>}
    {doors.filter(({ id }) => leagueFrontier(room, id)).length > 1 &&
      <p>{t('Todas as saídas inexploradas têm as mesmas chances.', 'All unexplored exits have the same odds.')}</p>}
    <small>{t('Mover no mapa · 1 Cena (10 min)', 'Move on the map · 1 Scene (10 min)')}
      {!room.conclusion && t(' · +1 segmento', ' · +1 segment')}</small>
  </section>
}
