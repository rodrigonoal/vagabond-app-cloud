import { useState } from 'react'
import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Circle, Cone, Crosshair, Hand, LocateFixed, MoveRight, Square, Sword, Waypoints } from 'lucide-react'
import { deliveries } from '@vagabond/rulebook/magic'
import { englishDeliveries } from '@vagabond/rulebook/magic-en'
import type { Spell } from '@vagabond/rulebook/magic'
import { deliveryIds } from '@vagabond/domain/spell-calculator'
import type { DeliveryId } from '@vagabond/domain/spell-calculator'
import { contains } from './controls'
import { displayName, useLanguage, useT } from './language'
import { RuleMarkers } from './RuleMarker'
import { useSpellMarkers } from './SpellIndicators'

export const deliveryIcons = {
  touch: Hand, remote: Crosshair, aura: LocateFixed, cone: Cone, cube: Square, line: MoveRight,
  sphere: Circle, glyph: Waypoints, imbue: Sword,
} as const

export function useCastingDeliveries() {
  const language = useLanguage()
  const rules = language === 'en' ? englishDeliveries : deliveries
  return deliveryIds.map((id) => ({ ...rules.find((delivery) => delivery.id === id)!, id }))
}

const spellsPerPage = 5

export function SpellSelection({ id, entries, known, onSelect, archwizard, includeUnknown, onIncludeUnknown, delivery, onDelivery, spellInspection, deliveryInspection, availableDeliveries }: {
  id: string; entries: readonly Spell[]; known: ReadonlySet<string>; onSelect: (id: string) => void
  archwizard: boolean; includeUnknown: boolean; onIncludeUnknown: (include: boolean) => void
  availableDeliveries?: readonly DeliveryId[]
  delivery: DeliveryId; onDelivery: (delivery: DeliveryId) => void
  spellInspection?: ReactNode; deliveryInspection?: ReactNode
}) {
  const t = useT()
  const language = useLanguage()
  const markersFor = useSpellMarkers()
  const deliveryRules = useCastingDeliveries()
  const [query, setQuery] = useState('')
  const [browsing, setBrowsing] = useState<{ current: string; page: number }>()
  const options = entries.map((entry) => ({ entry, name: displayName(language, entry) }))
    .filter(({ entry, name }) => contains([name, entry.name, entry.original, ...(entry.aliases ?? [])].join(' '), query))
    .sort((a, b) => a.name.localeCompare(b.name, language === 'en' ? 'en' : 'pt-BR'))
  const last = Math.max(0, Math.ceil(options.length / spellsPerPage) - 1)
  const selectedPage = Math.max(0, Math.floor(options.findIndex(({ entry }) => entry.id === id) / spellsPerPage))
  const page = Math.min(last, browsing?.current === id ? browsing.page : selectedPage)
  const changePage = (next: number) => setBrowsing({ current: id, page: next })

  return <div className="casting-selectors">
    <section className="casting-spells" aria-label={t('Feitiços', 'Spells')}>
      <header className="casting-selection-heading"><h3>{t('Feitiços', 'Spells')}</h3>{spellInspection}</header>
      {archwizard && <label className="check-field casting-archwizard">
        <input type="checkbox" checked={includeUnknown} onChange={(event) => {
          setQuery('')
          changePage(0)
          onIncludeUnknown(event.currentTarget.checked)
        }} />{t('Incluir feitiços do Arquimago', 'Include Archwizard spells')}
      </label>}
      {entries.length > spellsPerPage && <input type="search" className="casting-search" aria-label={t('Buscar feitiços', 'Search spells')}
        placeholder={t('Buscar feitiços', 'Search spells')} value={query} onChange={(event) => {
          setQuery(event.currentTarget.value)
          changePage(0)
        }} />}
      {options.length ? <ul className="casting-spell-list">{options.slice(page * spellsPerPage, (page + 1) * spellsPerPage).map(({ entry, name }) =>
        <li key={entry.id}><button type="button" className="casting-choice casting-spell" data-spell-id={entry.id}
          aria-pressed={id === entry.id} onClick={() => onSelect(entry.id)}>
          <span className="marked-title">
            <RuleMarkers markers={markersFor(entry).filter(({ lead }) => lead)} tooltips={false} />
            <strong>{name}</strong>
          </span>
          {!known.has(entry.id) && <small>{t('Arquimago', 'Archwizard')}</small>}
        </button></li>)}</ul> : <p className="quiet">{t('Nenhum feitiço encontrado.', 'No spells found.')}</p>}
      {last > 0 && <div className="casting-pagination">
        <button type="button" className="icon-action" disabled={page === 0} onClick={() => changePage(page - 1)}
          aria-label={t('Feitiços anteriores', 'Previous spells')}><ChevronLeft size={17} aria-hidden="true" /></button>
        <span aria-live="polite">{page + 1} / {last + 1}</span>
        <button type="button" className="icon-action" disabled={page === last} onClick={() => changePage(page + 1)}
          aria-label={t('Próximos feitiços', 'Next spells')}><ChevronRight size={17} aria-hidden="true" /></button>
      </div>}
    </section>
    <section className="casting-deliveries" aria-label={t('Formas de Entrega', 'Deliveries')}>
      <header className="casting-selection-heading"><h3>{t('Formas de Entrega', 'Deliveries')}</h3>{deliveryInspection}</header>
      <div className="casting-delivery-grid">{deliveryRules.filter(({ id }) => !availableDeliveries || availableDeliveries.includes(id)).sort((a, b) => a.cost - b.cost).map(({ id, name, cost }) => {
        const Icon = deliveryIcons[id]
        return <button key={id} type="button" className="casting-choice casting-delivery" data-delivery-id={id}
          aria-pressed={delivery === id} onClick={() => onDelivery(id)}>
          <Icon size={16} aria-hidden="true" /><strong>{name}</strong><small>{cost} Mana</small>
        </button>
      })}</div>
    </section>
  </div>
}
