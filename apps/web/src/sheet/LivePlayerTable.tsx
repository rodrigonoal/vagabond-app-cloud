
import { useEffect, useMemo, useRef, useState } from 'react'
import useMediaQuery from '@mui/material/useMediaQuery'
import { AlertCircle, Focus, Minus, Pause, Plus, Radio, Shapes } from 'lucide-react'
import type { LiveMoveConfirmation, LivePawn, LiveRoom, LiveScene } from '@vagabond/contracts/live-table'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmCenterAnchor, gmDestinationCell, gmDirectMovement, gmFootprintCenter, gmReachableMovement } from '@vagabond/domain/gm-path'
import { CloudError, cloud } from '../cloud/api'
import { useLivePoll, useLivePresence } from '../cloud/live-table'
import { PublicMap } from './GmPresentation'
import type { GmPawnDrop } from './GmPublicPawnPreview'
import { QuickDiceRoller } from './QuickDiceRoller'
import { gmActionField, gmAreaOverlaps, gmMarkerFits } from './gm-map-geometry'
import { areaFollowsCaster, initialLiveAim, liveAreaGeometry, LiveTactics } from './LiveTactics'
import type { LiveTool } from './LiveTactics'
import type { GmMovementMode } from '@vagabond/domain/gm-speed'
import { ChoiceField, ChoiceOption, Selection } from './Selection'
import { useLanguage, useT } from './language'
import './live-table.css'

export default function LivePlayerTable({ account, requestedRoom }: { account?: string; requestedRoom?: string }) {
  const t = useT()
  const main = useRef<HTMLElement>(null)
  const rooms = useLivePoll<LiveRoom[]>('/live', account)
  const [picked, setPicked] = useState('')
  const active = requestedRoom ?? rooms.data?.find(({ id }) => id === picked)?.id ?? rooms.data?.[0]?.id
  useEffect(() => {
    const element = main.current
    const masthead = document.querySelector('.masthead')
    element?.focus({ preventScroll: true })
    if (!element || !masthead) return
    const update = () => element.style.setProperty('--live-masthead', masthead.getBoundingClientRect().height + 'px')
    update()
    const observer = new ResizeObserver(update)
    observer.observe(masthead)
    return () => observer.disconnect()
  }, [])

  return <main className="live-player" id="mesa" ref={main} tabIndex={-1}>
    {rooms.data && rooms.data.length > 1 && <ChoiceField className="field live-encounter-choice" label={t('Encontro', 'Encounter')}>
      <Selection value={active ?? ''} onChange={(next) => {
        setPicked(next)
        if (requestedRoom) location.hash = 'mesa'
      }}>
        {rooms.data.map(({ id, title, campaign }) => <ChoiceOption key={id} value={id}>{title || campaign}</ChoiceOption>)}
      </Selection>
    </ChoiceField>}
    {account && active
      ? <LiveEncounter key={account + ':' + active} id={active} account={account} onUnavailable={rooms.refresh}
        backToRooms={requestedRoom ? () => { location.hash = 'mesa'; rooms.refresh() } : undefined} />
      : <><QuickDiceRoller key={account} account={account} /><section className="live-empty">
        <h1><Radio size={22} aria-hidden="true" />{t('Mesa', 'Table')}</h1>
        <p role="status">{!account ? t('Entre na sua conta para acessar uma mesa ao vivo.', 'Sign in to access a live table.')
          : rooms.failure !== undefined ? t('Reconectando…', 'Reconnecting…')
            : rooms.data ? t('Nenhum encontro ao vivo disponível.', 'No live encounter is available.')
              : t('Buscando mesa ao vivo…', 'Looking for a live table…')}</p>
      </section></>}
  </main>
}

function LiveEncounter({ id, account, onUnavailable, backToRooms }: {
  id: string; account: string; onUnavailable: () => void; backToRooms?: () => void
}) {
  const t = useT()
  const language = useLanguage()
  const path = '/live/' + id
  const scene = useLivePoll<LiveScene>(path, account)
  const [selectedId, setSelectedId] = useState<string>()
  const [showReach, setShowReach] = useState(true)
  const [open, setOpen] = useState(true)
  const [pane, setPane] = useState<'move' | 'attacks' | 'areas'>('move')
  const [queuedTool, setTool] = useState<LiveTool>()
  const compact = useMediaQuery('(max-width: 48rem)')
  const [zoom, setZoom] = useState(1)
  const [center, setCenter] = useState(0)
  const [pending, setPending] = useState(false)
  const [dragLayout, setDragLayout] = useState<boolean>()
  const [error, setError] = useState<string>()
  const operation = useRef<AbortController>(undefined)
  useEffect(() => () => operation.current?.abort(), [])
  const { data } = scene
  useLivePresence(data?.id, account)
  useEffect(() => {
    if (scene.failure === 404 || scene.failure === 403) onUnavailable()
  }, [scene.failure])

  const pawns = data?.tokens.filter(({ control }) => control !== undefined) ?? []
  const selected = pawns.find(({ id }) => id === selectedId)
  const lostSelection = !!data && !!selectedId && !selected
  const tool = lostSelection ? undefined : queuedTool
  useEffect(() => {
    if (!lostSelection) return
    setSelectedId(undefined); setTool(undefined); setPane('move')
  }, [lostSelection])
  const movementEnabled = !!data?.movement && scene.online && !pending
  const canMove = !!selected && movementEnabled
  const movement = selected?.movement
  const area = useMemo(() => tool?.type === 'area' ? liveAreaGeometry(tool.area, selected) : undefined, [tool, selected])
  const attack = tool?.type === 'attack' && selected?.participant?.actions.find(({ id }) => id === tool.id)
  const attackRange = attack ? attack.range : undefined
  const attackField = useMemo(() => {
    if (!data || !selected || !attackRange || tool?.type !== 'attack') return
    const aim = attackRange.area && attackRange.centered === 'actor' ? initialLiveAim(selected, tool.aim) : tool.aim
    return gmActionField({ ...data.grid, tokens: data.tokens }, selected, attackRange, aim)
  }, [data?.grid, data?.tokens, selected, attackRange, tool])
  const overlaps = useMemo(() => area && data ? gmAreaOverlaps(data.tokens, area) : [], [data?.tokens, area])
  const highlighted = useMemo(() => new Set(overlaps.map(({ id }) => id)), [overlaps])
  const showMovementRange = !tool && (showReach || dragLayout !== undefined) && movement?.tracked
  const { columns, rows } = data?.grid ?? {}
  const range = useMemo(() => selected && columns !== undefined && rows !== undefined && showMovementRange && movement?.range !== undefined
    ? gmReachableMovement(selected, columns - (selected.width ?? 1) + 1,
      rows - (selected.height ?? 1) + 1, movement.range).map((point) => gmDestinationCell(gmFootprintCenter(point, selected)))
    : [], [columns, rows, selected, showMovementRange, movement?.range])
  const changePawn = async (endpoint: 'moves' | 'tracking' | 'new-turn' | 'mode' | 'rush', fields: { x?: number; y?: number; enabled?: boolean; mode?: GmMovementMode } = {},
    pawn = selected, boardVersion = data?.boardVersion) => {
    if (boardVersion === undefined || !pawn || !scene.online || pawn.control === undefined || operation.current) return
    const request = new AbortController()
    operation.current = request
    setPending(true)
    setError(undefined)
    try {
      const confirmed = await cloud<LiveMoveConfirmation>(path + '/' + endpoint, {
        account, signal: request.signal, method: 'POST', key: crypto.randomUUID(),
        data: { pawn: pawn.id, pawnVersion: pawn.control, boardVersion, ...fields },
      })
      scene.update((current) => ({ ...current, tokens: current.tokens.map((token) =>
        token.id === confirmed.pawn && token.control !== undefined && token.control <= confirmed.pawnVersion
          ? { ...token, x: confirmed.x, y: confirmed.y, control: confirmed.pawnVersion, movement: confirmed.movement } : token) }))
    } catch (failure) {
      if (request.signal.aborted) return
      const reason = failure instanceof CloudError && failure.details && typeof failure.details === 'object'
        && 'reason' in failure.details ? failure.details.reason : undefined
      setError(reason === 'paused' ? t('O Mestre pausou o movimento.', 'The GM paused movement.')
        : reason === 'denied' ? t('Você não pode mais mover este peão.', 'You can no longer move this pawn.')
          : reason === 'bounds' ? t('O peão não cabe nesse destino.', 'The pawn does not fit at this destination.')
            : reason === 'budget' ? t('Movimento restante insuficiente.', 'Not enough movement remaining.')
              : reason === 'mode' ? t('Este tipo de movimento está indisponível.', 'This movement type is unavailable.')
              : reason === 'rush' ? t('Correr está indisponível neste turno.', 'Rush is unavailable this turn.')
              : reason === 'untracked' ? t('Acompanhamento indisponível para este peão.', 'Tracking is unavailable for this pawn.')
                : reason === 'stale' ? t('O mapa mudou. Tente novamente.', 'The map changed. Try again.')
                  : t('Alteração sem confirmação. Confira o mapa antes de tentar novamente.', 'Change unconfirmed. Check the map before trying again.'))
    } finally {
      if (!request.signal.aborted) {
        setPending(false)
        scene.refresh()
      }
      operation.current = undefined
    }
  }

  const inspectDrop = (pawn: LivePawn, at: GmPoint): GmPawnDrop => {
    const budget = pawn.movement?.tracked ? pawn.movement.remaining : undefined
    const { distance, remaining, cost, allowed } = gmDirectMovement(pawn, at, pawn.movement?.restriction === 'prone', budget)
    return { distance, remaining, excess: !allowed && budget !== undefined ? cost - budget : undefined, fit: !data || !gmMarkerFits(data.grid, { ...pawn, ...at }) ? 'bounds' : allowed ? 'within' : 'budget' }
  }
  const dropPawn = (pawn: LivePawn, at: GmPoint, result: GmPawnDrop) => {
    if (result.fit !== 'within') {
      setError(result.fit === 'bounds' ? t('O peão não cabe nesse destino.', 'The pawn does not fit at this destination.')
        : t('Movimento restante insuficiente.', 'Not enough movement remaining.'))
      return
    }
    if (pawn.x !== at.x || pawn.y !== at.y) void changePawn('moves', at, pawn)
  }
  const move = (point: GmPoint) => {
    if (!selected || !canMove) return
    const at = gmCenterAnchor(point, selected)
    dropPawn(selected, at, inspectDrop(selected, at))
  }
  const choosePawn = (id: string | number) => {
    if (id !== selected?.id) { setTool(undefined); setPane('move') }
    setSelectedId(String(id)); setError(undefined); setOpen(true)
  }
  const positionPreview = (point: GmPoint) => {
    if (tool?.type === 'area') {
      const area = tool.area
      setTool({ ...tool, area: areaFollowsCaster(area) ? { ...area, aim: point } : { ...area, origin: point } })
    } else if (tool?.type === 'attack') setTool({ ...tool, aim: point })
  }

  if (!data) return <><QuickDiceRoller key={account} account={account} /><section className="live-empty">
    <h1><Radio size={22} aria-hidden="true" />{t('Mesa', 'Table')}</h1>
    <p role="status">{scene.failure === 404 || scene.failure === 403
      ? t('Este encontro já terminou ou está indisponível.', 'This encounter has ended or is unavailable.')
      : scene.failure !== undefined ? t('Reconectando…', 'Reconnecting…') : t('Carregando encontro…', 'Loading encounter…')}</p>
    {backToRooms && (scene.failure === 404 || scene.failure === 403) &&
      <button type="button" className="button" onClick={backToRooms}>{t('Ver mesas disponíveis', 'See available tables')}</button>}
  </section></>

  const connection = scene.online ? t('Conectado', 'Connected') : t('Reconectando…', 'Reconnecting…')
  const movementLabel = data.movement ? t('Movimento liberado', 'Movement enabled') : t('Movimento pausado', 'Movement paused')
  const anchor = selected ?? { x: Math.floor(data.grid.columns / 2), y: Math.floor(data.grid.rows / 2) }
  const aiming = tool?.type === 'attack' && attackRange?.area && attackRange.size !== undefined &&
    (attackRange.centered === 'chosen' || attackRange.area === 'cone' || attackRange.area === 'line')
  const placing = tool?.type === 'area' && (!areaFollowsCaster(tool.area) || tool.area.tool !== 'aura')
  const showPanel = dragLayout ?? (!!selected || tool?.type === 'area' || pane === 'areas')
  const dragRevision = (id: string | number) => {
    const control = pawns.find((pawn) => pawn.id === id)?.control
    return movementEnabled && !tool && control !== undefined ? data.boardVersion + ':' + control : undefined
  }
  const help = pending ? t('Confirmando…', 'Confirming…')
    : tool?.type === 'area' ? !placing ? t('Aura centrada no conjurador.', 'Aura centered on the caster.')
      : areaFollowsCaster(tool.area) ? t('Escolha uma direção no mapa.', 'Choose a direction on the map.')
        : t('Escolha a posição da prévia no mapa.', 'Choose a position on the map.')
      : attackField?.aimOutOfRange ? t('Centro fora do alcance.', 'Center outside range.')
        : aiming ? t('Escolha o ponto da prévia no mapa.', 'Choose the preview point on the map.')
          : tool?.type === 'attack' ? t('Prévia de ataque', 'Attack preview')
            : selected ? canMove ? t('Arraste seu peão até o destino.', 'Drag your pawn to its destination.') : ''
              : pawns.length ? t('Arraste ou selecione seu peão no mapa.', 'Drag or select your pawn on the map.')
                : t('Você está observando.', 'You are observing.')
  const rollerHeroes = [...new Set(pawns.flatMap(({ rollerHero }) => rollerHero ? [rollerHero] : []))]
  const fitMap = () => { setCenter((request) => request + 1); setZoom(1) }
  return <>
    <QuickDiceRoller key={account} account={account} heroId={selected?.rollerHero ?? (rollerHeroes.length === 1 ? rollerHeroes[0] : undefined)} />
    <header className="live-player-header">
      <h1>{data.title || data.campaign}</h1>
      <div className="live-player-status" role="status">
        <span data-connected={scene.online}><Radio size={14} aria-hidden="true" />{connection}</span>
        <span>{!data.movement && <Pause size={13} aria-hidden="true" />}{movementLabel}</span>
        {data.gmAway && <span>{t('Mestre ausente', 'GM away')}</span>}
      </div>
    </header>
    <div className="live-board" data-panel={showPanel}>
      <div className="live-player-map">
        <PublicMap scene={{ ...data, language, clocks: [], previewArea: area, actionArea: attackField?.cells.length ? attackField.cells : undefined }}
          zoom={zoom} centerRequest={center} interaction={{
            controllable: new Set(pawns.map(({ id }) => id)), selected: selected?.id, range, onZoom: setZoom, highlighted,
            choose: ({ id }) => choosePawn(id),
            inspectionReference: selected?.label ? selected.name : undefined,
            inspectionRules: movement?.mode ? { movementMode: movement.mode, treadsLightly: movement.treadsLightly === true,
              prone: movement.restriction === 'prone', unable: movement.restriction === 'immobile' } : undefined,
            drag: {
              revision: dragRevision,
              prepare: (id) => {
                const pawn = pawns.find((entry) => entry.id === id)
                const revision = dragRevision(id)
                if (!pawn || revision === undefined) return
                return { revision, inspect: (at) => inspectDrop(pawn, at), release: (at, result) => dropPawn(pawn, at, result) }
              },
              started: ({ id }) => { setDragLayout(showPanel); choosePawn(id) },
              ended: (stale) => {
                setDragLayout(undefined)
                if (stale) setError(t('O mapa ou a permissão mudou durante o arraste.', 'The map or your permission changed during the drag.'))
              },
            },
            destination: placing || aiming ? positionPreview : !tool && canMove ? move : undefined,
            measuring: Boolean(placing || aiming), assess: !tool && canMove && selected ? (point) => inspectDrop(selected, gmCenterAnchor(point, selected)).fit : undefined,
          }} />
        {error ? <span className="live-map-message live-error" role="alert"><AlertCircle size={16} aria-hidden="true" />{error}</span>
          : help && <span className="live-map-message" data-tool={tool?.type} role="status">{help}</span>}
        <div className="live-zoom" role="group" aria-label={t('Navegar no mapa', 'Navigate map')}>
          {(!showPanel || !compact) && <button type="button" className="icon-action" aria-label={t('Ferramentas de área', 'Area tools')}
            aria-pressed={pane === 'areas'} onClick={() => { setPane('areas'); setOpen(true) }}><Shapes size={18} aria-hidden="true" /></button>}
          <button type="button" className="icon-action" disabled={zoom <= .5}
            aria-label={t('Afastar', 'Zoom out')} onClick={() => setZoom(Math.max(.5, zoom - .25))}><Minus size={18} aria-hidden="true" /></button>
          <button type="button" className="icon-action" disabled={zoom >= 3}
            aria-label={t('Aproximar', 'Zoom in')} onClick={() => setZoom(Math.min(3, zoom + .25))}><Plus size={18} aria-hidden="true" /></button>
          <button type="button" className="icon-action" aria-label={t('Ajustar mapa à tela', 'Fit map to screen')}
            onClick={fitMap} onTouchEnd={(event) => {
              const touch = event.changedTouches[0]
              const button = event.currentTarget
              if (event.touches.length || !touch || !button.contains(document.elementFromPoint(touch.clientX, touch.clientY))) return
              // A swipe on the map can suppress the following synthetic click.
              event.preventDefault()
              fitMap()
            }}><Focus size={18} aria-hidden="true" /></button>
        </div>
      </div>
      {showPanel && <LiveTactics pawn={selected} movement={movement} tool={tool} chooseTool={(next) => { setError(undefined); setTool(next) }}
        anchor={anchor} pending={!scene.online || pending} showReach={showReach} toggleReach={() => setShowReach(!showReach)}
        track={(enabled) => void changePawn('tracking', { enabled })} restore={() => void changePawn('new-turn')}
        rush={() => void changePawn('rush')} canRush={data.movement}
        changeMode={(mode) => void changePawn('mode', { mode })} open={open} onOpen={() => setOpen(!open)}
        compact={compact} pane={pane} onPane={setPane} overlaps={overlaps.flatMap(({ label, name }) => label && name ? [name] : [])} />}
    </div>
  </>
}
