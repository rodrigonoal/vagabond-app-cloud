import type { Decisions } from '@vagabond/domain/choices'
import { deriveCharacter } from '@vagabond/domain/character'
import { gmSharedSheetContext } from '@vagabond/domain/gm-hero-combat'
import { battleFixture } from './gm-battle'
import { buyer } from './purchases'

export function livingFixture(mode: 'torch' | 'dual' | 'return' | 'bow' | 'shield' = 'torch') {
  const f = battleFixture()
  const bow = mode === 'bow',
    dual = mode === 'dual',
    loyal = mode === 'return'
  const state: Decisions = {
    ...buyer,
    ancestry: 'human',
    heroClass: 'wizard',
    perks: { initial: { id: loyal ? 'athame' : 'resourceful' } },
    spells: { 'class-1': 'burn', 'class-2': 'freeze', 'class-3': 'zap', 'class-4': 'light' },
    purchases: [
      { id: 'dagger', quantity: 2 },
      { id: 'torch-basic', quantity: 1 },
      { id: 'shield', quantity: 1 },
      { id: 'shortbow', quantity: 1 },
    ],
    weapons: bow
      ? [{ item: 'shortbow', copy: 1, hand: 'right', grip: '2h' }]
      : [
          { item: 'dagger', copy: 1, grip: '1h', hand: dual ? 'left' : 'right' },
          ...(dual
            ? [{ item: 'dagger', copy: 2, grip: '1h' as const, hand: 'right' as const }]
            : mode === 'shield'
              ? [{ item: 'shield', copy: 1, grip: '1h' as const, hand: 'left' as const }]
              : []),
        ],
    heldLights: loyal || mode === 'torch' ? { left: 'torch-basic' } : {},
    ...(loyal && { ritualDagger: { item: 'dagger', copy: 1, bound: true } }),
    tracking: {
      concentration: dual ? ['burn', 'freeze'] : ['burn'],
      concentrationDeliveries: { burn: 'imbue', ...(dual && { freeze: 'imbue' }) },
      concentrationImbueTargets: {
        burn: { item: 'dagger', copy: 1 },
        ...(dual && { freeze: { item: 'dagger', copy: 2 } }),
      },
    },
  }
  const sheet = deriveCharacter(state)
  const { combat } = gmSharedSheetContext(sheet, state.tracking, state)
  f.hero.combat = {
    ...f.hero.combat!,
    sprite: combat.sprite,
    loadout: combat.loadout,
    attacks: combat.attacks,
    equipment: combat.equipment,
    weaponMagic: combat.weaponMagic,
    heldLights: combat.heldLights,
  }
  Object.assign(f.encounter, {
    columns: 14,
    rows: 10,
    lighting: { ambient: 'dim', profile: 'dungeon', level: 'atmospheric' },
  })
  Object.assign(f.encounter.tokens[0], { x: 2, y: 4, facing: 'east' })
  Object.assign(f.encounter.tokens[1], { x: 4, y: 7 })
  Object.assign(f.encounter.tokens[2], { x: 8, y: 4 })
  Object.assign(f.encounter.tokens[4], { x: 6, y: 2 })
  Object.assign(f.encounter.tokens[5], { x: 6, y: 6 })
  f.encounter.enemies[4].profileId = 'harpy'
  Object.assign(f.encounter.tokens.at(-1)!, { x: 10, y: 2, movementMode: 'fly' })
  f.encounter.tokens.push({
    id: 9,
    x: 9,
    y: 1,
    width: 4,
    height: 3,
    name: '',
    symbol: 'initials',
    kind: 'object',
    color: 'blue',
    terrain: 'water',
    surface: 'water',
    publication: { visible: true, showTerrain: true },
  })
  return { ...f, state, sheet }
}
