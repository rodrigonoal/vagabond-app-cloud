import { HomebrewIcon } from './RuleMarker'
import { routePath } from '../navigation'
import { ChoiceField, ChoiceOption, Selection } from './Selection'
import { useState } from 'react'
import { Dices, Search } from 'lucide-react'
import { gmRandomTableById, gmRandomTables, gmTableCategories } from '@vagabond/rulebook/gm-random-tables'
import type { GmRandomRow, GmRandomTable, GmTableCategory } from '@vagabond/rulebook/gm-random-tables'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { initialGmRollOptions, possibleGmResults, resolveGmResult, rollGmTable } from '@vagabond/domain/gm-table-rolls'
import type { GmRollOptions } from '@vagabond/domain/gm-table-rolls'
import type { DiceRoll } from '@vagabond/rulebook/roll-dice'
import { BookPages } from './BookPages'
import { contains } from './controls'
import { GmLibraryPanel } from './GmLibraryPanel'
import { useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { ReferenceCard } from './RulesReference'
import { availableFilters, ReferenceFilter } from './reference-filters'
import { followGmLibraryEntry, gmLibraryHref, openGmLibraryEntry } from './reference-routes'

type TableDraft = { text: string; settings: GmRollOptions; roll?: DiceRoll }
const emptyDraft: TableDraft = { text: '', settings: initialGmRollOptions }
const diceFilters = [...new Set(gmRandomTables.filter(({ mode }) => mode !== 'cards').map(({ dice }) => dice))]
const keywords = new Map(gmRandomTables.map((table) => [table.id, [table.id, ...table.title, ...table.description,
  ...table.instructions ?? [], ...gmTableCategories[table.category], table.mode === 'cards' ? 'baralho deck cartas cards' : table.dice,
  ...table.rows.flatMap(({ result }) => result),
].join(' ')]))

function matchesTableFilters(table: GmRandomTable, { category, dice }: { category: string; dice: string }) {
  return (!category || category === table.category) && (!dice || dice === (table.mode === 'cards' ? 'cards' : table.dice))
}

function ResultLinks({ row }: { row: GmRandomRow }) {
  const t = useT()
  const index = useLanguage() === 'en' ? 1 : 0
  const profile = row.profileId ? gmReferenceProfileById.get(row.profileId) : undefined
  return (row.links?.length || profile) && <ul className="gm-library-links">
    {row.links?.map((id) => <li key={id}><a href={gmLibraryHref('tables', id)} onClick={followGmLibraryEntry}>{titleCase(gmRandomTableById.get(id)!.title[index])}</a></li>)}
    {profile && <li><a href={gmLibraryHref('bestiary', profile.id)} onClick={followGmLibraryEntry}>
      {t(`Ver ficha de ${titleCase(profile.name)}`, `View stat block for ${profile.original}`)}</a></li>}
  </ul>
}

function TableReader({ table, draft, change }: { table: GmRandomTable; draft: TableDraft; change: (draft: TableDraft) => void }) {
  const t = useT()
  const index = useLanguage() === 'en' ? 1 : 0
  const result = resolveGmResult(table, draft.text, draft.settings)
  const valid = possibleGmResults(table, draft.settings)
  const label = table.mode === 'cards' ? t('Baralho de 22 cartas', '22-card deck')
    : table.mode === 'pool' ? `${draft.settings.count}d6` : table.mode === 'highest' && draft.settings.highest
      ? t('Maior de 2d6', 'Higher of 2d6') : table.mode === 'presence' && draft.settings.presence ? `2d6 + ${draft.settings.presence}` : table.dice
  const updateSettings = (patch: Partial<GmRollOptions>) => change({ text: '', settings: { ...draft.settings, ...patch } })
  const roll = () => {
    const digital = rollGmTable(table, draft.settings)
    if (digital) change({ ...draft, text: String(digital.value), roll: digital })
  }

  return <article className="reference-entry gm-library-table-reader">
    <p>{table.description[index]}</p>
    {table.instructions && <p><MechanicalText text={table.instructions[index]} /></p>}
    <div className="gm-library-roll-fields">
      {table.mode === 'pool' && <ChoiceField className="field" label={t('Quantidade de d6', 'Number of d6s')}>
        <Selection value={draft.settings.count} onChange={(selectedValue) => updateSettings({ count: Number(selectedValue) })}>
          {Array.from({ length: 7 }, (_, index) => <ChoiceOption key={index} value={index + 1}>{index + 1}</ChoiceOption>)}
        </Selection></ChoiceField>}
      {table.mode === 'presence' && <ChoiceField className="field" label={t('Bônus de Carisma', 'Presence bonus')}>
        <Selection value={draft.settings.presence} onChange={(selectedValue) => updateSettings({ presence: Number(selectedValue) })}>
          {Array.from({ length: 8 }, (_, presence) => <ChoiceOption key={presence} value={presence}>{presence ? `+${presence}` : '0'}</ChoiceOption>)}
        </Selection></ChoiceField>}
      {table.mode === 'highest' && <label className="gm-library-check"><input type="checkbox" checked={draft.settings.highest}
        onChange={(event) => updateSettings({ highest: event.currentTarget.checked })} />{t('Metade dos PV ou menos', 'Half HP or below')}</label>}
      <label className="field">{table.mode === 'cards' ? t('Número da carta física', 'Physical card number') : t(`Resultado informado · ${label}`, `Entered result · ${label}`)}
        <input type="text" inputMode="numeric" value={draft.text} aria-invalid={result.kind === 'invalid' || undefined}
          onChange={(event) => change({ text: event.currentTarget.value, settings: draft.settings })} />
      </label>
      <button type="button" className="button" disabled={!valid.length} onClick={roll}>
        <Dices size={16} aria-hidden="true" />{table.mode === 'cards' ? t('Tirar carta', 'Draw card') : t(`Rolar ${label}`, `Roll ${label}`)}
      </button>
    </div>
    {result.kind !== 'empty' && <div role="status" className={result.kind === 'resolved' ? 'gm-table-result' : 'warning'}>
      {draft.roll && draft.roll.faces.length > 0 && <p>{t('Dados', 'Dice')} {draft.roll.faces.join(' · ')}
        {draft.roll.kept.length < draft.roll.faces.length && ` · ${t('Maior', 'Higher')} ${draft.roll.kept[0]}`}
        {draft.roll.modifier > 0 && ` · +${draft.roll.modifier} ${t('Carisma', 'Presence')}`}</p>}
      {result.kind === 'resolved' && <><p><strong>{result.value}</strong> · <MechanicalText text={result.entry.result[index]} />{result.entry.homebrew && <HomebrewIcon />}</p>
        <ResultLinks row={result.entry} /></>}
      {result.kind === 'invalid' && <p>{table.dice === 'd66' ? t('Use um número com dois algarismos de 1 a 6, como 14 ou 62.',
        'Use two digits from 1 to 6, such as 14 or 62.') : table.mode === 'cards' ? t('Use o número de uma carta disponível.', 'Enter an available card number.')
        : t(`Informe um inteiro entre ${valid[0]} e ${valid[valid.length - 1]}.`, `Enter a whole number from ${valid[0]} to ${valid[valid.length - 1]}.`)}</p>}
      {result.kind === 'unlisted' && <p>{t(`O resultado ${result.value} é válido. A edição não traz uma entrada para ele.`,
        `Result ${result.value} is valid. This edition provides no entry for it.`)}</p>}
    </div>}
    <table className="rule-table gm-library-result-table">
      <thead><tr>{table.mode === 'cards' && <th scope="col">{t('No baralho', 'In deck')}</th>}<th scope="col">{table.mode === 'cards'
        ? t('Carta', 'Card') : label}</th><th scope="col">{t('Entrada', 'Entry')}</th></tr></thead>
      <tbody>{table.rows.map((row) => <tr key={row.first} data-matched={result.kind === 'resolved' && result.entry === row || undefined}>
        {table.mode === 'cards' && <td><input type="checkbox" aria-label={t(`Carta ${row.first} disponível`, `Card ${row.first} available`)}
          checked={!draft.settings.removed.includes(row.first)} onChange={(event) => updateSettings({ removed: event.currentTarget.checked
            ? draft.settings.removed.filter((index) => index !== row.first) : [...draft.settings.removed, row.first] })} /></td>}
        <th scope="row">{row.first === row.last ? row.first : row.last === Infinity ? `${row.first}+` : `${row.first}–${row.last}`}</th>
        <td><MechanicalText text={row.result[index]} />{row.homebrew && <HomebrewIcon />}{(result.kind !== 'resolved' || result.entry !== row) && <ResultLinks row={row} />}</td>
      </tr>)}</tbody>
    </table>
    {table.id === 'tesouro' && <p><a href={routePath('guia-inventario')}>{t('Inventário e equipamentos no Guia do Jogador', 'Inventory and equipment in the Player Guide')}</a></p>}
    <BookPages pages={table.pages ?? (table.page ? [table.page] : [])} />
  </article>
}

export function GmTableLibrary({ active, entry, close }: { active: boolean; entry?: string; close: () => void }) {
  const t = useT()
  const language = useLanguage()
  const index = language === 'en' ? 1 : 0
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [dice, setDice] = useState('')
  const [descending, setDescending] = useState(false)
  const [rolls, setRolls] = useState<Record<string, TableDraft>>({})
  const selected = active && entry ? gmRandomTableById.get(entry) : undefined
  const filters = Boolean(query || category || dice || descending)
  const words = query.trim().split(/\s+/).filter(Boolean)
  const candidates = gmRandomTables.filter(({ id }) => words.every((word) => contains(keywords.get(id) ?? '', word)))
  const selection = { category, dice }
  const optionsFor = availableFilters(candidates, selection, matchesTableFilters)
  const results = candidates.filter((table) => matchesTableFilters(table, selection))
    .sort((a, b) => a.title[index].localeCompare(b.title[index], language) * (descending ? -1 : 1))
  return <section hidden={!active} aria-label={t('Catálogo de tabelas do mestre', 'GM table catalog')}>
    <div className="reference-tools gm-library-tools">
      <label className="field"><span>{t('Buscar tabelas', 'Search tables')}</span>
        <span className="library-search-field"><Search size={16} aria-hidden="true" />
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('Ex.: tesouro, viagem', 'E.g. loot, travel')} />
        </span></label>
      <ReferenceFilter id="gm-table-category" label={t('Categoria', 'Category')} value={category} onChange={setCategory}
        blank={t('Todas as categorias', 'All categories')} options={optionsFor('category',
          (Object.keys(gmTableCategories) as GmTableCategory[]).map((id) => ({ id, name: gmTableCategories[id][index] })))} />
      <ReferenceFilter id="gm-table-dice" label={t('Dados', 'Dice')} value={dice} onChange={setDice}
        blank={t('Qualquer expressão', 'Any expression')} options={optionsFor('dice', [
          ...diceFilters.map((id) => ({ id, name: id })), { id: 'cards', name: t('Baralho', 'Deck') },
        ])} />
      <ChoiceField className="field" label={t('Ordenação', 'Order')}><Selection value={descending ? 'desc' : 'asc'} onChange={(selectedValue) => setDescending(selectedValue === 'desc')}>
        <ChoiceOption value="asc">A–Z</ChoiceOption><ChoiceOption value="desc">Z–A</ChoiceOption>
      </Selection></ChoiceField>
    </div>
    <div className="gm-library-count"><p className="quiet" role="status">{t(`${results.length} de ${gmRandomTables.length} tabelas`, `${results.length} of ${gmRandomTables.length} tables`)}</p>
      {filters && <button className="text-button" type="button" onClick={() => { setQuery(''); setCategory(''); setDice(''); setDescending(false) }}>{t('Limpar filtros', 'Clear filters')}</button>}
    </div>
    {results.length ? <ul className="reference-grid" aria-label={t('Tabelas', 'Tables')}>
      {results.map((table) => <ReferenceCard key={table.id} kind="bestiary" catalog="tables" title={titleCase(table.title[index])} preview={table.description[index]}
        metadata={`${gmTableCategories[table.category][index]} · ${table.mode === 'cards' ? t('Baralho', 'Deck') : table.dice}`}
        actionLabel={t('Abrir tabela', 'Open table')} open={() => openGmLibraryEntry(gmLibraryHref('tables', table.id))} />)}
    </ul> : <p>{t('Nenhuma tabela corresponde aos filtros atuais.', 'No tables match the current filters.')}</p>}
    <GmLibraryPanel catalog="tables" title={selected && titleCase(selected.title[index])} close={close}>
      {selected && <TableReader table={selected} draft={rolls[selected.id] ?? emptyDraft}
        change={(draft) => setRolls((current) => ({ ...current, [selected.id]: draft }))} />}
    </GmLibraryPanel>
  </section>
}
