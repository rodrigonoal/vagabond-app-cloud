import { deriveCharacter } from '@vagabond/domain/character'
import { initialDecisions, type Decisions, type Purchase } from '@vagabond/domain/choices'
import { planStartingInventoryPurchase } from '@vagabond/domain/sheet-inventory'
import { withLeagueProgress } from './advancement'
import { eligiblePartyHero } from './party-save'

type Build = Pick<Decisions, 'name' | 'ancestry' | 'heroClass' | 'base' | 'trainings'> &
  Partial<Decisions> & { shop: (string | Purchase)[] }

const builds: Build[] = [
  { name: 'Bento', ancestry: 'dwarf', heroClass: 'barbarian',
    base: { might: 6, dexterity: 4, awareness: 6, reason: 3, presence: 3, luck: 4 },
    trainings: { 0: 'medicine', 1: 'brawl' },
    shop: ['battleaxe', 'light-armor'], armor: 'light-armor',
    weapons: [{ item: 'battleaxe', copy: 1, grip: '1h', hand: 'right' }] },
  { name: 'Iara', gender: 'feminine', ancestry: 'halfling', heroClass: 'rogue', array: 6,
    base: { might: 4, dexterity: 7, awareness: 3, reason: 3, presence: 2, luck: 6 },
    trainings: { 0: 'detect', 1: 'survival' }, perks: { initial: { id: 'knife-juggler' } },
    shop: [{ id: 'dagger', quantity: 2 }, 'lockpick', 'light-armor'], armor: 'light-armor',
    weapons: [{ item: 'dagger', copy: 1, grip: '1h', hand: 'right' }] },
  { name: 'Nilo', ancestry: 'draken', resistance: 'fire', heroClass: 'hunter',
    base: { might: 4, dexterity: 6, awareness: 6, reason: 3, presence: 3, luck: 4 },
    trainings: { 0: 'brawl', 1: 'detect' },
    perks: { initial: { id: 'pack-mule' }, 'class-hunter': { id: 'scout' } },
    shop: ['shortbow', 'quiver', 'light-armor'], armor: 'light-armor',
    weapons: [{ item: 'shortbow', copy: 1, grip: '2h' }] },
  { name: 'Lia', gender: 'feminine', ancestry: 'human', heroClass: 'luminary',
    potential: 'reason', ancestryTraining: 'leadership', perks: { initial: { id: 'pack-mule' }, ancestry: { id: 'sage' } },
    base: { might: 4, dexterity: 4, awareness: 6, reason: 3, presence: 6, luck: 3 },
    trainings: { 0: 'brawl', 1: 'medicine' },
    spells: { 'class-1': 'cure', 'class-2': 'ward', 'class-3': 'guide' },
    shop: ['trinket', 'mace'], heldFocus: 'trinket' },
  { name: 'Cora', gender: 'feminine', ancestry: 'elf', heroClass: 'sorcerer',
    base: { might: 4, dexterity: 4, awareness: 3, reason: 6, presence: 6, luck: 3 },
    trainings: { 0: 'brawl', 1: 'survival', 2: 'medicine' }, ancestryTraining: 'ranged',
    spells: { elf: 'light', 'class-1': 'freeze', 'class-2': 'missile', 'class-3': 'burn', 'class-4': 'knock' },
    shop: ['trinket', 'dagger'], heldFocus: 'trinket' },
]

// Use the creator's starting purse and validate the finished loadout before offering a copy.
export function readyParty() {
  return builds.flatMap(({ shop, weapons, armor, heldFocus, ...identity }) => {
    let choices: Decisions = { ...structuredClone(initialDecisions), array: 2, pack: 'basic', backpack: 'backpack',
      clothing: 'casual-clothes', perks: { initial: { id: 'pack-mule' } }, ...structuredClone(identity) }
    for (const purchase of shop) {
      const plan = planStartingInventoryPurchase(choices, deriveCharacter(choices),
        typeof purchase === 'string' ? { id: purchase, quantity: 1 } : purchase)
      if (plan.error) return []
      choices = { ...choices, ...plan.patch }
    }
    const hero = withLeagueProgress({ ...choices, weapons: weapons ?? [], armor: armor ?? '', heldFocus })
    const sheet = deriveCharacter(hero)
    return eligiblePartyHero(hero, sheet) ? [{ hero: structuredClone(hero), sheet }] : []
  })
}
