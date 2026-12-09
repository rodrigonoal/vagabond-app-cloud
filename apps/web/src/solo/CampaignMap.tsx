import type { ReactNode } from 'react'
import { ArrowRight, CloudSun, Flag, Footprints, MapPin, Mountain, Signpost } from 'lucide-react'
import { gmCellCenter, gmGridSize } from '@vagabond/domain/gm-grid'
import { formatTravelDistance } from '@vagabond/domain/distance'
import { useLanguage, useT } from '../sheet/language'
import { activeMission, currentMissionGoal, geographicRoute, locationFor, routeDestinations } from './engine'
import { IcemarkMap } from './IcemarkMap'
import { activeWolfMenaces, wolfMenaceDestination } from './icemark-wolf-menace'
import { activeMerchantRaids } from './icemark-merchant-raid'
import { treantDestination } from './icemark-treant'
import { herbArea } from './foraging'
import { icemarkLegUnits } from './icemark-world'
import type { SoloState } from './engine'
import { isStorm, weatherName } from './travel'

const columns = 7
const rows = 5
const { width, height } = gmGridSize(columns, rows, true)

// The authored routes converge at the crossing. Every edge in this graph is one travel leg.
export function routeTo(state: SoloState, destination?: string) {
  const { current } = state
  if (!current || !destination || current === destination) return []
  const neighbors = routeDestinations(state)
  if (neighbors.some(place => place.id === destination)) return [current, destination]
  const via = neighbors.find(place => routeDestinations(state, place.id).some(next => next.id === destination))
  return via ? [current, via.id, destination] : []
}

type MapProps = {
  state: SoloState; selected?: string; onTravel?: (id: string) => void; onInspect?: (id: string) => void; inspected?: string; blocked?: string; action?: ReactNode
}

export function RegionalMap(props: MapProps) {
  if (!props.state.current) return <IcemarkMap overview />
  return props.state.geographicHome ? <GeographicMap {...props} /> : <><IcemarkMap overview /><SchematicMap {...props} /></>
}

function GeographicMap({ state, selected, onTravel, blocked, action }: MapProps) {
  const t = useT()
  const english = useLanguage() === 'en'
  const mission = activeMission(state)
  const pendingDestination = state.pending?.id === 'forage' || state.pending?.id === 'event' ? undefined : state.pending?.target
  const wolfDestination = activeWolfMenaces(state).map(wolfMenaceDestination)[0]
  const destination = state.travel?.target ?? pendingDestination ?? (state.wildernessWander ? undefined
    : selected ?? currentMissionGoal(state, mission) ?? treantDestination(state) ?? activeMerchantRaids(state)[0]?.camp ?? wolfDestination)
  const target = locationFor(state, destination)
  const route = geographicRoute(state, destination)
  return <section className="solo-regional" aria-label={t('Navegação da campanha', 'Campaign navigation')}>
    <IcemarkMap position={state.current} route={route} weather={state.weather} patrols={state.territorialPatrols}
      bridgeTolls={state.bridgeTolls} settlementVisits={state.settlementVisits} minute={state.minute}
      collectingArea={mission?.kind === 'herbs' && !mission.objectiveDone ? herbArea(mission.destination)
        : mission?.kind === 'ulrokRescue' && !mission.destination ? mission.range : undefined}
      mountainSearch={mission?.kind === 'ulrokRescue'}
      mappedTerrain={state.locations.filter(place => place.terrain || place.destroyedMonolith || place.discoveredRuin || place.discoveredCavern)}
      lockedDestination={state.travel?.target} onTravel={state.wildernessWander ? undefined : onTravel}
      progress={state.travel && formatTravelDistance(state.travel.distance, english) + ' / ' + formatTravelDistance((route.length - 1) * icemarkLegUnits, english)} />
    {target && route.length > 1 && <dl className="solo-route-summary"><div><Flag size={16} aria-hidden="true" />
      <dt>{t('Destino', 'Destination')}</dt><dd>{t(...target.name)}
        <small>{state.travel && formatTravelDistance(state.travel.distance, english) + ' / '}{formatTravelDistance((route.length - 1) * icemarkLegUnits, english)}</small>
      </dd></div></dl>}
    {blocked && <p className="solo-route-hint">{blocked}</p>}
    {action}
  </section>
}

function SchematicMap({ state, selected, onTravel, onInspect, inspected, blocked, action }: MapProps) {
  const t = useT()
  const english = useLanguage() === 'en'
  const current = locationFor(state, state.current)
  const mission = activeMission(state)
  const goal = locationFor(state, currentMissionGoal(state, mission))
  const chosen = locationFor(state, state.travel?.target ?? (state.pending?.id === 'travel' ? state.pending.target : selected))
  const path = routeTo(state, chosen?.id ?? goal?.id)
  const missionPath = routeTo(state, goal?.id)
  const next = locationFor(state, path[1])
  const neighbors = routeDestinations(state).filter(place => !state.travel || state.travel.target === place.id)
  const sites = [...new Set([goal?.id, current?.id, next?.id, chosen?.id])]
    .filter(id => id !== 'wayside-ruins' && locationFor(state, id)?.kind === 'site')
  const siteCells = [{ x: 4, y: 2 }, { x: 3, y: 3 }, { x: 2, y: 1 }]
  const points = [
    { id: 'home', cell: { x: 2, y: 2 } }, { id: 'crossing', cell: { x: 3, y: 2 } },
    { id: 'wayside-ruins', cell: { x: 3, y: 1 } },
    ...sites.map((id, i) => ({ id, cell: siteCells[i]! })),
  ].flatMap(node => {
    const place = locationFor(state, node.id)
    return place ? [{ ...gmCellCenter(node.cell, true), place }] : []
  })
  const edges = points.flatMap((from, i) => points.slice(i + 1).filter(to =>
    routeDestinations(state, from.place.id).some(place => place.id === to.place.id)).map(to => ({ from, to })))
  const originPin = points.find(pin => pin.place.id === current?.id)
  const nextPin = points.find(pin => pin.place.id === next?.id)
  const progress = state.travel && originPin && nextPin ? {
    x: originPin.x + (nextPin.x - originPin.x) * state.travel.distance / 6,
    y: originPin.y + (nextPin.y - originPin.y) * state.travel.distance / 6,
  } : undefined
  const position = (x: number, y: number) => ({ left: x / width * 100 + '%', top: y / height * 100 + '%' })
  const graph = <div className="solo-map-graphic" style={{ aspectRatio: width / height }}>
    <svg viewBox={`0 0 ${width} ${height}`} className="solo-map-path" aria-hidden="true">
      {edges.map(({ from, to }) => {
        const ids = [from.place.id, to.place.id]
        const connects = (route: string[]) => ids.every(id => route.includes(id))
        return <line key={ids.join('/')} x1={from.x} x2={to.x} y1={from.y} y2={to.y}
          data-route={connects(path) ? 'selected' : connects(missionPath) ? 'mission' : undefined} />
      })}
    </svg>
    {points.map(({ x, y, place }) => {
      const here = place.id === current?.id
      const kind = here && !progress ? 'here' : place.id === goal?.id ? 'goal' : place.id === next?.id ? 'next' : 'known'
      const Icon = kind === 'here' ? MapPin : kind === 'goal' ? Flag : kind === 'next' ? Signpost : undefined
      const canChoose = onTravel && neighbors.some(item => item.id === place.id)
      const weather = state.weather.filter(effect => effect.affected.includes(place.id))
      const difficult = place.hazardous || weather.some(effect => isStorm(effect.code))
      const label = [t(...place.name), ...(difficult ? [t('Terreno difícil', 'Difficult terrain')] : []),
        ...weather.map(effect => t(...weatherName(effect)))].join(' · ')
      const status = (difficult || weather.length > 0) ? <span className="solo-map-pin-conditions" aria-hidden="true">
        {difficult && <Mountain size={13} />}{weather.length > 0 && <CloudSun size={13} />}</span> : undefined
      const select = onInspect ?? (canChoose ? onTravel : undefined)
      return select
        ? <button className="solo-map-pin" type="button" key={place.id} data-marker={kind} style={position(x, y)}
          aria-label={(onInspect ? t('Consultar ', 'Inspect ') : t('Planejar viagem para ', 'Plan travel to ')) + t(...place.name)}
          aria-pressed={onInspect ? place.id === inspected : undefined} title={label} onClick={() => select(place.id)}>
          {Icon && <Icon aria-hidden="true" size={14} />}{status}</button>
        : <span className="solo-map-pin" key={place.id} data-marker={kind} style={position(x, y)} title={label} aria-hidden="true">
          {Icon && <Icon size={14} />}{status}</span>
    })}
    {progress && <span className="solo-map-pin" data-marker="here" style={position(progress.x, progress.y)} aria-hidden="true"><Footprints size={14} /></span>}
  </div>
  return <section className="solo-regional" aria-label={t('Navegação da campanha', 'Campaign navigation')}>
    <details className="solo-schematic-routes" open={onInspect ? true : undefined}>
      <summary>{t('Rotas esquemáticas', 'Schematic routes')}</summary>
      <p className="quiet">{t('Os locais desta campanha têm conexões próprias, sem coordenadas em Icemark.',
        'This campaign has its own connected locations, without coordinates in Icemark.')}</p>
      {graph}
    </details>
    <dl className="solo-route-summary">
      <div><MapPin size={16} aria-hidden="true" /><dt>{state.travel ? t('Em viagem', 'Traveling') : t('Você está', 'You are here')}</dt>
        <dd>{current ? t(...current.name) : t('Local por descobrir', 'Undiscovered location')}{state.travel && chosen && <>
          <ArrowRight size={13} aria-hidden="true" />{t(...chosen.name)}
          <small>{formatTravelDistance(state.travel.distance, english)} / {formatTravelDistance(6, english)}</small>
        </>}</dd></div>
      {next && !state.travel && <div><Signpost size={16} aria-hidden="true" /><dt>{t('Próximo trecho', 'Next leg')}</dt><dd>{t(...next.name)}</dd></div>}
      {goal && <div><Flag size={16} aria-hidden="true" /><dt>{mission?.objectiveDone ? t('Entrega da missão', 'Mission turn-in') : t('Destino da missão', 'Mission destination')}</dt>
        <dd>{t(...goal.name)}{current?.id === goal.id && <small>{t('Você já chegou', 'You have arrived')}</small>}</dd></div>}
    </dl>
    {blocked && <p className="solo-route-hint">{blocked}</p>}
    {action}
    {onTravel && neighbors.length > 0 && <div className="solo-route-options">
      <strong>{state.travel ? t('Continuar viagem', 'Continue traveling') : t('Para onde viajar?', 'Where to travel?')}</strong>
      {neighbors.map(place => <button className="button" type="button" key={place.id} onClick={() => onTravel(place.id)}>
        {t('Ir para ', 'Go to ') + t(...place.name)}<ArrowRight size={15} aria-hidden="true" />
      </button>)}
    </div>}
  </section>
}

