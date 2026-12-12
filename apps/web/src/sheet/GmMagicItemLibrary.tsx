import { useState } from 'react'
import { Search } from 'lucide-react'
import { relics, type RelicTrait } from '@vagabond/rulebook/relics'
import { relicPowers } from '@vagabond/rulebook/relic-powers'
import { gmRandomTableById } from '@vagabond/rulebook/gm-random-tables'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { BookPages } from './BookPages'
import { fold } from './controls'
import { GmLibraryPanel } from './GmLibraryPanel'
import { displayName, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { RelicDetailTable } from './RelicDetailTable'
import { ReferenceCard } from './RulesReference'
import { followGmLibraryEntry, gmLibraryHref, openGmLibraryEntry } from './reference-routes'

type MagicItem = typeof relics[number] | typeof relicPowers[number]
const traitLabels: Record<RelicTrait, readonly [string, string]> = {
  bound: ['Vínculo', 'Bonding'],
  fabled: ['Lendária', 'Fabled'],
  consumable: ['Consumível', 'Consumable'],
  cursed: ['Amaldiçoada', 'Cursed'],
}
const groups = [
  { titles: ['Relíquias', 'Relics'], entries: relics },
  { titles: ['Encantamentos e maldições', 'Enchantments and curses'], entries: relicPowers },
] as const
const items: MagicItem[] = [...relics, ...relicPowers]
const itemsById = new Map(items.map((item) => [item.id, item]))
const keywords = new Map(items.map((item) => [item.id, fold([
  item.name, item.original, item.text.pt, item.text.en,
  ...('traits' in item ? item.traits.flatMap((trait) => traitLabels[trait]) : []),
].join(' '))]))
const relatedTables: Partial<Record<string, string>> = {
  'deck-of-many-things': 'baralho-muitas-coisas',
  'orb-of-many-energies': 'orbe-energias',
}

function MagicItemReader({ item }: { item: MagicItem }) {
  const t = useT()
  const language = useLanguage()
  const column = language === 'en' ? 1 : 0
  const table = gmRandomTableById.get(relatedTables[item.id] ?? '')
  const traits = 'traits' in item ? item.traits.map((trait) => traitLabels[trait][column]).join(' · ') : ''
  const gold = 'gold' in item ? item.gold : null
  const format = new Intl.NumberFormat(language === 'pt' ? 'pt-BR' : 'en-US')

  return <article className="reference-entry gm-library-table-reader">
    {traits && <p className="quiet">{traits}</p>}
    <p><MechanicalText text={item.text[language]} /></p>
    {gold && <dl className="reference-facts"><div>
      <dt>{gold.length > 1 ? t('Valores por grau', 'Values by rank') : t('Valor', 'Value')}</dt>
      <dd>{gold.map((value) => format.format(value)).join(' / ')} {t('ouros', 'gold')}</dd>
    </div></dl>}
    {table ? <ul className="gm-library-links"><li>
      <a href={gmLibraryHref('tables', table.id)} onClick={followGmLibraryEntry}>
        {t('Abrir tabela', 'Open table')} · {titleCase(table.title[column])}
      </a>
    </li></ul> : <RelicDetailTable id={item.id} />}
    <BookPages pages={item.pages} />
  </article>
}

export function GmMagicItemLibrary({ active, entry, close }: { active: boolean; entry?: string; close: () => void }) {
  const t = useT()
  const language = useLanguage()
  const column = language === 'en' ? 1 : 0
  const [query, setQuery] = useState('')
  const selected = active && entry ? itemsById.get(entry) : undefined
  const words = fold(query).trim().split(/\s+/).filter(Boolean)
  const results = groups.map(({ titles, entries }) => ({
    title: titles[column],
    entries: entries.filter(({ id }) => words.every((word) => keywords.get(id)?.includes(word)))
      .sort((a, b) => displayName(language, a).localeCompare(displayName(language, b), language)),
  }))
  const count = results.reduce((sum, group) => sum + group.entries.length, 0)
  return <section hidden={!active} aria-label={t('Catálogo de itens mágicos do mestre', 'GM magic item catalog')}>
    <div className="reference-tools gm-library-tools">
      <label className="field"><span>{t('Buscar itens mágicos', 'Search magic items')}</span>
        <span className="library-search-field"><Search size={16} aria-hidden="true" />
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
            placeholder={t('Ex.: varinha, vínculo, Armadura', 'E.g. wand, bonding, Armor')} />
        </span>
      </label>
    </div>
    <div className="gm-library-count">
      <p className="quiet" role="status">{t(`${count} de ${items.length} entradas`, `${count} of ${items.length} entries`)}</p>
      {query && <button className="text-button" type="button" onClick={() => setQuery('')}>{t('Limpar busca', 'Clear search')}</button>}
    </div>
    {results.filter(({ entries }) => entries.length > 0).map(({ title, entries }) => <section key={title}>
      <h2>{title}</h2>
      <ul className="reference-grid" aria-label={title}>
        {entries.map((item) => <ReferenceCard key={item.id} kind="bestiary" catalog="magic-items" title={displayName(language, item)}
          preview={item.text[language]} metadata={'traits' in item ? item.traits.map((trait) => traitLabels[trait][column]).join(' · ') : undefined}
          actionLabel={t('Ver detalhes de', 'View details for')} open={() => openGmLibraryEntry(gmLibraryHref('magicItems', item.id))} />)}
      </ul>
    </section>)}
    {!count && <p>{t('Nenhum item ou encantamento encontrado.', 'No items or enchantments found.')}</p>}
    <GmLibraryPanel catalog="magic-items" title={selected && displayName(language, selected)} close={close}>
      {selected && <MagicItemReader item={selected} />}
    </GmLibraryPanel>
  </section>
}
