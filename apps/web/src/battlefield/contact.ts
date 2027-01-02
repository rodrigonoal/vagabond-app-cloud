import type { CombatEffect } from '@vagabond/domain/gm-combat-effect'

// Milliseconds on the existing presentation clock. The authored contact key
// stays at .52 even when anticipation and recovery have different lengths.
export function actionTiming(event: CombatEffect, heavy: boolean) {
  if (event.visual && event.method !== 'imbue' || event.gesture === 'breath')
    return { release: 470, recovery: 240 }
  if (heavy) return { release: 390, recovery: 330 }
  return { release: 260, recovery: 240 }
}

export function poseKey(age: number, release: number, recovery: number, heavy: boolean) {
  return age < release * .45 ? 0 : age < release ? heavy ? .4 : .28 :
    age < release + recovery * .45 ? .52 : age < release + recovery * .77 ? .76 : .9
}

export const recoilDuration = 190
export function recoilPixels(age: number, presentation = false) {
  if (age < 0 || age >= recoilDuration) return 0
  const t = Math.max(0, age - 35) / (recoilDuration - 35)
  // A single kick on the projector. A second bounce reads as another hit.
  return 2.8 * (1 - t) ** 2 * (presentation ? 1 : Math.cos(t * Math.PI * 2.7))
}

// If a slow frame skipped contact, show it once on the next visible draw.
// Discard stale work after suspension instead of replaying a backlog.
export const contactGrace = 300
export function lateContact(age: number, contact: number) {
  const lag = age - contact
  return lag > 35 && lag <= contactGrace ? lag : 0
}

export function takesHit(event: CombatEffect, id: number) {
  return event.targets.includes(id) && (event.result === 'resist' || event.result === 'damage' || event.result === 'weak') &&
    (event.hurt?.includes(id) ?? event.result !== 'resist')
}

// Only the local presenter reads this. Never attach timings to a saved or broadcast effect.
export const impactContact = new WeakMap<CombatEffect, number>()
