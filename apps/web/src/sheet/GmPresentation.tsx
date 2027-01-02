import { actorBounds, formOf, type BattlefieldHealth } from '../battlefield/scene'
import { DisplayMonitor, transportTimeout, type DisplayRequest, type DisplayReport, type DisplayStatus } from './gm-display-health'
import { trace } from '../battlefield/trace'
import { battlefieldMode, useBattlefield } from '../battlefield/Battlefield'
import { unproject } from '../battlefield/projection'
import {idleBlocked} from '../art/idle-profile'
import {gmFlying} from './gm-contact'
import { GmWeather } from './GmWeather'
import { GmAtmosphere } from './GmAtmosphere'
import { changeAtmosphere } from '../battlefield/view-options'
import { acceptsCue, type SceneCue } from '@vagabond/domain/gm-atmosphere'
import { FieldMist, GmSpellZones, groundSpells } from './GmSpellZones'
import { FormChange } from '../art/FormChange'
import { BattleIndicators } from './BattleIndicators'
import { useAttachments } from './gm-attachments'
import { acceptsImpact, impactStamp, projectImpact, type CombatMessage } from '@vagabond/domain/gm-combat-effect'
import { ManualImpact, showImpact } from './GmCombatEffects'
import { GmRemains } from './GmRemains'
import { initialLanguage, routePath } from '../navigation'
import { DiscoveryPins, PublicFinds } from './GmDiscoveries'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Focus, Maximize, Minus, MonitorUp, Plus, Search, Settings2 } from 'lucide-react'
import { statusRules } from '@vagabond/rulebook/status'
import { gmCellAt, gmCellCenter, gmGridSize, hexRowStep } from '@vagabond/domain/gm-grid'
import { gmMapSemantic } from '@vagabond/domain/gm-map-semantics'
import { gmFacingLabel } from '@vagabond/domain/gm-facing'
import {
  applyPresentationUpdate, samePublicDrawing, createGmPresentationId, gmPresentationChannel, gmPresentationSettingsKey, initialGmPresentationSettings,
  isPresentationMessage, isPresentationRequest, presentationUpdate, projectGmScene, restoreGmPresentationSettings, sameGmScene,
} from '@vagabond/domain/gm-presentation'
import type { GmPresentationCamera, GmPresentationSettings, GmPresentationSource, GmPublicScene, GmVisualView,
  PresentationFrame, PresentationMessage } from '@vagabond/domain/gm-presentation'
import { gmMapCells as mapCells } from './gm-map-geometry'
import { GmMapArea } from './GmMapArea'
import { GmCastGuide } from './GmCastGuide'
import { GmFootprintBody } from './GmFootprintBody'
import { GmMapInspector, GmMapLegend, gmAreaInspectionPoint, gmInspectableAreas, mapItemsAt, useGmMapInspection, useGmSemanticName } from './GmMapInspector'
import { GmHexLines } from './GmHexLines'
import { markerIcons, initials } from './gm-marker-icons'
import { LanguageContext, translate, useLanguage, useT } from './language'
import { ThemeToggle } from './ThemeToggle'
import { gmScenery } from '@vagabond/domain/gm-scenery'
import { groundNames, groundStyle } from './gm-environment'
import { Sprite } from '../art/Sprite'
import {GroundInspector} from './GmGroundControls'
import {FlankLayer,FlankNote,publicThreats} from './GmFlanks'
import {GmLightingLayer,useIllumination} from './GmLighting'
import { GmLightIcons } from './GmLightIcons'
import {LightInspector} from './GmGroundControls'
import { GmContact } from './GmContact'
import { projectTravel, receiveTravel, useTravel } from './gm-travel'
import { entering, publicEntrances, receiveReveals } from './gm-reveal'
import { GmReliefFloor,useGround } from './GmRelief'
import { GmSurroundings } from './GmSurroundings'
import { dioramaBackdrop } from './gm-diorama-backdrop'
import { useSceneArt, scenePitch } from './GmSceneArt'
import './gm.css'
import './gm-map-facing.css'
import './gm-diorama.css'
import './gm-presentation.css'
import './gm-environment.css'

const requestEveryMs = 3_000
const staleAfterMs = transportTimeout

type LabelBox = { left: number; top: number; width: number; height: number }
function positionPublicLabels(map: HTMLElement) {
  if (!map.querySelector('.gm-public-marker-label')) return
  const nativeBoxes = actorBounds.get(map)
  const cell = parseFloat(map.style.getPropertyValue('--gm-cell'))
  const markerBoxes = [...map.querySelectorAll<HTMLElement>('.gm-public-marker')].flatMap((marker) => {
    const label = marker.querySelector<HTMLElement>('.gm-public-marker-label')
    const actor = marker.dataset.kind !== 'object'
    if (!actor && !label) return []
    const compact = marker.hasAttribute('data-small-caption')
    const native = nativeBoxes?.get(Number(marker.dataset.token))
    const ink = native?.ink ?? native
    if (native && ink) return [{
      originX: compact ? 0 : marker.offsetLeft, originY: compact ? 0 : marker.offsetTop,
      center: (native.x + native.width / 2) * cell,
      left: ink.x * cell, top: ink.y * cell, width: ink.width * cell, height: ink.height * cell,
      compact, actor, label, labelWidth: compact ? 0 : label?.offsetWidth ?? 0, labelHeight: compact ? 0 : label?.offsetHeight ?? 0,
    }]
    const canvas = actor && marker.querySelector('canvas')
    // A long vertical base can be much taller than its sideways sprite.
    // Keep the name and bar with the visible figure after a turn.
    const bounds = marker.getBoundingClientRect()
    const box = canvas ? canvas.getBoundingClientRect() : bounds
    const originX = marker.offsetLeft, originY = marker.offsetTop
    return [{
      originX, originY, center: originX + box.left - bounds.left + box.width / 2,
      left: originX + box.left - bounds.left, top: originY + box.top - bounds.top,
      width: box.width, height: box.height,
      compact, actor, label, labelWidth: label?.offsetWidth ?? 0, labelHeight: label?.offsetHeight ?? 0,
    }]
  })
  const { clientWidth, clientHeight } = map
  const bounds = map.getBoundingClientRect()
  const labels: LabelBox[] = Array.from(map.querySelectorAll('.gm-map-conditions, .gm-hex'), node => {
    const r = node.getBoundingClientRect()
    return { left: r.left - bounds.left, top: r.top - bounds.top, width:r.width, height:r.height }
  })
  const overlap = (a: LabelBox, b: LabelBox) =>
    Math.max(0, Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left)) *
    Math.max(0, Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top))
  const edge = (value: number, limit: number, length: number) => Math.max(0, Math.min(value, limit - length))
  // Place character names first, then fit terrain captions around them.
  markerBoxes.sort((a,b) => Number(b.actor)-Number(a.actor))
  const obstacles = markerBoxes.filter(box => box.actor)
  const diorama = nativeBoxes && map.hasAttribute('data-diorama')
  for (const marker of markerBoxes) {
    const label = marker.label
    if (!label || marker.compact) continue
    const { labelWidth: width, labelHeight: height } = marker
    const centered = marker.center - width / 2
    const middle = marker.top + (marker.height - height) / 2
    const gap = 3
    const candidates = [
      [centered, marker.top + marker.height + gap],
      [centered, marker.top - height - gap],
      ...(diorama && marker.actor ? [-.2,.2].map(shift => [centered + shift*width, marker.top - height - gap]) : []),
      ...(nativeBoxes ? [[centered, marker.top + marker.height + height + gap*2], [centered,marker.top - 2*(height+gap)]] : []),
      [marker.left + marker.width + gap, middle],
      [marker.left - width - gap, middle],
      [marker.left + marker.width, marker.top - height],
      [marker.left - width, marker.top - height],
      [marker.left + marker.width, marker.top + marker.height],
      [marker.left - width, marker.top + marker.height],
      // Dense ranks may need a second row. Try the nearest alternatives
      // before allowing text to intersect a neighbour's label.
      ...[-1, 1].flatMap(side => [-.45,0,.45].map(dx => [
        centered + dx * width,
        side < 0 ? marker.top - 2 * (height + gap) : marker.top + marker.height + height + 2 * gap,
      ])),
      [centered, marker.top + marker.height - height - gap],
    ]
    let best!: LabelBox, lowest = Infinity
    placement: for (const [left, top] of candidates) {
      const candidate = { left: edge(left!, clientWidth, width), top: edge(top!, clientHeight, height), width, height }
      const below = diorama && marker.actor && candidate.top > middle
      const distance = nativeBoxes ? (candidate.left-centered)**2*.2 + (candidate.top-middle)**2*.08 + (below ? width*width*.01 : 0) : 0
      if (distance >= lowest) continue
      let labelCost = 0, actorCost = 0
      for (const box of labels) {
        labelCost += overlap(candidate, box) * (nativeBoxes ? 4 : 12)
        if (distance + labelCost >= lowest) continue placement
      }
      for (const box of obstacles) {
        actorCost += overlap(candidate, box) * 7
        if (distance + labelCost + actorCost >= lowest) continue placement
      }
      const score = distance + labelCost + actorCost
      if (score >= lowest) continue
      best = candidate
      lowest = score
      if (!score) break
    }
    label.style.left = `${best.left - marker.originX}px`
    label.style.top = `${best.top - marker.originY}px`
    if (!label.dataset.positioned) label.dataset.positioned = 'true'
    labels.push(best)
  }
}

function getSettings() {
  try { return restoreGmPresentationSettings(localStorage.getItem(gmPresentationSettingsKey)) }
  catch { return initialGmPresentationSettings }
}

// A reload loses the WindowProxy, but the display still has its window.name.
// Keep only the channel nonce in this GM tab, scoped to the current desk.
function resumeChannel(key: string) {
  try {
    const id = sessionStorage.getItem(key)
    if (id && /^[a-f0-9]{24}$/.test(id)) return id
  } catch { /* Live connections also work with browser storage disabled. */ }
}

function onResume(callback: () => void) {
  const events = ['pageshow', 'focus', 'online', 'visibilitychange', 'fullscreenchange']
  for (const name of events) window.addEventListener(name, callback)
  return () => { for (const name of events) window.removeEventListener(name, callback) }
}

export function useGmPresentation({ encounter, heroes, clocks, actionArea, previewArea, cast }: Omit<GmPresentationSource, 'camera'>,
  scope: string, ready: boolean, encounterScope: string, restoration = 0) {
  const language = useLanguage()
  const sceneId = useMemo(() => createGmPresentationId(), [encounterScope, restoration])
  const key = 'gm-display/' + scope
  const [resume] = useState(() => resumeChannel(key))
  const [id] = useState(() => resume ?? createGmPresentationId())
  const [connection, setConnection] = useState<DisplayStatus>({ state: resume ? 'retry' : 'offline' })
  const monitor = useRef<DisplayMonitor>(undefined)
  const checkDisplay = useCallback(() => {
    const status = viewer.current?.closed ? { state: 'offline' as const } : monitor.current?.status(Date.now())
    if (status) setConnection(previous => previous.state === status.state && previous.reason === status.reason ? previous : status)
  }, [])
  const [attempt, retry] = useState(0)
  const [settings, setSettings] = useState(getSettings)
  const [open, setOpen] = useState(!!resume)
  const [view, reportView] = useState<GmVisualView>()
  const [canFollow, setCanFollow] = useState(false)
  const [issue, setIssue] = useState<'popup' | 'channel' | 'preferences'>()
  const channel = useRef<BroadcastChannel>(undefined)
  const viewer = useRef<Window>(undefined)
  const latest = useRef<PresentationFrame>(undefined)
  // Leave room for bursts within a millisecond and keep late packets from
  // the previous document below the new scene and impact sequences.
  const revision = useRef(Date.now() * 1000)
  const camera = useRef<GmPresentationCamera>(undefined)
  // A turn is announced explicitly. Selection, targeting and dragging stay private.
  const [announcement, announce] = useState<{ id: number; sceneId: string; round: number }>()
  const turn = announcement?.sceneId === sceneId && announcement.round === encounter.time.round ? announcement.id : undefined
  const showTurn = useCallback((id?: number) => {
    announce(id === undefined ? undefined : { id, sceneId, round: encounter.time.round })
  }, [sceneId, encounter.time.round])
  const project = useCallback(() => ({
    ...projectGmScene({ turn, view, encounter, heroes, clocks, actionArea, previewArea, cast }, settings, language), sceneId,
  }), [encounter, heroes, clocks, actionArea, previewArea, cast, language, settings, view, sceneId, turn])
  const scene = useMemo(() => open ? project() : undefined, [open, project])
  useEffect(() => {
    if (announcement && scene?.turn !== announcement.id) announce(undefined)
  }, [announcement, scene?.turn])
  const publish = useCallback((scene: GmPublicScene, cameraOnly = false, moves?:GmPresentationSource['encounter']['tokens']) => {
    const previous = latest.current
    if (!channel.current || (previous && !cameraOnly && sameGmScene(previous.scene, scene))) return
    const next = { type: 'scene', revision: ++revision.current,
      scene: moves ? publicEntrances(previous, scene, moves) : scene } satisfies PresentationFrame
    latest.current = next
    const newScene = previous?.scene.sceneId !== next.scene.sceneId
    monitor.current?.publish(newScene, Date.now())
    if (newScene) checkDisplay()
    const travel = moves && previous?.scene.sceneId === scene.sceneId ? projectTravel(moves, previous?.scene, scene) : undefined
    let update=presentationUpdate(previous,next)
    // Bind live additions to their predecessor. Reconnection always receives
    // the standalone frame above and must never play an entrance.
    if (previous && update.type === 'scene' && next.scene.sceneId === previous.scene.sceneId &&
      !previous.scene.background && !next.scene.background && next.scene.tokens.length > previous.scene.tokens.length) {
      update = { ...update, baseRevision: previous.revision }
    }
    trace?.stage('publish')
    channel.current.postMessage(travel?.length ? {...update,travel}:update)
  }, [checkDisplay])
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
    if (!open || !ready) return
    let active: BroadcastChannel
    try { active = new BroadcastChannel(gmPresentationChannel(id)) }
    catch { setIssue('channel'); return }
    channel.current = active
    const display = monitor.current = new DisplayMonitor()
    const reconnect = () => {
      checkDisplay()
      if (latest.current) active.postMessage(latest.current)
    }
    const unsubscribe = onResume(reconnect)
    active.onmessageerror = reconnect
    active.onmessage = ({ data }: MessageEvent<unknown>) => {
      if (!latest.current) return
      if (display.receive(data, latest.current, Date.now())) { checkDisplay(); return }
      if (!isPresentationRequest(data)) return
      display.request(data, Date.now())
      checkDisplay()
      const { revision } = latest.current
      if (data.revision === revision) {
        active.postMessage({ type: 'alive', revision } satisfies PresentationMessage)
      } else active.postMessage(latest.current)
    }
    const watchdog = window.setInterval(checkDisplay, 300)
    const timer = window.setInterval(() => {
      if (display.status(Date.now()).state !== 'offline') return
      // Detached windows can lose their proxy. Only the receiver can
      // acknowledge a frame. Keep listening even after a long suspension.
      if (latest.current) active.postMessage({ type: 'alive', revision: latest.current.revision })
    }, requestEveryMs)
    return () => {
      unsubscribe()
      window.clearInterval(watchdog)
      window.clearInterval(timer)
      active.postMessage({ type: 'closed', revision: revision.current } satisfies PresentationMessage)
      active.close()
      channel.current = undefined
      monitor.current = undefined
      latest.current = undefined
    }
  }, [open, id, ready, attempt, checkDisplay])

  useEffect(() => {
    if (scene) publish(canFollow && settings.followCamera ? { ...scene, camera: camera.current } : scene,false,encounter.tokens)
  }, [scene, canFollow, settings.followCamera, publish, encounter.tokens, ready, attempt])

  const present = () => {
    if (typeof BroadcastChannel !== 'function') { setIssue('channel'); return }
    if (viewer.current && !viewer.current.closed) {
      viewer.current.focus()
      if (connection.state === 'offline') retry(n => n + 1)
      return
    }
    // Keep the channel nonce out of server request paths and referrers.
    const next = window.open(`${routePath('gm-apresentacao')}?battlefield=${battlefieldMode()}`, `vagabond-player-view-${id}`)
    if (!next) { setIssue('popup'); return }
    next.opener = null
    viewer.current = next
    setIssue(undefined)
    try { sessionStorage.setItem(key, id) } catch { /* The current connection remains usable. */ }
    setConnection({ state: 'retry' })
    setOpen(true)
  }

  const retryRenderer = () => {
    if (latest.current && monitor.current) channel.current?.postMessage(monitor.current.retry(latest.current))
  }

  const change = useMemo(() => (key: keyof GmPresentationSettings, checked: boolean) => {
    const next = { ...settings, [key]: checked }
    setSettings(next)
    try {
      localStorage.setItem(gmPresentationSettingsKey, JSON.stringify(next))
      setIssue((previous) => previous === 'preferences' ? undefined : previous)
    } catch { setIssue('preferences') }
  }, [settings])
  const sequence = useRef(Date.now() * 1000)
  const privateSequence = useRef(0)
  const cue = (kind:SceneCue) => {
    const time = Date.now()
    changeAtmosphere({cue:kind,time})
    const frame = latest.current
    if (settings.background && settings.combatEffects && frame && frame.scene.sceneId === sceneId && !frame.scene.grid.hex)
      channel.current?.postMessage({type:'cue',kind,sceneId,time,revision:frame.revision,sequence:++sequence.current})
  }
  const send = (effect: import('./gm-effect-field').StagedEffect) => {
    const frame = latest.current
    if (!settings.combatEffects) return
    // A public marker can still have private conditions. Check the original
    // participant here, before sending any effects or filtered recipient IDs.
    const allowed = (id: number) => {
      if (!id) return true
      const token = encounter.tokens.find(t => t.id === id)
      if (!token || token.publication?.showEffects === false) return false
      const actor = token.heroId !== undefined ? heroes.find(h => h.id === token.heroId)
        : encounter.enemies.find(e => e.id === token.enemyId)
      return !actor?.conditions.includes('invisible')
    }
    const impact = frame && frame.scene.sceneId === sceneId && channel.current && allowed(effect.attacker) &&
      (!effect.field || effect.audience && (!effect.aimedAt || allowed(effect.aimedAt)))
      ? projectImpact({ ...effect, targets: effect.targets.filter(allowed), hurt: effect.hurt?.filter(allowed),
        field: effect.audience }, frame.scene) : undefined
    const eventId = impact ? ++sequence.current : ++privateSequence.current
    const stamp = impactStamp(frame?.revision ?? 0, eventId, Date.now(), sceneId)
    // Let the player start painting while the GM resolves local ink bounds.
    if (frame && impact) {
      channel.current?.postMessage({ ...impact, stamp, type: 'impact', revision: frame.revision,
        sequence: eventId } satisfies CombatMessage)
    }
    showImpact({ ...effect, stamp }, '.gm-grid:not(.gm-public-map)')
  }
  return { present, settings, change, issue, canFollow, reportCamera, reportView, send, cue, scene, sceneId, connection, retryRenderer, showTurn }
}

export function GmPresentationControls({ presentation }: { presentation: ReturnType<typeof useGmPresentation> }) {
  const t = useT()
  const { settings, change, canFollow } = presentation
  const fields = useMemo(() => ([
    { key: 'background', label: t('Imagem de fundo', 'Map background') },
    { key: 'grid', label: t('Grade', 'Grid') },
    { key: 'names', label: t('Nomes públicos', 'Public names') },
    { key: 'conditions', label: t('Estados e efeitos autorizados', 'Revealed conditions and effects') },
    { key: 'heroHealth', label: t('PV dos protagonistas', 'Hero hit points') },
    { key: 'healthBars', label: t('Barras de vida autorizadas', 'Revealed health bars') },
    { key: 'idleAnimations', label: t('Animações em repouso', 'Idle animations') },
    { key: 'combatEffects', label: t('Efeitos de combate', 'Combat effects') },
    { key: 'overlays', label: t('Áreas de magia públicas', 'Public spell areas') },
    ...(canFollow ? [{ key: 'followCamera' as const, label: t('Acompanhar a câmera do mestre', 'Follow the GM camera') }] : []),
  ] as const).map(({ key, label }) => <label key={key}><input type="checkbox" checked={settings[key]}
    onChange={(event) => change(key, event.currentTarget.checked)} />{label}</label>), [settings, change, canFollow, t])
  const issues = {
    popup: t('Permita a abertura de janelas para exibir o mapa.', 'Allow pop-ups to open the player map.'),
    channel: t('Este navegador não conseguiu conectar a janela de apresentação.', 'This browser could not connect to the player display.'),
    preferences: t('O navegador não conseguiu salvar as preferências de apresentação.', 'The browser could not save presentation preferences.'),
  }
  const openLabel = t('Exibir aos jogadores', 'Show to players')
  const settingsLabel = t('Visibilidade da apresentação', 'Presentation visibility')
  const { state, reason } = presentation.connection
  const [status, explanation] = {
    connected: [t('Apresentação ativa', 'Presentation active'), t('A tela dos jogadores exibiu o mapa atual em 3D.', 'The player screen drew the current map in 3D.')],
    retry: [t('Sincronizando', 'Syncing'), t('Aguardando a tela dos jogadores exibir o mapa atual.', 'Waiting for the player screen to draw the current map.')],
    offline: [t('Desconectado', 'Disconnected'), t('A janela dos jogadores está fechada ou sem comunicação.', 'The player window is closed or unreachable.')],
    paused: [t('Apresentação pausada', 'Presentation paused'), t('Traga a janela dos jogadores para o primeiro plano.', 'Bring the player window to the foreground.')],
    unknown: [t('Exibição não confirmada', 'Display unconfirmed'), t('A janela está conectada, mas não informa se exibiu o mapa.', 'The window is connected but does not report whether it drew the map.')],
    stalled: [t('Mapa indisponível', 'Map unavailable'), t('A tela dos jogadores parou de atualizar o mapa.', 'The player screen stopped drawing the map.')],
    error: [t('Mapa indisponível', 'Map unavailable'), t('A tela dos jogadores não conseguiu exibir o mapa. Tente reabri-lo.', 'The player screen could not draw the map. Try reopening it.')],
    fallback: [t('Modo 2D', '2D mode'), {
      lost: t('A tela dos jogadores perdeu a conexão gráfica 3D.', 'The player screen lost its 3D graphics context.'),
      safe: t('A tela dos jogadores usa o modo com menos efeitos.', 'The player screen is using reduced effects.'),
      render: t('A tela dos jogadores encontrou um erro ao exibir o mapa em 3D.', 'The player screen encountered a 3D rendering error.'),
      unavailable: t('WebGL indisponível na tela dos jogadores.', 'WebGL is unavailable on the player screen.'),
    }[reason ?? 'unavailable']],
  }[state]
  const canRetry = state === 'fallback' || state === 'error'
  return <div className="gm-presentation-admin">
    <button className="gm-button gm-display-launch" type="button" aria-label={openLabel}
      aria-describedby="gm-display-status gm-display-reason" title={explanation} onClick={presentation.present}>
      <MonitorUp size={16} aria-hidden="true" />
      <span className="gm-display-button">
        <span className="gm-presentation-label">{openLabel}</span>
        <span className="gm-presentation-short-label">{t('Exibir', 'Show')}</span>
        <span className="gm-link-status" id="gm-display-status" data-state={state} role="status"
          aria-atomic="true" aria-label={status}>{status}</span>
        <span className="sr-only" id="gm-display-reason">{explanation}</span>
      </span>
    </button>
    <details className="gm-presentation-settings">
      <summary className="gm-button" aria-label={settingsLabel}
        title={t('Configurar o que os jogadores veem', 'Configure what players see')}><Settings2 size={16} aria-hidden="true" />
        <span className="gm-presentation-label">{t('Visibilidade', 'Visibility')}</span></summary>
      <div className="gm-presentation-settings-body">
        {(canRetry || state === 'stalled') && <span>{explanation}</span>}
        {canRetry && <button type="button" className="gm-button" onClick={presentation.retryRenderer}>
          {t('Tentar 3D novamente', 'Retry 3D')}
        </button>}
        {fields}
        {presentation.scene && presentation.settings.combatEffects &&
          <ManualImpact tokens={presentation.scene.tokens} send={presentation.send} />}
      </div>
    </details>
    {presentation.issue && <p className="warning" role="status">{issues[presentation.issue]}</p>}
  </div>
}

function usePublicScene(id: string) {
  const [frame, setFrame] = useState<{ scene: GmPublicScene; revision: number; drawing: GmPublicScene['tokens'] }>()
  const [live, setLive] = useState(false)
  useEffect(() => {
    let channel: BroadcastChannel
    try { channel = new BroadcastChannel(gmPresentationChannel(id)) }
    catch { return }
    let seen = -1
    let heartbeat = 0
    let displayed: GmPublicScene | undefined
    setFrame(undefined)
    setLive(false)
    const display = performance.timeOrigin + performance.now()
    let sequence = 0
    const ask = () => channel.postMessage({ type: 'request', ...(battlefieldMode() !== 'legacy' && { display }), revision: seen } satisfies DisplayRequest)
    const report = (status: DisplayReport['status'], reason?: BattlefieldHealth['reason']) => {
      if (displayed?.sceneId) channel.postMessage({
        type: 'health', display, sceneId: displayed.sceneId, revision: seen,
        sequence: ++sequence, time: Date.now(), status, reason,
      } satisfies DisplayReport)
    }
    const health = (event: Event) => {
      const current = (event as CustomEvent<BattlefieldHealth>).detail
      if (!current || current.sceneId !== displayed?.sceneId || current.revision !== seen || document.hidden) return
      report(current.status, current.reason)
    }
    const visibility = () => report(document.hidden ? 'paused' : 'waiting')
    const close = () => report('closed')
    document.addEventListener('battlefield-health', health)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', close)
    const unsubscribe = onResume(ask)
    channel.onmessageerror = ask
    let lastImpact = 0
    channel.onmessage = ({ data }: MessageEvent<unknown>) => {
      if (data && typeof data === 'object' && 'type' in data && data.type === 'retry-renderer') {
        if ('display' in data && data.display === display && 'sceneId' in data && data.sceneId === displayed?.sceneId &&
            'revision' in data && data.revision === seen)
          document.querySelector('.gm-public-map')?.dispatchEvent(new Event('battlefield-retry'))
        return
      }
      if (displayed && acceptsCue(data,seen,lastImpact,displayed.sceneId)) {
        lastImpact = data.sequence
        if (!document.hidden) changeAtmosphere({cue:data.kind,time:data.time})
        return
      }
      if (displayed && acceptsImpact(data, displayed, seen, lastImpact)) {
        lastImpact = data.sequence
        if (!document.hidden) showImpact(data)
        return
      }
      if (!isPresentationMessage(data) || data.revision < seen) return
      if (data.type === 'closed') { setLive(false); return }
      if (data.type === 'alive' && data.revision > seen) { ask(); return }
      if ((data.type === 'scene' || data.type === 'patch') && data.revision > seen) {
        const scene = applyPresentationUpdate(displayed, seen, data)
        if (!scene) { ask(); return }
        if('travel' in data && displayed?.sceneId===scene.sceneId)receiveTravel(data.travel,displayed,scene)
        trace?.stage('public-update')
        const first = displayed?.sceneId !== scene.sceneId || seen === -1 || !heartbeat || Date.now() - heartbeat > staleAfterMs
        if (!first && !document.hidden && data.type === 'scene' && data.baseRevision === seen && data.revision === seen + 1)
          receiveReveals(displayed, scene)
        displayed = scene
        seen = data.revision
        if (first) ask()
        if (document.hidden) report('paused')
        setFrame(previous => ({
          scene, revision: data.revision,
          drawing: previous && previous.scene.sceneId === scene.sceneId && samePublicDrawing(previous.drawing, scene.tokens) ? previous.drawing : scene.tokens,
        }))
      }
      if (seen === -1) return
      heartbeat = Date.now()
      setLive(true)
    }
    ask()
    const timer = window.setInterval(() => {
      if (heartbeat && Date.now() - heartbeat > staleAfterMs) {
        setLive(false)
        const replacement = new BroadcastChannel(gmPresentationChannel(id))
        replacement.onmessage = channel.onmessage
        replacement.onmessageerror = ask
        channel.close()
        channel = replacement
      }
      ask()
    }, requestEveryMs)
    return () => {
      document.removeEventListener('battlefield-health', health)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', close)
      unsubscribe()
      window.clearInterval(timer)
      channel.close()
    }
  }, [id])
  return { ...frame, live }
}

export function PublicMap({ scene, revision, drawing = scene.tokens, zoom, centerRequest }: { scene: GmPublicScene; revision?: number; drawing?: GmPublicScene['tokens']; zoom: number; centerRequest: number }) {
  const t = translate(scene.language)
  const viewport = useRef<HTMLDivElement>(null)
  const map = useRef<HTMLElement>(null)
  const pan = useRef<{ pointer: number; x: number; y: number; left: number; top: number }>(undefined)
  const { inspection, setInspection } = useGmMapInspection()
  const [inspectMode, setInspectMode] = useState(false)
  const [inspectionCursor, setInspectionCursor] = useState({ x: 0, y: 0 })
  const semanticName = useGmSemanticName()
  const [viewportSize, setViewportSize] = useState({ width: 800, height: 600 })
  const { columns, rows, visible, hex, color, opacity } = scene.grid
  // Players stay in the diorama even for an older frame or a tactical
  // Desk. Hex outlines and underlays share the projected floor transform.
  const pitch = scenePitch(true)
  const surroundings = useMemo(() => scene.neutral || scene.background || hex ? undefined : dioramaBackdrop(scene.surface, scene.lighting, scene.tokens),
    [scene.neutral, scene.background, hex, scene.surface, scene.lighting, scene.tokens])
  const row = (y:number) => mapCells(y*pitch)
  const ground=useGround(scene.relief,pitch)
  const tokensById = useMemo(() => new Map(scene.tokens.map(token => [token.id, token])), [scene.tokens])
  const attachments = useMemo(() => new Map(scene.tokens.flatMap(t => t.attachment ? [[t.id, t.attachment] as const] : [])), [scene.tokens])
  const { native, stage } = useBattlefield()
  const { carries, facing: gripFacing, labels: gripLabels } = useAttachments(map, attachments, scene.tokens,
    id => tokensById.get(id)?.name || t('Marcador ', 'Marker ') + id)
  useTravel(map,scene.tokens,ground,scene.surface)
  const { floor, prepare, clearance, gutter, contacts, panes, bodies, placement: layout } = useSceneArt(drawing, hex, true, scene.surface,undefined,undefined,columns,ground)
  const appearances = useMemo(() => new Map(scene.tokens.filter(token => token.sprite || token.remains)
    .map(({id, noTransition, sprite, remains, east, facing, health, attachment, rage, hexCaster, breathReady, movementMode, hovering, conditions, frostburn, warded, marked, hexed, auras}) => {
      const held = attachment?.pose === 'two-handed'
      const mirrored = held ? tokensById.get(attachment.parent)?.east : gripFacing.get(id) ?? east
      return [id, { turn: scene.turn === id, sprite, remains, form: formOf(sprite), noTransition, entering: entering(tokensById.get(id)!), east: mirrored, attachment, carry: carries.get(id), rage, hexCaster, breathReady, health: health?.fraction,
        burning:conditions?.includes('burning') && !conditions.includes('invisible'),frostburn,warded,marked,hexed,auras,
        airborne: hovering || gmFlying(movementMode, sprite && 'id' in sprite ? sprite.id : undefined),
        facing: held || gripFacing.has(id) ? mirrored ? 'east' as const : 'west' as const : facing }]
    })), [scene.tokens, tokensById, carries, gripFacing, scene.turn])
  const crowded = !!native && appearances.size >= 20
  const light=useIllumination(columns,rows,drawing,ground,scene.lighting,undefined,undefined,undefined,undefined,bodies)
  const piece = useMemo(() => prepare(light.emission, light.panels), [prepare, light.emission, light.panels])
  const floorArt = useMemo(() => floor(columns, rows, !!surroundings, !!scene.background),
    [floor, columns, rows, surroundings, scene.background])
  const threats=useMemo(()=>scene.cast ? [] : publicThreats(drawing),[drawing, scene.cast])
  const cast = scene.cast && { ...scene.cast, player: true, marks: scene.tokens.filter(t => scene.cast!.marks.includes(t.id)) }
  const inspectedFlank=threats.find(f=>f.target.id===inspection?.id)
  const size = gmGridSize(columns, rows, hex)
  const followed = scene.camera
  const multiplier = followed?.zoom ?? zoom
  const fit = Math.max(4, Math.min((viewportSize.width - 44) / (size.width + 2*gutter), (viewportSize.height - 70) / (size.height*pitch + clearance + .4)))
  const cell = fit * multiplier
  const [settledZoom, setSettledZoom] = useState<number | undefined>(zoom)
  const zooming = !native && !followed && settledZoom !== zoom
  const layoutCell = zooming ? Math.min(cell, fit) : cell
  const scale = cell / layoutCell
  useLayoutEffect(() => {
    if (!zooming) return
    setSettledZoom(undefined)
    const timer = window.setTimeout(() => setSettledZoom(zoom), 110)
    return () => window.clearTimeout(timer)
  }, [zoom, zooming])
  useLayoutEffect(() => {
    if (settledZoom !== zoom) setSettledZoom(zoom)
  }, [drawing, followed])
  useLayoutEffect(() => {
    const element = map.current
    if (!element || !element.querySelector('.gm-public-marker-label')) return
    let pending = 0
    const refresh = () => {
      if (!pending) pending = requestAnimationFrame(() => {
        pending = 0
        positionPublicLabels(element)
      })
    }
    if (native) refresh()
    else positionPublicLabels(element)
    const observer = new ResizeObserver(refresh)
    element.querySelectorAll('.gm-public-marker-label, .gm-public-marker canvas.pixel-sprite').forEach(node=>observer.observe(node))
    const loaded = new MutationObserver(changes=>{
      // Only a marker's own canvas can change the label anchor. Transient
      // lighting and impact planes must never trigger a board-wide layout.
      for (const change of changes) for (const node of change.addedNodes)
        if (node instanceof HTMLCanvasElement && node.matches('.gm-public-marker canvas.pixel-sprite')) observer.observe(node)
    })
    if (!native) loaded.observe(element,{childList:true,subtree:true})
    element.addEventListener('battlefield-actors', refresh)
    return () => {
      observer.disconnect();loaded.disconnect();cancelAnimationFrame(pending)
      element.removeEventListener('battlefield-actors', refresh)
    }
  }, [layoutCell, scene.tokens, pitch, inspection?.id, !!native])
  useEffect(() => {
    if (!viewport.current) return
    const observer = new ResizeObserver(([entry]) => setViewportSize({ width: entry.contentRect.width, height: entry.contentRect.height }))
    observer.observe(viewport.current)
    return () => observer.disconnect()
  }, [])
  const smallCaption = cell < 38
  const publicMarkers = useMemo(() => scene.tokens.map((token) => {
    const { id, x, y, width = 1, height = 1, kind, color: tokenColor, symbol, shape, footprint, facing,
      label, name, conditions, effects, health } = token
    const semantic = gmMapSemantic(token)
    const prop = !hex ? token.scenery : undefined
    const paving = !hex ? token.surface : undefined
    const parent = token.attachment?.pose === 'two-handed' ? token.attachment.parent : undefined
    const relation = gripLabels.get(id)
    const carry = carries.get(id)
    const east = parent ? tokensById.get(parent)?.east : gripFacing.get(id) ?? token.east
    const flying=token.hovering||gmFlying(token.movementMode,token.sprite && 'id' in token.sprite ? token.sprite.id : undefined)
    const hasSprite = Boolean(token.remains || token.sprite)
    const sprite = native ? null : token.remains ? <GmRemains plate={token.remains} /> : token.sprite && <Sprite carry={carry} rage={token.rage} {...token.sprite} airborne={flying || ('airborne' in token.sprite && !!token.sprite.airborne)} surface={light.surfaces.get(id)} facing={parent || gripFacing.has(id) ? (east ? 'east' : 'west') : hex?undefined:facing} east={east}/>
    const { structure, variant, drawing, anchor, depth, obscured, contact, ink } = piece(token, token, hasSprite)
    const artName = prop ? t(...gmScenery[prop].name) : paving ? t(...groundNames[paving]) : undefined
    const tokenName = name || artName || (semantic !== 'marker' && semantic !== 'creature' ? semanticName(semantic) : undefined) || t(`Marcador ${id}`, `Marker ${id}`)
    const Icon = markerIcons[symbol]
    const point = gmCellCenter({ x, y }, hex)
    const markerWidth = hex && width === 1 ? .84 : width
    const markerHeight = height * (hex ? hexRowStep : 1)
    const conditionNames = conditions?.map((condition) => statusRules[condition][scene.language].name)
      .filter(name => !effects?.some(effect => effect.name === name)) ?? []
    const effectLabels = effects?.map(({ id, name, die, remaining }) => ({
      id, text: die !== undefined ? `${name} (Cd${die})`
        : remaining !== undefined ? `${name} · ${remaining} ${remaining === 1 ? t('intervalo', 'interval') : t('intervalos', 'intervals')}` : name,
    })) ?? []
    const hitPoints = kind === 'hero' && health?.points && t(`${health.points.current}/${health.points.max} PV`, `${health.points.current}/${health.points.max} HP`)
    const healthBar = kind === 'hero' && health?.fraction !== undefined && t(`Vida ${Math.round(health.fraction * 100)}%`,
      `Health ${Math.round(health.fraction * 100)}%`)
    const silhouette = hex ? undefined : footprint
    const direction = !hex && facing && gmFacingLabel(facing, scene.language === 'en')
    const healthIndicator = health?.fraction !== undefined && <span className="gm-public-health" aria-hidden="true">
      <span style={{ width: `${health.fraction * 100}%` }} /></span>
    const compact=crowded && hasSprite && kind!=='hero' && inspection?.id!==id && !conditionNames?.length && !effectLabels.length
    const short=tokenName.match(/\d+$/)?.[0]??initials(tokenName)
    const drawn = !!(hasSprite || drawing || paving)
    const Wrapper = drawn ? 'button' : 'div'
    return <Wrapper key={id} type={drawn?'button':undefined} tabIndex={drawn?-1:undefined} role="img" aria-label={[scene.turn === id && t('Turno atual', 'Current turn'), tokenName, relation, token.flank&&t('Flanqueado','Flanked'),token.remains && t('Restos', 'Remains'), ...conditionNames, ...effectLabels.map(({ text }) => text),
      hitPoints ?? healthBar].filter(Boolean).join(' · ')}
      aria-description={direction ? t(`Frente: ${direction}`, `Facing: ${direction}`) : undefined}
      className={drawn?'gm-public-marker gm-marker':'gm-public-marker'}
      data-token={id} data-held-by={parent} data-grappled-by={!parent ? token.attachment?.parent : undefined} data-reach={token.attachment?.pose === 'reach' || undefined} data-grip={relation || undefined} title={relation} data-grappling={carry === 'grapple' || undefined} data-carry={carry === 'front' ? carry : undefined} data-flanked={token.flank?true:undefined} data-x={x} data-y={y} data-facing={direction?facing:undefined}
      data-view-art={variant?.name} data-frostburn={token.frostburn} data-fallen={token.remains} data-anatomy={anchor?.pose?.posture} data-receiver={contact?.material} data-idle-stop={idleBlocked(conditions,health?.points?.current ?? health?.fraction)||undefined} data-airborne={flying||contact?.flight||undefined} data-immersed={contact?.depth||undefined} data-obscured-actor={obscured||undefined} data-centered={!!anchor||undefined} data-prop={prop} data-paving={paving} data-structure={structure?.type}
      data-semantic={semantic} data-map-inspected={inspection?.id === id || undefined} data-color={tokenColor} data-kind={kind} data-shape={silhouette ? undefined : shape} data-start={x === 0 || undefined}
      data-span-x={width} data-span-y={height} data-mask={token.footprint?.cells.map(p=>p.x+','+p.y).join(' ')}
      data-footprint={width > 1 || height > 1 ? 'large' : undefined}
      data-silhouette={silhouette ? true : undefined}
      data-end={x + width >= columns || undefined} data-bottom={y + height >= rows || undefined}
      data-small-caption={compact?(smallCaption?'bar':'short'):undefined} data-world-actor={native&&hasSprite?true:undefined}
      style={{ ...(!native && groundStyle({surface: paving})), ...anchor?.style, ...contact?.style, '--support-color':ink, '--gm-shade':light.shades.get(id), '--scene-depth': depth,
        '--gm-marker-size-x':mapCells(markerWidth), '--gm-marker-size-y':mapCells(markerHeight),
        backgroundPosition: paving && `${mapCells(-x)} ${row(-y)}`,
        left: mapCells(point.x - (hex && markerWidth < 1 ? markerWidth / 2 : .5)),
        top: row(point.y - (hex ? hexRowStep / 2 : .5)-ground.base(token,contact?.flight?{...token,movementMode:'fly'}:token)), width: mapCells(markerWidth), height: row(markerHeight) } as CSSProperties}>
      {native && drawing ? null : drawing || (paving || hasSprite && !silhouette ? null : silhouette ? <GmFootprintBody footprint={silhouette} width={width} height={height} facing={hasSprite ? undefined : facing}>{!hasSprite && healthIndicator}</GmFootprintBody>
        : <div className="gm-public-marker-icon">
            {Icon ? <Icon aria-hidden="true" /> : <b aria-hidden="true">{name ? initials(name) : id}</b>}
            {healthIndicator}
          </div>)}
      {!native && (kind === 'hero' ? <FormChange form={token.sprite && 'id' in token.sprite ? token.sprite.id : undefined}>{sprite}</FormChange> : sprite)}
      {scene.turn === id && <span aria-hidden="true" className="gm-turn-signal" data-flat={!native || !hasSprite || undefined} />}
      {token.shroud && <span aria-hidden="true" className="gm-shroud" data-effect={token.shroud}/>}
      {token.warded && <span aria-hidden="true" className="gm-ward-ring" />}
      {conditions && !conditions.includes('invisible') && <BattleIndicators conditions={token.rage ? conditions.filter(id => id !== 'berserk') : conditions} hexed={token.hexed} language={scene.language} />}
      {token.attachment?.pose === 'grapple' && <span className="gm-grapple-hit" data-east={east} aria-hidden="true" />}
      {!native && !parent && contact && <GmContact contact={contact}/>}
      {(label && (name || !prop && !paving && !structure) || effectLabels.length > 0 || hitPoints || hasSprite && healthIndicator) && <div className="gm-public-marker-label" aria-hidden="true">
        {label && <strong>{compact ? short : tokenName}</strong>}
        {effectLabels.map(({ id, text }) => <small className="gm-public-effect" key={id}>{text}</small>)}
        {hitPoints && <small>{hitPoints}</small>}
        {hasSprite && healthIndicator}
      </div>}
    </Wrapper>
  }), [scene.tokens, scene.turn, scene.language, hex, gripLabels, carries, tokensById, gripFacing, native, light, piece, t, semanticName,
    crowded, inspection?.id, columns, rows, smallCaption, pitch, ground])
  const centerX = followed?.centerX ?? .5
  const centerY = followed?.centerY ?? .5
  useLayoutEffect(() => {
    const surface = viewport.current
    const board = map.current
    if (surface && board) surface.scrollTo(board.offsetLeft + board.offsetWidth * centerX - surface.clientWidth / 2,
      board.offsetTop + board.offsetHeight * centerY - surface.clientHeight / 2)
  }, [cell, columns, rows, centerX, centerY, centerRequest, pitch, clearance])
  return <><div className="gm-public-viewport" ref={viewport} tabIndex={0} aria-label={t('Mapa dos jogadores', 'Player map')}
    data-follow={Boolean(followed)} data-public-inspecting={inspectMode || undefined} onKeyDown={(event) => {
      if (!inspectMode) return
      if (event.key === 'Escape') { setInspectMode(false); setInspection(undefined); return }
      const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft')
      const dy = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp')
      if (dx || dy) {
        event.preventDefault()
        setInspectionCursor((point) => ({ x: Math.min(columns - 1, Math.max(0, point.x + dx)),
          y: Math.min(rows - 1, Math.max(0, point.y + dy)) }))
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        const point = inspectionCursor
        setInspection({ point, id: mapItemsAt(scene.tokens, point, hex).at(-1)?.id })
      }
    }} onPointerDown={(event) => {
      if (inspectMode || followed || !event.isPrimary || event.button !== 0) return
      const target = event.currentTarget
      if (target.scrollWidth === target.clientWidth && target.scrollHeight === target.clientHeight) return
      target.setPointerCapture(event.pointerId)
      pan.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, left: target.scrollLeft, top: target.scrollTop }
    }} onPointerMove={(event) => {
      if (pan.current?.pointer !== event.pointerId) return
      event.currentTarget.scrollTo(pan.current.left + pan.current.x - event.clientX, pan.current.top + pan.current.y - event.clientY)
    }} onLostPointerCapture={() => { pan.current = undefined }}>
    <div className="gm-public-stage" data-diorama data-surroundings={surroundings}
      style={{paddingInline:20+cell*gutter,paddingTop:20+cell*clearance, paddingBottom:48+cell*.4}}>
      <section ref={map} className="gm-public-map gm-grid" data-idle-off={scene.noIdle} data-light-level={scene.lighting?.level} data-surface={scene.surface}
        data-diorama data-grid={hex?'hex':'square'} data-dense={layoutCell<34}
        data-grid-hidden={true} data-show-relief-grid={visible||undefined} data-has-underlay={!!scene.background} onClick={(event) => {
        if (!inspectMode) return
        const participant = (event.target as Element).closest<HTMLElement>('.gm-marker[data-grip]')
        const actor = participant && scene.tokens.find(actor => actor.id === Number(participant.dataset.token))
        if (actor) {
          const point = { x: actor.x, y: actor.y }
          setInspectionCursor(point)
          setInspection({ point, id: actor.id })
          return
        }
        const rect = event.currentTarget.getBoundingClientRect()
        const point = gmCellAt(ground.inverse(unproject({left:rect.left,top:rect.top,cell,pitch},{x:event.clientX,y:event.clientY})), hex)
        if (point.x < 0 || point.x >= columns || point.y < 0 || point.y >= rows) return
        setInspectionCursor(point)
        const found = mapItemsAt(scene.tokens, point, hex)
        const token = found.find((item) => item.kind !== 'object') ?? found.at(-1)
        setInspection({ point, id: token?.id ?? (!hex ? gmInspectableAreas(scene.overlays, point)[0]?.id : undefined) })
      }} style={{ outline:native?"none":undefined, ...(!native && groundStyle({ surface: scene.surface })), '--gm-cell': `${layoutCell}px`, '--gm-pitch':pitch,
        width: mapCells(size.width), height: row(size.height),
        ...(zooming && { transform: `scale(${scale})`, willChange: 'transform',
          marginInline: (cell - layoutCell) * size.width / 2, marginBlock: (cell - layoutCell) * size.height * pitch / 2 }),
      } as CSSProperties}>
        {stage({sceneId:scene.sceneId,revision,hex,atmosphere:scene.atmosphere,weather:scene.weather,placement:layout,surroundings,exterior:scene.tokens,appearances,contacts,panes,light,background:scene.background,lighting:hex?undefined:scene.lighting,columns,rows,pitch,surface:scene.surface,lines:visible?{color,opacity}:undefined,
          guides:{threats,cast,surfaces:hex?undefined:groundSpells(scene.spellZones),inspect:inspectMode?inspection?.point??inspectionCursor:undefined,
            areas:[...scene.overlays,...(scene.previewArea?[{...scene.previewArea,color:'amber' as const}]:[])],
            highlights:scene.actionArea?.map(p=>({...p,tone:'spell-target'}))}})}
        {!native&&inspectMode && <span className="gm-map-inspection-cell" aria-hidden="true" style={{
          left: mapCells(gmCellCenter(inspection?.point ?? inspectionCursor, hex).x - .5),
          top: row(gmCellCenter(inspection?.point ?? inspectionCursor, hex).y - .5-ground.shift(inspection?.point??inspectionCursor)), height:row(1),
        }} />}
        {!native && surroundings && scene.surface && <GmSurroundings columns={columns} rows={rows}
          surface={scene.surface} pitch={pitch} lighting={scene.lighting} tokens={scene.tokens} kind={surroundings}/>}
        {!native && floorArt}
        <GmReliefFloor guidesOnly={!!native} surface={scene.background?undefined:scene.surface} ground={ground}/>
        <FlankLayer controlsOnly={!!native} threats={threats} ground={ground} selected={typeof inspection?.id==='number'?inspection.id:undefined}/>
        {!native&&!hex&&!scene.background&&<GmLightingLayer attachments={attachments} surface={scene.surface} panes={panes} extended={!!surroundings} contacts={contacts} data={light} lighting={scene.lighting}/>}
        {native&&!hex&&!scene.background&&<GmLightIcons actors={light.actors} attached={light.attached} field={light.optical} ground={ground} soft={scene.lighting?.level==='soft'}/>}
        {!native && scene.background && <img className="gm-public-underlay" src={scene.background.src} alt="" draggable={false} style={{
          left: mapCells(scene.background.x), top: row(scene.background.y), width: mapCells(scene.background.width * scene.background.scale / 100),
          height: row(scene.background.height * scene.background.scale / 100),
        }} />}
        {!native && visible && <div className="gm-public-grid" data-hex={hex} style={{ color:color??"#1d203b", opacity:opacity??.14 }} aria-hidden="true">
          {hex && <GmHexLines columns={columns} rows={rows} />}
        </div>}
        <DiscoveryPins list={scene.discoveries} pitch={pitch} shift={ground.shift}/>
        {!native&&<div className="gm-public-plane" style={{height:mapCells(size.height),transform:`scaleY(${pitch})`}}>
        {scene.overlays.map((overlay) => <GmMapArea
          ground={ground} key={overlay.id} area={overlay}
          variant="public" color={overlay.color} opacity={overlay.opacity} />)}
        {scene.previewArea && <GmMapArea
          ground={ground} area={scene.previewArea} variant="public" color="amber" />}
        {scene.actionArea && <FieldMist kind="preview" cells={scene.actionArea} pitch={1} shift={ground.shift}/>}
        </div>}
        {!native && cast && <GmCastGuide cast={cast} ground={ground} hex={hex} />}
        {!native && !hex && <GmWeather weather={scene.weather} columns={columns} rows={rows}/>}
        {!hex && <GmSpellZones native={!!native} zones={scene.spellZones} pitch={pitch} shift={ground.shift} />}
        {publicMarkers}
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
        setInspection({ point, id: 'area:' + first.id })
        return
      }
      const token = scene.tokens.find((item) => gmMapSemantic(item) === type)
      setInspection({ point: token ?? { x: 0, y: 0 }, id: token?.id })
    }} />
    {inspection && <GmMapInspector surface={ground.at(inspection.point.x,inspection.point.y)} ground={<>{gripLabels.has(Number(inspection.id)) && <strong>{gripLabels.get(Number(inspection.id))}</strong>}{inspectedFlank&&<FlankNote names={inspectedFlank.by.map(p=>p.name||t('Marcador ','Marker ')+p.id)} protected={inspectedFlank.target.flank?.protected}/>}{!hex&&!scene.background&&<><LightInspector cell={light.field.at(inspection.point)}/><GroundInspector ground={ground} columns={columns} rows={rows} point={inspection.point}/></>}</>} tokens={scene.tokens} inspection={inspection} hex={hex} areas={scene.overlays} onChange={setInspection}
      discovery={<PublicFinds list={scene.discoveries} point={inspection.point}/>}
      onClose={() => { setInspectMode(false); setInspection(undefined) }} publicView />}
  </div></>
}

export default function GmPresentation({ id }: { id: string }) {
  const { scene, revision, drawing, live } = usePublicScene(id)
  const [language] = useState(initialLanguage)
  const resolvedLanguage = scene?.language ?? language
  const turn = scene?.tokens.find(token => token.id === scene.turn)
  const t = translate(resolvedLanguage)
  const [zoom, setZoom] = useState(1)
  const [centerRequest, setCenterRequest] = useState(0)
  const [fullScreenIssue, setFullScreenIssue] = useState(false)
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    document.documentElement.lang = resolvedLanguage === 'en' ? 'en' : 'pt-BR'
    document.title = resolvedLanguage === 'en' ? 'Player map · Vagabond Codex' : 'Mesa para jogadores · Vagabond Codex'
  }, [resolvedLanguage])
  const fullScreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (root.current) await root.current.requestFullscreen()
      setFullScreenIssue(false)
    } catch { setFullScreenIssue(true) }
  }
  return <LanguageContext.Provider value={resolvedLanguage}>
  <main className="gm-presentation" ref={root} lang={resolvedLanguage === 'en' ? 'en' : 'pt-BR'}>
    <h1 className="sr-only">{t('Mesa para jogadores', 'Player map')}</h1>
    {scene && <PublicMap scene={scene} revision={revision} drawing={drawing} zoom={zoom} centerRequest={centerRequest} />}
    {!scene && <p className="gm-public-empty" role="status">{t('Aguardando o mapa da Mesa do Mestre…', 'Waiting for the GM map…')}</p>}
    {turn && <div role="status" key={turn.id} className="gm-turn-caption">
      <strong>{t('Turno', 'Turn')}{turn.name && ' · ' + turn.name}</strong>
      {turn.conditions?.map(condition => <span key={condition}> · {statusRules[condition][resolvedLanguage].name}</span>)}
    </div>}
    {scene && !live && <p className="gm-public-status" role="status">{t('Aguardando conexão com a Mesa do Mestre.', 'Waiting to reconnect to the GM table.')}</p>}
    {fullScreenIssue && <p className="gm-public-status" role="status">{t('Tela cheia indisponível neste navegador.', 'Full screen is unavailable in this browser.')}</p>}
    {scene && scene.clocks.length > 0 && <aside className="gm-public-clocks" aria-label={t('Relógios públicos', 'Public clocks')}>
      {scene.clocks.map(({ id: clock, name, filled, segments }) => <div key={clock}>
        <strong>{name}</strong><progress value={filled} max={segments} aria-label={name} />
      </div>)}
    </aside>}
    <div className="gm-public-controls" role="group" aria-label={t('Controles de apresentação', 'Presentation controls')}>
      <GmAtmosphere language={resolvedLanguage}/>
      {scene && !scene.camera && <>
        <button type="button" aria-label={t('Diminuir zoom', 'Zoom out')} disabled={zoom <= .5}
          onClick={() => setZoom((value) => Math.max(.5, value - .25))}><Minus size={18} aria-hidden="true" /></button>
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
  </LanguageContext.Provider>
}
