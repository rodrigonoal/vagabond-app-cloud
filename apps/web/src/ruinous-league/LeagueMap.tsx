import { createContext, useContext, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { shadeCells, mundaneLight } from './spell-radiance'
import { nextGmId, type GmEncounter } from '@vagabond/domain/gm-table'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { itemById } from '@vagabond/domain/gear'
import type { GmConditionLight } from '@vagabond/domain/gm-relief'
import type { BattlefieldHealth } from '../battlefield/scene'
import { wantsBattlefield } from '../battlefield/Battlefield'
import { options } from '../battlefield/view-options'
import { rememberTravel } from '../sheet/gm-travel'
import { leagueTravel } from './league-travel'
import { projectMirages } from './spell-mirage'
import { projectDisguises } from './spell-morph'
import { GmMap } from '../sheet/GmMap'
import { useLanguage, useT } from '../sheet/language'
import type { ExplorationMerchant } from './exploration-merchants'
import { leagueDiorama, leagueTactical, leagueMerchants, leagueLights, type LeagueLamps } from './league-diorama'

type Props = Pick<
  ComponentProps<typeof GmMap>,
  | 'encounter'
  | 'heroes'
  | 'compactEnemyLabels'
  | 'previewHealthBefore'
  | 'publicTurn'
  | 'selected'
  | 'movementCells'
  | 'rangeTargets'
  | 'highlights'
  | 'concealedCells'
  | 'onPreviewCell'
> & { movementHint?: ReactNode; strikeTarget?: number; aimAtCell?: boolean; outdoors: boolean; hunterMarks?: Record<number, number>; merchants?: ExplorationMerchant[] }
const noop = () => {}
const saveMap = () => false
const key = 'vagabond-league-view'
function readLamps(): LeagueLamps {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key + '-lamps') ?? '{}')
    return Object.fromEntries(Object.entries(saved).filter(([, v]) =>
      v === 'off' || v === 'close' || v === 'near' || v === 'cone' || v === 'line')) as LeagueLamps
  } catch { return {} }
}
function readAmbient() {
  try {
    const saved = sessionStorage.getItem(key + '-ambient')
    return saved === 'lit' || saved === 'dim' || saved === 'dark' ? saved : undefined
  } catch {
    return undefined
  }
}
function readView() {
  try {
    return sessionStorage.getItem(key) !== 'tactical'
  } catch {
    return true
  }
}

// The room owns the WebGL scene. The active controller only supplies its visible
// board and legal input handlers, so changing phases cannot reset the camera.
const PublishBoard = createContext<((props: Props) => void) | null>(null)

function boardId({ outdoors, encounter }: Props) {
  return `league-${outdoors ? 'road' : 'room'}-${encounter.id}`
}

export default function LeagueRoom({ children, combat, live, compact, resume }: { resume?: ReactNode; compact: boolean; children: ReactNode; combat: boolean; live: boolean }) {
  const t = useT()
  const [board, setBoard] = useState<Props>()
  const stage = useRef<HTMLElement>(null)
  const [painted, setPainted] = useState<string>()
  useLayoutEffect(() => {
    const node = stage.current!
    const onFrame = (event: Event) => {
      const { sceneId, status } = (event as CustomEvent<BattlefieldHealth>).detail
      if (sceneId && status !== 'error') setPainted(sceneId)
    }
    node.addEventListener('battlefield-health', onFrame)
    return () => node.removeEventListener('battlefield-health', onFrame)
  }, [])
  // The shared renderer reports a frame only after the new atlas and actors
  // have been reconciled. Keep the previous room's textures out of sight.
  const loading = board && wantsBattlefield() && boardId(board) !== painted
  return <section ref={stage} className="league-combat league-room" data-compact={compact || undefined} data-waiting={loading || undefined} aria-labelledby={combat ? 'league-combat-heading' : 'league-exploration-heading'}>
    <div className="league-combat-layout">
      <PublishBoard.Provider value={setBoard}>{children}</PublishBoard.Provider>
      {board && <RoomBoard {...board} live={live} resume={resume} />}
      {loading && <span className="league-room-loading" role="status">{t('Entrando na área…', 'Entering the area…')}</span>}
    </div>
  </section>
}

export function LeagueMap(props: Props) {
  const publish = useContext(PublishBoard)
  useLayoutEffect(() => { publish?.(props) }, [publish, props])
  return null
}

function RoomBoard({ encounter, heroes, outdoors, merchants, live, hunterMarks, aimAtCell, strikeTarget, resume, movementHint, ...play }: Props & { live: boolean; resume?: ReactNode }) {
  const t = useT(),
    en = useLanguage() === 'en'
  const [diorama, setDiorama] = useState(readView)
  const [inspection, setInspection] = useState<{ board: Props['encounter']; text: string }>()
  const hint = inspection?.board === encounter ? inspection.text
    : resume && movementHint ? <span className="league-move-resume">{resume}{movementHint}</span>
    : resume || movementHint
  const [ambient, setAmbient] = useState<GmConditionLight | undefined>(readAmbient)
  const [lamps, setLamps] = useState<LeagueLamps>(readLamps)
  const shade = shadeCells(encounter, heroes)
  const sources = heroes.flatMap(hero => {
    const token = encounter.tokens.find(t => t.heroId === hero.id && t.lights === undefined)
    if (!token) return []
    const dark = shade.size > 0 && gmFootprintCells(token).some(p => shade.has(p.y * encounter.columns + p.x))
    return leagueLights(hero, lamps).map(l => ({ ...l, hero, extinguished: dark && mundaneLight(l.source) }))
  })
  const snuffed = sources.filter(item => item.extinguished && item.selection !== 'off')
  const switches = snuffed.length ? { ...lamps, ...Object.fromEntries(snuffed.map(item => [item.key, 'off' as const])) } : lamps
  useLayoutEffect(() => {
    if (switches !== lamps) setLamps(switches)
    try { sessionStorage.setItem(key + '-lamps', JSON.stringify(switches)) } catch { /* in-memory fallback */ }
  }, [switches, lamps])
  const light = ambient ?? encounter.lighting?.ambient ?? (outdoors ? 'lit' : 'dim')
  const projected = encounter.tokens.some(t => t.levitating) ? { ...encounter, tokens: encounter.tokens.map(t =>
    t.levitating ? { ...t, movementMode: 'fly' as const } : t) } : encounter
  const masked = projectMirages(projectDisguises(projected, heroes), t('Isca', 'Lure'))
  const visible = diorama ? leagueDiorama(masked, heroes, outdoors, light, switches) : leagueTactical(masked)
  const zones = visible.spellZones ?? []
  const board: GmEncounter = !shade.size ? visible : { ...visible, spellZones: [...zones,
    { kind: 'shade', id: nextGmId(zones), duration: 'round', caster: 0, cells: [...shade.values()] }] }
  // The diorama can clone torch bearers. Pass the original legal route to
  // the final visible token that useTravel receives, including in tactical view.
  if (options.motion && options.quality !== 'off') {
    for (const token of encounter.tokens) {
      const path = leagueTravel(token)
      const visible = path && board.tokens.find(entry => entry.id === token.id)
      if (visible) rememberTravel(visible, path)
    }
  }
  const change = (active: boolean) => {
    setDiorama(active)
    try {
      sessionStorage.setItem(key, active ? 'diorama' : 'tactical')
    } catch {
      /* Storage is optional for the camera. */
    }
  }
  const controls = (
    <>
      <select
        className="gm-button"
        aria-label={t('Luz ambiente', 'Ambient light')}
        value={light}
        onChange={(event) => {
          setAmbient(event.target.value as GmConditionLight)
          try { sessionStorage.setItem(key + '-ambient', event.target.value) } catch { /* use the in-memory setting */ }
        }}
      >
        <option value="lit">{t('Luz plena', 'Daylight')}</option>
        <option value="dim">{t('Penumbra', 'Dim light')}</option>
        <option value="dark">{t('Escuridão total', 'Darkness')}</option>
      </select>
      {sources.length > 0 && (
        <details className="league-map-lights">
          <summary>{t('Luzes do grupo', 'Party lights')}</summary>
          {sources.map(({ hero, key, selection, source, beam, range, extinguished }) => (
            <label key={key}>
              {hero.name} · {itemById.get(source.id)?.[en ? 'original' : 'name'] ?? source.id}
              <select
                disabled={extinguished} value={extinguished ? 'off' : selection}
                onChange={(event) => setLamps({ ...lamps, [key]: event.target.value as LeagueLamps[string] })}
              >
                <option value="off">{extinguished ? t('Escuridão mágica', 'Magical darkness') : t('Apagada', 'Off')}</option>
                {beam ? (
                  <>
                    <option value="cone">{t('Cone', 'Cone')}</option>
                    <option value="line">{t('Linha', 'Line')}</option>
                  </>
                ) : (
                  <>
                    {range !== 'near' && <option value="close">{t('Junto', 'Close')}</option>}
                    {range !== 'close' && <option value="near">{t('Perto', 'Near')}</option>}
                  </>
                )}
              </select>
            </label>
          ))}
        </details>
      )}
    </>
  )
  return (
    <GmMap
      {...play}
      onPreviewCell={(point, item, arch) => {
        if (play.onPreviewCell?.(point, item, arch)) {
          setInspection(undefined)
          return true
        }
        // Never open the GM discovery inspector or shrink the board when
        // inspecting scenery in a player-controlled preview.
        const text = item?.scenery === 'crate' && item.terrain === 'wall' ? t('Caixote · bloqueia a passagem.', 'Crate · blocks passage.')
          : item?.terrain === 'wall' ? t('Passagem bloqueada.', 'Passage blocked.')
            : item?.terrain === 'difficult' ? t('Terreno difícil.', 'Difficult terrain.')
              : t('Fora do movimento disponível.', 'Outside your available movement.')
        setInspection({ board: encounter, text: `${point.x + 1}, ${point.y + 1} · ${text}` })
        return true
      }}
      sceneId={boardId({ outdoors, encounter, heroes })}
      encounter={board}
      heroes={heroes}
      npcPortraits={leagueMerchants(board, merchants)}
      enemyHealthBars
      previewOnly
      previewProjection={encounter.underlay ? undefined : { diorama, change, controls, hint, live, hunterMarks, aimAtCell, strikeTarget }}
      edit={noop}
      saveUnderlay={saveMap}
      onSelect={noop}
      onPlace={noop}
      cancelPlacement={noop}
      onHeroAppearance={noop}
    />
  )
}
