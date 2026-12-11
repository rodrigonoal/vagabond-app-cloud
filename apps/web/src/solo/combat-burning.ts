import type { BurningSource } from '@vagabond/domain/burning'
import { gmDruidDamageDefense } from '@vagabond/domain/gm-druid'
import { gmCountdownFaces, gmLimits, linkedToken, nextGmId, patchGmEnemy } from '@vagabond/domain/gm-table'
import type { GmCountdownFace, GmEncounter, GmEnemy, GmLink } from '@vagabond/domain/gm-table'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { gmCountdownFace, gmStepCountdown } from '@vagabond/domain/gm-tactical-events'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import type { SheetCondition } from '@vagabond/domain/sheet-tracking'
import type { Text } from './catalog'
import { magicDamageRelation } from './weapon-imbue'
import type { CombatMovement } from './combat-movement'
import type { HeroLink } from './PlayArea'

const legacyCounter = 'Em Chamas / Burning'
const burningCounter = (counter: NonNullable<GmEnemy['counters']>[number]) => !!counter.burning || counter.name === legacyCounter
type BurnDie = { source: string; sides: GmCountdownFace; defense?: 'half' | 'immune' | 'weak'; perDie?: number; resistant?: true }
export type BurnRoll = BurnDie & { face: number; extra?: number }
export type BurnedTurns = { round: number; heroes: number[]; enemies: number[] }
type HeroBurn = { actor: number; round: number; key: string }
export type HeroBurnResult = HeroBurn & { name: string; hp: number; rolls: BurnRoll[] }
export type HeroBurnCommand = { type: 'burnHeroTurn' } & HeroBurn & Partial<Pick<HeroBurnResult, 'name' | 'hp' | 'rolls'>>
export type EnemyBurnCommand = { type: 'burnEnemyTurn'; actor: number; round: number; rolls?: BurnRoll[] }

export function burnEnemy(board: GmEncounter, enemy: number, size: GmCountdownFace, burning: BurningSource, label: string) {
  return patchGmEnemy(board, enemy, value => {
    if (value.hp === 0) return value
    const counters = value.conditions.includes('burning') ? value.counters ?? [] : (value.counters ?? []).filter(counter => !burningCounter(counter))
    const current = counters.find(counter => counter.burning?.source === burning.source)
    if (!current && counters.length >= gmLimits.counters) return value
    const name = ('Em Chamas · ' + label).slice(0, gmLimits.name)
    const die = { id: current?.id ?? nextGmId(counters), name, value: Math.max(current?.value ?? 0, size), max: 12, burning }
    return { ...value, conditions: [...new Set([...value.conditions, 'burning' as const])],
      counters: current ? counters.map(counter => counter === current ? die : counter) : [...counters, die] }
  })
}

export function burnCondition(conditions: SheetCondition[] | undefined, sides: GmCountdownFace, burning: BurningSource, name: string) {
  const prior = conditions?.find(entry => entry.id === 'burning' && entry.burning?.source === burning.source)
  const die = Math.max(conditionDie(prior) ?? 0, sides)
  const entry: SheetCondition = { id: 'burning', note: 'Cd' + die + ' · ' + name, burning }
  return prior ? conditions!.map(condition => condition === prior ? entry : condition) : [...conditions ?? [], entry]
}

const conditionDie = (entry?: SheetCondition) => gmCountdownFace(/^Cd(4|6|8|10|12)(?:\s|$)/.exec(entry?.note ?? '')?.[1])

export function heroBurnDice(conditions?: readonly SheetCondition[], resistance?: string,
  hero?: Pick<HeroLink, 'heroClass' | 'level' | 'form'>): BurnDie[] {
  return (conditions ?? []).flatMap((entry, index) => {
    const sides = entry.id === 'burning' && conditionDie(entry)
    if (!sides) return []
    const element = entry.burning?.element
    const formDefense = hero && gmDruidDamageDefense(hero, hero.form, element, false)
    const halved = resistance && resistance === element
    const defense = formDefense?.weak ? 'weak' : formDefense?.immune ? 'immune' : halved ? 'half' : undefined
    return [{ source: entry.burning?.source ?? 'legacy:' + index, sides, defense,
      ...(formDefense?.reduction && { perDie: formDefense.reduction }), ...(formDefense?.weak && halved && { resistant: true as const }) }]
  })
}

export function enemyBurnDice(enemy?: GmEnemy): BurnDie[] {
  if (!enemy?.hp || !enemy.conditions.includes('burning')) return []
  return (enemy.counters ?? []).flatMap(counter => {
    const sides = burningCounter(counter) && gmCountdownFace(counter.value)
    const defense = counter.burning && magicDamageRelation(enemy, counter.burning.element === 'acid' ? 'Ácido' : 'Fogo')
    return sides ? [{ source: String(counter.id), sides,
      ...((defense === 'weak' || defense === 'immune') && { defense }) }] : []
  })
}

export function sludgeBurnDice(board: GmEncounter, movement: CombatMovement | undefined, target: GmLink, defense?: BurnDie['defense']): BurnDie[] {
  if (!movement?.sludge?.length || defense === 'immune') return []
  const marker = linkedToken(board, target)
  if (!marker) return []
  if (movement.round === board.time.round) {
    const spent = target.type === 'hero' ? movement.spent[target.id] : movement.tokenSpent?.[marker.id]
    if (spent && (spent.used > 0 || spent.skippedMove)) return []
  }
  const footprint = gmFootprintCells(marker, board.grid?.mode === 'hex').map(cell => `${cell.x},${cell.y}`)
  const sources = new Set(movement.sludge.filter(patch => patch.caustic
    && footprint.some(cell => movement.terrain[cell] !== 'wall' && patch.cells.includes(cell))).map(patch => patch.caster))
  return [...sources].map(caster => ({ source: `sludge:${caster}`, sides: 6, ...(defense && { defense }) }))
}

export function enemyTurnBurnDice(board: GmEncounter, movement: CombatMovement | undefined, enemy?: GmEnemy): BurnDie[] {
  if (!enemy?.hp) return []
  const ongoing = enemyBurnDice(enemy)
  if (!movement?.sludge?.length) return ongoing
  const acid = magicDamageRelation(enemy, 'Ácido')
  const sludge = sludgeBurnDice(board, movement, { type: 'creature', id: enemy.id }, acid === 'weak' || acid === 'immune' ? acid : undefined)
  return [...ongoing, ...sludge]
}

export function burnTurnDue(turns: BurnedTurns | undefined, round: number, group: 'heroes' | 'enemies', id: number) {
  return turns?.round !== round || !turns[group].includes(id)
}

export function recordBurnTurn(turns: BurnedTurns | undefined, round: number, group: 'heroes' | 'enemies', id: number): BurnedTurns {
  const current = turns?.round === round ? turns : { round, heroes: [], enemies: [] }
  return { ...current, [group]: [...current[group], id] }
}

export function rollBurnDice(dice: readonly BurnDie[]): BurnRoll[] {
  return dice.map(die => {
    const [main, weak] = rollQuickDice([{ sides: die.sides, count: die.defense === 'weak' ? 2 : 1 }]).groups[0]!.dice
    return { ...die, face: main![0]!, ...(weak && { extra: weak[0]! }) }
  })
}

export function isBurnRolls(value: unknown): value is BurnRoll[] {
  return Array.isArray(value) && value.length > 0 && value.length <= gmLimits.counters && value.every(row => {
    if (!row || typeof row !== 'object') return false
    return typeof row.source === 'string' && /^[a-z0-9:-]{1,140}$/i.test(row.source) && gmCountdownFaces.some(size => size === row.sides)
      && Number.isSafeInteger(row.face) && row.face >= 1 && row.face <= row.sides
      && (row.defense === undefined || row.defense === 'half' || row.defense === 'immune' || row.defense === 'weak')
      && (row.perDie === undefined || row.perDie === 1 || row.perDie === 2 || row.perDie === 3)
      && (row.resistant === undefined || row.resistant === true && row.defense === 'weak')
      && (row.defense === 'weak' ? Number.isSafeInteger(row.extra) && row.extra >= 1 && row.extra <= row.sides : row.extra === undefined)
  }) && new Set(value.map(roll => roll.source)).size === value.length
}

export const matchingBurnRolls = (dice: readonly BurnDie[], rolls: readonly BurnRoll[]) => dice.length === rolls.length
  && dice.every((die, index) => die.source === rolls[index]?.source && die.sides === rolls[index]?.sides
    && die.defense === rolls[index]?.defense && die.perDie === rolls[index]?.perDie && die.resistant === rolls[index]?.resistant)

export const burnDamage = (rolls: readonly BurnRoll[]) => rolls.reduce((total, roll) => {
  if (roll.defense === 'immune') return total
  const damage = Math.max(0, roll.face + (roll.extra ?? 0) - (roll.perDie ?? 0) * (roll.extra === undefined ? 1 : 2))
  return total + (roll.defense === 'half' || roll.resistant ? Math.floor(damage / 2) : damage)
}, 0)

export function applyEnemyBurn(board: GmEncounter, enemyId: number, rolls: readonly BurnRoll[]) {
  return patchGmEnemy(board, enemyId, enemy => {
    const counters = enemy.counters?.flatMap(counter => {
      const roll = rolls.find(roll => roll.source === String(counter.id))
      if (!roll) return [counter]
      const die = gmStepCountdown(roll.sides, roll.face)
      return die ? [{ ...counter, value: die }] : []
    })
    return { ...enemy, counters, hp: Math.max(0, enemy.hp - burnDamage(rolls)), conditions: counters?.some(burningCounter)
      ? enemy.conditions : enemy.conditions.filter(condition => condition !== 'burning') }
  })
}

export function applyHeroBurn(conditions: SheetCondition[] | undefined, rolls: readonly BurnRoll[]) {
  return conditions?.flatMap((entry, index) => {
    const roll = entry.id === 'burning' && rolls.find(row => row.source === (entry.burning?.source ?? 'legacy:' + index))
    if (!roll) return [entry]
    const die = gmStepCountdown(roll.sides, roll.face)
    return die ? [{ ...entry, note: entry.note.replace(/^Cd\d+/, 'Cd' + die) }] : []
  })
}

export function burningLog(name: string, rolls: readonly BurnRoll[], damage: number): Text {
  const rollsLabel = rolls.map(roll => (roll.source.startsWith('sludge:') ? 'd' : 'Cd') + roll.sides
    + ' → ' + roll.face + (roll.extra ? ' + ' + roll.extra : '')).join(' · ')
  return [name + ' · Em Chamas · ' + rollsLabel + ' · −' + damage + ' PV', name + ' · Burning · ' + rollsLabel + ' · −' + damage + ' HP']
}
