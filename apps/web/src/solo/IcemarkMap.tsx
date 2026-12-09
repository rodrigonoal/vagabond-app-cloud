import { createContext, memo, useCallback, useContext, useId, useLayoutEffect, useRef, useState } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import { CloudSun, Crosshair, Flag, Landmark, Leaf, MapPin, Maximize2, Minus, Mountain, Plus, Route, Swords } from 'lucide-react'
import { PlayDialog } from '../sheet/PlayDialog'
import { useLanguage, useT } from '../sheet/language'
import { calendar } from './engine'
import map from './maps/icemark.webp'
import preview from './maps/icemark-preview.webp'
import { icemarkCenter, icemarkControl, icemarkDistance, icemarkGridPath, icemarkHexAt, icemarkHexes, icemarkHexKilometers, icemarkHexLabel,
  icemarkInReview, icemarkMeasurements, icemarkNeighbors, icemarkPageSize, icemarkPolygon, icemarkPrintedRows, icemarkRasterSize, readIcemarkHex } from './icemark-geometry'
import type { IcemarkHex, MapPoint } from './icemark-geometry'
import { icemarkTerritory, territories } from './icemark-territories'
import { dungeonDiscovery, icemarkDifficultTerrain, icemarkLocationId, icemarkLocationHex, icemarkOrigins, icemarkPlace, knownIcemarkPlaces, ordinaryDungeonType, verifiedMountainHexes } from './icemark-world'

import type { Location, SoloState } from './engine'
import { isStorm, weatherName } from './travel'
import { tunnelRoutes } from './icemark-tunnels'
import { shatteredMonolith } from './cursed-site'

const zoomLevels = [1, 2, 3, 4, 6, 8, 12]
const detailLevel = zoomLevels.indexOf(6)
const { width: pageWidth, height: pageHeight } = icemarkPageSize
const { width: imageWidth } = icemarkRasterSize
const pageViewBox = `0 0 ${pageWidth} ${pageHeight}`
const mappedDifficult = icemarkDifficultTerrain

function pagePoint(hex: IcemarkHex) {
  const { x, y } = icemarkCenter(hex)
  return { x: x / pageWidth, y: y / pageHeight }
}

function IcemarkRouteLine({ route }: { route: IcemarkHex[] }) {
  if (route.length < 2) return null
  const points = route.map(hex => {
    const { x, y } = icemarkCenter(hex)
    return x + ',' + y
  }).join(' ')
  return <g className="solo-icemark-route-line">
    <polyline points={points} vectorEffect="non-scaling-stroke" />
    <polyline points={points} vectorEffect="non-scaling-stroke" />
  </g>
}

function IcemarkGrid({ overPaper = false }: { overPaper?: boolean }) {
  return <path className="solo-icemark-grid" d={icemarkGridPath} fill="none"
    data-over-paper={overPaper || undefined} vectorEffect={overPaper ? 'non-scaling-stroke' : undefined} />
}

function regionalViewBox(current: IcemarkHex, waypoints: IcemarkHex[], overview: boolean) {
  const aspect = overview ? 195 / 114 : 4 / 3
  const points = [current, ...waypoints].map(icemarkCenter)
  const xs = points.map(({ x }) => x)
  const ys = points.map(({ y }) => y)
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys)
  const extent = Math.min(pageWidth, Math.max(overview ? 195 : 116, right - left + 36, (bottom - top + 36) * aspect))
  const height = extent / aspect
  const midX = (left + right) / 2, midY = (top + bottom) / 2
  const x = Math.max(0, Math.min(pageWidth - extent, midX - extent / 2))
  const y = Math.max(0, Math.min(pageHeight - height, midY - height / 2))
  return bottom - top + 36 > height ? pageViewBox : [x, y, extent, height].join(' ')
}

function MapPinAt({ hex, kind, icon: Icon, label, blocked }: {
  hex: IcemarkHex; kind: string; icon: typeof MapPin; label?: string; blocked?: boolean
}) {
  const { x, y } = icemarkCenter(hex)
  const radius = kind === 'position' || kind === 'goal' || kind === 'mission' ? 5.2 : 3.2
  return <g className="solo-icemark-pin" data-pin={kind} data-blocked={blocked} data-hex={icemarkHexLabel(hex)}
    transform={`translate(${x} ${y})`}>
    {label && <title>{label}</title>}
    <circle r={radius} />
    <Icon x={-radius * .65} y={-radius * .65} size={radius * 1.3} />
  </g>
}

const CalibrationMarks = memo(function CalibrationMarks() {
  const { x, y } = icemarkMeasurements.origin
  return <g className="solo-icemark-calibration">
    <path d={icemarkGridPath} fill="none" vectorEffect="non-scaling-stroke" />
    {icemarkHexes.map(hex => {
      const { x, y } = icemarkCenter(hex)
      const label = icemarkHexLabel(hex)
      return <g key={label} data-calibration-hex={label}>
        <circle cx={x} cy={y} r={.9} />
        <text x={x} y={y + 4.3}>{label}</text>
      </g>
    })}
    <path d={`M${x - 5},${y}h10M${x},${y - 5}v10`} vectorEffect="non-scaling-stroke" data-grid-origin />
  </g>
})

const MapSelection = createContext<ReturnType<typeof useState<IcemarkHex>> | undefined>(undefined)

export function IcemarkMapSelection({ children }: { children: ReactNode }) {
  const selection = useState<IcemarkHex>()
  return <MapSelection.Provider value={selection}>{children}</MapSelection.Provider>
}

export function useSelectedIcemarkHex() {
  return useContext(MapSelection)?.[0]
}

function pointerHex(element: SVGSVGElement, clientX: number, clientY: number) {
  const matrix = element.getScreenCTM()
  return matrix ? icemarkHexAt(new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse())) : undefined
}

export function IcemarkMap({ position, route = [], lockedDestination, missionDestination, progress, onTravel, onStart, findRoute, weather = [], mappedTerrain = [], collectingArea = [], mountainSearch = false, patrols, bridgeTolls, settlementVisits, minute = 0, overview = false }: {
  position?: string; route?: string[]; lockedDestination?: string; progress?: string; onTravel?: (id: string) => void; onStart?: (id: string) => void; overview?: boolean
  missionDestination?: string; findRoute?: (id: string) => string[]
  weather?: SoloState['weather']; mappedTerrain?: Location[]; collectingArea?: string[]; mountainSearch?: boolean
  patrols?: SoloState['territorialPatrols']; bridgeTolls?: SoloState['bridgeTolls']; settlementVisits?: SoloState['settlementVisits']; minute?: number
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const [open, setOpen] = useState(false)
  const [level, setLevel] = useState(0)
  const [showOriginal, setShowOriginal] = useState(true)
  const [showGrid, setShowGrid] = useState(true)
  const [showNeighbors, setShowNeighbors] = useState(false)
  const [calibrating, setCalibrating] = useState(false)
  const localSelection = useState<IcemarkHex>()
  const [selected, setSelected] = useContext(MapSelection) ?? localSelection
  const [coordinate, setCoordinate] = useState(() => selected ? icemarkHexLabel(selected) : '')
  const [hovered, setHovered] = useState<IcemarkHex>()
  const [origin, setOrigin] = useState<IcemarkHex>()
  const [invalid, setInvalid] = useState(false)
  const [previewingSelection, setPreviewingSelection] = useState(false)
  const viewport = useRef<HTMLDivElement>(null)
  const mapCanvas = useRef<SVGSVGElement>(null)
  const previewCanvas = useRef<SVGSVGElement>(null)
  const hatch = useId()
  const center = useRef<MapPoint | undefined>(undefined)
  const drag = useRef<{ id: number; x: number; y: number; left: number; top: number } | undefined>(undefined)
  const moved = useRef(false)
  const title = t('Mapa de Icemark', 'Map of Icemark')
  const withCoordinate = (name: string, label: string) => name.endsWith(label) ? name : name + ' · ' + label
  const zoom = zoomLevels[level]!
  const label = selected && icemarkHexLabel(selected)
  const control = label ? icemarkControl.get(label) : undefined
  const review = label ? icemarkInReview.get(label) : undefined
  const current = icemarkLocationHex(position)
  const mappedPlace = (id?: string) => mappedTerrain.find(entry => entry.id === id) ?? icemarkPlace(id)
  const discoveries = mappedTerrain.filter(entry => icemarkLocationHex(entry.id) && dungeonDiscovery(entry))
  const knownPatrols = Object.keys(patrols ?? {}).flatMap(id => {
    const hex = icemarkLocationHex(id)
    return hex ? [hex] : []
  })
  const bridgePins = Object.entries(bridgeTolls ?? {}).flatMap(([site, status]) => {
    const hex = icemarkLocationHex(site)
    return hex ? [{ hex, cleared: status === 'cleared' }] : []
  })
  const mapPlaces = [...new Map([...knownIcemarkPlaces, ...mappedTerrain.filter(entry => icemarkLocationHex(entry.id)
    && (entry.kind === 'settlement' || dungeonDiscovery(entry) || entry.placed))].map(entry => [entry.id, entry])).values()]
  const here = mappedPlace(position)
  const selectedId = selected && icemarkLocationId(selected)
  const place = mappedPlace(selectedId)
  const territory = place?.realm === 'dwarven' ? 'dwarf' : place?.realm ?? (selected && icemarkTerritory(selected))
  const dungeon = ordinaryDungeonType(selectedId, dungeonDiscovery(place))
  const connectedGates = tunnelRoutes(selectedId)
  const selectedWeather = weather.filter(effect => selectedId && effect.affected.includes(selectedId))
  const weatherHexes = new Set(weather.flatMap(effect => effect.affected))
  const mistHexes = new Set(weather.filter(effect => effect.mist).flatMap(effect => effect.affected))
  const collecting = new Set(collectingArea)
  const areaLabel = mountainSearch ? t('Busca nas montanhas', 'Mountain search') : t('Área de coleta', 'Gathering area')
  const difficult = new Set([
    ...mappedDifficult,
    ...(mountainSearch ? verifiedMountainHexes : []),
    ...mappedTerrain.filter(entry => entry.hazardous).map(entry => entry.id),
    ...weather.flatMap(effect => isStorm(effect.code) ? effect.affected : []),
  ])
  const marked = new Set([...difficult, ...weatherHexes])
  const localWeather = weather.filter(effect => position && effect.affected.includes(position))
  const localDifficult = position && difficult.has(position)
  const entryClosed = (id: string) => (settlementVisits?.[id]?.entryClosedUntil ?? 0) > minute
  const visit = selectedId ? settlementVisits?.[selectedId] : undefined
  const bridge = selectedId ? bridgeTolls?.[selectedId] : undefined
  const travelSelection = !!(onTravel && selectedId && !entryClosed(selectedId) && (lockedDestination ? lockedDestination === selectedId : position !== selectedId))
  const startSelection = !!(onStart && icemarkOrigins.some(item => item.id === selectedId))
  const measureFrom = origin ?? current
  const steps = measureFrom && selected ? icemarkDistance(measureFrom, selected) : undefined
  const activeRoute = open && previewingSelection && selectedId && travelSelection && !lockedDestination && findRoute
    ? findRoute(selectedId) : route
  const currentStep = position ? activeRoute.indexOf(position) : -1
  const remainingRoute = currentStep > 0 ? activeRoute.slice(currentStep) : activeRoute
  const routeHexes = remainingRoute.flatMap(id => icemarkLocationHex(id) ?? [])
  const nextHex = routeHexes[1]
  const target = routeHexes.length > 1 ? routeHexes.at(-1) : undefined
  const destination = target && mappedPlace(icemarkLocationId(target))
  const missionHex = icemarkLocationHex(missionDestination)

  const centerViewport = useCallback(({ x, y }: MapPoint) => {
    const frame = viewport.current
    const canvas = mapCanvas.current
    if (!frame || !canvas) return false
    const bounds = frame.getBoundingClientRect()
    const picture = canvas.getBoundingClientRect()
    if (!frame.clientWidth || !frame.clientHeight || !picture.width || !picture.height) return false
    frame.scrollBy({
      left: picture.left - bounds.left - frame.clientLeft + x * picture.width - frame.clientWidth / 2,
      top: picture.top - bounds.top - frame.clientTop + y * picture.height - frame.clientHeight / 2,
      behavior: 'instant',
    })
    return true
  }, [])
  const applyCenter = useCallback(() => {
    if (center.current && centerViewport(center.current)) center.current = undefined
  }, [centerViewport])
  const attachViewport = useCallback((frame: HTMLDivElement | null) => {
    viewport.current = frame
    if (!frame) return
    const paint = requestAnimationFrame(applyCenter)
    return () => {
      cancelAnimationFrame(paint)
      viewport.current = null
    }
  }, [applyCenter])
  const focusHex = (hex: IcemarkHex) => {
    if (level < detailLevel) {
      center.current = pagePoint(hex)
      setLevel(detailLevel)
    } else centerViewport(pagePoint(hex))
  }
  const selectHex = (hex: IcemarkHex) => {
    setSelected(hex)
    setCoordinate(icemarkHexLabel(hex))
    setInvalid(false)
    setPreviewingSelection(true)
  }

  const frameRoute = () => {
    const frame = viewport.current
    if (!frame || !target) return
    const points = routeHexes.map(icemarkCenter)
    const xs = points.map(point => point.x)
    const ys = points.map(point => point.y)
    const left = Math.min(...xs), right = Math.max(...xs)
    const top = Math.min(...ys), bottom = Math.max(...ys)
    const availableWidth = Math.min(frame.clientWidth * pageWidth / (right - left + 55),
      frame.clientHeight * pageWidth / (bottom - top + 55))
    const baseWidth = Math.min(frame.clientWidth, frame.clientHeight * pageWidth / pageHeight)
    const next = Math.max(0, zoomLevels.findLastIndex(scale => Math.min(baseWidth * scale, imageWidth) <= availableWidth))
    const midpoint = { x: (left + right) / (2 * pageWidth), y: (top + bottom) / (2 * pageHeight) }
    if (level === next) centerViewport(midpoint)
    else {
      center.current = midpoint
      setLevel(next)
    }
  }

  const changeZoom = (next: number) => {
    const frame = viewport.current
    const picture = mapCanvas.current?.getBoundingClientRect()
    if (frame && picture) {
      const visible = frame.getBoundingClientRect()
      center.current = {
        x: (visible.left + frame.clientWidth / 2 - picture.left) / picture.width,
        y: (visible.top + frame.clientHeight / 2 - picture.top) / picture.height,
      }
    }
    setLevel(next)
  }

  useLayoutEffect(applyCenter, [level, applyCenter])

  const openMap = (focus = selected ?? current, fromHex = false) => {
    setHovered(undefined)
    setPreviewingSelection(fromHex)
    if (focus) center.current = pagePoint(focus)
    setLevel(focus ? detailLevel : 0)
    setOpen(true)
  }

  const trackHover = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerType === 'touch' || event.buttons) return
    const hex = pointerHex(event.currentTarget, event.clientX, event.clientY)
    setHovered(previous => previous?.column === hex?.column && previous?.row === hex?.row ? previous : hex)
  }
  const previewWaypoints = overview ? [...routeHexes, ...(selected ? [selected] : [])] : routeHexes.slice(0, 5)
  const previewView = current ? regionalViewBox(current, previewWaypoints, overview) : pageViewBox
  const boardLayers = (expanded: boolean) => <>
    <defs><pattern id={hatch + expanded} width="3.5" height="3.5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
      <line className="solo-icemark-inset-hatch" x1="0" y1="0" x2="0" y2="3.5" />
    </pattern><clipPath id={hatch + '-print-' + expanded}>
      <rect x="0" y={icemarkPrintedRows.top} width={pageWidth} height={icemarkPrintedRows.bottom - icemarkPrintedRows.top} />
    </clipPath></defs>
    <image href={expanded || current ? map : preview} width={pageWidth} height={pageHeight} preserveAspectRatio="none"
      data-hidden={expanded && !showOriginal && !calibrating || undefined} role={expanded ? 'img' : undefined}
      aria-label={expanded ? t('Mapa colorido de Icemark com regiões, cidades, fortalezas, portões e rotas.',
        'Colour map of Icemark with regions, cities, fortresses, gates, and roads.') : undefined} />
    <g className="solo-icemark-route-overlay" aria-hidden="true" clipPath={`url(#${hatch}-print-${expanded})`}>
      {(!expanded || showGrid) && <IcemarkGrid overPaper={expanded && !showOriginal && !calibrating} />}
      {[...marked].map(id => {
        const hex = icemarkLocationHex(id)
        if (!hex) return null
        const points = icemarkPolygon(hex)
        return <g key={id} className="solo-icemark-effect" data-hex={icemarkHexLabel(hex)}
          data-difficult={difficult.has(id) || undefined} data-weather={weatherHexes.has(id) || undefined}
          data-mist={mistHexes.has(id) || undefined}>
          {weatherHexes.has(id) && <polygon className="solo-icemark-weather" points={points} />}
          {difficult.has(id) && <polygon fill={`url(#${hatch + expanded})`} points={points} />}
        </g>
      })}
      {[...collecting].map(id => {
        const hex = icemarkLocationHex(id)
        return hex && <polygon className="solo-icemark-collecting" key={id} points={icemarkPolygon(hex)} vectorEffect="non-scaling-stroke" />
      })}
      {mappedTerrain.map(place => {
        const hex = place.visited && icemarkLocationHex(place.id)
        return hex && <polygon key={place.id} className="solo-icemark-hex" data-visited="true" points={icemarkPolygon(hex)} />
      })}
      {routeHexes.map((hex, index) => <polygon key={icemarkHexLabel(hex)} className="solo-icemark-hex" data-route="true"
        data-route-hex={icemarkHexLabel(hex)} data-next={index === 1 || undefined} points={icemarkPolygon(hex)} />)}
      <IcemarkRouteLine route={routeHexes} />
      {current && <polygon className="solo-icemark-hex" data-current="true" points={icemarkPolygon(current)} />}
      {selected && showNeighbors && icemarkNeighbors(selected).map(hex => <polygon key={icemarkHexLabel(hex)}
        className="solo-icemark-hex" data-hex={icemarkHexLabel(hex)} points={icemarkPolygon(hex)} />)}
      {selected && <polygon className="solo-icemark-hex" data-hex={label} data-selected="true"
        points={icemarkPolygon(selected)} vectorEffect="non-scaling-stroke" />}
      {hovered && open === expanded && <polygon className="solo-icemark-hex" data-hovered={icemarkHexLabel(hovered)}
        points={icemarkPolygon(hovered)} vectorEffect="non-scaling-stroke" />}
      {mapPlaces.filter(site => site.kind === 'settlement' || site.placed || dungeonDiscovery(site)).map(site => {
        const hex = icemarkLocationHex(site.id)!
        return <MapPinAt key={site.id} hex={hex} label={t(...site.name)}
          kind={dungeonDiscovery(site) ? 'discovery' : site.kind === 'settlement' ? 'settlement' : 'placed'}
          icon={site.discoveredCavern ? Mountain : site.kind === 'outdoors' ? MapPin : Landmark} />
      })}
      {knownPatrols.map(hex => <MapPinAt key={icemarkHexLabel(hex)} hex={hex} kind="patrol" icon={Swords}
        label={t('Bando aguardando no hexágono', 'Warband waiting in this hex')} />)}
      {bridgePins.map(({ hex, cleared }) => <MapPinAt key={icemarkHexLabel(hex)} hex={hex} kind="bridge" icon={Route}
        blocked={!cleared} label={cleared ? t('Ponte liberada', 'Bridge cleared') : t('Ponte bloqueada pelos Skulkrins', 'Bridge blocked by the Skulkrin')} />)}
      {missionHex && missionDestination !== position && (!target || icemarkLocationId(target) !== missionDestination)
        && <MapPinAt hex={missionHex} kind="mission" icon={Flag} />}
      {target && <MapPinAt hex={target} kind="goal" icon={Flag} />}
      {current && <MapPinAt hex={current} kind="position" icon={MapPin} />}
      {expanded && calibrating && <CalibrationMarks />}
    </g>
    {expanded && calibrating && <rect className="solo-icemark-calibration-bounds" x=".5" y=".5"
      width={pageWidth - 1} height={pageHeight - 1} vectorEffect="non-scaling-stroke" aria-hidden="true" />}
  </>

  return <>
    <div className="solo-icemark" data-regional={!!current} data-overview={overview || undefined}>
      <div className="solo-icemark-preview-wrap">
        <button className="solo-icemark-preview" type="button" onClick={event => {
          const direct = event.detail && previewCanvas.current && pointerHex(previewCanvas.current, event.clientX, event.clientY)
          if (direct) { selectHex(direct); openMap(direct, true) }
          else openMap()
        }} aria-label={t('Abrir mapa de Icemark', 'Open Icemark map')}>
          <svg ref={previewCanvas} className={current ? 'solo-icemark-inset' : 'solo-icemark-overview'} viewBox={previewView}
            preserveAspectRatio={previewView === pageViewBox && !current ? 'xMidYMid slice' : undefined} aria-hidden="true"
            onPointerMove={trackHover} onPointerLeave={() => setHovered(undefined)}>{boardLayers(false)}</svg>
        </button>
        {overview && <button className="solo-icemark-expand" type="button" onClick={() => openMap()}>
          <Maximize2 size={16} aria-hidden="true" />{t('Ampliar mapa', 'Enlarge map')}</button>}
      </div>
      {!overview && <div className="solo-icemark-meta">
        <div><h3>{title}</h3>
          {current && here ? <p>{withCoordinate(t(...here.name), icemarkHexLabel(current))}</p> : <p>The Five Kingdoms of the Icemark · v1.4</p>}
          {nextHex && <p className="solo-map-next"><Route size={15} aria-hidden="true" />
            {t('Próximo hexágono', 'Next hex')} <strong>{icemarkHexLabel(nextHex)}</strong></p>}
          {localDifficult && <p className="solo-map-condition" data-terrain><Mountain size={15} aria-hidden="true" />
            {t('Terreno difícil · metade do avanço', 'Difficult terrain · half progress')}</p>}
          {position && (settlementVisits?.[position]?.stormUntil ?? 0) > minute && <p className="solo-map-condition" data-weather>
            <CloudSun size={15} aria-hidden="true" />{t('Tempestade bloqueando a saída', 'Storm blocking departure')}</p>}
          {localWeather.length > 0 && <p className="solo-map-condition" data-weather><CloudSun size={15} aria-hidden="true" />
            {[...new Set(localWeather.map(effect => t(...weatherName(effect))))].join(' · ')}</p>}
          {position && collecting.has(position) && <p className="solo-map-condition" data-collecting><Leaf size={15} aria-hidden="true" />
            {areaLabel}</p>}
        </div>
        <button type="button" className="button" onClick={() => openMap(current ?? selected)}>
          <Maximize2 size={16} aria-hidden="true" />{t('Ampliar mapa', 'Enlarge map')}
        </button>
      </div>}
    </div>
    {open && <PlayDialog title={title} open wide className="solo-map-dialog" onClose={() => setOpen(false)}>
      <div className="solo-map-workspace" data-selected={!!selected}>
        <div className="solo-map-board">
          <div className="solo-map-tools">
            <div className="solo-map-zoom" role="group" aria-label={t('Zoom do mapa', 'Map zoom')}>
              <button type="button" className="button" aria-label={t('Diminuir zoom', 'Zoom out')} disabled={level === 0}
                onClick={() => changeZoom(level - 1)}><Minus size={17} aria-hidden="true" /></button>
              <button type="button" className="button" aria-label={t('Ajustar mapa à janela', 'Fit map to window')} disabled={level === 0}
                onClick={() => changeZoom(0)}>{zoom * 100}%</button>
              <button type="button" className="button" aria-label={t('Aumentar zoom', 'Zoom in')} disabled={level === zoomLevels.length - 1}
                onClick={() => changeZoom(level + 1)}><Plus size={17} aria-hidden="true" /></button>
            </div>
            {current && <button type="button" className="button solo-map-locate" aria-label={t('Minha posição', 'My position')} onClick={() => focusHex(current)}>
              <Crosshair size={16} aria-hidden="true" />
              <span className="solo-map-locate-full">{t('Minha posição', 'My position')}</span>
              <span className="solo-map-locate-short">{t('Posição', 'Position')}</span></button>}
            {target && <>
              <button type="button" className="button solo-map-locate" aria-label={t('Ver destino', 'View destination')} onClick={() => { selectHex(target); focusHex(target) }}>
                <Flag size={16} aria-hidden="true" />
                <span className="solo-map-locate-full">{t('Ver destino', 'View destination')}</span>
                <span className="solo-map-locate-short">{t('Destino', 'Destination')}</span></button>
              <button type="button" className="button" onClick={frameRoute}><Route size={16} aria-hidden="true" />{t('Ver rota', 'Fit route')}</button>
            </>}
            {missionHex && (!target || target.column !== missionHex.column || target.row !== missionHex.row) &&
              <button type="button" className="button" onClick={() => { selectHex(missionHex); focusHex(missionHex) }}>
                <Flag size={16} aria-hidden="true" />{t('Destino da missão', 'Mission destination')}</button>}
          </div>
          {destination && <div className="solo-map-travel-status"><Flag size={14} aria-hidden="true" />
            <strong>{t(...destination.name)}</strong>{progress && <span>{progress}</span>}
            {travelSelection && selectedId && target && icemarkLocationId(target) === selectedId
              && <button type="button" className="button solo-primary" onClick={() => { setOpen(false); onTravel?.(selectedId) }}>
              {t('Planejar viagem', 'Plan travel')}</button>}</div>}
          <div className="solo-map-viewport" ref={attachViewport} tabIndex={0} role="region" aria-label={title}
            onPointerDown={event => {
              moved.current = false
              if (event.pointerType === 'mouse' && event.button === 0) {
                drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY,
                  left: event.currentTarget.scrollLeft, top: event.currentTarget.scrollTop }
              }
            }}
            onPointerMove={event => {
              const start = drag.current
              if (!start || start.id !== event.pointerId || !event.buttons) return
              const x = event.clientX - start.x
              const y = event.clientY - start.y
              if (!moved.current && Math.hypot(x, y) <= 5) return
              if (!moved.current) {
                event.currentTarget.setPointerCapture(event.pointerId)
                setHovered(undefined)
              }
              moved.current = true
              event.currentTarget.scrollTo(start.left - x, start.top - y)
            }}
            onPointerUp={() => { drag.current = undefined }} onPointerCancel={() => { drag.current = undefined }}>
            <svg className="solo-icemark-canvas" ref={mapCanvas} viewBox={pageViewBox}
              style={{ width: `min(${zoom * 100}cqw, ${zoom * 100 * pageWidth / pageHeight}cqh, ${imageWidth}px)`, aspectRatio: pageWidth / pageHeight }}
              onPointerMove={trackHover} onPointerLeave={() => setHovered(undefined)}
              onClick={event => {
                if (moved.current) return
                const hex = pointerHex(event.currentTarget, event.clientX, event.clientY)
                if (hex) selectHex(hex)
              }}>
              {boardLayers(true)}
            </svg>
          </div>
          {current && <p className="solo-map-legend"><span className="solo-map-legend-position"><MapPin size={14} />{t('Companhia', 'Company')}</span>
            <span className="solo-map-legend-terrain">{t('Terreno difícil', 'Difficult terrain')}</span>
            {weather.some(effect => !effect.mist) && <span className="solo-map-legend-weather">{t('Área com clima ativo', 'Active weather area')}</span>}
            {mistHexes.size > 0 && <span className="solo-map-legend-mist">{t('Névoa de Icemark', 'Icemark Mist')}</span>}
            {collecting.size > 0 && <span className="solo-map-legend-collecting">{areaLabel}</span>}
            {knownPatrols.length > 0 && <span className="solo-map-legend-patrol"><Swords size={14} />{t('Bando conhecido', 'Known warband')}</span>}
            {bridgePins.length > 0 && <span><Route size={14} />{t('Pontes registradas', 'Recorded bridges')}</span>}
            {discoveries.some(site => site.discoveredRuin) && <span><Landmark size={14} />{t('Ruínas descobertas', 'Discovered ruins')}</span>}
            {discoveries.some(site => site.discoveredCavern) && <span><Mountain size={14} />{t('Cavernas descobertas', 'Discovered caverns')}</span>}
            {missionHex && target && missionDestination !== icemarkLocationId(target) && missionDestination !== position &&
              <span className="solo-map-legend-destination"><Flag size={14} />{t('Destino da missão', 'Mission destination')}</span>}
            {target && <><span className="solo-map-legend-destination"><Flag size={14} />{t('Destino', 'Destination')}</span><span className="solo-map-legend-line">{t('Rota', 'Route')}</span></>}</p>}
        </div>
        <aside className="solo-map-inspector" aria-label={t('Consulta ao mapa', 'Map lookup')}>
          <label className="field">{t('Locais no mapa', 'Map locations')}
            <select value={selectedId && mapPlaces.some(item => item.id === selectedId) ? selectedId : ''}
              onChange={event => {
                const hex = icemarkLocationHex(event.currentTarget.value)
                if (hex) { selectHex(hex); focusHex(hex) }
              }}>
              <option value="">{t('Escolha um local', 'Choose a location')}</option>
              {mapPlaces.map(item => <option value={item.id} key={item.id}>{withCoordinate(t(...item.name), icemarkHexLabel(icemarkLocationHex(item.id)!))}</option>)}
            </select>
          </label>
          <form className="solo-map-coordinate" onSubmit={event => {
            event.preventDefault()
            const hex = readIcemarkHex(coordinate)
            if (!hex) { setInvalid(true); return }
            selectHex(hex)
            if (current) focusHex(hex)
            else centerViewport(pagePoint(hex))
          }}>
            <label className="field">{t('Coordenada', 'Coordinate')}
              <input value={coordinate} placeholder="36:30" maxLength={8} aria-invalid={invalid || undefined}
                onChange={event => { setCoordinate(event.currentTarget.value); setInvalid(false) }} />
            </label>
            <button type="submit" className="button">{t('Localizar hexágono', 'Find hex')}</button>
          </form>
          {invalid && <p className="warning" role="alert">{t('Informe uma coordenada do mapa, como 36:30.', 'Enter a map coordinate such as 36:30.')}</p>}
          {selected && <div className="solo-map-selection">
            <div role="status">
              <strong>{place ? withCoordinate(t(...place.name), label!) : label}</strong>
              {place?.visited && <p>{selectedId === position ? t('Local atual', 'Current location') : t('Visitado', 'Visited')}</p>}
              {place && 'destroyedMonolith' in place && place.destroyedMonolith && <p>{t(...shatteredMonolith)}</p>}
              {place && <p>{mountainSearch && selectedId && verifiedMountainHexes.includes(selectedId) ? t('Montanha', 'Mountain')
                : dungeonDiscovery(place) || place.placed ? t(...place.description)
                  : t(...place.description).split(' · ').slice(1).join(' · ')}{control && 'mapLabel' in control ? ' · ' + control.mapLabel : ''}</p>}
              {territory && <p>{t(...territories[territory])}</p>}
              {selectedId && entryClosed(selectedId) && <p className="warning">
                {t('Entrada interditada até', 'Entry closed until')} {calendar(visit!.entryClosedUntil!, english)}</p>}
              {visit?.stormUntil !== undefined && visit.stormUntil > minute && <p className="solo-map-condition" data-weather>
                <CloudSun size={15} aria-hidden="true" />{t('Saída bloqueada pela tempestade até', 'Storm blocks departure until')} {calendar(visit.stormUntil, english)}</p>}
              {bridge && <p className="solo-map-condition"><Route size={15} aria-hidden="true" />
                {bridge === 'cleared' ? t('Ponte liberada', 'Bridge cleared')
                  : t('Ponte bloqueada · rotas contornam este hexágono', 'Bridge blocked · routes go around this hex')}</p>}
              {selectedId && patrols?.[selectedId] && <p className="solo-map-condition"><Swords size={15} aria-hidden="true" />
                {t('Bando aguardando no hexágono', 'Warband waiting in this hex')}</p>}
              {selectedId && difficult.has(selectedId) &&
                <p className="solo-map-condition" data-terrain><Mountain size={15} aria-hidden="true" />{t('Terreno difícil · metade do avanço', 'Difficult terrain · half progress')}</p>}
              {selectedId && collecting.has(selectedId) && <p className="solo-map-condition" data-collecting><Leaf size={15} aria-hidden="true" />
                {areaLabel}</p>}
              {!!connectedGates.length && <div>
                <strong>{t('Conexões subterrâneas', 'Underground connections')}</strong>
                <ul className="solo-records">
                  {connectedGates.map(({ exit, days }) => <li key={exit}>
                    {t(...icemarkPlace(exit)!.name)} · {days} {days === 1 ? t('dia', 'day') : t('dias', 'days')}
                  </li>)}
                </ul>
              </div>}
              {selectedWeather.map(effect => <p key={effect.origin + '-' + effect.code} className="solo-map-condition" data-weather>
                <CloudSun size={15} aria-hidden="true" />{t(...weatherName(effect))} · Cd{effect.sides}</p>)}
              {place?.oneWayCave && <p className="solo-map-condition">
                <Mountain size={15} aria-hidden="true" />{place.oneWayCave === 'exit'
                  ? t('A saída da câmara final também serve de entrada.', 'The exit in the final chamber also serves as an entrance.')
                  : t('A caverna tem passagem à superfície pela câmara final.', 'The cave leads back to the surface through the final chamber.')}</p>}
              {dungeon === 'cavern' && !place?.discoveredCavern && <p>{t('Entrada de caverna marcada no mapa original. Viaje até aqui para explorar.',
                'Cavern entrance marked on the original map. Travel here to explore.')}</p>}
              {dungeon === 'palace' && <p>{t('Palácio marcado no mapa original. Viaje até aqui para explorar.',
                'Palace marked on the original map. Travel here to explore.')}</p>}
              {dungeon === 'temple' && <p>{t('Templo marcado no mapa original. Viaje até aqui para explorar.',
                'Temple marked on the original map. Travel here to explore.')}</p>}
              {dungeon === 'ruin' && !place?.discoveredRuin && <p>{t('Ruínas marcadas no mapa original. Viaje até aqui para explorar.',
                'Ruins marked on the original map. Travel here to explore.')}</p>}
              {review && <p>{t('Localidade em revisão cartográfica', 'Location under cartographic review')} · {review.name}</p>}
              {steps !== undefined && measureFrom && <p>{icemarkHexLabel(measureFrom)} → {label} · {steps} {t('hex', 'hexes')} · {steps * icemarkHexKilometers} km
                {' · '}{t('menor distância na grade', 'shortest grid distance')}</p>}
            </div>
            <div className="solo-actions">
              {startSelection && <button type="button" className="button solo-primary" onClick={() => { setOpen(false); onStart?.(selectedId!) }}>
                {t('Começar aqui', 'Start here')}</button>}
              <button type="button" className="button" onClick={() => setOrigin(selected)}>{t('Medir a partir daqui', 'Measure from here')}</button>
            </div>
          </div>}
          <div className="solo-map-options">
            <label className="solo-map-grid-option"><input type="checkbox" checked={showGrid}
              onChange={event => setShowGrid(event.currentTarget.checked)} />{t('Mostrar grade de hexágonos', 'Show hex grid')}</label>
            <label className="solo-map-grid-option"><input type="checkbox" checked={showOriginal}
              onChange={event => setShowOriginal(event.currentTarget.checked)} />{t('Mostrar mapa original', 'Show original map')}</label>
            <label className="solo-map-grid-option"><input type="checkbox" checked={showNeighbors}
              onChange={event => setShowNeighbors(event.currentTarget.checked)} />{t('Destacar vizinhos', 'Highlight neighboring hexes')}</label>
            {import.meta.env.DEV && <label className="solo-map-grid-option"><input type="checkbox" checked={calibrating}
              onChange={event => setCalibrating(event.currentTarget.checked)} />{t('Calibração da grade', 'Grid calibration')}</label>}
            <a href={map} target="_blank" rel="noopener">{t('Abrir em tamanho completo', 'Open full size')}</a>
          </div>
          {import.meta.env.DEV && calibrating && <CalibrationReadout selected={selected} />}
        </aside>
      </div>
    </PlayDialog>}
  </>
}

function CalibrationReadout({ selected }: { selected?: IcemarkHex }) {
  const t = useT()
  const { origin, width, height, columnPitchPt, rowPitchPt, evenColumnRowOffset } = icemarkMeasurements
  const center = selected && icemarkCenter(selected)
  const pointLabel = ({ x, y }: MapPoint) => `(${x.toFixed(5)}, ${y.toFixed(5)}) pt`
  return <dl className="solo-map-calibration-readout">
    <dt>{t('Página', 'Page')}</dt><dd>{pageWidth} × {pageHeight} pt</dd>
    <dt>{t('Recorte superior e inferior', 'Top and bottom crop')}</dt><dd>{icemarkPrintedRows.top} – {icemarkPrintedRows.bottom} pt</dd>
    <dt>{t('Origem 01:01', 'Origin 01:01')}</dt><dd>{pointLabel(origin)}</dd>
    <dt>{t('Células', 'Cells')}</dt><dd>{icemarkHexes.length}</dd>
    <dt>{t('Largura × altura', 'Width × height')}</dt><dd>{width.toFixed(5)} × {height.toFixed(5)} pt</dd>
    <dt>{t('Passos coluna × linha', 'Column × row pitch')}</dt><dd>{columnPitchPt} × {rowPitchPt} pt</dd>
    <dt>{t('Deslocamento das colunas pares', 'Even column offset')}</dt><dd>{evenColumnRowOffset} × {rowPitchPt} pt</dd>
    {center && selected && <><dt>{t('Centro', 'Center')} {icemarkHexLabel(selected)}</dt><dd>{pointLabel(center)}</dd></>}
  </dl>
}
