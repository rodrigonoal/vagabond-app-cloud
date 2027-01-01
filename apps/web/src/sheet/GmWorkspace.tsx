import {QuickCitizen} from './GmCitizens'
import {populate,type Citizen,type Area} from '@vagabond/domain/gm-population'
import {useBoardView} from './gm-board-view'
import { GmWinterPanel } from './GmWinterPanel'
import { winterTargetAllowed } from '@vagabond/domain/gm-resolution'
import { advanceAttack, attackTargets, enemyMenu, prepareAttack, targetsOpponents } from './gm-attack-flow'
import { declareCombo } from '@vagabond/domain/gm-combo'
import { GmComboChoice } from './GmComboChoice'
import { GmGrapple } from './GmGrapple'
import { bullyAction, changeGrapple, reconcileGrapples, wieldedBeing, type GrappleChange } from '@vagabond/domain/gm-grapple'
import { Toast } from './Toast'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { confirmedRecipients, effectField, hazardField, recipientCone, stageArea, type AreaPlayback, type Cue, type StagedEffect } from './gm-effect-field'
import { trace } from '../battlefield/trace'
import { gestureCue } from './gm-gesture-cue'
import { planClassReport, type ClassReport } from '@vagabond/domain/gm-class-action'
import { GmActivation, GmBenefit } from './GmOffense'
import { planActivation, type ActivationReport } from '@vagabond/domain/gm-activations'
import { confirmedImpact } from '@vagabond/domain/gm-combat-effect'
import { ChoiceField, ChoiceOption, Selection } from './Selection'
import type { SelectionFocus } from './Selection'
import { useCallback, useEffect, useLayoutEffect, useId, useImperativeHandle, useMemo, useReducer, useRef, useState } from 'react'
import type { FormEvent, ReactNode, Ref } from 'react'
import { BookOpen, ChevronRight, Download, Ellipsis, Maximize2, Minimize2, Minus, Plus, Redo2, RotateCcw, RotateCw, Search, Settings2, Skull, Star, Undo2, Upload } from 'lucide-react'
import { gmEncounterCreatureById } from '@vagabond/rulebook/gm-creatures'
import { gmRules, gmRuleTables } from '@vagabond/rulebook/gm-rules'
import { currentGmEncounter, currentGmSession, decodeGmArchive, encounterSnapshot, gmArchiveImageIds, gmLimits, gmRounds, gmSizes,
  gmStorageKey, gmStoredTable, initialGmTable, linkedToken, newEncounter, newSession, nextGmId, parseGmArchive, patchGmEncounter, patchGmEnemy, patchGmSession,
  restoreEncounterSnapshot, setGmSessionXpAnswer, toggleGmActed } from '@vagabond/domain/gm-table'
import type { EncounterEdit, GmAreaGeometry, GmHero, GmLink, GmMapAsset, GmTable, GmToken } from '@vagabond/domain/gm-table'
import { addGmImage, deleteGmImageAsset, gmMapAssetInUse, migrateGmImages, readGmOriginals, readGmStoredTable, saveGmImageAssets, verifyGmImageAssets } from '../storage/gm-map-library'
import { localRecord } from '../storage/local-record'
import { gmOriginal, gmPortableBackup, readGmPortableBackup } from '../storage/gm-originals'
import { gmHistoryEntry } from '@vagabond/domain/gm-history'
import type { GmHistoryEntry } from '@vagabond/domain/gm-history'
import type { GmPresentationCamera, GmVisualView } from '@vagabond/domain/gm-presentation'
import { gmBlink, gmImmobile, gmMovementGuide, gmParticipantMovement, gmTrackTurns } from '@vagabond/domain/gm-movement'
import { expireGmBreath, gmBreath, prepareGmBreath } from '@vagabond/domain/gm-breath'
import { gmCreatureActions, gmHeroActions } from '@vagabond/domain/gm-action-range'
import type { GmTacticalAction } from '@vagabond/domain/gm-action-range'
import { gmOppositionTargets } from '@vagabond/domain/gm-opposition'
import {FlankNote} from './GmFlanks'
import { gmApplyResolution, gmIsAttack, gmMatchingRecipient, gmResolutionPreview, gmResolutionRecipients, newGmResolution, prepareGmEnemyDamage } from '@vagabond/domain/gm-resolution'
import type { GmResolutionDraft, GmResolutionRecipient } from '@vagabond/domain/gm-resolution'
import { gmApplyDruidForm, gmCreatureFootprint, gmFitFootprint, gmFlankers, gmOrientFootprint, gmParticipantFootprint, gmPlaceSizedParticipant, gmTokenSize } from '@vagabond/domain/gm-size'
import { gmCanUseForceOfNature, gmDruidBeasts, gmDruidLevel, gmFormConditions, gmHeroForm } from '@vagabond/domain/gm-druid'
import { endEnemyForm, feralShift } from '@vagabond/domain/gm-spell-forms'
import { crossPortal, expireBlink, syncSpellZones } from '@vagabond/domain/gm-spell-zones'
import { useSpellTravel, type CommitTrip } from './GmSpellTravel'
import { gmSyncRage, stowForFlight } from '@vagabond/domain/gm-equipment'
import { gmWitch, gmSetHex } from '@vagabond/domain/gm-visual-status'
import { GmHexPanel, hexChoices } from './GmHexPanel'
import { GmDruidPanel } from './GmDruidPanel'
import type { GmDruidChoice } from '@vagabond/domain/gm-table'
import { gmFootprintFamilies, gmGenerateFootprint, gmPrintFootprint } from '@vagabond/domain/gm-footprint'
import { formatGridDistance } from '@vagabond/domain/distance'
import { gmCenterAnchor, gmFootprintCenter, gmFormatMovement } from '@vagabond/domain/gm-path'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { DeliveryId } from '@vagabond/domain/spell-calculator'
import { GmClocks } from './GmClocks'
import { addProfileEnemies, GmCreatureActions, GmEnemies } from './GmEnemies'
import { GmEncounterGenerator } from './GmEncounterGenerator'
import { GmGuide, GmLookup } from './GmGuide'
import { GmMap } from './GmMap'
import type { GmMapHandle } from './GmMap'
import type { SaveUnderlay } from './GmMapUnderlay'
import { GmHeroes } from './GmParticipants'
import type { GmRosterXp } from './GmParticipants'
import { GmDeskBoard } from './GmDeskLayout'
import { gmCompactQuery } from './gm-compact'
import useMediaQuery from '@mui/material/useMediaQuery'
import './gm-compact.css'
import { GmInspectorGroup, GmParticipantInspector, gmParticipantInspectorId, GmTabs } from './GmParticipantInspector'
import type { GmInspectorView } from './GmParticipantInspector'
import { GmTurn } from './TurnReference'
import { GmTacticalMovement } from './GmTacticalMovement'
import { GmHeroProfile, GmTacticalRange } from './GmTacticalRange'
import { useMapCast } from './GmCast'
import type { CastPlacement } from '@vagabond/domain/gm-presentation'
import { GmOffense } from './GmOffense'
import { gmOffenseTargets, startStrike, planStrike, prepareEnemyStrike, endSpellFocus, type Strike } from '@vagabond/domain/gm-offense'
import { spellDeliveryDimensions } from '@vagabond/domain/spell-calculator'
import { GmTacticalResolution } from './GmTacticalResolution'
import { GmTacticalEvents } from './GmTacticalEvents'
import { beastSize } from './BeastReference'
import { GmEnemyAdvice } from './GmTacticalOpposition'
import { gmActionField } from './gm-map-geometry'
import { GmPresentationControls, useGmPresentation } from './GmPresentation'
import { GmCounters } from './GmCounters'
import { GmDiceRolls } from './GmDiceRolls'
import { HelperText } from './HelperText'
import { PlayDialog } from './PlayDialog'
import { GmWinterAdventure } from './GmWinterAdventure'
import { displayName, useLanguage, useT } from './language'
import type { CampaignConnection } from '../cloud/campaign-desk'
import type { HeroRecord } from '@vagabond/contracts/heroes'
import { CloudError, isCampaignImageQuota } from '../cloud/api'
import './gm.css'
import './gm-refinement.css'
import './gm-architecture.css'

type State = { table: GmTable; history: GmHistoryEntry[]; future: GmHistoryEntry[]; preserveInvalid: boolean; restoration?: number;
  reading?: { archive: unknown; inlineTable?: GmTable } }
type Action = { change: (table: GmTable) => GmTable; history?: Pick<GmHistoryEntry, 'scope' | 'label'>; clear?: boolean }
  | { import: GmTable } | { loaded?: GmTable; kind: 'loaded' } | { undo: GmHistoryEntry } | { redo: GmHistoryEntry }

const hasInlineImages = (table: GmTable) => table.sessions.some(({ encounters }) => encounters.some(({ underlay, prepared }) =>
  underlay && !underlay.assetId || prepared?.underlay && !prepared.underlay.assetId))

const recoveryKey = gmStorageKey + ':previous'

function readTable(record: ReturnType<typeof localRecord>): State {
  try {
    const saved = record.read()
    if (saved !== null) {
      const archive = parseGmArchive(saved)
      if (gmArchiveImageIds(archive).length) return { table: initialGmTable(), history: [], future: [], preserveInvalid: false, reading: { archive } }
      const table = decodeGmArchive(archive)
      return { table: table ?? initialGmTable(), history: [], future: [], preserveInvalid: !table,
        reading: table && hasInlineImages(table) ? { archive, inlineTable: table } : undefined }
    }
  } catch { /* The persistence banner reports a blocked or full local storage. */ }
  return { table: initialGmTable(), history: [], future: [], preserveInvalid: false }
}

function reducer(state: State, action: Action): State {
  const restoration = (state.restoration ?? 0) + 1
  if ('undo' in action) return { ...state, restoration, table: action.undo.undo(state.table),
    history: state.history.filter((entry) => entry !== action.undo), future: [...state.future, action.undo] }
  if ('redo' in action) return { ...state, restoration, table: action.redo.redo(state.table),
    history: [...state.history.slice(-59), action.redo], future: state.future.filter((entry) => entry !== action.redo) }
  if ('import' in action) return { restoration, table: action.import, history: [], future: [], preserveInvalid: false }
  if ('kind' in action) return { restoration, table: action.loaded ?? initialGmTable(), history: [], future: [], preserveInvalid: !action.loaded }
  const table = syncSpellZones(reconcileGrapples(gmSyncRage(state.table, action.change(state.table))))
  if (table === state.table) return state
  const history = action.history
  if (!history) return { ...state, table, history: action.clear ? [] : state.history, future: action.clear ? [] : state.future }
  return { ...state, table, history: [...state.history.slice(-59), gmHistoryEntry(history.scope, history.label, state.table, table)], future: [] }
}

export type GmWorkspaceHandle = { cachePendingDraft: () => void }

export default function GmWorkspace({ view, cloud, account, onReopenCloud, ref, renderHeroSheet }: { view?: 'gm' | 'gm-guia'; cloud?: CampaignConnection; account?: string;
  renderHeroSheet?: (hero: HeroRecord) => ReactNode
  onReopenCloud?: (connection: CampaignConnection) => void; ref?: Ref<GmWorkspaceHandle> }) {
  const t = useT()
  const compact = useMediaQuery(gmCompactQuery)
  const workspace = useRef<HTMLElement>(null)
  const [tableToolsOpen, setTableToolsOpen] = useState(false)
  const language = useLanguage()
  const [record] = useState(() => localRecord(gmStorageKey))

  const [state, dispatch] = useReducer(reducer, cloud, (connection) => connection
    ? { table: connection.draft?.table ?? connection.initialTable, history: [], future: [], preserveInvalid: false } : readTable(record))
  useEffect(() => {
    if (!compact || view !== 'gm' || state.reading) return
    const masthead = document.querySelector('.masthead')
    if (!masthead) return
    const measure = () => workspace.current?.style.setProperty('--gm-masthead-height', `${masthead.getBoundingClientRect().height}px`)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(masthead)
    return () => observer.disconnect()
  }, [compact, view, state.reading])
  const [saved, setSaved] = useState(true)
  const [lookup, setLookup] = useState(false)
  const [lookupQuery, setLookupQuery] = useState('')
  const [lookupEntry, setLookupEntry] = useState<string>()
  const [backupOpen, setBackupOpen] = useState(false)
  const [backup, setBackup] = useState<Awaited<ReturnType<typeof readGmPortableBackup>>>()
  const [backupError, setBackupError] = useState<'invalid' | 'storage' | 'map-limit'>()
  const [backupReading, setBackupReading] = useState(false)
  const [backupSaving, setBackupSaving] = useState(false)
  const [backupExporting, setBackupExporting] = useState(false)
  const importedFile = useRef<AbortController>(undefined)
  const exportedBackup = useRef<AbortController>(undefined)
  const fileInput = useRef<HTMLInputElement>(null)
  const formId = useId()
  const [nameDialog, setNameDialog] = useState<'session' | 'rename-session' | 'encounter' | 'rename-encounter'>()
  const [notice, setNotice] = useState('')
  const [generateEncounter, setGenerateEncounter] = useState(false)
  const [confirmEncounter, setConfirmEncounter] = useState<'restore' | 'delete'>()
  const [notesScope, setNotesScope] = useState<'session' | 'encounter' | 'general'>('session')
  const [sessionTool, setSessionTool] = useState<'clocks' | 'counters' | 'notes' | 'rolls' | 'reference'>('clocks')
  const [notesExpanded, setNotesExpanded] = useState(false)
  const [notesQuery, setNotesQuery] = useState('')
  const [noteMatch, setNoteMatch] = useState('')
  const noteText = useRef<HTMLTextAreaElement>(null)
  const encounterMenu = useRef<HTMLDetailsElement>(null)
  // Only transient tool menus close on outside interaction. Inspector sections stay open.
  useEffect(() => {
    const menus = '.gm-toolbar-menu[open], .gm-presentation-settings[open], .gm-environment[open]'
    const dismiss = (event: Event) => {
      for (const menu of workspace.current?.querySelectorAll<HTMLDetailsElement>(menus) ?? []) {
        if (event.target instanceof Node && !menu.contains(event.target)) menu.open = false
      }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [])
  const sessionMenu = useRef<HTMLDetailsElement>(null)
  const { table, preserveInvalid } = state
  const [recovery, setRecovery] = useState<GmTable>()
  const writeGmTable = useCallback((value: GmTable) => {
    const started = performance.now()
    record.write(gmStoredTable(value), preserveInvalid ? undefined : recoveryKey)
    if (trace) trace.counts.saves++
    trace?.stage('local-ack', started)
  }, [record, preserveInvalid])
  useEffect(() => {
    if (cloud || !preserveInvalid) return
    let closed = false
    try {
      const raw = localStorage.getItem(recoveryKey)
      if (raw) void readGmStoredTable(parseGmArchive(raw)).then(value => {
        if (!closed) setRecovery(value)
      }).catch(() => undefined)
    } catch { /* blocked storage */ }
    return () => { closed = true }
  }, [cloud, preserveInvalid])
  const persistedTable = useRef<GmTable>(cloud?.initialTable)
  const [sync, setSync] = useState<'saved' | 'saving' | 'failed' | 'conflict' | 'quota' | 'maps-unavailable'>(cloud?.recovery ?? 'saved')
  const recoveringDraft = sync === 'conflict' || sync === 'maps-unavailable'
  const [reopeningCloud, setReopeningCloud] = useState(false)
  const reopenRequest = useRef<AbortController>(undefined)
  const cloudMounted = useRef(false)
  useEffect(() => {
    cloudMounted.current = true
    return () => {
      cloudMounted.current = false
      reopenRequest.current?.abort()
    }
  }, [])
  const latestTable = useRef(table)
  latestTable.current = table
  useImperativeHandle(ref, () => ({
    cachePendingDraft: () => {
      if (cloud && latestTable.current !== persistedTable.current) void cloud.cache(latestTable.current).catch(() => undefined)
    },
  }), [cloud])
  const session = currentGmSession(table)
  const encounter = currentGmEncounter(session)
  const sessionScope = String(session.id)
  const encounterScope = `${session.id}:${encounter.id}`
  const [sharedArea, setSharedArea] = useState<{ scope: string; cells: readonly GmPoint[] }>()
  const shareActionArea = useCallback((cells?: readonly GmPoint[]) => setSharedArea((previous) =>
    cells ? { scope: encounterScope, cells } : previous?.scope === encounterScope ? undefined : previous), [encounterScope])
  const [castPreview,shareCast] = useState<CastPlacement>()
  const [mapPreview, setMapPreview] = useState<{ scope: string; area: GmAreaGeometry }>()
  const shareMapPreview = useCallback((area?: GmAreaGeometry) => setMapPreview((previous) =>
    area ? { scope: encounterScope, area } : previous?.scope === encounterScope ? undefined : previous), [encounterScope])
  const publicClocks = useMemo(() => [...table.clocks, ...session.clocks, ...(encounter.clocks ?? [])], [table.clocks, session.clocks, encounter.clocks])
  const boardView=useBoardView(encounter)
  const presentation = useGmPresentation({ encounter:boardView, heroes: table.heroes, clocks: publicClocks,
    cast: castPreview,
    actionArea: sharedArea?.scope === encounterScope ? sharedArea.cells : undefined,
    previewArea: mapPreview?.scope === encounterScope ? mapPreview.area : undefined },
    JSON.stringify([account, cloud?.id]), !state.reading && !preserveInvalid, encounterScope, state.restoration)
  // Only a local confirmation can enqueue an effect. Import, undo, cloud
  // hydration and re-opening a display never inspect past receipts.
  const pendingImpact = useRef<{ committed: GmTable; effects: StagedEffect[] }>(undefined)
  const triggerGlyph = useCallback((id:number) => {
    const mark = encounter.overlays?.find(area => area.id === id && area.tool === 'glyph')
    if (!mark || encounter.grid?.mode === 'hex') return
    const disclosed = presentation.scene?.overlays.find(area => area.id === id && area.tool === 'glyph')
    const cell = ({x,y}:typeof mark.origin) => ({shape:'glyph' as const,origin:{x,y},cells:[{x,y}]})
    const committed = patchGmEncounter(table,session.id,encounter.id,current => ({...current,
      overlays:current.overlays?.filter(area => area.id !== id)}))
    if (presentation.settings.combatEffects) pendingImpact.current = {committed,effects:[{
      attacker:0,targets:[],damageType:'magic',result:'contact',field:cell(mark.origin),
      audience:mark.public && disclosed ? cell(disclosed.origin) : undefined,
    }]}
    dispatch({change:current => current === table ? committed : current,history:{scope:encounterScope,label:t('Acionar glifo','Trigger glyph')}})
  },[encounter,table,session.id,encounterScope,presentation.scene,presentation.settings.combatEffects,t])
  useEffect(() => {
    const pending = pendingImpact.current
    pendingImpact.current = undefined
    if (pending?.committed === table) pending.effects.forEach(presentation.send)
  }, [table, presentation.send])
  const confirmStrike = (enemyId: number, draft: GmResolutionDraft, action: GmTacticalAction, cue?:Cue) => {
    const resolved = gmApplyResolution(table, session.id, encounter.id, enemyId, draft, action)
    if (resolved === table) return
    const receipt = resolved.sessions.find(s=>s.id===session.id)?.encounters.find(e=>e.id===encounter.id)
      ?.enemies.find(e=>e.id===enemyId)?.lastResolution
    const committed = advanceAttack(resolved,session.id,encounter.id,enemyId,draft,
      receipt?.confirmedOutcome==='fail' || draft.defense==='guard' && !!receipt?.confirmedDamage)
    const actor = encounter.enemies.find(enemy => enemy.id === enemyId)
    const source = encounter.tokens.find(token => token.enemyId === enemyId)
    const target = gmMatchingRecipient(gmResolutionRecipients(encounter, table.heroes, enemyId), draft.target)
    if (actor && source && target?.token) {
      const review = gmResolutionPreview({...draft,flankingBonus:gmIsAttack(action)&&!!gmFlankers(encounter,target.token,table.heroes).length}, action, actor, target)
      if (gmIsAttack(action) || review.rules.dealsHp || review.damage) {
        const guarded = draft.bullyGuard !== undefined && review.outcome !== 'fail' && draft.reduction > 0
        pendingImpact.current = { committed, effects: confirmedRecipients(stageArea([{
          attacker: source.id, targets: [target.token.id], damageType: review.damageType ?? 'untyped',
          ...(draft.defense === 'guard' && { guard: true as const }),
          result: guarded ? 'resist' : confirmedImpact(draft, review),
        }, ...(guarded && draft.rawDamage ? [{ attacker: source.id, targets: [draft.bullyGuard!], damageType: review.damageType ?? 'untyped' as const, result: 'damage' as const }] : [])],cue ?? recipientCone(encounter,presentation.scene,action.range, {attacker:source.id,targets:[target.token.id]})),table,committed,session.id,encounter) }
      }
    }
    edit(current => current === table ? committed : current,
      encounterScope, t('Resolução de Ação', 'Action resolution'))
  }
  const favoriteIds = table.favorites ?? []
  const canCreateEncounter = session.encounters.length < gmLimits.encounters && session.nextEncounterId < Number.MAX_SAFE_INTEGER
  const undo = [...state.history].reverse().find((entry) => [sessionScope, encounterScope, 'global'].includes(entry.scope))
  const redo = [...state.future].reverse().find((entry) => [sessionScope, encounterScope, 'global'].includes(entry.scope))
  const edit = useCallback((change: (table: GmTable) => GmTable, scope?: string, label = t('Alteração da mesa', 'Table change')) =>
    dispatch({ change, history: scope ? { scope, label } : undefined }), [t])
  const editSession = (apply: Parameters<typeof patchGmSession>[2], undoable = false, label = t('Alteração da sessão', 'Session change')) =>
    edit((table) => patchGmSession(table, session.id, apply), undoable ? sessionScope : undefined, label)
  const editEncounter = useCallback<EncounterEdit>((apply, undoable, label = t('Alteração do encontro', 'Encounter change')) =>
    edit((table) => patchGmEncounter(table, session.id, encounter.id, apply), undoable ? encounterScope : undefined, label),
  [edit, session.id, encounter.id, encounterScope, t])
  const defaultMapName = (index: number) => t(`Mapa ${index}`, `Map ${index}`)
  const imageQuotaMessage = t('O envio excede o limite de armazenamento de imagens. Consulte Campanhas › Imagens para liberar espaço.',
    'This upload exceeds the image storage limit. Open Campaigns › Images to free up space.')
  const saveUnderlay: SaveUnderlay = async (underlay, gridStyle, fileName, originalFile) => {
    if (preserveInvalid) return false
    try {
      const result = underlay && await addGmImage(latestTable.current, underlay, fileName || defaultMapName((table.mapLibrary?.length ?? 0) + 1))
      const image = result?.added ?? (originalFile && result?.library.find(({ id }) => id === result.image.assetId))
      if (image && cloud && !recoveringDraft) await cloud.prepareImage(image, originalFile)
      else if (image && originalFile) {
        const original = await gmOriginal(image.id, originalFile)
        if (cloud) await cloud.stageOriginals([original])
        else await saveGmImageAssets(result?.added ? [result.added] : [], [original])
      } else if (result?.added && !cloud) await saveGmImageAssets([result.added])
      const change = (current: GmTable) => {
        const next = patchGmEncounter(current, session.id, encounter.id, (item) => ({ ...item, underlay: result?.image,
          gridStyle: gridStyle ?? item.gridStyle }))
        return result ? { ...next, mapLibrary: result.library } : next
      }
      if (!cloud) writeGmTable(change(latestTable.current))
      edit(change, encounterScope, t('Imagem de fundo', 'Map background'))
      return true
    } catch (error) { return isCampaignImageQuota(error) ? imageQuotaMessage : false }
  }
  const renameMapAsset = (id: string, name: string) => edit((current) => ({ ...current,
    mapLibrary: current.mapLibrary?.map((asset) => asset.id === id ? { ...asset, name } : asset) }))
  const deleteMapAsset = async (id: string) => {
    const current = latestTable.current
    if (preserveInvalid || gmMapAssetInUse(current, id)) return false
    const change = (table: GmTable) => ({ ...table, mapLibrary: table.mapLibrary?.filter((item) => item.id !== id) })
    try { if (!cloud) writeGmTable(change(current)) }
    catch { return false }
    dispatch({ change, clear: true })
    try { if (!cloud) await deleteGmImageAsset(id) } catch { /* The unlinked cache entry can be overwritten by a future import. */ }
    return true
  }

  useEffect(() => {
    const reading = state.reading
    if (!reading) return
    let active = true
    const load = async () => {
      let restored: GmTable | undefined
      try {
        restored = reading.inlineTable ?? await readGmStoredTable(reading.archive)
        if (restored && hasInlineImages(restored)) {
          const migrated = await migrateGmImages(restored, defaultMapName)
          await saveGmImageAssets(migrated.added)
          if (active) {
            writeGmTable(migrated.table)
            persistedTable.current = migrated.table
            restored = migrated.table
          }
        }
      } catch { /* A decoded legacy record can still open with its embedded images. */ }
      if (active) dispatch({ kind: 'loaded', loaded: restored })
    }
    void load()
    return () => { active = false }
  }, [state.reading, writeGmTable])

  useLayoutEffect(() => {
    if (cloud || preserveInvalid || state.reading) return
    try {
      if (persistedTable.current !== table) {
        writeGmTable(table)
        persistedTable.current = table
      }
      setSaved(true)
    } catch { setSaved(false) }
  }, [cloud, table, preserveInvalid, state.reading, writeGmTable])
  useEffect(() => {
    if (!cloud || table === persistedTable.current || sync !== 'saved') return
    const timer = window.setTimeout(() => {
      setSync('saving')
      const attempt = trace?.stamp()
      trace?.stage('cloud-start')
      void cloud.save(table).then(() => {
        trace?.stage('cloud-ack', attempt?.began, attempt?.serial)
        if (!cloudMounted.current) return
        persistedTable.current = table
        if (latestTable.current === table) void cloud.clearCache().catch(() => undefined)
        else void cloud.cache(latestTable.current).catch(() => undefined)
        setSync('saved')
      }).catch((error: unknown) => {
        if (cloudMounted.current) {
          setSync(isCampaignImageQuota(error) ? 'quota' : error instanceof CloudError && error.status === 409 ? 'conflict' : 'failed')
        }
      })
    }, 1400)
    return () => window.clearTimeout(timer)
  }, [cloud, sync, table])
  useEffect(() => {
    if (!cloud || table === persistedTable.current) return
    const cache = window.setTimeout(() => { void cloud.cache(table).catch(() => undefined) }, 350)
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => { window.clearTimeout(cache); window.removeEventListener('beforeunload', warn) }
  }, [cloud, table, sync])
  const addCreature = (id: string, name: string, variant: number, summonerHp?: number) => {
    const options = { summonerHp }
    if (addProfileEnemies(encounter, id, name, 1, variant, options) === encounter) {
      setNotice(encounter.enemies.length >= gmLimits.enemies
        ? t('O encontro já está cheio.', 'The encounter is full.')
        : t('Não foi possível adicionar a criatura. Revise os valores informados.', 'Could not add the creature. Check the entered values.'))
      return
    }
    editEncounter((current) => addProfileEnemies(current, id, name, 1, variant, options), true, t('Adição do Bestiário', 'Bestiary addition'))
    setNotice(t(`${name} adicionado a ${encounter.name || 'Encontro 1'}.`, `${name} added to ${encounter.name || 'Encounter 1'}.`))
  }
  const openLookup = useCallback((query = '', entry?: string) => { setLookupQuery(query); setLookupEntry(entry); setLookup(true) }, [])
  const openMorale = useCallback(() => openLookup('moral', 'conduzir-inimigos'), [openLookup])
  const toggleFavorite = (id: string) => edit((table) => {
    const list = table.favorites ?? []
    if (list.includes(id)) return { ...table, favorites: list.filter((entry) => entry !== id) }
    return list.length < gmLimits.favorites ? { ...table, favorites: [...list, id] } : table
  })
  const searchNotes = () => {
    const textarea = noteText.current
    const query = notesQuery.trim().toLocaleLowerCase(language)
    if (!textarea || !query) return
    const value = textarea.value.toLocaleLowerCase(language)
    const next = value.indexOf(query, textarea.selectionEnd)
    const position = next === -1 ? value.indexOf(query) : next
    if (position === -1) { setNoteMatch(t('Nenhum resultado nestas notas.', 'No match in these notes.')); return }
    setNoteMatch('')
    textarea.focus()
    textarea.setSelectionRange(position, position + query.length)
  }
  const download = async () => {
    if (exportedBackup.current) return
    const request = new AbortController()
    exportedBackup.current = request
    setBackupExporting(true)
    setNotice('')
    const assetIds = table.mapLibrary?.map(({ id }) => id) ?? []
    let filename = 'vagabond-mesa.json'
    try {
      const originals = await (cloud ? cloud.backupOriginals(assetIds, request.signal) : readGmOriginals(assetIds)).catch(async () => {
        request.signal.throwIfAborted()
        filename = 'vagabond-mesa-parcial.json'
        setNotice(t('O backup inclui a Mesa, as imagens de exibição e os originais disponíveis neste navegador. Alguns originais podem faltar.',
          'The backup includes the table, display images and any originals available in this browser. Some originals may be missing.'))
        return await cloud?.stagedOriginals(assetIds).catch(() => []) ?? []
      })
      const file = await gmPortableBackup(table, originals)
      request.signal.throwIfAborted()
      const url = URL.createObjectURL(file)
      Object.assign(document.createElement('a'), { href: url, download: filename }).click()
      setTimeout(() => URL.revokeObjectURL(url), 1_000)
    } catch {
      if (!request.signal.aborted) setNotice(t('Não foi possível gerar o backup da Mesa.', 'The table backup could not be created.'))
    } finally {
      exportedBackup.current = undefined
      if (!request.signal.aborted) setBackupExporting(false)
    }
  }
  const reopenCampaign = async () => {
    if (!cloud || !onReopenCloud || reopenRequest.current) return
    const resumeDraft = sync === 'maps-unavailable'
    if (!resumeDraft && !window.confirm(t('Reabrir a versão da nuvem e substituir o rascunho local?', 'Reopen the cloud version and replace the local draft?'))) return
    const request = new AbortController()
    reopenRequest.current = request
    const draft = latestTable.current
    setReopeningCloud(true)
    setNotice('')
    try {
      if (resumeDraft) await cloud.cache(draft).catch(() => undefined)
      const connection = await cloud.reload(request.signal, resumeDraft ? draft : undefined)
      if (request.signal.aborted) return
      if (draft !== latestTable.current) {
        setNotice(t('A mesa mudou durante a reabertura. Seu rascunho foi mantido.', 'The table changed while reopening. Your draft was kept.'))
        return
      }
      onReopenCloud(connection)
      if (!resumeDraft) void cloud.discardDraft().catch(() => undefined)
    } catch {
      if (!request.signal.aborted) setNotice(resumeDraft ? t('A sincronização não pôde ser retomada.', 'Sync could not resume.')
        : t('A campanha não pôde ser reaberta.', 'The campaign could not be reopened.'))
    } finally {
      if (!request.signal.aborted) {
        reopenRequest.current = undefined
        setReopeningCloud(false)
      }
    }
  }
  const closeBackup = () => {
    importedFile.current?.abort()
    setBackupOpen(false); setBackup(undefined); setBackupError(undefined); setBackupReading(false)
  }
  useEffect(() => () => { importedFile.current?.abort(); exportedBackup.current?.abort() }, [])
  const selectBackup = async (file?: File) => {
    importedFile.current?.abort()
    setBackup(undefined); setBackupError(undefined)
    setBackupReading(Boolean(file))
    if (!file) return
    const request = new AbortController()
    importedFile.current = request
    try {
      const contents = await file.text()
      if (request.signal.aborted) return
      const decoded = await readGmPortableBackup(contents, request.signal)
      const imported = decoded && await verifyGmImageAssets(decoded.table.mapLibrary, request.signal) ? decoded : undefined
      if (!request.signal.aborted) { setBackup(imported); setBackupError(imported ? undefined : 'invalid') }
    } catch { if (!request.signal.aborted) setBackupError('invalid') }
    finally {
      if (!request.signal.aborted) {
        importedFile.current = undefined
        setBackupReading(false)
      }
    }
  }
  const importBackup = async () => {
    if (!backup || backupSaving) return
    setBackupSaving(true)
    try {
      const imported = hasInlineImages(backup.table) ? (await migrateGmImages(backup.table, defaultMapName)).table : backup.table
      if (cloud && hasInlineImages(imported)) {
        setBackupError('map-limit')
        return
      }
      if (cloud && backup.originals.length) await cloud.stageOriginals(backup.originals)
      if (!cloud) {
        await saveGmImageAssets(imported.mapLibrary ?? [], backup.originals)
        writeGmTable(imported)
        persistedTable.current = imported
      }
      dispatch({ import: imported })
      closeBackup()
      setNotice(cloud ? '' : t('Mesa importada.', 'Table imported.'))
    } catch { setBackupError('storage') }
    finally { setBackupSaving(false) }
  }
  const submitName = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get('name')).trim()
    if (!name) return
    if (nameDialog === 'session') edit((table) => {
      const id = nextGmId(table.sessions)
      return { ...table, activeSession: id, sessions: [...table.sessions, newSession(id, name)] }
    })
    if (nameDialog === 'rename-session') editSession((session) => ({ ...session, name }), true)
    if (nameDialog === 'encounter') editSession((session) => {
      if (session.nextEncounterId >= Number.MAX_SAFE_INTEGER) return session
      const id = session.nextEncounterId
      return { ...session, nextEncounterId: id + 1, activeEncounter: id, encounters: [...session.encounters, newEncounter(id, name)] }
    })
    if (nameDialog === 'rename-encounter') editEncounter((encounter) => ({ ...encounter, name }), true)
    setNameDialog(undefined)
  }
  const duplicate = (fromPrepared: boolean) => {
    editSession((session) => {
      const source = currentGmEncounter(session)
      const state = fromPrepared ? source.prepared : encounterSnapshot(source)
      const snapshot = state && { ...state, enemies: state.enemies.map((enemy) => ({ ...enemy, pendingResolution: undefined })) }
      if (!snapshot || session.encounters.length >= gmLimits.encounters || session.nextEncounterId >= Number.MAX_SAFE_INTEGER) return session
      const id = session.nextEncounterId
      const name = `${source.name || t('Encontro', 'Encounter')} · ${t('Cópia', 'Copy')}`.slice(0, gmLimits.name)
      return { ...session, nextEncounterId: id + 1, activeEncounter: id, encounters: [...session.encounters,
        { ...restoreEncounterSnapshot(source, snapshot), id, name }] }
    })
    encounterMenu.current?.removeAttribute('open')
  }
  const changeHero = (id: number, patch: (hero: GmHero) => GmHero, label: string) => edit((table) => {
    const target = table.heroes.find((hero) => hero.id === id)
    if (!target) return table
    const next = patch(target)
    return next === target ? table : { ...table, heroes: table.heroes.map((hero) => hero === target ? next : hero) }
  }, 'global', label)
  const saveHero = (draft: Omit<GmHero, 'id'>, id?: number) => {
    if (id !== undefined) changeHero(id, (hero) => ({ ...hero, ...draft }), t('Edição de protagonista', 'Hero edit'))
    else edit((table) => table.heroes.length >= gmLimits.heroes ? table : { ...table, heroes: [...table.heroes, { ...draft, id: nextGmId(table.heroes) }] })
  }
  const changeHeroToken = (id: number, appearance: Pick<GmToken, 'color' | 'symbol'>, apply: Parameters<EncounterEdit>[0]) => {
    edit((table) => patchGmEncounter({ ...table, heroes: table.heroes.map((hero) => hero.id === id ? { ...hero, ...appearance } : hero) },
      session.id, encounter.id, apply), encounterScope, t('Marcador de protagonista', 'Hero marker'))
  }
  const moveHero = (id: number, neighborId: number) => edit((current) => {
    const hero = current.heroes.find((item) => item.id === id)
    const other = current.heroes.find((item) => item.id === neighborId)
    if (!hero || !other || (hero.group ?? '') !== (other.group ?? '')) return current
    return { ...current, heroes: current.heroes.map((item) => item === hero ? other : item === other ? hero : item) }
  }, 'global', t('Ordem dos protagonistas', 'Hero order'))
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const deleteHero = (id: number) => {
    const removeLink = <T extends ReturnType<typeof encounterSnapshot>>(state: T): T => ({ ...state,
      heroIds: state.heroIds.filter((entry) => entry !== id), tokens: state.tokens.filter(({ heroId }) => heroId !== id),
      druidForms: state.druidForms?.filter(({ heroId }) => heroId !== id),
      hexes: state.hexes?.filter(({ heroId }) => heroId !== id),
      acted: state.acted && { ...state.acted, heroIds: state.acted.heroIds.filter((entry) => entry !== id) } })
    dispatch({ clear: true, change: (table) => ({ ...table, heroes: table.heroes.filter((hero) => hero.id !== id),
      sessions: table.sessions.map((session) => {
        const xpAnswers = session.xpAnswers?.filter((entry) => entry.id !== id)
        return { ...session, xpAnswers: xpAnswers?.length ? xpAnswers : undefined, encounters: session.encounters.map((encounter) => ({
          ...removeLink(encounter), prepared: encounter.prepared && removeLink(encounter.prepared),
        })) }
      }) }) })
  }
  const adjustTime = (unit: typeof gmRounds[number], delta: number) => edit((table) => {
    const next = patchGmSession(table, session.id, (item) => {
      const value = Math.max(0, Math.min(gmLimits.number, item.time[unit] + delta))
      if (value === item.time[unit]) return item
      const board = currentGmEncounter(item)
      const counting = unit === 'round' && board.trackTurns && !board.tacticalOff && board.grid?.mode !== 'hex'
      const advance=unit==='round' && delta>0
      const renew = advance && !counting && board.tokens.some(t=>t.biteSpent || t.sneakSpent || t.movedUntracked || t.movement?.forfeited)
      const expire = advance && (board.spellZones?.some(zone=>zone.duration==='round') || board.enemies.some(enemy=>enemy.effects?.some(effect=>effect.blinkCaster)))
      return { ...item, time: { ...item.time, [unit]: value },
        encounters: counting || expire || renew ? item.encounters.map(entry => entry !== board ? entry : {
          ...(counting && delta > 0 ? gmTrackTurns(board, true, true) : board), time: { ...board.time, round: value },
          ...(renew && {tokens:board.tokens.map(token=>token.biteSpent || token.sneakSpent || token.movedUntracked || token.movement?.forfeited ?
            {...token,biteSpent:undefined,sneakSpent:undefined,movedUntracked:undefined,movement:token.movement?.forfeited?undefined:token.movement}:token)}),
          ...(expire && { enemies:board.enemies.map(expireBlink),spellZones: board.spellZones?.filter(zone=>zone.duration!=='round') }),
        }) : item.encounters }
    })
    if(unit==='round' && delta>0 && next!==table)return {...next,heroes:next.heroes.map(hero=>encounter.heroIds.includes(hero.id)?expireBlink(hero):hero)}
    return unit === 'scene' && next !== table ? expireGmBreath(next) : next
  }, sessionScope, t('Contador de tempo', 'Time counter'))
  const trackTurn = !encounter.tacticalOff && encounter.grid?.mode !== 'hex' && (
    <button type="button" className="gm-button gm-track-turn" aria-pressed={!!encounter.trackTurns}
      title={t('Conta os trechos de cada participante. Pausar mantém o saldo.', 'Track each participant’s moves. Pausing keeps the balance.')}
      onClick={() => editEncounter(board => ({ ...gmTrackTurns(board, !encounter.trackTurns), time: { ...board.time, round: session.time.round } }), true, t('Contar turno', 'Track turn'))}>
      {t('Contar turno', 'Track turn')}</button>
  )
  const undoButton = <HelperText text={undo?.label ?? t('Desfazer', 'Undo')}><button type="button" className="gm-button gm-header-icon"
    aria-label={t('Desfazer', 'Undo')} disabled={!undo} onClick={() => {
      if (!undo) return
      dispatch({ undo }); setNotice('')
    }}><Undo2 size={18} aria-hidden="true" /></button></HelperText>
  const generateButton = <button type="button" className="gm-button gm-generate" disabled={!canCreateEncounter} aria-haspopup="dialog"
    aria-label={t('Gerar encontro tático', 'Generate tactical encounter')}
    onClick={() => setGenerateEncounter(true)}>
    <Plus size={16} aria-hidden="true" />{t('Gerar encontro', 'Generate encounter')}
  </button>
  const syncSeverity = sync === 'failed' ? 'error'
    : sync === 'conflict' || sync === 'maps-unavailable' || sync === 'quota' ? 'warning' : undefined
  const pendingSync = sync === 'saving' || table !== persistedTable.current
  const syncMessage = sync === 'conflict'
      ? t('Conflito de versões. Exporte esta mesa antes de reabrir a campanha.', 'Version conflict. Export this table before reopening the campaign.')
      : sync === 'maps-unavailable' ? t('Os mapas da nuvem estão indisponíveis. O rascunho local está aberto.', 'Cloud maps are unavailable. The local draft is open.')
      : sync === 'quota' ? imageQuotaMessage
      : sync === 'failed' ? t('Falha ao salvar na nuvem.', 'The cloud save failed.')
      : pendingSync ? t('Alterações pendentes na nuvem.', 'Cloud changes pending.')
      : t('Campanha salva na nuvem.', 'Campaign saved to the cloud.')
  const syncAction = recoveringDraft && onReopenCloud
    ? <button type="button" className="gm-button" disabled={reopeningCloud} onClick={() => void reopenCampaign()}>
      {sync === 'conflict' ? t('Reabrir versão da nuvem', 'Reopen cloud version') : t('Retomar sincronização', 'Resume syncing')}
    </button>
    : (sync === 'failed' || sync === 'quota') && <button type="button" className="gm-button" onClick={() => setSync('saved')}>
      {t('Tentar novamente', 'Retry')}
    </button>
  if (state.reading && view) return <main className="gm-workspace" aria-busy="true"><h1>{t('Mesa do Mestre', 'GM Table')}</h1>
    <p role="status">{t('Carregando os mapas da mesa…', 'Loading table maps…')}</p></main>
  return <>{view === 'gm-guia' && <GmGuide addCreature={addCreature} />}
  <main className="gm-workspace" data-idle-off={!presentation.settings.idleAnimations || undefined} id="gm" tabIndex={-1} ref={workspace} data-compact={compact || undefined}
    hidden={view !== 'gm'} onKeyDown={(event) => {
    if (event.defaultPrevented || event.altKey || !(event.target instanceof HTMLElement) ||
      event.target.closest('input,textarea,select,[role="combobox"],[role="listbox"],[contenteditable],[role="dialog"]')) return
    const menu = event.target.closest<HTMLDetailsElement>('.gm-toolbar-menu[open], .gm-presentation-settings[open], .gm-environment[open]')
    if (menu && event.key === 'Escape') {
      event.preventDefault()
      menu.open = false
      menu.querySelector('summary')?.focus()
    } else if (compact && tableToolsOpen && event.key === 'Escape') {
      event.preventDefault()
      setTableToolsOpen(false)
      workspace.current?.querySelector<HTMLButtonElement>('.gm-compact-toggle')?.focus()
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      const item = event.shiftKey ? redo : undo
      if (item) { event.preventDefault(); dispatch(event.shiftKey ? { redo: item } : { undo: item }) }
    } else if (!event.ctrlKey && !event.metaKey && event.key === '/') {
      event.preventDefault(); openLookup()
    }
  }}>
    {compact && <div className="gm-compact-bar">
      <h1 className="sr-only">{t('Mesa do Mestre', 'GM Table')}</h1>
      <GmTime time={session.time} units={['round']} adjust={adjustTime} />
      {trackTurn}
      {undoButton}
      <button type="button" className="gm-button gm-compact-toggle" aria-controls="gm-table-tools"
        aria-label={t('Ferramentas da mesa', 'Table tools')}
        aria-expanded={tableToolsOpen} onClick={() => setTableToolsOpen(!tableToolsOpen)}>
        <Settings2 size={16} aria-hidden="true" />{t('Mesa', 'Table tools')}
      </button>
    </div>}
    <div className="gm-table-tools" id="gm-table-tools" hidden={compact && !tableToolsOpen}>
    <header className="gm-header">
      {!compact && <h1>{t('Mesa do Mestre', 'GM Table')}</h1>}
      {cloud && <strong className="gm-campaign-name" title={cloud.name}>{cloud.name}</strong>}
      <div className="gm-actions-row">
        <button type="button" className="gm-button" onClick={() => openLookup()}><Search size={16} aria-hidden="true" />{t('Buscar', 'Search')}</button>
        {!compact && undoButton}
        <HelperText text={redo?.label ?? t('Refazer', 'Redo')}><button type="button" className="gm-button gm-header-icon"
          aria-label={t('Refazer', 'Redo')} disabled={!redo} onClick={() => {
          if (redo) { dispatch({ redo }); setNotice('') }
        }}><Redo2 size={16} aria-hidden="true" /></button></HelperText>
        {generateButton}
        <GmPresentationControls presentation={presentation} />
        <HelperText text={t('Backup da mesa', 'Table backup')}><button type="button" className="gm-button gm-header-icon" disabled={backupExporting} onClick={() => void download()}
          aria-label={t('Backup da mesa', 'Table backup')}><Download size={16} aria-hidden="true" /></button></HelperText>
        <HelperText text={t('Importar mesa', 'Import table')}><button type="button" className="gm-button gm-header-icon"
          aria-label={t('Importar mesa', 'Import table')} onClick={() => setBackupOpen(true)}><Upload size={16} aria-hidden="true" /></button></HelperText>
        <details className="gm-toolbar-menu gm-header-settings"><summary aria-label={t('Configurações da mesa', 'Table settings')}>
          <Settings2 size={16} aria-hidden="true" />
        </summary><div>
          <button type="button" className="gm-button" onClick={(event) => {
            event.currentTarget.closest('details')?.removeAttribute('open'); setShortcutsOpen(true)
          }}>{t('Atalhos de teclado', 'Keyboard shortcuts')}</button>
          {cloud && syncAction}
        </div></details>
      </div>
    </header>
    {view === 'gm' && !cloud && preserveInvalid && recovery &&
      <button type="button" className="gm-button" onClick={() => {
        try {
          writeGmTable(recovery)
          persistedTable.current = recovery
          dispatch({ import: recovery })
          setRecovery(undefined)
        } catch { setSaved(false) }
      }}>Recuperar sessão</button>}
    {view === 'gm' && (!saved || preserveInvalid) && <Toast severity="error">{preserveInvalid
      ? t('O registro local é incompatível e foi preservado. Importe um backup para substituí-lo.', 'The incompatible local record was preserved. Import a backup to replace it.')
      : record.conflict
        ? t('Outra janela alterou a mesa. Baixe um backup antes de recarregar.', 'Another window changed the table. Download a backup before reloading.')
        : t('O navegador não conseguiu salvar a mesa. Baixe um backup antes de sair.', 'The browser could not save the table. Download a backup before leaving.')}</Toast>}
    <div className="gm-toolbar">
      <div className="gm-session-control">
        <ChoiceField className="field" label={t('Sessão', 'Session')}><Selection searchable={table.sessions.length > 12} value={session.id} onChange={(selectedValue) => {
          const id = Number(selectedValue)
          edit((table) => ({ ...table, activeSession: id }))
        }}>
          {table.sessions.map(({ id, name }) => <ChoiceOption key={id} value={id}>{name || t(`Sessão ${id}`, `Session ${id}`)}</ChoiceOption>)}
        </Selection></ChoiceField>
        <details ref={sessionMenu} className="gm-toolbar-menu"><summary aria-label={t('Sessões', 'Sessions')}>
          <span>{t('Sessões', 'Sessions')}</span><Ellipsis size={17} className="gm-compact-menu-icon" aria-hidden="true" />
        </summary><div>
          <button type="button" className="gm-button" disabled={table.sessions.length >= gmLimits.sessions}
            onClick={() => { sessionMenu.current?.removeAttribute('open'); setNameDialog('session') }}>{t('Nova sessão', 'New session')}</button>
          <GmWinterAdventure table={table} edit={edit} closeMenu={() => sessionMenu.current?.removeAttribute('open')} />
          <button type="button" className="gm-button"
            onClick={() => { sessionMenu.current?.removeAttribute('open'); setNameDialog('rename-session') }}>{t('Renomear sessão', 'Rename session')}</button>
        </div></details>
      </div>
      <div className="gm-session-control">
        <ChoiceField className="field" label={t('Encontro', 'Encounter')}><Selection searchable={session.encounters.length > 12} value={encounter.id} onChange={(selectedValue) => {
          const id = Number(selectedValue)
          editSession((session) => ({ ...session, activeEncounter: id }))
        }}>
          {session.encounters.map(({ id, name }) => <ChoiceOption key={id} value={id}>{name || t(`Encontro ${id}`, `Encounter ${id}`)}</ChoiceOption>)}
        </Selection></ChoiceField>
        <details ref={encounterMenu} className="gm-toolbar-menu"><summary aria-label={t('Encontros', 'Encounters')}>
          <span>{t('Encontros', 'Encounters')}</span><Ellipsis size={17} className="gm-compact-menu-icon" aria-hidden="true" />
        </summary><div>
          <button type="button" className="gm-button" disabled={!canCreateEncounter}
            onClick={() => { encounterMenu.current?.removeAttribute('open'); setNameDialog('encounter') }}>{t('Novo encontro', 'New encounter')}</button>
          <button type="button" className="gm-button"
            onClick={() => { encounterMenu.current?.removeAttribute('open'); setNameDialog('rename-encounter') }}>{t('Renomear encontro', 'Rename encounter')}</button>
          <button type="button" className="gm-button" onClick={() => {
            editEncounter((current) => ({ ...current, prepared: encounterSnapshot(current) }), true)
            encounterMenu.current?.removeAttribute('open'); setNotice(t('Preparação salva.', 'Preparation saved.'))
          }}>{t('Salvar preparação', 'Save preparation')}</button>
          {encounter.prepared && <button type="button" className="gm-button" onClick={() => {
            encounterMenu.current?.removeAttribute('open'); setConfirmEncounter('restore')
          }}>{t('Restaurar preparação', 'Restore preparation')}</button>}
          <button type="button" className="gm-button" disabled={!canCreateEncounter}
            onClick={() => duplicate(false)}>{t('Duplicar estado atual', 'Duplicate current state')}</button>
          {encounter.prepared && <button type="button" className="gm-button" disabled={!canCreateEncounter}
            onClick={() => duplicate(true)}>{t('Duplicar preparação', 'Duplicate preparation')}</button>}
          <button type="button" className="gm-button" onClick={() => {
            encounterMenu.current?.removeAttribute('open'); setConfirmEncounter('delete')
          }}>{t('Excluir encontro', 'Delete encounter')}</button>
        </div></details>
      </div>
      <div className="gm-round-controls">
        {!compact && trackTurn}
        <GmTime time={session.time} units={compact ? ['scene', 'shift'] : undefined} adjust={adjustTime} />
      </div>
    </div>
    </div>
    {view && notice && <Toast onDismiss={() => setNotice('')}>{notice}</Toast>}
    {view === 'gm' && cloud && <Toast role="status" severity={syncSeverity ?? (pendingSync ? 'info' : 'success')}
      action={syncAction}>{syncMessage}</Toast>}
    <GmEncounterPanels shareCast={shareCast} board={boardView} round={session.time.round} nextRound={() => adjustTime('round', 1)} key={encounterScope} encounter={encounter} heroes={table.heroes} edit={editEncounter} saveUnderlay={saveUnderlay} atmosphereCue={presentation.cue}
        emptyAction={!tableToolsOpen && generateButton}
        sessionXp={{ answers: session.xpAnswers,
          change: (id, criterion, checked) => editSession((item) => setGmSessionXpAnswer(item, id, criterion, checked)) }}
        stopFocus={(owner,spell)=>edit(current=>endSpellFocus(current,session.id,encounter,owner,spell),encounterScope,t('Encerrar concentração','End concentration'))}
        commitTrip={({token,point,zone,consent})=>{
          const actor=encounter.tokens.find(item=>item.id===token)
          if(!actor || latestTable.current!==table)return false
          const moved=zone ? actor : gmBlink(encounter,actor,table.heroes,point)
          const committed=zone ? crossPortal(table,session.id,encounter,zone,token,point,consent) : moved===actor ? table :
            patchGmEncounter(table,session.id,encounter.id,current=>({...current,tokens:current.tokens.map(item=>item===actor?moved:item)}))
          if(committed===table)return false
          pendingImpact.current={committed,effects:[{attacker:actor.id,targets:[actor.id],visual:zone?'portal':'blink',
            method:'touch',mode:'effect',damageType:'magic',result:'contact'}]}
          edit(current=>current===table?committed:current,encounterScope,zone?'Portal':t('Teletransporte','Blink'))
          return true
        }}
        reportBenefit={report => {
          const plan = 'activation' in report ? planActivation(table,encounter,report) : planClassReport(table,encounter,report)
          if (!plan || latestTable.current !== table) return false
          if (!cloud && !preserveInvalid) {
            try { writeGmTable(plan.next); persistedTable.current=plan.next }
            catch { setSaved(false); return false }
          }
          pendingImpact.current = {committed:plan.next,effects:plan.effects}
          edit(current => current === table ? plan.next : current,encounterScope,plan.name)
          return true
        }}
        reportFeature={(change, label, owner, enemyId, feature) => {
          const committed = patchGmEncounter(table,session.id,encounter.id,change)
          if (committed === table || latestTable.current !== table) return
          const source = encounter.tokens.find(token => token.heroId === owner)
          const target = enemyId && encounter.tokens.find(token => token.enemyId === enemyId)
          if (source && target) pendingImpact.current = {committed,effects:[{
            attacker:source.id,targets:[target.id],damageType:'magic',result:'contact',cues:[feature]
          }]}
          edit(current => current === table ? committed : current,encounterScope,label)
        }}
        canUseForce={(hero) => gmCanUseForceOfNature(hero, session)}
        changeDruidForm={(hero, choice, force) => {
          const apply = (current: GmTable) => gmApplyDruidForm(current, session.id, encounter.id, hero.id, choice, force)
          const committed = apply(table)
          if (committed === table || latestTable.current !== table) return false
          const source = encounter.tokens.find(token => token.heroId === hero.id)
          if (source) pendingImpact.current = {committed,effects:[{attacker:source.id,targets:[source.id],result:'contact',damageType:'magic',cues:['feral-shift']}]}
          edit(current => current === table ? committed : current, encounterScope, force ? t('Força da natureza', 'Force of Nature') : t('Metamorfose', 'Polymorph'))
          return true
        }}
        showTurn={presentation.showTurn} sceneId={presentation.sceneId} audience={presentation.scene} playEffect={presentation.settings.combatEffects?presentation.send:undefined} triggerGlyph={triggerGlyph}
        stowAndFly={(heroId, tokenId, mode) => edit(current => patchGmEncounter({
          ...current, heroes: current.heroes.map(hero => hero.id === heroId ? stowForFlight(hero) : hero),
        }, session.id, encounter.id, board => ({
          ...board, tokens: board.tokens.map(marker => marker.id === tokenId && marker.heroId === heroId
            ? { ...marker, movementMode: mode } : marker),
        })), encounterScope, t('Guardar equipamentos e voar', 'Stow equipment and fly'))}
        reportGrapple={change => edit(current => changeGrapple(current, session.id, encounter.id, change), encounterScope, t('Agarrar', 'Grapple'))}
        confirmResolution={confirmStrike} commitOffense={(strike,cue) => {
          const plan = planStrike(table, session.id, encounter, strike)
          if (!plan || latestTable.current!==table) return false
          const hero = strike.actor.type === 'hero' ? table.heroes.find(h => h.id === strike.actor.id) : undefined
          if (hero && plan.effects.length) Object.assign(plan.effects[0], gestureCue(strike.action, hero.combat))
          const delivery=strike.delivery
          if(strike.action.kind==='cast'&&(delivery==='touch'||delivery==='remote'))for(const e of plan.effects)e.delivery=delivery
          const draft = strike.actor.type==='creature' && encounter.enemies.find(e=>e.id===strike.actor.id)?.pendingResolution
          const single = strike.targets.length===1 ? strike.targets[0] : undefined
          const committed = draft && draft.combo ? advanceAttack(plan.next,session.id,encounter.id,strike.actor.id,
            {...draft,target:single && {type:single.type,id:single.id,name:single.name}},false,true) : plan.next
          if (strike.action.id.startsWith('spell-') && !cloud && !preserveInvalid) {
            // Keep the aim editable if local storage rejects the result.
            try { writeGmTable(committed); persistedTable.current=committed }
            catch { setSaved(false); return false }
          }
          pendingImpact.current = { committed, effects: confirmedRecipients(stageArea(plan.effects,cue ?? recipientCone(encounter,presentation.scene,strike.action.range,plan.effects[0]),strike.parts[0]?.type),table,committed,session.id,encounter) }
          if (plan.defenses.length) setNotice(plan.defenses.map(({name,result})=>name+' · '+(
            result==='weak'?t('Fraqueza','Weakness'):result==='immune'?t('Imunidade','Immunity'):
            result==='absorb'?t('Absorção','Absorption'):t('Resistência','Resistance'))).join(' / '))
          shareCast(undefined)
          edit(current=>current===table ? committed : current, encounterScope, t('Resolução de Ação', 'Action resolution'))
          return true
        }}
        onViewChange={presentation.reportView} onCameraChange={presentation.reportCamera} shareActionArea={shareActionArea} shareMapPreview={shareMapPreview}
        listShared={cloud?.sharedHeroes} account={account} onMoveHero={moveHero} onHeroTokenChange={changeHeroToken}
        renderHeroSheet={renderHeroSheet}
        mapLibrary={table.mapLibrary} mapAssetInUse={(id) => gmMapAssetInUse(table, id)} renameMapAsset={renameMapAsset} deleteMapAsset={deleteMapAsset}
        saveHero={saveHero} changeHero={changeHero} deleteHero={deleteHero} onMorale={openMorale}
        sessionTools={<>
        <GmTabs id="gm-session-tools" label={t('Área da sessão', 'Session view')} value={sessionTool} onChange={setSessionTool}
          tabs={[['clocks', t('Relógios', 'Clocks')], ['counters', t('Contadores', 'Counters')], ['notes', t('Notas', 'Notes')],
            ...(view === 'gm' && account ? [['rolls', t('Rolagens', 'Rolls')] as const] : []),
            ['reference', t('Consulta', 'Reference')]]} />
        <div id="gm-session-tools-panel" role="tabpanel" aria-labelledby={`gm-session-tools-tab-${sessionTool}`} className="gm-session-tool-body">
        {sessionTool === 'clocks' &&
        <GmClocks clocks={session.clocks} general={table.clocks} encounter={encounter.clocks ?? []} edit={(apply, scope, label) => {
          if (scope === 'general') edit((table) => ({ ...table, clocks: apply(table.clocks) }), 'global', label)
          else if (scope === 'encounter') editEncounter((item) => ({ ...item, clocks: apply(item.clocks ?? []) }), true, label)
          else editSession((current) => ({ ...current, clocks: apply(current.clocks) }), true, label)
        }} />}
        {sessionTool === 'counters' && <section className="gm-panel" aria-labelledby="gm-counters-heading">
          <div className="gm-panel-heading"><h2 id="gm-counters-heading">{t('Contadores', 'Counters')}</h2></div>
          <GmCounters counters={session.counters ?? []} title={t('Sessão', 'Session')} compact onChange={(apply) =>
            editSession((current) => ({ ...current, counters: apply(current.counters ?? []) }), true, t('Contador da sessão', 'Session counter'))} />
          <GmCounters counters={encounter.counters ?? []} title={t('Encontro', 'Encounter')} compact onChange={(apply) =>
            editEncounter((current) => ({ ...current, counters: apply(current.counters ?? []) }), true, t('Contador do encontro', 'Encounter counter'))} />
        </section>}
        {sessionTool === 'rolls' && view === 'gm' && account && <GmDiceRolls key={account} account={account} campaignId={cloud?.id} />}
        {sessionTool === 'notes' && <section className="gm-panel" aria-labelledby="gm-notes-heading">
          <details className="gm-notes" open><summary><h2 id="gm-notes-heading">{t('Notas', 'Notes')}</h2></summary>
            <div className="gm-notes-scopes" role="group" aria-label={t('Escopo das notas', 'Notes scope')}>
              {([['general', t('Gerais', 'General')], ['session', t('Sessão', 'Session')], ['encounter', t('Encontro', 'Encounter')]] as const).map(([scope, label]) =>
                <button key={scope} type="button" className="gm-button" aria-pressed={notesScope === scope} onClick={() => {
                  setNotesScope(scope); setNoteMatch('')
                }}>{label}</button>)}
            </div>
            <div className="gm-notes-tools">
              <form className="gm-notes-search" onSubmit={(event) => { event.preventDefault(); searchNotes() }}>
                <input type="search" value={notesQuery} aria-label={t('Buscar nestas notas', 'Search these notes')}
                  placeholder={t('Buscar notas', 'Search notes')} onChange={(event) => { setNotesQuery(event.currentTarget.value); setNoteMatch('') }} />
                <button type="submit" className="gm-button gm-header-icon" disabled={!notesQuery.trim()} aria-label={t('Buscar próximo trecho', 'Find next match')}>
                  <Search size={14} aria-hidden="true" /></button>
              </form>
              <HelperText text={notesExpanded ? t('Reduzir notas', 'Shrink notes') : t('Expandir notas', 'Expand notes')}>
                <button type="button" className="gm-button gm-header-icon" aria-label={t('Expandir notas', 'Expand notes')}
                  aria-pressed={notesExpanded} onClick={() => setNotesExpanded(!notesExpanded)}>
                  {notesExpanded ? <Minimize2 size={14} aria-hidden="true" /> : <Maximize2 size={14} aria-hidden="true" />}
                </button>
              </HelperText>
            </div>
            {noteMatch && <p className="quiet" role="status">{noteMatch}</p>}
            <label className="field"><span className="sr-only">{notesScope === 'session' ? t('Anotações da sessão', 'Session notes')
              : notesScope === 'encounter' ? t('Anotações do encontro', 'Encounter notes') : t('Anotações gerais', 'General notes')}</span>
              <textarea ref={noteText} rows={notesExpanded ? 12 : 5} maxLength={gmLimits.notes} value={notesScope === 'session' ? session.notes : notesScope === 'encounter' ? encounter.notes : table.notes} onChange={(event) => {
                const notes = event.currentTarget.value
                if (notesScope === 'session') editSession((current) => ({ ...current, notes }))
                else if (notesScope === 'encounter') editEncounter((current) => ({ ...current, notes }))
                else edit((current) => ({ ...current, notes }))
              }} />
            </label>
            <small className="quiet">{cloud ? (table === persistedTable.current ? t('Salvo na nuvem', 'Saved to the cloud') : t('Alterações locais', 'Local changes'))
              : saved && !preserveInvalid ? t('Salvo neste navegador', 'Saved in this browser') : t('Salvamento indisponível', 'Saving unavailable')}</small>
          </details>
        </section>}
        {sessionTool === 'reference' && <section className="gm-panel" aria-labelledby="gm-quick-heading">
          <div className="gm-panel-heading"><h2 id="gm-quick-heading"><BookOpen size={18} aria-hidden="true" />{t('Consulta rápida', 'Quick reference')}</h2></div>
          <div className="gm-quick">
            {favoriteIds.map((id) => {
              const entry = gmEncounterCreatureById.get(id)
              const title = entry ? displayName(language, entry) : [...gmRules, ...gmRuleTables].find((item) => item.id === id)?.title[language === 'en' ? 1 : 0]
              return title && <button className="text-button" type="button" key={`favorite:${id}`} onClick={() => openLookup('', id)}>
                <span><Star size={13} aria-hidden="true" /> {title}</span><ChevronRight size={14} aria-hidden="true" /></button>
            })}
            {[[t('Reações', 'Reactions'), 'reação'], [t('Moral', 'Morale'), 'moral'], [t('Surpresa', 'Surprise'), 'surpresa'],
              [t('Encontros', 'Encounters'), 'encontro'], [t('Exploração', 'Exploration'), 'exploração'], [t('Viagem', 'Travel'), 'viagem'],
              [t('Armadilhas', 'Traps'), 'armadilhas'], [t('Tesouro', 'Treasure'), 'tesouro'], [t('Bestiário', 'Bestiary'), 'bestiário']].map(([label, query]) =>
              <button type="button" className="text-button" key={query} onClick={() => openLookup(query)}>{label}<ChevronRight size={14} aria-hidden="true" /></button>)}
          </div>
        </section>}
        </div>
        </>} />
    {generateEncounter && <GmEncounterGenerator source={encounter} heroes={table.heroes.filter((hero) =>
      !hero.archived && hero.hp !== 0 && (!encounter.heroIds.length || encounter.heroIds.includes(hero.id)))}
      onClose={() => setGenerateEncounter(false)} onCreate={(board) => {
        editSession((current) => {
          if (current.encounters.length >= gmLimits.encounters || current.nextEncounterId >= Number.MAX_SAFE_INTEGER) return current
          const id = current.nextEncounterId
          return { ...current, nextEncounterId: id + 1, activeEncounter: id, encounters: [...current.encounters,
            { ...board, id, prepared: encounterSnapshot(board) }] }
        }, true, t('Geração de encontro', 'Encounter generation'))
        setGenerateEncounter(false)
      }} />}
    {confirmEncounter && <PlayDialog critical={confirmEncounter !== 'restore'} title={confirmEncounter === 'restore' ? t('Restaurar a preparação?', 'Restore preparation?') : t('Excluir o encontro?', 'Delete encounter?')}
      className="gm-refined-dialog"
      open onClose={() => setConfirmEncounter(undefined)} footer={<button className="button" type="button" onClick={() => {
        if (confirmEncounter === 'restore') editEncounter((current) => current.prepared ? restoreEncounterSnapshot(current, current.prepared) : current,
          true, t('Restauração de preparação', 'Preparation restoration'))
        else editSession((session) => {
          const remaining = session.encounters.filter(({ id }) => id !== encounter.id)
          if (!remaining.length && session.nextEncounterId >= Number.MAX_SAFE_INTEGER) return session
          const encounters = remaining.length ? remaining : [newEncounter(session.nextEncounterId)]
          return { ...session, encounters, nextEncounterId: session.nextEncounterId + Number(!remaining.length), activeEncounter: encounters[0].id }
        }, true, t('Exclusão de encontro', 'Encounter deletion'))
        setConfirmEncounter(undefined)
      }}>{confirmEncounter === 'restore' ? t('Restaurar', 'Restore') : t('Excluir', 'Delete')}</button>}>
      <p>{confirmEncounter === 'restore' ? t('Recupere os inimigos, marcadores e grade da preparação salva.', 'Recover the enemies, markers and grid from the saved preparation.')
        : t('Retire este encontro da sessão.', 'Remove this encounter from the session.')}</p>
    </PlayDialog>}
    {lookup && <PlayDialog title={t('Consulta da mesa', 'Table reference')} className="gm-refined-dialog" open wide onClose={() => setLookup(false)}>
      <GmLookup addCreature={addCreature} initialQuery={lookupQuery} initialEntry={lookupEntry}
        favorites={{ ids: favoriteIds, limit: gmLimits.favorites, toggle: toggleFavorite }} />
    </PlayDialog>}
    {shortcutsOpen && <PlayDialog title={t('Atalhos de teclado', 'Keyboard shortcuts')} className="gm-refined-dialog" open onClose={() => setShortcutsOpen(false)}>
      <dl className="gm-shortcuts">
        <div><dt><kbd>/</kbd></dt><dd>{t('Abrir busca', 'Open search')}</dd></div>
        <div><dt><kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>Z</kbd></dt><dd>{t('Desfazer', 'Undo')}</dd></div>
        <div><dt><kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd></dt><dd>{t('Refazer', 'Redo')}</dd></div>
        <div><dt><kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd></dt><dd>{t('Mover marcador ou ferramenta na grade', 'Move a marker or tool on the grid')}</dd></div>
        <div><dt><kbd>Esc</kbd></dt><dd>{t('Cancelar a operação ou fechar um painel', 'Cancel the Action or close a panel')}</dd></div>
      </dl>
    </PlayDialog>}
    {nameDialog && <PlayDialog title={{
      session: t('Nova sessão', 'New session'), 'rename-session': t('Renomear sessão', 'Rename session'),
      encounter: t('Novo encontro', 'New encounter'), 'rename-encounter': t('Renomear encontro', 'Rename encounter'),
    }[nameDialog]} className="gm-refined-dialog" open onClose={() => setNameDialog(undefined)}
      footer={<button className="button" type="submit" form={formId}>{t('Salvar', 'Save')}</button>}>
      <form className="gm-form" id={formId} onSubmit={submitName}>
        <label className="field">{t('Nome', 'Name')}<input name="name" required maxLength={gmLimits.name}
          defaultValue={nameDialog === 'rename-session' ? session.name : nameDialog === 'rename-encounter' ? encounter.name : ''} /></label>
      </form>
    </PlayDialog>}
    {backupOpen && <PlayDialog title={t('Importar mesa', 'Import table')} className="gm-refined-dialog" open onClose={() => { if (!backupSaving) closeBackup() }}
      footer={<button className="button" type="button" disabled={!backup || backupSaving} onClick={() => { void importBackup() }}>
        {backupSaving ? t('Salvando…', 'Saving…') : t('Substituir mesa', 'Replace table')}</button>}>
      <div className="gm-form">
        <input ref={fileInput} hidden type="file" accept=".json,application/json" aria-label={t('Arquivo JSON da mesa', 'Table JSON file')}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            void selectBackup(file)
          }} />
        <button type="button" className="gm-button" disabled={backupSaving} onClick={() => fileInput.current?.click()}>{t('Escolher arquivo JSON', 'Choose JSON file')}</button>
        {backupReading && <p className="quiet" role="status">{t('Verificando o backup…', 'Checking the backup…')}</p>}
        {backupError && <Toast severity="error" onDismiss={() => setBackupError(undefined)}>{backupError === 'invalid'
          ? t('O arquivo não é um backup válido da mesa.', 'The file is not a valid table backup.')
          : backupError === 'map-limit'
            ? t('O backup excede o limite de mapas da campanha na nuvem. Você pode restaurá-lo na mesa local.',
              'The backup exceeds the cloud campaign map limit. You can restore it at the local table.')
          : t('O navegador não conseguiu salvar o backup. Verifique o espaço disponível e tente de novo.',
            'The browser could not save the backup. Check available storage and try again.')}</Toast>}
        {backup && <div role="status">
          <strong>{t('Backup válido', 'Valid backup')}</strong>
          <p>{t(`${backup.table.sessions.length} sessões · ${backup.table.sessions.reduce((total, item) => total + item.encounters.length, 0)} encontros · ${backup.table.heroes.length} protagonistas`,
            `${backup.table.sessions.length} sessions · ${backup.table.sessions.reduce((total, item) => total + item.encounters.length, 0)} encounters · ${backup.table.heroes.length} heroes`)}</p>
          <p>{t('Confirme para substituir a mesa atual.', 'Confirm to replace the current table.')}</p>
        </div>}
      </div>
    </PlayDialog>}
  </main></>
}

function GmTime({ time, adjust, units = gmRounds }: { time: ReturnType<typeof currentGmEncounter>['time'];
  units?: readonly (typeof gmRounds[number])[]; adjust: (unit: typeof gmRounds[number], delta: number) => void }) {
  const t = useT()
  const labels = { round: t('Rodada', 'Round'), scene: t('Cena', 'Scene'), shift: t('Jornada', 'Shift') }
  return <div className="gm-time" aria-label={t('Contadores manuais', 'Manual counters')}>
    {units.map((unit) => {
      return <div key={unit} role="group" aria-label={labels[unit]}>
        <strong>{labels[unit]}</strong>
        <div><button className="gm-button" type="button" disabled={time[unit] === 0} onClick={() => adjust(unit, -1)}
          aria-label={t(`Diminuir ${labels[unit]}`, `Decrease ${labels[unit]}`)}><Minus size={13} aria-hidden="true" /></button>
          <output>{time[unit]}</output>
          <button className="gm-button" type="button" disabled={time[unit] >= gmLimits.number} onClick={() => adjust(unit, 1)}
            aria-label={t(`Aumentar ${labels[unit]}`, `Increase ${labels[unit]}`)}><Plus size={13} aria-hidden="true" /></button>
        </div>
      </div>
    })}
  </div>
}

function GmEncounterPanels({ shareCast, board, stowAndFly, reportGrapple, round, nextRound, encounter, emptyAction, heroes, edit, sessionXp, saveUnderlay, mapLibrary, mapAssetInUse, renameMapAsset, deleteMapAsset,
  saveHero, changeHero, deleteHero, onMoveHero, onHeroTokenChange, onMorale, sessionTools, onCameraChange, onViewChange, shareActionArea, shareMapPreview,
  listShared, account, audience, showTurn, playEffect, triggerGlyph, sceneId, confirmResolution, commitOffense, commitTrip, reportFeature, reportBenefit, stopFocus, renderHeroSheet, canUseForce, changeDruidForm, atmosphereCue }: {
  commitTrip:CommitTrip
  stopFocus:(owner:number,spell:string)=>void
  reportBenefit: (report:ClassReport | ActivationReport) => boolean
  reportFeature: (change:Parameters<EncounterEdit>[0],label:string,owner:number,enemyId:number | undefined,feature:'hex'|'hunters-mark') => void
  sceneId: string
  shareCast:(preview?:CastPlacement)=>void
  board:ReturnType<typeof currentGmEncounter>
  round: number; nextRound: () => void
  emptyAction: ReactNode
  encounter: ReturnType<typeof currentGmEncounter>; heroes: GmHero[]; edit: EncounterEdit
  sessionXp: GmRosterXp
  saveUnderlay: SaveUnderlay
  mapLibrary?: GmMapAsset[]; mapAssetInUse: (id: string) => boolean; renameMapAsset: (id: string, name: string) => void; deleteMapAsset: (id: string) => Promise<boolean>
  saveHero: (draft: Omit<GmHero, 'id'>, id?: number) => void; changeHero: (id: number, patch: (hero: GmHero) => GmHero, label: string) => void
  deleteHero: (id: number) => void; onMorale: () => void
  showTurn: (id?: number) => void
  audience?:import('@vagabond/domain/gm-presentation').GmPublicScene
  playEffect?:(effect:StagedEffect)=>void
  atmosphereCue: (kind: import('@vagabond/domain/gm-atmosphere').SceneCue) => void
  triggerGlyph:(id:number)=>void
  commitOffense: (strike: Strike,cue?:Cue) => boolean
  stowAndFly: (heroId: number, tokenId: number, mode: NonNullable<GmToken['movementMode']>) => void
  reportGrapple: (change: GrappleChange) => void
  confirmResolution: (enemy: number, draft: GmResolutionDraft, action: GmTacticalAction, cue?:Cue) => void
  onMoveHero: (id: number, neighborId: number) => void; sessionTools: ReactNode; listShared?: CampaignConnection['sharedHeroes']; onCameraChange?: (camera: GmPresentationCamera) => void
  onViewChange?: (view: GmVisualView) => void
  shareActionArea: (cells?: readonly GmPoint[]) => void
  shareMapPreview: (area?: GmAreaGeometry) => void
  account?: string
  renderHeroSheet?: (hero: HeroRecord) => ReactNode
  canUseForce: (hero: GmHero) => boolean
  changeDruidForm: (hero: GmHero, choice?: GmDruidChoice, force?: boolean) => boolean
  onHeroTokenChange: (id: number, appearance: Pick<GmToken, 'color' | 'symbol'>, apply: Parameters<EncounterEdit>[0]) => void
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const [selected, setSelected] = useState<GmLink | { type: 'marker'; id: number }>()
  const [freeMode,setFreeMode] = useState(() => {
    try { return localStorage.getItem('gm-free-mode') === 'true' } catch { return false }
  })
  const toggleFree = () => {
    setFreeMode(!freeMode)
    try { localStorage.setItem('gm-free-mode', String(!freeMode)) } catch { /* Session only */ }
  }
  const [rangeHidden, setRangeHidden] = useState<string>()
  const [showMovement, setShowMovement] = useState(true)
  const [measurement, setMeasurement] = useState<{ token: number; point?: GmPoint }>()
  const [exceptionsFor,setExceptionsFor] = useState<string>()
  const previousStrike=useRef(new Map<string,{action:string;target?:Strike['targets'][number]}>())
  const [draftStrike, setDraftStrike] = useState<Strike>()
  const [spellList,setSpellList]=useState<string>()
  const [adjusting,setAdjusting]=useState(false)
  const [delivery, setDelivery] = useState<DeliveryId>('remote')
  const [actionChoice, setActionChoice] = useState<{ participant: string; id: string }>()
  const [areaAim, setAreaAim] = useState<{ id: string; point?: GmPoint; aiming: boolean; shared?: boolean }>()
  const [batch,setBatch]=useState<{people:Citizen[];start?:GmPoint}>()
  const [populationNotice,setPopulationNotice]=useState('')
  const [placement, setPlacement] = useState<GmLink>()
  const [inspectorHost, setInspectorHost] = useState<HTMLDivElement | null>(null)
  const [showInspector, setShowInspector] = useState(false)
  const [inspectorView, setInspectorView] = useState<GmInspectorView>('tactical')
  const [picker, setTargeting] = useState<boolean | { witch: number; spell: string }>(false)
  const hazard=useRef<AreaPlayback>(undefined)
  const mapSection = useRef<HTMLDivElement>(null)
  const mapControls = useRef<GmMapHandle>(null)
  const roster = useRef<HTMLDivElement>(null)
  const inspectorTrigger = useRef<HTMLElement>(undefined)
  const resolutionTarget = useRef<SelectionFocus>(null)
  const marker = selected?.type === 'marker' ? selected.id : selected && linkedToken(encounter, selected)?.id
  const selectedToken = encounter.tokens.find(({ id }) => id === marker)
  const selectedHero = selected?.type === 'hero' ? heroes.find(({ id }) => id === selected.id) : undefined
  const selectedCreature = selected?.type === 'creature' ? encounter.enemies.find(({ id }) => id === selected.id) : undefined
  const form = gmHeroForm(encounter, selectedHero?.id)
  const movement = gmParticipantMovement(selectedToken, selectedHero, selectedCreature, form)
  const measuring = measurement !== undefined && measurement.token === marker
  const hex = selectedHero && gmWitch(selectedHero) && encounter.heroIds.includes(selectedHero.id)
    ? hexChoices(selectedHero, encounter, typeof picker === 'object' ? picker.spell : '') : undefined
  const hexAim = hex && typeof picker === 'object' && picker.witch === selectedHero?.id ? picker : undefined
  const targeting = !!hexAim || picker === true
  const tacticalMap = encounter.grid?.mode !== 'hex'
  const assistance = !encounter.tacticalOff
  const pending = placement && (placement.type === 'hero' ? heroes : encounter.enemies).find(({ id }) => id === placement.id)
  const pendingHero = placement?.type === 'hero' ? heroes.find(({ id }) => id === placement.id) : undefined
  const pendingFootprint = placement && gmParticipantFootprint(encounter, placement, pendingHero)
  const savedFootprint = selectedToken?.footprint
  const profileFootprint = savedFootprint && savedFootprint.archetype !== 'custom' && !selectedToken?.size
    ? gmCreatureFootprint(selectedCreature) : undefined
  const profileFamily = gmFootprintFamilies.find((family) => family === profileFootprint?.footprint?.archetype)
  const suggestedFootprint = profileFootprint?.footprint?.count === savedFootprint?.count ? profileFootprint
    : profileFamily && savedFootprint && gmGenerateFootprint(profileFamily, savedFootprint.count, gmLimits.maxGrid)
  const adjustedFootprint = selectedToken && suggestedFootprint &&
    gmOrientFootprint('facing' in suggestedFootprint ? suggestedFootprint : { ...suggestedFootprint, facing: 'north' },
      selectedToken.facing ?? profileFootprint?.facing ?? 'north')
  const footprintCenter = selectedToken && gmFootprintCenter(selectedToken)
  const selectedSize = selectedToken && gmSizes[gmTokenSize(selectedToken, encounter.enemies, heroes)]
  const flankers = selectedToken ? gmFlankers(encounter, selectedToken, heroes) : []
  const findCard = (link: GmLink) => roster.current?.querySelector<HTMLElement>(`[data-participant="${link.type}-${link.id}"]`)
  const inspectorOpen = showInspector && !!(selectedHero || selectedCreature || selectedToken)
  const participant = selected && `${selected.type}-${selected.id}`
  const wielded = selectedToken && wieldedBeing(encounter, heroes, selectedToken.id)?.held
  const shownCreature=selectedCreature && board.enemies.find(e=>e.id===selectedCreature.id)
  const actions = useMemo<GmTacticalAction[]>(() => selectedHero ? [
    ...(wielded ? [bullyAction(selectedHero, wielded)] : []),
    ...gmHeroActions(selectedHero, delivery, form).filter(a => !wielded || !/^(throw|weapon)-/.test(a.id)),
    { id: 'hero-manual', names: ['Ataque informado', 'Reported attack'], kind: 'melee' },
    { id: 'direct', names: ['Aplicar dano', 'Apply damage'], kind: 'other' },
  ] : gmCreatureActions(shownCreature),
    [selectedHero, shownCreature, delivery, form, wielded])
  const exceptions = exceptionsFor !== undefined && participant === exceptionsFor
  const menu = useMemo(()=>shownCreature && assistance
    ? enemyMenu(board,heroes,shownCreature,actions,exceptions) : undefined,
    [board,heroes,shownCreature,actions,assistance,exceptions])
  const heroTargets = (option:GmTacticalAction) => {
    if (!selectedHero) return []
    const roster = gmOffenseTargets(encounter,heroes,{type:'hero',id:selectedHero.id},option)
      .filter(r=>!option.id.startsWith('bully-') || r.token!==wielded)
    if (exceptions || !targetsOpponents(option)) return roster
    const field = option.range && selectedToken && tacticalMap && assistance
      ? gmActionField(board,selectedToken,option.range,undefined,option.kind!=='melee') : undefined
    return attackTargets(selectedToken,option,roster,field)
  }
  const menuActions = useMemo(()=>menu?.available ?? (!selectedHero || !assistance || exceptions ? actions :
    actions.filter(a=>!gmIsAttack(a) || !a.range || heroTargets(a).length>0)),
    [menu,selectedHero,assistance,exceptions,actions,encounter,heroes,wielded,selectedToken,tacticalMap,board])
  const primaryAttack = menuActions.find(a=>a.kind==='melee'||a.kind==='ranged')
  const pendingAction = selectedCreature?.pendingResolution?.action
  const combo = selectedCreature?.pendingResolution?.combo
  const comboSource = combo && actions.find(a=>a.id===combo.source)
  const actionId = pendingAction ?? (actionChoice?.participant === participant ? actionChoice?.id : undefined)
  const baseAction = actions.find(({ id }) => id === actionId)
  const strike = draftStrike && baseAction && draftStrike.actor.type === selected?.type && draftStrike.actor.id === selected.id &&
    draftStrike.action.id === baseAction.id ? draftStrike : undefined
  const setStrike = (next?: Strike) => setDraftStrike(next && prepareEnemyStrike(encounter, heroes, next, strike))
  const steps = strike?.deliverySteps ?? 0
  const widthSteps = strike?.lineWidthSteps ?? 0
  const action = useMemo(() => {
    const range = baseAction?.range
    if (!range?.area || !baseAction?.id.startsWith('spell-') || !(steps || widthSteps)) return baseAction
    const {size} = spellDeliveryDimensions(delivery, steps, 0, 0)
    return { ...baseAction, range: { ...range, size, deliverySteps:steps, widthSteps, feet: range.centered === 'actor' ? size ?? null : range.feet } }
  }, [baseAction, delivery, steps, widthSteps])
  const acting = selectedHero ?? selectedCreature
  const actingConditions = acting ? gmFormConditions(acting.conditions, form) : []
  const actionBlocked = !!action && (acting?.hp === 0 || gmImmobile(actingConditions)
    || actingConditions.includes('berserk') && !gmIsAttack(action) && action.kind !== 'combo' && action.id !== 'manual')
  const range = actionBlocked ? undefined : action?.range
  const rangeKey = action && `${participant}-${action.id}-${delivery}`
  const areaTarget = areaAim?.id === rangeKey ? areaAim : undefined
  const aimPoint = areaTarget?.point
  const mapPicking = !!areaTarget?.aiming || (measuring && !measurement.point)
  const focusMap = () => mapSection.current?.querySelector<HTMLElement>('.gm-map-scroll')?.focus({ preventScroll: true })
  const actionField = useMemo(() => range && selectedToken && tacticalMap && assistance
    ? gmActionField(board, selectedToken, range, aimPoint, action?.kind !== 'melee') : undefined,
  [board, selectedToken, range, aimPoint, tacticalMap, assistance, action?.kind])
  const casting = targeting && !adjusting && !!selectedHero && !!selectedToken && !!strike && !!action?.id.startsWith('spell-') && tacticalMap
  const showRange = !casting && !!actionField && (targeting || !!areaTarget?.aiming || (!measuring && rangeHidden !== rangeKey))
  const guideVisible = assistance && (inspectorOpen || encounter.trackTurns) && !targeting && !showRange && showMovement && tacticalMap
  const movementCells = useMemo(() => guideVisible && selectedToken && selectedToken.kind !== 'object'
    ? gmMovementGuide(encounter, selectedToken, gmParticipantMovement(selectedToken, selectedHero, selectedCreature, form), heroes)
    : undefined, [guideVisible, selectedToken, selectedHero, selectedCreature, form, encounter, heroes])
  const areaCells = assistance && actionField?.hasArea && actionField.cells.length ? actionField.cells : undefined
  // Share the requested shape only. Private walls must never leave holes in the public overlay.
  const sharedCells = useMemo(() => areaTarget?.shared && areaCells && selectedToken && range
    ? gmActionField(encounter, selectedToken, range, aimPoint, false).cells : undefined,
  [areaTarget?.shared, areaCells, selectedToken, range, encounter, aimPoint])
  useEffect(() => {
    shareActionArea(sharedCells)
    return () => shareActionArea()
  }, [shareActionArea, sharedCells])
  const rangeTargets = actionField?.targets ?? []
  const cueForAction = () => areaCells && selectedToken && range ?
    effectField(encounter,audience,selectedToken,range,aimPoint,action?.id==='spell-instant-wall',areaCells) : undefined
  const selectAction = (id: string, quick=false, chosenSteps?:GmTacticalAction[], focus?:NonNullable<GmToken['spellFocus']>[number]) => {
    setSpellList(undefined)
    setAdjusting(false)
    cast.reset()
    const source = actions.find(a=>a.id===id && a.kind==='combo')
    const options = source && menu?.options(source)
    const choices = chosenSteps ?? (options?.length===1 && !options[0].count ? options[0].steps : undefined)
    const steps = choices && declareCombo(choices,actions)
    if (source && menu && !steps) {
      setActionChoice({participant:participant!,id})
      setStrike(undefined)
      setTargeting(false)
      setAreaAim(undefined)
      return
    }
    const sequence = source && steps ? {source:source.id,steps:steps.map(a=>a.id),index:0} : undefined
    if (steps) id=steps[0].id
    hazard.current=undefined
    setRangeHidden(undefined)
    setMeasurement(undefined)
    setActionChoice(participant && id ? { participant, id } : undefined)
    setAreaAim(undefined)
    const option = actions.find((entry) => entry.id === id)
    setTargeting(false)
    if(option?.kind==='cast' && selectedCreature?.profileId?.startsWith('titio-')) {
      setStrike(undefined)
      return
    }
    const last = quick && participant ? previousStrike.current.get(participant)?.target : undefined
    const enhanced = !sequence && (option && (selectedCreature?.profileId==='titio-bengala' && option.names[1]==='Choque' || selectedCreature?.profileId==='zombie-boomer' && option.names[1]==='Boom') || selectedHero || selectedCreature?.kind === 'npc' || option?.kind === 'cast' || /\d+\/Day/i.test(option?.header ?? ''))
    if (option && selected && selected.type !== 'marker' && enhanced) {
      const candidates = selectedHero ? heroTargets(option) : gmResolutionRecipients(encounter, heroes, selected.id)
      const spell = selectedHero && id.startsWith('spell-')
      const method=focus?.aura ? 'aura' : focus ? focus.glyph!==undefined?'glyph':'imbue' : spell?'remote':delivery
      if (spell) setDelivery(method)
      // Only preselect an unambiguous legal weapon target. Keep the map available
      // on desktop, but don't cover the compact inspector with a redundant picker.
      const single = assistance && !exceptions && selectedHero && gmIsAttack(option) && !spell &&
        candidates.length === 1 && candidates[0].token ? candidates[0] : undefined
      const aim = assistance && !(single && window.matchMedia(gmCompactQuery).matches) &&
        (spell && selectedToken && tacticalMap || candidates.some(r => r.token))
      const target = single ?? (!aim && last && !spell ? gmMatchingRecipient(candidates,last) : undefined)
      if (aim) {
        setTargeting(true)
        requestAnimationFrame(focusMap)
      }
      setStrike({ ...startStrike(selected,option,method,selectedHero), manual:id==='direct',
        ...(focus && {releaseFocus:true,mode:focus.mode}),
        ...(focus?.aura && {deliverySteps:focus.aura.deliverySteps,damageSteps:focus.aura.damageSteps,effectSteps:focus.aura.effectSteps}),
        targets:target && target.type!=='marker' && target.participant?.hp!==0
          ? [{type:target.type,id:target.id,name:target.name}] : [] })
    } else setStrike(undefined)
    if (!selectedCreature || enhanced || pendingAction) return
    if (!option) return
    const opponents = menu && (targetsOpponents(option) || sequence) ? menu.targets(option,source) : undefined
    const draft = opponents
      ? prepareAttack(selectedCreature,option,opponents,opponents.some(r => r.token) ? undefined : selectedCreature.lastResolution?.target,sequence)
      : newGmResolution(option,crypto.randomUUID())
    const aim = assistance && !option.range?.self && !(draft.target && window.matchMedia(gmCompactQuery).matches) &&
      (opponents ?? gmResolutionRecipients(encounter, heroes, selectedCreature.id)).some(r => r.token)
    edit((current) => patchGmEnemy(current, selectedCreature.id, (enemy) =>
      enemy.pendingResolution ? enemy : { ...enemy, pendingResolution: draft }))
    setTargeting(aim)
    requestAnimationFrame(aim ? focusMap : () => resolutionTarget.current?.focus({ preventScroll: true }))
  }
  const nameOf = (token: GmToken) => heroes.find(({ id }) => id === token.heroId)?.name
    ?? encounter.enemies.find(({ id }) => id === token.enemyId)?.name ?? token.name
  const oppositionTargets = gmOppositionTargets(encounter, heroes)
  const closeInspector = () => {
    setShowInspector(false)
    setTargeting(false)
    setMeasurement(undefined)
    setAreaAim(undefined)
    if (inspectorTrigger.current?.isConnected && inspectorTrigger.current.getClientRects().length) inspectorTrigger.current.focus({ preventScroll: true })
    else if (selected && selected.type !== 'marker') findCard(selected)?.querySelector<HTMLButtonElement>('.gm-enemy-title')?.focus({ preventScroll: true })
  }
  const rememberInspectorTrigger = useCallback(() => { if (document.activeElement instanceof HTMLElement) inspectorTrigger.current = document.activeElement }, [])
  const chooseFromMap = (link: GmLink) => {
    rememberInspectorTrigger()
    setMeasurement(undefined)
    if (selected?.type !== link.type || selected.id !== link.id) {
      setExceptionsFor(undefined)
      setInspectorView('tactical')
      setAreaAim(undefined)
    }
    setSelected(link)
    setShowInspector(true)
  }
  const inspectMarker = (token: GmToken) => {
    if (token.heroId !== undefined) chooseFromMap({ type: 'hero', id: token.heroId })
    else if (token.enemyId !== undefined) chooseFromMap({ type: 'creature', id: token.enemyId })
    else {
      rememberInspectorTrigger()
      setMeasurement(undefined)
      setSelected({ type: 'marker', id: token.id })
      setShowInspector(token.kind !== 'object' || token.speeds !== undefined)
    }
  }
  const selectCreature = useCallback((id?: number, fromRoster = false) => {
    if (id !== undefined) rememberInspectorTrigger()
    const changed = selected?.type !== 'creature' || selected.id !== id
    if (changed || fromRoster) setInspectorView('tactical')
    if (changed) { setExceptionsFor(undefined); setAreaAim(undefined); setTargeting(false) }
    setSelected(id === undefined ? undefined : { type: 'creature', id }); setShowInspector(id !== undefined); setPlacement(undefined)
  }, [rememberInspectorTrigger, selected])
  const place = (link: GmLink) => {
    setBatch(undefined)
    const alreadyPlaced = linkedToken(encounter, link)
    setSelected(link)
    setTargeting(false)
    if (!alreadyPlaced) {
      setMeasurement(undefined)
      setAreaAim(undefined)
    }
    setPlacement(alreadyPlaced ? undefined : link)
    requestAnimationFrame(() => {
      if (window.matchMedia(gmCompactQuery).matches) {
        setShowInspector(false)
      }
    })
  }
  const toggleActed = useCallback((group: 'heroIds' | 'enemyIds', id: number) =>
    edit((current) => toggleGmActed(current, group, id), true, t('Ação realizada', 'Action taken')), [edit, t])
  const toggleEnemyActed = useCallback((id: number) => toggleActed('enemyIds', id), [toggleActed])
  const markEnemyActed = (id: number) => edit((current) => {
    if (!current.enemies.some((enemy) => enemy.id === id) || current.acted?.enemyIds.includes(id)) return current
    return toggleGmActed(current, 'enemyIds', id)
  }, true, t('Ação realizada', 'Action taken'))
  const pendingEnemies = encounter.enemies.filter((enemy) => enemy.kind !== 'npc' && enemy.hp > 0 && !gmImmobile(enemy.conditions)
    && !encounter.acted?.enemyIds.includes(enemy.id)).length
  const availableRecipients = strike ? gmOffenseTargets(encounter, heroes, strike.actor, strike.action)
    .filter(r => !strike.action.id.startsWith('bully-') || (r.token !== selectedToken && r.token !== wielded)) : selectedCreature ? gmResolutionRecipients(encounter, heroes, selectedCreature.id) : []
  const allowed = selectedCreature && action ? availableRecipients.filter(target=>winterTargetAllowed(encounter,selectedCreature,action,target)) : availableRecipients
  const filterAttack = action && (targetsOpponents(action) || combo)
  const legal = filterAttack ? attackTargets(selectedToken,action,allowed,actionField,comboSource) : allowed
  const recipients = exceptions ? allowed : legal
  const staleTargets = !!strike && strike.targets.some(target=>!gmMatchingRecipient(recipients,target)) && !!filterAttack
  const canOverride = menuActions.length < actions.length || filterAttack && legal.length < allowed.length
  const currentTarget = strike ? strike.targets[0] : selectedCreature?.pendingResolution?.target
  const resolvedTargetToken = recipients.find(({ id, type }) => currentTarget?.id === id && currentTarget.type === type)?.token
  const targetMarker = resolvedTargetToken?.id
  const chooseTarget = (target?: GmResolutionRecipient) => {
    if (strike && target && target.type !== 'marker') {
      const { id, name, type } = target
      const rest = strike.targets.filter(t => t.id !== id || t.type !== type)
      // Clicking an already selected weapon target confirms that selection.
      if (!(strike.actor.type==='hero' && gmIsAttack(strike.action) && rest.length<strike.targets.length))
        setStrike({ ...strike, exceptionTarget:undefined, targets: rest.length === strike.targets.length ? [...(strike.action.id.startsWith('bully-') ? [] : rest), {id,name,type}] : rest })
      setTargeting(false)
      setShowInspector(true)
      return
    }
    if (!selectedCreature) return
    if (target?.type === 'creature' && action) {
      setStrike({...startStrike({type:'creature',id:selectedCreature.id},action,delivery),
        targets:[{type:'creature',id:target.id,name:target.name}]})
      setTargeting(false)
      setShowInspector(true)
      return
    }
    const draft = selectedCreature.pendingResolution
    if (!draft || !action) return
    if (draft.target?.id === target?.id && draft.target?.type === target?.type) {
      setTargeting(false)
      setShowInspector(true)
      return
    }
    const next = { ...newGmResolution(action, draft.key), combo:draft.combo, target: target && { id: target.id, name: target.name, type: target.type } }
    const pendingResolution = target ? prepareGmEnemyDamage(next, action, selectedCreature, target) : next
    edit((current) => patchGmEnemy(current, selectedCreature.id, (enemy) =>
      enemy.pendingResolution?.key === draft.key ? { ...enemy, pendingResolution } : enemy))
    setTargeting(false)
    if (targeting) {
      setShowInspector(true)
      if (window.matchMedia(gmCompactQuery).matches) requestAnimationFrame(() => resolutionTarget.current?.focus({ preventScroll: true }))
    }
  }
  const recommendation = selectedCreature && selectedCreature.kind !== 'npc' && !action && <div className="gm-action-recommendation">
    <h4>{t('Ação recomendada', 'Recommended Action')}</h4>
    <GmEnemyAdvice encounter={encounter} enemy={selectedCreature} actions={menuActions} targets={oppositionTargets} onConsult={selectAction} />
  </div>
  const markerControls = selectedToken && <GmInspectorGroup title={t('Marcador no mapa', 'Map marker')}>
      <div className="gm-inspector-buttons">
        <button type="button" className="gm-button" onClick={() => mapControls.current?.editSelected()}>{t('Editar marcador', 'Edit marker')}</button>
        {tacticalMap && selectedToken.kind !== 'object' && <>
          <button type="button" className="gm-button" onClick={() => mapControls.current?.rotateSelected(-1)}
            aria-label={t('Girar marcador à esquerda', 'Rotate marker left')}><RotateCcw size={16} aria-hidden="true" /></button>
          <button type="button" className="gm-button" onClick={() => mapControls.current?.rotateSelected(1)}
            aria-label={t('Girar marcador à direita', 'Rotate marker right')}><RotateCw size={16} aria-hidden="true" /></button>
        </>}
      </div>
      {tacticalMap && selectedToken.kind !== 'object' && selectedSize && <div className="gm-tactical-footprint">
        <small>{beastSize(selectedSize[0].toUpperCase() + selectedSize.slice(1), english)} · {selectedToken.footprint
          ? <>{selectedToken.footprint.count} {t('quadrados ocupados', 'occupied squares')} · {selectedToken.width} × {selectedToken.height}</>
          : <>{selectedToken.width ?? 1} × {selectedToken.height ?? 1} {t('quadrados', 'squares')}</>}</small>
        {footprintCenter && ((selectedToken.width ?? 1) > 1 || (selectedToken.height ?? 1) > 1) && <small>
          {t('Centro do movimento', 'Movement center')} · {(footprintCenter.x + 1).toLocaleString(english ? 'en' : 'pt-BR')}
          {' × '}{(footprintCenter.y + 1).toLocaleString(english ? 'en' : 'pt-BR')}
        </small>}
        {adjustedFootprint && adjustedFootprint.width <= encounter.columns && adjustedFootprint.height <= encounter.rows &&
          gmPrintFootprint(selectedToken) !== gmPrintFootprint(adjustedFootprint)
          && <button className="text-button" type="button" onClick={() => edit((current) => ({
            ...current, tokens: current.tokens.map((token) => token.id === selectedToken.id
              ? { ...token, ...adjustedFootprint, footprint: adjustedFootprint.footprint, facing: adjustedFootprint.facing ?? token.facing,
                ...gmCenterAnchor(gmFootprintCenter(token), adjustedFootprint, current) } : token),
          }), true, t('Ocupação do participante', 'Participant footprint'))}>
            {t('Aplicar ocupação sugerida', 'Apply suggested footprint')} · {adjustedFootprint.width} × {adjustedFootprint.height}
          </button>}
      </div>}
      {tacticalMap && <GmTacticalMovement key={`overrides-${participant}`} movement={movement} token={selectedToken}
        edit={edit} visible={showMovement} show={setShowMovement} measure={() => {}} manage />}
  </GmInspectorGroup>
  const tacticalOverview = <>
      {selectedToken && <GmTacticalMovement board={encounter} key={`movement-${participant}`}
        hero={form ? undefined : selectedHero} stow={stowAndFly} wielding={!!wielded}
        movement={movement} token={selectedToken} edit={edit} visible={showMovement} show={setShowMovement} measurement={measuring ? measurement : undefined}
        measure={() => {
          setTargeting(false); setAreaAim(undefined); setMeasurement(!measuring && selectedToken ? { token: selectedToken.id } : undefined)
          if (!measuring && window.matchMedia(gmCompactQuery).matches) focusMap()
        }} />}
      <FlankNote names={flankers.map(nameOf)} protected={selectedHero?.combat?.perks.includes('situational-awareness')}/>
  </>
  const track = encounter.trackTurns
  const allowance = (movement.effective ?? 0) + (selectedToken?.movement?.extra ?? 0)
  const left = Math.max(0, movement.remaining ?? 0)
  const turnBar = <div className="gm-turn-bar" data-active={track || undefined}>
    {!showInspector && !targeting && selectedHero && participant && actions.some(a=>a.id.startsWith('spell-')) &&
      <button className="gm-button" type="button" onClick={()=>{
        setInspectorView('tactical'); setSpellList(participant); setShowInspector(true)
      }}>{t('Conjurar','Cast')}</button>}
    {selectedHero && <GmTurn hero={selectedHero} form={form} speed={movement.effective}
      spent={selectedToken?.movement?.enabled ? selectedToken.movement.spent : undefined}/>}
    {(!inspectorOpen || inspectorView !== 'tactical') &&
      <FlankNote brief names={flankers.map(nameOf)} protected={selectedHero?.combat?.perks.includes('situational-awareness')}/>}
    {track && selectedToken && playEffect && !targeting && !casting &&
      audience?.tokens.some(token => token.id === selectedToken.id && token.kind !== 'object' && !token.remains && !token.noTransition) &&
      <button type="button" className="gm-button" aria-pressed={audience.turn === selectedToken.id}
        onClick={() => showTurn(audience.turn === selectedToken.id ? undefined : selectedToken.id)}>
        {t('Exibir turno', 'Show turn')}
      </button>}
    {track && <button type="button" className="gm-button" disabled={round >= gmLimits.number} onClick={nextRound}
      title={t('Renova o movimento e limpa as ações de todos neste encontro.', 'Refresh movement and clear actions for everyone in this encounter.')}>
      {t('Nova rodada', 'New round')} · {round + 1}</button>}
    {selectedToken && selectedToken.kind !== 'object' && (selectedToken.movement?.enabled ?? track) &&
      <output className="gm-turn-balance" data-empty={movement.remaining !== undefined && left < 5 || undefined}>
        <strong>{nameOf(selectedToken)}</strong>
        {movement.remaining === undefined ? t('Sem velocidade definida', 'Speed unspecified') : <>
          <meter min={0} max={Math.max(1, allowance)} value={left} aria-label={t('Movimento restante', 'Remaining movement')} />
          {t('Restam', 'Left')} {gmFormatMovement(left, english)} / {gmFormatMovement(allowance, english)}
        </>}
      </output>}
    {!casting && actionField && action && range && <div className="gm-shot-key">
      <button type="button" className="gm-button" aria-pressed={showRange} disabled={targeting || !!areaTarget?.aiming}
        onClick={() => { setRangeHidden(showRange ? rangeKey : undefined); setMeasurement(undefined) }}>
        {action.names[english ? 1 : 0]} · {range.feet === null ? t('Distante', 'Far') : formatGridDistance(range.feet, english)}
      </button>
      {showRange && <>
        <span data-shot="range">{t('Em alcance', 'In range')}</span>
        {!!actionField.coverCells.length && <span data-shot="cover">{t('Possível cobertura', 'Possible cover')}</span>}
        {!!actionField.blockedCells.length && <span data-shot="blocked">{t('Bloqueado', 'Blocked')}</span>}
      </>}
    </div>}
  </div>
  // Numeric edits never change map geometry. Picking always sees the latest strike.
  const mapTargets=strike?.targets.map(t=>t.type+t.id).join(',')
  const activePicker=targeting?strike:undefined
  const addCrowd=(people:Citizen[],area?:Area)=>{
    const next=populate(encounter,people,area)
    const n=next.enemies.length-encounter.enemies.length
    if(n)edit(current=>current===encounter?next:populate(current,people,area),true,t('Adicionar NPCs','Add NPCs'))
    setPopulationNotice(n===people.length?'':t(`Adicionados ${n} de ${people.length}. Falta espaço livre.`,`Added ${n} of ${people.length}. Insufficient space.`))
    setBatch(undefined)
    if(n===1)selectCreature(next.enemies.at(-1)?.id)
  }
  const chooseHex = (id: number | null) => {
    if (!selectedHero || !hexAim || (id !== null && !hex?.enemies.some(enemy => enemy.id === id))) return
    reportFeature(current => gmSetHex(current, selectedHero, id, id !== null && hexAim.spell || undefined),
      t('Maldição', 'Hex'),selectedHero.id,id ?? undefined,'hex')
    setTargeting(false)
    setShowInspector(true)
  }
  const mapStrike=useMemo(()=>casting && strike && action ? {...strike,action} : undefined,[casting,strike,action])
  const cast=useMapCast({board:encounter,heroes,hero:selectedHero,caster:selectedToken,strike:mapStrike,
    change:setStrike,deliver:setDelivery,share:shareCast,free:!!freeMode,
    blocked:actionBlocked || !!(encounter.trackTurns && selectedHero && encounter.acted?.heroIds.includes(selectedHero.id)),
    advanced:s=>{
      setAdjusting(true)
      setTargeting(false)
      setShowInspector(true)
      setStrike(s)
      if (rangeKey) setAreaAim({id:rangeKey,point:s.aim,aiming:false})
    },
    commit:(s,draft)=>{
      const published=audience?.cast?.cubes
      const cue=draft.portal && s.aim && s.portalExit ? {
        field:{shape:'cube' as const,origin:s.aim,cells:[s.aim,s.portalExit]},
        audience:s.publicArea?.length===2 ? {shape:'cube' as const,origin:s.aim,cells:s.publicArea} : undefined,
      } : s.releaseFocus && s.delivery==='glyph' && draft.point ? {
        field:{shape:'cube' as const,origin:draft.point,cells:[draft.point]},
        audience:audience?.cast?.area ? {shape:'cube' as const,origin:draft.point,cells:[draft.point]} : undefined,
      } : draft.cells && draft.point ? {
        field:{shape:'cube' as const,origin:draft.point,cells:draft.cells},
        audience:published?.length ? {shape:'cube' as const,origin:published[0],cells:published} : undefined,
      } : draft.area && !draft.delayed && selectedToken && s.action.range ?
        effectField(encounter,audience?.cast?.area ? audience : undefined,selectedToken,s.action.range,draft.point,s.action.id==='spell-instant-wall') : undefined
      if (!commitOffense(s,cue)) return false
      if (participant) previousStrike.current.set(participant,{action:s.action.id})
      stopStrike()
      return true
    }})
  const travel=useSpellTravel(encounter,heroes,!!(targeting || mapPicking || placement || batch || casting),commitTrip)
  const map = useMemo(()=> <div className="gm-map-region" ref={mapSection} data-picking={mapPicking || undefined}>
      {mapPicking && <button className="gm-button gm-map-pick-cancel" type="button" onClick={() => {
        setAreaAim(areaTarget ? { ...areaTarget, aiming: false } : undefined)
        setMeasurement(undefined)
        requestAnimationFrame(() => document.getElementById(gmParticipantInspectorId)?.focus({ preventScroll: true }))
      }}>{t('Cancelar seleção no mapa', 'Cancel map selection')}</button>}
      {travel.buttons}
      {encounter.spellZones?.map(zone=><button key={zone.id} type="button" className="gm-button"
        onClick={()=>zone.kind==='portal' && zone.duration==='focus' ? stopFocus(zone.caster,'portal') :
          edit(board=>({...board,spellZones:board.spellZones?.filter(z=>z.id!==zone.id)}),true,t('Encerrar área','End area'))}>
        {zone.kind==='portal' ? t('Fechar portal','Close portal') : zone.kind==='water' ? t('Secar água','Dry water') : zone.kind==='erupt' ? t('Remover magma','Remove magma')
          : zone.kind==='shade' ? t('Dissipar escuridão','Dispel darkness')
          : zone.kind==='adhere' ? t('Remover limo','Remove slime')
          : zone.kind==='sprout' ? t('Remover plantas','Remove plants')
          : zone.kind==='goop' ? t('Remover lodo','Remove goo') : zone.kind==='fog' ? t('Dispersar névoa','Disperse fog') : t('Dispersar gás','Disperse gas')}
        {' · '+(zone.cells[0].x+1)+','+(zone.cells[0].y+1)}
        {zone.kind==='portal' && ` ↔ ${zone.cells[1].x+1},${zone.cells[1].y+1}`}
        {zone.duration==='hour' ? ' · 1 h' : zone.duration==='focus' ? t(' · Concentração',' · Focus') : ''}
      </button>)}
      <GmMap encounter={board} heroes={heroes} edit={edit} saveUnderlay={saveUnderlay} selected={marker} populationStart={batch?.start}
        placement={batch?(batch.start?t('canto oposto','opposite corner'):t('primeiro canto','first corner')):pending?.name}
        ref={mapControls} freeMode={freeMode} targeting={targeting || !!travel.tools} targetMarker={targetMarker}
        publicTurn={audience?.turn} castPreview={travel.preview ?? cast.preview} onCastPoint={travel.place ?? cast.place}
        targetingTools={travel.tools ?? cast.tools ?? (hexAim && hex && selectedHero ?
          <GmHexPanel hero={selectedHero} choices={hex} spell={hexAim.spell}
            change={spell => setTargeting({...hexAim, spell})} choose={chooseHex} />
          : targeting && action && <>
            <strong>{acting?.name}</strong>
            {selectedHero && action.id.startsWith('spell-')
              ? <select aria-label={t('Feitiço', 'Spell')} value={action.id} onChange={event => selectAction(event.target.value)}>
                {menuActions.filter(a => a.id.startsWith('spell-')).map(a =>
                  <option key={a.id} value={a.id}>{a.names[english ? 1 : 0]}</option>)}
              </select>
              : <span>{action.names[english ? 1 : 0]}</span>}
            <span role="status">{resolvedTargetToken
              ? t('Alvo · ', 'Target · ') + nameOf(resolvedTargetToken)
              : t('Clique no alvo', 'Click a target')}</span>
          </>)}
        targetMarkers={cast.preview ? new Set(cast.preview.marks.map(m=>m.id)) : strike && new Set(recipients.flatMap(({ id, type, token }) =>
          token && strike.targets.some(t => t.id === id && t.type === type) ? [token.id] : []))}
        sizedParticipants placementFootprint={pendingFootprint}
        turnBar={assistance && tacticalMap && turnBar}
        inlineTurn={!track && !!selectedToken && !selectedToken.movement?.enabled}
        emptyAction={emptyAction}
        movementCells={travel.tools ? undefined : movementCells} flankDestination={measuring?measurement.point:undefined}
        rangeCells={travel.cells ?? (showRange ? actionField?.cells : undefined)}
        blockedCells={showRange ? actionField?.blockedCells : undefined}
        coverCells={showRange ? actionField?.coverCells : undefined}
        rangeTargets={casting ? undefined : hexAim && hex ? new Set(hex.tokens.map(token => token.id)) : targeting ? new Set(recipients.flatMap(({ token }) =>
          token && (!actionField || rangeTargets.some(({ id }) => id === token.id)) ? [token.id] : []))
          : showRange && rangeTargets.length ? new Set(rangeTargets.filter(t=>!filterAttack || exceptions || legal.some(r=>r.token?.id===t.id)).map(t=>t.id)) : undefined}
        spellAim={cast.hover ?? (areaTarget?.aiming && selectedToken ? {
          tool:range?.area ?? 'glyph', origin:selectedToken, steps, widthSteps, heightSteps:strike?.lineHeightSteps ?? 0,
          sizeFeet:range?.deliverySteps === undefined ? range?.size : undefined,
        } : undefined)}
        onMeasureDestination={assistance && inspectorOpen && areaTarget?.aiming ? (point) => setAreaAim({ ...areaTarget, point:point ?? areaTarget.point, aiming: false })
          : assistance && inspectorOpen && measuring ? (point) => setMeasurement(point ? { token: measurement.token,
            point: selectedToken ? gmFootprintCenter(gmCenterAnchor(point, selectedToken, encounter), selectedToken) : point } : undefined) : undefined}
        mapLibrary={mapLibrary} mapAssetInUse={mapAssetInUse} renameMapAsset={renameMapAsset} deleteMapAsset={deleteMapAsset}
        sceneId={sceneId} triggerGlyph={id=>{
          const owner=encounter.tokens.find(token=>token.spellFocus?.some(item=>item.glyph===id))
          const focus=owner?.spellFocus?.find(item=>item.glyph===id)
          if (!owner?.heroId || !focus) return triggerGlyph(id)
          if (owner!==selectedToken) {
            setSelected({type:'hero',id:owner.heroId})
            setShowInspector(true)
          } else selectAction('spell-'+focus.spell,false,undefined,focus)
        }} atmosphereCue={atmosphereCue} playArea={playEffect && (request=>{
          const cue=hazardField(encounter,audience,request)
          if(cue)playEffect({attacker:0,targets:[],damageType:request.type,result:'contact',...cue})
        })}
        resolveArea={assistance&&selectedHero&&selected?.type==='hero' ? request=>{
          const cue=hazardField(encounter,audience,request)
          const direct=actions.find(a=>a.id==='direct')
          if(!cue||!direct)return
          const cells=new Set(cue.field.cells.map(p=>p.x+','+p.y))
          const targets=gmOffenseTargets(encounter,heroes,selected).flatMap(({token,type,id,name})=>
            token&&gmFootprintCells(token).some(p=>cells.has(p.x+','+p.y))?[{type,id,name}]:[])
          selectAction('direct')
          chooseFromMap(selected)
          setInspectorView('tactical')
          hazard.current=request
          setDraftStrike({...startStrike(selected,direct,'remote',selectedHero),manual:true,targets,parts:[{type:request.type}]})
        }:undefined}
        onViewChange={onViewChange} onCameraChange={onCameraChange} onAreaPreview={shareMapPreview} onInspect={(token) => {
          if (token) inspectMarker(token)
          else setShowInspector(false)
        }}
        cancelPlacement={() => {setPlacement(undefined);setBatch(undefined)}} onPlace={(x, y) => {
          if(batch){
            if(batch.start)addCrowd(batch.people,{start:batch.start,end:{x,y}})
            else setBatch({...batch,start:{x,y}})
            return
          }
          if (!placement) return
          if (tacticalMap && pendingFootprint && !gmFitFootprint(encounter, { x, y }, pendingFootprint)) return false
          edit((current) => {
            const attending = placement.type === 'hero' && !current.heroIds.includes(placement.id)
              ? { ...current, heroIds: [...current.heroIds, placement.id] } : current
            const placed = gmPlaceSizedParticipant(attending, placement, { x, y }, pendingHero)
            return placed === attending ? current : placed
          }, true, t('Posicionamento no mapa', 'Map placement'))
          setPlacement(undefined)
        }} onHeroAppearance={onHeroTokenChange}
        onSelect={(id) => {
          if(travel.place) {
            const token=encounter.tokens.find(item=>item.id===id)
            if(token)travel.place({x:token.x,y:token.y})
            else travel.cancel()
            return
          }
          if (cast.place) {
            if (id===undefined) stopStrike()
            else {
              const token=encounter.tokens.find(t=>t.id===id)
              if (token) cast.place({x:token.x,y:token.y},id)
            }
            return
          }
          if (targeting) {
            if (id === undefined) {
              setTargeting(false); setShowInspector(true)
              if (window.matchMedia(gmCompactQuery).matches) requestAnimationFrame(() => resolutionTarget.current?.focus({ preventScroll: true }))
            }
            else if (hexAim) {
              const enemy = hex?.tokens.find(token => token.id === id)?.enemyId
              if (enemy !== undefined) chooseHex(enemy)
            } else {
              const target = recipients.find(({ token }) => token?.id === id)
              if (target) chooseTarget(target)
              else if (strike && action?.id.startsWith('spell-')) {
                const object = encounter.tokens.find(t => t.id === id && t.kind === 'object')
                if (object && action.id === 'spell-aqua' && strike.water === 'push' && !object.terrain) {
                  setStrike({...strike, objectId:object.id, targets:[]})
                  setTargeting(false)
                  setShowInspector(true)
                } else {
                  setStrike({...strike,exceptionTarget:id})
                  setTargeting(false)
                  setShowInspector(true)
                }
              }
            }
            return
          }
          const token = encounter.tokens.find((token) => token.id === id)
          if (!token) {
            if (id !== undefined) setSelected({ type: 'marker', id })
            else { setSelected(undefined); setShowInspector(false) }
            return
          }
          inspectMarker(token)
        }} />
    </div>, [travel.buttons,travel.tools,cast.tools,board,heroes,edit,marker,selected,placement,batch,freeMode,exceptions,mapPicking,areaTarget,measurement,targeting,hexAim,targetMarker,mapTargets,activePicker,menuActions,
      assistance,tacticalMap,round,track,actionField,showRange,guideVisible,showMovement,inspectorOpen,inspectorView,mapLibrary,playEffect,audience,shareMapPreview,triggerGlyph,sceneId,
      onViewChange,onCameraChange,t,english,delivery,action?.id,encounter.tokens.length?undefined:emptyAction])
  const actionRange = !casting && actions.length > 0 && <GmTacticalRange board={encounter} key={`range-${participant}`} actions={pendingAction ? actions : menuActions} action={action} actor={tacticalMap ? selectedToken : undefined}
        targets={filterAttack ? rangeTargets.filter(token=>legal.some(r=>r.token?.id===token.id)) : rangeTargets}
        conditions={actingConditions} blocked={actionBlocked} recharging={selectedCreature?.recharges} locked={!!pendingAction} showTest={!currentTarget}
        aimOutOfRange={actionField?.aimOutOfRange} aimBlocked={actionField?.aimBlocked}
        blockedTargets={actionField?.blockedTargets} coverTargets={actionField?.coverTargets}
        areaShared={!!sharedCells} toggleSharedArea={areaCells && rangeKey ? () => setAreaAim({
          id: rangeKey, point: aimPoint, aiming: !!areaTarget?.aiming, shared: !areaTarget?.shared,
        }) : undefined}
        nameOf={nameOf} delivery={delivery} selectAction={selectAction} selectDelivery={(value) => { setDelivery(value); if (strike) setStrike({...strike,delivery:value,deliverySteps:undefined,lineWidthSteps:undefined,lineHeightSteps:undefined,targets:[],mana:undefined}); setRangeHidden(undefined); setAreaAim(undefined) }}
        aiming={!!areaTarget?.aiming} aim={() => {
          setMeasurement(undefined)
          setTargeting(false)
          if (rangeKey) setAreaAim({ id: rangeKey, point: aimPoint, aiming: !areaTarget?.aiming, shared: areaTarget?.shared })
          if (!areaTarget?.aiming && window.matchMedia(gmCompactQuery).matches) focusMap()
        }} />
  const events = <>
      {selectedCreature?.morphed && !pendingAction && <button type="button" className="gm-button"
        onClick={()=>edit(board=>endEnemyForm(board,selectedCreature.id),true,t('Metamorfose','Polymorph'))}>
        {t('Voltar à forma original','Return to original form')}</button>}
      {selectedHero && <GmTacticalEvents key={`events-hero-${selectedHero.id}`} encounter={encounter} edit={edit}
        participant={selectedHero} actions={actions} change={(change, label) => changeHero(selectedHero.id, change, label)} />}
      {selectedCreature && <GmTacticalEvents key={`events-creature-${selectedCreature.id}`} encounter={encounter} edit={edit}
        participant={selectedCreature} enemy={selectedCreature} actions={actions}
        change={(change,label)=>edit(current=>{
          const next=patchGmEnemy(current,selectedCreature.id,change)
          const stillSnowing=next.enemies.some(e=>e.profileId==='titio-doce' && e.effects?.some(f=>f.name==='Natal Branco'))
          return selectedCreature.profileId==='titio-doce' && selectedCreature.effects?.some(f=>f.name==='Natal Branco') && !stillSnowing
            ? {...next,weather:{...next.weather,snow:false}} : next
        },true,label)} />}
    </>
  const stopStrike = () => {
    if (casting && window.matchMedia(gmCompactQuery).matches) setShowInspector(false)
    setAdjusting(false); setSpellList(undefined); setDelivery('remote')
    setExceptionsFor(undefined); setStrike(undefined); setActionChoice(undefined); setAreaAim(undefined); setTargeting(false)
  }
  const ward = { heroes, spend: (caster:GmHero,mana:number) => changeHero(caster.id, h=>h.mana!=null && h.mana>=mana ? {...h,mana:h.mana-mana} : h, t('Escudo Arcano','Ward')) }
  const groundCast = strike && (action?.id === 'spell-gas' || action?.id === 'spell-aqua') && strike.mode !== 'damage'
  const unusual = !!(actionField?.aimBlocked || actionField?.aimOutOfRange ||
    groundCast && aimPoint && !range?.area && !actionField?.cells.some(cell=>cell.x===aimPoint.x && cell.y===aimPoint.y))
  const groundArea = groundCast && strike.water !== 'push' && range?.area
    ? unusual && selectedToken && aimPoint
      ? gmActionField(encounter,selectedToken,{...range,feet:null},aimPoint,false).cells : areaCells
    : undefined
  const prepared = strike && action && { ...strike, action, aim: groundCast ? aimPoint : undefined,
    area: groundArea, publicArea: unusual ? groundArea : groundArea && selectedToken && range
      ? gmActionField(encounter, selectedToken, range, aimPoint, false).cells : undefined }
  const resolution = !casting && assistance && (prepared && strike && action ? <GmOffense ward={ward} strike={prepared} heroes={heroes}
    aimGround={() => {
      setTargeting(false)
      setMeasurement(undefined)
      if (rangeKey) setAreaAim({ id: rangeKey, point: aimPoint, aiming: true })
      if (window.matchMedia(gmCompactQuery).matches) focusMap()
    }}
    encounter={encounter} recipients={recipients} setStrike={setStrike} blocked={actionBlocked || staleTargets}
    unusual={unusual} freeMode={freeMode}
    inArea={actionField?.hasArea ? rangeTargets : undefined} outside={token => !!actionField && !rangeTargets.includes(token)}
    pick={() => {
      if (areaTarget?.aiming) setAreaAim({...areaTarget,aiming:false})
      setMeasurement(undefined); setTargeting(!targeting)
      if (!targeting && window.matchMedia(gmCompactQuery).matches) focusMap()
    }} picking={targeting} choose={chooseTarget} cancel={stopStrike} confirm={() => {
      const cue = strike.manual && hazard.current ? hazardField(encounter, audience, hazard.current) : cueForAction()
      commitOffense(prepared,cue)
      if (participant) {
        const single=strike.targets.length===1 ? strike.targets[0] : undefined
        previousStrike.current.set(participant,{action:strike.action.id,target:single && {id:single.id,type:single.type,name:single.name}})
      }
      stopStrike()
    }} />
    : selectedCreature && (selectedCreature.kind !== 'npc' || !!combo) && action?.kind!=='combo' && <>
    <GmTacticalResolution ward={ward} grip={resolvedTargetToken && wieldedBeing(encounter, heroes, resolvedTargetToken.id)} key={`resolution-${selectedCreature.id}`} targetRef={resolutionTarget}
      enemy={selectedCreature} actions={actions} recipients={recipients} picking={targeting} chooseTarget={chooseTarget}
      lineBlocked={!!resolvedTargetToken && actionField?.blockedTargets.includes(resolvedTargetToken)}
      outsideRange={!!(actionField && resolvedTargetToken && !actionField.blockedTargets.includes(resolvedTargetToken) && !rangeTargets.some(({ id }) => id === resolvedTargetToken.id))}
      pickTarget={() => {
        setAreaAim(undefined); setMeasurement(undefined); setTargeting(!targeting)
        if (!targeting && window.matchMedia(gmCompactQuery).matches) focusMap()
      }}
      flanked={(token) => gmFlankers(encounter, token, heroes).map(nameOf)} actorFlanked={!!flankers.length}
      update={(apply) => {
        const next = apply(selectedCreature.pendingResolution)
        if (!next) { setExceptionsFor(undefined);setActionChoice(undefined); setAreaAim(undefined); setTargeting(false) }
        const target = gmMatchingRecipient(recipients, next?.target)
        const pendingResolution = next && action && target
          ? prepareGmEnemyDamage(next, action, selectedCreature, target, selectedCreature.pendingResolution) : next
        edit((current) => patchGmEnemy(current, selectedCreature.id, (enemy) =>
          enemy.pendingResolution?.key === selectedCreature.pendingResolution?.key ? { ...enemy, pendingResolution } : enemy))
      }}
      confirm={(draft, action) => {
        confirmResolution(selectedCreature.id, draft, action,cueForAction())
        setExceptionsFor(undefined)
        setActionChoice(undefined); setAreaAim(undefined); setTargeting(false)
      }}
      markActed={() => markEnemyActed(selectedCreature.id)} acted={!!encounter.acted?.enemyIds.includes(selectedCreature.id)} />
    {action && pendingAction && <button type="button" className="text-button" onClick={() => {
      const draft = selectedCreature.pendingResolution
      const target = draft?.target
      const next = startStrike({type:'creature',id:selectedCreature.id},action,delivery)
      setStrike({...next, targets:target && target.type!=='marker' ? [{...target,type:target.type,roll:draft.roll,outcome:draft.outcome,
        modifier:draft.modifier,difficulty:draft.difficulty,reduction:draft.reduction,armor:draft.armor}] : [],
        parts:[{type:draft?.damageType ?? next.parts[0].type,raw:draft?.rawDamage,weak:draft?.weakRoll}]})
    }}>{t('Vários alvos ou tipos de dano','Multiple targets or damage types')}</button>}
    </>)
  const tacticalPreview = <div className="gm-inspector-tactics">
    {tacticalOverview}
    {selectedToken && <GmGrapple key={selectedToken.id} board={encounter} heroes={heroes} token={selectedToken} report={change => { stopStrike(); reportGrapple(change) }} />}
    {(recommendation || actionRange || resolution) && <section className="gm-action-workflow" aria-label={t('Ação e resolução', 'Action and resolution')}>
      {!action && selectedCreature && <div className="gm-fast-attacks">
        {menuActions.filter(a=>gmIsAttack(a)||a.kind==='combo'||['Choque','Boom'].includes(a.names[1])).filter(a=>!selectedCreature.recharges?.some(r=>r.action===a.id)).slice(0,5).map(a=>{
          const options = a.kind==='combo' ? menu?.options(a) : undefined
          return <button key={a.id} className="gm-button" type="button" aria-label={t('Ataque rápido · ','Quick attack · ')+a.names[english?1:0]} disabled={!selectedCreature.hp||gmImmobile(actingConditions)}
            onClick={()=>selectAction(a.id,true)}>{a.names[english?1:0]}{options?.length===1?' ×'+options[0].steps.length:''}</button>
        })}
      </div>}
      {combo && <strong aria-live="polite">{comboSource?.names[english?1:0]} · {combo.index+1}/{combo.steps.length} · {action?.names[english?1:0]}</strong>}
      {action?.kind==='combo' && menu && (selectedCreature?.profileId==='druid' ?
        <label>{t('Forma feral · escolha a fera e depois sua ação','Feral Shift · pick a beast, then its action')}
          <select value="" disabled={actionBlocked} onChange={event=>{
            const id=event.currentTarget.value
            edit(current=>feralShift(current,selectedCreature.id,id) ?? current,true,t('Forma feral','Feral Shift'))
            stopStrike()
          }}>
            <option value="" disabled>{t('Fera de até 2 DV','Beast up to 2 HD')}</option>
            {gmDruidBeasts.filter(beast=>beast.hd<=2).map(b=><option key={b.id} value={b.id}>{english?b.original:b.name}</option>)}
          </select>
        </label> :
        <GmComboChoice key={action.id} options={menu.options(action)} start={steps=>selectAction(action.id,true,steps)} cancel={stopStrike}/>)}
      {action?.names[1]==='Mordida' && !recipients.length && <small>Requer alvo Contido.</small>}
      {!action && selectedHero && <div className="gm-hero-commands">
        <div className="gm-primary-actions">
          <button className="gm-button" type="button" disabled={!primaryAttack} onClick={()=>primaryAttack && selectAction(primaryAttack.id)}>
            {t('Atacar','Attack')}</button>
          {actions.some(a=>a.kind==='cast' && a.id.startsWith('spell-')) && <button className="gm-button" type="button"
            aria-expanded={spellList===participant} onClick={()=>setSpellList(spellList===participant?undefined:participant)}>{t('Conjurar','Cast')}</button>}
          <button className="gm-button" type="button" onClick={()=>selectAction('direct')}>{t('Aplicar dano','Apply damage')}</button>
        </div>
        {participant && spellList===participant && <div className="gm-spell-list">
          {actions.filter(a=>a.id.startsWith('spell-')).map(a=><button type="button" className="gm-button" key={a.id}
            onClick={()=>selectAction(a.id)}>{a.names[english?1:0]}</button>)}
        </div>}
        {selectedToken?.spellFocus?.map(focus=>{
          const option=actions.find(item=>item.id==='spell-'+focus.spell)
          const method=focus.aura?'Aura':focus.glyph!==undefined?t('Glifo','Glyph'):focus.weapon?t('Imbuir','Imbue'):t('Concentração','Concentration')
          return <div className="gm-active-focus" key={focus.spell}>
            <strong>{method} · {option?.names[english?1:0]??focus.spell}</strong>
            {(focus.aura || focus.glyph!==undefined || focus.weapon) && <button type="button" className="gm-button" disabled={!option || !assistance || !tacticalMap}
              onClick={()=>option && selectAction(option.id,false,undefined,focus)}>{focus.aura?t('Disparar','Trigger'):t('Ativar','Activate')}</button>}
            <button type="button" className="gm-button" onClick={()=>stopFocus(selectedHero.id,focus.spell)}>{t('Encerrar','End')}</button>
          </div>
        })}
        {selectedToken && <GmActivation key={'activation-'+selectedHero.id} hero={selectedHero} board={encounter} apply={reportBenefit}/>}
        {selectedToken && <GmBenefit key={selectedHero.id} hero={selectedHero}
          party={heroes.filter(hero => encounter.heroIds.includes(hero.id) && !hero.archived && hero.hp !== 0)} apply={reportBenefit}/>}
        {selectedToken && (selectedHero.combat?.hunter || selectedHero.combat?.classId === 'hunter') &&
          <ChoiceField label={t('Marca do Caçador · abrir mão do Movimento','Hunter’s Mark · give up Movement')}>
            <Selection disabled={actionBlocked} value={selectedToken.markedEnemy ?? ''} onChange={value => {
              const markedEnemy = Number(value) || undefined
              reportFeature(current => ({...current,tokens:current.tokens.map(token => token.heroId === selectedHero.id ? {...token,markedEnemy,
                ...(markedEnemy && token.movement?.enabled && movement.effective !== undefined && {
                  movement:{...token.movement,spent:movement.effective + token.movement.extra}
                })} : token)}),
                t('Marca do Caçador','Hunter’s Mark'),selectedHero.id,markedEnemy,'hunters-mark')
            }}>
              <ChoiceOption value="">{t('Sem marca','No mark')}</ChoiceOption>
              {encounter.enemies.filter(enemy => !enemy.remains).map(enemy => <ChoiceOption key={enemy.id} value={enemy.id}
                disabled={movement.unable || movement.effective === 0 || !!(selectedToken.movement?.enabled && selectedToken.movement.spent)}>{enemy.name}</ChoiceOption>)}
            </Selection>
          </ChoiceField>}
        {gmBreath(selectedHero) && <button className="gm-button" type="button" disabled={selectedHero.conditions.includes('incapacitated')}
          onClick={() => selectedHero.combat?.breathPrepared ? selectAction('draken-breath') :
            changeHero(selectedHero.id, prepareGmBreath, t('Preparar sopro', 'Prepare breath'))}>
          {selectedHero.combat?.breathPrepared ? t('Disparar sopro', 'Fire breath') : t('Preparar sopro', 'Prepare breath')}
        </button>}
      </div>}
      {!action && selectedHero && participant && menuActions.filter(a=>a.id===previousStrike.current.get(participant)?.action).map(a=>
        <button type="button" key={a.id} className="gm-button" onClick={()=>selectAction(a.id,true)}>{t('Repetir','Repeat')} · {a.names[0]}</button>)}
      {actionRange}
      {!casting&&areaCells&&playEffect&&selectedToken&&<button type="button" className="gm-button" onClick={()=>{
        const cue=cueForAction()
        if(cue)playEffect({attacker:selectedToken.id,targets:[],result:'contact',damageType:strike?.parts[0]?.type??'magic',...cue})
      }}>{t('Reproduzir efeito','Play effect')}</button>}
      {filterAttack && !recipients.length && <small role="status">{t('Nenhum alvo ao alcance.', 'No target in reach.')}</small>}
      {staleTargets && <small className="warning">{t('Revise o alvo antes de confirmar.', 'Review the target before confirming.')}</small>}
      {resolution}
      {(canOverride || exceptions) && <button className="text-button" type="button" aria-pressed={exceptions}
        onClick={()=>{
          // An override starts a fresh choice, so the suggested victim isn't hit as well.
          if (!exceptions && strike?.actor.type==='hero' && gmIsAttack(strike.action) &&
              legal.length===1 && strike.targets.length===1 && !strike.outcome && strike.roll===undefined)
            setStrike({...strike,targets:[]})
          setExceptionsFor(exceptions ? undefined : participant)
        }}>
        {exceptions ? t('Usar alcance normal','Use normal range') : t('Exceção de alcance ou alvo','Override reach or target')}
      </button>}
      {!action && selectedCreature?.raisedBy && <small>{t('Comandar · Ação ou pular o Movimento. Cada Ação adicional custa 1 Mana.','Command · Action or skip movement. Each additional Action costs 1 Mana.')}</small>}
      {selectedCreature && (!action||action.kind==='cast') && <GmWinterPanel key={selectedCreature.id} enemy={selectedCreature} board={encounter} edit={edit} heroes={heroes}
        changeHero={changeHero} selected={action?.id} clear={stopStrike}/>}
      {recommendation}
      {selectedCreature?.profileId && actions.every(({ id }) => id === 'manual') &&
        <GmCreatureActions profileId={selectedCreature.profileId} />}
    </section>}
  </div>
  return <GmDeskBoard inspectOpen={inspectorOpen} hasSelection={!!(selectedHero || selectedCreature || selectedToken)}
    toggleInspector={() => { if (inspectorOpen) closeInspector(); else setShowInspector(true) }}
    placing={!!placement||!!batch} sessionTools={sessionTools} map={map} participants={<div className="gm-roster-panels" ref={roster}>
      <div className="gm-roster-controls">
        <QuickCitizen board={encounter} names={heroes.map(h=>h.name)} submit={(people,area)=>{
          stopStrike();setMeasurement(undefined);setPlacement(undefined);setPopulationNotice('')
          if(area){setSelected(undefined);setShowInspector(false);setBatch({people})}
          else addCrowd(people)
        }}/>
        {populationNotice&&<small role="status">{populationNotice}</small>}
        <label className="gm-map-check"><input type="checkbox" checked={assistance} onChange={(event) => {
          const enabled = event.currentTarget.checked
          setTargeting(false)
          setAreaAim(undefined)
          setMeasurement(undefined)
          edit((current) => ({ ...current, tacticalOff: enabled ? undefined : true }), true, t('Assistência tática', 'Tactical assistance'))
        }} />{t('Assistência tática', 'Tactical assistance')}</label>
        <label className="gm-map-check"><input type="checkbox" checked={freeMode} onChange={toggleFree}/>
          {t('Modo livre do Mestre','GM free mode')}</label>
        {(!!encounter.acted?.heroIds.length || !!encounter.acted?.enemyIds.length) &&
          <button className="text-button gm-clear-acted" type="button"
            onClick={() => edit((current) => ({ ...current, acted: undefined }), true, t('Limpar Ações realizadas', 'Clear Actions taken'))}>
            {t('Limpar Ações realizadas', 'Clear Actions taken')}</button>}
        {assistance && encounter.enemies.some(({ kind }) => kind !== 'npc') &&
          <small className="gm-turn-count" role="status">{t(`Inimigos por agir · ${pendingEnemies}`, `Enemies yet to act · ${pendingEnemies}`)}</small>}
      </div>
      <GmHeroes listShared={listShared} account={account} heroes={heroes} encounter={encounter} sessionXp={sessionXp}
        selected={selected?.type === 'hero' ? selected.id : undefined}
        renderHeroSheet={renderHeroSheet}
        tacticalPreview={assistance && selectedHero ? tacticalPreview : undefined} tacticalEvents={assistance && selectedHero ? events : undefined}
        inspectorView={inspectorView} markerControls={markerControls}
        profilePreview={selectedHero && <GmHeroProfile hero={selectedHero} actions={gmHeroActions(selectedHero, delivery)} />}
        classControl={selectedHero && encounter.heroIds.includes(selectedHero.id) && (gmWitch(selectedHero)
          ? <button type="button" className="gm-button" aria-pressed={!!hexAim} onClick={() => {
              if (hexAim) { setTargeting(false); return }
              stopStrike()
              setMeasurement(undefined)
              setPlacement(undefined)
              setTargeting({ witch: selectedHero.id, spell: '' })
              requestAnimationFrame(focusMap)
            }}><Skull size={15} aria-hidden="true" />{t('Amaldiçoar', 'Hex')}{hex?.target && ' · ' + hex.target}</button>
          : form && !gmDruidLevel(selectedHero) ? <button type="button" className="gm-button" onClick={()=>changeDruidForm(selectedHero)}>{t('Voltar à forma original','Return to original form')}</button>
          : gmDruidLevel(selectedHero) > 0
          ? <GmDruidPanel key={selectedHero.id} hero={selectedHero} form={form} canUseForce={canUseForce(selectedHero)} update={(choice, force) => {
            const changed = changeDruidForm(selectedHero, choice, force)
            if (changed) { setActionChoice(undefined); setAreaAim(undefined); setMeasurement(undefined) }
            return changed
          }} /> : undefined)}
        select={(id) => {
          rememberInspectorTrigger()
          setInspectorView('tactical')
          if (selected?.type !== 'hero' || selected.id !== id) {
            setAreaAim(undefined)
          }
          setTargeting(false); setSelected({ type: 'hero', id }); setShowInspector(true); setPlacement(undefined)
        }}
        inspectorHost={inspectorHost} inspectorOpen={inspectorOpen} onMove={onMoveHero} onActedChange={(id) => toggleActed('heroIds', id)}
        save={saveHero} change={changeHero} remove={(id) => { setSelected(undefined); setPlacement(undefined); deleteHero(id) }} place={place}
        toggle={(id) => edit((current) => current.heroIds.includes(id) ? {
          ...current, heroIds: current.heroIds.filter((item) => item !== id), tokens: current.tokens.filter(({ heroId }) => heroId !== id),
          druidForms: current.druidForms?.filter(({ heroId }) => heroId !== id),
          hexes: current.hexes?.filter(({ heroId }) => heroId !== id),
          acted: current.acted && { ...current.acted, heroIds: current.acted.heroIds.filter((item) => item !== id) },
        } : { ...current, heroIds: [...current.heroIds, id] }, true, t('Presença no encontro', 'Encounter attendance'))} />
      <GmEnemies encounter={encounter} edit={edit} selected={selected?.type === 'creature' ? selected.id : undefined} onSelect={selectCreature}
        tacticalPreview={assistance && selectedCreature ? tacticalPreview : undefined} tacticalEvents={assistance && selectedCreature ? events : undefined}
        inspectorView={inspectorView} markerControls={markerControls}
        inspectorHost={inspectorHost} inspectorOpen={inspectorOpen} onActedChange={toggleEnemyActed}
        onPlace={(id) => place({ type: 'creature', id })} onMorale={onMorale} />
      <GmEnemies encounter={encounter} edit={edit} selected={selected?.type === 'creature' ? selected.id : undefined} onSelect={selectCreature}
        tacticalPreview={assistance && selectedCreature ? tacticalPreview : undefined} tacticalEvents={assistance && selectedCreature ? events : undefined}
        inspectorView={inspectorView} markerControls={markerControls}
        inspectorHost={inspectorHost} inspectorOpen={inspectorOpen} onActedChange={toggleEnemyActed}
        onPlace={(id) => place({ type: 'creature', id })} onMorale={onMorale} npc />
    </div>} inspector={<GmParticipantInspector hostRef={setInspectorHost} open={inspectorOpen} onClose={closeInspector}
      view={inspectorView} changeView={(view) => { setInspectorView(view); setTargeting(false) }}>
      {selected?.type === 'marker' && selectedToken && <div className="gm-inspector-marker">
        <h3>{nameOf(selectedToken)}</h3>
        {inspectorView === 'tactical' ? tacticalPreview : inspectorView === 'manage' ? markerControls : selectedToken.notes}
      </div>}
    </GmParticipantInspector>} />
}
