import { ancestries, classes } from './people'
import { rollDice } from './roll-dice'

export const ancestryDie = 'd24'
export const classDie = 'd20'
export const rolledAncestry = (result: number) => ancestries[result - 1]?.id
export const rolledClass = (result: number) => classes[result - 1]?.id

export function rollAncestry(random = Math.random) {
  let result: number
  do {
    const { value: groupDie } = rollDice('d6', {}, random)
    const { value: position } = rollDice('d8', {}, random)
    // Each pair of d6 faces selects one of the three groups.
    result = Math.floor((groupDie - 1) / 2) * 8 + position
  } while (result > ancestries.length)
  return result
}

export function rollClass(random = Math.random) {
  let result: number
  do {
    result = rollDice(classDie, {}, random).value
  } while (result > classes.length)
  return result
}
