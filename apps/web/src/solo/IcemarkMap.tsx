import { useId, useLayoutEffect, useRef, useState } from 'react'
import { CloudSun, Crosshair, Flag, Leaf, MapPin, Maximize2, Minus, Mountain, Plus, Route } from 'lucide-react'
import { PlayDialog } from '../sheet/PlayDialog'
import { useT } from '../sheet/language'
import map from './maps/icemark.webp'
import preview from './maps/icemark-preview.webp'
import { icemarkCenter, icemarkControl, icemarkDistance, icemarkHexAt, icemarkHexKilometers, icemarkHexLabel, icemarkHighlight,
  icemarkInReview, icemarkNeighbors, icemarkPageSize, icemarkPolygon, readIcemarkHex } from './icemark-geometry'
import type { IcemarkHex, MapPoint } from './icemark-geometry'
import { icemarkDifficultTerrain, icemarkLocationId, icemarkLocationHex, icemarkOrigins, icemarkPlace, icemarkRoute, isNamedIcemarkPlace, knownIcemarkPlaces, ordinaryDungeonType, verifiedMountainHexes } from './icemark-world'

import type { Location, SoloState } from './engine'
import { isStorm, weatherNames } from './travel'
import { tunnelRoutes } from './icemark-tunnels'

const zoomLevels = [1, 2, 3, 4, 6, 8, 12]
const detailLevel = zoomLevels.indexOf(6)
const { width: pageWidth, height: pageHeight } = icemarkPageSize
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

function RegionalPreview({ current, route, weatherHexes, difficult, collecting }: {
  current: IcemarkHex; route: IcemarkHex[]; weatherHexes: Set<string>; difficult: Set<string>; collecting: Set<string>
}) {
  const hatch = useId()
  const here = icemarkCenter(current)
  const destination = route.at(-1)
  const extent = 195
  const tip = destination && icemarkCenter(destination)
  const nearby = tip && Math.abs(tip.x - here.x) < 70 && Math.abs(tip.y - here.y) < 42
  const midX = nearby && tip ? (tip.x + here.x) / 2 : here.x
  const midY = nearby && tip ? (tip.y + here.y) / 2 : here.y
  const height = 114
  const x = Math.max(0, Math.min(pageWidth - extent, midX - extent / 2))
  const y = Math.max(0, Math.min(pageHeight - height, midY - height / 2))
  return <svg className="solo-icemark-inset" viewBox={[x, y, extent, height].join(' ')} aria-hidden="true">
    <defs><pattern id={hatch} width="3.5" height="3.5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
      <line className="solo-icemark-inset-hatch" x1="0" y1="0" x2="0" y2="3.5" />
    </pattern></defs>
    <image className="solo-icemark-picture" href={map} width={pageWidth} height={pageHeight} />
    {[...new Set([...difficult, ...weatherHexes, ...collecting])].map(id => {
      const hex = icemarkLocationHex(id)
      if (!hex) return null
      const point = icemarkCenter(hex)
      if (point.x < x - 15 || point.x > x + extent + 15 || point.y < y - 15 || point.y > y + height + 15) return null
      const points = icemarkPolygon(hex)
      return <g key={id}>
        {weatherHexes.has(id) && <polygon className="solo-icemark-inset-weather" points={points} />}
        {difficult.has(id) && <polygon fill={`url(#${hatch})`} points={points} />}
        {collecting.has(id) && <polygon className="solo-icemark-collecting" points={points} vectorEffect="non-scaling-stroke" />}
      </g>
    })}
    <IcemarkRouteLine route={route} />
    {nearby && tip && <rect className="solo-icemark-inset-goal" x={tip.x - 4.5} y={tip.y - 4.5} width="9" height="9" rx="1" />}
    <circle className="solo-icemark-inset-here" cx={here.x} cy={here.y} r="5" />
  </svg>
}

function MapPinAt({ hex, goal }: { hex: IcemarkHex; goal?: boolean }) {
  const { x, y } = pagePoint(hex)
  const Icon = goal ? Flag : MapPin
  return <span className="solo-icemark-pin" data-pin={goal ? 'goal' : 'position'}
    style={{ left: x * 100 + '%', top: y * 100 + '%' }} aria-hidden="true"><Icon size={16} /></span>
}

import { shatteredMonolith } from './cursed-site'

export function IcemarkMap({ position, route = [], lockedDestination, progress, onTravel, onStart, weather = [], mappedTerrain = [], collectingArea = [], mountainSearch = false }: {
  position?: string; route?: string[]; lockedDestination?: string; progress?: string; onTravel?: (id: string) => void; onStart?: (id: string) => void
  weather?: SoloState['weather']; mappedTerrain?: Location[]; collectingArea?: string[]; mountainSearch?: boolean
}) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [level, setLevel] = useState(0)
  const [showOriginal, setShowOriginal] = useState(true)
  const [showNeighbors, setShowNeighbors] = useState(false)
  const [coordinate, setCoordinate] = useState('')
  const [selected, setSelected] = useState<IcemarkHex>()
  const [origin, setOrigin] = useState<IcemarkHex>()
  const [invalid, setInvalid] = useState(false)
  const viewport = useRef<HTMLDivElement>(null)
  const mapCanvas = useRef<HTMLDivElement>(null)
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
  const here = icemarkPlace(position)
  const selectedId = selected && icemarkLocationId(selected)
  const place = mappedTerrain.find(entry => entry.id === selectedId) ?? icemarkPlace(selectedId)
  const dungeon = ordinaryDungeonType(selectedId)
  const connectedGates = tunnelRoutes(selectedId)
  const selectedWeather = weather.filter(effect => selectedId && effect.affected.includes(selectedId))
  const weatherHexes = new Set(weather.flatMap(effect => effect.affected))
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
  const travelSelection = !!(onTravel && selectedId && (lockedDestination ? lockedDestination === selectedId : position !== selectedId))
  const startSelection = !!(onStart && icemarkOrigins.some(item => item.id === selectedId))
  const measureFrom = origin ?? current
  const steps = measureFrom && selected ? icemarkDistance(measureFrom, selected) : undefined
  const campaignRoute = route.flatMap(id => icemarkLocationHex(id) ?? [])
  const activeRoute = selectedId && travelSelection && !lockedDestination ? icemarkRoute(position, selectedId) : route
  const routeHexes = activeRoute.flatMap(id => icemarkLocationHex(id) ?? [])
  const target = routeHexes.length > 1 ? routeHexes.at(-1) : undefined
  const destination = target && icemarkPlace(icemarkLocationId(target))

  const centerViewport = ({ x, y }: MapPoint) => {
    const frame = viewport.current
    const canvas = mapCanvas.current
    if (!frame || !canvas) return false
    const bounds = frame.getBoundingClientRect()
    const picture = canvas.getBoundingClientRect()
    frame.scrollBy({
      left: picture.left - bounds.left + x * picture.width - frame.clientWidth / 2,
      top: picture.top - bounds.top + y * picture.height - frame.clientHeight / 2,
    })
    return true
  }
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
    const baseWidth = Math.min(frame.clientWidth, window.innerHeight * .49)
    const next = Math.max(0, zoomLevels.findLastIndex(scale => Math.min(baseWidth * scale, 3572) <= availableWidth))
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

  useLayoutEffect(() => {
    if (center.current && centerViewport(center.current)) center.current = undefined
  }, [open, level])

  const openMap = () => {
    const focus = current ?? selected
    if (focus) center.current = pagePoint(focus)
    setLevel(focus ? detailLevel : 0)
    setOpen(true)
  }

  return <>
    <div className="solo-icemark" data-regional={!!current}>
      <button className="solo-icemark-preview" type="button" onClick={openMap}
        aria-label={t('Abrir mapa de Icemark', 'Open Icemark map')}>
        {current ? <RegionalPreview current={current} route={campaignRoute} weatherHexes={weatherHexes} difficult={difficult} collecting={collecting} />
          : <img src={preview} width={440} height={623} alt="" decoding="async" />}
      </button>
      <div className="solo-icemark-meta">
        <div><h3>{title}</h3>
          {current && here ? <p>{withCoordinate(t(...here.name), icemarkHexLabel(current))}</p> : <p>The Five Kingdoms of the Icemark · v1.4</p>}
          {localDifficult && <p className="solo-map-condition" data-terrain><Mountain size={15} aria-hidden="true" />
            {t('Terreno difícil · metade do avanço', 'Difficult terrain · half progress')}</p>}
          {localWeather.length > 0 && <p className="solo-map-condition" data-weather><CloudSun size={15} aria-hidden="true" />
            {[...new Set(localWeather.map(effect => t(...weatherNames[effect.code])))].join(' · ')}</p>}
          {position && collecting.has(position) && <p className="solo-map-condition" data-collecting><Leaf size={15} aria-hidden="true" />
            {areaLabel}</p>}
        </div>
        <button type="button" className="button" onClick={openMap}>
          <Maximize2 size={16} aria-hidden="true" />{t('Ampliar mapa', 'Enlarge map')}
        </button>
      </div>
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
          </div>
          {destination && <div className="solo-map-travel-status"><Flag size={14} aria-hidden="true" />
            <strong>{t(...destination.name)}</strong>{progress && <span>{progress}</span>}
            {travelSelection && selectedId && <button type="button" className="button solo-primary" onClick={() => { setOpen(false); onTravel?.(selectedId) }}>
              {t('Planejar viagem', 'Plan travel')}</button>}</div>}
          <div className="solo-map-viewport" ref={viewport} tabIndex={0} role="region" aria-label={title}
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
              if (!moved.current) event.currentTarget.setPointerCapture(event.pointerId)
              moved.current = true
              event.currentTarget.scrollTo(start.left - x, start.top - y)
            }}
            onPointerUp={() => { drag.current = undefined }}>
            <div className="solo-icemark-canvas" ref={mapCanvas} style={{ width: `min(${zoom * 100}%, ${zoom * 49}dvh, 3572px)` }}
              onClick={event => {
                if (moved.current) return
                const rect = event.currentTarget.getBoundingClientRect()
                const hex = icemarkHexAt({
                  x: (event.clientX - rect.left) / rect.width * pageWidth,
                  y: (event.clientY - rect.top) / rect.height * pageHeight,
                })
                if (hex) selectHex(hex)
              }}>
              <img src={map} width={3572} height={5052} draggable={false} data-hidden={!showOriginal || undefined}
                onLoad={() => { if (center.current && centerViewport(center.current)) center.current = undefined }}
                alt={t('Mapa colorido de Icemark com regiões, cidades, fortalezas, portões e rotas.', 'Colour map of Icemark with regions, cities, fortresses, gates, and roads.')} />
              {[...marked].map(id => {
                const hex = icemarkLocationHex(id)
                return hex && <span key={id} className="solo-icemark-hex solo-icemark-effect" aria-hidden="true"
                  data-hex={icemarkHexLabel(hex)} data-difficult={difficult.has(id) || undefined} data-weather={weatherHexes.has(id) || undefined} style={icemarkHighlight(hex)} />
              })}
              <svg className="solo-icemark-route-overlay" viewBox={`0 0 ${pageWidth} ${pageHeight}`} aria-hidden="true">
                {collectingArea.map(id => {
                  const hex = icemarkLocationHex(id)
                  return hex && <polygon className="solo-icemark-collecting" key={id} points={icemarkPolygon(hex)} vectorEffect="non-scaling-stroke" />
                })}
                <IcemarkRouteLine route={routeHexes} />
              </svg>
              {routeHexes.map(hex => <span key={icemarkHexLabel(hex)} className="solo-icemark-hex" data-route="true" aria-hidden="true" style={icemarkHighlight(hex)} />)}
              {current && <span className="solo-icemark-hex" data-current="true" aria-hidden="true" style={icemarkHighlight(current)} />}
              {selected && showNeighbors && icemarkNeighbors(selected).map(hex => <span key={icemarkHexLabel(hex)} aria-hidden="true"
                className="solo-icemark-hex" data-hex={icemarkHexLabel(hex)} style={icemarkHighlight(hex)} />)}
              {selected && <span className="solo-icemark-hex" data-hex={label} data-selected="true" aria-hidden="true"
                style={icemarkHighlight(selected)} />}
              {current && <MapPinAt hex={current} />}
              {target && <MapPinAt hex={target} goal />}
            </div>
          </div>
          {current && <p className="solo-map-legend"><span className="solo-map-legend-position"><MapPin size={14} />{t('Companhia', 'Company')}</span>
            <span className="solo-map-legend-terrain">{t('Terreno difícil', 'Difficult terrain')}</span>
            {weather.length > 0 && <span className="solo-map-legend-weather">{t('Área com clima ativo', 'Active weather area')}</span>}
            {collecting.size > 0 && <span className="solo-map-legend-collecting">{areaLabel}</span>}
            {target && <><span className="solo-map-legend-destination"><Flag size={14} />{t('Destino', 'Destination')}</span><span className="solo-map-legend-line">{t('Rota', 'Route')}</span></>}</p>}
        </div>
        <aside className="solo-map-inspector" aria-label={t('Consulta ao mapa', 'Map lookup')}>
          <label className="field">{t('Locais no mapa', 'Map locations')}
            <select value={selectedId && knownIcemarkPlaces.some(item => item.id === selectedId) ? selectedId : ''}
              onChange={event => {
                const hex = icemarkLocationHex(event.currentTarget.value)
                if (hex) { selectHex(hex); focusHex(hex) }
              }}>
              <option value="">{t('Escolha um local', 'Choose a location')}</option>
              {knownIcemarkPlaces.map(item => <option value={item.id} key={item.id}>{withCoordinate(t(...item.name), icemarkHexLabel(icemarkLocationHex(item.id)!))}</option>)}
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
              <strong>{place ? isNamedIcemarkPlace(selected) ? withCoordinate(t(...place.name), label!) : t(...place.name) : label}</strong>
              {place && 'destroyedMonolith' in place && place.destroyedMonolith && <p>{t(...shatteredMonolith)}</p>}
              {place && <p>{mountainSearch && selectedId && verifiedMountainHexes.includes(selectedId) ? t('Montanha', 'Mountain')
                : t(...place.description).split(' · ').slice(1).join(' · ')}{control && 'mapLabel' in control ? ' · ' + control.mapLabel : ''}</p>}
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
                <CloudSun size={15} aria-hidden="true" />{t(...weatherNames[effect.code])} · Cd{effect.sides}</p>)}
              {dungeon === 'cavern' && <p>{t('Entrada de caverna marcada no mapa original. Viaje até aqui para explorar.',
                'Cavern entrance marked on the original map. Travel here to explore.')}</p>}
              {dungeon === 'palace' && <p>{t('Palácio marcado no mapa original. Viaje até aqui para explorar.',
                'Palace marked on the original map. Travel here to explore.')}</p>}
              {dungeon === 'temple' && <p>{t('Templo marcado no mapa original. Viaje até aqui para explorar.',
                'Temple marked on the original map. Travel here to explore.')}</p>}
              {dungeon === 'ruin' && <p>{t('Ruínas marcadas no mapa original. Viaje até aqui para explorar.',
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
            <label className="solo-map-grid-option"><input type="checkbox" checked={showOriginal}
              onChange={event => setShowOriginal(event.currentTarget.checked)} />{t('Mostrar mapa original', 'Show original map')}</label>
            <label className="solo-map-grid-option"><input type="checkbox" checked={showNeighbors}
              onChange={event => setShowNeighbors(event.currentTarget.checked)} />{t('Destacar vizinhos', 'Highlight neighboring hexes')}</label>
            <a href={map} target="_blank" rel="noopener">{t('Abrir em tamanho completo', 'Open full size')}</a>
          </div>
        </aside>
      </div>
    </PlayDialog>}
  </>
}
