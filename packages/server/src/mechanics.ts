import { deriveCharacter } from '@vagabond/domain/character'
import { validateBackupChoices } from '@vagabond/domain/backup'
import { advanceCost, isLevelChoices, supportedLevel } from '@vagabond/domain/progress'
import { currentResources, modifierTotal } from '@vagabond/domain/sheet-tracking'
import { trackedStatistics } from '@vagabond/domain/tracked-statistics'
import { deliveryIds, estimateSpell } from '@vagabond/domain/spell-calculator'
import type { DeliveryId, SpellEstimate } from '@vagabond/domain/spell-calculator'
import { ApiError, exactObject, integer, json, methodNotAllowed, readJson } from './http'

const outcomes = (sheet: ReturnType<typeof deriveCharacter>, state: ReturnType<typeof decisions>) => ({
  ready: sheet.ready, issues: sheet.issues, level: sheet.level,
  hp: sheet.hp, mana: sheet.mana, luck: sheet.luck, castMax: sheet.castMax, saves: sheet.saves,
  stats: sheet.stats, skills: sheet.skillList, speed: sheet.speed, travel: sheet.travel,
  equipped: sheet.gear.lines, occupied: sheet.gear.occupied, capacity: sheet.gear.capacity, armor: trackedStatistics(sheet, state.tracking).armor,
})

function decisions(value: unknown) {
  const state = validateBackupChoices(value)
  if (!state) throw new ApiError('INVALID_DATA', 'Invalid character choices.')
  return state
}

export async function characters(request: Request, action: string) {
  if (!['validate', 'derive', 'preview', 'progression-options'].includes(action)) throw new ApiError('NOT_FOUND', 'Calculation not found.')
  if (request.method !== 'POST') return methodNotAllowed(['POST'])
  const input = exactObject(await readJson(request), action === 'preview' ? ['estado', 'choices'] : ['estado'])
  const state = decisions(input.estado)
  if (action === 'preview' && !isLevelChoices(input.choices)) throw new ApiError('INVALID_DATA', 'Invalid progression choices.')
  const character = deriveCharacter(state, action === 'preview' && isLevelChoices(input.choices) ? input.choices : undefined)
  if (action === 'validate') return json({ ready: character.ready, issues: character.issues })
  if (action === 'progression-options') {
    const nextLevel = character.level + 1
    if (nextLevel > supportedLevel) return json({ nextLevel: null, cost: null, options: null })
    const preview = deriveCharacter(state, {})
    return json({
      nextLevel, cost: state.progress ? advanceCost(state.progress, nextLevel) : null,
      options: { spells: preview.spellSlots, perks: preview.perkSlots, formulas: preview.formulaOptions ?? [],
        issues: preview.issues.filter(({ area }) => area === 'progressao') },
    })
  }
  return json({ ...outcomes(character, state), resources: currentResources(character, state.tracking) })
}

const numeric = ['deliverySteps', 'lineWidthSteps', 'lineHeightSteps', 'imbueTargets', 'damageSteps', 'effectSteps', 'pushDistanceSteps',
  'hpPayment', 'prepHpPayment', 'wardReaction'] as const
const toggles = ['elvenDiscount', 'snareroot', 'arcaneSurge', 'quickening'] as const

export async function estimateMagic(request: Request) {
  if (request.method !== 'POST') return methodNotAllowed(['POST'])
  const input = exactObject(await readJson(request), ['estado', 'spell'])
  const payload = exactObject(input.spell, ['spellId', 'delivery', 'mode', 'enchantedItems', ...numeric, ...toggles])
  const { spellId, delivery, mode, enchantedItems } = payload
  if (typeof spellId !== 'string' || !/^[\w-]{1,120}$/.test(spellId) || !deliveryIds.includes(delivery as DeliveryId)
    || (mode !== 'effect' && mode !== 'damage' && mode !== 'both')) throw new ApiError('INVALID_DATA', 'Invalid spell or delivery.')
  for (const field of numeric) if (payload[field] !== undefined) integer(payload[field], 0, 1000, field)
  for (const field of toggles) {
    if (payload[field] !== undefined && typeof payload[field] !== 'boolean') throw new ApiError('INVALID_DATA', 'Invalid spell option.')
  }
  if (enchantedItems !== undefined) {
    if (!Array.isArray(enchantedItems) || enchantedItems.length !== 3) throw new ApiError('INVALID_DATA', 'Invalid enchanted item counts.')
    for (const count of enchantedItems) integer(count, 0, 1000, 'enchanted item count')
  }
  const state = decisions(input.estado)
  const sheet = deriveCharacter(state)
  const resources = currentResources(sheet, state.tracking)
  const result = estimateSpell(sheet, payload as SpellEstimate, {
    currentHp: resources.hp, currentMana: resources.mana, maximumMana: resources.maxMana,
    castMaxModifier: modifierTotal(state.tracking, 'cast-max'),
    conditionIds: state.tracking?.conditions?.map(({ id }) => id),
  })
  return json(result)
}
