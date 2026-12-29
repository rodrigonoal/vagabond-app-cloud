import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import useMediaQuery from '@mui/material/useMediaQuery'
import { Plate, plateUrl } from './Plate'
import { ArrowLeft, BookOpen, Check, Dices, Lock, Maximize2, Search } from 'lucide-react'
import { CatalogFilterToolbar } from './CatalogFilterToolbar'
import { contains } from './controls'
import { gmCompactQuery } from './gm-compact'
import { useLanguage, useT } from './language'
import { PlayDialog } from './PlayDialog'
import type { RuleMarker } from './RuleMarker'
import { damageTypes, HomebrewIcon, RuleMarkers } from './RuleMarker'
import { ReferenceCard, ReferenceDetailMarkers } from './RulesReference'
import type { ReferenceCatalog } from './reference-routes'
import './catalog-chooser.css'

/** One catalog entry offered by an editor choice. Everything shown comes from the existing Reference data. */
export type CatalogChoice = {
  id: string
  name: string
  markers: RuleMarker[]
  /** Short description shown on the card (the same text the Reference card previews). */
  preview: string
  /** Complete rules, read before choosing. */
  rules: ReactNode
  prerequisites?: ReactNode
  /** Why this entry cannot be chosen right now; the card stays visible so players learn what unlocks it. */
  unavailable?: ReactNode
  /** Extra words that should find this entry in search (aliases, effects, original names). */
  keywords?: string[]
  /** Compact facts shown under the preview, such as a price. */
  metadata?: ReactNode
}

const splitQuery = '(min-width: 1100px) and (min-height: 40rem)'

function catalogScrollRegion(results: HTMLElement) {
  const regions = [results, results.closest<HTMLElement>('.catalog-chooser-browse'),
    results.closest<HTMLElement>('.MuiDialogContent-root')]
  return regions.find((region) => region && /^(auto|scroll)$/.test(getComputedStyle(region).overflowY)) ?? results
}

type FilterGroup = 'suggested' | 'identity' | 'traits' | 'type' | 'combat' | 'casting' | 'weapons' | 'protection' | 'gear' | 'damage' | 'effect' | 'hit-dice' | 'other'
const groupOrder: FilterGroup[] = ['suggested', 'identity', 'traits', 'type', 'combat', 'casting', 'weapons', 'protection', 'gear', 'damage', 'effect', 'hit-dice', 'other']
/** Chips follow the book's canonical order where one exists (weapon skills, armor weights, damage types); others by frequency. */
const toneOrder = ['melee', 'finesse', 'ranged', 'brawl', 'shield', 'light-armor', 'medium-armor', 'heavy-armor', 'magic', 'craft',
  'acid', 'blunt', 'cold', 'fire', 'shock', 'poison']
const weaponTones = new Set(['melee', 'finesse', 'ranged', 'brawl'])
const protectionTones = new Set(['shield', 'light-armor', 'medium-armor', 'heavy-armor'])
const damageTones = new Set(Object.values(damageTypes).map(({ tone }) => tone))
const effectTones = new Set(['buff', 'debuff', 'utility', 'healing', 'mana', 'protection'])

/** Presentation-only grouping of the existing marker filters; it never changes what a filter matches. */
const rank = ({ tone }: RuleMarker) => {
  const index = toneOrder.indexOf(tone)
  return index < 0 ? toneOrder.length : index
}

function filterGroup(kind: ReferenceCatalog, catalog: string | undefined, { tone, lead }: RuleMarker): FilterGroup {
  if (tone === 'class-suggested') return 'suggested'
  if (catalog === 'packs') return weaponTones.has(tone) ? 'weapons' : protectionTones.has(tone) ? 'protection' : 'gear'
  if (kind === 'bestiary') {
    if (tone === 'creature-type') return 'type'
    if (tone === 'hit-dice') return 'hit-dice'
    return 'traits'
  }
  if (lead) return 'identity'
  if (kind === 'ancestries') return tone === 'being-type' ? 'type' : 'traits'
  if (kind === 'classes') return weaponTones.has(tone) ? 'combat' : 'casting'
  if (damageTones.has(tone)) return 'damage'
  if (effectTones.has(tone)) return 'effect'
  return 'other'
}

/**
 * Rich selection for mechanically complex choices: a searchable, filterable catalog of Reference cards with
 * the full rules on demand and an explicit Choose action. The field displays the current choice and reopens the catalog.
 * The dialog keeps a fixed size; searching and filtering only change the results region, which is the part that scrolls.
 */
export function CatalogChooser({ id, label, kind, catalog, value, choices, onChange, selectedMetadata, randomChoices, draw, randomLabel, disabled, emptyText, clearLabel, prompt, showLabel = true, resetOnChoose = false, inline = false }: {
  id: string; label: string; kind: ReferenceCatalog; catalog?: string; value: string; choices: CatalogChoice[]
  onChange: (id: string) => void
  selectedMetadata?: string
  randomChoices?: readonly string[]
  /** A book roll table (for example d24 ancestries) used instead of a uniform pick. */
  draw?: () => string | undefined
  randomLabel?: string; disabled?: boolean; emptyText?: string; prompt?: string; showLabel?: boolean; resetOnChoose?: boolean
  /** When choosing nothing is valid, the chosen entry can be removed with this action. */
  clearLabel?: string
  inline?: boolean
}) {
  const t = useT()
  const language = useLanguage()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<string[]>([])
  const [comparison, setComparison] = useState<string>()
  const [inspectedId, setInspectedId] = useState<string>()
  const compact = useMediaQuery(gmCompactQuery)
  // Wide screens compare options side by side; narrower ones open the details in place of the list.
  const wide = useMediaQuery(splitQuery)
  const split = !inline && wide
  const results = useRef<HTMLDivElement>(null)
  const returnTo = useRef<{ id: string; scroll: number }>(undefined)
  const current = choices.find((choice) => choice.id === value)
  const inspected = choices.find((choice) => choice.id === inspectedId)
  const reading = !split ? inspected : undefined
  const available = choices.filter(({ unavailable }) => !unavailable)
  const rollable = (randomChoices ?? available.map(({ id }) => id)).filter((choice) => choice !== value)

  const illustrated = !catalog && (kind === 'ancestries' || kind === 'classes')
  const words = query.trim()
  const visible = choices.filter((choice) => (!words || contains([choice.name, choice.preview, ...(choice.keywords ?? []),
    ...choice.markers.map(({ label }) => label)].join(' '), words))
    && filters.every((filter) => choice.markers.some(({ label }) => label === filter)))
    .sort((a, b) => Number(Boolean(a.unavailable)) - Number(Boolean(b.unavailable)) || a.name.localeCompare(b.name, language))

  const facets = new Map<string, { marker: RuleMarker; count: number }>()
  for (const { markers } of visible) {
    for (const marker of new Map(markers.map((entry) => [entry.label, entry])).values()) {
      if (marker.tone === 'ancestry' || marker.tone === 'class-identity' || marker.tone === 'pack-identity') continue
      facets.set(marker.label, { marker, count: (facets.get(marker.label)?.count ?? 0) + 1 })
    }
  }
  // Keep active filters removable even when the search yields no results.
  for (const filter of filters) {
    if (facets.has(filter)) continue
    const marker = choices.flatMap(({ markers }) => markers).find(({ label }) => label === filter)
    if (marker) facets.set(filter, { marker, count: 0 })
  }
  const usable = [...facets.values()].filter(({ marker, count }) => count < choices.length || filters.includes(marker.label))
    .sort((a, b) => rank(a.marker) - rank(b.marker) || (a.marker.tone === 'hit-dice' && b.marker.tone === 'hit-dice'
      ? Number.parseInt(a.marker.label, 10) - Number.parseInt(b.marker.label, 10) : b.count - a.count) || a.marker.label.localeCompare(b.marker.label, language))
  const groups = groupOrder.map((group) => ({ group, chips: usable.filter(({ marker }) => filterGroup(kind, catalog, marker) === group) }))
    .filter(({ chips }) => chips.length)

  const groupLabels: Record<FilterGroup, string> = {
    suggested: t('Classe', 'Class'),
    identity: kind === 'perks' ? t('Propósito', 'Purpose') : kind === 'spells' || kind === 'alchemy' ? t('Função', 'Function') : t('Tipo', 'Type'),
    weapons: t('Armas', 'Weapons'), protection: t('Proteção', 'Protection'), gear: t('Equipamento especializado', 'Specialized gear'),
    damage: t('Dano', 'Damage'), effect: t('Efeito', 'Effect'), traits: t('Traços', 'Traits'), type: t('Tipo de ser', 'Being type'),
    'hit-dice': t('Dados de Vida', 'Hit Dice'),
    combat: t('Treinos de combate', 'Combat training'), casting: t('Magia e ofício', 'Magic and craft'), other: t('Outros', 'Other'),
  }

  // Coming back from the details keeps the player's place in the list and returns focus to the card they read.
  useLayoutEffect(() => {
    if (reading || !returnTo.current || !results.current) return
    const { id, scroll } = returnTo.current
    returnTo.current = undefined
    catalogScrollRegion(results.current).scrollTop = scroll
    results.current.querySelector<HTMLElement>(`[data-choice-id="${CSS.escape(id)}"] .reference-card-read`)?.focus({ preventScroll: true })
  }, [reading])

  const close = () => { setOpen(false); setComparison(undefined); setInspectedId(undefined); returnTo.current = undefined }
  const choose = (choice: string) => {
    onChange(choice)
    if (resetOnChoose) {
      setQuery('')
      setFilters([])
    }
    close()
  }
  const read = (choice: CatalogChoice) => {
    if (!split && results.current) {
      returnTo.current = { id: choice.id, scroll: catalogScrollRegion(results.current).scrollTop }
    }
    if (!current && kind === 'classes' && inspected) setComparison(inspected.id)
    setInspectedId(choice.id)
  }
  const roll = () => {
    const drawn = draw?.()
    if (drawn !== undefined) { if (drawn !== value) onChange(drawn); return }
    if (rollable.length) onChange(rollable[Math.floor(Math.random() * rollable.length)])
  }
  const chooseLabel = t(`Escolher ${label.toLocaleLowerCase('pt-BR')}`, `Choose ${label.toLocaleLowerCase('en')}`)

  const preview = split ? visible.find(choice => choice.id === inspectedId) ?? (illustrated ? visible[0] : undefined) : reading
  const alternative = current ?? choices.find(choice => choice.id === comparison)
  const content = <div className="catalog-chooser-body" data-gallery={illustrated ? kind : undefined} data-editorial-catalog={catalog ?? kind} data-split={split || undefined}>
        <div className="catalog-chooser-browse" hidden={Boolean(reading)}>
          <div className="catalog-chooser-tools">
            <p className="sr-only" id={`${id}-hint`}>{t('Clique numa opção para ler as regras antes de escolher.', 'Click an option to read its rules before choosing.')}</p>
            <CatalogFilterToolbar id={id} query={query} onQuery={setQuery} collapsible={compact}
              groups={groups.map(({ group, chips }) => ({ id: group, label: groupLabels[group], options: chips }))}
              filters={filters} onFilters={setFilters} shown={visible.length} total={choices.length} />
          </div>
          <div className="catalog-chooser-results" ref={results}>
            {visible.length ? <ul className="reference-grid catalog-chooser-grid" aria-label={label}>
              {visible.map((choice) => <ReferenceCard key={choice.id} kind={kind} catalog={catalog} title={choice.name}
                illustration={illustrated && <Plate id={choice.id} />} preview={choice.preview}
                markers={choice.markers} prerequisites={choice.prerequisites} metadata={choice.metadata}
                actionLabel={t('Ler regras de', 'Read rules for')} open={() => read(choice)}
                select={{ id: choice.id, onSelect: () => choose(choice.id), selected: choice.id === value, unavailable: choice.unavailable,
                  inspected: split && choice.id === preview?.id, detailsId: split ? `${id}-detail` : undefined }} />)}
            </ul> : <div className="catalog-chooser-none">
              <p>{t('Nenhuma opção nesta busca.', 'No matching options.')}</p>
            </div>}
          </div>
        </div>
        {illustrated && split && preview && <figure className="catalog-feature">
          <PortraitPreview choice={preview} />
          <figcaption>{preview.name}</figcaption>
        </figure>}
        {(split || reading) && <CatalogDetail key={preview?.id} id={`${id}-detail`} choice={preview} current={value}
          art={illustrated && !split} compare={kind === 'classes' && alternative?.id !== preview?.id ? alternative : undefined}
          onChoose={choose} onBack={split ? undefined : () => { setComparison(inspectedId); setInspectedId(undefined) }} />}
      </div>
  if (inline) return <div className="catalog-chooser-inline">{content}</div>

  return <div className="catalog-chooser" id={`${id}-chooser`} data-chosen={current ? true : undefined}>
    <div className={showLabel || current && clearLabel ? 'catalog-chooser-head' : 'sr-only'}>
      <span className="catalog-chooser-label" id={`${id}-label`}>{label}{showLabel && current?.markers.some(m => m.tone === 'homebrew') && <HomebrewIcon />}</span>
      {current && clearLabel && <button type="button" className="text-button catalog-chooser-clear" disabled={disabled}
        onClick={() => onChange('')}>{clearLabel}</button>}
    </div>
    <div className="catalog-chooser-actions">
      <button type="button" className={`catalog-chooser-trigger ${current ? 'catalog-chooser-selected' : 'catalog-chooser-empty'}`}
        data-origin={current ? 'player' : undefined} disabled={disabled || !choices.length} aria-haspopup="dialog"
        aria-label={current?.name} aria-describedby={current && selectedMetadata ? `${id}-label ${id}-metadata` : `${id}-label`}
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true })
          setInspectedId(split ? current?.id : undefined)
          setOpen(true)
        }}>
        {illustrated && <Plate id={current?.id ?? (kind === 'classes' ? 'rogue' : 'elf')} />}
        {current ? <>
          <span className="marked-title">
            <RuleMarkers markers={current.markers.filter(({ lead }) => lead)} tooltips={false} />
            <strong>{current.name}</strong>
          </span>
          {selectedMetadata && <small id={`${id}-metadata`}>{selectedMetadata}</small>}
        </> : <>
          <Search size={17} aria-hidden="true" />
          <span>{choices.length ? prompt ?? chooseLabel : emptyText ?? t('Nenhuma opção elegível', 'No eligible options')}</span>
          {choices.length > 0 && <small>{t(`${available.length} disponíveis`, `${available.length} available`)}</small>}
        </>}
      </button>
      {randomLabel && <button type="button" className="dice-button" data-action="random" disabled={disabled || (!draw && !rollable.length)}
        aria-label={randomLabel} title={randomLabel} onClick={roll}><Dices size={17} aria-hidden="true" /></button>}
    </div>
    {open && <PlayDialog title={label} open wide onClose={close} className="catalog-chooser-dialog" describedBy={`${id}-hint`}>
      {content}
    </PlayDialog>}
  </div>
}

function PortraitPreview({ choice }: { choice: CatalogChoice }) {
  const t = useT()
  const [expanded, setExpanded] = useState(false)
  const id = plateUrl(choice.id) ? choice.id : 'valley'
  return <>
    <button type="button" className="catalog-portrait" aria-haspopup="dialog"
      aria-label={t(`Ampliar ilustração de ${choice.name}`, `Enlarge illustration of ${choice.name}`)}
      onClick={() => setExpanded(true)}>
      <Plate id={id} />
      <Maximize2 aria-hidden="true" size={18} />
    </button>
    {expanded && <PlayDialog title={choice.name} className="catalog-art-dialog" open onClose={() => setExpanded(false)}>
      <Plate id={id} />
    </PlayDialog>}
  </>
}

/**
 * Detail of one catalog entry, shared by the side panel and the narrow full-height view: identity, characteristics,
 * prerequisites, the complete Reference rules, and a single contextual Choose action pinned to the bottom.
 */
function CatalogDetail({ id, choice, current, onChoose, onBack, art, compare }: {
  art?: boolean; compare?: CatalogChoice
  id: string; choice?: CatalogChoice; current: string; onChoose: (id: string) => void; onBack?: () => void
}) {
  const t = useT()
  if (!choice) return <aside className="catalog-detail" id={id} data-empty>
    <BookOpen size={28} aria-hidden="true" />
    <p>{t('Clique numa opção para ler as regras completas aqui, sem escolhê-la.', 'Click an option to read its full rules here without choosing it.')}</p>
  </aside>
  const lead = choice.markers.filter(({ lead }) => lead)
  const characteristics = choice.markers.filter(({ lead, tone }) => !lead && tone !== 'homebrew')
  const assigned = choice.id === current
  return <article className="catalog-detail" id={id} aria-labelledby={`${id}-title`} data-assigned={assigned || undefined}
    data-unavailable={choice.unavailable ? true : undefined}>
    {onBack && <button type="button" className="text-button catalog-chooser-back" autoFocus onClick={onBack}>
      <ArrowLeft size={16} aria-hidden="true" />{t('Voltar à lista', 'Back to list')}
    </button>}
    <header className="catalog-detail-head">
      {lead.length > 0 && <span className="catalog-detail-icon"><RuleMarkers markers={lead} /></span>}
      <div className="catalog-detail-heading">
        <h3 id={`${id}-title`}>{choice.name}{choice.markers.some(m => m.tone === 'homebrew') && <HomebrewIcon />}</h3>
        <span className="catalog-detail-state">{assigned ? <><Check size={14} aria-hidden="true" />{t('Escolha atual', 'Current choice')}</>
          : choice.unavailable ? <><Lock size={13} aria-hidden="true" />{t('Indisponível', 'Unavailable')}</>
            : current ? t('Comparando com a escolha atual', 'Comparing with your current choice') : t('Em análise', 'Inspecting')}</span>
      </div>
    </header>
    <div className="catalog-detail-body">
      {art && <PortraitPreview choice={choice} />}
      {compare && <details className="catalog-compare">
        <summary>{t('Comparar com', 'Compare with')} {compare.name}</summary>
        <Plate id={compare.id} />
        <p>{compare.preview}</p>
        {compare.rules}
      </details>}
      <ReferenceDetailMarkers markers={characteristics} />
      {choice.prerequisites && <div className="catalog-detail-prerequisites">{choice.prerequisites}</div>}
      <div className="catalog-chooser-rules">{choice.rules}</div>
    </div>
    <footer className="catalog-detail-actions">
      {choice.unavailable ? <p className="reference-card-unavailable"><Lock size={13} aria-hidden="true" /><strong>{t('Requer', 'Requires')}</strong> {choice.unavailable}</p>
        : assigned ? <p className="reference-card-current"><Check size={15} aria-hidden="true" />{t('Esta é a sua escolha atual', 'This is your current choice')}</p>
        : <button type="button" className="catalog-chooser-confirm" onClick={() => onChoose(choice.id)}>{t(`Escolher ${choice.name}`, `Choose ${choice.name}`)}</button>}
    </footer>
  </article>
}
