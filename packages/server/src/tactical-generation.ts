import { lightConditions } from '@vagabond/domain/gm-relief'
import { discoveryLevels } from '@vagabond/domain/gm-discoveries'
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { gmBarrierDistributions, gmDensity, gmEntrySides, gmEnvironments, gmFormations, gmMapShapes } from '@vagabond/domain/gm-encounter-layout'
import { gmCompositionFamilies, gmCompositionLimit, gmCompositionPatterns, gmEncounterHabitats } from '@vagabond/domain/gm-enemy-composition'
import { gmLimits, isGmEncounter, isGmHero } from '@vagabond/domain/gm-table'
import { generateGmTacticalDraft, gmDraftDistances, gmDraftModes, gmDraftPartyLimit, gmDraftSizes, gmRegenerationLayers } from '@vagabond/domain/gm-tactical-draft'
import type { GmTacticalDraftRequest } from '@vagabond/domain/gm-tactical-draft'
import { gmThreatUnits } from '@vagabond/rulebook/gm-threat'
import { ApiError, exactObject, integer, json, methodNotAllowed, readJson } from './http'

function oneOf<T extends string>(value: unknown, values: readonly T[], name: string, optional = false): T | undefined {
  if (value === undefined && optional) return
  const match = values.find((choice) => value === choice)
  if (match) return match
  throw new ApiError('INVALID_DATA', 'Invalid ' + name + '.')
}

function profile(value: unknown, optional = false) {
  if (value === undefined && optional) return
  if (typeof value !== 'string' || !/^[a-z0-9-]{1,120}$/.test(value)) throw new ApiError('INVALID_DATA', 'Invalid creature profile.')
  return value
}

export function parseTacticalDraftRequest(value: unknown): GmTacticalDraftRequest {
  const input = exactObject(value, ['seed', 'heroes', 'size', 'distance', 'mode', 'layout', 'manual', 'composition',
    'locale', 'discoveries', 'source', 'useExisting', 'locked', 'regenerate', 'revision'])
  if (input.discoveries !== undefined) {
    const settings = exactObject(input.discoveries, ['loot','traps'])
    oneOf(settings.loot,discoveryLevels,'loot frequency')
    oneOf(settings.traps,discoveryLevels,'trap frequency')
  }
  const layout = exactObject(input.layout, ['environment', 'ambient', 'variant', 'shape', 'sections', 'obstacles', 'terrainDensity', 'terrainType',
    'activity','atmosphere','occasion','furnishing','columns','rows','outerWalls', 'entrances', 'barriers', 'formation', 'arrival'])
  oneOf(input.size, gmDraftSizes, 'size')
  oneOf(input.distance, gmDraftDistances, 'distance')
  oneOf(input.mode, gmDraftModes, 'generation mode')
  oneOf(input.locale, ['pt', 'en'], 'locale', true)
  oneOf(input.regenerate, gmRegenerationLayers, 'regeneration layer', true)
  oneOf(layout.environment, gmEnvironments, 'environment')
  oneOf(layout.ambient, lightConditions, 'natural light', true)
  oneOf(layout.variant,layout.environment==='woodlandCamp'?['snow']:layout.environment==='sailingShip'?['fishing']:[],'environment variant',true)
  oneOf(layout.furnishing,['sparse','normal','dense'],'furnishing',true)
  oneOf(layout.activity,['empty','opening','peak','closing'],'activity',true)
  oneOf(layout.atmosphere,['still','calm','lively'],'atmosphere',true)
  oneOf(layout.occasion,['ordinary','performance','interrupted'],'occasion',true)
  if(layout.columns!==undefined) integer(layout.columns,4,30,'columns')
  if(layout.rows!==undefined) integer(layout.rows,4,30,'rows')
  oneOf(layout.shape, gmMapShapes, 'shape', true)
  oneOf(layout.obstacles, gmDensity, 'obstacle density', true)
  oneOf(layout.terrainDensity, gmDensity, 'terrain density', true)
  oneOf(layout.terrainType, ['auto', 'water', 'difficult', 'magical', 'climb'], 'terrain type', true)
  oneOf(layout.outerWalls, ['auto', 'yes', 'no'], 'outer walls', true)
  oneOf(layout.barriers, gmBarrierDistributions, 'barrier distribution', true)
  oneOf(layout.formation, gmFormations, 'formation', true)
  oneOf(layout.arrival, gmEntrySides, 'arrival', true)
  integer(input.seed, 0, 0xffffffff, 'seed')
  if (layout.sections !== undefined) integer(layout.sections, 1, 5, 'sections')
  if (layout.entrances !== undefined) integer(layout.entrances, 0, 6, 'entrances')
  if (input.revision !== undefined) integer(input.revision, 0, 0xffff, 'revision')
  if (!Array.isArray(input.heroes) || input.heroes.length > gmDraftPartyLimit || !input.heroes.every(isGmHero) ||
    input.source !== undefined && (!isGmEncounter(input.source) || input.source.underlay !== undefined || input.source.prepared !== undefined) ||
    input.useExisting !== undefined && typeof input.useExisting !== 'boolean') {
    throw new ApiError('INVALID_DATA', 'Invalid heroes or map snapshot.')
  }
  if (input.locked !== undefined) {
    if (!Array.isArray(input.locked) || input.locked.length > gmLimits.tokens) throw new ApiError('INVALID_DATA', 'Invalid preserved elements.')
    for (const id of input.locked) integer(id, 1, Number.MAX_SAFE_INTEGER, 'preserved element')
  }
  if (input.manual !== undefined) {
    if (input.composition !== undefined || !Array.isArray(input.manual) || input.manual.length > gmCompositionLimit)
      throw new ApiError('INVALID_DATA', 'Invalid manual composition.')
    let count = 0
    for (const entry of input.manual) {
      const row = exactObject(entry, ['profileId', 'copies', 'variant'])
      profile(row.profileId)
      integer(row.variant, 0, 1, 'variant')
      count += integer(row.copies, 1, gmCompositionLimit, 'copies')
    }
    if (count > gmCompositionLimit) throw new ApiError('INVALID_DATA', 'Too many creatures.')
  }
  if (input.composition !== undefined) {
    if (typeof input.composition === 'object' && input.composition !== null && 'budget' in input.composition)
      throw new ApiError('INVALID_DATA', 'This configuration used an HP budget. Supply a new Threat Level budget (budgetTl).')
    const rules = exactObject(input.composition, ['budgetTl', 'pattern', 'min', 'max', 'family', 'habitat', 'required', 'excluded'])
    const budget = gmThreatUnits(rules.budgetTl)
    if (typeof rules.budgetTl !== 'number' || budget === undefined || budget < 1 || budget > gmLimits.number * 10)
      throw new ApiError('INVALID_DATA', 'Invalid Threat Level budget.')
    oneOf(rules.pattern, gmCompositionPatterns, 'composition pattern')
    oneOf(rules.family, gmCompositionFamilies, 'creature family', true)
    oneOf(rules.habitat, gmEncounterHabitats, 'habitat', true)
    profile(rules.required, true)
    const min = rules.min === undefined ? 1 : integer(rules.min, 1, gmCompositionLimit, 'minimum creatures')
    const max = rules.max === undefined ? gmCompositionLimit : integer(rules.max, 1, gmCompositionLimit, 'maximum creatures')
    if (min > max) throw new ApiError('INVALID_DATA', 'Minimum creatures exceeds maximum.')
    if (rules.excluded !== undefined) {
      if (!Array.isArray(rules.excluded) || rules.excluded.length > gmCompositionLimit)
        throw new ApiError('INVALID_DATA', 'Invalid excluded creatures.')
      for (const id of rules.excluded) profile(id)
    }
  }
  return input as GmTacticalDraftRequest
}

export async function tacticalGeneration(request: Request) {
  if (request.method !== 'POST') return methodNotAllowed(['POST'])
  const draft = parseTacticalDraftRequest(await readJson(request, 300_000))
  return json(generateGmTacticalDraft(draft, gmAreaCoverage))
}
