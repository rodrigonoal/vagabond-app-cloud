import { deriveCharacter } from '@vagabond/domain/character'
import { gmActionConsequences } from '@vagabond/domain/gm-resolution'
import { patchGmEnemy } from '@vagabond/domain/gm-table'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { spellForCalculator } from '@vagabond/domain/spell-calculator'
import type { LeagueBattle } from './combat-round'
import type { EnemyExchange } from './enemy-defense'
import { leagueEnemyActions } from './enemy-procedures'
import { spendLimitedAction } from './enemy-defense'
import { leagueSpellProfile, type CastRequest } from './hero-spell'
import { leagueHeroInAntimagic } from './enemy-antimagic'
import { charmerInArea } from './spell-affliction'

// Before the first defense against a Cast, including a multi-recipient area.
// Each party member may spend their own once-per-round interruption.
export function counterOptions(state: LeagueBattle, exchange: EnemyExchange) {
  const draft = exchange.queue[0]
  if (!draft || state.phase !== 'enemies' || exchange.reaction !== undefined || exchange.incoming ||
    exchange.roll || exchange.ward || draft.outcome || exchange.area?.used || exchange.last) return []
  const enemy = state.encounter.enemies.find(e => e.id === exchange.enemyId)
  const action = leagueEnemyActions(enemy).find(a => a.id === draft.action)
  const hd = gmReferenceProfileById.get(enemy?.profileId ?? '')?.hd
  if (action?.kind !== 'cast' || !enemy || hd == null) return []
  return state.heroes.flatMap(hero => {
    if (hero.fallen || state.countersUsed?.includes(hero.id)) return []
    const sheet = deriveCharacter(hero.choices)
    if (!sheet.countPerk('counterspell') || leagueHeroInAntimagic(state.encounter, hero.id)) return []
    const effectSteps = Math.max(0, hd - sheet.level)
    return spellForCalculator(sheet, 'dispel')?.casts.flatMap((cast, source) => {
      if (cast.difficulty == null) return []
      for (const delivery of ['touch', 'remote'] as const) {
        const request: CastRequest = { spell: 'dispel', counter: true, source, effectSteps, delivery, targets: [enemy.id], damageSteps: 0, tap: 0 }
        const plan = leagueSpellProfile(state.encounter, hero, request, true)
        if (plan?.kind !== 'damage' || charmerInArea(state, hero.id, plan.targets)) continue
        const payments = sheet.heroClass?.id === 'sorcerer' ? plan.cost.mana : 0
        return Array.from({ length: payments + 1 }, (_, tap) => tap).flatMap(tap => {
          const paid = tap ? leagueSpellProfile(state.encounter, hero, { ...request, tap }, true) : plan
          return paid?.kind === 'damage' && (!tap || paid.available)
            ? [{ hero: hero.id, name: hero.choices.name, request: { ...request, tap }, mana: paid.cost.mana, hd,
              difficulty: cast.difficulty, available: paid.available }] : []
        })
      }
      return []
    }) ?? []
  })
}

export function stopEnemySpell(state: LeagueBattle, exchange: EnemyExchange) {
  const enemy = state.encounter.enemies.find(e => e.id === exchange.enemyId)
  const draft = exchange.queue[0]
  const action = leagueEnemyActions(enemy).find(a => a.id === draft?.action)
  if (!enemy || !action || action.kind !== 'cast') return state
  const { recharge } = gmActionConsequences(action)
  const board = spendLimitedAction(state.encounter, enemy.id, action)
  const encounter = draft.registerRecharge && recharge ? patchGmEnemy(board, enemy.id, e =>
    e.recharges?.some(r => r.action === action.id) ? e : { ...e, recharges: [...e.recharges ?? [], { action: action.id, die: recharge }] }) : board
  return { ...state, encounter }
}
