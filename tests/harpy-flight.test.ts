import { readCharacterBackup } from '@vagabond/domain/backup'
import { serializeSheet } from '../apps/web/src/export/sheet'
import { expect, it } from 'vitest'
import type { Decisions } from '@vagabond/domain/choices'
import { deriveCharacter } from '@vagabond/domain/character'
import { planConcentration, planHarpyTakeoff } from '@vagabond/domain/concentration'
import { emptyHands, toggleHandItem } from '@vagabond/domain/gear-actions'
import { gmSharedSheetContext } from '@vagabond/domain/gm-hero-combat'
import { gmHeroKit, gmEquipHero, harpyHandsOccupied, stowForFlight } from '@vagabond/domain/gm-equipment'
import { gmParticipantMovement } from '@vagabond/domain/gm-movement'
import { gmPortraitPose } from '@vagabond/domain/gm-visual-status'
import { harpyStroke } from '../apps/web/src/art/idle-profile'
import { battleFixture } from './fixtures/gm-battle'
import { advancedPlayClass } from './fixtures/class-play'

const flight = 'ability-harpy-flight'
const base: Decisions = {
  ...advancedPlayClass('barbarian', 1),
  ancestry: 'harpy',
  ancestryCastSkill: 'performance',
  resistance: '',
  perks: {},
  weapons: [],
  purchases: [],
}

const gearCases: [string, Partial<Decisions>][] = [
  ['handaxe', { weapons: [{ item: 'handaxe', copy: 1, grip: '1h' }] }],
  ['trinket', { heldFocus: 'trinket', focusHand: 'right' }],
  ['lute', { heldInstrument: 'lute', instrumentHand: 'left' }],
  ['torch-basic', { heldLights: { left: 'torch-basic' } }],
]
it.each(gearCases)('stows %s only on explicit takeoff, and keeps ownership', (id, patch) => {
  const state = { ...base, ...patch, purchases: [{ id, quantity: 1 }] }
  const sheet = deriveCharacter(state)
  expect(sheet.gear.hands).toBeGreaterThan(0)
  expect(planConcentration(sheet, [], flight).next).toBeUndefined()
  const plan = planHarpyTakeoff(state, sheet)
  expect(plan?.next).toEqual([flight])
  const active = { ...state, ...plan?.stow, tracking: { concentration: [flight] } }
  const air = deriveCharacter(active)
  expect(air.gear).toMatchObject({ hands: 0, heldLights: [], equipped: [], flyingHarpy: true })
  expect(air.gear.lines.find((l) => l.key === id)).toMatchObject({ quantity: 1, carried: 1 })
  expect(air.gear.castingEquipment?.ready).toBe(true)
  expect(toggleHandItem(air.gear, emptyHands, 'left', id)).toBeUndefined()
  const landing = deriveCharacter({ ...active, tracking: undefined })
  expect(landing.gear.hands).toBe(0)
  expect(toggleHandItem(landing.gear, emptyHands, 'left', id)).toBeDefined()
  expect(deriveCharacter(state).gear.hands).toEqual(sheet.gear.hands)
})

it('retains the half load limit and does not displace other Focus until confirmed', () => {
  const state: Decisions = {
    ...base,
    purchases: [{ id: 'dagger', quantity: 6 }],
    weapons: [{ item: 'dagger', copy: 1, grip: '1h' }],
    tracking: { concentration: ['charm'] },
  }
  expect(planHarpyTakeoff(state, deriveCharacter(state))?.blocker).toBe('load-above-half')
  state.purchases[0].quantity = 1
  expect(planHarpyTakeoff(state, deriveCharacter(state))).toMatchObject({ replaces: true, next: [flight] })
  expect(state.tracking?.concentration).toEqual(['charm'])
})

it('treats a legacy airborne loadout as stowed and leaves unrelated ancestries alone', () => {
  const state: Decisions = {
    ...base,
    purchases: [{ id: 'dagger', quantity: 2 }],
    weapons: [{ item: 'dagger', copy: 1, grip: '1h' }],
    tracking: { concentration: [flight] },
  }
  const sheet = deriveCharacter(state)
  expect(sheet.gear.equipped).toHaveLength(0)
  expect(sheet.gear.throwableAttacks).toHaveLength(0)
  expect(sheet.gear.attacks.map((a) => a.id)).toEqual(['unarmed'])
  expect(deriveCharacter({ ...state, ancestry: 'elf' }).gear.hands).toBe(1)
  expect(state.weapons).toHaveLength(1)
})

it('validates legacy held lights on landing without exposing them in flight', () => {
  const state: Decisions = {
    ...base,
    name: 'Íris',
    perks: { initial: { id: 'pack-mule' } },
    purchases: [{ id: 'torch-basic', quantity: 1 }],
    heldLights: { left: 'torch-basic' },
    tracking: { concentration: [flight] },
  }
  expect(deriveCharacter(state).issues).toEqual([])
  const data = serializeSheet(state)
  expect(readCharacterBackup(data)).toMatchObject({
    backup: { state: { heldLights: state.heldLights }, character: { gear: { flyingHarpy: true, hands: 0 } } },
  })
  const broken = JSON.parse(data)
  broken.estado.heldLights.right = 'torch-basic'
  expect(readCharacterBackup(JSON.stringify(broken))).toEqual({ error: 'choices' })
})

it('locks hand slots during boot flight too', () => {
  const boots = { item: 'winged-boots', copy: 1 }
  const sheet = deriveCharacter({
    ...base,
    tracking: {
      inventory: [{ id: boots.item, quantity: 1 }],
      boundRelics: [boots],
      equipmentState: [{ ...boots, worn: true, flight: true }],
    },
  })
  expect(sheet.gear.flyingHarpy).toBe(true)
})

it('offers a placed Harpy flight at walking speed, respecting GM speed overrides and legacy names', () => {
  const { hero, creature, encounter } = battleFixture()
  const token = { ...encounter.tokens[0], speeds: undefined, movementMode: undefined }
  hero.speed = 12
  hero.ancestry = 'Harpia'
  expect(gmParticipantMovement(token, hero)).toMatchObject({
    harpy: true,
    chosen: 'walk',
    modes: ['walk'],
    speeds: { walk: 30 },
  })
  const flying = { ...token, movementMode: 'fly' as const }
  expect(gmParticipantMovement(flying, { ...hero, ancestry: 'Harpy' })).toMatchObject({
    chosen: 'fly',
    effective: 30,
  })
  expect(gmParticipantMovement({ ...flying, speeds: { fly: 45 } }, hero).effective).toBe(45)
  expect(gmParticipantMovement(token, { ...hero, ancestry: 'Humano' })).toMatchObject({
    harpy: false,
    modes: ['walk'],
  })
  expect(gmParticipantMovement(token, undefined, { ...creature, profileId: 'harpy' }).harpy).toBe(true)
  expect(hero.combat!.modes).toEqual([])
})

it('table stow clears held attacks and lights, allows landing and respects explicit overrides', () => {
  const state: Decisions = {
    ...base,
    purchases: [
      { id: 'dagger', quantity: 1 },
      { id: 'torch-basic', quantity: 1 },
    ],
    weapons: [{ item: 'dagger', copy: 1, grip: '1h', hand: 'left' }],
    heldLights: { right: 'torch-basic' },
  }
  const { hero } = battleFixture()
  hero.combat = gmSharedSheetContext(deriveCharacter(state), state.tracking, state).combat
  expect(harpyHandsOccupied(hero, 'walk')).toBe(false)
  expect(harpyHandsOccupied(hero, 'fly')).toBe(true)
  expect(hero.combat.heldLights).toContainEqual({ id: 'torch-basic', slot: 'right' })
  const stored = stowForFlight(hero)
  expect(stored.combat?.equipment).toEqual(hero.combat.equipment)
  expect(stored.combat?.heldLights?.length ?? 0).toBe(0)
  expect(stored.combat?.attacks.map((a) => a.names[1])).toEqual(['Unarmed'])
  expect(harpyHandsOccupied(stored, 'fly')).toBe(false)
  for (const mode of ['fly', 'glide'] as const) {
    const kit = gmHeroKit(hero)
    expect(gmEquipHero(stored, kit, { mode })).toBe(stored)
    const override = gmEquipHero(stored, kit, { mode, override: true })
    expect(harpyHandsOccupied(override, mode)).toBe(true)
    const air = gmPortraitPose(override.combat!.sprite!, mode)
    expect(air.left ?? air.right).toBeUndefined()
    expect(gmPortraitPose(override.combat!.sprite!, 'walk').left).toBeDefined()
  }
})

it('keeps the downstroke shorter than recovery and the widest position longer than opening', () => {
  const cycle = Array.from({ length: 100 }, (_, i) => harpyStroke(i / 100))
  expect([...new Set(cycle.map((frame) => frame.pose))]).toEqual([0, 1, 2, 3, 4])
  expect(cycle.findIndex((frame) => frame.pose === 3)).toBeLessThan(50)
  expect(cycle.filter((f) => f.pose === 2).length).toBeGreaterThan(cycle.filter((f) => f.pose === 1).length)
  expect(Math.max(...cycle.map((f) => f.lift))).toBe(2)
})
