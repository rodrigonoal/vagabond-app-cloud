import { maxBeastHitDice } from '@vagabond/rulebook/beasts'
import { gmDruidBeasts, gmDruidProfile, gmHeroForm } from '@vagabond/domain/gm-druid'
import { gmFootprintCells, gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import { gmSetHeroBeastForm } from '@vagabond/domain/gm-size'
import { linkedToken, moveGmToken } from '@vagabond/domain/gm-table'
import type { GmDruidChoice, GmEncounter, GmSpellDuration, GmToken } from '@vagabond/domain/gm-table'
import type { CombatMovement } from './combat-movement'
import { spellConditionActive } from './spell-effects'
import type { CastPlan, TacticalCast } from './spell-cast'
import type { FocusSpell } from './spell-focus'

export type CombatForm = { profileId: string; variant: number; continual?: true }
export type FormDuration = { actor: number; duration: GmSpellDuration; feralRound?: number }
export type ContinualForm = { hero: string; form: CombatForm; forceOfNature?: true }

export const polymorphLimit = (level: number, druid: boolean) => druid ? maxBeastHitDice(level) : level
export const polymorphForms = (level: number, druid: boolean) => gmDruidBeasts.filter(profile => profile.hd <= polymorphLimit(level, druid))

function collides(board: GmEncounter, token: GmToken, movement?: CombatMovement) {
  const hex = board.grid?.mode === 'hex'
  return gmFootprintCells(token, hex).some(cell => movement?.terrain[`${cell.x},${cell.y}`] === 'wall')
    || board.tokens.some(other => other.id !== token.id && !board.enemies.some(enemy => enemy.id === other.enemyId && enemy.hp === 0)
      && gmFootprintsOverlap(token, other, hex))
}

export function polymorphBoard(board: GmEncounter, plan: Pick<CastPlan, 'actor' | 'form' | 'formLimit' | 'targets' | 'focus' | 'shapechanger'>, movement?: CombatMovement) {
  const { form, formLimit } = plan
  if (!form || !formLimit) return
  const profile = gmDruidProfile(form)
  if (!profile || profile.profile.hd > formLimit || !plan.targets.length) return
  let transformed = board
  for (const { token } of plan.targets) {
    const target = board.tokens.find(marker => marker.id === token)
    if (target?.heroId === undefined || form.continual && (plan.targets.length !== 1 || target.heroId !== plan.actor || plan.focus)) return
    const choice: GmDruidChoice = { ...form, ownActions: false, usesCastingSkill: target.heroId === plan.actor ? plan.shapechanger : undefined }
    const next = gmSetHeroBeastForm(transformed, target.heroId, choice)
    const marker = linkedToken(next, { type: 'hero', id: target.heroId })
    if (!marker || next === transformed || collides(next, marker, movement)) return
    transformed = next
  }
  return transformed
}

export function recordPolymorph(board: GmEncounter, cast: TacticalCast, duration: GmSpellDuration, prior?: FormDuration[]): FormDuration[] {
  const changed = cast.plan.targets.flatMap(({ token }) => {
    const actor = board.tokens.find(marker => marker.id === token)?.heroId
    return actor === undefined ? [] : [{ actor, duration: { ...duration, continual: cast.plan.form?.continual },
      ...(actor === cast.plan.actor && cast.plan.feralShift && { feralRound: board.time.round }) }]
  })
  return [...prior?.filter(entry => !changed.some(form => form.actor === entry.actor)) ?? [], ...changed]
}

export function placeContinualForms(board: GmEncounter, party: readonly string[], forms?: ContinualForm[], movement?: CombatMovement) {
  return (forms ?? []).reduce((current, entry) => {
    const actor = party.indexOf(entry.hero) + 1
    const marker = linkedToken(current, { id: actor, type: 'hero' })
    if (!marker || gmHeroForm(current, actor)) return current
    return polymorphBoard(current, { actor, targets: [{ token: marker.id, relation: 'ordinary' }],
      form: entry.form, formLimit: 13, focus: false, shapechanger: true }, movement) ?? current
  }, board)
}

export function revertPolymorph(board: GmEncounter, actor: number, movement?: CombatMovement) {
  const reverted = gmSetHeroBeastForm(board, actor)
  const token = linkedToken(reverted, { type: 'hero', id: actor })
  if (!token || reverted === board || !collides(reverted, token, movement)) return reverted
  const positions = Array.from({ length: reverted.columns * reverted.rows }, (_, index) => ({
    x: index % reverted.columns, y: Math.floor(index / reverted.columns),
  })).sort((a, b) => Math.hypot(a.x - token.x, a.y - token.y) - Math.hypot(b.x - token.x, b.y - token.y))
  for (const point of positions) {
    const candidate = moveGmToken(reverted, token.id, point.x, point.y)
    if (candidate !== reverted && !collides(candidate, { ...token, ...point }, movement)) return candidate
  }
  return reverted
}

export function expirePolymorph(board: GmEncounter, forms?: FormDuration[], focus?: readonly FocusSpell[], movement?: CombatMovement) {
  let tactical = board
  const remaining = forms?.filter(({ actor, duration }) => {
    if (spellConditionActive(duration, board.time.round, focus) && gmHeroForm(board, actor)) return true
    tactical = revertPolymorph(tactical, actor, movement)
    return false
  })
  return { tactical, forms: remaining?.length === forms?.length ? forms : remaining?.length ? remaining : undefined }
}
