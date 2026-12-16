import { routePath } from '../navigation'
import { Sprite } from '../art/Sprite'
import { ChoiceField, ChoiceOption, Selection } from './Selection'
import { creatureTypeMarker } from './identity-icons'
import { useMemo, useState } from 'react'
import { Crown, Feather, Search, Shield } from 'lucide-react'
import { GmWinterFacts } from './GmWinterFacts'
import { creatureDamage, creatureMovement, creatureStatNames, creatureZones, gmReferenceProfileById, gmReferenceProfiles as rulebookProfiles, gmTitioProfiles } from '@vagabond/rulebook/gm-reference-profiles'
import type { GmReferenceProfile, GmProfileNumber } from '@vagabond/rulebook/gm-reference-profiles'
import { gmRandomTableById } from '@vagabond/rulebook/gm-random-tables'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { statusRules } from '@vagabond/rulebook/status'
import { beastSize, beastStatText } from './BeastReference'
import { nimbleMarker } from './BeastIndicators'
import { BookPages } from './BookPages'
import { fold } from './controls'
import { CreatureOverview } from './CreatureOverview'
import { CreatureMeasures, creatureType } from './CreatureReference'
import { GmLibraryPanel } from './GmLibraryPanel'
import { matchesHomebrew, useHomebrewOptions } from './HomebrewFilter'
import { displayName, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'
import { ReferenceCard } from './RulesReference'
import { availableFilters, ReferenceFilter } from './reference-filters'
import type { RuleMarker } from './RuleMarker'
import { followGmLibraryEntry, gmLibraryHref, openGmLibraryEntry } from './reference-routes'

const gmReferenceProfiles = [...rulebookProfiles, ...gmTitioProfiles]
const types = [...new Set(gmReferenceProfiles.flatMap((profile) => profile.types))].sort()
const sizes = ['Small', 'Medium', 'Large', 'Huge', 'Giant', 'Colossal']
const numberKeys = ['hd', 'hp', 'threat', 'armor', 'morale'] as const
type Range = { min?: string; max?: string }
type ProfileFilters = { homebrew: string; type: string; size: string; movement: string; damage: string; immune: string; status: string;
  weak: string; trait: string; ranges: Partial<Record<GmProfileNumber, Range>> }
const initialFilters: ProfileFilters = { homebrew: '', type: '', size: '', movement: '', damage: '', immune: '', status: '', weak: '', trait: '', ranges: {} }
const hasWord = (text: string | undefined, term: string) => Boolean(text && new RegExp(`\\b${term}\\b`, 'i').test(text))
const isNimble = ({ actions }: GmReferenceProfile) => actions.some((action) => action.startsWith('Nimble:'))
const statText = (key: string, value: string, english: boolean) => key === 'Zone' && !english ? creatureZones[value] ?? value
  : value === '-' ? '—' : beastStatText(english ? value : value.replace(/\bAdamant Weapons\b/g, 'Armas de Adamante'), english)
const keywords = new Map(gmReferenceProfiles.map((entry) => [entry.id, fold([entry.name, entry.original, entry.id, entry.adventure && "Titio do Doce 2024", entry.type, creatureType(entry.type, false),
  entry.size, beastSize(entry.size, false), entry.threat, entry.description,
  entry.overview?.pt, entry.overview?.en, entry.beast?.description.pt, entry.beast?.description.en,
  ...Object.entries(entry.stats).flatMap(([key, value]) => [key, creatureStatNames[key], value, statText(key, value, false)]),
  ...entry.actions, ...entry.translation, isNimble(entry) && 'Ágil', ...creatureDamage.filter(([id]) => entry.damage.includes(id)).flat(),
  ...creatureMovement.filter(([id]) => entry.moves.includes(id)).flat(),
].filter(Boolean).join(' '))]))

const traits = {
  cast: ['Conjuração', 'Spellcasting'], ranged: ['Ataque à distância', 'Ranged attack'],
  magic: ['Proteção ou Resistência à magia', 'Magic ward or resistance'], boss: ['Chefe em aventura publicada', 'Boss in a published quest'],
} as const
type Trait = keyof typeof traits
const hasTrait = (entry: GmReferenceProfile, trait: Trait) => trait === 'boss' ? entry.boss
  : entry.actions.some((action) => (trait === 'cast' ? /\[Cast\b/i : trait === 'ranged' ? /\[Ranged(?: Attack)?\b/i : /\bMagic (?:Ward|Resistance)\b/i).test(action))

function matchesProfileFilters(profile: GmReferenceProfile, filters: ProfileFilters) {
  return matchesHomebrew(profile, filters.homebrew)
    && (!filters.type || profile.types.includes(filters.type))
    && (!filters.size || profile.size.split(/[\[\]/]/).includes(filters.size))
    && (!filters.movement || profile.moves.some((type) => type === filters.movement))
    && (!filters.damage || profile.damage.some((type) => type === filters.damage))
    && (!filters.immune || hasWord(profile.stats.Immune, filters.immune))
    && (!filters.status || hasWord(profile.stats['Status Immunities'], filters.status === 'Charmed' ? 'Charm(?:ed)?'
      : filters.status === 'Fatigued' ? 'Fatigue(?:d)?' : filters.status))
    && (!filters.weak || hasWord(profile.stats.Weak, filters.weak))
    && (!filters.trait || hasTrait(profile, filters.trait as Trait))
    && numberKeys.every((key) => {
      const range = filters.ranges[key]
      return !range || !range.min && !range.max || profile.numbers[key].some((value) =>
        (!range.min || value >= Number(range.min)) && (!range.max || value <= Number(range.max)))
    })
}

function originalActions(lines: string[]) {
  const sections: { title: string; entries: string[] }[] = [{ title: 'Actions and Abilities', entries: [] }]
  for (const line of lines) {
    if (['ACTIONS', 'ABILITIES', 'VARIANTS'].includes(line)) sections.push({ title: titleCase(line.toLowerCase()), entries: [] })
    else sections[sections.length - 1].entries.push(line)
  }
  return sections.filter(({ entries }) => entries.length)
}

function ActionText({ text }: { text: string }) {
  const divider = text.indexOf(':')
  return divider > 0 && divider < 90 ? <><strong>{text.slice(0, divider)}</strong> · <MechanicalText text={text.slice(divider + 1).trim()} /></>
    : <MechanicalText text={text} />
}

function ProfileReader({ profile }: { profile: GmReferenceProfile }) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const threat = english ? profile.threat : profile.threat.replaceAll('.', ',')
  const name = displayName(english ? 'en' : 'pt', profile)
  const hp = profile.id === 'grim-reaper' ? t('Metade dos PV de quem o invocou', 'Half its summoner’s HP') : profile.hp
  const beastDescription = profile.beast?.description[language]

  if(profile.adventure) return <article className="reference-entry gm-profile-reader" lang="pt-BR">
    <Sprite id={profile.id}/>
    <GmWinterFacts entry={profile.adventure}/>
    {[profile.adventure.actions,profile.adventure.abilities].map((lines,i)=>lines.length>0&&<section key={i}>
      <h3>{i?'Habilidades':'Ações'}</h3>
      <ul className="gm-profile-actions">{lines.map(line=><li key={line}><ActionText text={line}/></li>)}</ul>
    </section>)}
  </article>
  return <article className="reference-entry gm-profile-reader">
      <Sprite id={profile.id} />
    {!english && name !== profile.original && <p className="quiet" lang="en">{profile.original}</p>}
    {profile.overview && <CreatureOverview description={profile.overview} />}
    {beastDescription && <p><MechanicalText text={beastDescription} /></p>}
    <dl className="reference-facts">
      <div><dt>{t('Tipo', 'Type')}</dt><dd>{creatureType(profile.type, english)}</dd></div>
      <div><dt>{t('Tamanho', 'Size')}</dt><dd>{beastSize(profile.size, english)}</dd></div>
      {profile.stats.HD && <div><dt>{t('Dados de Vida', 'Hit Dice')}</dt><dd className="reference-measure" data-value="hd">{profile.stats.HD.split(' ')[0]}</dd></div>}
      {hp !== null && <div><dt>{t('Pontos de Vida', 'Hit Points')}</dt><dd className="reference-measure" data-value="hp">{hp}</dd></div>}
      {threat && <div><dt>{t('Nível de Ameaça', 'Threat Level')}</dt><dd>{threat}</dd></div>}
      {Object.entries(profile.stats).filter(([key]) => key !== 'HD' && key !== 'HP').map(([key, value]) => <div key={key} data-wide={value.length > 38 || undefined}>
        <dt>{english ? key : creatureStatNames[key] ?? key}</dt><dd>{statText(key, value, english)}</dd>
      </div>)}
    </dl>
    {profile.boss && <p><a href={gmLibraryHref('guide', 'liga-confrontacao')}>{t('Confrontação da Liga Ruinosa', 'Ruinous League confrontation')}</a></p>}
    {english ? <div className="gm-library-printed">
      {profile.description && <p>{profile.description}</p>}
      {originalActions(profile.actions).map(({ title, entries }, group) => <section key={`${title}-${group}`}>
        <h3>{title}</h3>
        <ul className="gm-profile-actions">{entries.map((text, index) => <li key={index}><ActionText text={text} /></li>)}</ul>
      </section>)}
    </div> : profile.translation.length > 0 && <section><h3>Ações e Habilidades</h3>
      <ul className="gm-profile-actions">{profile.translation.map((text, index) => <li key={index}><ActionText text={text} /></li>)}</ul>
    </section>}
    {profile.links.length > 0 && <ul className="gm-library-links">{profile.links.map((id) => <li key={id}>
      <a href={gmLibraryHref('tables', id)} onClick={followGmLibraryEntry}>{titleCase(gmRandomTableById.get(id)!.title[english ? 1 : 0])}</a>
    </li>)}</ul>}
    {profile.stats['Status Immunities'] && <p><a href={routePath('guia-condicoes')}>{t('Estados no Guia do Jogador', 'Statuses in the Player Guide')}</a></p>}
    {!profile.homebrew && (profile.source === 'icemark' ? <p className="quiet">Icemark v1.4 · p. {profile.page}</p> : <BookPages pages={[profile.page]} />)}
  </article>
}

export function GmBestiaryLibrary({ active, entry, close }: { active: boolean; entry?: string; close: () => void }) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<ProfileFilters>(initialFilters)
  const [sort, setSort] = useState<GmProfileNumber | 'name'>('name')
  const [descending, setDescending] = useState(false)
  const [advanced, setAdvanced] = useState(false)
  const homebrewOptions = useHomebrewOptions()
  const names: Record<GmProfileNumber, string> = { hd: t('Dados de Vida', 'Hit Dice'), hp: t('Pontos de Vida', 'Hit Points'),
    threat: t('Nível de Ameaça', 'Threat Level'), armor: t('Armadura', 'Armor'), morale: t('Moral', 'Morale') }
  const chosen = active && entry ? gmReferenceProfileById.get(entry) : undefined
  const filterCount = Object.entries(filters).filter(([key, value]) => key !== 'ranges' && value).length
    + Object.values(filters.ranges).filter((range) => range.min || range.max).length
  const patch = <K extends keyof ProfileFilters>(key: K, value: ProfileFilters[K]) => setFilters((state) => ({ ...state, [key]: value }))

  const candidates = useMemo(() => {
    const words = query.trim().split(/\s+/).filter(Boolean).map(fold)
    return gmReferenceProfiles.filter(({ id }) => words.every((word) => (keywords.get(id) ?? '').includes(word)))
  }, [query])
  const results = useMemo(() => candidates.filter((profile) => matchesProfileFilters(profile, filters))
      .sort((left, right) => {
        const alphabetical = displayName(language, left).localeCompare(displayName(language, right), language)
        const order = descending ? -1 : 1
        if (sort === 'name') return alphabetical * order
        const a = left.numbers[sort][0]
        const b = right.numbers[sort][0]
        if (a === undefined || b === undefined) return Number(a === undefined) - Number(b === undefined) || alphabetical
        return (a - b) * order || alphabetical
      }), [candidates, filters, language, sort, descending])

  const optionsFor = availableFilters(candidates, filters, matchesProfileFilters)
  const damageOptions = creatureDamage.map(([id, pt]) => ({ id, name: english ? id : pt }))
  const advancedOptions = [
    { key: 'movement', label: t('Modo de movimento', 'Movement mode'), blank: t('Qualquer modo', 'Any mode'),
      options: optionsFor('movement', creatureMovement.map(([id, pt]) => ({ id, name: english ? id : pt }))) },
    { key: 'damage', label: t('Dano indicado nas Ações', 'Damage named in Actions'), blank: t('Qualquer dano', 'Any damage'),
      options: optionsFor('damage', damageOptions) },
    { key: 'immune', label: t('Imunidade', 'Immunity'), blank: t('Qualquer', 'Any'), options: optionsFor('immune', damageOptions) },
    { key: 'status', label: t('Imunidade a estado', 'Status immunity'), blank: t('Qualquer estado', 'Any status'),
      options: optionsFor('status', Object.values(statusRules).map((status) => ({ id: status.en.name, name: status[language].name }))) },
    { key: 'weak', label: t('Fraqueza', 'Weakness'), blank: t('Qualquer', 'Any'), options: optionsFor('weak', damageOptions) },
    { key: 'trait', label: t('Capacidade ou papel', 'Capability or role'), blank: t('Qualquer', 'Any'),
      options: optionsFor('trait', Object.entries(traits).map(([id, label]) => ({ id, name: label[english ? 1 : 0] }))) },
  ] as const
  const availableRanges = numberKeys.filter((key) => {
    const range = filters.ranges[key]
    if (range?.min || range?.max) return true
    return results.some((profile) => profile.numbers[key].length > 0)
  })
  return <section hidden={!active} aria-label={t('Catálogo de criaturas do mestre', 'GM creature catalog')}>
    <div className="reference-tools gm-library-tools">
      <label className="field"><span>{t('Buscar criaturas', 'Search creatures')}</span>
        <span className="library-search-field"><Search size={16} aria-hidden="true" />
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('Ex.: golem, fogo, voar', 'E.g. golem, fire, fly')} />
        </span></label>
      <ReferenceFilter id="gm-bestiary-type" label={t('Tipo de criatura', 'Creature type')} value={filters.type} onChange={(value) => patch('type', value)}
        blank={t('Qualquer tipo', 'Any type')} options={optionsFor('type', types.map((id) => ({ id, name: creatureType(id, english) })))} />
      <ReferenceFilter id="gm-bestiary-size" label={t('Tamanho', 'Size')} value={filters.size} onChange={(value) => patch('size', value)}
        blank={t('Qualquer tamanho', 'Any size')} options={optionsFor('size', sizes.map((id) => ({ id, name: beastSize(id, english) })))} />
      <ReferenceFilter id="gm-bestiary-homebrew" label={t('Origem', 'Source')} value={filters.homebrew} onChange={(value) => patch('homebrew', value)}
        blank={t('Todo o conteúdo', 'All content')} options={optionsFor('homebrew', homebrewOptions)} />
      <ChoiceField className="field" label={t('Ordenar por', 'Sort by')}><Selection value={sort} onChange={(selectedValue) => setSort(selectedValue as typeof sort)}>
        <ChoiceOption value="name">{t('Nome', 'Name')}</ChoiceOption>{numberKeys.map((key) => <ChoiceOption value={key} key={key}>{names[key]}</ChoiceOption>)}
      </Selection></ChoiceField>
      <ChoiceField className="field" label={t('Ordem', 'Order')}><Selection value={descending ? 'desc' : 'asc'} onChange={(selectedValue) => setDescending(selectedValue === 'desc')}>
        <ChoiceOption value="asc">{t('Crescente', 'Ascending')}</ChoiceOption><ChoiceOption value="desc">{t('Decrescente', 'Descending')}</ChoiceOption>
      </Selection></ChoiceField>
    </div>
    {(availableRanges.length > 0 || advancedOptions.some(({ options }) => options.length > 0)) &&
    <details className="reference gm-library-filters" open={advanced} onToggle={(event) => setAdvanced(event.currentTarget.open)}>
      <summary>{t('Filtros avançados', 'Advanced filters')}</summary>
      {availableRanges.length > 0 && <div className="gm-library-ranges">
        {availableRanges.map((key) => <fieldset key={key}><legend>{names[key]}</legend>
          {(['min', 'max'] as const).map((edge) => <label key={edge} className="field">{edge === 'min' ? t('Mínimo', 'Minimum') : t('Máximo', 'Maximum')}
            <input aria-label={`${names[key]} · ${edge === 'min' ? t('mínimo', 'minimum') : t('máximo', 'maximum')}`} type="number" min="0" step={key === 'threat' ? '.1' : '1'}
              value={filters.ranges[key]?.[edge] ?? ''} onChange={(event) => patch('ranges', {
                ...filters.ranges, [key]: { ...filters.ranges[key], [edge]: event.target.value },
              })} />
          </label>)}
        </fieldset>)}
      </div>}
      {advancedOptions.some(({ options }) => options.length > 0) && <div className="reference-filters gm-library-advanced">
        {advancedOptions.map(({ key, ...field }) => <ReferenceFilter key={key} id={`gm-bestiary-${key}`}
          value={filters[key]} onChange={(value) => patch(key, value)} {...field} />)}
      </div>}
    </details>}
    <div className="gm-library-count">
      <p className="quiet" role="status">{t(`${results.length} de ${gmReferenceProfiles.length} criaturas`, `${results.length} of ${gmReferenceProfiles.length} creatures`)}
        {filterCount > 0 && ` · ${t(`${filterCount} filtros ativos`, `${filterCount} active filters`)}`}</p>
      {(query || filterCount > 0 || sort !== 'name' || descending) && <button className="text-button" type="button" onClick={() => {
        setQuery(''); setFilters(initialFilters); setSort('name'); setDescending(false)
      }}>{t('Limpar filtros', 'Clear filters')}</button>}
    </div>
    {results.length > 0 ? <ul className="reference-grid" aria-label={t('Criaturas', 'Creatures')}>
      {results.map((profile) => {
        const type = creatureTypeMarker(profile.type, creatureType(profile.type, english))
        const markers: RuleMarker[] = type ? [type] : []
        if (profile.boss) markers.push({ icon: Crown, tone: 'melee', label: traits.boss[english ? 1 : 0] })
        if (profile.moves.some((move) => move === 'Fly')) markers.push({ icon: Feather, tone: 'exploration', label: t('Voo', 'Flight') })
        if (profile.stats.Immune || profile.stats['Status Immunities']) markers.push({ icon: Shield, tone: 'magic', label: t('Imunidades', 'Immunities') })
        if (isNimble(profile)) markers.push(nimbleMarker(t))
        const metadata = <CreatureMeasures hd={profile.hd === null ? undefined : profile.stats.HD?.split(' ')[0] ?? profile.hd}
          hp={profile.hp ?? undefined} variableHp={profile.hp === null}
          extra={profile.threat ? t('NA', 'TL') + ' ' + (english ? profile.threat : profile.threat.replaceAll('.', ',')) : undefined} />
        return <ReferenceCard illustration={<Sprite id={profile.id} />} key={profile.id} title={displayName(language, profile)} kind="bestiary" markers={markers} metadata={metadata}
          preview={`${creatureType(profile.type, english)} · ${beastSize(profile.size, english)}`}
          open={() => openGmLibraryEntry(gmLibraryHref('bestiary', profile.id))} />
      })}
    </ul> : <p>{t('Nenhuma criatura corresponde aos filtros atuais.', 'No creatures match the current filters.')}</p>}
    <GmLibraryPanel catalog="bestiary" title={chosen && displayName(language, chosen)} close={close}>
      {chosen && <ProfileReader profile={chosen} />}
    </GmLibraryPanel>
  </section>
}
