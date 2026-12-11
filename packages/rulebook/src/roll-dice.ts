export type DiceExpression = 'd66' | 'xd6' | `${number}d${number}` | `d${number}`
export type DiceOptions = { count?: number; modifier?: number; keepHighest?: number }
export type DiceRoll = { value: number; faces: number[]; kept: number[]; modifier: number }

function diceTerms(expression: DiceExpression, options: DiceOptions) {
  if (expression === 'd66') return { count: 2, sides: 6, tens: true }
  const [count, sides] = expression.split('d')
  return { count: expression === 'xd6' ? options.count ?? 1 : Number(count || 1), sides: Number(sides), tens: false }
}

function keptDiceCount(count: number, keepHighest: number | undefined) {
  if (keepHighest === undefined) return count
  if (!Number.isSafeInteger(keepHighest) || keepHighest < 0) throw new RangeError('Invalid number of dice to keep.')
  return Math.min(keepHighest, count)
}

export function diceDomain(expression: DiceExpression, options: DiceOptions = {}) {
  const { count, sides, tens } = diceTerms(expression, options)
  if (tens) return Array.from({ length: 36 }, (_, index) => 11 + 10 * Math.floor(index / 6) + index % 6)
  const kept = keptDiceCount(count, options.keepHighest)
  const minimum = kept + (options.modifier ?? 0)
  return Array.from({ length: kept * (sides - 1) + 1 }, (_, index) => minimum + index)
}

export function rollDice(expression: DiceExpression, options: DiceOptions = {}, random = Math.random): DiceRoll {
  const { count, sides, tens } = diceTerms(expression, options)
  const keep = tens ? count : keptDiceCount(count, options.keepHighest)
  const faces = Array.from({ length: count }, () => Math.floor(random() * sides) + 1)
  const kept = !tens && options.keepHighest !== undefined ? [...faces].sort((a, b) => b - a).slice(0, keep) : faces
  const modifier = tens ? 0 : options.modifier ?? 0
  const value = tens ? faces[0] * 10 + faces[1] : kept.reduce((sum, face) => sum + face, modifier)
  return { value, faces, kept, modifier }
}
