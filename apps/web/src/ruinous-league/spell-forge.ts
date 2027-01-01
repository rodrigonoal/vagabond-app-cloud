import { equipment } from '@vagabond/rulebook/gear'
import { canBackUpCharacter } from '@vagabond/domain/backup'
import { deriveCharacter } from '@vagabond/domain/character'
import { coin } from '@vagabond/domain/choices'
import { isValuedSupply, outsideInventory, rangeLimits } from '@vagabond/domain/gear'
import { equipInHand, handChoices, handLoadout } from '@vagabond/domain/gear-actions'
import { gmActionCellDistance } from '@vagabond/domain/gm-action-range'
import { gmFootprintCells, type GmPoint } from '@vagabond/domain/gm-grid'
import { gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { gmLimits, nextGmId, type GmEncounter, type GmToken } from '@vagabond/domain/gm-table'
import { updateEquipmentState } from '@vagabond/domain/relic-equipment'
import { planInventoryChange, planInventoryReceipt } from '@vagabond/domain/sheet-inventory'
import type { ForgeDuration } from '@vagabond/domain/sheet-tracking'
import type { LeagueBattle } from './combat-round'
import { leagueCombatTerrain } from './enemy-antimagic'
import type { CastRequest } from './hero-spell'
import type { PartyHero } from './party-save'
import { isAreaDelivery, leagueSpellArea, type CastGeometry } from './spell-area'
import { earthPoint } from './spell-earth'
import type { GearResult } from './spell-items'
import { leagueRestorationCandidates } from './spell-restoration'

// Forge materializes one priced solid object, never livestock, liquids or abstract supplies.
const excluded = new Set(['hen', 'rooster', 'duck', 'rat', 'rat-bag', 'oil-flask', 'enchanted-ink',
  'writing-ink', 'cooking-oil', 'gallon-of-paint', 'pot-of-paint', 'ingredients'])
export const forgeStock = equipment.filter(i => !i.relic && i.slots !== null && i.slots <= 2 && i.price != null
  && i.price <= 90 * coin.gold && !outsideInventory(i) && !isValuedSupply(i.id) && !excluded.has(i.id)
  && (i.category !== 'Bebidas' || ['large-barrel', 'small-barrel', 'brewing-tools'].includes(i.id)))
  .map(item => ({ item, steps: item.price! <= 2 * coin.gold ? 0 : Math.ceil(item.price! / (5 * coin.gold)) }))
const stock = new Map(forgeStock.map(row => [row.item.id, row]))
const same = (a: GmPoint, b: GmPoint) => a.x === b.x && a.y === b.y

export function forgeSpaces(board: GmEncounter, hero: number, draft: CastGeometry): GmPoint[] {
  const caster = board.tokens.find(t => t.heroId === hero)
  if (!caster || board.tokens.length >= gmLimits.tokens) return []
  const origins = gmFootprintCells(caster)
  const visible = gmSquareVisibility(leagueCombatTerrain(board))
  const cells = isAreaDelivery(draft.delivery) ? leagueSpellArea(board, hero, draft)?.cells ?? []
    : Array.from({ length: board.rows * board.columns }, (_, i) => ({ x: i % board.columns, y: Math.floor(i / board.columns) }))
  const blocked = new Set(board.tokens.filter(t => t.publication?.visible !== false &&
    (t.heroId || t.enemyId || t.forged || t.door || t.doorway || t.terrain || t.scenery || t.symbol === 'wall'))
    .flatMap(t => gmFootprintCells(t).map(p => p.x + board.columns * p.y)))
  return cells.filter(p => !blocked.has(p.x + board.columns * p.y) && !board.relief?.some(c => !c.walkable && same(c, p))
    && (draft.delivery !== 'touch' || gmActionCellDistance(origins, p) <= rangeLimits.close) && origins.some(c => visible(c, p)))
}

export function forgeToken(board: GmEncounter, id: string, duration: ForgeDuration, p: GmPoint) {
  const name = stock.get(id)?.item.name
  if (!name || board.tokens.length >= gmLimits.tokens) return
  const token: GmToken = { x: p.x, y: p.y, id: nextGmId(board.tokens), kind: 'object', symbol: 'sword', color: 'steel',
    name, forged: { item: id, caster: duration.caster, round: duration.round } }
  return { ...board, tokens: [...board.tokens, token] }
}

function receive(owner: PartyHero, id: string, duration: ForgeDuration, equip: boolean) {
  const row = stock.get(id)
  if (!row || owner.fallen) return
  const { item } = row
  let choices = owner.choices
  const receipt = planInventoryReceipt(choices, deriveCharacter(choices), { id, quantity: 1 })
  if (!receipt.patch) return
  choices = { ...choices, ...receipt.patch }
  const { gear } = deriveCharacter(choices)
  const line = gear.lines.find(l => l.key === id)
  if (!line?.carried || line.carried !== line.quantity) return
  const copy = line.carried
  if (equip) {
    if (choices.tracking?.wildShape || gear.flyingHarpy) return
    if (item.armor || item.clothing) {
      if (item.armor ? gear.wornArmor : gear.wornClothing || copy > 1) return
      choices = item.armor ? { ...choices, armor: id } : { ...choices, clothing: id }
    } else {
      const hands = handLoadout(choices, gear)
      if (hands.left && hands.right) return
      const hand = hands.right ? 'left' : 'right'
      const option = handChoices(gear, hands, hand, id).find(o => o.kind === 'weapon' ? o.copy === copy : copy === 1)
      if (!option) return
      choices = { ...choices, ...equipInHand(hands, hand, option) }
    }
  }
  choices = { ...choices, tracking: updateEquipmentState(choices.tracking, { item: id, copy }, {
    forged: { caster: duration.caster, round: duration.round }, ...(equip && item.armor && { worn: true }) }) }
  const sheet = deriveCharacter(choices)
  if (!canBackUpCharacter(sheet, choices)) return
  return { owner: { ...owner, choices }, copy }
}

export function planForge(board: GmEncounter, caster: PartyHero, party: readonly PartyHero[], request: CastRequest,
  selected: NonNullable<CastRequest['gear']>) {
  const { items, floor } = selected
  const id = items[0]
  const row = stock.get(id)
  if (!row || selected.powers !== undefined || row.steps !== (request.effectSteps ?? 0)) return
  const duration = { caster: caster.id, ...(!request.focus && { round: board.time.round }) }
  const receipt: GearResult = { owner: selected.owner, spell: 'forge', items: [id], copies: [0], metals: [''], floor }
  if (floor !== undefined) {
    if (selected.owner !== caster.id || !earthPoint(floor, board) || !forgeSpaces(board, caster.id, request).some(p => same(p, floor))) return
    const encounter = forgeToken(board, id, duration, floor)
    return encounter && { encounter, owner: caster, receipt }
  }
  const owner = selected.owner === caster.id ? caster : party.find(h => h.id === selected.owner)
  if (!owner || !leagueRestorationCandidates(board, caster, request, party)?.some(c => c.id === selected.owner)) return
  const result = receive(owner, id, duration, true)
  return result && { encounter: board, owner: result.owner, receipt: { ...receipt, copies: [result.copy] } }
}

export function collectForge(state: LeagueBattle, member: PartyHero, token: number) {
  const board = state.encounter
  const floor = board.tokens.find(t => t.id === token)
  const actor = board.tokens.find(t => t.heroId === member.id)
  if (!floor?.forged || floor.publication?.visible === false || !actor || !gmFootprintCells(actor).some(p => same(p, floor))) return
  const result = receive(member, floor.forged.item, floor.forged, false)
  if (!result) return
  return { ...state, heroes: state.heroes.map(h => h === member ? result.owner : h),
    encounter: { ...board, tokens: board.tokens.filter(t => t !== floor) } }
}

// Copy indices follow the sheet's normal remapping on loss or use. Remove
// in reverse order so a temporary duplicate never takes the original with it.
export function syncForgedGear(state: LeagueBattle): LeagueBattle {
  const { encounter } = state
  const combat = state.phase === 'heroes' || state.phase === 'enemies'
  const held = new Set<number>()
  const keep = ({ caster, round }: ForgeDuration, item: string) => {
    if (!combat || !stock.has(item) || !state.heroes.some(h => h.id === caster)) return false
    if (round !== undefined) return round === encounter.time.round
    if (held.has(caster) || !state.focus?.[caster]?.some(e => e.spell === 'forge')) return false
    held.add(caster)
    return true
  }
  const tokens = encounter.tokens.filter(t => !t.forged || keep(t.forged, t.forged.item))
  let changed = tokens.length !== encounter.tokens.length
  const heroes = state.heroes.map(h => {
    const rows = h.choices.tracking?.equipmentState?.filter(e => e.forged && !keep(e.forged, e.item))
    if (!rows?.length) return h
    let choices = h.choices
    for (const { item, copy } of rows.sort((a, b) => b.copy - a.copy)) {
      const sheet = deriveCharacter(choices)
      const line = sheet.gear.lines.find(l => l.key === item)
      if (!line) continue
      const change = planInventoryChange(choices, sheet, { id: item, quantity: line.quantity - 1, carried: line.carried - 1, removeCopy: copy })
      if (!change.patch) continue
      const worn = sheet.gear.wornArmor === line && sheet.gear.wornArmorCopy === copy
      choices = { ...choices, ...change.patch, ...(worn && { armor: '' }) }
    }
    changed = true
    return { ...h, choices }
  })
  let focus = state.focus
  for (const [caster, entries] of Object.entries(state.focus ?? {})) {
    if (held.has(Number(caster)) || !entries.some(e => e.spell === 'forge')) continue
    changed = true
    const rest = entries.filter(e => e.spell !== 'forge')
    focus = { ...focus, [caster]: rest }
    if (!rest.length) delete focus[Number(caster)]
    if (!Object.keys(focus).length) focus = undefined
  }
  return changed ? { ...state, heroes, focus, encounter: tokens.length === encounter.tokens.length ? encounter : { ...encounter, tokens } } : state
}
