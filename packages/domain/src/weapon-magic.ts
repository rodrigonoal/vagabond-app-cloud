import type { DamageBase } from '@vagabond/rulebook/magic'
import { spellById } from './abilities'
import type { Character } from './character'
import type { Hand, Decisions } from './choices'
import { handLoadout } from './gear-actions'
import type { GmDruidDamageType } from './gm-druid'
import type { SheetTracking } from './sheet-tracking'

export const gmDamageType: Record<DamageBase, GmDruidDamageType> = {
  Ácido: 'acid',
  Choque: 'shock',
  Contusão: 'blunt',
  Fogo: 'fire',
  Frio: 'cold',
  Magia: 'magic',
  Veneno: 'poison',
}
export function gmSpellDamageType(spellId: string | undefined) {
  const damage = spellId && spellById.get(spellId)?.damageBase
  return damage ? gmDamageType[damage] : undefined
}

export type WeaponMagic = { weapon: string; spell?: string; recall?: 'automatic' | 'willed' }
export type HandMagic = Partial<Record<Hand, GmDruidDamageType>>
export const heldKey = (id?: string) => id?.replace(/^weapon:(.+)\|(\d+)\|[12]h$/, '$1-$2')
export function weaponMagic(sheet: Character, tracking?: SheetTracking) {
  const states = new Map<string, WeaponMagic>()
  for (const entry of sheet.gear.returningWeapons) states.set(entry.weapon, entry)
  const add = (weapon: string, spell: string) => {
    if (!spellById.has(spell)) return
    const owned = sheet.gear.lines.some(
      (l) =>
        l.item.weapon &&
        weapon.startsWith(l.key + '-') &&
        /^[1-9]\d*$/.test(weapon.slice(l.key.length + 1)) &&
        +weapon.slice(l.key.length + 1) <= l.quantity,
    )
    if (owned) states.set(weapon, { weapon, ...states.get(weapon), spell })
  }
  const details = tracking?.details
  const recorded = details?.['imbued-spell'],
    weapon = details?.['imbued-weapon']
  if (
    weapon &&
    recorded &&
    (sheet.features.some((f) => f.id === 'enspell' || f.id === 'nimbus') || details['league-imbue-steps'] !== undefined)
  )
    add(weapon, recorded)
  for (const spell of tracking?.concentration ?? []) {
    const target = tracking?.concentrationImbueTargets?.[spell]
    if (tracking?.concentrationDeliveries?.[spell] === 'imbue' && target && 'item' in target)
      add(target.item + '-' + target.copy, spell)
  }
  return [...states.values()]
}
export function handMagic(combat?: {
  weaponMagic?: WeaponMagic[]
  loadout?: Partial<Record<Hand, string>>
}): HandMagic | undefined {
  const slots = combat?.loadout
  if (!slots || !combat.weaponMagic?.length) return
  const lights: HandMagic = {}
  for (const hand of ['left', 'right'] as const) {
    if (!slots[hand] || (hand === 'left' && slots.left === slots.right)) continue
    const spell = combat.weaponMagic.find((w) => w.weapon === heldKey(slots[hand]))?.spell
    if (spell && spellById.has(spell)) lights[hand] = gmSpellDamageType(spell) ?? 'magic'
  }
  return lights.left || lights.right ? lights : undefined
}
export function sheetHandMagic(sheet: Character, choices: Decisions) {
  if (!choices.tracking?.details?.['imbued-spell'] && !choices.tracking?.concentrationImbueTargets) return
  const { left, right } = handLoadout(choices, sheet.gear)
  return handMagic({ weaponMagic: weaponMagic(sheet, choices.tracking), loadout: { left: left?.id, right: right?.id } })
}
