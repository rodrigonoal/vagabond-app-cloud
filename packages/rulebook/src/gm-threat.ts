import { gmReferenceProfileById } from './gm-reference-profiles'

/** One unit is one tenth of a Threat Level. Undefined means no usable published value. */
export function gmThreatUnits(value: unknown): number | undefined {
  if (typeof value !== 'number' && typeof value !== 'string') return
  const match = /^(\d+)(?:[.,](\d))?$/.exec(String(value).trim())
  if (!match) return
  const units = Number(match[1]) * 10 + Number(match[2] ?? 0)
  return Number.isSafeInteger(units) ? units : undefined
}

export function gmCreatureThreatUnits(profileId: string | undefined, variant = 0) {
  const values = gmReferenceProfileById.get(profileId ?? '')?.threat.split('/')
  return gmThreatUnits(values?.[values.length === 1 ? 0 : variant])
}
