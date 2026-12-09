import { dungeonDiscovery } from './icemark-world'
import { useId } from 'react'
import { ArrowRight, DoorClosed, MapPin } from 'lucide-react'
import { useT } from '../sheet/language'
import { ProgressClockFace } from '../sheet/ProgressClockFace'
import { sites } from './catalog'
import type { Text } from './catalog'
import { dungeonDanger, dungeonPassages, locationFor } from './engine'
import { roomFind } from './icemark-room-search'
import type { RoomSearch } from './icemark-room-search'
import { dungeonDangerNames } from './icemark-caverns'
import { ordinaryOverviewFor, passageNames, secretPassage, specialRoom, specialRoomSource, tensionSegments } from './icemark-dungeons'
import type { Location, SoloState } from './engine'

function revealedRoom(state: SoloState, place: Location) {
  const dungeon = place.dungeon
  const p = state.pending
  if (!dungeon || state.current !== place.id || !state.inside) return undefined
  if (dungeon.special) return state.room
  const unresolved = dungeon.rooms.findIndex(room => !room.cleared)
  if (p?.id === 'explore' && (p.face !== undefined || unresolved >= 0)) return unresolved < 0 ? dungeon.rooms.length : unresolved
  return state.room
}

export function DungeonMap({ place, state }: { place: Location; state: SoloState }) {
  const t = useT()
  const heading = useId()
  const dungeon = place.dungeon
  if (!dungeon) return null
  if (dungeon.special) {
    const entrance = specialRoom(place.id, dungeon.special.entrance, undefined, dungeonDiscovery(place))
    const ordinary = dungeon.special.cavern ?? dungeon.special.ruin ?? dungeon.special.palace ?? dungeon.special.temple
    const overview = ordinary && ordinaryOverviewFor(place.id, ordinary.overview)
    const here = state.current === place.id && state.inside
    const passages = here ? dungeonPassages(state) : []
    const danger = dungeonDanger(place)
    const filled = dungeon.special.tension?.filled ?? 0
    const segments = tensionSegments(danger)
    return <section className="solo-dungeon" aria-labelledby={heading}>
      <h3 id={heading}>{t('Planta descoberta', 'Revealed floor plan')}</h3>
      {overview && <strong>{t(...overview.title)}</strong>}
      {place.oneWayCave && <p className="quiet">{t('Saída para a superfície pela câmara final.', 'Exit to the surface through the final chamber.')}</p>}
      <p className="quiet">{t(...dungeonDangerNames[danger])} · {t('Tamanho restante', 'Size remaining')} {dungeon.special.dice}d6</p>
      <p className="solo-dungeon-tension"><ProgressClockFace filled={filled} segments={segments} />
        <span>{t('Tensão', 'Tension')} <strong>{filled}/{segments}</strong></span>
        {dungeon.special.tension?.doubleNext && <small>{t('Próximo avanço ×2', 'Next increase ×2')}</small>}</p>
      <ol className="solo-dungeon-plan">
        <li data-here={here && state.room === undefined}><DoorClosed size={16} aria-hidden="true" />
          <span>{t('Entrada', 'Entrance')} · {t(...entrance.title)}
            {dungeon.special.final === -1 && <small>{t('Câmara final', 'Final chamber')}</small>}
            {overview && !place.oneWayCave && <small>{t(...overview.entrance)}</small>}
            {dungeon.entranceRoom?.search && <SearchSummary search={dungeon.entranceRoom.search} />}</span>
        </li>
        {dungeon.rooms.map(({ face, path, search }, index) => <li key={index} data-here={here && state.room === index}>
          {here && state.room === index ? <MapPin size={16} aria-hidden="true" /> : <ArrowRight size={15} aria-hidden="true" />}
          <span>{index + 1} · {t(...specialRoom(place.id, face, path?.passage, dungeonDiscovery(place)).title)}
            {dungeon.special?.final === index && <small>{t('Câmara final', 'Final chamber')}</small>}
            <small>{path?.parent === undefined ? t('Da entrada', 'From the entrance') : t('Da sala', 'From room') + ' ' + (path.parent + 1)}
              {path && ' · ' + (path.passage === secretPassage ? t('Porta secreta', 'Secret door') : t('Passagem', 'Passage') + ' ' + (path.passage + 1))}</small>
            {search && <SearchSummary search={search} />}
          </span>
        </li>)}
      </ol>
      {passages.some(passage => passage.room === undefined) && <p className="quiet">
        {t('Saídas novas daqui', 'New exits from here')} · {passages.filter(passage => passage.room === undefined)
          .map(passage => passage.index === secretPassage ? passage.open ? t('Porta secreta aberta', 'Open secret door') : t('Porta secreta trancada', 'Locked secret door')
            : (passage.index + 1) + '. ' + t(...passageNames[passage.open ? 'open' : passage.kind])).join(' / ')}
      </p>}
      <small>Icemark · {specialRoomSource(place.id, dungeonDiscovery(place))}</small>
    </section>
  }
  const rooms: readonly Text[] = sites[dungeon.style]!.rooms
  const focus = revealedRoom(state, place)
  const known = Math.max(dungeon.rooms.length, focus === undefined ? 0 : focus + 1)
  const entrance = state.inside && state.current === place.id && focus === undefined
  const passage = known < rooms.length && (focus !== undefined || known === 0 || !dungeon.rooms.some(room => !room.cleared))

  return <section className="solo-dungeon" aria-labelledby={heading}>
    <h3 id={heading}>{t('Planta descoberta', 'Revealed floor plan')}</h3>
    <ol className="solo-dungeon-plan">
      <li data-here={entrance}><DoorClosed size={16} aria-hidden="true" />{t('Entrada', 'Entrance')}</li>
      {rooms.slice(0, known).map((name, index) => <li key={index} data-here={index === focus}>
        {index === focus ? <MapPin size={16} aria-hidden="true" /> : <ArrowRight size={15} aria-hidden="true" />}
        {t(...name)}{index === focus && <small>{t('Você está aqui', 'You are here')}</small>}
      </li>)}
      {passage && <li data-hidden="true"><DoorClosed size={16} aria-hidden="true" />{t('Passagem inexplorada', 'Unexplored passage')}</li>}
    </ol>
    <p className="quiet">{t('Salas descobertas', 'Revealed rooms')} · {known}</p>
  </section>
}

function SearchSummary({ search }: { search: RoomSearch }) {
  const t = useT()
  const find = roomFind(search.dice, search.secret, search.special)
  return <small>{find ? t(...find.detail) : t('Busca sem achados', 'Searched without finding anything')}</small>
}

export function Scene({ state }: { state: SoloState }) {
  const t = useT()
  const place = locationFor(state, state.current)
  if (!place) return null
  const traveling = locationFor(state, state.travel?.target)
  const room = place.dungeon && state.inside ? revealedRoom(state, place) : undefined
  const special = state.inside && place.dungeon?.special
  const currentRoom = room === undefined ? undefined : place.dungeon?.rooms[room]
  const ordinary = special && (special.cavern ?? special.ruin ?? special.palace ?? special.temple)
  const shape = special ? specialRoom(place.id, currentRoom?.face ?? special.entrance, currentRoom?.path?.passage, dungeonDiscovery(place)) : undefined
  const title: Text = shape ? shape.title
    : room === undefined ? place.name : sites[place.dungeon!.style]!.rooms[room] ?? place.name
  return <div className="solo-scene">
    <span>{state.inside ? t('Dungeon', 'Dungeon') : traveling ? t('Em viagem', 'Traveling')
      : place.kind === 'settlement' ? t('Assentamento', 'Settlement') : t('Região', 'Region')}
      {room !== undefined && ' · ' + t('Sala ', 'Room ') + String(room + 1).padStart(2, '0')}</span>
    <h3>{t(...title)}</h3>
    {shape?.description && ordinary && <p>{t(...shape.description)}</p>}
    {!state.inside && !traveling && <p>{t(...place.description)}</p>}
    {traveling && <p>{t('Em direção a ', 'Heading to ') + t(...traveling.name)}</p>}
  </div>
}

