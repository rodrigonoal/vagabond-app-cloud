import type { HeroClass } from '@vagabond/rulebook/people'
import { ancestryTrainingSkills } from './abilities'
import { deriveCharacter } from './character'
import type { Character } from './character'
import { skillIds, statIds } from './choices'
import type { Decisions, Stat } from './choices'

// Key Stats in the Playing panels, pp. 29–63.
export const keyAttributeGroups: Record<string, Stat[][]> = {
  alchemist: [['reason']],
  barbarian: [['might']],
  bard: [['presence']],
  jester: [['presence', 'luck']],
  dancer: [['dexterity']],
  druid: [['awareness']],
  fighter: [['might', 'awareness']],
  gunslinger: [['awareness']],
  hunter: [['awareness']],
  luminary: [['awareness']],
  magus: [['reason']],
  merchant: [['luck', 'reason']],
  pugilist: [['might']],
  revelator: [['might', 'presence']],
  rogue: [['dexterity', 'awareness'], ['luck']],
  sorcerer: [['presence'], ['might']],
  vanguard: [['might']],
  witch: [['awareness']],
  wizard: [['reason']],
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

export function attributeScoreSlots(values: readonly number[], base: Decisions['base']) {
  const assigned = statIds.map((stat) => base[stat])
  return values.map((value) => {
    const index = assigned.indexOf(value)
    if (index === -1) return value
    assigned.splice(index, 1)
    return null
  })
}

export function assignClassAttributes(values: readonly number[], heroClass: HeroClass, potential: Decisions['potential'],
  random: () => number, assigned: Decisions['base'] = {}) {
  const open = statIds.filter((stat) => assigned[stat] === undefined)
  const primary = keyAttributeGroups[heroClass.id].flatMap((group) => shuffle(group.filter((stat) => open.includes(stat)), random))
  const order = [...primary, ...shuffle(open.filter((stat) => !primary.includes(stat)), random)]
  const available = attributeScoreSlots(values, assigned).filter((value) => value !== null).sort((a, b) => b - a)
  const base = { ...assigned }
  for (const stat of order) {
    const index = stat === potential ? available.findIndex((value) => value < 7) : 0
    const [value] = available.splice(index < 0 ? 0 : index, 1)
    if (value !== undefined) base[stat] = value
  }
  return base as Record<Stat, number>
}

export function suggestAttributes(values: readonly number[], heroClass: HeroClass,
  { ancestry, potential, base: assigned }: Pick<Decisions, 'ancestry' | 'potential'> & { base?: Decisions['base'] }, random: () => number) {
  const base = assignClassAttributes(values, heroClass, potential, random, assigned)
  if (ancestry !== 'human' || potential) return { base }

  const candidates = [...keyAttributeGroups[heroClass.id], statIds]
    .map((group) => group.filter((stat) => base[stat] < 7))
    .find((group) => group.length > 0)
  if (!candidates) return { base }
  return { base, potential: candidates[candidates.length === 1 ? 0 : Math.floor(random() * candidates.length)] }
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

    const skill = available[available.length === 1 ? 0 : Math.floor(random() * available.length)]
    if (ancestrySlot) draft.ancestryTraining = skill
    else if (classSlot !== undefined) draft.classTrainings[classSlot] = skill
    else if (reasonSlot !== undefined) draft.trainings[reasonSlot] = skill
    current = deriveCharacter(draft)
  }
  return { trainings: draft.trainings, ancestryTraining: draft.ancestryTraining,
    classTrainings: sheet.heroClass?.extraTrainings ? draft.classTrainings : undefined }
}
