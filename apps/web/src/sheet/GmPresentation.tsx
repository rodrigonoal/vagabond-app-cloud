import { DiscoveryPins, PublicFinds } from './GmDiscoveries'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Focus, Maximize, Minus, MonitorUp, Plus, Search, Settings2 } from 'lucide-react'
import { statusRules } from '@vagabond/rulebook/status'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmCellAt, gmCellCenter, gmFootprintCells, gmGridSize, hexRowStep } from '@vagabond/domain/gm-grid'
import { gmMapSemantic } from '@vagabond/domain/gm-map-semantics'
import { gmFacingLabel } from '@vagabond/domain/gm-facing'
import { gmDestinationCell, gmFootprintCenter } from '@vagabond/domain/gm-path'
import {
  createGmPresentationId, gmPresentationChannel, gmPresentationHash, gmPresentationSettingsKey, initialGmPresentationSettings,
  isPresentationMessage, isPresentationRequest, presentationUpdate, projectGmScene, restoreGmPresentationSettings, sameGmScene,
} from '@vagabond/domain/gm-presentation'
import type { GmPresentationCamera, GmPresentationSettings, GmPresentationSource, GmPublicScene,
  PresentationFrame, PresentationMessage, PresentationRequest, PublicToken } from '@vagabond/domain/gm-presentation'
import { GmMovementRange } from './GmMovementRange'
import { gmDragThresholdReached, gmHasDirection, gmMapCells as mapCells, gmTouchFrame, gmTranslatePoint } from './gm-map-geometry'
import { GmMapArea } from './GmMapArea'
import { GmMapImage } from './GmMapImage'
import { GmPublicPawnBody, GmPublicPawnPreview } from './GmPublicPawnPreview'
import type { GmPawnDrop, GmPawnPreviewHandle } from './GmPublicPawnPreview'
import { GmMapInspector, GmMapLegend, gmAreaInspectionPoint, gmInspectableAreas, mapItemsAt, useGmMapInspection, useGmSemanticName } from './GmMapInspector'
import type { GmMapInspectorRules } from './GmMapInspector'
import { GmHexLines } from './GmHexLines'
import { translate, useLanguage, useT } from './language'
import { ThemeToggle } from './ThemeToggle'
import './gm-presentation.css'

const requestEveryMs = 3_000
const staleAfterMs = 10_000

type LabelBox = { left: number; top: number; width: number; height: number }
function positionPublicLabels(map: HTMLElement) {
  const markerBoxes = [...map.querySelectorAll<HTMLElement>('.gm-public-marker')].map((marker) => {
    const label = marker.querySelector<HTMLElement>('.gm-public-marker-label')
    return {
      left: marker.offsetLeft, top: marker.offsetTop, width: marker.offsetWidth, height: marker.offsetHeight,
      label, labelWidth: label?.offsetWidth ?? 0, labelHeight: label?.offsetHeight ?? 0,
    }
  })
  const labels: LabelBox[] = []
  const overlap = (a: LabelBox, b: LabelBox) =>
    Math.max(0, Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left)) *
    Math.max(0, Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top))
  const edge = (value: number, limit: number, length: number) => Math.max(0, Math.min(value, limit - length))
  for (const marker of markerBoxes) {
    const label = marker.label
    if (!label) continue
    const { labelWidth: width, labelHeight: height } = marker
    const centered = marker.left + (marker.width - width) / 2
    const middle = marker.top + (marker.height - height) / 2
    const gap = 3
    const candidates = [
      [centered, marker.top + marker.height + gap],
      [centered, marker.top - height - gap],
      [marker.left + marker.width + gap, middle],
      [marker.left - width - gap, middle],
      [centered, marker.top + marker.height - height - gap],
    ].map(([left, top]) => ({
      left: edge(left!, map.clientWidth, width), top: edge(top!, map.clientHeight, height), width, height,
    }))
    const cost = (candidate: LabelBox) => labels.reduce((sum, box) => sum + overlap(candidate, box) * 4, 0)
      + markerBoxes.reduce((sum, box) => sum + overlap(candidate, box), 0)
    const best = candidates.reduce((choice, candidate) => cost(candidate) < cost(choice) ? candidate : choice)
    label.style.left = `${best.left - marker.left}px`
    label.style.top = `${best.top - marker.top}px`
    label.dataset.positioned = 'true'
    labels.push(best)
  }
}

function getSettings() {
  try { return restoreGmPresentationSettings(localStorage.getItem(gmPresentationSettingsKey)) }
  catch { return initialGmPresentationSettings }
}

export function useGmPresentation({ encounter, heroes, clocks, actionArea, previewArea }: Omit<GmPresentationSource, 'camera'>) {
  const language = useLanguage()
  const [id] = useState(createGmPresentationId)
  const [settings, setSettings] = useState(getSettings)
  const [open, setOpen] = useState(false)
  const [canFollow, setCanFollow] = useState(false)
  const [issue, setIssue] = useState<'popup' | 'channel' | 'preferences'>()
  const channel = useRef<BroadcastChannel>(undefined)
  const viewer = useRef<Window>(undefined)
  const latest = useRef<PresentationFrame>(undefined)
  const revision = useRef(0)
  const camera = useRef<GmPresentationCamera>(undefined)
  const scene = useMemo(() => open ? projectGmScene({ encounter, heroes, clocks, actionArea, previewArea }, settings, language) : undefined,
    [encounter, heroes, clocks, actionArea, previewArea, language, open, settings])
  const publish = useCallback((scene: GmPublicScene, cameraOnly = false) => {
    const previous = latest.current
    if (!channel.current || (previous && !cameraOnly && sameGmScene(previous.scene, scene))) return
    const next = { type: 'scene', revision: ++revision.current, scene } satisfies PresentationFrame
    latest.current = next
    channel.current.postMessage(presentationUpdate(previous, next))
  }, [])
  const reportCamera = useCallback((next: GmPresentationCamera) => {
    const before = camera.current
    if (before?.zoom === next.zoom && before.centerX === next.centerX && before.centerY === next.centerY) return
    camera.current = next
    if (!before) setCanFollow(true)
    const published = latest.current?.scene
    // Camera motion reuses the already sanitized scene and bypasses the rest of the desk.
    if (published?.camera) publish({ ...published, camera: next }, true)
  }, [publish])

  useEffect(() => {
    if (!open) return
    let active: BroadcastChannel
    try { active = new BroadcastChannel(gmPresentationChannel(id)) }
    catch { setIssue('channel'); return }
    channel.current = active
    active.onmessage = ({ data }: MessageEvent<unknown>) => {
      if (!isPresentationRequest(data) || !latest.current) return
      const { revision } = latest.current
      active.postMessage(data.revision === revision ? { type: 'alive', revision } satisfies PresentationMessage : latest.current)
    }
    const timer = window.setInterval(() => {
      if (viewer.current?.closed) { viewer.current = undefined; setOpen(false) }
    }, requestEveryMs)
    return () => {
      window.clearInterval(timer)
      active.postMessage({ type: 'closed', revision: revision.current } satisfies PresentationMessage)
      active.close()
      channel.current = undefined
      latest.current = undefined
    }
  }, [open, id])

  useEffect(() => {
    if (scene) publish(canFollow && settings.followCamera ? { ...scene, camera: camera.current } : scene)
  }, [scene, canFollow, settings.followCamera, publish])

  const present = () => {
    if (typeof BroadcastChannel !== 'function') { setIssue('channel'); return }
    if (viewer.current && !viewer.current.closed) { viewer.current.focus(); return }
    const address = new URL(window.location.href)
    address.hash = gmPresentationHash(id)
    const next = window.open(address.href, `vagabond-player-view-${id}`)
    if (!next) { setIssue('popup'); return }
    next.opener = null
    viewer.current = next
    setIssue(undefined)
    setOpen(true)
  }

  const change = (key: keyof GmPresentationSettings, checked: boolean) => {
    const next = { ...settings, [key]: checked }
    setSettings(next)
    try {
      localStorage.setItem(gmPresentationSettingsKey, JSON.stringify(next))
      setIssue((previous) => previous === 'preferences' ? undefined : previous)
    } catch { setIssue('preferences') }
  }
  return { present, settings, change, issue, canFollow, reportCamera }
}

export function GmPresentationControls({ presentation }: { presentation: ReturnType<typeof useGmPresentation> }) {
  const t = useT()
  const fields: { key: keyof GmPresentationSettings; label: string }[] = [
    { key: 'background', label: t('Imagem de fundo', 'Map background') },
    { key: 'grid', label: t('Grade', 'Grid') },
    { key: 'names', label: t('Nomes públicos', 'Public names') },
    { key: 'conditions', label: t('Estados e efeitos autorizados', 'Revealed conditions and effects') },
    { key: 'heroHealth', label: t('PV dos protagonistas', 'Hero hit points') },
    { key: 'healthBars', label: t('Barras de vida autorizadas', 'Revealed health bars') },
    { key: 'overlays', label: t('Áreas de magia públicas', 'Public spell areas') },
    ...(presentation.canFollow ? [{ key: 'followCamera' as const, label: t('Acompanhar a câmera do mestre', 'Follow the GM camera') }] : []),
  ]
  const issues = {
    popup: t('Permita a abertura de janelas para exibir o mapa.', 'Allow pop-ups to open the player map.'),
    channel: t('Este navegador não conseguiu conectar a janela de apresentação.', 'This browser could not connect to the player display.'),
    preferences: t('O navegador não conseguiu salvar as preferências de apresentação.', 'The browser could not save presentation preferences.'),
  }
  const openLabel = t('Exibir aos jogadores', 'Show to players')
  const settingsLabel = t('Apresentação', 'Presentation')
  return <div className="gm-presentation-admin">
    <button className="gm-button" type="button" aria-label={openLabel} onClick={presentation.present}>
      <MonitorUp size={16} aria-hidden="true" /><span className="gm-presentation-label">{openLabel}</span>
      <span className="gm-presentation-short-label">{t('Exibir', 'Show')}</span>
    </button>
    <details className="gm-presentation-settings">
      <summary className="gm-button" aria-label={settingsLabel}><Settings2 size={16} aria-hidden="true" />
        <span className="gm-presentation-label">{settingsLabel}</span></summary>
      <div className="gm-presentation-settings-body">
        {fields.map(({ key, label }) => <label key={key}><input type="checkbox" checked={presentation.settings[key]}
          onChange={(event) => presentation.change(key, event.currentTarget.checked)} />{label}</label>)}
      </div>
    </details>
    {presentation.issue && <p className="warning" role="status">{issues[presentation.issue]}</p>}
  </div>
}

function usePublicScene(id: string) {
  const [scene, setScene] = useState<GmPublicScene>()
  const [live, setLive] = useState(false)
  useEffect(() => {
    let channel: BroadcastChannel
    try { channel = new BroadcastChannel(gmPresentationChannel(id)) }
    catch { return }
    let seen = -1
    let heartbeat = 0
    let displayed: GmPublicScene | undefined
    setScene(undefined)
    setLive(false)
    const ask = () => channel.postMessage({ type: 'request', revision: seen } satisfies PresentationRequest)
    channel.onmessage = ({ data }: MessageEvent<unknown>) => {
      if (!isPresentationMessage(data) || data.revision < seen) return
      if (data.type === 'closed') { setLive(false); return }
      if (data.type === 'scene' && data.revision > seen) {
        if (data.baseRevision !== undefined && data.baseRevision !== seen) { ask(); return }
        displayed = data.baseRevision === undefined ? data.scene : { ...data.scene, background: displayed?.background }
        seen = data.revision
        setScene(displayed)
      }
      if (seen === -1) return
      heartbeat = Date.now()
      setLive(true)
    }
    ask()
    const timer = window.setInterval(() => {
      if (heartbeat && Date.now() - heartbeat > staleAfterMs) setLive(false)
      ask()
    }, requestEveryMs)
    return () => { window.clearInterval(timer); channel.close() }
  }, [id])
  return { scene, live }
}

type MapToken = Omit<PublicToken, 'id'> & { id: string | number }
type PublicMapScene = Omit<GmPublicScene, 'tokens'> & { tokens: MapToken[] }
type PawnDrag = {
  revision: string
  inspect: (point: GmPoint) => GmPawnDrop
  release: (point: GmPoint, drop: GmPawnDrop) => void
}
type DragGeometry = { board: DOMRect; viewport: DOMRect; cell: number }
type ActivePawnDrag = { pointer: number; token: MapToken; start: GmPoint; grab: GmPoint; moved: boolean
  geometry: DragGeometry; action: PawnDrag; ended: (id: MapToken['id'], stale: boolean, completed: boolean) => void
  edgeFrame?: number; position?: GmPoint }

const sameDragGeometry = (a: DragGeometry, b: DragGeometry) => a.cell === b.cell &&
  [a.board, a.viewport].every((rect, index) => {
    const next = index === 0 ? b.board : b.viewport
    return Math.abs(rect.left - next.left) < .25 && Math.abs(rect.top - next.top) < .25 &&
      Math.abs(rect.width - next.width) < .25 && Math.abs(rect.height - next.height) < .25
  })
type MapInteraction = {
  controllable: ReadonlySet<string | number>
  selected?: string | number
  choose: (token: MapToken) => void
  destination?: (point: GmPoint) => void
  areaHandle?: { point: GmPoint; move: (point: GmPoint) => void }
  cancelPreview?: () => void
  drag?: {
    revision: (id: string | number) => string | undefined
    prepare: (id: string | number) => PawnDrag | undefined
    started: (token: MapToken) => void
    ended: (id: MapToken['id'], stale: boolean, completed: boolean) => void
  }
  assess?: (point: GmPoint) => GmPawnDrop['fit'] | undefined
  highlighted?: ReadonlySet<string | number>
  range?: readonly GmPoint[]
  onZoom: (zoom: number) => void
  inspectionRules?: GmMapInspectorRules
  inspectionReference?: string
}

export function PublicMap({ scene, zoom, centerRequest, interaction, initialCamera, onCamera }: {
  scene: PublicMapScene; zoom: number; centerRequest: number; interaction?: MapInteraction
  initialCamera?: GmPresentationCamera; onCamera?: (camera: GmPresentationCamera) => void
}) {
  const t = translate(scene.language)
  const viewport = useRef<HTMLDivElement>(null)
  const map = useRef<HTMLElement>(null)
  const pan = useRef<{ pointer: number; x: number; y: number; left: number; top: number; dragging: boolean }>(undefined)
  const suppressClick = useRef(false)
  const areaDrag = useRef<{ pointer: number; move: (point: GmPoint) => void }>(undefined)
  const pawnDrag = useRef<ActivePawnDrag>(undefined)
  const pawnPreview = useRef<GmPawnPreviewHandle>(null)
  const [draggedId, setDraggedId] = useState<MapToken['id']>()
  const touches = useRef(new Map<number, GmPoint>())
  const pinch = useRef<{ span: number; zoom: number }>(undefined)
  const zoomAnchor = useRef<{ point: GmPoint; fraction: GmPoint }>(undefined)
  const [cursor, setCursor] = useState<GmPoint>()
  const { inspection, setInspection } = useGmMapInspection()
  const [inspectMode, setInspectMode] = useState(false)
  const [inspectionCursor, setInspectionCursor] = useState({ x: 0, y: 0 })
  const semanticName = useGmSemanticName()
  const inspectPoint = (point: GmPoint, preferred?: MapToken) => {
    if (point.x < 0 || point.x >= columns || point.y < 0 || point.y >= rows) return
    setInspectionCursor({ x: point.x, y: point.y })
    const seen = mapItemsAt(scene.tokens, point, hex)
    const token = preferred ?? seen.find((item) => item.kind !== 'object') ?? seen.at(-1)
    setInspection({ point, id: token?.id ?? (!hex ? gmInspectableAreas(scene.overlays, point)[0]?.id : undefined) })
  }
  const [pointerCell, setPointerCell] = useState<GmPoint>()
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>()
  const { columns, rows, visible, hex, color, opacity } = scene.grid
  const size = gmGridSize(columns, rows, hex)
  const followed = scene.camera
  const multiplier = followed?.zoom ?? zoom
  const fit = Math.max(4, Math.min(((viewportSize?.width ?? 800) - (interaction ? 24 : 44)) / size.width,
    ((viewportSize?.height ?? 600) - (interaction ? 46 : 70)) / size.height))
  const cell = fit * multiplier
  useLayoutEffect(() => {
    const element = map.current
    if (!element) return
    positionPublicLabels(element)
    let active = true
    void document.fonts.ready.then(() => { if (active) positionPublicLabels(element) })
    return () => { active = false }
  }, [cell, scene.tokens])
  useEffect(() => {
    if (!viewport.current) return
    const observer = new ResizeObserver(([entry]) => setViewportSize({ width: entry.contentRect.width, height: entry.contentRect.height }))
    observer.observe(viewport.current)
    return () => observer.disconnect()
  }, [])
  const centerX = followed?.centerX ?? (!centerRequest ? initialCamera?.centerX : undefined) ?? .5
  const centerY = followed?.centerY ?? (!centerRequest ? initialCamera?.centerY : undefined) ?? .5
  const camera = useRef(onCamera)
  camera.current = onCamera
  const reportCamera = useCallback((zoom: number) => {
    const surface = viewport.current, board = map.current
    if (!surface || !board || !board.offsetWidth || !board.offsetHeight) return
    const clamp = (value: number) => Math.min(1, Math.max(0, value))
    camera.current?.({ zoom, centerX: clamp((surface.scrollLeft + surface.clientWidth / 2 - board.offsetLeft) / board.offsetWidth),
      centerY: clamp((surface.scrollTop + surface.clientHeight / 2 - board.offsetTop) / board.offsetHeight) })
  }, [])
  useLayoutEffect(() => {
    const surface = viewport.current
    const board = map.current
    if (!surface || !board || !viewportSize) return
    const anchor = zoomAnchor.current
    zoomAnchor.current = undefined
    if (anchor) {
      const bounds = board.getBoundingClientRect()
      surface.scrollBy(bounds.left + bounds.width * anchor.fraction.x - anchor.point.x,
        bounds.top + bounds.height * anchor.fraction.y - anchor.point.y)
      reportCamera(zoom)
      return
    }
    surface.scrollTo(board.offsetLeft + board.offsetWidth * centerX - surface.clientWidth / 2,
      board.offsetTop + board.offsetHeight * centerY - surface.clientHeight / 2)
    reportCamera(zoom)
  }, [cell, columns, rows, centerX, centerY, centerRequest, viewportSize, zoom, reportCamera])
  const cancelPawnDrag = useCallback((stale = false, completed = false) => {
    const current = pawnDrag.current
    if (!current) return
    pawnDrag.current = undefined
    if (current.edgeFrame !== undefined) cancelAnimationFrame(current.edgeFrame)
    suppressClick.current = true
    if (current.moved) {
      pawnPreview.current?.clear()
      setDraggedId(undefined)
      current.ended(current.token.id, stale, completed)
    }
  }, [])
  useEffect(() => {
    const cancelOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || (!pawnDrag.current && !areaDrag.current)) return
      event.preventDefault()
      event.stopPropagation()
      cancelPawnDrag()
      areaDrag.current = undefined
    }
    const cancelOnBlur = () => { cancelPawnDrag(); areaDrag.current = undefined }
    window.addEventListener('keydown', cancelOnEscape, true)
    window.addEventListener('blur', cancelOnBlur)
    return () => {
      window.removeEventListener('keydown', cancelOnEscape, true)
      window.removeEventListener('blur', cancelOnBlur)
    }
  }, [cancelPawnDrag])
  const dragGeometry = (): DragGeometry | undefined => map.current && viewport.current
    ? { board: map.current.getBoundingClientRect(), viewport: viewport.current.getBoundingClientRect(), cell } : undefined
  const validGeometry = (drag: ActivePawnDrag) => {
    const next = dragGeometry()
    return !!next && sameDragGeometry(drag.geometry, next)
  }
  useLayoutEffect(() => {
    const current = pawnDrag.current
    if (current && (!validGeometry(current) || interaction?.drag?.revision(current.token.id) !== current.action.revision)) cancelPawnDrag(true)
  })
  const cellFromClient = ({ x, y }: GmPoint) => {
    const bounds = map.current?.getBoundingClientRect()
    return bounds && gmCellAt({ x: (x - bounds.left) / cell, y: (y - bounds.top) / cell }, hex)
  }
  const dropAtPointer = (drag: ActivePawnDrag, position: GmPoint) => {
    const { board, viewport: bounds, cell } = drag.geometry
    const target = gmCellAt({ x: (position.x - board.left) / cell, y: (position.y - board.top) / cell }, hex)
    if (!target) return
    const at = gmTranslatePoint(drag.token, drag.grab, target, hex)
    const drop = drag.action.inspect(at)
    if (position.x < bounds.left || position.x >= bounds.right || position.y < bounds.top || position.y >= bounds.bottom) {
      drop.fit = 'bounds'
    }
    return { at, drop }
  }
  const showDestination = (drag: ActivePawnDrag, position: GmPoint) => {
    const destination = dropAtPointer(drag, position)
    const host = viewport.current?.parentElement
    if (destination && host) pawnPreview.current?.show({ ...destination.drop, at: destination.at, token: drag.token, host })
  }
  const scheduleEdgePan = (drag: ActivePawnDrag) => {
    if (drag.edgeFrame !== undefined) return
    const edge = (value: number, min: number, max: number) => value < min || value >= max ? 0
      : value < min + 28 ? -Math.ceil((min + 28 - value) / 4)
      : value > max - 28 ? Math.ceil((value - max + 28) / 4) : 0
    const frame = () => {
      drag.edgeFrame = undefined
      const surface = viewport.current, position = drag.position
      if (pawnDrag.current !== drag || !surface || !position) return
      if (!validGeometry(drag)) { cancelPawnDrag(true); return }
      const { viewport: bounds } = drag.geometry
      if (position.x < bounds.left || position.x >= bounds.right || position.y < bounds.top || position.y >= bounds.bottom) return
      const dx = edge(position.x, bounds.left, bounds.right)
      const dy = edge(position.y, bounds.top, bounds.bottom)
      if (!dx && !dy) return
      const { scrollLeft, scrollTop } = surface
      surface.scrollBy({ left: dx, top: dy, behavior: 'instant' })
      if (surface.scrollLeft === scrollLeft && surface.scrollTop === scrollTop) return
      const next = dragGeometry()
      if (!next) { cancelPawnDrag(true); return }
      drag.geometry = next
      showDestination(drag, position)
      drag.edgeFrame = requestAnimationFrame(frame)
    }
    drag.edgeFrame = requestAnimationFrame(frame)
  }
  useEffect(() => () => {
    const frame = pawnDrag.current?.edgeFrame
    if (frame !== undefined) cancelAnimationFrame(frame)
  }, [])
  const finishGesture = (pointer: number, position?: GmPoint) => {
    const current = pawnDrag.current
    if (current?.pointer === pointer) {
      if (!position || current.moved) {
        const stale = !validGeometry(current) || current.action.revision !== interaction?.drag?.revision(current.token.id)
        const displayed = pawnPreview.current?.displayed()
        const released = position && !stale && dropAtPointer(current, position)
        const matches = !!released && !!displayed && !gmHasDirection(displayed.at, released.at) && displayed.fit === released.drop.fit
        cancelPawnDrag(stale || (!!position && !matches), matches)
        if (matches && gmHasDirection(displayed.at, current.token)) current.action.release(displayed.at, displayed)
      } else pawnDrag.current = undefined
    }
    if (pan.current?.pointer === pointer) pan.current = undefined
    if (areaDrag.current?.pointer === pointer) areaDrag.current = undefined
    if (touches.current.delete(pointer) && touches.current.size < 2) pinch.current = undefined
  }
  return <><div className="gm-public-viewport" ref={viewport} tabIndex={0} aria-label={t('Mapa dos jogadores', 'Player map')}
    data-follow={Boolean(followed)} data-public-inspecting={inspectMode || undefined} data-interactive={Boolean(interaction) || undefined}
    onKeyDown={(event) => {
      if (event.key === 'Escape' && inspectMode) {
        setInspectMode(false); setInspection(undefined); return
      }
      if (event.key === 'Escape' && interaction?.cancelPreview) {
        event.preventDefault(); interaction.cancelPreview(); return
      }
      if ((!interaction?.destination && !inspectMode) || event.target !== event.currentTarget) return
      const selected = scene.tokens.find(({ id }) => id === interaction?.selected)
      const point = inspectMode ? inspectionCursor : cursor ?? (selected ? gmDestinationCell(gmFootprintCenter(selected)) : { x: 0, y: 0 })
      const horizontal = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
      const vertical = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0
      if (horizontal || vertical) {
        event.preventDefault()
        const next = { x: Math.max(0, Math.min(columns - 1, point.x + horizontal)), y: Math.max(0, Math.min(rows - 1, point.y + vertical)) }
        if (inspectMode) setInspectionCursor(next)
        else setCursor(next)
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        if (inspectMode) inspectPoint(point)
        else interaction?.destination?.(point)
      }
    }}
    onPointerDown={(event) => {
      if (!touches.current.size) suppressClick.current = false
      if (inspectMode || followed || event.button !== 0) return
      const target = event.currentTarget
      if (interaction && event.pointerType === 'touch') {
        touches.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
        const frame = gmTouchFrame(touches.current.values())
        if (touches.current.size > 1) { cancelPawnDrag(); areaDrag.current = undefined }
        if (frame && frame.span >= 2 && !pinch.current) {
          pinch.current = { span: frame.span, zoom }
          pan.current = undefined
          suppressClick.current = true
        }
      }
      if (!event.isPrimary || pinch.current) return
      const start = { x: event.clientX, y: event.clientY }
      if (interaction?.areaHandle && event.target instanceof Element && event.target.closest('[data-area-handle]')) {
        areaDrag.current = { pointer: event.pointerId, move: interaction.areaHandle.move }
        target.setPointerCapture(event.pointerId)
        suppressClick.current = true
        return
      }
      if (interaction?.drag && event.target instanceof Element) {
        const marker = event.target.closest<HTMLButtonElement>('button[data-live-pawn]')
        const token = marker && scene.tokens.find(({ id }) => String(id) === marker.dataset.livePawn)
        const action = token && interaction.drag.prepare(token.id)
        const grab = action && cellFromClient(start)
        const geometry = action && dragGeometry()
        if (marker && token && action && grab && geometry && gmFootprintCells(token, hex).some((cell) => !gmHasDirection(cell, grab))) {
          marker.setPointerCapture(event.pointerId)
          pawnDrag.current = { pointer: event.pointerId, token, start, grab, geometry, moved: false, action, ended: interaction.drag.ended }
          return
        }
      }
      if (!interaction && target.scrollWidth === target.clientWidth && target.scrollHeight === target.clientHeight) return
      if (!interaction) target.setPointerCapture(event.pointerId)
      pan.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, left: target.scrollLeft, top: target.scrollTop, dragging: !interaction }
    }} onPointerMove={(event) => {
      const point = { x: event.clientX, y: event.clientY }
      if (interaction && touches.current.has(event.pointerId)) {
        const previous = gmTouchFrame(touches.current.values())
        touches.current.set(event.pointerId, point)
        const frame = gmTouchFrame(touches.current.values())
        const bounds = map.current?.getBoundingClientRect()
        if (previous && frame && pinch.current && bounds?.width && bounds.height) {
          const next = Math.max(.5, Math.min(3, pinch.current.zoom * frame.span / pinch.current.span))
          if (next !== zoom) {
            zoomAnchor.current = { point: frame.middle, fraction: { x: (previous.middle.x - bounds.left) / bounds.width,
              y: (previous.middle.y - bounds.top) / bounds.height } }
            interaction.onZoom(next)
          }
          return
        }
      }
      if (areaDrag.current?.pointer === event.pointerId) {
        const target = cellFromClient(point)
        if (target && target.x >= 0 && target.x < columns && target.y >= 0 && target.y < rows) areaDrag.current.move(target)
        return
      }
      const dragging = pawnDrag.current
      if (dragging?.pointer === event.pointerId) {
        if (!validGeometry(dragging)) { cancelPawnDrag(true); return }
        if (!dragging.moved && !gmDragThresholdReached(dragging.start, point)) return
        if (!dragging.moved) {
          dragging.moved = true
          suppressClick.current = true
          setPointerCell(undefined)
          setCursor(undefined)
          setDraggedId(dragging.token.id)
          interaction?.drag?.started(dragging.token)
        }
        dragging.position = point
        showDestination(dragging, point)
        if (zoom > 1 && event.pointerType === 'mouse') scheduleEdgePan(dragging)
        return
      }
      const current = pan.current
      if (current?.pointer !== event.pointerId) return
      if (!current.dragging && Math.hypot(current.x - event.clientX, current.y - event.clientY) < 6) return
      if (!current.dragging) {
        current.dragging = true
        suppressClick.current = true
        event.currentTarget.setPointerCapture(event.pointerId)
      }
      event.currentTarget.scrollTo(current.left + current.x - event.clientX, current.top + current.y - event.clientY)
    }} onScroll={() => {
      if (pawnDrag.current && !validGeometry(pawnDrag.current)) cancelPawnDrag(true)
      if (viewportSize) reportCamera(zoom)
    }} onPointerUp={(event) => finishGesture(event.pointerId, { x: event.clientX, y: event.clientY })}
    onPointerCancel={(event) => finishGesture(event.pointerId)} onLostPointerCapture={(event) => finishGesture(event.pointerId)}>
    <div className="gm-public-stage">
      <section ref={map} className="gm-public-map" data-targetable={Boolean(interaction?.destination) || undefined} style={{ '--gm-cell': `${cell}px`, width: mapCells(size.width), height: mapCells(size.height) } as CSSProperties}
        onPointerMove={(event) => {
          if (!interaction?.assess || event.pointerType !== 'mouse' || event.buttons) return
          const point = cellFromClient({ x: event.clientX, y: event.clientY })
          if (!point) return
          setPointerCell((current) => current?.x === point.x && current.y === point.y ? current : point)
        }} onPointerLeave={() => setPointerCell(undefined)}
        onClick={(event) => {
          if (suppressClick.current) return
          const point = cellFromClient({ x: event.clientX, y: event.clientY })
          if (!point) return
          if (inspectMode) inspectPoint(point)
          else if (event.target === event.currentTarget) interaction?.destination?.(point)
        }}>
        {inspectMode && <span className="gm-map-inspection-cell" aria-hidden="true" style={{
          left: mapCells(gmCellCenter(inspectionCursor, hex).x - .5),
          top: mapCells(gmCellCenter(inspectionCursor, hex).y - .5),
        }} />}
        {scene.background && <GmMapImage className="gm-public-underlay" image={scene.background} />}
        {cursor && interaction?.destination && <span className="live-map-cursor" aria-hidden="true"
          style={{ left: mapCells(cursor.x), top: mapCells(cursor.y) }} />}
        {pointerCell && interaction?.assess && <span className="live-map-hover" aria-hidden="true"
          data-fit={interaction.assess(pointerCell)} style={{ left: mapCells(pointerCell.x), top: mapCells(pointerCell.y) }} />}
        {visible && <div className="gm-public-grid" data-hex={hex} style={{ color, opacity }} aria-hidden="true">
          {hex && <GmHexLines columns={columns} rows={rows} />}
        </div>}
        <DiscoveryPins list={scene.discoveries}/>
        {scene.overlays.map((overlay) => <GmMapArea key={overlay.id} area={overlay}
          variant="public" color={overlay.color} opacity={overlay.opacity} />)}
        {interaction?.range && <GmMovementRange cells={interaction.range} />}
        {scene.previewArea && <GmMapArea area={scene.previewArea} variant="public" color={interaction ? 'teal' : 'amber'} />}
        {interaction?.areaHandle && <span className="live-area-handle" data-area-handle title={t('Arrastar prévia de área', 'Drag area preview')}
          style={{ left: mapCells(interaction.areaHandle.point.x + .8), top: mapCells(interaction.areaHandle.point.y + .8) }} />}
        {scene.actionArea && <div className="gm-public-action-area" aria-hidden="true">
          {scene.actionArea.map(({ x, y }) => <span key={`${x},${y}`} data-x={x} data-y={y}
            style={{ left: mapCells(x), top: mapCells(y) }} />)}
        </div>}
        {scene.tokens.map((token, index) => {
          const { id, x, y, width = 1, height = 1, kind, color: tokenColor, shape, footprint, facing, label, name, conditions, effects, health } = token
          const controllable = interaction?.controllable.has(id)
          const Marker = controllable ? 'button' : 'div'
          const semantic = gmMapSemantic(token)
          const number = typeof id === 'number' ? id : index + 1
          const tokenName = name || (semantic !== 'marker' && semantic !== 'creature' ? semanticName(semantic) : undefined) || t(`Marcador ${number}`, `Marker ${number}`)
          const point = gmCellCenter({ x, y }, hex)
          const markerWidth = hex && width === 1 ? .84 : width
          const markerHeight = height * (hex ? hexRowStep : 1)
          const conditionNames = conditions?.map((condition) => statusRules[condition][scene.language].name) ?? []
          const effectLabels = effects?.map(({ id, name, die, remaining }) => ({
            id, text: die !== undefined ? `${name} (Cd${die})`
              : remaining !== undefined ? `${name} · ${remaining} ${remaining === 1 ? t('intervalo', 'interval') : t('intervalos', 'intervals')}` : name,
          })) ?? []
          const hitPoints = health?.points && t(`${health.points.current}/${health.points.max} PV`, `${health.points.current}/${health.points.max} HP`)
          const healthBar = health?.fraction === undefined ? undefined : t(`Vida ${Math.round(health.fraction * 100)}%`,
            `Health ${Math.round(health.fraction * 100)}%`)
          const silhouette = hex ? undefined : footprint
          const direction = silhouette && facing && gmFacingLabel(facing, scene.language === 'en')
          const healthIndicator = health?.fraction !== undefined && <span className="gm-public-health" aria-hidden="true">
            <span style={{ width: `${health.fraction * 100}%` }} /></span>
          return <Marker key={id} role={controllable ? undefined : 'img'} type={controllable ? 'button' : undefined}
            aria-pressed={controllable ? interaction?.selected === id : undefined} data-live-pawn={interaction ? id : undefined}
            data-x={interaction ? x : undefined} data-y={interaction ? y : undefined}
            data-overlap={interaction?.highlighted?.has(id) || undefined}
            data-grabbable={!!interaction?.drag?.revision(id) || undefined} data-drag-origin={draggedId === id || undefined}
            onClick={controllable ? (event) => {
              event.stopPropagation()
              if (suppressClick.current && event.detail !== 0) return
              setCursor(undefined)
              if (inspectMode) {
                const point = event.detail === 0 ? token : cellFromClient({ x: event.clientX, y: event.clientY })
                if (point) inspectPoint(point, token)
                return
              }
              interaction?.choose(token)
              if (event.detail === 0) viewport.current?.focus({ preventScroll: true })
            } : undefined}
            aria-label={[tokenName, ...conditionNames, ...effectLabels.map(({ text }) => text),
            hitPoints ?? healthBar].filter(Boolean).join(' · ')}
            aria-description={direction ? t(`Frente: ${direction}`, `Facing: ${direction}`) : undefined}
            className="gm-public-marker" data-semantic={semantic} data-map-inspected={inspection?.id === id || undefined} data-color={tokenColor} data-kind={kind} data-shape={silhouette ? undefined : shape} data-start={x === 0 || undefined}
            data-footprint={width > 1 || height > 1 ? 'large' : undefined}
            data-silhouette={silhouette ? true : undefined}
            data-end={x + width >= columns || undefined} data-bottom={y + height >= rows || undefined}
            style={{ left: mapCells(point.x - (hex && markerWidth < 1 ? markerWidth / 2 : .5)),
              top: mapCells(point.y - (hex ? hexRowStep / 2 : .5)), width: mapCells(markerWidth), height: mapCells(markerHeight) }}>
            <GmPublicPawnBody token={token} number={number} health={healthIndicator} hex={hex} />
            {(label || conditionNames.length > 0 || effectLabels.length > 0 || hitPoints) && <div className="gm-public-marker-label" aria-hidden="true">
              {label && <strong>{tokenName}</strong>}
              {conditionNames.length > 0 && <small>{conditionNames.join(' · ')}</small>}
              {effectLabels.map(({ id, text }) => <small className="gm-public-effect" key={id}>{text}</small>)}
              {hitPoints && <small>{hitPoints}</small>}
            </div>}
          </Marker>
        })}
        {interaction && <GmPublicPawnPreview ref={pawnPreview} language={scene.language} />}
      </section>
    </div>
  </div>
  <div className="gm-public-inspection-dock">
    <button type="button" className="gm-button" aria-pressed={inspectMode} onClick={() => {
      setInspectMode(!inspectMode); if (inspectMode) setInspection(undefined)
      viewport.current?.focus({ preventScroll: true })
    }}><Search size={16} aria-hidden="true" />{t('Inspecionar mapa', 'Inspect map')}</button>
    <GmMapLegend tokens={scene.tokens} geometry={scene.grid} publicView hasAreas={!!scene.overlays.length && !hex} openType={(type) => {
      if (type === 'area' && scene.overlays.length) {
        const first = scene.overlays[0]
        const point = gmAreaInspectionPoint(first, scene.grid)
        setInspectionCursor(point)
        setInspection({ point, id: 'area:' + first.id })
        return
      }
      const token = scene.tokens.find((item) => gmMapSemantic(item) === type)
      const point = token ? { x: token.x, y: token.y } : { x: 0, y: 0 }
      setInspectionCursor(point)
      setInspection({ point, id: token?.id })
    }} />
    {inspection && <GmMapInspector tokens={scene.tokens} inspection={inspection} hex={hex} areas={scene.overlays} onChange={setInspection}
      discovery={<PublicFinds list={scene.discoveries} point={inspection.point}/>}
      onClose={() => { setInspectMode(false); setInspection(undefined) }} publicView
      rules={interaction?.inspectionRules} reference={interaction?.inspectionReference} />}
  </div></>
}

export default function GmPresentation({ id }: { id: string }) {
  const { scene, live } = usePublicScene(id)
  const language = useLanguage()
  const resolvedLanguage = scene?.language ?? language
  const t = translate(resolvedLanguage)
  const [zoom, setZoom] = useState(1)
  const [centerRequest, setCenterRequest] = useState(0)
  const [fullScreenIssue, setFullScreenIssue] = useState(false)
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    document.title = resolvedLanguage === 'en' ? 'Player map · Vagabond Codex' : 'Mesa para jogadores · Vagabond Codex'
  }, [resolvedLanguage])
  const fullScreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (root.current) await root.current.requestFullscreen()
      setFullScreenIssue(false)
    } catch { setFullScreenIssue(true) }
  }
  return <main className="gm-presentation" ref={root} lang={resolvedLanguage === 'en' ? 'en' : 'pt-BR'}>
    <h1 className="sr-only">{t('Mesa para jogadores', 'Player map')}</h1>
    {scene && <PublicMap scene={scene} zoom={zoom} centerRequest={centerRequest} />}
    {!scene && <p className="gm-public-empty" role="status">{t('Aguardando o mapa da Mesa do Mestre…', 'Waiting for the GM map…')}</p>}
    {scene && !live && <p className="gm-public-status" role="status">{t('Aguardando conexão com a Mesa do Mestre.', 'Waiting to reconnect to the GM table.')}</p>}
    {fullScreenIssue && <p className="gm-public-status" role="status">{t('Tela cheia indisponível neste navegador.', 'Full screen is unavailable in this browser.')}</p>}
    {scene && scene.clocks.length > 0 && <aside className="gm-public-clocks" aria-label={t('Relógios públicos', 'Public clocks')}>
      {scene.clocks.map(({ id: clock, name, filled, segments }) => <div key={clock}>
        <strong>{name}</strong><progress value={filled} max={segments} aria-label={name} />
      </div>)}
    </aside>}
    <div className="gm-public-controls" role="group" aria-label={t('Controles de apresentação', 'Presentation controls')}>
      {scene && !scene.camera && <>
        <button type="button" aria-label={t('Diminuir zoom', 'Zoom out')} disabled={zoom <= 1}
          onClick={() => setZoom((value) => Math.max(1, value - .25))}><Minus size={18} aria-hidden="true" /></button>
        <output aria-label="Zoom">{Math.round(zoom * 100)}%</output>
        <button type="button" aria-label={t('Aumentar zoom', 'Zoom in')} disabled={zoom >= 3}
          onClick={() => setZoom((value) => Math.min(3, value + .25))}><Plus size={18} aria-hidden="true" /></button>
        <button type="button" aria-label={t('Ajustar e centralizar mapa', 'Fit and center map')} onClick={() => {
          setZoom(1); setCenterRequest((value) => value + 1)
        }}><Focus size={18} aria-hidden="true" /></button>
      </>}
      <ThemeToggle />
      <button type="button" aria-label={t('Alternar tela cheia', 'Toggle full screen')} onClick={() => void fullScreen()}>
        <Maximize size={18} aria-hidden="true" /></button>
    </div>
  </main>
}
