import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import useMediaQuery from '@mui/material/useMediaQuery'
import { ArrowLeft, BookOpen, Check, Dices, Lock, Pencil, Search } from 'lucide-react'
import { CatalogFilterToolbar } from './CatalogFilterToolbar'
import { contains } from './controls'
import { gmCompactQuery } from './gm-compact'
import { useLanguage, useT } from './language'
import { PlayDialog } from './PlayDialog'
import type { RuleMarker } from './RuleMarker'
import { damageTypes, RuleMarkers } from './RuleMarker'
import { ReferenceCard, ReferenceDetailMarkers } from './RulesReference'
import type { ReferenceCatalog } from './reference-routes'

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

const splitQuery = '(min-width: 75rem) and (min-height: 40rem)'

function catalogScrollRegion(results: HTMLElement) {
  const regions = [results, results.closest<HTMLElement>('.catalog-chooser-browse'),
    results.closest<HTMLElement>('.MuiDialogContent-root')]
  return regions.find((region) => region && /^(auto|scroll)$/.test(getComputedStyle(region).overflowY)) ?? results
}

type FilterGroup = 'suggested' | 'identity' | 'traits' | 'type' | 'combat' | 'casting' | 'weapons' | 'protection' | 'gear' | 'damage' | 'effect' | 'other'
const groupOrder: FilterGroup[] = ['suggested', 'identity', 'traits', 'type', 'combat', 'casting', 'weapons', 'protection', 'gear', 'damage', 'effect', 'other']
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
  if (lead) return 'identity'
  if (kind === 'ancestries') return tone === 'being-type' ? 'type' : 'traits'
  if (kind === 'classes') return weaponTones.has(tone) ? 'combat' : 'casting'
  if (damageTones.has(tone)) return 'damage'
  if (effectTones.has(tone)) return 'effect'
  return 'other'
}

/**
 * Rich selection for mechanically complex choices: a searchable, filterable catalog of Reference cards with
 * the full rules on demand and an explicit Choose action. Once chosen, the entry is shown once, as a compact
 * row with its rules and a Change action, never as both a dropdown and a card.
 * The dialog keeps a fixed size; searching and filtering only change the results region, which is the part that scrolls.
 */
export function CatalogChooser({ id, label, kind, catalog, value, choices, onChange, selected, randomChoices, draw, randomLabel, disabled, emptyText, clearLabel }: {
  id: string; label: string; kind: ReferenceCatalog; catalog?: string; value: string; choices: CatalogChoice[]
  onChange: (id: string) => void
  /** The chosen entry rendered with the existing Play-style details row. */
  selected?: ReactNode
  randomChoices?: readonly string[]
  /** A book roll table (for example d24 ancestries) used instead of a uniform pick. */
  draw?: () => string | undefined
  randomLabel: string; disabled?: boolean; emptyText?: string
  /** When choosing nothing is valid, the chosen entry can be removed with this action. */
  clearLabel?: string
}) {
  const t = useT()
  const language = useLanguage()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<string[]>([])
  const [inspectedId, setInspectedId] = useState<string>()
  const compact = useMediaQuery(gmCompactQuery)
  // Wide screens compare options side by side; narrower ones open the details in place of the list.
  const split = useMediaQuery(splitQuery)
  const results = useRef<HTMLDivElement>(null)
  const returnTo = useRef<{ id: string; scroll: number }>(undefined)
  const current = choices.find((choice) => choice.id === value)
  const inspected = choices.find((choice) => choice.id === inspectedId)
  const reading = !split ? inspected : undefined
  const available = choices.filter(({ unavailable }) => !unavailable)
  const rollable = (randomChoices ?? available.map(({ id }) => id)).filter((choice) => choice !== value)

  // Category filters are the canonical marker labels already attached to the entries (purpose, damage, effect…).
  const groups = useMemo(() => {
    const counts = new Map<string, { marker: RuleMarker; count: number }>()
    for (const { markers } of choices) for (const marker of new Map(markers.map((entry) => [entry.label, entry])).values()) {
      const entry = counts.get(marker.label)
      counts.set(marker.label, { marker, count: (entry?.count ?? 0) + 1 })
    }
    const usable = [...counts.values()].filter(({ count }) => count > 1 && count < choices.length)
      .sort((a, b) => rank(a.marker) - rank(b.marker) || b.count - a.count || a.marker.label.localeCompare(b.marker.label, language))
    return groupOrder.map((group) => ({ group, chips: usable.filter(({ marker }) => filterGroup(kind, catalog, marker) === group) }))
      .filter(({ chips }) => chips.length)
  }, [choices, language, kind, catalog])
  const words = query.trim()
  const visible = choices.filter((choice) => (!words || contains([choice.name, choice.preview, ...(choice.keywords ?? []),
    ...choice.markers.map(({ label }) => label)].join(' '), words))
    && filters.every((filter) => choice.markers.some(({ label }) => label === filter)))
    .sort((a, b) => Number(Boolean(a.unavailable)) - Number(Boolean(b.unavailable)) || a.name.localeCompare(b.name, language))

  const groupLabels: Record<FilterGroup, string> = {
    suggested: t('Classe', 'Class'),
    identity: kind === 'perks' ? t('Propósito', 'Purpose') : kind === 'spells' || kind === 'alchemy' ? t('Função', 'Function') : t('Tipo', 'Type'),
    weapons: t('Armas', 'Weapons'), protection: t('Proteção', 'Protection'), gear: t('Equipamento especializado', 'Specialized gear'),
    damage: t('Dano', 'Damage'), effect: t('Efeito', 'Effect'), traits: t('Traços', 'Traits'), type: t('Tipo de ser', 'Being type'),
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

  const choose = (choice: string) => {
    onChange(choice)
    setOpen(false)
    setInspectedId(undefined)
  }
  const read = (choice: CatalogChoice) => {
    if (!split && results.current) {
      returnTo.current = { id: choice.id, scroll: catalogScrollRegion(results.current).scrollTop }
    }
    setInspectedId(choice.id)
  }
  const openDialog = () => { setInspectedId(split ? value || undefined : undefined); setOpen(true) }
  const close = () => { setOpen(false); setInspectedId(undefined); returnTo.current = undefined }
  const roll = () => {
    const drawn = draw?.()
    if (drawn !== undefined) { if (drawn !== value) onChange(drawn); return }
    if (rollable.length) onChange(rollable[Math.floor(Math.random() * rollable.length)])
  }
  const chooseLabel = current ? t('Trocar', 'Change') : t(`Escolher ${label.toLocaleLowerCase(language === 'en' ? 'en' : 'pt-BR')}`, `Choose ${label.toLocaleLowerCase('en')}`)

  return <div className="catalog-chooser" id={`${id}-chooser`} data-chosen={current ? true : undefined}>
    <div className="catalog-chooser-head">
      <span className="catalog-chooser-label" id={`${id}-label`}>{label}</span>
      <div className="catalog-chooser-actions">
        {current && clearLabel && <button type="button" className="text-button catalog-chooser-clear" disabled={disabled}
          onClick={() => onChange('')}>{clearLabel}</button>}
        {current && <button type="button" className="catalog-chooser-change" disabled={disabled} aria-haspopup="dialog"
          aria-label={`${t('Trocar', 'Change')} · ${label}`} onClick={openDialog}>
          <Pencil size={15} aria-hidden="true" />{t('Trocar', 'Change')}
        </button>}
        <button type="button" className="dice-button" data-action="random" disabled={disabled || (!draw && !rollable.length)}
          aria-label={randomLabel} title={randomLabel} onClick={roll}><Dices size={17} aria-hidden="true" /></button>
      </div>
    </div>
    {current ? <div className="catalog-chooser-selected" data-origin="player">{selected}</div>
      : <button type="button" className="catalog-chooser-empty" disabled={disabled || !choices.length} aria-haspopup="dialog"
        aria-describedby={`${id}-label`} onClick={openDialog}>
        <Search size={17} aria-hidden="true" />
        <span>{choices.length ? chooseLabel : emptyText ?? t('Nenhuma opção elegível', 'No eligible options')}</span>
        {choices.length > 0 && <small>{t(`${available.length} disponíveis`, `${available.length} available`)}</small>}
      </button>}
    {open && <PlayDialog title={label} open wide onClose={close} className="catalog-chooser-dialog" describedBy={`${id}-hint`}>
      <div className="catalog-chooser-body" data-split={split || undefined}>
        <div className="catalog-chooser-browse" hidden={Boolean(reading)}>
          <div className="catalog-chooser-tools">
            <p className="sr-only" id={`${id}-hint`}>{t('Clique numa opção para ler as regras antes de escolher.', 'Click an option to read its rules before choosing.')}</p>
            <CatalogFilterToolbar id={id} query={query} onQuery={setQuery} collapsible={compact}
              groups={groups.map(({ group, chips }) => ({ id: group, label: groupLabels[group], options: chips }))}
              filters={filters} onFilters={setFilters} shown={visible.length} total={choices.length} />
          </div>
          <div className="catalog-chooser-results" ref={results}>
            {visible.length ? <ul className="reference-grid catalog-chooser-grid" aria-label={label}>
              {visible.map((choice) => <ReferenceCard key={choice.id} kind={kind} catalog={catalog} title={choice.name} preview={choice.preview}
                markers={choice.markers} prerequisites={choice.prerequisites} metadata={choice.metadata}
                actionLabel={t('Ler regras de', 'Read rules for')} open={() => read(choice)}
                select={{ id: choice.id, onSelect: () => choose(choice.id), selected: choice.id === value, unavailable: choice.unavailable,
                  inspected: split && choice.id === inspectedId, detailsId: split ? `${id}-detail` : undefined }} />)}
            </ul> : <div className="catalog-chooser-none">
              <p>{t('Nenhuma opção nesta busca.', 'No matching options.')}</p>
            </div>}
          </div>
        </div>
        {(split || reading) && <CatalogDetail id={`${id}-detail`} choice={split ? inspected : reading} current={value}
          onChoose={choose} onBack={split ? undefined : () => setInspectedId(undefined)} />}
      </div>
    </PlayDialog>}
  </div>
}

/**
 * Detail of one catalog entry, shared by the side panel and the narrow full-height view: identity, characteristics,
 * prerequisites, the complete Reference rules, and a single contextual Choose action pinned to the bottom.
 */
function CatalogDetail({ id, choice, current, onChoose, onBack }: {
  id: string; choice?: CatalogChoice; current: string; onChoose: (id: string) => void; onBack?: () => void
}) {
  const t = useT()
  if (!choice) return <aside className="catalog-detail" id={id} data-empty>
    <BookOpen size={28} aria-hidden="true" />
    <p>{t('Clique numa opção para ler as regras completas aqui, sem escolhê-la.', 'Click an option to read its full rules here without choosing it.')}</p>
  </aside>
  const lead = choice.markers.filter(({ lead }) => lead)
  const characteristics = choice.markers.filter(({ lead }) => !lead)
  const assigned = choice.id === current
  return <article className="catalog-detail" id={id} aria-labelledby={`${id}-title`} data-assigned={assigned || undefined}
    data-unavailable={choice.unavailable ? true : undefined}>
    {onBack && <button type="button" className="text-button catalog-chooser-back" autoFocus onClick={onBack}>
      <ArrowLeft size={16} aria-hidden="true" />{t('Voltar à lista', 'Back to list')}
    </button>}
    <header className="catalog-detail-head">
      {lead.length > 0 && <span className="catalog-detail-icon"><RuleMarkers markers={lead} /></span>}
      <div className="catalog-detail-heading">
        <h3 id={`${id}-title`}>{choice.name}</h3>
        <span className="catalog-detail-state">{assigned ? <><Check size={14} aria-hidden="true" />{t('Escolha atual', 'Current choice')}</>
          : choice.unavailable ? <><Lock size={13} aria-hidden="true" />{t('Indisponível', 'Unavailable')}</>
            : current ? t('Comparando com a escolha atual', 'Comparing with your current choice') : t('Em análise', 'Inspecting')}</span>
      </div>
    </header>
    <div className="catalog-detail-body">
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
