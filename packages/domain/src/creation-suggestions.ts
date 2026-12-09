import type { HeroClass } from '@vagabond/rulebook/people'
import { ancestryTrainingSkills } from './abilities'
import { deriveCharacter } from './character'
import type { Character } from './character'
import { skillIds, skills, statIds } from './choices'
import type { Decisions, Skill, Stat } from './choices'

// Key Stat in the Playing panels, pp. 29–63. The lowest priority is an app suggestion.
export const attributePriorities: Record<string, { key: Stat[][]; low: Stat }> = {
  alchemist: { key: [['reason']], low: 'presence' },
  barbarian: { key: [['might']], low: 'reason' },
  bard: { key: [['presence']], low: 'might' },
  jester: { key: [['presence', 'luck']], low: 'might' },
  dancer: { key: [['dexterity']], low: 'might' },
  druid: { key: [['awareness']], low: 'presence' },
  fighter: { key: [['might', 'awareness']], low: 'presence' },
  gunslinger: { key: [['awareness']], low: 'might' },
  hunter: { key: [['awareness']], low: 'presence' },
  luminary: { key: [['awareness']], low: 'might' },
  magus: { key: [['reason']], low: 'presence' },
  merchant: { key: [['luck', 'reason']], low: 'awareness' },
  pugilist: { key: [['might']], low: 'reason' },
  revelator: { key: [['might', 'presence']], low: 'reason' },
  rogue: { key: [['dexterity', 'awareness'], ['luck']], low: 'might' },
  sorcerer: { key: [['presence'], ['might']], low: 'dexterity' },
  vanguard: { key: [['might']], low: 'reason' },
  witch: { key: [['awareness']], low: 'might' },
  wizard: { key: [['reason']], low: 'might' },
}

function shuffle<T>(values: readonly T[], random: () => number) {
  const shuffled = [...values]
  for (let index = shuffled.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1))
    const last = shuffled[index]
    shuffled[index] = shuffled[other]
    shuffled[other] = last
  }
  return shuffled
}

export function assignClassAttributes(values: readonly number[], heroClass: HeroClass, potential: Decisions['potential'], random: () => number) {
  const { key, low } = attributePriorities[heroClass.id]
  const primary = key.flatMap((group) => shuffle(group, random))
  const secondary = [...new Set<Stat>(heroClass.trainings.map((skill) => skills[skill as Skill].stat))]
    .filter((stat) => stat !== low && !primary.includes(stat))
  const rest = statIds.filter((stat) => stat !== low && !primary.includes(stat) && !secondary.includes(stat))
  const order = [...primary, ...shuffle(secondary, random), ...shuffle(rest, random), low]
  const available = [...values].sort((a, b) => b - a)
  return Object.fromEntries(order.map((stat) => {
    const index = stat === potential ? available.findIndex((value) => value < 7) : 0
    const [value] = available.splice(index < 0 ? 0 : index, 1)
    return [stat, value]
  })) as Record<Stat, number>
}

export function suggestTrainings(state: Decisions, sheet: Character, random: () => number) {
  let current = sheet
  const trainingChoices = ancestryTrainingSkills(sheet.ancestry)
  const draft = { ...state, trainings: { ...state.trainings }, classTrainings: { ...state.classTrainings } }

  while (true) {
    const ancestrySlot = trainingChoices.length > 0 && !draft.ancestryTraining
    const classSlot = Array.from({ length: current.heroClass?.extraTrainings ?? 0 }, (_, index) => index)
      .find((index) => !draft.classTrainings[index])
    const slots = Array.from({ length: current.trainingCount ?? 0 }, (_, index) => index)
    const reasonSlot = slots.find((index) => !draft.trainings[index])
    if (!ancestrySlot && classSlot === undefined && reasonSlot === undefined) break
    const existing = new Set([draft.ancestryTraining, ...Object.values(draft.classTrainings), ...Object.values(draft.trainings), ...current.trainings.keys()])
    const eligible = ancestrySlot ? trainingChoices : skillIds
    const available = eligible.filter((skill) => !existing.has(skill))
    if (ancestrySlot && !available.length && sheet.ancestry?.trainingsChoice !== true) available.push(...eligible)
    if (!available.length) break

    const score = (skill: Skill) => current.attributes[skills[skill].stat] ?? -Infinity
    const highest = Math.max(...available.map(score))
    const tied = available.filter((skill) => score(skill) === highest)
    const skill = tied[tied.length === 1 ? 0 : Math.floor(random() * tied.length)]
    if (ancestrySlot) draft.ancestryTraining = skill
    else if (classSlot !== undefined) draft.classTrainings[classSlot] = skill
    else if (reasonSlot !== undefined) draft.trainings[reasonSlot] = skill
    current = deriveCharacter(draft)
  }
  return { trainings: draft.trainings, ancestryTraining: draft.ancestryTraining,
    classTrainings: sheet.heroClass?.extraTrainings ? draft.classTrainings : undefined }
}
