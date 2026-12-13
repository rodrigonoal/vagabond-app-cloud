import { deriveCharacter } from './character'
import { initialDecisions } from './choices'
import type { Decisions } from './choices'
import { suggestTrainings } from './creation-suggestions'
import { feetPerSquare, metersPerSquare } from './distance'
import { gmSharedSheetContext } from './gm-hero-combat'
import { gmHeroAppearance } from './gm-table'
import type { GmHero } from './gm-table'

const builds: (Partial<Decisions> & Pick<Decisions, 'name'>)[] = [
  { name: 'Vanguard', ancestry: 'dwarf', heroClass: 'vanguard', array: 7,
    base: { might: 7, dexterity: 2, awareness: 3, reason: 3, presence: 2, luck: 7 },
    perks: { initial: { id: 'tough' } }, purchases: [{ id: 'greatsword', quantity: 1 }],
    weapons: [{ item: 'greatsword', copy: 1, grip: '2h' }] },
  { name: 'Wizard', ancestry: 'dwarf', heroClass: 'wizard', array: 1,
    base: { might: 3, dexterity: 4, awareness: 5, reason: 6, presence: 3, luck: 5 },
    perks: { initial: { id: 'new-training', variant: 'survival' } },
    spells: { 'class-1': 'burn', 'class-2': 'guide', 'class-3': 'mend', 'class-4': 'blink' } },
  { name: 'Hunter', ancestry: 'centaur', heroClass: 'hunter', array: 2,
    base: { might: 4, dexterity: 6, awareness: 6, reason: 4, presence: 3, luck: 3 },
    ancestryTraining: 'medicine',
    perks: { initial: { id: 'skirmisher' }, 'class-hunter': { id: 'animal-companion' } },
    purchases: [{ id: 'longbow', quantity: 1 }, { id: 'quiver', quantity: 1 }],
    weapons: [{ item: 'longbow', copy: 1, grip: '2h' }] },
]

export function gmRepresentativeSheets() {
  return builds.map((build) => {
    const draft: Decisions = { ...initialDecisions, ...build, clothing: 'casual-clothes' }
    return deriveCharacter({ ...draft, ...suggestTrainings(draft, deriveCharacter(draft), () => 0) })
  })
}

export function gmRepresentativeHeroes(): GmHero[] {
  return gmRepresentativeSheets().map((sheet, index) => {
    const { effective, conditions, combat } = gmSharedSheetContext(sheet)
    return {
      id: index + 1, name: builds[index].name, ancestry: sheet.ancestry?.name ?? '', heroClass: sheet.heroClass?.name ?? '',
      notes: '', archived: false, level: sheet.level, hp: sheet.hp, maxHp: sheet.hp, armor: effective.armor,
      mana: sheet.mana, maxMana: sheet.mana,
      speed: effective.speed === null ? null : effective.speed * metersPerSquare / feetPerSquare,
      saves: { fortitude: null, reflex: null, will: null }, conditions, combat,
      ...gmHeroAppearance(sheet.heroClass?.id, sheet.ancestry?.id),
    }
  })
}
