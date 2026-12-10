import { createHash } from 'node:crypto'
import { ruleCatalogs } from '@vagabond/contracts/rules'
import type { RuleCatalog, RuleEntry } from '@vagabond/contracts/rules'
import type { Language } from '@vagabond/contracts/api'
import { ancestries, classes, perks } from '@vagabond/rulebook/people'
import type { Feature } from '@vagabond/rulebook/people'
import classReferences from '@vagabond/rulebook/class-reference.json' with { type: 'json' }
import { englishPeopleText } from '@vagabond/rulebook/people-en'
import { describeAncestry, describeClass } from '@vagabond/rulebook/people-help'
import { alchemyItems, deliveries, spells } from '@vagabond/rulebook/magic'
import { englishAlchemyItems, englishDeliveries, englishSpells } from '@vagabond/rulebook/magic-en'
import { equipment, metals, startingPacks } from '@vagabond/rulebook/gear'
import { gearDescriptionsEn, metalsEn } from '@vagabond/rulebook/gear-en'
import { relics } from '@vagabond/rulebook/relics'
import { creatureProfiles, eligibleCreature } from '@vagabond/rulebook/creature-profiles'
import { creatureActions } from '@vagabond/rulebook/creature-actions'
import { gmReferenceProfiles } from '@vagabond/rulebook/gm-reference-profiles'
import { gmRandomTables } from '@vagabond/rulebook/gm-random-tables'
import { gmRules, gmRuleTables } from '@vagabond/rulebook/gm-rules'
import { playerGuide } from '@vagabond/rulebook/player-guide'
import { englishPlayerGuide } from '@vagabond/rulebook/player-guide-en'
import { englishSkillDescriptions, englishSkills, englishStats, englishTypes, englishDamageBases } from '@vagabond/rulebook/locale'
import { skills, stats } from '@vagabond/rulebook/character-rules'
import { statusRules } from '@vagabond/rulebook/status'
import { rulebookVersion } from '@vagabond/rulebook/version'
import { ApiError, methodNotAllowed, queryInt } from './http'

type Range = 'hd' | 'hp' | 'threat' | 'armor' | 'morale'
const ranges = ['hd', 'hp', 'threat', 'armor', 'morale'] as const
const facets = ['type', 'size', 'category', 'training', 'stat', 'spell', 'damage', 'movement', 'use'] as const
const nameCollators = { pt: new Intl.Collator('pt'), en: new Intl.Collator('en') }
const compareIds = new Intl.Collator().compare
type Bilingual = {
  id: string
  name: readonly [string, string]
  pages: readonly number[]
  data: readonly [unknown, unknown]
  filters: Record<string, readonly string[]>
  numbers: Partial<Record<Range, number[]>>
}
type Indexed = Bilingual & { catalog: RuleCatalog; keyword: string }
type Named = { id: string; name: string; original?: string; page?: number | null; pages?: readonly number[]; homebrew?: true }

const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const words = (text: string) => fold(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean)
const bilingual = (id: string, name: Bilingual['name'], pages: Bilingual['pages'], data: Bilingual['data'],
  filters: Bilingual['filters'] = {}, numbers: Bilingual['numbers'] = {}): Bilingual => ({ id, name, pages, data, filters, numbers })
const fromNamed = <T extends Named>(entry: T, english: unknown = entry, filters?: Bilingual['filters'], numbers?: Bilingual['numbers']) =>
  bilingual(entry.id, [entry.name, entry.original ?? entry.name], entry.homebrew ? [] : entry.pages ?? (entry.page ? [entry.page] : []),
    [entry, english], filters, numbers)
const translateFeature = <T extends Feature>(entry: T) => ({
  ...entry, name: entry.original, text: entry.englishText ?? englishPeopleText[`${entry.page}:${entry.original}`] ?? entry.text,
})
const englishTopics = new Map(englishPlayerGuide.flatMap(({ topics }) => topics.map((topic) => [topic.id, topic])))
const reference = classReferences as Record<string, unknown>
const fromCreature = (entry: typeof creatureProfiles[number]) => fromNamed(
  { ...entry, actions: creatureActions[entry.id] }, { ...entry, actions: creatureActions[entry.id] },
  { type: [entry.type], size: [entry.size],
    use: (['druid', 'polymorph', 'familiar', 'companion', 'summon', 'raise'] as const).filter((use) => eligibleCreature(entry, use, entry.hd)) },
  { hd: [entry.hd], hp: typeof entry.hp === 'number' ? [entry.hp] : undefined },
)

function catalogs(): Record<RuleCatalog, Bilingual[]> {
  return {
    classes: classes.map((entry) => {
      const enriched = { ...entry, reference: reference[entry.id] }
      return bilingual(entry.id, [entry.name, entry.original], entry.page ? [entry.page] : [],
        [{ ...enriched, description: describeClass(entry, undefined, false) }, {
          ...enriched, name: entry.original, description: describeClass(entry, undefined, true), features: entry.features.map(translateFeature),
        }], { training: entry.trainings })
    }),
    ancestries: ancestries.map((entry) => bilingual(entry.id, [entry.name, entry.original], entry.page ? [entry.page] : [],
      [{ ...entry, description: describeAncestry(entry, false) }, {
        ...entry, name: entry.original, type: englishTypes[entry.type] ?? entry.type, size: englishTypes[entry.size] ?? entry.size,
        description: describeAncestry(entry, true), features: entry.features.map(translateFeature),
        damageImmunities: entry.damageImmunities?.map((damage) => englishDamageBases[damage]),
        damageReduction: entry.damageReduction && (entry.damageReduction === 'innate-spell'
          ? entry.damageReduction : englishDamageBases[entry.damageReduction]),
      }], { type: [entry.type], size: [entry.size], training: entry.trainings ?? [] })),
    attributes: (Object.keys(stats) as (keyof typeof stats)[]).map((id) =>
      bilingual(id, [stats[id], englishStats[id]], [], [stats[id], englishStats[id]])),
    skills: (Object.keys(skills) as (keyof typeof skills)[]).map((id) =>
      bilingual(id, [skills[id].name, englishSkills[id]], [], [skills[id], { ...skills[id], name: englishSkills[id], text: englishSkillDescriptions[id] }])),
    perks: perks.map((entry) => fromNamed(entry, translateFeature(entry), {
      training: entry.requires.flatMap((rule) => rule.kind === 'training' ? rule.any : []),
      stat: entry.requires.flatMap((rule) => rule.kind === 'stat' ? [rule.stat] : []),
      spell: entry.requires.flatMap((rule) => rule.kind === 'spell' ? rule.any : []),
    })),
    spells: spells.map((entry) => fromNamed(entry, { ...entry, name: entry.original, ...englishSpells[entry.id] })),
    deliveries: deliveries.map((entry, index) => {
      const english = englishDeliveries[index]
      return bilingual(entry.id, [entry.name, english.name], [95], [entry, { ...entry, ...english }])
    }),
    alchemy: alchemyItems.map((entry) => fromNamed(entry, { ...entry, name: entry.original,
      description: englishAlchemyItems[entry.id] }, { category: entry.kind ? [entry.kind] : [] })),
    equipment: equipment.map((entry) => fromNamed(entry, { ...entry, name: entry.original,
      description: gearDescriptionsEn[entry.id] ?? gearDescriptionsEn[entry.original] }, { category: [entry.category] })),
    metals: metals.map((entry) => bilingual(entry.id, [entry.name, metalsEn[entry.id] ?? entry.name], entry.page ? [entry.page] : [],
      [entry, { ...entry, name: metalsEn[entry.id] ?? entry.name }])),
    'starting-packs': startingPacks.map((entry) => fromNamed(entry)),
    relics: relics.map((entry) => fromNamed(entry, { ...entry, name: entry.original })),
    conditions: Object.entries(statusRules).map(([id, entry]) => bilingual(id, [entry.pt.name, entry.en.name], [], [entry.pt, entry.en])),
    creatures: creatureProfiles.map(fromCreature),
    'gm-creatures': gmReferenceProfiles.map((entry) => fromNamed(entry, entry, {
      type: entry.types, size: [entry.size], damage: entry.damage, movement: entry.moves,
    }, entry.numbers)),
    tables: [...new Map([...gmRuleTables, ...gmRandomTables].map((entry) => [entry.id, entry])).values()].map((entry) =>
      bilingual(entry.id, entry.title, 'pages' in entry && Array.isArray(entry.pages) ? entry.pages : [], [entry, entry],
        'category' in entry ? { category: typeof entry.category === 'string' ? [entry.category] : [] } : {})),
    'player-guide': playerGuide.flatMap(({ id, topics }) => topics.map((entry) => {
      const english = englishTopics.get(entry.id) ?? entry
      return bilingual(entry.id, [entry.title, english.title], entry.pages, [{ ...entry, category: id }, { ...english, category: id }],
        { category: [id] })
    })),
    'gm-guide': gmRules.map((entry) => bilingual(entry.id, entry.title, entry.pages, [entry, entry])),
  }
}

let index: Record<RuleCatalog, Indexed[]> | undefined
const getIndex = () => index ??= Object.fromEntries(Object.entries(catalogs()).map(([catalog, entries]) => [catalog,
  entries.map((entry): Indexed => ({
    ...entry, catalog: catalog as RuleCatalog,
    keyword: words(JSON.stringify([entry.id, entry.name, entry.data, entry.filters])).join(' '),
  })),
])) as Record<RuleCatalog, Indexed[]>

function publicJson(request: Request, data: unknown) {
  const serialized = JSON.stringify(data)
  const etag = '"' + createHash('sha256').update(serialized).digest('base64url') + '"'
  const headers = {
    'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=300',
    'CDN-Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    'X-Content-Type-Options': 'nosniff', ETag: etag,
  }
  const matches = request.headers.get('If-None-Match')?.split(',').some((tag) => tag.trim().replace(/^W\//, '') === etag || tag.trim() === '*')
  return matches ? new Response(null, { status: 304, headers }) : new Response(serialized, { headers })
}

const isCatalog = (value: string): value is RuleCatalog => (ruleCatalogs as readonly string[]).includes(value)

export function rules(request: Request, parts: readonly string[], query: URLSearchParams) {
  if (request.method !== 'GET') return methodNotAllowed(['GET'])
  const [resource, id, ...extra] = parts
  if (extra.length || !resource) throw new ApiError('NOT_FOUND', 'Rulebook resource not found.')
  const language = query.get('lang') ?? 'pt'
  if (language !== 'pt' && language !== 'en') throw new ApiError('BAD_REQUEST', 'Unsupported language.')
  const version = query.get('version')
  if (version && version !== rulebookVersion.catalogVersion) throw new ApiError('NOT_FOUND', 'Catalog version not found.')
  if (resource === 'version' && !id) return publicJson(request, rulebookVersion)
  const pick = (entry: Indexed, detail: boolean): Omit<RuleEntry, 'data'> | RuleEntry => {
    const locale = (language as Language) === 'en' ? 1 : 0
    const base = { id: entry.id, catalog: entry.catalog, name: entry.name[locale], pages: entry.pages }
    return detail ? { ...base, data: entry.data[locale] } : base
  }
  const available = getIndex()
  if (id) {
    const entry = isCatalog(resource) && available[resource].find((item) => item.id === id)
    if (!entry) throw new ApiError('NOT_FOUND', 'Rulebook entry not found.')
    return publicJson(request, { version: rulebookVersion, ...pick(entry, true) })
  }
  if (resource !== 'search' && !isCatalog(resource)) throw new ApiError('NOT_FOUND', 'Rulebook resource not found.')

  const q = query.get('q') ?? ''
  const terms = words(q)
  if (q.length > 120 || terms.length > 12 || (resource === 'search' && terms.join('').length < 2)) {
    throw new ApiError('BAD_REQUEST', 'Enter a search term between 2 and 120 characters.')
  }
  const selectedCatalog = query.get('catalog')
  if (selectedCatalog && (resource !== 'search' || !isCatalog(selectedCatalog))) {
    throw new ApiError('BAD_REQUEST', 'Unknown catalog filter.')
  }
  const ids = query.get('ids')?.split(',') ?? []
  if (ids.length > 50 || ids.some((item) => !/^[\w-]{1,100}$/.test(item))) throw new ApiError('BAD_REQUEST', 'Invalid batch ids.')
  const offset = queryInt(query.get('offset'), 0, 0, 10000, 'offset')
  const limit = queryInt(query.get('limit'), ids.length || 30, 1, 100, 'limit')
  const selection = resource === 'search' ? selectedCatalog && isCatalog(selectedCatalog) ? available[selectedCatalog] : Object.values(available).flat()
    : available[resource as RuleCatalog]
  const facetFilters = facets.flatMap((facet) => {
    const value = query.get(facet)
    if (!value) return []
    if (value.length > 80) throw new ApiError('BAD_REQUEST', 'Filter value is too long.')
    return [[facet, fold(value)] as const]
  })
  const numberFilters = ranges.flatMap((range) => {
    const min = query.get(range + 'Min')
    const max = query.get(range + 'Max')
    if (min === null && max === null) return []
    const from = queryInt(min, 0, 0, 100000, range + 'Min')
    const to = queryInt(max, 100000, 0, 100000, range + 'Max')
    if (from > to) throw new ApiError('BAD_REQUEST', 'Invalid numeric range.')
    return [[range, from, to] as const]
  })
  const filtered = selection.filter((entry) => (!ids.length || ids.includes(entry.id))
    && terms.every((term) => entry.keyword.includes(term) || term.length > 3 && term.endsWith('s') && entry.keyword.includes(term.slice(0, -1)))
    && facetFilters.every(([facet, value]) => entry.filters[facet]?.some((option) => fold(option) === value))
    && numberFilters.every(([range, min, max]) => entry.numbers[range]?.some((value) => value >= min && value <= max)))

  const sort = query.get('sort') ?? 'name'
  if (sort !== 'name' && sort !== '-name' && sort !== 'id' && sort !== 'hd') throw new ApiError('BAD_REQUEST', 'Unknown sort order.')
  const locale = language === 'en' ? 1 : 0
  const compareNames = nameCollators[language].compare
  filtered.sort((a, b) => sort === 'id' ? compareIds(a.id, b.id) :
    (sort === 'hd' ? (a.numbers.hd?.[0] ?? Infinity) - (b.numbers.hd?.[0] ?? Infinity) : 0)
    || (sort === '-name' ? -1 : 1) * compareNames(a.name[locale], b.name[locale])
    || compareIds(a.id, b.id))
  const detail = ids.length > 0 || query.get('detail') === 'true'
  if (detail && limit > 50) throw new ApiError('BAD_REQUEST', 'A detailed response supports up to 50 entries.')
  return publicJson(request, { version: rulebookVersion, total: filtered.length, limit, offset,
    items: filtered.slice(offset, offset + limit).map((entry) => pick(entry, detail)) })
}
