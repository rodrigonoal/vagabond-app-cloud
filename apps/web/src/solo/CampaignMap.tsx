import type { ReactNode } from 'react'
import { Flag } from 'lucide-react'
import { formatTravelDistance } from '@vagabond/domain/distance'
import { useLanguage, useT } from '../sheet/language'
import { activeMission, currentMissionGoal, geographicRoute, locationFor } from './engine'
import { IcemarkMap } from './IcemarkMap'
import { activeWolfMenaces, wolfMenaceDestination } from './icemark-wolf-menace'
import { activeMerchantRaids } from './icemark-merchant-raid'
import { treantDestination } from './icemark-treant'
import { herbArea } from './foraging'
import { icemarkLegUnits, icemarkLocationHex } from './icemark-world'
import type { SoloState } from './engine'

type MapProps = {
  state: SoloState; selected?: string; onTravel?: (id: string) => void; onPlace?: () => void
  overview?: boolean; blocked?: string; action?: ReactNode
}

export function RegionalMap({ state, selected, onTravel, onPlace, overview, blocked, action }: MapProps) {
  const t = useT()
  if (!state.current) return <IcemarkMap overview />
  return <section className="solo-regional" aria-label={t('Navegação da campanha', 'Campaign navigation')}>
    {state.geographicHome
      ? <GeographicMap state={state} selected={selected} onTravel={onTravel} overview={overview} />
      : <><IcemarkMap overview />
        {onPlace && <button className="text-button solo-place-on-map" type="button" onClick={onPlace}>
          {t('Posicionar locais no mapa', 'Place locations on the map')}</button>}</>}
    {blocked && <p className="solo-route-hint">{blocked}</p>}
    {action}
  </section>
}

function GeographicMap({ state, selected, onTravel, overview }: MapProps) {
  const t = useT()
  const english = useLanguage() === 'en'
  const mission = activeMission(state)
  const missionDestination = currentMissionGoal(state, mission)
  const pendingJourney = state.pending?.id === 'travel' ? state.pending : undefined
  const wolfDestination = activeWolfMenaces(state).map(wolfMenaceDestination)[0]
  const destination = state.travel?.target ?? pendingJourney?.target ?? (state.wildernessWander ? undefined
    : (icemarkLocationHex(selected) ? selected : undefined) ?? missionDestination ?? treantDestination(state) ?? activeMerchantRaids(state)[0]?.camp ?? wolfDestination)
  const target = locationFor(state, destination)
  const route = pendingJourney?.route ?? geographicRoute(state, destination)
  return <>
    <IcemarkMap position={state.current} route={route} missionDestination={missionDestination} overview={overview}
      findRoute={id => geographicRoute(state, id)} weather={state.weather} patrols={state.territorialPatrols}
      bridgeTolls={state.bridgeTolls} settlementVisits={state.settlementVisits} minute={state.minute}
      collectingArea={mission?.kind === 'herbs' && !mission.objectiveDone ? herbArea(mission.destination)
        : mission?.kind === 'ulrokRescue' && !mission.destination ? mission.range : undefined}
      mountainSearch={mission?.kind === 'ulrokRescue'}
      mappedTerrain={state.locations}
      lockedDestination={state.travel?.target} onTravel={state.wildernessWander ? undefined : onTravel}
      progress={state.travel && formatTravelDistance(state.travel.distance, english) + ' / ' + formatTravelDistance((route.length - 1) * icemarkLegUnits, english)} />
    {target && route.length > 1 && <dl className="solo-route-summary"><div><Flag size={16} aria-hidden="true" />
      <dt>{t('Destino', 'Destination')}</dt><dd>{t(...target.name)}
        <small>{state.travel && formatTravelDistance(state.travel.distance, english) + ' / '}{formatTravelDistance((route.length - 1) * icemarkLegUnits, english)}</small>
      </dd></div></dl>}
  </>
}
