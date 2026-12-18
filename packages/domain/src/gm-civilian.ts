import type { Portrait } from './sprite'
import { originId, normalizeAppearance } from './appearance'

export const jobs = {
  resident: ['Habitante', 'Resident'],
  farmer: ['Camponês', 'Farmer'],
  merchant: ['Mercador', 'Merchant'],
  fisher: ['Pescador', 'Fisher'],
  sailor: ['Marinheiro', 'Sailor'],
  porter: ['Estivador', 'Dockworker'],
  guard: ['Guarda', 'Guard'],
  soldier: ['Soldado', 'Soldier'],
  priest: ['Sacerdote', 'Priest'],
  noble: ['Nobre', 'Noble'],
  artisan: ['Artesão', 'Artisan'],
  host: ['Taverneiro', 'Innkeeper'],
  explorer: ['Aventureiro', 'Adventurer'],
  beggar: ['Mendigo', 'Beggar'],
  child: ['Criança', 'Child'],
} as const
export type Job = keyof typeof jobs
export const specialNames = { captain: 'Ricardo Rixa', priest: 'Rugard Simperon', host: 'Henrique Bonitão' }
export type Named = keyof typeof specialNames
export type Civilian = { seed: number; job: Job; portrait: Portrait; named?: Named; revealed?: boolean }
export function validCivilian(value: unknown) {
  if (!value || typeof value !== 'object') return false
  const { seed, portrait: p, job, named, revealed } = value as Civilian
  if (
    !Number.isSafeInteger(seed) ||
    typeof job !== 'string' ||
    !Object.hasOwn(jobs, job) ||
    !p ||
    typeof p.ancestry !== 'string' ||
    originId(p.ancestry) !== p.ancestry ||
    (p.gender !== 'feminine' && p.gender !== 'masculine') ||
    (named !== undefined && (typeof named !== 'string' || !Object.hasOwn(specialNames, named))) ||
    (revealed !== undefined && (named !== 'captain' || typeof revealed !== 'boolean'))
  )
    return false
  const normalized = normalizeAppearance(p)
  return (
    !!p.appearance &&
    typeof p.appearance === 'object' &&
    p.appearance.outfit === normalized.outfit &&
    Object.entries(p.appearance).every(([k, v]) => normalized[k as keyof typeof normalized] === v) &&
    [p.left, p.right].every(
      (prop) =>
        !prop ||
        /^(knife|hammer|staff|lantern|bottle|sword|shield|spear|focus|cards|torch|axe|club|instrument)$/.test(prop)
    )
  )
}
// Only the current drawing crosses the presentation boundary. In particular
// the disguised captain never sends the private identity, seed or alternate.
export function civilianPortrait({ portrait: p, named, revealed, job }: Civilian): Portrait {
  const harbor = named === 'captain' && revealed ? 'whiskers' : named
  if (harbor)
    return {
      civilian: true,
      harbor,
      gender: 'masculine',
      ancestry: { captain: 'human', whiskers: 'ratman', priest: 'elf', host: 'halfling' }[harbor],
    }
  return {
    civilian: true,
    ancestry: p.ancestry,
    gender: p.gender,
    appearance: normalizeAppearance(p),
    left: p.left,
    right: p.right,
    ...(job === 'child' && { child: true }),
  }
}
