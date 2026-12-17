import { freeStartingItems } from '@vagabond/rulebook/gear'
import { deriveAbilities } from './abilities'
import { legacyIdentity } from './appearance'
import { initialDecisions, type Decisions, type Purchase } from './choices'
import { isMusicalInstrument, deriveGear, itemById, itemKey, metalById, noWornClothing } from './gear'
import { emptyHands, equipInHand, handChoices, handIds, handLoadout } from './gear-actions'
import { gmCombatGear, type GmHeroCombat } from './gm-hero-combat'
import type { GmHero } from './gm-table'
import { characterSprite, heldProp } from './sprite'

type Inventory = NonNullable<GmHeroCombat['equipment']>
type Slots = NonNullable<GmHeroCombat['loadout']>
export type GmKit = { items: Inventory; slots: Slots }

// Old table copies know the bilingual names but predate stable inventory keys.
function stockKey(row: Inventory[number]) {
  if (row.key) return row.key
  const [name, metalName] = row.names[1].split(' · ')
  const item = [...itemById.values()].find((item) => item.original === name)
  const metal = metalName && [...metalById.values()].find((m) => m.original === metalName)?.id
  if (item && (!metalName || metal)) return itemKey({ id: item.id, quantity: 1, metal })
}

export function gmGearView(hero: GmHero, kit: GmKit) {
  const identity = hero.combat?.sprite ?? legacyIdentity(hero.ancestry)
  const inventory = new Map<string, Purchase>()
  const stored: Record<string, number> = {}
  for (const row of kit.items) {
    if (!row.key) continue
    const [base, value] = row.key.split(':')
    const [id, metal] = base.split('@')
    if (!itemById.has(id)) continue
    inventory.set(row.key, { id, metal, quantity: row.quantity, materialValue: value ? Number(value) : undefined })
    stored[row.key] = row.quantity - (row.carried ?? row.quantity)
  }
  // deriveGear adds these by default. The table already has the final quantities.
  for (const free of freeStartingItems) {
    inventory.set(free.id, { id: free.id, quantity: (inventory.get(free.id)?.quantity ?? 0) - free.quantity })
  }
  const state: Decisions = {
    ...initialDecisions,
    ancestry: identity.ancestry,
    heroClass: hero.combat?.classId ?? '',
    stored,
    armor: kit.slots.armor ?? '',
    clothing: kit.slots.clothing || noWornClothing,
    backpack: kit.slots.backpack ?? '',
    tracking: { inventory: [...inventory.values()], fatigue: hero.combat?.fatigue },
  }
  const abilities = deriveAbilities(state, () => {})
  abilities.level = hero.level ?? 1
  abilities.countPerk = (id) => hero.combat?.perks.filter((p) => p === id).length ?? 0
  const derive = () => deriveGear(state, abilities, () => {})
  for (const hand of handIds) {
    const id = kit.slots[hand]
    if (!id) continue
    const current = derive()
    const loadout = handLoadout(state, current)
    if (loadout[hand]?.hands === 2) continue
    const choice = handChoices(current, loadout, hand).find((c) => c.id === id)
    if (choice) Object.assign(state, equipInHand(loadout, hand, choice))
  }
  const gear = derive()
  const hands = handLoadout(state, gear)
  const { left, right, both, armor } = characterSprite(state, gear)
  return { gear, hands, sprite: { ...identity, left, right, both, armor } }
}

export function gmHeroKit(hero: GmHero): GmKit {
  const combat = hero.combat
  const items = (combat?.equipment ?? []).map((row) => ({ ...row, key: stockKey(row) }))
  if (combat?.loadout) return { items, slots: { ...combat.loadout } }
  const kit: GmKit = { items, slots: {} }
  const { gear } = gmGearView(hero, kit)
  const sprite = combat?.sprite
  const options = handChoices(gear, emptyHands, 'right')
  for (const hand of handIds) {
    const lamp = combat?.heldLights?.find((l) => l.slot === hand)
    const choice = options.find((c) =>
      lamp
        ? c.kind === 'light' && c.line.item.id === lamp.id
        : heldProp(c.line.item, c.kind, c.hands) === sprite?.[hand] &&
          (c.hands === 2) === !!sprite?.both &&
          (c.kind !== 'weapon' || combat?.attacks.some((a) => a.names[1] === c.line.item.original)) &&
          c.id !== kit.slots.left,
    )
    if (choice) kit.slots[hand] = choice.id
  }
  if (sprite?.armor)
    kit.slots.armor = gear.lines.find(
      (l) => l.carried && (l.item.armorWeight === sprite.armor || l.item.id === sprite.armor + '-armor'),
    )?.key
  return kit
}

export function gmEquipHero(hero: GmHero, kit: GmKit): GmHero {
  const before = gmHeroKit(hero)
  const refreshHands = handIds.some((hand) => before.slots[hand] !== kit.slots[hand])
  const refreshArmor = before.slots.armor !== kit.slots.armor
  if (
    !refreshHands &&
    !refreshArmor &&
    before.slots.clothing === kit.slots.clothing &&
    before.slots.backpack === kit.slots.backpack &&
    before.items.length === kit.items.length &&
    before.items.every((item, i) => item.quantity === kit.items[i].quantity)
  )
    return hero
  const old = gmGearView(hero, before)
  const { gear, sprite, hands } = gmGearView(hero, kit)
  const combat = hero.combat
  const { attacks, heldLights } = gmCombatGear(gear)
  const armorChange = gear.armorRating - old.gear.armorRating
  const penalty = gear.armorPenalty - old.gear.armorPenalty
  if (combat?.sprite && !refreshHands) {
    sprite.left = combat.sprite.left
    sprite.right = combat.sprite.right
    sprite.both = combat.sprite.both
  }
  if (combat?.sprite && !refreshArmor) sprite.armor = combat.sprite.armor
  // Retain original sheet-specific bonuses and custom attacks for unchanged items.
  const updated = attacks.map(
    (a) =>
      combat?.attacks.find(
        (prior) => prior.names[1] === a.names[1] && prior.damage === a.damage && prior.range === a.range,
      ) ?? { ...a, difficulty: undefined },
  )
  const extra =
    combat?.attacks.filter(
      (a) =>
        a.cone ||
        (!old.gear.equipped.some((w) => w.line.item.original === a.names[1]) &&
          a.names[1] !== 'Unarmed' &&
          !attacks.some((next) => next.names[1] === a.names[1])),
    ) ?? []
  return {
    ...hero,
    armor: armorChange ? Math.max(0, (hero.armor ?? 0) + armorChange) : hero.armor,
    saves: { ...hero.saves, reflex: hero.saves.reflex === null ? null : hero.saves.reflex + penalty },
    combat: {
      spells: [],
      perks: [],
      modes: [],
      modifiers: [],
      luck: null,
      fatigue: 0,
      ...combat,
      sprite,
      equipment: kit.items,
      loadout: refreshHands ? { ...kit.slots, left: hands.left?.id, right: hands.right?.id } : kit.slots,
      ...(refreshHands && {
        spellBonus:gear.relicSpellDamage,
        handsReady:gear.castingEquipment?.ready!==false,
        instrument:!!gear.castingEquipment?.focus?.item && isMusicalInstrument(gear.castingEquipment.focus.item),
      }),
      attacks: !refreshHands && combat ? combat.attacks : [...updated, ...extra],
      heldLights: !refreshHands && combat ? combat.heldLights : heldLights,
    },
  }
}
