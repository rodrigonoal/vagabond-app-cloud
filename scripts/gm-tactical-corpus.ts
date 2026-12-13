import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { gmEnvironments, gmEnvironmentPresets } from '@vagabond/domain/gm-encounter-layout'
import { gmThreatUnits } from '@vagabond/rulebook/gm-threat'
import { gmEncounterCreatureById } from '@vagabond/rulebook/gm-creatures'
import { gmRepresentativeHeroes } from '@vagabond/domain/gm-generation-party'
import { gmFootprintCells, gmFootprintHasCell, gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import { gmMapSemantic } from '@vagabond/domain/gm-map-semantics'
import { gmParticipantMovement } from '@vagabond/domain/gm-movement'
import { isGmEncounter } from '@vagabond/domain/gm-table'
import { generateGmTacticalDraft, gmDraftSizes } from '@vagabond/domain/gm-tactical-draft'
import type { GmTacticalDraftRequest } from '@vagabond/domain/gm-tactical-draft'

const ids = [
  'bear', 'wolf', 'archer', 'troll', 'bat-giant', 'orc', 'ghoul', 'skeleton', 'zombie', 'ogre', 'goblin',
  'alligator-crocodile', 'alligator-crocodile-giant', 'shark-great-white', 'electric-eel', 'octopus-giant',
  'hippopotamus', 'hippopotamus-behemoth', 'frog-toad-giant', 'sea-serpent', 'ghost', 'dire-wolf',
  'guard', 'knight', 'wraith', 'basilisk', 'griffin', 'chimera', 'manticore', 'harpy', 'wyvern', 'wight',
  'gargoyle', 'centaur', 'minotaur', 'purple-worm', 'leech-giant',
].filter((id) => gmEncounterCreatureById.has(id))
const bases = gmRepresentativeHeroes()
const parties = [
  [0], [1], [2], [0, 1], [1, 2], [0, 2], [0, 1, 2], [0, 0, 2], [1, 1, 2, 0], [0, 2, 2, 1, 0],
]
const validationBase = Number(process.env.VAGABOND_TACTICAL_VALIDATION_BASE ?? 93000)
const validationSeeds = Array.from({ length: 800 }, (_, n) => validationBase + n)
const developmentSeeds = Array.from({ length: 200 }, (_, n) => 61000 + n)
const amount = Number(process.argv[2] ?? 1000)
const output = process.argv[3] ?? 'test-results-tactical-corpus'
const seeds = (process.env.VAGABOND_TACTICAL_VALIDATION_ONLY === '1' ? validationSeeds
  : [...developmentSeeds, ...validationSeeds]).slice(0, amount)
const records: Record<string, unknown>[] = []
const samples: { seed: number; environment: string; score: number; fixture: ReturnType<typeof generateGmTacticalDraft> }[] = []
const phaseMs: Record<string, number[]> = {}
const comp = new Set<string>()
let evaluated = 0
let validGeometry = 0
let layoutViolations = 0
const pct = (values: number[], p: number) => {
  const sorted = values.slice().sort((a, b) => a - b)
  return Math.round((sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] ?? 0) * 100) / 100
}

for (const [i, seed] of seeds.entries()) {
  const environment = gmEnvironments[i % gmEnvironments.length]
  const habitat = gmEnvironmentPresets[environment].habitat
  const party = parties[i % parties.length]
  const heroes = party.map((index, row) => ({ ...bases[index], id: row + 1, name: bases[index].name + (row > 2 ? ' ' + (row + 1) : '') }))
  const aquatic = ['shark-great-white', 'electric-eel', 'alligator-crocodile', 'frog-toad-giant', 'octopus-giant', 'sea-serpent', 'leech-giant']
  const terrestrial = ids.filter((id) => !['shark-great-white', 'electric-eel', 'sea-serpent'].includes(id))
  const pool = habitat === 'aquatic' ? aquatic : terrestrial
  const a = pool[(i + Math.floor(i / gmEnvironments.length)) % pool.length]
  const b = pool[(i * 3 + 5) % pool.length]
  const manual = i % 4 === 1 ? [{ profileId: a, copies: 1, variant: 0 }]
    : i % 4 === 2 ? [{ profileId: a, copies: i % 9 === 2 ? 10 : 2, variant: 0 }]
      : [{ profileId: a, copies: 1, variant: 0 }, { profileId: b, copies: 2, variant: 0 }]
  const request: GmTacticalDraftRequest = {
    seed, heroes, distance: i % 8 === 1 ? 'distant' : i % 9 === 2 ? 'close' : 'standard',
    size: gmDraftSizes[Math.floor(i / 23) % gmDraftSizes.length], mode: 'full', layout: {
      environment,
      ...i % 7 === 0 && { obstacles: 'none' },
      ...i % 7 === 1 && { obstacles: 'many', terrainDensity: 'moderate' },
      ...i % 19 === 2 && { shape: 'u' },
      ...i % 23 === 3 && { shape: 'square' },
    },
    ...(i % 4 === 0 ? { composition: { budgetTl: [.2, 1.8, 3.6, 6, 8.4][i % 5], pattern: i % 12 === 0 ? 'solo' : 'auto' } } : { manual }),
  }
  const times: Record<string, number> = {}
  let candidates = 0
  let viable = 0
  const start = performance.now()
  const fixture = generateGmTacticalDraft(request, gmAreaCoverage, {
    candidate: (value) => { candidates++; if (value.validPlacement && value.score !== null) viable++ },
    timing: (phase, ms) => { times[phase] = (times[phase] ?? 0) + ms },
  })
  times.total = performance.now() - start
  evaluated += candidates
  validGeometry += viable
  for (const [phase, ms] of Object.entries(times)) (phaseMs[phase] ??= []).push(ms)
  const { board, diagnostics, metrics } = fixture
  const composition = board?.enemies.map(({ profileId, variant }) => [profileId, variant]).sort().map((row) => row.join(':')).join(',')
  if (composition) comp.add(composition)
  const errors: string[] = []
  if (board && fixture.budgetTl !== undefined && (fixture.usedTl === null ||
    gmThreatUnits(fixture.usedTl)! > gmThreatUnits(fixture.budgetTl)!)) errors.push('over TL budget')
  if (fixture.status === 'ready' && board) {
    if (!isGmEncounter(board)) errors.push('invalid saved encounter')
    const solids = board.tokens.filter((token) => ['wall', 'barrier', 'obstacle'].includes(gmMapSemantic(token)))
    const water = board.tokens.filter((token) => token.terrain === 'water')
    const pawns = board.tokens.filter(({ kind }) => kind !== 'object')
    if (pawns.some((token, index) => solids.some((other) => gmFootprintsOverlap(token, other)) ||
      pawns.slice(index + 1).some((other) => gmFootprintsOverlap(token, other)))) errors.push('invalid footprint position')
    if (pawns.some((token) => {
      const enemy = board.enemies.find(({ id }) => id === token.enemyId)
      const modes = gmParticipantMovement(token, undefined, enemy).modes
      return modes.length === 1 && modes[0] === 'swim' &&
        !gmFootprintCells(token).every((point) => water.some((item) => gmFootprintHasCell(item, point)))
    })) errors.push('aquatic creature on dry terrain')
    if (request.distance !== 'distant' && (metrics?.partyParticipation ?? 1) < 2 / 3) errors.push('insufficient movement opportunity')
    if (!diagnostics?.connected) errors.push('disconnected generated floor')
    if ((metrics?.largeMobility ?? 1) < 1) errors.push('large creature trapped')
  }
  if (errors.length) layoutViolations++
  const signature = board && JSON.stringify([board.columns, board.rows,
    board.tokens.filter(({ kind }) => kind === 'object').map(({ x, y, width, height, terrain, mapRole }) => [x, y, width, height, terrain, mapRole])])
  records.push({ seed, phase: seed < 80000 ? 'development' : 'validation', environment, size: request.size, distance: request.distance,
    party: i % parties.length, composition, budgetTl: fixture.budgetTl, usedTl: fixture.usedTl, status: fixture.status, candidates, viable, dimensions: board && [board.columns, board.rows],
    score: diagnostics?.score, shape: diagnostics?.shape, formation: diagnostics?.formation, water: diagnostics?.waterRatio,
    scenery: board?.tokens.filter(({ kind }) => kind === 'object').length, obstacles: diagnostics?.obstacles,
    participation: metrics?.partyParticipation, rush: metrics?.rushFrequency, signature, errors,
    ms: Object.fromEntries(Object.entries(times).map(([name, time]) => [name, Math.round(time * 10) / 10])) })
  if (board) samples.push({ seed, environment, score: diagnostics?.score ?? 0, fixture })
  if ((i + 1) % 50 === 0) console.log(i + 1, '/', seeds.length, 'seeds ·', evaluated, 'candidates')
}

const ready = records.filter(({ status }) => status === 'ready')
const signatureCount = new Set(ready.map(({ signature }) => signature)).size
const stats = {
  seeds: seeds.length, validationBase, development: seeds.filter((seed) => seed < 80000).length, validation: seeds.filter((seed) => seed >= 80000).length,
  candidateMaps: evaluated, validGeometry, accepted: ready.length, layoutViolations, compositions: comp.size, parties: parties.length,
  signatures: signatureCount, empty: ready.filter(({ scenery }) => scenery === 0).length,
  simple: Object.fromEntries(['room', 'field'].map((environment) => {
    const group = ready.filter((row) => row.environment === environment)
    return [environment, { clear: group.filter(({ scenery }) => scenery === 0).length, total: group.length }]
  })),
  obstacleDensity: [0, 1, 2, 3].map((level) => ready.filter(({ obstacles }) => {
    const n = Number(obstacles)
    return (n === 0 ? 0 : n < 5 ? 1 : n < 10 ? 2 : 3) === level
  }).length),
  shapes: [...new Set(ready.flatMap(({ shape }) => shape ? [shape] : []))],
  environments: Object.fromEntries(gmEnvironments.map((environment) => [environment, ready.filter((row) => row.environment === environment).length])),
  timings: Object.fromEntries(Object.entries(phaseMs).map(([phase, values]) =>
    [phase, { p50: pct(values, .50), p95: pct(values, .95), max: pct(values, 1) }])),
}
const gallery = new Map<number, typeof samples[number]>()
for (const environment of gmEnvironments) {
  const group = samples.filter((entry) => entry.environment === environment).sort((a, b) => a.score - b.score)
  for (const index of [0, Math.floor(group.length / 3), Math.floor(group.length * .62), group.length - 1]) {
    const entry = group[index]
    if (entry) gallery.set(entry.seed, entry)
  }
}
for (const entry of samples.slice().sort((a, b) => a.score - b.score)) {
  if (gallery.size >= 100) break
  gallery.set(entry.seed, entry)
}
mkdirSync(output, { recursive: true })
writeFileSync(join(output, 'summary.json'), JSON.stringify(stats, null, 2) + '\n')
writeFileSync(join(output, 'cases.jsonl'), records.map((row) => JSON.stringify(row)).join('\n') + '\n')
writeFileSync(join(output, 'gallery-input.json'), JSON.stringify([...gallery.values()]))
const deliverable = process.env.VAGABOND_TACTICAL_SUMMARY
if (deliverable) {
  mkdirSync(dirname(deliverable), { recursive: true })
  writeFileSync(deliverable, JSON.stringify(stats, null, 2) + '\n')
}
console.log(JSON.stringify(stats, null, 2))
if (layoutViolations) process.exitCode = 1
