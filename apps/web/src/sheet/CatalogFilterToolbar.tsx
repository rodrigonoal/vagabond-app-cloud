import { useRef, useState } from 'react'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { Check, ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react'
import { useT } from './language'
import type { RuleMarker } from './RuleMarker'
import { RuleMarkers } from './RuleMarker'

export type FilterGroupOptions = { id: string; label: string; options: { marker: RuleMarker; count: number }[] }

/** Inside a labelled group the shared wording ("Dano: ", "Treino em") is redundant; the filter still matches the full label. */
const shortLabel = (label: string) => label.replace(/^(Dano|Damage): |^Treino em | training$/i, '')

function FilterIcon({ marker }: { marker: RuleMarker }) {
  return <span className="catalog-filter-icon" aria-hidden="true">
    <RuleMarkers markers={[{ ...marker, iconOnly: undefined, lead: undefined }]} tooltips={false} full />
  </span>
}

/**
 * Shared toolbar for catalog selection dialogs: search, one compact multi-select menu per filter group, and the
 * active filters as removable chips on the status line. Grouping and matching stay with the caller.
 */
export function CatalogFilterToolbar({ id, query, onQuery, groups, filters, onFilters, shown, total, collapsible }: {
  id: string; query: string; onQuery: (query: string) => void
  groups: FilterGroupOptions[]; filters: string[]; onFilters: (filters: string[]) => void
  shown: number; total: number; collapsible: boolean
}) {
  const t = useT()
  const [open, setOpen] = useState<string>()
  const [expanded, setExpanded] = useState(false)
  const anchors = useRef(new Map<string, HTMLButtonElement>())
  const statusRef = useRef<HTMLDivElement>(null)
  const refined = Boolean(query.trim()) || filters.length > 0
  const markers = new Map(groups.flatMap(({ options }) => options.map(({ marker }) => [marker.label, marker] as const)))
  const toggle = (label: string) => onFilters(filters.includes(label) ? filters.filter((item) => item !== label) : [...filters, label])
  const remove = (label: string) => {
    const index = filters.indexOf(label)
    onFilters(filters.filter((item) => item !== label))
    // Keep keyboard users in the chip row: move to the neighbouring chip, or to the search field when none remain.
    requestAnimationFrame(() => {
      const chips = statusRef.current?.querySelectorAll<HTMLElement>('.catalog-chooser-active-chip')
      const next = chips?.[Math.min(index, chips.length - 1)]
      ;(next ?? document.getElementById(`${id}-search`))?.focus()
    })
  }
  const current = groups.find((group) => group.id === open)

  return <>
    <div className="catalog-filter-toolbar">
      <label className="field catalog-chooser-search">
        <span className="sr-only">{t('Buscar', 'Search')}</span>
        <Search size={16} aria-hidden="true" />
        <input id={`${id}-search`} type="search" value={query}
          placeholder={collapsible ? t('Buscar opções', 'Search options') : t('Buscar por nome ou efeito', 'Search by name or effect')}
          onChange={(event) => onQuery(event.target.value)} />
      </label>
      {collapsible && groups.length > 0 && <button className="catalog-filter-menu catalog-filter-disclosure" type="button"
        aria-expanded={expanded} aria-controls={`${id}-filter-groups`} onClick={() => setExpanded(!expanded)}>
        <SlidersHorizontal size={16} aria-hidden="true" />{t('Filtros', 'Filters')}
        {filters.length > 0 && <span className="catalog-filter-count">{filters.length}</span>}
      </button>}
      {groups.length > 0 && <div className="catalog-filter-menus" id={`${id}-filter-groups`}
        hidden={collapsible && !expanded} role="group" aria-label={t('Filtros', 'Filters')}>
        {groups.map((group) => {
          const active = group.options.filter(({ marker }) => filters.includes(marker.label)).length
          return <button key={group.id} type="button" className="catalog-filter-menu" data-active={active > 0 || undefined}
            ref={(element) => { if (element) anchors.current.set(group.id, element); else anchors.current.delete(group.id) }}
            aria-haspopup="menu" aria-expanded={open === group.id} aria-controls={open === group.id ? `${id}-menu` : undefined}
            aria-label={active ? t(`${group.label}, ${active} ativos`, `${group.label}, ${active} active`) : group.label}
            onClick={() => setOpen(group.id)}>
            <span>{group.label}</span>
            {active > 0 && <span className="catalog-filter-count" aria-hidden="true">{active}</span>}
            <ChevronDown size={15} aria-hidden="true" />
          </button>
        })}
      </div>}
    </div>
    {/* Multi-select: choosing an option toggles it and keeps the menu open; Escape or a click outside closes it. */}
    <Menu id={`${id}-menu`} open={Boolean(current)} anchorEl={current && anchors.current.get(current.id)} onClose={() => setOpen(undefined)}
      className="catalog-filter-popup" slotProps={{ list: { 'aria-label': current?.label } }}>
      {current?.options.map(({ marker, count }) => {
        const checked = filters.includes(marker.label)
        return <MenuItem key={marker.label} role="menuitemcheckbox" aria-checked={checked} onClick={() => toggle(marker.label)}>
          <span className="catalog-filter-check" aria-hidden="true">{checked && <Check size={14} />}</span>
          <FilterIcon marker={marker} />
          <span className="catalog-filter-option">{shortLabel(marker.label)}</span>
          <small className="catalog-filter-option-count">{count}</small>
        </MenuItem>
      })}
    </Menu>
    <div className="catalog-chooser-status" ref={statusRef}>
      {filters.length > 0 && <ul className="catalog-chooser-active" aria-label={t('Filtros ativos', 'Active filters')}>
        {filters.map((label) => {
          const marker = markers.get(label)
          return <li key={label}><button type="button" className="catalog-chooser-active-chip" onClick={() => remove(label)}
            aria-label={t(`Remover filtro ${label}`, `Remove filter ${label}`)}>
            {marker && <FilterIcon marker={marker} />}<span>{shortLabel(label)}</span><X size={13} aria-hidden="true" />
          </button></li>
        })}
      </ul>}
      <p className="catalog-chooser-count" role="status">
        {refined ? t(`${shown} de ${total}`, `${shown} of ${total}`) : t(`${total} opções`, `${total} options`)}
      </p>
      <button type="button" className="text-button catalog-chooser-reset" disabled={!refined} data-idle={!refined || undefined}
        onClick={() => { onQuery(''); onFilters([]) }}>{t('Limpar busca e filtros', 'Clear search and filters')}</button>
    </div>
  </>
}
