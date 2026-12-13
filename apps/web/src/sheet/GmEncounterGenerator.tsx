import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { creatureEncounterHp, creatureVariants, gmEncounterCreatureById, gmEncounterCreatures } from '@vagabond/rulebook/gm-creatures'
import { gmCompositionFamilies, gmCompositionLimit } from '@vagabond/domain/gm-enemy-composition'
import type { GmCompositionRequest, GmCreatureOrder } from '@vagabond/domain/gm-enemy-composition'
import type { GmLayoutControls } from '@vagabond/domain/gm-encounter-layout'
import { gmRepresentativeHeroes } from '@vagabond/domain/gm-generation-party'
import { gmHeroForm } from '@vagabond/domain/gm-druid'
import { gmMovementCells, gmParticipantMovement } from '@vagabond/domain/gm-movement'
import { gmLimits } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmHero, GmToken } from '@vagabond/domain/gm-table'
import type { GmTacticalDraftRequest, GmTacticalDraftResult } from '@vagabond/domain/gm-tactical-draft'
import { cloud } from '../cloud/api'
import { GmMap } from './GmMap'
import { PlayDialog } from './PlayDialog'
import { ChoiceField, ChoiceOption, Selection } from './Selection'
import { displayName, useLanguage, useT } from './language'
import './gm-encounter-generator.css'

type OptionLabels = Record<string, readonly [string, string]>
const environments = {
  room: ['Sala simples', 'Simple room'], hall: ['Salão', 'Hall'], corridor: ['Corredor', 'Corridor'],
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
const modes = { full: ['Encontro completo', 'Full encounter'], geometry: ['Só geometria', 'Geometry only'], enemies: ['Só inimigos', 'Creatures only'] } as const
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

const creatures = gmEncounterCreatures.filter((profile) => creatureEncounterHp(profile, 0) !== undefined)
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
    {creatures.map((profile) => <ChoiceOption key={profile.id} value={profile.id}>{displayName(language, profile)}</ChoiceOption>)}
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
  const [useExisting, setUseExisting] = useState(false)
  const [budgetMode, setBudgetMode] = useState(true)
  const [composition, setComposition] = useState<GmCompositionRequest>({ budget: 36, pattern: 'auto' })
  const [seed, setSeed] = useState<number | undefined>(randomSeed)
  const [name, setName] = useState(t('Encontro gerado', 'Generated encounter'))
  const [failure, setFailure] = useState<GmTacticalDraftResult | 'error'>()
  const [generatedFrom, setGeneratedFrom] = useState<string>()
  const [copiedMap, setCopiedMap] = useState(false)
  const configuration = JSON.stringify([size, seed, distance, mode, layout, roster, composition, budgetMode, useExisting, [...party]])
  const [result, setResult] = useState<GmTacticalDraftResult | 'error'>()
  const [running, setRunning] = useState(false)
  const [revision, setRevision] = useState(0)
  const [locked, setLocked] = useState<Set<number>>(() => new Set())
  const [reference, setReference] = useState<number>()
  const [referenceMode, setReferenceMode] = useState<GmToken['movementMode']>()
  const settings = useRef<HTMLDetailsElement>(null)
  const pending = useRef<AbortController>(undefined)
  useEffect(() => () => pending.current?.abort(), [])
  const selectedHeroes = useMemo(() => heroes.filter(({ id }) => party.has(id)), [heroes, party])
  const preview = result && result !== 'error' && 'board' in result && result.board ? result : undefined
  const simulated = useMemo(() => preview?.representative ? gmRepresentativeHeroes() : selectedHeroes,
    [preview?.representative, selectedHeroes])
  const outOfDate = !!preview && generatedFrom !== configuration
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
  const changeComposition = (patch: Partial<GmCompositionRequest>) => setComposition((current) => ({ ...current, ...patch }))
  const creatureTotal = roster.reduce((sum, { copies }) => sum + copies, 0)
  const generate = async (event?: FormEvent<HTMLFormElement>, regenerate?: GmTacticalDraftRequest['regenerate']) => {
    event?.preventDefault()
    if (pending.current || seed === undefined) return
    const job = new AbortController()
    pending.current = job
    setRunning(true)
    setFailure(undefined)
    const iteration = regenerate ? revision + 1 : 0
    const previous = regenerate ? preview?.board : useExisting ? source : undefined
    const snapshot = previous ? serializable(previous) : undefined
    try {
      const draft = await cloud<GmTacticalDraftResult>('/tactics/generate', { method: 'POST', signal: job.signal, data: {
        seed, size, distance, mode, layout, heroes: selectedHeroes, locale: language, useExisting, source: snapshot, regenerate,
        revision: iteration, locked: regenerate ? [...locked] : [],
        ...(mode === 'geometry' ? {} : budgetMode ? { composition } : { manual: roster }),
      } satisfies GmTacticalDraftRequest })
      if ('board' in draft && draft.board) {
        setResult(draft)
        setGeneratedFrom(configuration)
        if (!regenerate) setCopiedMap(useExisting)
        setRevision(iteration)
        if (!regenerate) setLocked(new Set())
        const pawn = draft.board.tokens.find(({ id }) => id === reference && regenerate)
          ?? draft.board.tokens.find(({ kind }) => kind === 'hero') ?? draft.board.tokens.find(({ kind }) => kind === 'enemy')
        setReference(pawn?.id)
        setReferenceMode(undefined)
        settings.current?.removeAttribute('open')
      } else setFailure(draft)
    } catch {
      if (!job.signal.aborted) setFailure('error')
    } finally {
      if (!job.signal.aborted) setRunning(false)
      pending.current = undefined
    }
  }
  const publish = () => {
    if (!board || preview?.status !== 'ready' || outOfDate || !name.trim()) return
    const tokens = preview.representative ? board.tokens.map((token): GmToken => token.kind !== 'hero' ? token :
      { ...token, heroId: undefined, kind: 'object', symbol: 'flag', mapRole: 'start', name: '' }) : board.tokens
    onCreate({ ...board, name: name.trim(), tokens, heroIds: preview.representative ? [] : board.heroIds })
  }
  const toggleLock = ({ id }: GmToken) => setLocked((before) => {
    const next = new Set(before)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })
  const changeOrder = (index: number, patch: Partial<GmCreatureOrder>) =>
    setRoster((orders) => orders.map((order, i) => i === index ? { ...order, ...patch } : order))

  return <PlayDialog title={t('Gerar encontro tático', 'Generate tactical encounter')} className="gm-refined-dialog gm-tactical-builder"
    open wide onClose={onClose} footer={preview?.status === 'ready' &&
      <button className="button" disabled={!name.trim() || running || outOfDate} type="button" onClick={publish}>
        {t('Criar novo encontro', 'Create new encounter')}</button>}>
    <div className="gm-generation" aria-busy={running}>
      <form onSubmit={generate}>
        <details ref={settings} className="gm-generation-disclosure" open>
          <summary>{t('Configuração da geração', 'Generation settings')}</summary>
          <fieldset className="gm-generation-settings" disabled={running}>
            <div className="gm-generation-settings-row">
              <Options label={t('Gerar', 'Generate')} labels={modes} value={mode} onChange={setMode} />
              {mode !== 'geometry' && <Options label={t('Composição', 'Composition')} labels={{ budget: ['Por orçamento de PV', 'By HP budget'],
                manual: ['Manual', 'Manual'] }} value={budgetMode ? 'budget' : 'manual'}
                onChange={(value) => setBudgetMode(value === 'budget')} />}
              <NumberOption label={t('Semente', 'Seed')} value={seed} min={0} max={0xffffffff} onChange={setSeed} />
            </div>
            <div className="gm-generation-settings-row">
              <Options label={t('Ambiente', 'Environment')} labels={environments} value={layout.environment} onChange={(environment) => change({ environment })} />
              {mode !== 'enemies' && <Options label={t('Tamanho', 'Size')} labels={sizes} value={size} onChange={setSize} />}
              {mode !== 'enemies' && <Options label={t('Distância inicial', 'Starting distance')} labels={distances} value={distance} onChange={setDistance} />}
            </div>
            {mode !== 'geometry' && (budgetMode ?
              <div className="gm-generation-settings-row">
                <NumberOption label={t('Orçamento máximo de PV', 'Maximum HP budget')} value={composition.budget} min={1} max={gmLimits.number}
                  onChange={(budget) => changeComposition({ budget: budget ?? 0 })} />
                <Options label={t('Arquétipo', 'Archetype')} labels={patterns} value={composition.pattern}
                  onChange={(pattern) => changeComposition({ pattern })} />
                <small>{t('PV limita a composição. A dificuldade depende do encontro.', 'HP limits composition. Difficulty depends on the encounter.')}</small>
              </div> : <>
                {roster.map((row, i) => <div key={i} className="gm-generation-creature">
                  <CreatureChoice label={t('Criatura', 'Creature')} value={row.profileId}
                    onChange={(profileId) => changeOrder(i, { profileId, variant: 0 })} />
                  {creatureVariants(gmEncounterCreatureById.get(row.profileId)!).length > 1 &&
                    <ChoiceField label={t('Variante', 'Variant')} className="field"><Selection value={row.variant}
                      onChange={(id) => changeOrder(i, { variant: Number(id) })}>
                      {creatureVariants(gmEncounterCreatureById.get(row.profileId)!).map((entry, variant) =>
                        <ChoiceOption key={variant} value={variant}>{entry.size} · {entry.hp} {t('PV', 'HP')}</ChoiceOption>)}
                    </Selection></ChoiceField>}
                  <NumberOption label={t('Quantidade', 'Quantity')} value={row.copies || undefined}
                    min={1} max={gmCompositionLimit} onChange={(copies) => changeOrder(i, { copies: copies ?? 0 })} />
                  {roster.length > 1 && <button className="gm-button" type="button" onClick={() => setRoster((rows) => rows.filter((_, n) => n !== i))}>
                    {t('Retirar', 'Remove')}</button>}
                </div>)}
                <button className="gm-button" type="button" disabled={creatureTotal >= gmCompositionLimit || roster.length >= gmCompositionLimit}
                  onClick={() => setRoster((rows) => [...rows, { profileId: 'archer', copies: 1, variant: 0 }])}>
                  {t('Adicionar criatura', 'Add creature')}</button>
              </>)}
            <label><input type="checkbox" checked={useExisting} onChange={(event) => setUseExisting(event.currentTarget.checked)} />
              {' '}{t('Copiar o mapa atual para o novo encontro', 'Copy the current map into the new encounter')}</label>
            <details>
              <summary>{t('Configurações adicionais', 'Additional settings')}</summary>
              <div className="gm-generation-settings-row">
                <Options label={t('Formato', 'Shape')} labels={shapes} value={layout.shape ?? 'auto'} onChange={(shape) => change({ shape })} />
                <NumberOption label={t('Seções', 'Sections')} value={layout.sections} min={1} max={5} placeholder={t(...auto)} onChange={(sections) => change({ sections })} />
                <Options label={t('Obstáculos', 'Obstacles')} labels={density} value={layout.obstacles ?? 'auto'} onChange={(obstacles) => change({ obstacles })} />
                <Options label={t('Terreno especial', 'Special terrain')} labels={density} value={layout.terrainDensity ?? 'auto'} onChange={(terrainDensity) => change({ terrainDensity })} />
                <Options label={t('Tipo de terreno', 'Terrain type')} labels={terrain} value={layout.terrainType ?? 'auto'} onChange={(terrainType) => change({ terrainType })} />
                <Options label={t('Paredes externas', 'Outer walls')} labels={walls} value={layout.outerWalls ?? 'auto'} onChange={(outerWalls) => change({ outerWalls })} />
                <NumberOption label={t('Entradas', 'Entrances')} value={layout.entrances} min={0} max={6} placeholder={t(...auto)} onChange={(entrances) => change({ entrances })} />
                <Options label={t('Distribuição de barreiras', 'Barrier distribution')} labels={barriers} value={layout.barriers ?? 'auto'} onChange={(barriers) => change({ barriers })} />
                <Options label={t('Formação dos inimigos', 'Enemy formation')} labels={formations} value={layout.formation ?? 'auto'} onChange={(formation) => change({ formation })} />
                <Options label={t('Chegada dos protagonistas', 'Hero arrival')} labels={arrivals} value={layout.arrival ?? 'auto'} onChange={(arrival) => change({ arrival })} />
              </div>
              {budgetMode && mode !== 'geometry' && <div className="gm-generation-settings-row">
                <Options label={t('Família', 'Family')} value={composition.family} optional={t(...auto)}
                  labels={Object.fromEntries(gmCompositionFamilies.map((family) => [family, [family, family]]))}
                  onChange={(family) => changeComposition({ family: family || undefined })} />
                <Options label={t('Habitat', 'Habitat')} value={composition.habitat} labels={habitats} optional={t(...auto)}
                  onChange={(habitat) => changeComposition({ habitat: habitat || undefined })} />
                <CreatureChoice label={t('Criatura obrigatória', 'Required creature')} value={composition.required} optional={t('Nenhuma', 'None')}
                  onChange={(required) => changeComposition({ required: required || undefined })} />
                <CreatureChoice label={t('Excluir criatura', 'Exclude creature')} optional={t('Selecionar', 'Select')} onChange={(id) => {
                  const excluded = [...new Set([...(composition.excluded ?? []), id])].filter(Boolean).slice(0, gmCompositionLimit)
                  changeComposition({ excluded })
                }} />
                {composition.excluded?.map((id) => <button key={id} className="gm-button" type="button" onClick={() =>
                  changeComposition({ excluded: composition.excluded?.filter((item) => item !== id) })}>
                  {t('Reincluir', 'Include again')} · {displayName(language, gmEncounterCreatureById.get(id)!)}</button>)}
                <NumberOption label={t('Mínimo de criaturas', 'Minimum creatures')} value={composition.min}
                  min={1} max={gmCompositionLimit} placeholder={t(...auto)} onChange={(min) => changeComposition({ min })} />
                <NumberOption label={t('Máximo de criaturas', 'Maximum creatures')} value={composition.max}
                  min={1} max={gmCompositionLimit} placeholder={t(...auto)} onChange={(max) => changeComposition({ max })} />
              </div>}
              {mode === 'full' && heroes.length > 0 && <fieldset className="gm-generation-party"><legend>{t('Protagonistas', 'Heroes')}</legend>
                {heroes.map(({ id, name }) => <label key={id}><input type="checkbox" checked={party.has(id)}
                  disabled={!party.has(id) && party.size >= partyLimit} onChange={(event) => {
                    const next = new Set(party)
                    if (event.currentTarget.checked) next.add(id)
                    else next.delete(id)
                    setParty(next)
                  }} /> {name}</label>)}
              </fieldset>}
              {mode === 'full' && party.size === 0 && <small>{t('Três fichas de referência calibram o espaço e indicam posições iniciais.',
                'Three reference characters calibrate the space and mark starting positions.')}</small>}
            </details>
            <div className="gm-generation-settings-row">
              <button type="button" className="gm-button" onClick={() => setSeed(randomSeed())}>{t('Nova semente', 'New seed')}</button>
              <button type="submit" className="button" disabled={seed === undefined || mode !== 'geometry' &&
                (budgetMode ? composition.budget < 1 : !creatureTotal || creatureTotal > gmCompositionLimit || roster.some(({ copies }) => copies < 1))}>
                {t('Gerar prévia', 'Generate preview')}</button>
            </div>
          </fieldset>
        </details>
      </form>
      {running && <p role="status">{t('O servidor está avaliando plantas e composições…', 'The server is evaluating layouts and compositions…')}</p>}
      {failure && <p role="alert">{failure === 'error' ? t('Falha ao consultar o gerador. Confira os parâmetros e tente novamente.', 'The generator request failed. Check the settings and retry.')
        : failure.status === 'needs-water' ? t('A composição exige uma região aquática.', 'The composition needs an aquatic region.')
        : failure.status === 'no-composition' || failure.status === 'conflicting-constraints'
          ? t('O orçamento e as restrições não permitem uma composição compatível.', 'The budget and filters allow no compatible composition.')
          : failure.status === 'square-required' ? t('O gerador tático utiliza grade quadrada.', 'The tactical generator uses a square grid.')
          : t('Nenhuma planta respeitou estas restrições.', 'No layout satisfies these constraints.')}</p>}
      {preview && board && <section className="gm-generation-preview" aria-label={t('Prévia tática', 'Tactical preview')}>
        {outOfDate && <p role="status">{t('Configuração alterada. Gere uma prévia ou regenere uma camada para aplicar os ajustes.',
          'Settings changed. Generate a preview or regenerate a layer to apply the adjustments.')}</p>}
        {preview.status === 'review' && <p role="alert">{t('A planta ainda precisa de outra configuração de mobilidade.', 'The layout needs a different mobility setup.')}</p>}
        {board.enemies.length > 0 && <div className="gm-generation-roster">
          <strong>{preview.used}{preview.budget !== undefined ? ` / ${preview.budget}` : ''} {t('PV utilizados', 'HP used')}</strong>
          <span>{board.enemies.map(({ name }) => name).join(' · ')}</span>
          {preview.archetype && preview.archetype in patterns && <small>{t(patterns[preview.archetype as keyof typeof patterns][0], patterns[preview.archetype as keyof typeof patterns][1])}</small>}
        </div>}
        {(preview.diagnostics || copiedMap) && <>
          <div className="gm-generation-settings-row">
            <span>{board.columns} × {board.rows} · {copiedMap || !preview.diagnostics ? t('Mapa existente', 'Existing map')
              : t(shapes[preview.diagnostics.shape][0], shapes[preview.diagnostics.shape][1])}</span>
            {!!board.tokens.some(({ kind }) => kind !== 'object') && <ChoiceField className="field" label={t('Sobreposição de movimento', 'Movement overlay')}>
              <Selection value={reference ?? ''} onChange={(id) => { setReference(id ? Number(id) : undefined); setReferenceMode(undefined) }}>
                <ChoiceOption value="">{t('Ocultar', 'Hide')}</ChoiceOption>
                {board.tokens.filter(({ kind }) => kind !== 'object').map(({ id, name }) => <ChoiceOption key={id} value={id}>{name}</ChoiceOption>)}
              </Selection>
            </ChoiceField>}
          </div>
          <GmMap key={`${board.columns}:${board.rows}`} encounter={board} heroes={simulated} previewOnly
            selected={reference} movementCells={movementArea} onInspectionMode={setReferenceMode} onLock={toggleLock} locked={({ id }) => locked.has(id)}
            edit={() => undefined} onSelect={() => undefined} onPlace={() => undefined} cancelPlacement={() => undefined}
            onHeroAppearance={() => undefined} saveUnderlay={() => false} />
          <small>{locked.size} {locked.size === 1 ? t('elemento preservado', 'preserved element') : t('elementos preservados', 'preserved elements')}</small>
        </>}
        <div className="gm-generation-regenerate">
          {Object.entries(layers).map(([layer, label]) => (preview.diagnostics || layer === 'composition') &&
            (mode === 'full' || mode === 'geometry' && ['obstacles', 'terrain'].includes(layer) || mode === 'enemies' && layer === 'composition') &&
            <button type="button" className="gm-button" disabled={running} key={layer}
              onClick={() => void generate(undefined, layer as GmTacticalDraftRequest['regenerate'])}>
              {t('Regenerar', 'Regenerate')} · {t(label[0], label[1])}</button>)}
        </div>
        {preview.status === 'ready' && <label className="field">{t('Nome do novo encontro', 'New encounter name')}
          <input value={name} onChange={(event) => setName(event.currentTarget.value)} maxLength={gmLimits.name} /></label>}
      </section>}
    </div>
  </PlayDialog>
}
