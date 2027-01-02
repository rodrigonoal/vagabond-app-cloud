import { shieldmasterDefenseBonus } from '@vagabond/domain/attack-dice'
import { deriveCharacter } from '@vagabond/domain/character'
import { itemById } from '@vagabond/domain/gear'
import { planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { nextGmId, gmLimits, type GmEncounter, type GmToken } from '@vagabond/domain/gm-table'
import type { GmResolutionReceipt } from '@vagabond/domain/gm-resolution'
import type { leagueDice } from './league-dice'
import type { PartyHero } from './party-save'

type Contact = { key: string; copy: number }
export type RustContact = Contact & { item: string }
export type CorrosionRoll = { item: string; metal?: string; face: number; broken: boolean; temporary?: true }

// Broken pieces stay on the floor. They cannot be sold, equipped, or
// repaired twice. Mend can reassemble them before the party moves on.
export function leaveBrokenGear(board: GmEncounter, hero: number, rolls: CorrosionRoll[]) {
  const carrier = board.tokens.find(t => t.heroId === hero)
  if (!carrier || !rolls.some(r => r.broken)) return board
  const tokens = [...board.tokens]
  for (const { item, metal, broken, temporary } of rolls) {
    if (!broken || temporary || tokens.length >= gmLimits.tokens) continue
    const token: GmToken = { id: nextGmId(tokens), x: carrier.x, y: carrier.y, kind: 'object', color: 'steel',
      symbol: 'sword', name: 'Fragmentos', pieces: { item, metal } }
    tokens.push(token)
  }
  return { ...board, tokens }
}

export function leagueCorrodesOnContact(profileId?: string) {
  return gmReferenceProfileById.get(profileId ?? '')?.actions.some((rule) => /^(?:Corroding|Rust Touch):/i.test(rule))
}

function corrosionChange(hero: PartyHero, sheet: ReturnType<typeof deriveCharacter>, { key, copy }: Contact) {
  const line = sheet.gear.lines.find((entry) => entry.key === key)
  if (!line || copy > line.carried || !itemById.has(line.item.id) || line.item.relic || sheet.gear.enchantments.has(key + '-' + copy)
    || !(line.metal || line.item.metal === true && line.item.id !== 'light-armor')
    || sheet.gear.attacks.some((attack) => attack.id === `${key}-${copy}` && attack.notes.some(({ id }) => id === 'weapon-bonus'))) return
  const change = planInventoryChange(hero.choices, sheet, { id: line.item.id, metal: line.metal?.id, removeCopy: copy,
    carried: line.carried - 1, quantity: line.quantity - 1 })
  return change.patch && { line, patch: change.patch }
}

export function corrodeGear(hero: PartyHero, contacts: Contact[], dice: ReturnType<typeof leagueDice>) {
  const rolls: CorrosionRoll[] = []
  let sheet = deriveCharacter(hero.choices)
  for (const { key, copy } of contacts.sort((a, b) => b.copy - a.copy)) {
    const change = corrosionChange(hero, sheet, { key, copy })
    if (!change) continue
    const [[face]] = dice.roll([{ sides: 6, count: 1 }]).groups[0].dice
    const temporary = hero.choices.tracking?.equipmentState?.some(e => e.item === key && e.copy === copy && e.forged)
    if (face === 1) {
      const worn = sheet.gear.wornArmor === change.line && sheet.gear.wornArmorCopy === copy
      hero = { ...hero, choices: { ...hero.choices, ...change.patch, ...(worn && { armor: '' }) } }
      sheet = deriveCharacter(hero.choices)
    }
    rolls.push({ item: change.line.item.id, ...(temporary && { temporary: true }), ...(face === 1 && change.line.metal && { metal: change.line.metal.id }), face, broken: face === 1 })
  }
  return { hero, rolls }
}

export function leagueRustContact(hero: PartyHero): RustContact | undefined {
  if (hero.fallen || hero.choices.tracking?.wildShape) return
  const sheet = deriveCharacter(hero.choices)
  const { wornArmor, wornArmorCopy, equipped } = sheet.gear
  const contacts = wornArmor ? [{ line: wornArmor, copy: wornArmorCopy }, ...equipped] : equipped
  for (const { line, copy } of contacts) {
    const contact = { key: line.key, copy, item: line.item.id }
    if (corrosionChange(hero, sheet, contact)) return contact
  }
}

export function applyLeagueRustTouch(hero: PartyHero, contact: RustContact, dice: ReturnType<typeof leagueDice>) {
  const exposed = leagueRustContact(hero)
  return exposed?.key === contact.key && exposed.copy === contact.copy && exposed.item === contact.item
    ? corrodeGear(hero, [contact], dice) : { hero, rolls: [] }
}

export function corrodeLeagueWeapon(hero: PartyHero, attack: string, dice: ReturnType<typeof leagueDice>) {
  const { equipped } = deriveCharacter(hero.choices).gear
  const item = equipped.find(({ line, copy }) => attack === `${line.key}-${copy}`)
  return corrodeGear(hero, item ? [{ key: item.line.key, copy: item.copy }] : [], dice)
}

export function corrodeLeagueDefense(hero: PartyHero, receipt: GmResolutionReceipt, dice: ReturnType<typeof leagueDice>) {
  const sheet = deriveCharacter(hero.choices)
  const { gear } = sheet
  const guarded = receipt.defense === 'guard' && receipt.confirmedOutcome !== 'fail'
  const contacts: Contact[] = []
  if (guarded) {
    const guards = new Set(gear.attacks.filter(({ properties }) => properties.some(({ id, active }) => id === 'defense' && active)).map(({ id }) => id))
    for (const { line, copy } of gear.equipped) {
      if (guards.has(`${line.key}-${copy}`)) contacts.push({ key: line.key, copy })
    }
  }
  const shieldmaster = guarded && receipt.reduction > 0 && sheet.countPerk('shieldmaster') > 0 ? shieldmasterDefenseBonus(receipt.modifier) : 0
  const armorTouched = receipt.confirmedDamage > 0 || receipt.damage === undefined && (receipt.confirmedOutcome === 'fail'
    || guarded && (receipt.rawDamage ?? 0) > receipt.reduction + shieldmaster)
  if (gear.wornArmor && armorTouched) {
    contacts.push({ key: gear.wornArmor.key, copy: gear.wornArmorCopy })
  }
  return corrodeGear(hero, contacts, dice)
}
