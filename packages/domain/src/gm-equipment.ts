import { freeStartingItems } from '@vagabond/rulebook/gear'
import { deriveAbilities } from './abilities'
import { legacyIdentity } from './appearance'
import { initialDecisions, type Decisions, type Purchase } from './choices'
import { isMusicalInstrument, deriveGear, itemById, itemKey, metalById, noWornClothing } from './gear'
import { emptyHands, equipInHand, handChoices, handIds, handLoadout } from './gear-actions'
import { gmCombatGear, type GmHeroCombat } from './gm-hero-combat'
import { gmBarbarian, gmHarpyFlight, gmRageBlocked } from './gm-visual-status'
import { damageRollText, printedDamageRoll, rankByFour } from './attack-dice'
import type { GmHero, GmTable, GmMovementMode } from './gm-table'
import { handMagic, heldKey } from './weapon-magic'
import { characterSprite, heldProp } from './sprite'

type Inventory = NonNullable<GmHeroCombat['equipment']>
type Slots = NonNullable<GmHeroCombat['loadout']>
export type GmKit = { items: Inventory; slots: Slots; expired?:string[] }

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
    heroClass: gmBarbarian(hero) ? 'barbarian' : hero.combat?.classId ?? '',
    stored,
    armor: kit.slots.armor ?? '',
    clothing: kit.slots.clothing || noWornClothing,
    backpack: kit.slots.backpack ?? '',
    tracking: { inventory: [...inventory.values()], fatigue: hero.combat?.fatigue,
      conditions: hero.conditions.filter(id => id !== 'fatigued').map(id => ({ id, note: '' })) },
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

// Table copies can predate equipment keys. Keep a reversible damage expression
// for custom weapons, and use the sheet's gear rules for known loadouts.
export function gmSyncRage(before: GmTable, after: GmTable): GmTable {
  if (before.heroes === after.heroes) return after
  const heroes = after.heroes.map(hero => {
    if (!gmBarbarian(hero)) return hero
    const old = before.heroes.find(item => item.id === hero.id)
    if (!old || old.conditions === hero.conditions || !gmBarbarian(old)) return hero
    const active = hero.conditions.includes('berserk') && !gmRageBlocked(hero.conditions)
    const conditions = hero.conditions.filter(id => id !== (active ? 'frightened' : 'berserk'))
    const next = conditions.length === hero.conditions.length ? hero : { ...hero, conditions,
      effects: hero.effects?.filter(e => !e.condition || conditions.includes(e.condition)) }
    if (active === (old.conditions.includes('berserk') && !gmRageBlocked(old.conditions))) return next
    // A freshly imported sheet already includes its own resolved damage.
    if (hero.combat !== old.combat && hero.combat?.attacks !== old.combat?.attacks) return next
    const combat: GmHeroCombat = hero.combat ?? { attacks: [], spells: [], perks: [], modes: [], modifiers: [], luck: null, fatigue: 0 }
    const kit = gmHeroKit(next)
    const { gear } = gmGearView(next, kit)
    const resolved = gmCombatGear(gear, true).attacks
    const rank = rankByFour(hero.level ?? 1)
    const attacks = combat.attacks.map(attack => {
      if (attack.cone || attack.names[1] === 'Unarmed') return attack
      const copy = resolved.find(a => attack.weapon ? a.weapon === attack.weapon : a.names[1] === attack.names[1])
      const roll = printedDamageRoll(attack.damage)
      const damage = !active ? attack.restingDamage ?? copy?.damage :
        copy?.damage ?? (roll?.die && [4,6,8,10,12].includes(roll.base)
          ? damageRollText({ ...roll, steps: 1, exploding: !!rank || roll.exploding, bonusPerDie: rank }) : undefined)
      if (!damage) return attack
      return { ...attack, damage, bonus: printedDamageRoll(damage)?.bonus, restingDamage: active ? attack.damage : undefined }
    })
    return { ...next, combat: { ...combat, attacks, rageReduction: gear.rageDamageReduction ? 1 as const : undefined } }
  })
  return heroes.some((hero, index) => hero !== after.heroes[index]) ? { ...after, heroes } : after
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

// Only an attack linked to this actual copy can empty a hand. Older
// snapshots sometimes omit the copy. Accept an unambiguous match only.
export function heldThrow(hero:GmHero,index:number) {
  const combat=hero.combat
  const attack=combat?.attacks[index]
  if(!combat?.sprite||!attack?.thrown)return
  const kit=gmHeroKit(hero)
  const candidates=handIds.filter(hand=>{
    const slot=kit.slots[hand]
    if(!slot?.startsWith('weapon:')||hand==='left'&&slot===kit.slots.right)return false
    if(attack.weapon)return heldKey(slot)===attack.weapon
    return kit.items.some(row=>row.key && slot.startsWith('weapon:'+row.key+'|') && row.names[1].split(' · ')[0]===attack.names[1])
  })
  if(candidates.length!==1)return
  const hand=candidates[0], prop=combat.sprite[hand],weapon=heldKey(kit.slots[hand])!
  if(!prop||prop==='bow'||prop==='crossbow'||prop==='gun'||prop==='torch'||prop==='lantern')return
  const recall=combat.weaponMagic?.find(m=>m.weapon===weapon)?.recall
  const element=handMagic(combat)?.[hand]
  return {kit,hand,weapon,recall,prop,element}
}

export function releaseWeapon(hero:GmHero,release:NonNullable<ReturnType<typeof heldThrow>>) {
  const {kit,hand,weapon}=release
  const slots={...kit.slots,[hand]:undefined}
  if(kit.slots.left===kit.slots.right)slots.left=slots.right=undefined
  const next=gmEquipHero(hero,{...kit,slots})
  if(!next.combat||next===hero)return hero
  // Ownership remains with the hero. An explicit recovery in Equip clears
  // the released flag, even if a different copy was held in the meantime.
  return {...next,combat:{...next.combat,released:[...new Set([...(next.combat.released??[]),weapon])]}}
}

export function harpyHandsOccupied(hero: GmHero, mode: GmMovementMode, wielding = false) {
  const { sprite, loadout, heldLights } = hero.combat ?? {}
  return gmHarpyFlight(sprite?.ancestry ?? legacyIdentity(hero.ancestry).ancestry, mode) &&
    !!(wielding || sprite?.left || sprite?.right || loadout?.left || loadout?.right || heldLights?.some(lamp => lamp.slot !== 'gear'))
}

export function stowForFlight(hero: GmHero): GmHero {
  const kit = gmHeroKit(hero)
  return gmEquipHero(hero, { ...kit, slots: { ...kit.slots, left: undefined, right: undefined } }, { stow: true })
}

export function gmEquipHero(hero: GmHero, kit: GmKit,
  options: { mode?: GmMovementMode; override?: boolean; stow?: boolean } = {}): GmHero {
  if (options.mode && !options.override && (kit.slots.left || kit.slots.right) &&
    gmHarpyFlight(hero.combat?.sprite?.ancestry ?? legacyIdentity(hero.ancestry).ancestry, options.mode)) return hero
  const before = gmHeroKit(hero)
  const refreshHands = options.stow || handIds.some((hand) => before.slots[hand] !== kit.slots[hand])
  const refreshArmor = before.slots.armor !== kit.slots.armor
  if (
    !kit.expired?.length && !refreshHands &&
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
  const { attacks, heldLights } = gmCombatGear(gear,true)
  const owned = (key:string)=>kit.items.some(row=>row.key && key.startsWith(row.key+'-') && Number(key.slice(row.key.length+1))<=row.quantity)
  const released = combat?.released?.filter(key=>owned(key)&&!handIds.some(h=>heldKey(hands[h]?.id)===key))
  const weaponMagic = combat?.weaponMagic?.filter(m=>owned(m.weapon)).map(m=>kit.expired?.includes(m.weapon)?{...m,spell:undefined}:m)
  const armorChange = gear.armorRating - old.gear.armorRating
  const penalty = gear.armorPenalty - old.gear.armorPenalty
  if (combat?.sprite && !refreshHands) {
    sprite.left = combat.sprite.left
    sprite.right = combat.sprite.right
    sprite.both = combat.sprite.both
  }
  if (combat?.sprite && !refreshArmor) sprite.armor = combat.sprite.armor
  // Retain original sheet-specific bonuses and custom attacks for unchanged items.
  const updated = attacks.map(a=>{
    const same = combat?.attacks.find(p=>p.weapon ? p.weapon===a.weapon :
      p.names[1]===a.names[1] && p.damage===a.damage && p.range===a.range)
    return same ? {...same,weapon:a.weapon} : {...a,difficulty:undefined}
  })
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
      ...(gmBarbarian(hero) && { rageReduction: gear.rageDamageReduction ? 1 as const : undefined }),
      sprite,
      equipment: kit.items,
      released, weaponMagic,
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
