import { rangeLimits } from '@vagabond/domain/gear'
import { gmActionDistance } from '@vagabond/domain/gm-action-range'
import { gmHeroForm } from '@vagabond/domain/gm-druid'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { resolveEnemyDeath } from '@vagabond/domain/gm-remains'
import { gmPotionResistance, gmHeroDamageDefense, gmRecipientImmune } from '@vagabond/domain/gm-resolution'
import { gmLimits, linkedToken, nextGmId, patchGmEnemy, type GmEnemy, type GmEncounter, type GmHero } from '@vagabond/domain/gm-table'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { contextualDamageTotal } from '@vagabond/domain/quick-roll'
import { leagueCombatHero, recordLeagueCombatHero } from './combat-hero'
import { recordLeagueRoundCondition } from './combat-conditions'
import { splitLeagueJelly } from './enemy-division'
import { leagueCombatTerrain } from './enemy-antimagic'
import { leagueDice } from './league-dice'
import { wakeSleeper } from './spell-sleep'
import type { LeagueWeaponAttack } from './hero-attack'
import type { LeagueBattle } from './combat-round'

import { lethalPrecision } from './hero-features'

export type BlastHit = { precision?: number; kind: 'hero' | 'enemy'; target: number; hpLost: number; status?: 'dazed' | 'deafened'; split?: true }

// Use the same footprint and sight test in the warning and at impact.
// Do not collect a new target when a jelly divides during resolution.
export function blastTargets(board: GmEncounter, heroes: readonly GmHero[], target: number, item: string) {
  const center = linkedToken(board, { type: 'creature', id: target })
  if (!center || item !== 'levin-shell' && item !== 'thunderstone') return []
  const visible = gmSquareVisibility(leagueCombatTerrain(board))
  const origin = gmFootprintCells(center)
  const reach = item === 'levin-shell' ? rangeLimits.close : rangeLimits.near
  return board.tokens.flatMap(token => {
    if (token.publication?.visible === false || gmActionDistance(center, token) > reach ||
      !gmFootprintCells(token).some(cell => origin.some(from => visible(from, cell)))) return []
    const kind = token.heroId !== undefined ? 'hero' as const : 'enemy' as const
    const actor = kind === 'hero' ? heroes.find(h => h.id === token.heroId) : board.enemies.find(e => e.id === token.enemyId)
    return actor?.hp ? [{ target: actor.id, kind, name: actor.name, direct: token === center }] : []
  })
}

function affected<T extends GmEnemy | GmHero>(actor: T, thunder: boolean, rounds: number, hit: BlastHit): T {
  if (!actor.hp || !thunder && !hit.hpLost) return actor
  const name = thunder ? 'thunderstone' : 'levin-shell'
  const effects = actor.effects ?? []
  if (!thunder && gmRecipientImmune({ type: hit.kind === 'hero' ? 'hero' : 'creature', id: actor.id, name: actor.name, participant: actor }, 'dazed')) return actor
  const existing = effects.some(e => e.name === name)
  if (!existing && effects.length >= gmLimits.counters) return actor
  const current = existing ? actor : !thunder ? recordLeagueRoundCondition(actor, 'dazed', name)
    : { ...actor, effects: [...effects, { id: nextGmId(effects), name, timing: 'round' as const, remaining: 1 }] }
  hit.status = thunder ? 'deafened' : 'dazed'
  return { ...current, effects: current.effects?.map(e => e.name !== name ? e : { ...e, remaining: rounds }) }
}

export function detonate(state: LeagueBattle, heroes: GmHero[], applied: LeagueWeaponAttack) {
  const receipt = applied.receipt
  const item = receipt?.flask
  if (!receipt?.strike?.hit || item !== 'levin-shell' && item !== 'thunderstone') return
  const blast: BlastHit[] = []
  const thunder = item === 'thunderstone'
  const dice = leagueDice(applied.random)
  let encounter = applied.encounter
  const effects = { ...state.effects }
  const party = state.heroes.map(h => h.id === applied.hero.id ? applied.hero : h)
  const amount = applied.damage ? contextualDamageTotal(applied.damage) ?? 0 : 0
  let weakness: number | undefined
  function loss(actor: GmEnemy | GmHero, immune: boolean, weak: boolean, reduction = 0, half = false) {
    if (thunder || immune && !weak) return 0
    if (weak) weakness ??= dice.roll([{ sides: 6, count: 1 }]).groups[0].dice[0][0]
    const scaled = Math.floor((amount + (weak ? weakness! : 0)) / (half ? 4 : 2))
    return Math.min(actor.hp ?? 0, Math.max(0, scaled - (weak ? 0 : actor.armor ?? 0) - reduction))
  }
  for (const { kind, target, direct } of blastTargets(state.encounter, heroes, receipt.strike.target, item)) {
    const hit: BlastHit = { target, kind, hpLost: 0 }
    blast.push(hit)
    if (kind === 'hero') {
      const index = party.findIndex(h => h.id === target)
      const original = heroes.find(h => h.id === target)!
      const { defense, half } = gmHeroDamageDefense(original, gmHeroForm(state.encounter, target), 'shock')
      const resisted = gmPotionResistance(original, 'shock') && applied.damage
        ? applied.damage.groups[0].dice.length + Number(defense.weak) : 0
      hit.hpLost = loss(original, defense.immune, defense.weak, defense.reduction + resisted, half)
      // The next heroes' turn ends one round later. Preserve the thrower's paid resources.
      const current = party[index]
      const actor = affected({ ...original, hp: original.hp! - hit.hpLost }, thunder, 2, hit)
      effects[target] = actor.effects ?? []
      if (hit.hpLost) {
        const paid = leagueCombatHero(current)
        party[index] = recordLeagueCombatHero(current, { ...paid, hp: actor.hp, conditions: actor.conditions })
      }
    } else {
      encounter = patchGmEnemy(encounter, target, enemy => {
        const stats = gmReferenceProfileById.get(enemy.profileId ?? '')?.stats
        const shock = (text?: string) => !!text?.toLowerCase().split(/[,;]\s*/).includes('shock')
        hit.hpLost = direct ? receipt.hpLost : loss(enemy, shock(stats?.Immune), shock(stats?.Weak))
        if (!direct && hit.hpLost) {
          const extra = lethalPrecision(state, target)
          if (extra) {
            hit.precision = extra
            hit.hpLost = Math.min(enemy.hp, hit.hpLost + extra)
          }
        }
        const resolved = direct || !hit.hpLost ? enemy : resolveEnemyDeath(enemy,
          { ...wakeSleeper(enemy), hp: enemy.conjured?.spell === 'beast' ? 0 : enemy.hp - hit.hpLost }, 'shock')
        return affected(resolved, thunder, encounter.acted?.enemyIds.includes(target) ? 2 : 1, hit)
      })
    }
  }
  if (!thunder) for (const hit of blast) {
    if (hit.kind !== 'enemy') continue
    const split = splitLeagueJelly(encounter, hit.target)
    if (split) { encounter = split; hit.split = true }
  }
  return { encounter, effects, party, random: dice.state, blast }
}
