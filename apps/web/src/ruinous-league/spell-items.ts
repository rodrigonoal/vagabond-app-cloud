import { animateObjects } from './spell-animate'
import { planForge } from './spell-forge'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { canBackUpCharacter } from '@vagabond/domain/backup'
import { deriveCharacter } from '@vagabond/domain/character'
import { coin } from '@vagabond/domain/choices'
import { isValuedSupply, itemById, metalById, outsideInventory } from '@vagabond/domain/gear'
import type { RelicPowerValue } from '@vagabond/rulebook/relic-powers'
import { endLocalSpell } from '@vagabond/domain/sheet-tracking'
import type { LeagueBattle } from './combat-round'
import { enchantManaRequired, enchantOptions, updateEquipmentState } from '@vagabond/domain/relic-equipment'
import { planInventoryChange, planInventoryReceipt } from '@vagabond/domain/sheet-inventory'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { leagueHeroInAntimagic } from './enemy-antimagic'
import type { PartyHero } from './party-save'
import { leagueRestorationCandidates } from './spell-restoration'
import type { CastRequest } from './hero-spell'

export type ItemSpell = 'animate' | 'forge' | 'enchant' | 'junk' | 'mend' | 'disintegrate'
export type GearResult = { spell: ItemSpell; animated?: number[]; floor?: GmPoint; items: string[]; copies: number[]; metals: string[]; owner: number; powers?: RelicPowerValue[]; silver?: number }
export const gearSpell = (spell: string, mode?: unknown): ItemSpell | undefined =>
  spell === 'animate' || spell === 'forge' || spell === 'enchant' || spell === 'mend' || spell === 'junk' || spell === 'disintegrate' && mode === 'effect' ? spell : undefined

// Only powers with a League resolution. The common sheet determines
// prices, rank, compatible gear and how existing ranks combine.
const activePowers = new Set(['armor-bonus', 'weapon-bonus', 'trinket-bonus', 'protection-bonus',
  'swiftness', 'nightvision', 'piercing', 'ace-keen'])

export function leaguePowers(owner: PartyHero, option: ReturnType<typeof itemSpellOptions>[number], mana: number) {
  const { item, key } = option
  if (!item.relic) return []
  const sheet = deriveCharacter(owner.choices)
  const focus = !!item.focus || !!item.weapon && !!sheet.countPerk('gish')
    || !!sheet.gear.castingEquipment?.focusOptions.some(f => f.line.key === key)
  return enchantOptions(item, mana, focus).filter(p => activePowers.has(p.id)
    && !item.relicProperties?.some(known => known.id === p.id && known.value >= p.value))
}

export type EnchantedGear = { owner: number; caster: number; round?: number }

// Inventory operations already track copy renumbering and remove a spell
// when its item leaves the pack. The battle controls its lifetime.
export function syncEnchantedGear(state: LeagueBattle): LeagueBattle {
  if (!state.enchanted?.length) return state
  const combat = state.phase === 'heroes' || state.phase === 'enemies'
  let focus = state.focus
  const enchanted: EnchantedGear[] = []
  const heroes = state.heroes.map(hero => {
    const row = state.enchanted!.find(e => e.owner === hero.id)
    if (!row) return hero
    const effect = hero.choices.tracking?.localSpellEffects?.enchant
    const held = focus?.[row.caster]?.some(e => e.spell === 'enchant' && e.targets.includes(hero.id))
    if (combat && effect && (row.round ? row.round === state.encounter.time.round : held)) {
      enchanted.push(row)
      return hero
    }
    if (!row.round && held && focus) {
      focus = { ...focus, [row.caster]: focus[row.caster].filter(e => e.spell !== 'enchant') }
      if (!focus[row.caster].length) delete focus[row.caster]
      if (!Object.keys(focus).length) focus = undefined
    }
    return effect ? { ...hero, choices: { ...hero.choices, tracking: endLocalSpell(hero.choices.tracking, 'enchant') } } : hero
  })
  return enchanted.length === state.enchanted.length ? state : { ...state, heroes, focus, enchanted: enchanted.length ? enchanted : undefined }
}

export const scrapSilver = (steps: number) => 1 + 5 * steps

export function validPieces(pieces: NonNullable<GmEncounter['tokens'][number]['pieces']>) {
  const item = itemById.get(pieces.item)
  return item && !item.relic && item.slots !== null && !outsideInventory(item) && !isValuedSupply(item.id)
    && (pieces.metal !== undefined ? item.metal && metalById.has(pieces.metal) : item.metal === true && item.id !== 'light-armor')
}

export function itemSpellOptions(board: GmEncounter, owner: PartyHero, spell: ItemSpell) {
  const sheet = deriveCharacter(owner.choices)
  const { tracking, ritualDagger } = owner.choices
  const carried = sheet.gear.lines.flatMap(line => {
    const { item, key } = line
    if (!line.carried || !itemById.has(item.id) || spell !== 'enchant' && (item.relic || item.slots === null) || outsideInventory(item)
      || isValuedSupply(item.id) || spell === 'disintegrate' && (line.metal || item.metal === true)) return []
    // Show one cast's worth of interchangeable copies and every individually tracked one.
    const copies = new Set(Array.from({ length: Math.min(19, line.carried) }, (_, i) => i + 1))
    for (const e of tracking?.equipmentState ?? []) if (e.item === key && e.copy <= line.carried) copies.add(e.copy)
    for (const e of sheet.gear.equipped) if (e.line === line) copies.add(e.copy)
    return [...copies].flatMap(copy => {
      if (sheet.gear.enchantments.has(key + '-' + copy) || spell !== 'enchant' && (ritualDagger?.item === key && ritualDagger.copy === copy
        || sheet.gear.attacks.some(a => a.id === key + '-' + copy && a.notes.some(n => n.id === 'weapon-bonus')))) return []
      const wear = tracking?.equipmentState?.find(e => e.item === key && e.copy === copy)
      if (spell === 'animate' && (wear || tracking?.oilRitual?.item === key && tracking.oilRitual.copy === copy)) return []
      if (spell === 'junk' && wear?.forged) return []
      if (spell === 'mend' && !(wear?.armorWear || wear?.goldDie !== undefined)) return []
      const worn = sheet.gear.wornArmor === line && sheet.gear.wornArmorCopy === copy
      const equipped = worn || wear?.worn || copy === 1 && [sheet.gear.wornBackpack, sheet.gear.wornClothing,
        sheet.gear.heldFocus?.line, sheet.gear.heldInstrument?.line].includes(line) || sheet.gear.equipped.some(e => e.line.key === key && e.copy === copy)
      return [{ id: key + ':' + copy, key, copy, worn, equipped, metal: line.metal, item, slots: spell === 'enchant' ? 0 : item.slots!, pieces: undefined as number | undefined }]
    })
  })
  const actor = board.tokens.find(t => t.heroId === owner.id)
  if (spell === 'mend' && actor) for (const token of board.tokens) {
    if (!token.pieces || token.publication?.visible === false || token.x !== actor.x || token.y !== actor.y) continue
    const item = itemById.get(token.pieces.item)
    if (item && item.slots !== null && validPieces(token.pieces)) carried.push({
      metal: metalById.get(token.pieces.metal ?? ''),
      id: 'pieces:' + token.id, pieces: token.id, item, slots: item.slots, key: '', copy: 0, worn: false, equipped: false,
    })
  }
  return carried
}

// Validate and plan against the exact copy, then apply to the paid hero so
// replacing inventory can never restore the pre-cast HP, Mana or Luck.
export function planGearSpell(board: GmEncounter, caster: PartyHero, party: readonly PartyHero[], request: CastRequest) {
  const spell = gearSpell(request.spell, request.mode)
  const steps = request.effectSteps ?? 0
  const selected = request.gear
  if (!spell || !selected || !Array.isArray(selected.items) || !selected.items.length
    || selected.items.length > (spell === 'junk' || spell === 'animate' ? 1 + steps : 1)
    || new Set(selected.items).size !== selected.items.length || leagueHeroInAntimagic(board, caster.id)
    || leagueHeroInAntimagic(board, selected.owner)) return
  if (spell === 'forge') return planForge(board, caster, party, request, selected)
  if (selected.floor !== undefined) return
  const recipients = leagueRestorationCandidates(board, caster, request, party)
  if (!recipients?.some(h => h.id === selected.owner)
    || request.targets.length && (request.targets.length !== 1 || request.targets[0] !== selected.owner)) return
  const owner = selected.owner === caster.id ? caster : party.find(h => h.id === selected.owner)
  if (!owner || owner.fallen) return
  if (spell !== 'enchant' && selected.powers !== undefined || spell === 'enchant' && owner.choices.tracking?.localSpellEffects?.enchant) return
  const options = itemSpellOptions(board, owner, spell)
  const entries = options.filter(e => selected.items.includes(e.id) && e.slots <= 1 + steps)
  if (entries.length !== selected.items.length) return
  const powers = selected.powers
  if (spell === 'enchant') {
    const options = leaguePowers(owner, entries[0], steps)
    if (entries[0].item.relic ? !Array.isArray(powers) || !powers.length || powers.length > options.length
      || !powers.every(p => p && options.some(v => v.id === p.id && v.value === p.value))
      || new Set(powers.map(p => p.id)).size !== powers.length || enchantManaRequired(powers) > steps
      : !!steps || powers !== undefined) return
  }
  let choices = owner.choices
  let encounter = board
  for (const { key, item, copy, pieces, worn } of entries.sort((a, b) => b.copy - a.copy)) {
    const sheet = deriveCharacter(choices)
    if (spell === 'enchant') {
      choices = { ...choices, tracking: { ...choices.tracking, localSpellEffects: { ...choices.tracking?.localSpellEffects,
        enchant: { target: { item: key, copy }, ...(owner.id !== caster.id && { viaItem: true as const }),
          ...(powers && { relicPowers: powers, relicMana: steps }) } } } }
    } else if (pieces !== undefined) {
      const token = encounter.tokens.find(t => t.id === pieces)
      if (!token?.pieces) return
      const receipt = planInventoryReceipt(choices, sheet, { id: item.id, metal: token.pieces.metal, quantity: 1 })
      if (!receipt.patch) return
      choices = { ...choices, ...receipt.patch }
      encounter = { ...encounter, tokens: encounter.tokens.filter(t => t.id !== pieces) }
    } else if (spell === 'mend') {
      choices = { ...choices, tracking: updateEquipmentState(choices.tracking, { item: key, copy }, { armorWear: undefined, goldDie: undefined }) }
    } else {
      const line = sheet.gear.lines.find(e => e.key === key)
      if (!line) return
      const change = planInventoryChange(choices, sheet, { id: item.id, metal: line.metal?.id, removeCopy: copy,
        quantity: line.quantity - 1, carried: line.carried - 1 })
      if (!change.patch) return
      choices = { ...choices, ...change.patch, ...(worn && { armor: '' }) }
    }
  }
  const silver = spell === 'junk' ? scrapSilver(steps) : undefined
  if (silver) {
    const result = planInventoryReceipt(choices, deriveCharacter(choices), { id: 'materials', quantity: 1, materialValue: coin.silver * silver })
    if (!result.patch) return
    choices = { ...choices, ...result.patch }
  }
  if (!canBackUpCharacter(deriveCharacter(choices), choices)) return
  const receipt: GearResult = { spell, owner: owner.id, items: entries.map(e => e.item.id),
    copies: entries.map(e => e.copy), metals: entries.map(e => e.metal?.id ?? ''), powers, silver }
  if (spell === 'animate') {
    const plan = animateObjects(encounter, caster, request, receipt)
    if (!plan) return
    encounter = plan.encounter
    receipt.animated = plan.ids
  }
  return { encounter, owner: { ...owner, choices }, receipt }
}
