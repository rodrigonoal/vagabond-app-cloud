import { damageDie } from './attack-dice'
import type { DamageRoll } from './attack-dice'

export const quickDiceFaces = [3, 4, 6, 8, 10, 12, 20, 66] as const
export type QuickDiceFace = typeof quickDiceFaces[number]
/** Favor adds a d6 to each d20 Check and Hinder subtracts one; only a d20 can carry it. */
export type QuickDiceEdge = 'favor' | 'hinder'
type DamageModifier = { fixed: number; perDie: number; healing?: true; armorIgnored?: number }
export type QuickDieConfig = {
  sides: QuickDiceFace; count: number; explosion?: { from: number; to: number; also?: number }; edge?: QuickDiceEdge; damage?: DamageModifier; countdown?: true
}
export const quickDieExplodes = (rule: QuickDieConfig['explosion'], face: number) =>
  !!rule && (face === rule.also || face >= rule.from && face <= rule.to)

export const quickDiceCountLimit = 20
export const quickDiceExplosionLimit = 20

export function rollQuickDice(pool: readonly QuickDieConfig[], readFace = (sides: number) => Math.floor(Math.random() * sides) + 1) {
  let capped = false
  const groups = pool.map(({ sides, count, explosion, edge, damage, countdown }) => {
    const dice = Array.from({ length: count }, () => {
      if (sides === 66) return [readFace(6), readFace(6)]
      const chain = [readFace(sides)]
      while (quickDieExplodes(explosion, chain[chain.length - 1])) {
        if (chain.length > quickDiceExplosionLimit) {
          capped = true
          break
        }
        chain.push(readFace(sides))
      }
      return chain
    })
    return { sides, dice, ...(sides === 20 && edge && { edge: { kind: edge, faces: dice.map(() => readFace(6)) } }),
      ...(damage && { damage }), ...(countdown && { countdown }) }
  })
  return { groups, capped }
}

export type QuickDiceResult = {
  groups: { sides: QuickDiceFace; dice: number[][]; countdown?: true; edge?: { kind: QuickDiceEdge; faces: number[] }; damage?: DamageModifier }[]
  capped: boolean
}

export function contextualDamageTotal(result: QuickDiceResult) {
  const groups = result.groups.filter(({ damage }) => damage !== undefined)
  if (!groups.length) return
  return groups.reduce((total, { dice, damage }) => total + damage!.fixed
    + dice.reduce((sum, chain) => sum + chain.reduce((subtotal, face) => subtotal + face + damage!.perDie, 0), 0), 0)
}

export function damageDicePool(roll: DamageRoll): QuickDieConfig[] {
  const { sides, overflow } = damageDie(roll)
  const fixed = roll.bonus ?? 0
  const armor = roll.armorIgnored ? { armorIgnored: roll.armorIgnored } : {}
  if (!(roll.die || roll.steps) || sides === 1) {
    return [{ sides: 4, count: 0, damage: { fixed: (roll.die || roll.steps ? 1 : roll.base) + fixed, perDie: 0 } }]
  }
  const face = quickDiceFaces.find((size) => size === sides && size < 20)
  if (!face) return []
  const from = roll.explosionFrom ?? (roll.exploding ? face : undefined)
  return [{ sides: face, count: roll.count ?? 1, ...(roll.countdown && { countdown: true }), damage: { fixed, perDie: (roll.bonusPerDie ?? 0) + overflow, ...armor },
    ...(from !== undefined && { explosion: { from: Math.max(1, Math.min(from, face)), to: face } }) }]
}

/** Vehement Magic triggers on exactly 1, unlike a weapon's inclusive explosion range. */
export function spellDamageDicePool({ sides, count, bonus, bonusPerDie, explodesOnOne }: {
  sides: number; count?: number; bonus?: number; bonusPerDie?: number; explodesOnOne?: boolean
}): QuickDieConfig[] {
  const pool = damageDicePool({ base: sides, die: true, count, bonus, bonusPerDie })
  if (explodesOnOne && pool[0]?.count) pool[0].explosion = { from: 1, to: 1 }
  return pool
}

export function structuredAttackPool(roll: DamageRoll, { favor = false, extra = [], check = true }: {
  favor?: boolean; extra?: readonly DamageRoll[]; check?: boolean
} = {}): QuickDieConfig[] {
  const damage = [roll, ...extra].flatMap(damageDicePool)
  return [...damage.sort((left, right) => left.sides - right.sides),
    ...(check ? [{ sides: 20 as const, count: 1, ...(favor && { edge: 'favor' as const }) }] : [])]
}

/** A d20 Check total: the d20 (with any explosions) plus or minus its Favor/Hinder d6. */
export function edgedTotal(chain: readonly number[], edge: { kind: QuickDiceEdge; faces: readonly number[] } | undefined, index: number) {
  const base = chain.reduce((sum, face) => sum + face, 0)
  const face = edge?.faces[index]
  return face === undefined ? base : base + (edge!.kind === 'favor' ? face : -face)
}

/**
 * Prefills an attack: the d20 Check plus every damage die written in the damage text ("d8", "2d6!").
 * Favor is applied to the d20 itself; extra dice (for example Sneak Attack) join the damage.
 * The roller groups dice by face, so equal faces are summed into one group.
 */
export function attackDicePool(damage: string, { favor = false, extra = [] }: {
  favor?: boolean; extra?: readonly { sides: QuickDiceFace; count: number; explodes?: boolean }[]
} = {}): QuickDieConfig[] {
  const dice = new Map<QuickDiceFace, QuickDieConfig>([[20, { sides: 20, count: 1, ...(favor ? { edge: 'favor' as const } : {}) }]])
  const add = (sides: QuickDiceFace, count: number, explodes = false) => {
    const current = dice.get(sides)
    dice.set(sides, {
      sides, count: Math.min(quickDiceCountLimit, (current?.count ?? 0) + count),
      ...(explodes || current?.explosion ? { explosion: { from: sides, to: sides } } : {}),
    })
  }
  for (const [, count, sides, bang] of damage.matchAll(/(\d*)d(\d+)(!?)/g)) {
    const face = quickDiceFaces.find((face) => face === Number(sides) && face !== 66)
    if (face) add(face, Number(count || 1), bang === '!')
  }
  for (const { sides, count, explodes } of extra) add(sides, count, explodes)
  return quickDiceFaces.flatMap((face) => dice.get(face) ?? [])
}
