import { canBackUpCharacter } from '@vagabond/domain/backup'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { itemById, itemKey, leagueEnchantedId, leagueScrollId } from '@vagabond/domain/gear'
import { planInventoryChange } from '@vagabond/domain/sheet-inventory'

export type ReadScroll = { kind: 'read-scroll'; hero: number; weapon: string }

// The two adventure tables give only "+1". Use Weapon +1 as on the p.188 sword.
// Never turn an existing relic or an active ritual into an ordinary enchanted copy.
export function scrollTargets(state: Decisions, sheet = deriveCharacter(state)) {
  const scroll = sheet.gear.lines.find(line => line.item.id === leagueScrollId && line.carried > 0)
  if (!scroll) return
  const { tracking } = state
  const reserved = [state.ritualDagger, ...tracking?.boundRelics ?? [], ...tracking?.weaponOils ?? [],
    tracking?.oilRitual, ...tracking?.equipmentState ?? [], ...Object.values(tracking?.concentrationImbueTargets ?? {}),
    ...Object.values(tracking?.localSpellEffects ?? {}).flatMap(effect => [effect?.target, ...effect?.additionalItems ?? []])]
  const targets = sheet.gear.equipped.flatMap(({ line, copy }) => {
    const id = leagueEnchantedId(line.item.id)
    if (!itemById.has(id) || reserved.some(target => target && typeof target === 'object' && 'item' in target && target.item === line.key)
      || tracking?.details?.['imbued-weapon']?.startsWith(line.key + '-')) return []
    return [{ weapon: line.key + '-' + copy, line, copy, id }]
  })
  return { scroll, targets }
}

export function readLeagueScroll(state: Decisions, weapon: string) {
  const sheet = deriveCharacter(state)
  const options = scrollTargets(state, sheet)
  const target = options?.targets.find(entry => entry.weapon === weapon)
  const held = state.weapons.find(entry => entry.item === target?.line.key && entry.copy === target.copy)
  if (!options || !target || !held || state.tracking?.wildShape) return
  const { line, copy, id } = target
  const { scroll } = options
  const used = planInventoryChange(state, sheet, { id: leagueScrollId, quantity: scroll.quantity - 1, carried: scroll.carried - 1 })
  if (!used.patch) return
  const read = { ...state, ...used.patch }
  const metal = line.metal?.id
  const removed = planInventoryChange(read, deriveCharacter(read), { id: line.item.id, metal,
    quantity: line.quantity - 1, carried: line.carried - 1, removeCopy: copy })
  if (!removed.patch) return
  const remaining = { ...read, ...removed.patch }
  const key = itemKey({ id, metal, quantity: 1 })
  const prior = sheet.gear.lines.find(entry => entry.key === key)
  const carried = (prior?.carried ?? 0) + 1
  const added = planInventoryChange(remaining, deriveCharacter(remaining), { id, metal, quantity: (prior?.quantity ?? 0) + 1, carried })
  if (!added.patch) return
  const weapons = [...remaining.weapons, { ...held, item: key, copy: carried }]
  const next = { ...remaining, ...added.patch, weapons }
  if (canBackUpCharacter(deriveCharacter(next), next)) return next
}
