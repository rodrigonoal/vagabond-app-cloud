export type RoadWeather = 'fog' | 'storm' | 'heat' | 'cold'
export type RoadPace = 'slow' | 'normal' | 'fast'
export type RoadCheckKind = 'survival' | 'reflex' | 'endure' | 'forage'
export type RoadCheck = { hero: number; kind: RoadCheckKind; edge: -1 | 0 | 1; face?: number; edgeFace?: number }
export type RoadFind = { hero: number; face: number; doubled: boolean }
export type RoadState = {
  random: number
  receipts?: { name: string; kind: 'rations' | 'materials' | 'hp' | 'fatigue'; amount: number }[]
  weather: Partial<Record<RoadWeather, 4 | 6>>
  last?: { faces: [number, number]; discarded?: number; harm?: number
    journey?: { navigator: string; pace: RoadPace; origin: number; destination: number } }
  pending?: { destination: number; checks: RoadCheck[]; find?: RoadFind }
}

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max

function roadCheck(value: unknown): value is RoadCheck {
  return object(value) && integer(value.hero, 1, Number.MAX_SAFE_INTEGER)
    && (value.kind === 'survival' || value.kind === 'reflex' || value.kind === 'endure' || value.kind === 'forage')
    && (value.edge === -1 || value.edge === 0 || value.edge === 1)
    && (value.face === undefined ? value.edgeFace === undefined : integer(value.face, 1, 20)
      && (value.edge === 0 ? value.edgeFace === undefined : integer(value.edgeFace, 1, 6)))
}

export function isRoadState(value: unknown, heroes: readonly number[], maxDistance: number): value is RoadState {
  if (!object(value) || !integer(value.random, 1, 0xffff_ffff) || !object(value.weather)
    || !Object.entries(value.weather).every(([key, die]) => ['fog', 'storm', 'heat', 'cold'].includes(key) && (die === 4 || die === 6))) return false
  const { last, pending, receipts } = value
  if (receipts !== undefined && (!Array.isArray(receipts) || !receipts.every(entry => object(entry) && typeof entry.name === 'string'
    && (entry.kind === 'rations' || entry.kind === 'materials' || entry.kind === 'hp' || entry.kind === 'fatigue')
    && integer(entry.amount, 0, 12)))) return false
  if (last !== undefined && (!object(last) || !Array.isArray(last.faces) || last.faces.length !== 2
    || !last.faces.every((face: unknown) => integer(face, 1, 6)) || (last.harm !== undefined && !integer(last.harm, 1, 6))
    || (last.discarded !== undefined && !integer(last.discarded, 1, 6)))) return false
  if (object(last) && last.journey !== undefined) {
    const trip = last.journey
    const distance = (n: unknown) => typeof n === 'number' && n >= 0 && n <= maxDistance
    if (!object(trip) || typeof trip.navigator !== 'string' || (trip.pace !== 'normal' && trip.pace !== 'slow' && trip.pace !== 'fast')
      || !distance(trip.origin) || !distance(trip.destination)) return false
  }
  return pending === undefined || object(pending) && typeof pending.destination === 'number'
    && Number.isFinite(pending.destination) && pending.destination >= 0 && pending.destination <= maxDistance
    && Array.isArray(pending.checks) && (pending.checks.length > 0 || pending.find !== undefined)
    && pending.checks.every((check: unknown) => roadCheck(check) && heroes.includes(check.hero)
      && (check.kind !== 'reflex' || last !== undefined))
    && (pending.find === undefined || object(pending.find) && integer(pending.find.hero, 1, Number.MAX_SAFE_INTEGER)
      && heroes.includes(pending.find.hero) && integer(pending.find.face, 1, 6) && typeof pending.find.doubled === 'boolean')
}
