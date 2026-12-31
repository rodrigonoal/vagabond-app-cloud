import { rulebookVersion } from '@vagabond/rulebook/version'
import { deriveCharacter } from './character'
import type { Character } from './character'
import { ancestryTrainingSkills, perkById, spellById } from './abilities'
import { coin, elements, initialDecisions, skillIds, statIds } from './choices'
import type { Decisions } from './choices'
import { itemById, itemKey, metalById } from './gear'
import { decodeDraftChoices, materializeAlpha4Perks, removeRetiredHomebrew } from './decisions-codec'
import { matchesLegacyInventory, migrateBackupV1 } from './legacy-backup'
import { concentrationEntry } from './concentration'

export const schemaVersion = 2
export const rulesetVersion = rulebookVersion.rulesetVersion
export const alpha5RulesetVersion = 'Vagabond Core Rulebook v3 Alpha 5'
export const legacyRulesetVersion = 'Vagabond Core Rulebook v3 Alpha 4'
export const maxBackupBytes = 1024 * 1024
export class BackupSizeError extends Error {}

export type BackupFailure = 'size' | 'json' | 'format' | 'version' | 'data' | 'choices'
export type RetiredChoice = { id: string; slot: string; kind: 'spell' | 'perk' | 'variant' | 'fightingStyle'; level: number }
export type ImportedCharacter = { state: Decisions; character: Character; legacy: boolean; retiredHomebrew?: true; retiredChoices?: RetiredChoice[] }
type BackupResult = { backup: ImportedCharacter } | { error: BackupFailure }
const optionalFields = ['heldFocus', 'focusHand', 'heldInstrument', 'instrumentHand', 'heldLights', 'ritualDagger', 'tracking', 'progress', 'classTrainings', 'jesterPath', 'ancestryCastSkill']

const backupObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

function isBoundedJson(value: unknown, depth = 0): boolean {
  if (depth > 20) return false
  if (Array.isArray(value)) return value.length <= 2048 && value.every((item) => isBoundedJson(item, depth + 1))
  if (backupObject(value)) {
    const keys = Object.keys(value)
    return keys.length <= 2048 && keys.every((key) => key.length <= 150
      && key !== '__proto__' && key !== 'constructor' && key !== 'prototype'
      && isBoundedJson(value[key], depth + 1))
  }
  return typeof value !== 'number' || Number.isFinite(value)
}

function sameJson(left: unknown, right: unknown): boolean {
  if (left === right) return true
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((item, index) => sameJson(item, right[index]))
  }
  if (backupObject(left) && backupObject(right)) {
    const keys = Object.keys(left)
    return keys.length === Object.keys(right).filter((key) => right[key] !== undefined).length
      && keys.every((key) => Object.hasOwn(right, key) && sameJson(left[key], right[key]))
  }
  return false
}

export function validateBackupChoices(raw: unknown) {
  if (!backupObject(raw) || !isBoundedJson(raw) || Object.keys(initialDecisions).some((key) => key !== 'gender' && !Object.hasOwn(raw, key))) return
  const state = decodeDraftChoices(raw, 2)
  if (!state || !Object.keys(raw).every((key) => key === 'appearance' || (Object.hasOwn(initialDecisions, key) || optionalFields.includes(key))
    && sameJson(raw[key], state[key as keyof Decisions]))) return
  if ((state.progress?.advances?.length ?? 0) > 100) return
  return state
}

export function canBackUpCharacter(character: Character, state: Decisions) {
  return character.ready || Boolean(state.tracking && character.issues.length === 1
    && character.issues[0].area === 'equipamento' && character.issues[0].field === 'capacity'
    && character.gear.occupied !== null && character.gear.capacity !== null
    && character.gear.occupied - (state.tracking.fatigue ?? 0) <= character.gear.capacity)
}

function hasUsableCatalogIds(state: Decisions, character: Character) {
  const { ancestry, ancestryTraining, elfSkill, ancestryCastSkill, potential, resistance, tracking } = state
  const inventory = tracking?.inventory ?? []
  const lines = new Map(character.gear.lines.map((line) => [line.key, line]))
  const validItems = inventory.every((adjustment) => {
    const item = itemById.get(adjustment.id)
    if (!item || item.service || (adjustment.metal && (!item.metal || !metalById.has(adjustment.metal)))) return false
    const starting = lines.get(itemKey(adjustment))?.startingQuantity ?? 0
    const quantity = starting + adjustment.quantity
    if (!Number.isSafeInteger(quantity) || quantity < 0) return false
    const value = Math.min(Number.MAX_SAFE_INTEGER, quantity * (adjustment.materialValue ?? coin.gold))
    return (adjustment.materialSpent ?? 0) <= value
  })
  // Old airborne saves can still list equipment in their hand slots. Check
  // ownership and the actual assignments as they will resolve on landing.
  if (character.gear.flyingHarpy && (state.weapons.length || state.heldLights || state.heldInstrument || state.heldFocus)) {
    const landed = deriveCharacter({ ...state, tracking: { ...tracking,
      concentration: tracking?.concentration?.filter(id => id !== 'ability-harpy-flight'),
      equipmentState: tracking?.equipmentState?.map(row => row.flight ? { ...row, flight: undefined } : row),
    } })
    if (landed.issues.some(issue => issue.area === 'equipamento' && issue.severity === 'error')) return false
    character = landed
  }
  const explicitHands = [...state.weapons.map(({ hand }) => hand), state.focusHand, state.instrumentHand, ...Object.keys(state.heldLights ?? {})].filter(Boolean)
  return validItems && new Set(inventory.map(itemKey)).size === inventory.length
    && (tracking?.boundRelics?.length ?? 0) === character.gear.boundRelics.length
    && (!state.focusHand || state.heldFocus)
    && (!state.instrumentHand || state.heldInstrument)
    && character.gear.heldLights.length === Object.keys(state.heldLights ?? {}).length
    && new Set(explicitHands).size === explicitHands.length
    && (!potential || ancestry === 'human' && statIds.includes(potential))
    && (!resistance || ancestry === 'draken' && Object.hasOwn(elements, resistance))
    && (!ancestryTraining || ancestryTrainingSkills(character.ancestry).includes(ancestryTraining))
    && (!ancestryCastSkill || character.ancestry?.innateCasting?.chooseSkill && skillIds.includes(ancestryCastSkill))
    && (!elfSkill || ancestry === 'elf' && skillIds.includes(elfSkill))
    && Object.keys(state.base).every((id) => statIds.some((stat) => stat === id))
    && Object.values(state.trainings).every((skill) => skill && skillIds.includes(skill))
    && Object.values(state.perks).every((perk) => perkById.has(perk.id) && (!perk.skill || skillIds.includes(perk.skill))
      && Object.keys(perk).every((key) => key === 'id' || key === 'variant' || key === 'skill'))
    && Object.values(state.spells).every((id) => spellById.has(id))
    && Object.entries(state.stored).every(([key, value]) => Number.isSafeInteger(value) && value >= 0
      && lines.has(key) && value <= lines.get(key)!.quantity)
    && (tracking?.concentration ?? []).every((id) => concentrationEntry(id) !== undefined)
    && (tracking?.hex?.effects ?? []).every(({ spellId }) => spellById.has(spellId))
    && [...tracking?.temporarySpells ?? [],
      ...tracking?.preparations?.map(({ spell }) => spell) ?? []].every((id) => spellById.has(id))
    && character.ancestry && character.heroClass
}

// Compare the two copies before discarding the old IDs. Temporary effects and
// study history never grant a new permanent choice.
function retiredChoices(before: Decisions, after: Decisions) {
  const removed: RetiredChoice[] = []
  function compare(slot: string, level: number, old: Decisions['perks'][string] | undefined,
    current: Decisions['perks'][string] | undefined, kind: 'perk' | 'fightingStyle' = 'perk') {
    if (old && !current) removed.push({ slot, level, kind, id: old.id })
    else if (old?.variant && !current?.variant) removed.push({ slot, level, kind: 'variant', id: old.variant })
  }
  for (const [slot, id] of Object.entries(before.spells)) {
    if (!after.spells[slot]) removed.push({ slot, level: 1, kind: 'spell', id })
  }
  for (const [slot, value] of Object.entries(before.perks)) compare(slot, 1, value, after.perks[slot])
  before.progress?.advances?.forEach(({ choices }, index) => {
    const current = after.progress?.advances?.[index].choices
    const level = index + 2
    if (choices.spell && !current?.spell) removed.push({ slot: 'spell', level, kind: 'spell', id: choices.spell })
    compare('perk', level, choices.perk, current?.perk)
    compare('fightingStyle', level, choices.fightingStyle, current?.fightingStyle, 'fightingStyle')
  })
  return removed
}

export function readCharacterBackup(text: string): BackupResult {
  if (text.length > maxBackupBytes || new TextEncoder().encode(text).byteLength > maxBackupBytes) return { error: 'size' }
  let raw: unknown
  try { raw = JSON.parse(text.replace(/^\uFEFF/, '')) } catch { return { error: 'json' } }
  if (!backupObject(raw) || typeof raw.rulesetVersion !== 'string') return { error: 'format' }
  if ((raw.rulesetVersion !== rulesetVersion && raw.rulesetVersion !== alpha5RulesetVersion && raw.rulesetVersion !== legacyRulesetVersion) || (raw.schemaVersion !== 1 && raw.schemaVersion !== schemaVersion)) {
    return { error: 'version' }
  }
  if (!isBoundedJson(raw)) return { error: 'data' }
  try {
    const legacy = raw.schemaVersion === 1
    const stored = legacy ? migrateBackupV1(raw) : validateBackupChoices(raw.estado)
    if (!stored) return { error: 'data' }
    const oldRules = raw.rulesetVersion === legacyRulesetVersion
    const migrated = oldRules ? materializeAlpha4Perks(stored) : stored
    const state = removeRetiredHomebrew(migrated)
    const retiredHomebrew = state !== migrated
    const character = deriveCharacter(state)
    if (!hasUsableCatalogIds(state, character) || (raw.rulesetVersion === rulesetVersion && !retiredHomebrew && !canBackUpCharacter(character, state))) return { error: 'choices' }
    if (legacy && (!backupObject(raw.identidade) || raw.identidade.nivel !== character.level
      || !matchesLegacyInventory(raw.inventario, deriveCharacter(state, undefined, true)))) return { error: 'choices' }
    return { backup: { state, character, legacy, ...(retiredHomebrew && { retiredHomebrew: true, retiredChoices: retiredChoices(migrated, state) }) } }
  } catch {
    return { error: 'data' }
  }
}
