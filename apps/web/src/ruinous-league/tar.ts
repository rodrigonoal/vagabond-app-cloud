import { deriveCharacter } from '@vagabond/domain/character'
import { skills, type Skill } from '@vagabond/domain/choices'
import { gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import { gmRecipientImmune } from '@vagabond/domain/gm-resolution'
import { gmLimits, linkedToken, nextGmId, patchGmEnemy, type GmEncounter, type GmEnemy } from '@vagabond/domain/gm-table'
import { gmFinishEffect } from '@vagabond/domain/gm-tactical-events'
import { currentResources, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { planStudy } from '@vagabond/domain/sheet-study'
import type { QuickDiceResult } from '@vagabond/domain/quick-roll'
import { awardCritical, checkAccomplishment, rollCombatCheck, type CombatRollChoice } from './combat-dice'
import type { LeagueBattle } from './combat-round'
import { targetTotal } from './displacement'

export type TarContest = { kind: 'tar'; hero: number; enemy: number; check?: QuickDiceResult }
export type TarCommand = { kind: 'tar-roll'; choice: CombatRollChoice } | { kind: 'tar-accept'; takeLuck?: true } | { kind: 'tar-release' }

const binding = (enemy: GmEnemy) => enemy.effects?.find(e => e.condition === 'restrained' && e.name.startsWith('tar:'))

export function underwater(board: GmEncounter, enemy: number) {
  const token = linkedToken(board, { type: 'creature', id: enemy })
  return token?.movementMode === 'swim' && board.tokens.some(t => t.terrain === 'water' && gmFootprintsOverlap(t, token))
}

export function landTar(board: GmEncounter, enemy: GmEnemy, hero: number, skill: Skill): GmEnemy {
  const effects = enemy.effects ?? []
  if (!enemy.hp || binding(enemy) || effects.length >= gmLimits.counters || underwater(board, enemy.id)
    || gmRecipientImmune({ type: 'creature', id: enemy.id, name: enemy.name, participant: enemy }, 'restrained')) return enemy
  const endsCondition = !enemy.conditions.includes('restrained') || effects.some(e => e.condition === 'restrained' && e.endsCondition)
  return { ...enemy, conditions: [...new Set([...enemy.conditions, 'restrained' as const])],
    effects: [...effects, { name: 'tar:' + hero + ':' + skill, id: nextGmId(effects), timing: 'manual', condition: 'restrained', endsCondition }] }
}

export function removeTar(board: GmEncounter, id: number) {
  return patchGmEnemy(board, id, enemy => {
    const tar = binding(enemy)
    return tar ? gmFinishEffect(enemy, tar, undefined, true) : enemy
  })
}

export function tarContest(state: LeagueBattle, id: number) {
  const enemy = state.encounter.enemies.find(e => e.id === id && e.hp)
  const tar = enemy && binding(enemy)
  if (!tar || !enemy) return
  const [, owner, skill] = tar.name.split(':')
  if (skill !== 'craft' && skill !== 'finesse' && skill !== 'melee') return
  const hero = state.heroes.find(h => h.id === Number(owner) && !h.fallen)
  if (!hero) return
  const sheet = deriveCharacter(hero.choices)
  const difficulty = sheet.skillList.find(s => s.id === skill)?.difficulty
  if (difficulty == null) return
  const { active } = sheetConditionEffects(sheet, hero.choices.tracking)
  const edge = -Number(active.has('confused')) - Number(active.has('vulnerable'))
  const luck = currentResources(sheet, hero.choices.tracking).luck ?? 0
  return { hero, sheet, enemy, skill: skills[skill], id: skill, difficulty, edge, luck } as const
}

export function resolveTar(state: LeagueBattle, pending: TarContest, command: TarCommand) {
  const profile = tarContest(state, pending.enemy)
  if (!profile || profile.hero.id !== pending.hero) return
  const { hero, sheet, edge, difficulty } = profile
  const replace = (member: typeof hero) => state.heroes.map(h => h === hero ? member : h)
  if (command.kind === 'tar-roll') {
    const rolled = rollCombatCheck(hero, state.random, pending.check, edge, command.choice)
    if (!rolled) return
    return { ...state, random: rolled.random, heroes: replace(rolled.hero), pending: { ...pending, check: rolled.check } }
  }
  if (command.kind === 'tar-release' ? !!pending.check : !pending.check || command.takeLuck && pending.check.groups[0].dice[0][0] !== 20) return
  const margin = pending.check ? targetTotal(pending) - difficulty : -Infinity
  const mark = checkAccomplishment(pending.check, margin >= 0)
  const paid = awardCritical(hero, pending.check?.groups[0].dice[0][0] === 20, command.kind === 'tar-accept' && command.takeLuck)
  const studied = profile.id === 'craft' && margin >= 10 && planStudy(paid.choices, sheet, { method: 'dice', id: 'eureka' })
  return { ...state, pending: undefined, heroes: replace(studied ? { ...paid, choices: { ...paid.choices, ...studied } } : paid),
    encounter: margin >= 0 ? state.encounter : removeTar(state.encounter, pending.enemy),
    ...(mark && { checkMarks: [...new Set([...state.checkMarks ?? [], mark])] }) }
}
