import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { gmGridSteps } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmLimits } from '@vagabond/domain/gm-table'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import type { Command } from './engine'
import type { CombatMovement, SwordSorceryUse } from './combat-movement'
import { castPointVisible, castResources, isCastKey, quotedCast, tacticalSpells } from './spell-cast'
import type { CastDraft, CastPlan } from './spell-cast'

export type CombatGlyph = {
  key: string; actor: number; spellId: string; point: GmPoint; round: number; focus: boolean; snareroot?: true
}
export type GlyphPlacement = CombatGlyph & { name: string; mana: number; hp: number; cost: number; hpCost: number; respectsWalls?: true }
export type GlyphPrepare = { type: 'glyphPrepare'; glyph: GlyphPlacement; expired?: string[]; swordSorcery?: SwordSorceryUse }

const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max

export function isGlyphPlacement(value: unknown): value is GlyphPlacement {
  if (!value || typeof value !== 'object') return false
  const glyph = value as Partial<GlyphPlacement>
  return isCastKey(glyph.key) && integer(glyph.actor, 1, gmLimits.heroes) && typeof glyph.spellId === 'string'
    && tacticalSpells.has(glyph.spellId) && !!glyph.point && integer(glyph.point.x, 0, gmLimits.maxGrid - 1)
    && integer(glyph.point.y, 0, gmLimits.maxGrid - 1) && integer(glyph.round, 1, gmLimits.number)
    && typeof glyph.name === 'string' && glyph.name.trim().length > 0 && glyph.name.length <= gmLimits.name
    && typeof glyph.focus === 'boolean' && (glyph.snareroot === undefined || glyph.snareroot === true && !glyph.focus && glyph.spellId === 'sprout')
    && (glyph.respectsWalls === undefined || glyph.respectsWalls === true)
    && integer(glyph.mana, 0, gmLimits.number) && integer(glyph.hp, 1, gmLimits.number)
    && integer(glyph.cost, 0, 2) && integer(glyph.hpCost, 0, 2) && glyph.cost <= glyph.mana && glyph.hpCost < glyph.hp
    && (glyph.snareroot ? glyph.cost + glyph.hpCost === 0 : glyph.cost + glyph.hpCost >= 1 && glyph.cost + glyph.hpCost <= 2)
}

export const glyphLasts = (glyph: CombatGlyph, round: number) => glyph.round === round || glyph.focus || !!glyph.snareroot

export function glyphActive(glyph: CombatGlyph, round: number, hp: number | null, focus?: string) {
  return (hp ?? 0) > 0 && (glyph.focus ? focus === glyph.key : glyphLasts(glyph, round))
}

export function glyphSiteAllowed(board: GmEncounter, point: GmPoint, glyphs: readonly CombatGlyph[]) {
  return board.grid?.mode !== 'hex' && integer(point.x, 0, board.columns - 1) && integer(point.y, 0, board.rows - 1)
    && !glyphs.some(glyph => gmGridSteps(point, glyph.point, false) <= 1)
}

export function prepareGlyph(board: GmEncounter, choices: Decisions, draft: CastDraft, key: string, active: readonly CombatGlyph[], motion?: CombatMovement) {
  const sheet = deriveCharacter(choices)
  const resources = castResources(sheet, choices)
  const quote = quotedCast(sheet, draft, resources)
  const payment = quote?.prep
  const { currentHp: hp, currentMana: mana } = resources
  if (draft.delivery !== 'glyph' || draft.glyph || !draft.point || !glyphSiteAllowed(board, draft.point, active)
    || !castPointVisible(board, draft.actor, draft.point, motion) || !quote?.handsReady || !payment || quote.prohibitingConditions.length
    || hp == null || hp <= 0 || payment.exceedsLimit || payment.exceedsPool || payment.missingMana || payment.hp >= hp
    || draft.focus && resources.conditionIds?.includes('dazed') || draft.snareroot && (draft.focus
      || active.some(glyph => glyph.snareroot && glyph.actor === draft.actor))) return
  const glyph: GlyphPlacement = { key, actor: draft.actor, spellId: draft.spellId, round: board.time.round,
    point: draft.point, name: choices.name, hp, mana: mana ?? 0, cost: payment.mana, hpCost: payment.hp,
    focus: draft.focus, respectsWalls: true, ...(draft.snareroot && { snareroot: true }) }
  if (isGlyphPlacement(glyph)) return glyph
}

export function payGlyph(choices: Decisions, glyph: GlyphPlacement) {
  const { hp, mana } = currentResources(deriveCharacter(choices), choices.tracking)
  if (hp !== glyph.hp || (mana ?? 0) !== glyph.mana) return
  return { ...choices, tracking: { ...choices.tracking,
    ...(mana !== null && { mana: mana - glyph.cost }),
    ...(glyph.hpCost > 0 && { hp: hp - glyph.hpCost, castingHpSpent: (choices.tracking?.castingHpSpent ?? 0) + glyph.hpCost }),
    ...(glyph.focus && { concentration: [glyph.spellId], soloFocusKey: glyph.key }),
  } }
}

export function releaseGlyph(choices: Decisions, glyph: CombatGlyph) {
  const tracking = choices.tracking
  return glyph.focus && tracking?.soloFocusKey === glyph.key
    ? { ...choices, tracking: { ...tracking, concentration: [], soloFocusKey: undefined } } : choices
}

export function endedGlyphFocus(commands: readonly Command[], active: readonly CombatGlyph[]) {
  const activeKeys = new Set(active.map(glyph => glyph.key))
  const prepared = new Map<string, CombatGlyph>()
  const ended = new Map<string, CombatGlyph>()
  for (const command of commands) {
    if (command.type === 'glyphPrepare' && command.glyph.focus && !activeKeys.has(command.glyph.key)) {
      prepared.set(command.glyph.key, command.glyph)
    } else if (command.type === 'glyphApply') {
      const glyph = prepared.get(command.key)
      if (glyph) ended.set(command.key, glyph)
    }
  }
  return ended
}

export function glyphMatchesCast(glyph: CombatGlyph, cast: CastPlan) {
  return cast.glyph === glyph.key && cast.delivery === 'glyph' && cast.actor === glyph.actor && cast.spellId === glyph.spellId
    && cast.point?.x === glyph.point.x && cast.point?.y === glyph.point.y
}
