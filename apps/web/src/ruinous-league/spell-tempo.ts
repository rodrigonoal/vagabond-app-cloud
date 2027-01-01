import { gmLimits, nextGmId, type GmTimedEffect } from '@vagabond/domain/gm-table'
import { tempoSpeedFeet } from '@vagabond/domain/spell-calculator'
import type { CastRequest } from './hero-spell'
import type { LeagueFocus } from './spell-focus'

export const tempoFeet = (request: Pick<CastRequest, 'faster' | 'effectSteps'>) =>
  (request.faster ? 1 : -1) * tempoSpeedFeet(request.effectSteps ?? 0)

export function validTempo(value: unknown): value is number {
  return typeof value === 'number' && value !== 0 && Math.abs(value) <= tempoSpeedFeet(18) && value % 5 === 0
}

export function recordTempo(effects: GmTimedEffect[] = [], feet: number, caster: number, focused = false): GmTimedEffect[] {
  const name = (focused ? 'tempo-focus:' : 'tempo:') + caster + ':' + feet
  if (effects.length >= gmLimits.counters || effects.some(effect => effect.name === name)) return effects
  return [...effects, { id: nextGmId(effects), name, timing: 'round', remaining: 1 }]
}

export function syncTempo(prior: GmTimedEffect[], focus: LeagueFocus, round: number, side: 'hero' | 'enemy', id: number) {
  let effects = prior.filter(effect => !effect.name.startsWith('tempo-focus:'))
  for (const [caster, entries] of Object.entries(focus)) {
    for (const entry of entries) {
      if (entry.spell === 'tempo' && entry.paidThrough === round && (side === 'hero' ? entry.targets : entry.enemies).includes(id))
        effects = recordTempo(effects, entry.feet, Number(caster), true)
    }
  }
  return effects
}

// Do not stack duplicate instances of the same bonus or penalty.
export function tempoChange(effects: GmTimedEffect[] = []) {
  let fast = 0, slow = 0
  for (const effect of effects) {
    if (!effect.name.startsWith('tempo:') && !effect.name.startsWith('tempo-focus:') && !effect.name.startsWith('hex-tempo:')) continue
    const feet = Number(effect.name.split(':')[2])
    if (!validTempo(feet)) continue
    fast = Math.max(fast, feet)
    slow = Math.min(slow, feet)
  }
  return fast + slow
}
