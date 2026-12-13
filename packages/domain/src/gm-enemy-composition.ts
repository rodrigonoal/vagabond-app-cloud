import { creatureEncounterHp, creatureVariants, gmEncounterCreatures } from '@vagabond/rulebook/gm-creatures'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { gmCreatureThreatUnits, gmThreatUnits } from '@vagabond/rulebook/gm-threat'
import { gmCreatureSpeeds } from './gm-speed'
import { gmSeededRandom } from './gm-generation-random'

export const gmCompositionPatterns = ['auto', 'solo', 'pair', 'uniform', 'mixed', 'patrol', 'leader', 'pack', 'horde', 'elite'] as const
export const gmEncounterHabitats = ['interior', 'outdoor', 'underground', 'aquatic'] as const
export const gmCompositionLimit = 24
export type GmCompositionPattern = typeof gmCompositionPatterns[number]
export type GmEncounterHabitat = typeof gmEncounterHabitats[number]
export type GmCompositionRequest = {
  budgetTl: number; pattern: GmCompositionPattern; min?: number; max?: number
  family?: string; habitat?: GmEncounterHabitat; required?: string; excluded?: readonly string[]
}
export type GmCreatureOrder = { profileId: string; variant: number; copies: number }

// Search tags for preparation, assembled from the catalog's creature identities and habitats.
// Membership groups compatible species for composition. It asserts no allegiance in the fiction.
const groups: [string, GmEncounterHabitat[], string[]][] = [
  ['canids', ['outdoor'], ['wolf', 'dire-wolf', 'fox', 'jackal', 'coyote', 'warg', 'dog']],
  ['bears', ['outdoor', 'underground'], ['bear', 'bear-dire', 'bear-polar']],
  ['bats', ['underground', 'interior'], ['bat', 'bat-giant']],
  ['spiders', ['underground', 'interior', 'outdoor'], ['spider', 'spider-giant', 'tarantula-giant', 'phase-spider']],
  ['shore', ['aquatic'], ['alligator-crocodile', 'alligator-crocodile-giant', 'crayfish-giant', 'frog-toad', 'frog-toad-giant',
    'hippopotamus', 'hippopotamus-behemoth', 'leech-giant', 'electric-eel']],
  ['marine', ['aquatic'], ['shark-great-white', 'shark-megalodon', 'whale-blue', 'whale-killer', 'octopus-giant', 'sea-lion',
    'sea-serpent', 'hag-sea', 'mermaid', 'hippocampus']],
  ['undead', ['interior', 'underground'], ['skeleton', 'skeleton-warrior', 'zombie', 'ghoul', 'ghast', 'wight', 'wraith', 'ghost']],
  ['soldiers', ['interior', 'outdoor'], ['archer', 'guard', 'knight', 'soldier', 'scout', 'crossbowman', 'veteran']],
  ['goblins', ['outdoor', 'underground'], ['goblin', 'hobgoblin', 'bugbear']],
  ['giants', ['underground', 'outdoor'], ['ogre', 'troll', 'giant-hill', 'giant-stone', 'ettin']],
]
const identity = new Map(groups.flatMap(([family, habitats, ids]) => ids.map((id) => [id, { family, habitats }] as const)))

const catalog = gmEncounterCreatures.flatMap((profile) => {
  const reference = gmReferenceProfileById.get(profile.id)
  const speed = gmCreatureSpeeds(reference?.stats.Speed ?? '')
  const aquaticOnly = speed.swim !== undefined && Object.keys(speed).length === 1
  const types = reference?.types.length ? reference.types : [profile.type]
  const curated = identity.get(profile.id)
  const thematic = curated?.family ?? types[0].toLowerCase()
  const habitats: GmEncounterHabitat[] = aquaticOnly ? ['aquatic'] : curated?.habitats ?? []
  const actions = (reference?.actions ?? []).slice(0, Math.max(0,
    reference?.actions.indexOf('ABILITIES') === -1 ? reference?.actions.length ?? 0 : reference?.actions.indexOf('ABILITIES') ?? 0))
  const offense = actions.some((line) => /\b(?:Attack|Melee|Ranged|Cast)\b/i.test(line))
  return creatureVariants(profile).flatMap((_, variant) => {
    const hp = creatureEncounterHp(profile, variant)
    const threat = gmCreatureThreatUnits(profile.id, variant)
    return threat === undefined || hp === undefined || !Number.isInteger(hp) || hp < 1 ? [] : [{
      id: profile.id, variant, threat, family: thematic, types, habitats, aquaticOnly, offense, zone: reference?.stats.Zone,
      faction: reference?.stats.Faction,
    }]
  })
})
export const gmCompositionFamilies = [...new Set(catalog.map(({ family }) => family))].sort()

type CatalogRow = typeof catalog[number]
type Picked = { rows: CatalogRow[]; threat: number; score: number; jitter: number }
const limits: Record<GmCompositionPattern, [number, number]> = {
  auto: [1, gmCompositionLimit], solo: [1, 1], pair: [2, 2], uniform: [2, gmCompositionLimit], mixed: [2, 10],
  patrol: [3, 8], leader: [3, 12], pack: [3, 12], horde: [8, gmCompositionLimit], elite: [2, 5],
}
const patternOptions: GmCompositionPattern[] = ['uniform', 'mixed', 'patrol', 'leader', 'pack', 'horde', 'elite', 'solo', 'pair']

function compatible(first: CatalogRow, other: CatalogRow) {
  return first.family === other.family || (!!first.faction && first.faction === other.faction) ||
    first.habitats.some((habitat) => other.habitats.includes(habitat))
}

function fitsPattern(rows: CatalogRow[], pattern: GmCompositionPattern) {
  const species = new Set(rows.map(({ id }) => id)).size
  const leader = rows[0]
  if (pattern === 'uniform' || pattern === 'pack') return species === 1
  if (pattern === 'mixed' || pattern === 'patrol') return species >= 2
  if (pattern === 'leader') return species >= 2 && rows.slice(1).every((row) => row.threat < leader.threat)
  if (pattern === 'horde') return species <= 3
  return true
}

function search(pool: CatalogRow[], request: GmCompositionRequest, budget: number, pattern: GmCompositionPattern, random: () => number) {
  const [lower, upper] = limits[pattern]
  const minimum = Math.max(request.min ?? 1, lower)
  const maximum = Math.min(request.max ?? gmCompositionLimit, upper)
  if (minimum > maximum) return
  const ranked = pool.map((row) => ({ row, priority: random() + Number(row.offense) * .35 }))
    .sort((a, b) => b.priority - a.priority).map(({ row }) => row)
  const required = ranked.filter(({ id }) => id === request.required)
  // Sample anchors from different TL bands so both hordes and expensive solo creatures are considered.
  const sorted = ranked.slice().sort((a, b) => a.threat - b.threat)
  const anchors = [...new Set([...required, ...ranked.slice(0, 20), ...Array.from({ length: Math.min(20, sorted.length) },
    (_, i) => sorted[Math.floor(i * (sorted.length - 1) / 19)])])]
  let best: Picked | undefined
  for (const first of anchors) {
    if (pattern === 'pack' && !first.types.includes('Beast')) continue
    const peers = ranked.filter((row) => compatible(first, row) &&
      (pattern !== 'uniform' && pattern !== 'pack' || row.id === first.id) &&
      (pattern !== 'leader' || row.threat < first.threat) &&
      (pattern !== 'elite' || row.threat >= first.threat / 2))
    const cheapest = peers.slice().sort((a, b) => a.threat - b.threat).slice(0, 3)
    const choices = [...new Set([...peers.filter(({ id }) => id === request.required), ...peers.slice(0, 12), ...cheapest])]
    let frontier = [{ rows: [first], threat: first.threat, score: 0, jitter: random() }]
    for (let count = 1; count <= maximum && frontier.length; count++) {
      const next = new Map<string, Picked>()
      for (const entry of frontier) {
        const { rows, threat, jitter } = entry
        const hasRequired = !request.required || rows.some(({ id }) => id === request.required)
        const zones = new Set(rows.map(({ zone }) => zone).filter(Boolean)).size
        const known = rows.filter((row) => row.offense).length
        const sharesGroup = rows.filter(({ family }) => family === first.family).length
        const elite = pattern === 'elite' ? rows.reduce((sum, { threat }) => sum + threat, 0) / (10 * count) : 0
        const score = threat / Math.max(1, budget) * 55 + known / count * 4 + sharesGroup / count * 12 + zones * .45
          + Math.min(elite, 12) * .65 + jitter
        if (count >= minimum && hasRequired && fitsPattern(rows, pattern) && (!best || score > best.score)) best = { ...entry, score }
        if (count === maximum) continue
        for (const row of choices) {
          const cost = threat + row.threat
          if (cost > budget) continue
          const added = [...rows, row]
          const key = added.map(({ id, variant }) => id + ':' + variant).sort().join(',')
          if (!next.has(key)) next.set(key, { rows: added, threat: cost,
            score: cost + Number(hasRequired || row.id === request.required) * budget +
              (pattern === 'mixed' || pattern === 'patrol' || pattern === 'leader' ? new Set(added.map(({ id }) => id)).size * 2 : 0),
            jitter })
        }
      }
      frontier = [...next.values()].sort((a, b) => b.score - a.score).slice(0, 12)
    }
  }
  return best
}

export function composeGmEnemies(request: GmCompositionRequest, seed: number, aquaticMap: boolean,
  preferredHabitat?: GmEncounterHabitat) {
  const random = gmSeededRandom(seed)
  const budget = gmThreatUnits(request.budgetTl)
  if (budget === undefined) return { status: 'no-composition' } as const
  if (request.required && request.excluded?.includes(request.required)) return { status: 'conflicting-constraints' } as const
  const available = catalog.filter((row) => row.threat <= budget && !request.excluded?.includes(row.id) &&
    (aquaticMap || !row.aquaticOnly) && (!request.family || row.family === request.family) &&
    (!request.habitat || row.habitats.includes(request.habitat)))
  if (!available.length || request.required && !available.some(({ id }) => id === request.required))
    return { status: 'no-composition' } as const
  const preferred = available.filter(({ habitats }) => preferredHabitat && habitats.includes(preferredHabitat))
  const patterns = request.pattern === 'auto' ? [...patternOptions.slice(Math.floor(random() * 5)), ...patternOptions] : [request.pattern]
  let selected: { picked: Picked; pattern: GmCompositionPattern } | undefined
  for (const pool of [preferred, available]) {
    if (!pool.length || request.required && !pool.some(({ id }) => id === request.required)) continue
    for (const pattern of new Set(patterns)) {
      const picked = search(pool, request, budget, pattern, random)
      if (!picked) continue
      if (!selected || picked.score > selected.picked.score) selected = { picked, pattern }
      if (picked.threat >= budget * .75 || request.pattern !== 'auto') break
    }
    if (selected) break
  }
  if (!selected) return { status: 'no-composition' } as const
  const { picked, pattern } = selected
  const orders = new Map<string, GmCreatureOrder>()
  for (const { id, variant } of picked.rows) {
    const key = id + ':' + variant
    const order = orders.get(key)
    if (order) order.copies++
    else orders.set(key, { profileId: id, variant, copies: 1 })
  }
  return { status: 'ready', orders: [...orders.values()], usedTl: picked.threat / 10, budgetTl: request.budgetTl, pattern } as const
}
