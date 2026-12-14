import { confirmAdvance } from '@vagabond/domain/advance'
import type { Decisions } from '@vagabond/domain/choices'
import { xpToAdvance } from '@vagabond/domain/progress'
import { buyer } from './purchases'

const frontline = { might: 6, dexterity: 4, awareness: 6, reason: 3, presence: 3, luck: 4 } as const
const caster = { might: 4, dexterity: 4, awareness: 6, reason: 3, presence: 6, luck: 3 } as const

const heroes = [
  { ...buyer, heroClass: 'pugilist', name: 'Bento', base: frontline, trainings: { 0: 'detect', 1: 'survival' },
    purchases: [{ id: 'caestus', quantity: 1 }, { id: 'light-armor', quantity: 1 }, { id: 'rations', quantity: 3 }],
    weapons: [{ item: 'caestus', copy: 1, grip: '1h' }], armor: 'light-armor' },
  { ...buyer, heroClass: 'rogue', name: 'Iara', trainings: { 0: 'brawl', 1: 'detect' },
    purchases: [{ id: 'dagger', quantity: 2 }, { id: 'lockpick', quantity: 1 }, { id: 'light-armor', quantity: 1 }, { id: 'rations', quantity: 3 }],
    weapons: [{ item: 'dagger', copy: 1, grip: '1h' }], armor: 'light-armor' },
  { ...buyer, heroClass: 'hunter', name: 'Nilo', trainings: { 0: 'brawl', 1: 'detect' },
    perks: { ...buyer.perks, 'class-hunter': { id: 'scout' } },
    purchases: [{ id: 'shortbow', quantity: 1 }, { id: 'quiver', quantity: 1 }, { id: 'light-armor', quantity: 1 }, { id: 'rations', quantity: 3 }],
    weapons: [{ item: 'shortbow', copy: 1, grip: '2h' }], armor: 'light-armor' },
  { ...buyer, heroClass: 'luminary', name: 'Lia', base: caster, trainings: { 0: 'brawl', 1: 'medicine' },
    spells: { 'class-1': 'cure', 'class-2': 'ward', 'class-3': 'guide' },
    purchases: [{ id: 'trinket', quantity: 1 }, { id: 'mace', quantity: 1 }, { id: 'rations', quantity: 3 }],
    heldFocus: 'trinket' },
  { ...buyer, heroClass: 'sorcerer', name: 'Cora', base: caster, trainings: { 0: 'brawl', 1: 'detect' },
    spells: { 'class-1': 'burn', 'class-2': 'fade', 'class-3': 'freeze', 'class-4': 'knock' },
    purchases: [{ id: 'trinket', quantity: 1 }, { id: 'dagger', quantity: 1 }, { id: 'rations', quantity: 3 }],
    heldFocus: 'trinket' },
] satisfies Decisions[]

export function leagueReferenceParty(level: 1 | 2 | 3 | 4 = 1): Decisions[] {
  return heroes.map((hero) => {
    let choices: Decisions = { ...structuredClone(hero), progress: { method: 'normal', xp: 0, milestones: 0 } }
    for (let next = 2; next <= level; next++) {
      choices = confirmAdvance({ ...choices, progress: { ...choices.progress!, xp: xpToAdvance('normal', next)! } }, next, next === 3 ? {
        perk: { id: 'pack-mule' },
        ...(hero.heroClass === 'luminary' && { spell: 'mend' }),
        ...(hero.heroClass === 'sorcerer' && { spell: 'light' }),
      } : { stat: next === 2 ? 'might' : 'luck' })
    }
    return choices
  })
}
