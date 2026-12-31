export const shieldmasterDefenseBonus = (checkModifier: number) => Math.max(0, checkModifier)
export const rankByFour = (level: number) => Math.floor(level / 4)
export const potencyBonus = (classId: string | undefined, level: number) => classId === 'alchemist' ? rankByFour(level) : 0

const dieSizes = [1, 4, 6, 8, 10, 12]

export type DamageRoll = {
  base: number
  die: boolean
  count?: number
  explosionFrom?: number
  steps?: number
  bonus?: number
  bonusPerDie?: number
  exploding?: boolean
  countdown?: boolean
  armorIgnored?: number
}

export function damageDie({ base, steps = 0 }: Pick<DamageRoll, 'base' | 'steps'>) {
  if (base === 3 && !steps) return { sides: 3, overflow: 0 }
  const index = Math.max(0, dieSizes.indexOf(base) + steps)
  return { sides: dieSizes[Math.min(index, dieSizes.length - 1)], overflow: Math.max(0, index - dieSizes.length + 1) }
}

/** Decode a catalogue damage expression at the boundary, before assembling an attack profile. */
export function printedDamageRoll(text: string | undefined): DamageRoll | undefined {
  if (!text) return
  const dice = /^(\d*)d(\d+)(!)?(?:\s*\+\s*(\d+))?$/i.exec(text.trim())
  if (dice) return { die: true, base: Number(dice[2]), count: Number(dice[1] || 1),
    ...(dice[3] && { exploding: true }), ...(dice[4] && { bonus: Number(dice[4]) }) }
  if (/^\d+$/.test(text.trim())) return { die: false, base: Number(text) }
}

export function damageRollText(roll: DamageRoll) {
  const { base, die, count = 1, steps, bonus = 0, bonusPerDie = 0, exploding, countdown } = roll
  if (!die && !steps) return String(base + bonus)
  const { sides, overflow } = damageDie(roll)
  const notation = sides === 1 ? '1' : `${count > 1 ? count : ''}${countdown ? 'Cd' : 'd'}${sides}${exploding || roll.explosionFrom !== undefined ? '!' : ''}`
  const totalBonus = bonus + (bonusPerDie + overflow) * count
  return `${notation}${totalBonus ? ` + ${totalBonus}` : ''}`
}
