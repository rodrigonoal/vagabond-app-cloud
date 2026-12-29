import { furnishingGroup, restage, type RestageLayer } from '@vagabond/domain/gm-staging'
import type { Area } from '@vagabond/domain/gm-population'
import generationWorker from './gm-generation.worker?worker&url'
import { Toast } from './Toast'
import { localTable } from '../navigation'
import { discoveryOdds, generateDiscoveries, normalDiscoveries } from '@vagabond/domain/gm-discoveries'
import { gmLayerSeed } from '@vagabond/domain/gm-generation-random'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { tavernVersion } from '@vagabond/domain/gm-tavern-layout'
import { creatureEncounterHp, creatureVariants, gmEncounterCreatureById, gmEncounterCreatures } from '@vagabond/rulebook/gm-creatures'
import { gmCreatureThreatUnits, gmThreatUnits } from '@vagabond/rulebook/gm-threat'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { gmCompositionFamilies, gmCompositionLimit } from '@vagabond/domain/gm-enemy-composition'
import type { GmCompositionRequest, GmCreatureOrder } from '@vagabond/domain/gm-enemy-composition'
import { recipeFor, recipeIds } from '@vagabond/domain/gm-environment-recipes'
import type { RecipeId } from '@vagabond/domain/gm-environment-recipes'
import { naturalLight } from '@vagabond/domain/gm-terrain-plan'
import type { GmLayoutControls } from '@vagabond/domain/gm-encounter-layout'
import { gmRepresentativeHeroes } from '@vagabond/domain/gm-generation-party'
import { gmHeroForm } from '@vagabond/domain/gm-druid'
import { gmMovementCells, gmParticipantMovement } from '@vagabond/domain/gm-movement'
import { gmLimits } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmHero, GmToken } from '@vagabond/domain/gm-table'
import type { GmTacticalDraftRequest, GmTacticalDraftResult } from '@vagabond/domain/gm-tactical-draft'
import { GmOffline } from './GmOffline'
import { cloud } from '../cloud/api'
import { GmAvatar, heroLabel } from './GmParticipants'
import { GmMap } from './GmMap'
import { PlayDialog } from './PlayDialog'
import { ChoiceField, ChoiceOption, Selection } from './Selection'
import { displayName, useLanguage, useT } from './language'
import './gm-encounter-generator.css'

type OptionLabels = Record<string, readonly [string, string]>
const environments = {
  ...Object.fromEntries(recipeIds.map(id=>[id,recipeFor(id)!.name])) as Record<RecipeId,readonly [string,string]>,
  room: ['Sala simples', 'Simple room'], tavern: ['Taverna mobiliada', 'Furnished tavern'], hall: ['Salão', 'Hall'], corridor: ['Corredor', 'Corridor'],
  irregularRoom: ['Câmara irregular', 'Irregular room'], columns: ['Sala com colunas', 'Pillared hall'],
  connectedRooms: ['Áreas interconectadas', 'Connected rooms'], field: ['Campo aberto', 'Open field'],
  clearing: ['Clareira', 'Clearing'], woods: ['Floresta esparsa', 'Sparse woods'], road: ['Estrada', 'Road'],
  rocky: ['Terreno rochoso', 'Rocky ground'], ruins: ['Ruínas abertas', 'Open ruins'],
  cave: ['Caverna', 'Cave'], tunnel: ['Túnel', 'Tunnel'], naturalChamber: ['Câmara natural', 'Natural chamber'],
  choke: ['Passagem estreita', 'Chokepoint'], connectedCaves: ['Cavernas interconectadas', 'Connected caves'],
  partialFlood: ['Área parcialmente inundada', 'Partly flooded'], flooded: ['Área completamente inundada', 'Fully flooded'],
  bank: ['Margem', 'Water bank'], crossing: ['Travessia', 'Water crossing'], islands: ['Ilhas ou plataformas', 'Islands or platforms'],
} satisfies Record<GmLayoutControls['environment'], readonly [string, string]>
const auto = ['Automático', 'Automatic'] as const
const sizes = { small: ['Pequeno', 'Small'], medium: ['Médio', 'Medium'], large: ['Grande', 'Large'], veryLarge: ['Muito grande', 'Very large'] } as const
const distances = { auto, close: ['Perto', 'Close start'], standard: ['Padrão', 'Standard'], distant: ['Distante', 'Distant'] } as const
const modes = { full: ['Encontro completo', 'Full encounter'], geometry: ['Só mapa', 'Map only'], enemies: ['Só inimigos', 'Creatures only'] } as const
const shapes = { auto, rectangle: ['Retângulo', 'Rectangle'], square: ['Quadrado', 'Square'], long: ['Alongado', 'Elongated'],
  l: ['Em L', 'L-shaped'], t: ['Em T', 'T-shaped'], u: ['Em U', 'U-shaped'], cross: ['Cruciforme', 'Cruciform'],
  octagon: ['Octogonal', 'Octagonal'], irregular: ['Irregular', 'Irregular'], alcoves: ['Alcovas', 'Alcoves'],
  connected: ['Seções conectadas', 'Connected sections'], open: ['Aberto', 'Open'] } as const
const density = { auto, none: ['Nenhum', 'None'], few: ['Poucos', 'Few'], moderate: ['Moderados', 'Moderate'], many: ['Muitos', 'Many'] } as const
const terrain = { auto, water: ['Água', 'Water'], difficult: ['Difícil', 'Difficult'], magical: ['Mágico', 'Magical'], climb: ['Escalada', 'Climbable'] } as const
const walls = { auto, yes: ['Com paredes', 'With walls'], no: ['Sem paredes externas', 'No outer walls'] } as const
const barriers = { auto, scattered: ['Espalhadas', 'Scattered'], edges: ['Nas bordas', 'Along edges'], lanes: ['Em fileiras', 'In lanes'] } as const
const formations = { auto, cluster: ['Concentrada', 'Clustered'], spread: ['Dispersa', 'Spread'], defense: ['Defensiva', 'Defensive'],
  patrol: ['Patrulha', 'Patrol'], leader: ['Ao redor de um líder', 'Around a leader'], entry: ['Próxima às entradas', 'Near entrances'],
  ambush: ['Emboscada', 'Ambush'] } as const
const arrivals = { auto, west: ['Oeste', 'West'], east: ['Leste', 'East'], north: ['Norte', 'North'], south: ['Sul', 'South'] } as const
const patterns = { auto, solo: ['Solitária', 'Solo'], pair: ['Dupla', 'Pair'], uniform: ['Homogêneo', 'Uniform'],
  mixed: ['Misto', 'Mixed'], patrol: ['Patrulha', 'Patrol'], leader: ['Líder e subordinados', 'Leader and followers'],
  pack: ['Matilha', 'Pack'], horde: ['Horda', 'Horde'], elite: ['Elite', 'Elite'] } as const
const habitats = { interior: ['Interior', 'Interior'], outdoor: ['Exterior', 'Outdoors'], underground: ['Subterrâneo', 'Underground'],
  aquatic: ['Aquático', 'Aquatic'] } as const
const layers = { obstacles: ['Obstáculos', 'Obstacles'], terrain: ['Terreno', 'Terrain'], positions: ['Posições', 'Positions'],
  composition: ['Composição', 'Composition'] } as const

const compositionModes = { budget: ['Por orçamento de TL', 'By TL budget'], manual: ['Seleção manual', 'Manual selection'] } as const
const familyLabels = Object.fromEntries(gmCompositionFamilies.map((family) => [family, [family, family] as const]))

function Segments<T extends string>({ label, value, onChange, labels }: {
  label: string; value: T; onChange: (choice: T) => void; labels: Record<T, readonly [string, string]>
}) {
  const language = useLanguage()
  const id = useId()
  return <div className="gender-choice gm-generation-segments" role="radiogroup" aria-label={label}>
    {(Object.keys(labels) as T[]).map((choice) => <label key={choice}>
      <input type="radio" name={id} value={choice} className="sr-only" checked={value === choice} onChange={() => onChange(choice)} />
      <span>{labels[choice][language === 'en' ? 1 : 0]}</span>
    </label>)}
  </div>
}

function displayThreat(units: number, language: string) {
  return new Intl.NumberFormat(language === 'en' ? 'en' : 'pt-BR', { maximumFractionDigits: 1 }).format(units / 10)
}

function creatureThreat(profileId: string, variant: number, language: string) {
  const units = gmCreatureThreatUnits(profileId, variant)
  return units === undefined ? '— TL' : displayThreat(units, language) + ' TL'
}

function EnemyList({ board }: { board: GmEncounter }) {
  const t = useT()
  const language = useLanguage()
  return <ul className="gm-generation-enemies">{board.enemies.filter(enemy=>enemy.kind!=='npc').map(({ id, name, maxHp, profileId, variant }) =>
    <li key={id}><span>{name}</span><small>{maxHp} {t('PV', 'HP')} · {creatureThreat(profileId ?? '', variant ?? 0, language)}</small></li>)}</ul>
}

const creatures = gmEncounterCreatures.filter((profile) => creatureEncounterHp(profile, 0) !== undefined)
const frequencies = { none:['Nenhum','None'], low:['Baixo','Low'], normal:['Normal','Normal'], high:['Alto','High'] } as const
const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]
const partyLimit = 8

function Options<T extends string>({ label, value, onChange, labels, optional }: {
  label: string; value?: T; onChange: (choice: T) => void; labels: OptionLabels; optional?: string
}) {
  const language = useLanguage()
  return <ChoiceField className="field" label={label}>
    <Selection value={value ?? ''} onChange={(value) => onChange(value as T)}>
      {optional && <ChoiceOption value="">{optional}</ChoiceOption>}
      {Object.entries(labels).map(([id, names]) => <ChoiceOption key={id} value={id}>{names[language === 'en' ? 1 : 0]}</ChoiceOption>)}
    </Selection>
  </ChoiceField>
}

function CreatureChoice({ label, value, onChange, optional }: {
  label: string; value?: string; onChange: (profileId: string) => void; optional?: string
}) {
  const language = useLanguage()
  return <ChoiceField className="field" label={label}><Selection searchable value={value ?? ''} onChange={onChange}>
    {optional && <ChoiceOption value="">{optional}</ChoiceOption>}
    {creatures.map((profile) => <ChoiceOption key={profile.id} value={profile.id}>{displayName(language, profile)} · {creatureVariants(profile).map((_, variant) => creatureThreat(profile.id, variant, language))
      .filter((value, index, values) => values.indexOf(value) === index).join(' / ')}</ChoiceOption>)}
  </Selection></ChoiceField>
}

function NumberOption({ label, value, onChange, min, max, placeholder }: {
  label: string; value?: number; onChange: (value?: number) => void; min: number; max: number; placeholder?: string
}) {
  return <label className="field">{label}<input type="number" min={min} max={max} value={value ?? ''} placeholder={placeholder}
    onChange={(event) => onChange(event.currentTarget.value === '' ? undefined : event.currentTarget.valueAsNumber)} /></label>
}

function serializable(board: GmEncounter) {
  return { ...board, prepared: undefined, underlay: undefined, notes: '', clocks: undefined, counters: undefined }
}

export function GmEncounterGenerator({ heroes, source, onClose, onCreate }: {
  heroes: readonly GmHero[]; source: GmEncounter; onClose: () => void; onCreate: (board: GmEncounter) => void
}) {
  const t = useT()
  const language = useLanguage()
  const [roster, setRoster] = useState<GmCreatureOrder[]>([{ profileId: 'bear', copies: 1, variant: 0 }])
  const [party, setParty] = useState(() => new Set(heroes.slice(0, partyLimit).map(({ id }) => id)))
  const [size, setSize] = useState<GmTacticalDraftRequest['size']>('medium')
  const [distance, setDistance] = useState<GmTacticalDraftRequest['distance']>('auto')
  const [mode, setMode] = useState<GmTacticalDraftRequest['mode']>('full')
  const [layout, setLayout] = useState<GmLayoutControls>({ environment: 'room' })
  const [discoveries, setDiscoveries] = useState(normalDiscoveries)
  const odds = discoveryOdds(layout.environment,discoveries)
  const [useExisting, setUseExisting] = useState(false)
  const [budgetMode, setBudgetMode] = useState(true)
  const [composition, setComposition] = useState<Omit<GmCompositionRequest, 'budgetTl'>>({ pattern: 'auto' })
  const [budgetText, setBudgetText] = useState('3')
  const budgetUnits = gmThreatUnits(budgetText)
  const [seed, setSeed] = useState<number | undefined>(randomSeed)
  const [name, setName] = useState(t('Encontro gerado', 'Generated encounter'))
  const [failure, setFailure] = useState<GmTacticalDraftResult | 'error'>()
  const [generatedFrom, setGeneratedFrom] = useState<string>()
  const [copiedMap, setCopiedMap] = useState(false)
  const configuration = JSON.stringify([size, seed, distance, mode, layout, roster, composition, budgetText, budgetMode, useExisting, [...party]])
  const [result, setResult] = useState<GmTacticalDraftResult>()
  const [running, setRunning] = useState(false)
  const [revision, setRevision] = useState(0)
  const [locked, setLocked] = useState<Set<number>>(() => new Set())
  const [previousStage,setPreviousStage] = useState<{board:GmEncounter;revision:number;locked:Set<number>}>()
  const [stageConflict,setStageConflict] = useState(false)
  const [region,setRegion] = useState<Area>()
  const [corner,setCorner] = useState<Area['start']>()
  const [selecting,setSelecting] = useState(false)
  const [groupPin,setGroupPin] = useState(false)
  const highlights = useMemo(()=>{
    if (!region) return undefined
    const {start,end}=region
    const cells=[]
    for(let row=Math.min(start.y,end.y);row<=Math.max(start.y,end.y);row++)
      for(let column=Math.min(start.x,end.x);column<=Math.max(start.x,end.x);column++)
        if (column===start.x || column===end.x || row===start.y || row===end.y)
          cells.push({x:column,y:row,tone:'spell-target' as const})
    return cells
  },[region])
  const [reference, setReference] = useState<number>()
  const [referenceMode, setReferenceMode] = useState<GmToken['movementMode']>()
  const formId = useId()
  const [step, setStep] = useState<'settings' | 'preview'>('settings')
  const settingsHeading = useRef<HTMLHeadingElement>(null)
  const previewHeading = useRef<HTMLHeadingElement>(null)
  const lastStep = useRef(step)
  useLayoutEffect(() => {
    if (lastStep.current === step) return
    lastStep.current = step
    const heading = step === 'settings' ? settingsHeading.current : previewHeading.current
    heading?.closest('.MuiDialogContent-root')?.scrollTo({ top: 0 })
    heading?.focus({ preventScroll: true })
  }, [step])
  useEffect(() => setFailure(undefined), [configuration])
  const pending = useRef<AbortController>(undefined)
  useEffect(() => () => pending.current?.abort(), [])
  const selectedHeroes = useMemo(() => heroes.filter(({ id }) => party.has(id)), [heroes, party])
  const preview = result && 'board' in result && result.board ? result : undefined
  const simulated = useMemo(() => preview?.representative ? gmRepresentativeHeroes() : selectedHeroes,
    [preview?.representative, selectedHeroes])
  const outOfDate = !!preview && generatedFrom !== configuration
  const residents = preview?.board.enemies.filter(enemy=>enemy.kind==='npc').length ?? 0
  const enemyCount = (preview?.board.enemies.length ?? 0)-residents
  const changeStage = (layer:RestageLayer) => {
    if (!preview || seed===undefined || running || outOfDate || copiedMap) return
    const next=restage(preview.board,layout,seed,revision+1,layer,locked,region)
    setStageConflict(next===preview.board)
    if (next===preview.board) return
    setPreviousStage({board:preview.board,revision,locked})
    setRevision(revision+1)
    setResult({...preview,board:next})
  }
  const board = useMemo(() => preview && { ...preview.board, underlay: copiedMap ? source.underlay : undefined },
    [preview, copiedMap, source.underlay])
  const movementArea = useMemo(() => {
    const actor = board?.tokens.find(({ id }) => id === reference)
    if (!board || !actor || actor.kind === 'object') return undefined
    const hero = simulated.find(({ id }) => id === actor.heroId)
    const enemy = board.enemies.find(({ id }) => id === actor.enemyId)
    return gmMovementCells(board, actor, gmParticipantMovement({ ...actor, movementMode: referenceMode ?? actor.movementMode }, hero, enemy, gmHeroForm(board, actor.heroId)), simulated)
  }, [board, simulated, reference, referenceMode])
  const change = (patch: Partial<GmLayoutControls>) => setLayout((current) => ({ ...current, ...patch }))
  const changeComposition = (patch: Partial<Omit<GmCompositionRequest, 'budgetTl'>>) => setComposition((current) => ({ ...current, ...patch }))
  const creatureTotal = roster.reduce((sum, { copies }) => sum + copies, 0)
  const generate = async (regenerate?: GmTacticalDraftRequest['regenerate']) => {
    if (pending.current || seed === undefined) return
    const job = new AbortController()
    pending.current = job
    setRunning(true)
    setFailure(undefined)
    const iteration = regenerate ? revision + 1 : 0
    const previous = regenerate ? preview?.board : useExisting ? source : undefined
    const snapshot = previous ? serializable(previous) : undefined
    try {
      const data = {
        seed, size, distance, mode, layout, discoveries, heroes: selectedHeroes, locale: language, useExisting, source: snapshot, regenerate,
        revision: iteration, locked: regenerate ? [...locked] : [],
        ...(mode === 'geometry' ? {} : budgetMode ? { composition: { ...composition, budgetTl: budgetUnits! / 10 } } : { manual: roster }),
      } satisfies GmTacticalDraftRequest
      const offline = async ():Promise<GmTacticalDraftResult> => {
        if (typeof Worker!=='undefined') {
          let worker:Worker|undefined
          try {
            const scoped=import.meta.env.PROD && location.pathname.startsWith('/mesa-local/')
            worker=new Worker(scoped?`/mesa-local${generationWorker}`:generationWorker,{type:'module'})
            const thread=worker
            return await new Promise<GmTacticalDraftResult>((resolve,reject)=>{
              job.signal.throwIfAborted()
              job.signal.addEventListener('abort',()=>reject(job.signal.reason),{once:true})
              thread.onmessage=event=>resolve(event.data)
              thread.onerror=event=>{event.preventDefault();reject(event.error)}
              thread.onmessageerror=reject
              thread.postMessage(data)
            })
          } catch {
            job.signal.throwIfAborted()
          } finally {
            worker?.terminate()
          }
        }
        const { generateGmTacticalDraft } = await import('@vagabond/domain/gm-tactical-draft')
        const { gmAreaCoverage } = await import('@vagabond/domain/gm-area-geometry')
        job.signal.throwIfAborted()
        return generateGmTacticalDraft(data, gmAreaCoverage)
      }
      const draft = localTable || !navigator.onLine ? await offline()
        : await cloud<GmTacticalDraftResult>('/tactics/generate', {method:'POST',signal:job.signal,data}).catch(error=>{
          if (job.signal.aborted || !(error instanceof TypeError)) throw error
          return offline()
        })
      if (job.signal.aborted || pending.current!==job) return
      if ('board' in draft && draft.board) {
        setSelecting(false)
        setRegion(undefined)
        setCorner(undefined)
        setGroupPin(false)
        setStageConflict(false)
        setPreviousStage(undefined)
        setResult(draft)
        setGeneratedFrom(configuration)
        if (!regenerate) setCopiedMap(useExisting)
        setRevision(iteration)
        if (!regenerate) setLocked(new Set())
        const pawn = draft.board.tokens.find(({ id }) => id === reference && regenerate)
          ?? draft.board.tokens.find(({ kind }) => kind === 'hero') ?? draft.board.tokens.find(({ kind }) => kind === 'enemy')
        setReference(pawn?.id)
        setReferenceMode(undefined)
        setStep('preview')
      } else setFailure(draft)
    } catch {
      if (!job.signal.aborted) setFailure('error')
    } finally {
      if (pending.current===job) {
        if (!job.signal.aborted) setRunning(false)
        pending.current = undefined
      }
    }
  }
  const publish = () => {
    if (!board || preview?.status !== 'ready' || outOfDate || !name.trim()) return
    const tokens = preview.representative ? board.tokens.map((token): GmToken => token.kind !== 'hero' ? token :
      { ...token, heroId: undefined, kind: 'object', symbol: 'flag', mapRole: 'start', name: '' }) : board.tokens
    onCreate({ ...board, name: name.trim(), tokens, heroIds: preview.representative ? [] : board.heroIds })
  }
  const toggleLock = (token: GmToken) => setLocked((before) => {
    const next = new Set(before)
    const ids = groupPin && board ? furnishingGroup(board,token) : [token.id]
    for (const id of ids) {
      if (before.has(token.id)) next.delete(id)
      else next.add(id)
    }
    return next
  })
  const changeOrder = (index: number, patch: Partial<GmCreatureOrder>) =>
    setRoster((orders) => orders.map((order, i) => i === index ? { ...order, ...patch } : order))

  const invalidSetup = seed === undefined ? t('Informe uma semente.', 'Enter a seed.')
    : mode !== 'geometry' && budgetMode && (budgetUnits === undefined || budgetUnits < 1 || budgetUnits > gmLimits.number * 10) ?
      t('Informe um orçamento de TL positivo com até uma casa decimal.', 'Enter a positive TL budget with up to one decimal place.')
      : mode !== 'geometry' && !budgetMode && (!creatureTotal || creatureTotal > gmCompositionLimit || roster.some(({ copies }) => copies < 1))
        ? t(`Informe quantidades entre 1 e ${gmCompositionLimit} no total.`, `Enter quantities totaling between 1 and ${gmCompositionLimit}.`)
        : undefined
  const error = failure === 'error' ? t('Não foi possível gerar a prévia. Tente novamente.', 'Could not generate the preview. Try again.')
    : failure?.status === 'conflicting-constraints' ? t('A mesma criatura está marcada como obrigatória e excluída.', 'The same creature is required and excluded.')
    : failure?.status === 'unknown-preserved-threat' ? t('Uma criatura preservada não tem TL registrado. Use seleção manual ou retire a preservação para regerar.',
      'A preserved creature has no recorded TL. Use manual selection or unpin it to regenerate.')
    : failure?.status === 'no-composition' ? t('Ajuste o orçamento ou os filtros para encontrar uma composição.', 'Adjust the budget or filters to find a composition.')
    : failure?.status === 'needs-water' ? t('A composição exige uma região aquática. Ajuste o ambiente ou o terreno.', 'The composition needs an aquatic region. Adjust the environment or terrain.')
    : failure?.status === 'square-required' ? t('Escolha um mapa de grade quadrada para gerar a planta.', 'Choose a square-grid map to generate a layout.')
    : failure ? t('Nenhuma planta respeitou estas restrições. Ajuste a geometria ou a composição.', 'No layout satisfies these constraints. Adjust the geometry or composition.')
    : undefined
  const recipe = recipeFor(layout.environment,layout.variant)
  const laurewind = recipe?.profile === 'Laurewind'
  const sanctuary = recipe?.sanctuary
  const settingOptions:OptionLabels = Object.fromEntries(Object.entries(environments).filter(([id])=>
    (recipeFor(id)?.profile==='Laurewind')===laurewind && !recipeFor(id)?.sanctuary))
  if(laurewind){
    settingOptions.oneTemple=['Templo','Temple']
    settingOptions.oneShrine=['Santuário','Shrine']
  }
  const themes = Object.fromEntries(recipeIds.filter(id=>recipeFor(id)?.sanctuary===sanctuary)
    .map(id=>[id,recipeFor(id)!.name]))
  const selectEnvironment = (environment:GmLayoutControls['environment']) =>
    change({environment, variant:undefined,columns:undefined,rows:undefined,occasion:undefined,activity:undefined,
      atmosphere:environment==='tavern' || recipeFor(environment) ? 'calm' : undefined})
  const light=naturalLight(layout)
  const furnished = recipe || layout.environment === 'tavern'
  const findControls = mode !== 'enemies' && !useExisting && <div className="gm-find-controls">
    {(['loot','traps'] as const).map(key=>{
      const label=key==='loot'?t('Tesouros e achados','Treasure and finds'):t('Armadilhas','Traps')
      return <div key={key} className="field">
        <span>{label} · {odds[key]}%</span>
        <Segments label={label} labels={frequencies} value={discoveries[key]} onChange={choice=>{
          const settings={...discoveries,[key]:choice}
          setDiscoveries(settings)
          if (preview && !outOfDate && !copiedMap && seed!==undefined) {
            const finds=generateDiscoveries(preview.board,layout.environment,settings,gmLayerSeed(seed,0,5),gmLayerSeed(seed,0,6),language==='en')
            setResult({...preview, board:{...preview.board, discoveries:finds.length?finds:undefined}})
          }
        }}/>
      </div>
    })}
    <small>{t('Chances por ambiente, ajustadas ao local. São opções do gerador.','Per-map chances adjusted for the site. These are generator settings.')}</small>
  </div>
  const shownRegenerations = preview && (Object.keys(layers) as (keyof typeof layers)[]).filter((layer) =>
    (!furnished || layer === 'positions' || layer === 'composition') &&
    (preview.diagnostics || layer === 'composition') &&
    (mode === 'full' || mode === 'geometry' && (layer === 'obstacles' || layer === 'terrain') || mode === 'enemies' && layer === 'composition'))
  const referenceParty = !selectedHeroes.some(({ archived, hp }) => !archived && hp !== 0)
    && !(useExisting && source.tokens.some(({ heroId }) => heroId !== undefined))

  return <PlayDialog title={t('Gerar encontro tático', 'Generate tactical encounter')}
    className={`gm-refined-dialog gm-tactical-builder${step === 'preview' ? ' gm-tactical-builder-preview' : ''}`}
    open wide onClose={onClose} footer={<div className="gm-generation-footer">
      {running ? <p className="gm-generation-feedback" role="status">{t('Gerando prévia…', 'Generating preview…')}</p>
        : error ? <Toast severity="error">{error}</Toast>
          : step === 'settings' && invalidSetup ? <p className="gm-generation-feedback" role="status">{invalidSetup}</p> : null}
      <div className="gm-generation-actions">
        {running && <button type="button" className="gm-button" onClick={()=>{
          pending.current?.abort()
          pending.current=undefined
          setRunning(false)
        }}>{t('Cancelar geração','Cancel generation')}</button>}
        {step === 'settings' ? <>
          {preview && <button className="gm-button" type="button" disabled={running} onClick={() => setStep('preview')}>
            {t('Ver última prévia', 'View last preview')}</button>}
          <button className="button" type="submit" form={formId} disabled={running || !!invalidSetup}>
            {t('Gerar prévia', 'Generate preview')}</button>
        </> : <>
          <button className="gm-button" type="button" disabled={running} onClick={() => setStep('settings')}>
            {t('Ajustar configuração', 'Edit settings')}</button>
          {preview?.status === 'ready' && <button className="button" disabled={!name.trim() || running || outOfDate}
            type="button" onClick={publish}>{t('Criar novo encontro', 'Create new encounter')}</button>}
        </>}
      </div>
    </div>}>
    <form id={formId} className="gm-generation-settings" hidden={step !== 'settings'} aria-busy={running}
      onSubmit={(event) => {
        event.preventDefault()
        if (!running && !invalidSetup) void generate()
      }} onInvalidCapture={(event) => {
        const details = (event.target as HTMLElement).closest('details')
        if (details) details.open = true
      }}>
      <h3 ref={settingsHeading} tabIndex={-1} className="sr-only">{t('Configuração da geração', 'Generation settings')}</h3>
      <fieldset className="gm-generation-section gm-generation-mode" disabled={running}>
        <legend>{t('O que gerar', 'What to generate')}</legend>
        <Segments label={t('Modo de geração', 'Generation mode')} labels={modes} value={mode} onChange={setMode} />
      </fieldset>

      {mode !== 'geometry' && <fieldset className="gm-generation-section" disabled={running}>
        <legend>{t('Inimigos', 'Enemies')}</legend>
        <Segments label={t('Composição', 'Composition')} labels={compositionModes} value={budgetMode ? 'budget' : 'manual'}
          onChange={(value) => setBudgetMode(value === 'budget')} />
        {budgetMode ? <div className="gm-generation-fields">
          <label className="field">{t('Orçamento máximo de ameaça (TL)', 'Maximum Threat Level budget (TL)')}
            <input inputMode="decimal" value={budgetText} onChange={(event) => setBudgetText(event.currentTarget.value)} />
          </label>
          <Options label={t('Arquétipo', 'Archetype')} labels={patterns} value={composition.pattern}
            onChange={(pattern) => changeComposition({ pattern })} />
        </div> : <div className="gm-generation-manual">
          {roster.map((row, i) => <div key={i} className="gm-generation-creature">
            <CreatureChoice label={t('Criatura', 'Creature')} value={row.profileId}
              onChange={(profileId) => changeOrder(i, { profileId, variant: 0 })} />
            <NumberOption label={t('Quantidade', 'Quantity')} value={row.copies || undefined}
              min={1} max={gmCompositionLimit} onChange={(copies) => changeOrder(i, { copies: copies ?? 0 })} />
            {creatureVariants(gmEncounterCreatureById.get(row.profileId)!).length > 1 &&
              <ChoiceField label={t('Variante', 'Variant')} className="field"><Selection value={row.variant}
                onChange={(id) => changeOrder(i, { variant: Number(id) })}>
                {creatureVariants(gmEncounterCreatureById.get(row.profileId)!).map((entry, variant) =>
                  <ChoiceOption key={variant} value={variant}>{entry.size} · {entry.hp} {t('PV', 'HP')} · {creatureThreat(row.profileId, variant, language)}</ChoiceOption>)}
              </Selection></ChoiceField>}
            {gmReferenceProfileById.get(row.profileId)?.stats['# Appearing'] &&
              <small className="gm-generation-number-appearing">{t('Quantidade encontrada', 'Number appearing')} · {gmReferenceProfileById.get(row.profileId)!.stats['# Appearing']}</small>}
            {roster.length > 1 && <button className="gm-button" type="button"
              onClick={() => setRoster((rows) => rows.filter((_, n) => n !== i))}>{t('Retirar', 'Remove')}</button>}
          </div>)}
          <button className="gm-button" type="button" disabled={creatureTotal >= gmCompositionLimit || roster.length >= gmCompositionLimit}
            onClick={() => setRoster((rows) => [...rows, { profileId: 'archer', copies: 1, variant: 0 }])}>
            {t('Adicionar criatura', 'Add creature')}</button>
        </div>}
        {(budgetMode || mode === 'full') && <details className="gm-generation-disclosure">
          <summary>{budgetMode ? mode === 'full' ? t('Filtros e formação', 'Filters and formation') : t('Filtros da composição', 'Composition filters')
            : t('Formação dos inimigos', 'Enemy formation')}</summary>
          {budgetMode && <p className="gm-generation-budget-note">{t('O orçamento limita a soma de TL. O terreno e as possibilidades do encontro também importam.',
            'The budget caps total TL. Terrain and options within the encounter also matter.')}</p>}
          <div className="gm-generation-fields">
            {budgetMode && <>
              <Options label={t('Família', 'Family')} value={composition.family} optional={t(...auto)}
                labels={familyLabels} onChange={(family) => changeComposition({ family: family || undefined })} />
              <Options label={t('Habitat', 'Habitat')} value={composition.habitat} labels={habitats} optional={t(...auto)}
                onChange={(habitat) => changeComposition({ habitat: habitat || undefined })} />
              <CreatureChoice label={t('Criatura obrigatória', 'Required creature')} value={composition.required} optional={t('Nenhuma', 'None')}
                onChange={(required) => changeComposition({ required: required || undefined })} />
              <CreatureChoice label={t('Excluir criatura', 'Exclude creature')} optional={t('Selecionar', 'Select')} onChange={(id) => {
                const excluded = [...new Set([...(composition.excluded ?? []), id])].filter(Boolean).slice(0, gmCompositionLimit)
                changeComposition({ excluded })
              }} />
              {!!composition.excluded?.length && <div className="gm-generation-exclusions">
                {composition.excluded.map((id) => <button key={id} className="gm-button" type="button" onClick={() =>
                  changeComposition({ excluded: composition.excluded?.filter((item) => item !== id) })}>
                  {t('Reincluir', 'Include again')} · {displayName(language, gmEncounterCreatureById.get(id)!)}</button>)}
              </div>}
              <NumberOption label={t('Mínimo de criaturas', 'Minimum creatures')} value={composition.min}
                min={1} max={gmCompositionLimit} placeholder={t(...auto)} onChange={(min) => changeComposition({ min })} />
              <NumberOption label={t('Máximo de criaturas', 'Maximum creatures')} value={composition.max}
                min={1} max={gmCompositionLimit} placeholder={t(...auto)} onChange={(max) => changeComposition({ max })} />
            </>}
            {mode === 'full' && <Options label={t('Formação dos inimigos', 'Enemy formation')} labels={formations}
              value={layout.formation ?? 'auto'} onChange={(formation) => change({ formation })} />}
          </div>
        </details>}
      </fieldset>}

      <fieldset className="gm-generation-section gm-generation-terrain" disabled={running}>
        <legend>{mode === 'enemies' ? t('Habitat e mapa', 'Habitat and map') : t('Mapa', 'Map')}</legend>
        <GmOffline />
        <div className="gm-generation-fields">
          <Options label={t('Cenário','Setting')} labels={{generic:['Fantasia','Fantasy'],laurewind:['Laurewind','Laurewind']}}
            value={laurewind?'laurewind':'generic'} onChange={setting=>selectEnvironment(setting==='laurewind'?'caravan':'room')} />
          <Options label={t('Ambiente', 'Environment')} labels={settingOptions}
            value={sanctuary==='temple'?'oneTemple':sanctuary==='shrine'?'oneShrine':layout.environment} onChange={selectEnvironment} />
          {sanctuary && <Options label={t('Tradição','Tradition')} labels={themes}
            value={layout.environment} onChange={selectEnvironment} />}
          {!useExisting && mode!=='enemies' && (layout.environment==='woodlandCamp'||layout.environment==='sailingShip') &&
            <label className="gm-generation-copy"><input type="checkbox" checked={!!layout.variant}
              onChange={event=>change({variant:event.target.checked ? layout.environment==='woodlandCamp'?'snow':'fishing' : undefined})} />
              {layout.environment==='woodlandCamp'?t('Acampamento nevado','Snowy campsite'):t('Barco de pesca','Fishing boat')}</label>}
          {mode === 'full' && <Options label={t('Distância inicial', 'Starting distance')} labels={distances}
            value={distance} onChange={setDistance} />}
        </div>
        {mode !== 'enemies' && !useExisting && <div className="field">
          <span>{t('Tamanho', 'Size')}</span>
          <Segments label={t('Tamanho', 'Size')} labels={sizes} value={size} onChange={setSize} />
        </div>}
        {mode !== 'enemies' && !useExisting && furnished && <details className="gm-generation-disclosure">
          <summary>{t('Atividade e atmosfera','Activity and atmosphere')}</summary>
          <div className="gm-fields">
            <Options label={t('Moradores','Residents')} value={layout.activity??'empty'} onChange={activity=>change({activity})}
              labels={{empty:['Sem moradores','No residents'],opening:['Abertura','Opening'],peak:['Movimentado','Peak hours'],closing:['Encerramento','Closing']}} />
            <Options label={t('Atmosfera do local','Local atmosphere')} value={layout.atmosphere??'still'} onChange={atmosphere=>change({atmosphere})}
              labels={{still:['Sem efeitos','Still'],calm:['Tranquilo','Calm'],lively:['Animado','Lively']}} />
            <Options label={t('Ocasião','Occasion')} value={layout.occasion??'ordinary'} onChange={occasion=>change({occasion})}
              labels={{ordinary:['Dia comum','Ordinary day'],interrupted:['Depois da confusão','After the commotion'],
                ...(layout.environment==='tavern' ? {performance:['Apresentação','Performance'] as [string,string]} : {})}} />
          </div>
        </details>}
        {mode !== 'enemies' && !useExisting && <div className="field gm-natural-light" data-ambient={light}>
          <span>{t('Luz natural','Natural light')}</span>
          <Segments label={t('Luz natural','Natural light')} value={light} onChange={ambient=>change({ambient})}
            labels={{lit:['Luz plena','Full daylight'],dim:['Luz limitada','Limited light'],dark:['Escuridão total','Total darkness']}}/>
          <small>{light==='lit'?t('Dia claro. Tochas não alteram a luz natural.','Bright day. Torches have no effect in daylight.')
            :light==='dim'?t('Entardecer, interiores ou entrada de caverna. O fogo se destaca na penumbra.','Dusk, interiors or cave entrances. Firelight stands out in the half-light.')
            :t('Sem luz natural. Só fontes acesas iluminam o mapa. Use Inspecionar para acendê-las.','No natural light. Only active sources light the map. Use Inspect to light them.')}</small>
        </div>}
        {findControls}
        <label className="gm-generation-copy"><input type="checkbox" checked={useExisting} onChange={(event) => setUseExisting(event.currentTarget.checked)} />
          {t('Copiar o mapa atual para o novo encontro', 'Copy the current map into the new encounter')}</label>
        {mode !== 'enemies' && !useExisting && <details className="gm-generation-disclosure">
          <summary>{t('Geometria e terreno', 'Geometry and terrain')}</summary>
          <div className="gm-generation-fields">
            {furnished && <>
              <NumberOption label={t('Colunas','Columns')} min={recipe?.min[0]??14} max={gmLimits.maxGrid}
                value={layout.columns} placeholder={t(...auto)} onChange={columns=>change({columns})} />
              <NumberOption label={t('Linhas','Rows')} min={recipe?.min[1]??11} max={gmLimits.maxGrid}
                value={layout.rows} placeholder={t(...auto)} onChange={rows=>change({rows})} />
              <Options label={t('Densidade','Density')} value={layout.furnishing??'auto'} labels={{auto,sparse:['Esparso','Sparse'],normal:['Normal','Normal'],dense:['Denso','Dense']}}
                onChange={furnishing=>change({furnishing:furnishing==='auto'?undefined:furnishing})} />
            </>}
            {recipe ? <p>{t(...recipe.name)} v{recipe.version} · {t('A semente define o terreno e os objetos.',
              'The seed sets the terrain and scenery.')}</p> : furnished ? <p>{t('Taverna','Tavern')} v{tavernVersion} · {t('A semente define a planta, o mobiliário e a entrada.',
              'The seed determines the floor plan, furniture and entrance.')}</p> : <>
            <Options label={t('Formato', 'Shape')} labels={shapes} value={layout.shape ?? 'auto'} onChange={(shape) => change({ shape })} />
            <NumberOption label={t('Seções', 'Sections')} value={layout.sections} min={1} max={5} placeholder={t(...auto)}
              onChange={(sections) => change({ sections })} />
            <Options label={t('Paredes externas', 'Outer walls')} labels={walls} value={layout.outerWalls ?? 'auto'}
              onChange={(outerWalls) => change({ outerWalls })} />
            <NumberOption label={t('Entradas', 'Entrances')} value={layout.entrances} min={0} max={6} placeholder={t(...auto)}
              onChange={(entrances) => change({ entrances })} />
            <Options label={t('Obstáculos', 'Obstacles')} labels={density} value={layout.obstacles ?? 'auto'}
              onChange={(obstacles) => change({ obstacles })} />
            <Options label={t('Distribuição de barreiras', 'Barrier distribution')} labels={barriers} value={layout.barriers ?? 'auto'}
              onChange={(barriers) => change({ barriers })} />
            <Options label={t('Terreno especial', 'Special terrain')} labels={density} value={layout.terrainDensity ?? 'auto'}
              onChange={(terrainDensity) => change({ terrainDensity })} />
            <Options label={t('Tipo de terreno', 'Terrain type')} labels={terrain} value={layout.terrainType ?? 'auto'}
              onChange={(terrainType) => change({ terrainType })} />
            </>}
            <Options label={t('Chegada dos protagonistas', 'Hero arrival')} labels={arrivals}
              value={layout.arrival ?? 'auto'} onChange={(arrival) => change({ arrival })} />
          </div>
        </details>}
      </fieldset>

      {mode === 'full' && <fieldset className="gm-generation-section" disabled={running}>
        <legend>{t('Protagonistas', 'Heroes')}</legend>
        <div className="gm-generation-party-heading">
          <span>{selectedHeroes.length === 1 ? t('1 selecionado', '1 selected') : t(`${selectedHeroes.length} selecionados`, `${selectedHeroes.length} selected`)}</span>
          {selectedHeroes.some(({ level }) => level != null) && <small>{t('Soma dos níveis conhecidos', 'Sum of known levels')} ·
            {' '}{selectedHeroes.reduce((total, { level }) => total + (level ?? 0), 0)}</small>}
          {referenceParty && <small>{t('3 protagonistas de referência', '3 reference heroes')}</small>}
          {!selectedHeroes.length && !referenceParty && <small>{t('Posições atuais preservadas', 'Current positions preserved')}</small>}
        </div>
        {!!heroes.length && <div className="gm-generation-party">{heroes.map((hero) =>
          <label key={hero.id}>
            <input type="checkbox" checked={party.has(hero.id)} disabled={!party.has(hero.id) && party.size >= partyLimit}
              onChange={(event) => {
                const next = new Set(party)
                if (event.currentTarget.checked) next.add(hero.id)
                else next.delete(hero.id)
                setParty(next)
              }} />
            <GmAvatar {...hero} /><span>{heroLabel(hero, heroes)}</span>
          </label>)}</div>}
      </fieldset>}

      <fieldset className="gm-generation-section gm-generation-reproducibility" disabled={running}>
        <details className="gm-generation-disclosure">
          <summary>{t('Semente e reprodução', 'Seed and reproducibility')}</summary>
          <div className="gm-generation-seed">
            <NumberOption label={t('Semente', 'Seed')} value={seed} min={0} max={0xffffffff} onChange={setSeed} />
            <button type="button" className="gm-button" onClick={() => setSeed(randomSeed())}>{t('Nova semente', 'New seed')}</button>
          </div>
        </details>
      </fieldset>
    </form>

    {preview && board && <section className="gm-generation-preview" aria-label={t('Prévia tática', 'Tactical preview')}
      hidden={step !== 'preview'} aria-busy={running}>
      <h3 ref={previewHeading} tabIndex={-1} className="gm-private-preview">
        {t('Prévia tática', 'Tactical preview')} · {t('Só o Mestre', 'GM only')}
      </h3>
      {outOfDate && <p className="gm-generation-notice" role="status">{t('A configuração mudou. Gere uma nova prévia ou regenere a camada ajustada.',
        'Settings changed. Generate a new preview or regenerate the layer you adjusted.')}</p>}
      {preview.status === 'review' && <p className="gm-generation-notice warning" role="alert">{t(
        'Revise a mobilidade. Ajuste o mapa ou regenere as posições antes de criar o encontro.',
        'Review mobility. Adjust the map or regenerate positions before creating the encounter.')}</p>}
      <div className="gm-generation-preview-layout">
        {(preview.diagnostics || copiedMap) && <div className="gm-generation-map">
          <div className="gm-generation-map-controls">
            <span>{board.columns} × {board.rows} · {copiedMap || !preview.diagnostics ? t('Mapa existente', 'Existing map')
              : t(shapes[preview.diagnostics.shape][0], shapes[preview.diagnostics.shape][1])}</span>
            {!!board.tokens.some(({ kind }) => kind !== 'object') &&
              <ChoiceField className="field" label={t('Sobreposição de movimento', 'Movement overlay')}>
                <Selection value={reference ?? ''} disabled={running} onChange={(id) => {
                  setReference(id ? Number(id) : undefined); setReferenceMode(undefined)
                }}>
                  <ChoiceOption value="">{t('Ocultar', 'Hide')}</ChoiceOption>
                  {board.tokens.filter(({ kind }) => kind !== 'object').map(({ id, name }) => <ChoiceOption key={id} value={id}>{name}</ChoiceOption>)}
                </Selection>
              </ChoiceField>}
          </div>
          <GmMap key={`${board.columns}:${board.rows}`} encounter={board} heroes={simulated} previewOnly
            highlights={highlights} onPreviewCell={selecting ? point=>{
              if (corner) {
                setRegion({start:corner,end:point})
                setCorner(undefined)
                setSelecting(false)
              } else setCorner(point)
              return true
            } : undefined}
            selected={reference} movementCells={movementArea} onInspectionMode={setReferenceMode}
            onLock={running ? undefined : toggleLock} locked={({ id }) => locked.has(id)}
            edit={() => undefined} onSelect={() => undefined} onPlace={() => undefined} cancelPlacement={() => undefined}
            onHeroAppearance={() => undefined} saveUnderlay={() => false} />
        </div>}
        <aside className="gm-generation-result" aria-label={t('Resultado', 'Result')}>
          {mode !== 'enemies' && <section className="gm-generation-result-group">
            <h4>{t('Oculto · Mestre','Hidden · GM')}</h4>
            {board.discoveries?.length ? board.discoveries.map(d=><span key={d.id}>{d.x+1}, {d.y+1} · {d.title}</span>)
              : <small>{t('Nenhuma descoberta','No discoveries')}</small>}
            {findControls && <details className="gm-generation-disclosure">
              <summary>{t('Ajustar tesouros e armadilhas', 'Adjust treasure and traps')}</summary>
              <fieldset disabled={running || outOfDate}>{findControls}</fieldset>
            </details>}
          </section>}
          {!!residents && <small>{t('Moradores','Residents')}: {residents}</small>}
          {!!enemyCount && <section className="gm-generation-result-group">
            <h4>{t('Inimigos', 'Enemies')}</h4>
            <strong className="gm-generation-hp">{t('TL efetivo', 'Effective TL')} ·
              {' '}{preview.usedTl === null ? t('indisponível', 'unavailable') : displayThreat(gmThreatUnits(preview.usedTl)!, language)}</strong>
            <small>{enemyCount} {t('criaturas', 'creatures')}</small>
            {preview.budgetTl !== undefined && <>
              <small>{t('TL máximo solicitado', 'Requested maximum TL')} · {displayThreat(gmThreatUnits(preview.budgetTl)!, language)}</small>
              {preview.usedTl !== null && <small>{t('TL restante', 'Remaining TL')} ·
                {' '}{displayThreat(gmThreatUnits(preview.budgetTl)! - gmThreatUnits(preview.usedTl)!, language)}</small>}
            </>}
            {preview.archetype && preview.archetype in patterns &&
              <small>{t(patterns[preview.archetype as keyof typeof patterns][0], patterns[preview.archetype as keyof typeof patterns][1])}</small>}
            {enemyCount > 6 ? <details className="gm-generation-disclosure">
              <summary>{t(`Ver ${enemyCount} inimigos`, `View ${enemyCount} enemies`)}</summary>
              <EnemyList board={board} />
            </details> : <EnemyList board={board} />}
          </section>}
          {!!(shownRegenerations?.length || furnished && !copiedMap && mode!=='enemies') && <section className="gm-generation-result-group">
            <h4>{t('Regenerar', 'Regenerate')}</h4>
            {!!(preview.diagnostics || copiedMap) && <small>{locked.size} {locked.size === 1
              ? t('elemento preservado', 'preserved element') : t('elementos preservados', 'preserved elements')}</small>}
            {furnished && !copiedMap && mode!=='enemies' && <details className="gm-generation-disclosure">
              <summary>{t('Área e grupos','Area and groups')}</summary>
              <label><input type="checkbox" checked={groupPin} disabled={running} onChange={event=>setGroupPin(event.target.checked)}/>
                {t('Fixar mobiliário junto','Pin furniture together')}</label>
              <button type="button" className="gm-button" disabled={running || outOfDate} aria-pressed={selecting}
                onClick={()=>{setSelecting(!selecting);setCorner(undefined)}}>
                {selecting ? t('Cancelar seleção','Cancel selection') : t('Selecionar área','Select area')}</button>
              {selecting && <small role="status">{corner ? t('Canto oposto','Opposite corner') : t('Primeiro canto','First corner')}</small>}
              {region && <button type="button" className="gm-button" onClick={()=>{setRegion(undefined);setStageConflict(false)}}>
                {t('Limpar área','Clear area')} · {Math.abs(region.end.x-region.start.x)+1} × {Math.abs(region.end.y-region.start.y)+1}</button>}
            </details>}
            <div className="gm-generation-regenerate">
              {shownRegenerations?.map((layer) => <button key={layer} type="button" className="gm-button" disabled={running || !!invalidSetup || selecting || !!region}
                aria-label={`${t('Regenerar', 'Regenerate')} · ${t(layers[layer][0], layers[layer][1])}`}
                onClick={() => void generate(layer)}>{t(layers[layer][0], layers[layer][1])}</button>)}
              {furnished && !copiedMap && mode!=='enemies' && <>
                <button type="button" className="gm-button" disabled={running||outOfDate||selecting} onClick={()=>changeStage('furnishings')}>{t('Suprimentos','Supplies')}</button>
                {board.tokens.some(token=>token.scenery==='table') && <button type="button" className="gm-button" disabled={running||outOfDate||selecting} onClick={()=>changeStage('dining')}>{t('Reorganizar mesas','Rearrange tables')}</button>}
                {!!residents && <button type="button" className="gm-button" disabled={running||outOfDate||selecting} onClick={()=>changeStage('residents')}>{t('Moradores','Residents')}</button>}
                {board.atmosphere && <button type="button" className="gm-button" disabled={running||outOfDate||selecting||!!region} onClick={()=>changeStage('atmosphere')}>{t('Atmosfera','Atmosphere')}</button>}
                {previousStage && <button type="button" className="gm-button" disabled={running||outOfDate} onClick={()=>{
                  setResult({...preview,board:previousStage.board})
                  setRevision(previousStage.revision)
                  setLocked(previousStage.locked)
                  setPreviousStage(undefined)
                  setStageConflict(false)
                }}>{t('Desfazer mudança','Undo change')}</button>}
              </>}
            </div>
            {stageConflict && <small role="status">{t('Nenhuma alternativa livre. Revise os elementos preservados.', 'No free alternative. Check the pinned elements.')}</small>}
          </section>}
          {preview.status === 'ready' && <label className="field">{t('Nome do novo encontro', 'New encounter name')}
            <input value={name} onChange={(event) => setName(event.currentTarget.value)} maxLength={gmLimits.name} /></label>}
        </aside>
      </div>
    </section>}
  </PlayDialog>
}
