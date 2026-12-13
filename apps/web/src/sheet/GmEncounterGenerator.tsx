import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { creatureEncounterHp, creatureVariants, gmEncounterCreatureById, gmEncounterCreatures } from '@vagabond/rulebook/gm-creatures'
import { gmGenerationEnemyLimit, gmGenerationPartyLimit } from '@vagabond/domain/gm-encounter-generation'
import type { GmGenerationRequest, GmGenerationResult } from '@vagabond/domain/gm-encounter-generation'
import { gmFormatMovement } from '@vagabond/domain/gm-path'
import { gmLimits } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmHero, GmToken } from '@vagabond/domain/gm-table'
import { GmFootprintBody } from './GmFootprintBody'
import { gmMapCells } from './gm-map-geometry'
import { initials, markerIcons } from './gm-marker-icons'
import { PlayDialog } from './PlayDialog'
import { ChoiceField, ChoiceOption, Selection } from './Selection'
import { displayName, useLanguage, useT } from './language'
import './gm-encounter-generator.css'

type Composition = { profileId: string; copies: number; variant: number }
type Preview = Extract<GmGenerationResult, { board: GmEncounter }>
const creatures = gmEncounterCreatures.filter((profile) => creatureEncounterHp(profile, 0) !== undefined)
const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]

export function GmEncounterGenerator({ heroes, onClose, onCreate }: {
  heroes: readonly GmHero[]; onClose: () => void; onCreate: (board: GmEncounter) => void
}) {
  const t = useT()
  const language = useLanguage()
  const [roster, setRoster] = useState<Composition[]>([{ profileId: 'bear', copies: 1, variant: 0 }])
  const [party, setParty] = useState(() => new Set(heroes.slice(0, gmGenerationPartyLimit).map(({ id }) => id)))
  const [size, setSize] = useState<GmGenerationRequest['size']>('medium')
  const [terrain, setTerrain] = useState<GmGenerationRequest['terrain']>('varied')
  const [distant, setDistant] = useState(false)
  const [seed, setSeed] = useState<number | ''>(randomSeed)
  const [name, setName] = useState(t('Encontro gerado', 'Generated encounter'))
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<GmGenerationResult | 'error'>()
  const [selected, setSelected] = useState<number>()
  const worker = useRef<Worker | undefined>(undefined)
  const settings = useRef<HTMLDetailsElement>(null)
  useEffect(() => () => worker.current?.terminate(), [])

  const count = roster.reduce((sum, row) => sum + row.copies, 0)
  const update = (index: number, patch: Partial<Composition>) => {
    setRoster((rows) => rows.map((row, i) => i === index ? { ...row, ...patch } : row))
    setResult(undefined)
  }
  const preview = result && result !== 'error' && result.board ? result : undefined
  const generate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (running || !count || count > gmGenerationEnemyLimit || seed === '') return
    const request: GmGenerationRequest = {
      heroes: heroes.filter(({ id }) => party.has(id)), seed, size, terrain, distant,
      enemies: roster.map((row) => ({ ...row, name: displayName(language, gmEncounterCreatureById.get(row.profileId)!) })),
    }
    const job = new Worker(new URL('./gm-encounter-generation.worker.ts', import.meta.url), { type: 'module' })
    worker.current = job
    setRunning(true)
    setResult(undefined)
    const finish = (value: GmGenerationResult | 'error') => {
      job.terminate()
      worker.current = undefined
      setRunning(false)
      setResult(value)
      setSelected(value !== 'error' && value.board ? value.metrics.actors[0]?.tokenId : undefined)
      if (value !== 'error' && value.board) settings.current?.removeAttribute('open')
    }
    job.onmessage = ({ data }: MessageEvent<GmGenerationResult>) => finish(data)
    job.onerror = () => finish('error')
    job.onmessageerror = () => finish('error')
    job.postMessage(request)
  }
  const publish = () => {
    if (preview?.status !== 'ready' || !name.trim()) return
    const board = { ...preview.board, name: name.trim() }
    onCreate(preview.representative ? { ...board, heroIds: [], tokens: board.tokens.map((token): GmToken => {
      if (token.kind !== 'hero') return token
      return { ...token, heroId: undefined, kind: 'object', symbol: 'flag',
        name: t('Posição inicial do grupo', 'Party starting position') }
    }) } : board)
  }

  return <PlayDialog title={t('Gerar encontro tático', 'Generate tactical encounter')} className="gm-refined-dialog" open wide onClose={onClose}
    footer={preview?.status === 'ready' && <button className="button" disabled={!name.trim()} type="button" onClick={publish}>
      {t('Criar novo encontro', 'Create new encounter')}</button>}>
    <div className="gm-generation" aria-busy={running}>
      <form onSubmit={generate}>
        <details className="gm-generation-disclosure" ref={settings} open>
          <summary>{t('Configuração da geração', 'Generation settings')}</summary>
          <fieldset disabled={running} className="gm-generation-settings">
            <legend>{t('Composição', 'Composition')}</legend>
            {roster.map((row, index) => {
              const variants = creatureVariants(gmEncounterCreatureById.get(row.profileId)!)
              return <div key={index} className="gm-generation-creature">
                <ChoiceField className="field" label={t('Criatura', 'Creature')}><Selection searchable value={row.profileId}
                  onChange={(profileId) => update(index, { profileId, variant: 0 })}>
                  {creatures.map((profile) => <ChoiceOption key={profile.id} value={profile.id}>{displayName(language, profile)}</ChoiceOption>)}
                </Selection></ChoiceField>
                {variants.length > 1 && <ChoiceField className="field" label={t('Variante', 'Variant')}><Selection value={row.variant}
                  onChange={(variant) => update(index, { variant: Number(variant) })}>
                  {variants.map(({ size, hp }, i) => <ChoiceOption key={i} value={i}>{size} · {hp} {t('PV', 'HP')}</ChoiceOption>)}
                </Selection></ChoiceField>}
                <label className="field">{t('Quantidade', 'Quantity')}<input type="number" min={1} max={gmGenerationEnemyLimit - count + row.copies}
                  required value={row.copies || ''} onChange={(event) => update(index, { copies: event.currentTarget.valueAsNumber || 0 })} /></label>
                {roster.length > 1 && <button className="gm-button" type="button" onClick={() => {
                  setRoster((rows) => rows.filter((_, i) => index !== i)); setResult(undefined)
                }}>{t('Retirar', 'Remove')}</button>}
              </div>
            })}
            <button className="gm-button" type="button" disabled={count >= gmGenerationEnemyLimit} onClick={() => {
              setRoster((rows) => [...rows, { profileId: 'archer', copies: 1, variant: 0 }]); setResult(undefined)
            }}>{t('Adicionar criatura', 'Add creature')}</button>
            {heroes.length > 0 && <fieldset className="gm-generation-party">
              <legend>{t('Protagonistas', 'Heroes')}</legend>
              {heroes.map(({ id, name }) => <label key={id}><input type="checkbox" checked={party.has(id)}
                disabled={!party.has(id) && party.size >= gmGenerationPartyLimit} onChange={(event) => {
                  const next = new Set(party)
                  if (event.currentTarget.checked) next.add(id)
                  else next.delete(id)
                  setParty(next); setResult(undefined)
                }} /> {name}</label>)}
            </fieldset>}
            {party.size === 0 && <small>{t('A simulação usará três protagonistas de referência e marcará as posições iniciais do grupo.',
              'The simulation will use three reference heroes and mark the party starting positions.')}</small>}
            <div className="gm-generation-settings-row">
              <ChoiceField className="field" label={t('Tamanho', 'Size')}><Selection value={size} onChange={(value) => {
                setSize(value as typeof size); setResult(undefined)
              }}>
                <ChoiceOption value="small">{t('Pequeno', 'Small')}</ChoiceOption>
                <ChoiceOption value="medium">{t('Médio', 'Medium')}</ChoiceOption>
                <ChoiceOption value="large">{t('Grande', 'Large')}</ChoiceOption>
                <ChoiceOption value="veryLarge">{t('Muito grande', 'Very large')}</ChoiceOption>
              </Selection></ChoiceField>
              <ChoiceField className="field" label={t('Terreno', 'Terrain')}><Selection value={terrain} onChange={(value) => {
                setTerrain(value as typeof terrain); setResult(undefined)
              }}>
                <ChoiceOption value="open">{t('Aberto', 'Open')}</ChoiceOption>
                <ChoiceOption value="varied">{t('Variado', 'Varied')}</ChoiceOption>
                <ChoiceOption value="choke">{t('Passagem estreita', 'Chokepoint')}</ChoiceOption>
                <ChoiceOption value="flooded">{t('Alagado', 'Flooded')}</ChoiceOption>
              </Selection></ChoiceField>
              <label className="field">{t('Semente', 'Seed')}<input type="number" min={0} max={4294967295}
                required value={seed} onChange={(event) => {
                  setSeed(Number.isNaN(event.currentTarget.valueAsNumber) ? '' : event.currentTarget.valueAsNumber)
                  setResult(undefined)
                }} /></label>
              <button type="button" className="gm-button" onClick={() => { setSeed(randomSeed()); setResult(undefined) }}>
                {t('Nova semente', 'New seed')}</button>
            </div>
            <label><input type="checkbox" checked={distant} onChange={(event) => {
              setDistant(event.currentTarget.checked); setResult(undefined)
            }} /> {t('Início distante intencional', 'Intentionally distant start')}</label>
            <button type="submit" className="gm-button" disabled={!count || count > gmGenerationEnemyLimit}>
              {t('Gerar prévia', 'Generate preview')}</button>
          </fieldset>
        </details>
      </form>
      {running && <p role="status">{t('Comparando mapas e trajetos…', 'Comparing maps and routes…')}</p>}
      {result && !preview && <p role="alert">{result !== 'error' && result.status === 'needs-water'
        ? t('Selecione terreno alagado para criaturas que só se deslocam nadando.', 'Select flooded terrain for creatures that can only swim.')
        : t('Não foi possível gerar uma planta para esta composição.', 'Could not generate a layout for this composition.')}</p>}
      {preview && <GenerationPreview preview={preview} selected={selected} onSelect={setSelected} />}
      {preview?.status === 'ready' && <label className="field">{t('Nome do novo encontro', 'New encounter name')}
        <input value={name} onChange={(event) => setName(event.currentTarget.value)} maxLength={gmLimits.name} /></label>}
    </div>
  </PlayDialog>
}

function GenerationPreview({ preview, selected, onSelect }: {
  preview: Preview; selected?: number; onSelect: (id: number) => void
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const { board, metrics } = preview
  const actor = metrics.actors.find(({ tokenId }) => tokenId === selected)
  const referenceNames = [t('Vanguarda', 'Vanguard'), t('Mago', 'Wizard'), t('Caçador', 'Hunter')]
  const tokenName = (token?: GmToken) => token && (preview.representative && token.heroId
    ? referenceNames[token.heroId - 1] ?? token.name : token.name)
  const names = new Map(board.tokens.map((token) => [token.id, tokenName(token)]))
  const fraction = (value: number | null) => value === null ? '—' : new Intl.NumberFormat(english ? 'en' : 'pt-BR', { style: 'percent' }).format(value)
  const opening = actor?.approach.fastest
  const extra = actor?.terrain.extraCost
  return <section className="gm-generation-preview" aria-label={t('Prévia tática', 'Tactical preview')}>
    {preview.status === 'review' && <p role="alert">{t('A composição não atingiu os critérios de mobilidade e abertura. Ajuste o tamanho, o terreno ou a composição.',
      'This composition fell short of the mobility and opening criteria. Adjust the size, terrain or composition.')}</p>}
    <p role="status">{board.columns} × {board.rows} · {t('Grupo com ação ofensiva até a 2ª rodada', 'Party with an offensive action by round 2')} {fraction(metrics.partyParticipation)}</p>
    <ChoiceField className="field" label={t('Sobreposição de movimento', 'Movement overlay')}><Selection value={selected}
      onChange={(id) => onSelect(Number(id))}>
      {metrics.actors.map(({ tokenId, name }) => <ChoiceOption key={tokenId} value={tokenId}>{names.get(tokenId) || name}</ChoiceOption>)}
    </Selection></ChoiceField>
    <div className="gm-generation-map-scroll gm-board">
      <div className="gm-grid gm-generation-map" role="img" aria-label={t('Mapa gerado com posições iniciais e área alcançável',
        'Generated map with starting positions and reachable area')}
        style={{ '--gm-cell': '20px', width: gmMapCells(board.columns), height: gmMapCells(board.rows) } as CSSProperties}>
        {actor?.reachable.map(({ x, y }) => <span className="gm-tactical-cell" data-tactical="movement" key={y * board.columns + x}
          style={{ left: gmMapCells(x), top: gmMapCells(y) }} />)}
        {board.tokens.map((token) => {
          const Icon = markerIcons[token.symbol]
          const width = token.width ?? 1
          const height = token.height ?? 1
          return <span key={token.id} className="gm-marker" data-kind={token.kind} data-color={token.color}
            data-silhouette={!!token.footprint || undefined} data-scenery={token.terrain === 'wall' ? 'wall' : undefined}
            data-terrain={token.terrain} data-selected={token.id === selected} aria-hidden="true"
            title={names.get(token.id) || undefined} style={{ left: gmMapCells(token.x), top: gmMapCells(token.y),
              '--gm-marker-size-x': gmMapCells(width), '--gm-marker-size-y': gmMapCells(height) } as CSSProperties}>
            {token.footprint ? <GmFootprintBody footprint={token.footprint} width={width} height={height} facing={token.facing} />
              : Icon ? <Icon aria-hidden="true" /> : <b>{initials(names.get(token.id) ?? token.name)}</b>}
          </span>
        })}
      </div>
    </div>
    {actor && <small>
      {actor.speed !== null && `${gmFormatMovement(actor.speed, english)} · `}
      {actor.reachable.length} {t('destinos com movimento normal', 'destinations with normal movement')} · {actor.rated
        ? opening ? t(`Ação ofensiva na rodada ${opening.round}`, `Offensive action in round ${opening.round}`)
          : t(`Sem abertura ofensiva em ${metrics.rounds} rodadas`, `No offensive opening in ${metrics.rounds} rounds`)
        : t('Ações ofensivas a confirmar', 'Offensive actions need confirmation')}
      {!!opening?.rushes && ` · ${t('Correr antes de atacar', 'Rush before attacking')}`}
      {actor.alternativeStarts > 1 && ` · ${actor.alternativeStarts} ${t('primeiros passos com acesso a ataque', 'first steps that lead to an attack')}`}
      {extra !== null && extra !== undefined && extra > 0 && ` · ${t('Custo do terreno', 'Terrain cost')} +${gmFormatMovement(extra, english)}`}
      {actor.terrain.deniesOpening && ` · ${t('O terreno impede a abertura', 'Terrain blocks the opening')}`}
    </small>}
  </section>
}
