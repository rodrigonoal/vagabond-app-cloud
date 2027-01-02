import type { GmTacticalAction } from '@vagabond/domain/gm-action-range'
import { gmActionDistance } from '@vagabond/domain/gm-action-range'
import { gmHeroForm } from '@vagabond/domain/gm-druid'
import { gmRecipientImmune } from '@vagabond/domain/gm-resolution'
import { gmTokenSize } from '@vagabond/domain/gm-size'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import { gmLimits, linkedToken, nextGmId, patchGmEnemy } from '@vagabond/domain/gm-table'
import { gmAddTimedCondition, gmFinishEffect } from '@vagabond/domain/gm-tactical-events'
import { recordLeagueWeb } from './combat-restraints'
import { leagueWebShot, beastRestraint, leagueSmallerTargetRestraint } from './enemy-procedures'
import { leaguePushDestination } from './spell-push'
import { recordLeagueTravel } from './league-travel'

export function beastMove(profile: string, action: GmTacticalAction) {
  if (leagueWebShot(action)) return 'web'
  const bind = beastRestraint(action)
  if (bind) return bind
  if (leagueSmallerTargetRestraint(action)) return 'smaller-only'
  const name = action.names[1]
  if (profile === 'centipede-giant' && name === 'Bite') return 'paralysis'
  if (profile === 'snake-cobra' && name === 'Venom Spit') return 'blind'
  if (profile === 'leech-giant' && name === 'Drain') return 'leech'
  if (profile === 'weasel-giant' && name === 'Drain') return 'drain'
  if (profile === 'snake-giant-constrictor' && name === 'Bite') return 'bound'
}

export type BeastMove = NonNullable<ReturnType<typeof beastMove>>
export type BeastResult = { status?: 'restrained' | 'blinded' | 'paralyzed'; pulled?: number; healed?: number; immune?: true }

export const requiresHold = (move?: BeastMove) => move === 'leech' || move === 'drain' || move === 'bound'
export const statusOnly = (move?: BeastMove) => move === 'web' || move === 'tongue' || move === 'paralysis' || move === 'blind'

export function beastSizeAllows(board: GmEncounter, actor: GmToken, target: GmToken, move: BeastMove) {
  const foe = gmTokenSize(target, board.enemies, [])
  if (move === 'tongue' || move === 'medium') return foe <= 1
  const attacker = gmTokenSize(actor, board.enemies, [])
  if (move === 'up-to-size') return foe <= attacker
  return move !== 'smaller' && move !== 'smaller-only' || foe < attacker
}

const holdKey = (hero: number) => 'beast-grab:' + hero + ':'

export function heldByBeast(board: GmEncounter, hero: number, target: number) {
  return board.enemies.find(e => e.id === target)?.effects?.some(e => e.name.startsWith(holdKey(hero)))
}

// Enemy saves are player-facing (p. 4). The successful form Check is the
// intervention. A margin clause compares the same roll to its difficulty.
export function landBeastMove(board: GmEncounter, hero: number, target: number, move: BeastMove, reach: number, margin: number) {
  const enemy = board.enemies.find(e => e.id === target)
  const actor = linkedToken(board, { type: 'hero', id: hero })
  const marker = linkedToken(board, { type: 'creature', id: target })
  if (!enemy?.hp || !actor || !marker || !beastSizeAllows(board, actor, marker, move) || requiresHold(move)) return
  if (move === 'blind' && margin < 5) return
  const status: NonNullable<BeastResult['status']> = move === 'blind' ? 'blinded' : move === 'paralysis' ? 'paralyzed' : 'restrained'
  const immune = (condition: 'restrained' | 'blinded' | 'paralyzed' | 'sickened') =>
    gmRecipientImmune({ type: 'creature', id: enemy.id, name: enemy.name, participant: enemy }, condition)
  if (immune(status) || move === 'paralysis' && immune('sickened')) return { board, result: { immune: true } as BeastResult }
  if ((enemy.effects?.length ?? 0) >= gmLimits.counters) return
  const result: BeastResult = { status }
  if (move === 'web') {
    const web = recordLeagueWeb(board, enemy, marker)
    return web && { board: patchGmEnemy(web.encounter, target, () => web.hero), result }
  }
  const next = patchGmEnemy(board, target, foe => {
    const effects = foe.effects ?? []
    const conditions = [...new Set([...foe.conditions, status])]
    if (status === 'blinded') return { ...foe, conditions }
    if (status === 'paralyzed') {
      const sick = gmAddTimedCondition(foe, 'sickened', 4, 'round')
      return { ...sick, conditions: [...new Set([...conditions, 'sickened' as const])], effects: sick.effects?.map(effect =>
        effects.includes(effect) ? effect : { ...effect, name: 'venom', sicknessDamage: { interval: 1, untilRoll: 1, poison: true,
          countdownOnly: true, paralysis: !foe.conditions.includes('paralyzed') || effects.some(e => e.condition === 'paralyzed' && e.endsCondition) } }) }
    }
    if (heldByBeast(board, hero, target)) return foe
    const endsCondition = !foe.conditions.includes(status) || effects.some(e => e.condition === status && e.endsCondition)
    return { ...foe, conditions, effects: [...effects, { name: holdKey(hero) + reach, id: nextGmId(effects), condition: status, timing: 'manual', endsCondition }] }
  })
  if (move !== 'tongue' || gmActionDistance(actor, marker) <= 5) return { board: next, result }
  const pull = leaguePushDestination(next, actor, marker, reach, new Set(), true)
  if (!pull) return { board: next, result }
  const moved = recordLeagueTravel(marker, { ...marker, ...pull.to }, [pull.to])
  return { board: { ...next, tokens: next.tokens.map(t => t.id === marker.id ? moved : t) }, result: { ...result, pulled: pull.feet } }
}

export function releaseBeastHolds(board: GmEncounter) {
  let next = board
  for (const enemy of board.enemies) for (const effect of enemy.effects ?? []) {
    if (!effect.name.startsWith('beast-grab:')) continue
    const [, id, reach] = effect.name.split(':')
    const actor = linkedToken(board, { type: 'hero', id: Number(id) })
    const marker = linkedToken(board, { type: 'creature', id: enemy.id })
    if (enemy.hp && actor && marker && gmHeroForm(board, Number(id)) && gmActionDistance(actor, marker) <= Number(reach)) continue
    next = patchGmEnemy(next, enemy.id, foe => gmFinishEffect(foe, effect, undefined, true))
  }
  return next
}

export function beastMoveText(move: BeastMove | undefined, t: (pt: string, en: string) => string) {
  return move === 'web' ? t('Contém em teia · 4 PV · Armadura 1 · Recarga Cd4', 'Restrains in a web · 4 HP · Armor 1 · Recharge Cd4')
    : move === 'tongue' ? t('Contém e puxa para perto', 'Restrains and pulls Close')
    : move === 'paralysis' ? t('Enjoado e Paralisado Cd4', 'Sickened and Paralyzed Cd4')
    : move === 'blind' ? t('Sucesso por 5+ → Cego · Recarga Cd4', 'Pass by 5+ → Blinded · Recharge Cd4')
    : move === 'leech' ? t('Recupera os PV perdidos pelo alvo', 'Heal the HP lost by the target')
    : move === 'two-claws' ? t('Duas garras no mesmo alvo → Contido', 'Both claws hit the same target → Restrained')
    : move === 'medium' ? t('Contém até Médio', 'Restrains up to Medium')
    : move === 'up-to-size' ? t('Contém até seu tamanho', 'Restrains up to your size')
    : move === 'smaller' || move === 'smaller-only' ? t('Contém alvos menores', 'Restrains smaller targets')
    : move === 'any' ? t('Contém', 'Restrains') : requiresHold(move) ? t('Requer alvo Contido', 'Requires a Restrained target') : undefined
}
