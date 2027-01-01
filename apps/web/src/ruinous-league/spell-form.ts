import { shapeDose } from './potion-time'
import { beastMove, heldByBeast, releaseBeastHolds, statusOnly, type BeastMove } from './beast-strike'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { gmCreatureById } from '@vagabond/rulebook/gm-creatures'
import { endEnemyForm, gmPolymorphEnemy } from '@vagabond/domain/gm-spell-forms'
import { deriveCharacter } from '@vagabond/domain/character'
import { potionAttackDamage } from '@vagabond/domain/item-use'
import { damageRollText, printedDamageRoll } from '@vagabond/domain/attack-dice'
import { gmComboOptions } from '@vagabond/domain/gm-combo'
import { gmHeroActions } from '@vagabond/domain/gm-action-range'
import { gmDruidProfile, gmHeroForm } from '@vagabond/domain/gm-druid'
import { gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import { gmSetDruidForm } from '@vagabond/domain/gm-size'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { effectivePolymorphLevel } from '@vagabond/domain/player-creatures'
import type { GearAttack } from '@vagabond/domain/gear'
import { attackCrit, rangeNames, rangeLimits } from '@vagabond/domain/gear'
import { leagueCombatHero } from './combat-hero'
import type { PartyHero } from './party-save'
import type { LeagueBattle } from './combat-round'

export const feralAction = 'feral-shift'

function occupied(changed: GmEncounter, token: GmEncounter['tokens'][number]) {
  return changed.tokens.some(t => t !== token && t.publication?.visible !== false &&
      (t.heroId || t.enemyId && changed.enemies.some(e => e.id === t.enemyId && e.hp) ||
        t.terrain === 'wall' || t.door && t.door !== 'open') && gmFootprintsOverlap(t, token))
}

export function polymorphTarget(profileId = '') {
  if (gmReferenceProfileById.get(profileId)?.actions.some(a => /^Immutable:/i.test(a))) return
  return gmCreatureById.get(profileId)
}

export function planEnemyForms(board: GmEncounter, ids: number[], beast: string, limit: number, variant = 0) {
  const shape = gmDruidProfile({ profileId: beast, variant })
  if (!shape || shape.profile.hd > limit) return
  let next = board
  for (const id of ids) {
    const enemy = next.enemies.find(e => e.id === id)
    const profile = polymorphTarget(enemy?.profileId)
    if (!enemy?.hp || enemy.morphed || !profile || profile.hd > limit) return
    const changed = gmPolymorphEnemy(next, enemy, beast, variant)
    const token = changed?.tokens.find(t => t.enemyId === id)
    if (!changed || !token || occupied(changed, token)) return
    next = changed
  }
  return next
}

export function planForms(board: GmEncounter, party: readonly PartyHero[], ids: number[], beast: string, limit: number, variant = 0) {
  let next = board
  for (const id of ids) {
    const member = party.find(h => h.id === id)
    if (!member || member.fallen || gmHeroForm(board, id)) return
    const hero = leagueCombatHero(member)
    if ((hero.level ?? 1) > limit) return
    const changed = gmSetDruidForm(next, hero, { profileId: beast, variant }, limit)
    const token = changed.tokens.find(t => t.heroId === id)
    if (changed === next || !token) return
    if (occupied(changed, token)) return
    next = changed
  }
  return next
}

export function formLevel(sheet: ReturnType<typeof deriveCharacter>, steps = 0) {
  return effectivePolymorphLevel(sheet.level, sheet.features.some(f => f.id === 'feral-shift'), steps)
}

export function expandPotionForm(board: GmEncounter, hero: PartyHero) {
  const prior = gmHeroForm(board, hero.id)
  if (!prior || prior.profileId !== hero.choices.tracking?.potionForm) return board
  const changed = gmSetDruidForm(board, leagueCombatHero(hero), prior, Infinity)
  const marker = changed.tokens.find(t => t.heroId === hero.id)
  return !marker || occupied(changed, marker) ? board : changed
}

// The dose travels with the character. Derive a new marker in each room,
// retaining the original anchor for restoration. Forced d66 bodies and
// arrivals in cramped rooms squeeze at the anchor until there is space.
export function projectPotionForms(board: GmEncounter, party: readonly PartyHero[], scouting = false) {
  for (const hero of party) {
    const profileId = hero.choices.tracking?.potionForm
    if (!profileId || hero.fallen || gmHeroForm(board, hero.id)) continue
    const variant = shapeDose(hero)?.variant ?? 0
    const sized = !scouting && planForms(board, party, [hero.id], profileId, Infinity, variant)
    if (sized) {
      board = sized
      continue
    }
    const form = gmSetDruidForm({ ...board, tokens: [] }, leagueCombatHero(hero), { profileId, variant }, Infinity)
    const added = gmHeroForm(form, hero.id)
    if (added) {
      const t = board.tokens.find(t => t.heroId === hero.id)
      if (t) {
        const { width, height, footprint, size, shape, facing, movementMode } = t
        added.originalMarker = { width, height, footprint, size, shape, facing, movementMode }
      }
      board = { ...board, druidForms: form.druidForms }
    }
  }
  return board
}

// Hero HP, inventory and the original appearance stay on the League copy.
// GM forms carry the body, footprint, marker to restore, speeds and defenses.
export function syncForms(state: LeagueBattle): LeagueBattle {
  const active = state.phase === 'heroes' || state.phase === 'enemies' || state.phase === 'surprise'
  let board = active ? projectPotionForms(state.encounter, state.heroes) : state.encounter
  if (!board.druidForms?.length && !board.enemies.some(e => e.morphed)) return state
  const battle = state.phase === 'heroes' || state.phase === 'enemies'
  const second = { ...state.secondWeapons }
  const combos = { ...state.beastCombos }
  const timed = { ...state.formRounds }
  const enemyRounds = { ...state.enemyFormRounds }
  for (const enemy of board.enemies) {
    if (!enemy.morphed) continue
    const focus = Object.values(state.focus ?? {}).some(entries =>
      entries.some(entry => entry.spell === 'polymorph' && 'enemies' in entry && entry.enemies.includes(enemy.id)))
    if (battle && enemy.hp && (focus || enemyRounds[enemy.id] === board.time.round)) continue
    board = endEnemyForm(board, enemy.id)
    delete enemyRounds[enemy.id]
  }
  for (const { heroId } of board.druidForms ?? []) {
    const hero = state.heroes.find(h => h.id === heroId)
    if (!hero) continue
    const focus = Object.values(state.focus ?? {}).some(entries =>
      entries.some(entry => entry.spell === 'polymorph' && entry.targets.includes(heroId)))
    if (active && !hero.fallen && hero.choices.tracking?.potionForm === gmHeroForm(board, heroId)?.profileId) continue
    if (battle && !hero.fallen && (focus || timed[heroId] === board.time.round)) continue
    board = gmSetDruidForm(board, leagueCombatHero(hero))
    delete timed[heroId]
    delete combos[heroId]
    if (second[heroId] === feralAction) delete second[heroId]
  }
  board = releaseBeastHolds(board)
  return board === state.encounter ? state : { ...state, encounter: board,
    enemyFormRounds: Object.keys(enemyRounds).length ? enemyRounds : undefined,
    beastCombos: Object.keys(combos).length ? combos : undefined,
    secondWeapons: Object.keys(second).length ? second : undefined, formRounds: Object.keys(timed).length ? timed : undefined }
}

export type BeastCombo = { source: string; index: number; victim?: number }
type BeastAttack = GearAttack & { move?: BeastMove; steps?: string[]; naturalSource: 'pierce' | 'slash' | 'blunt' }

export function formAttacks(board: Pick<GmEncounter, 'druidForms'>, hero: PartyHero, sheet = deriveCharacter(hero.choices), english = false): BeastAttack[] {
  const form = gmHeroForm(board, hero.id)
  if (!form) return []
  const shape = gmDruidProfile(form)
  if (!shape) return []
  const shapechanger = sheet.countPerk('shapechanger') > 0
  const casting = sheet.spells.find(({ entry }) => entry.id === 'polymorph')?.casts[0]?.id
  const actor = leagueCombatHero(hero)
  const actions = gmHeroActions(actor, 'touch', form).filter(a => a.id.startsWith('beast-'))
  const attacks = actions.flatMap<BeastAttack>(action => {
    if (action.kind === 'combo' || action.range?.area) return []
    const ranged = action.kind === 'ranged'
    const skill = sheet.skillList.find(s => s.id === (shapechanger && casting ? casting : ranged ? 'ranged' : 'brawl'))
    if (!skill || skill.difficulty == null) return []
    const roll = action.procedure?.match(/^\s*(\d+)(?:\s*\(([\dd]+)\))?/)
    const move = beastMove(form.profileId, action)
    const printed = printedDamageRoll(statusOnly(move) || action.names[1] === 'Sucker' ? '0' : form.profileId === 'dog' ? form.variant ? 'd4' : '1' : roll?.[2] ?? roll?.[1])
    if (!printed) return []
    const damage = potionAttackDamage({ ...printed, bonus: printed.base ? action.attackBonus ?? 0 : 0 }, hero.choices.tracking, ranged)
    const name = action.names[1]
    const naturalSource = /bite|sting|gore|horn|beak|tusk|quill|fang/i.test(name) ? 'pierce' as const
      : /claw|talon/i.test(name) ? 'slash' as const : 'blunt' as const
    return [{ naturalSource, move, id: action.id, name: action.names[english ? 1 : 0],
      range: rangeNames[ranged ? 'far' : 'close'], rangeDoubled: false, grip: null, criticEffect: attackCrit.pt,
      rangeFeet: action.range?.feet ?? (ranged ? null : rangeLimits.close), closeHindered: ranged,
      goldDie: undefined, piercing: 0, badMedicineMargin: undefined,
      criticalDamage: undefined, critic: 20, criticalParts: { aceKeen: 0, deadeye: 0, sharpshooter: 0, keen: 0, valor: 0 }, properties: [], notes: [],
      damage: damageRollText(damage), alternativeDamage: null, ammunition: undefined, ritualDagger: undefined,
      mechanics: { damage, alternative: undefined, ammunition: undefined, explosionFrom: undefined },
      skills: [{ id: skill.id, name: skill.name, trained: skill.trained, difficulty: skill.difficulty }] }]
  })
  // The Combo is a distinct choice, in addition to its individual attacks.
  const combos = actions.filter(action => action.kind === 'combo').flatMap<BeastAttack>(combo => {
    const [option] = gmComboOptions({ id: hero.id, name: actor.name, profileId: form.profileId, hp: actor.hp ?? 0,
      maxHp: actor.maxHp ?? 0, armor: shape.profile.armor, morale: null, attacks: '', conditions: actor.conditions }, combo, actions)
    if (!option || option.steps.length < 2) return []
    const steps = option.steps.map(action => action.id)
    const parts = steps.map(id => attacks.find(a => a.id === id))
    const first = parts[0]
    if (!first || parts.some(a => !a)) return []
    const labels = [...new Set(parts)].map(part => {
      const count = parts.filter(a => a === part).length
      return (count > 1 ? count + '× ' : '') + part!.name
    })
    return [{ ...first, id: combo.id, steps, name: 'Combo · ' + labels.join(' + ') }]
  })
  return [...combos, ...attacks]
}

export function followBeastCombo(state: LeagueBattle, member: PartyHero, weapon: string, hit?: number) {
  const prior = state.beastCombos?.[member.id]
  if (!prior && !weapon.startsWith('beast-')) return
  const source = prior?.source ?? weapon
  const steps = formAttacks(state.encounter, member).find(a => a.id === source)?.steps
  const index = (prior?.index ?? 0) + 1
  if (!steps?.[index]) return
  const victim = !prior || prior.victim === hit ? hit : undefined
  return { source, index, victim }
}

export function comboBonus(board: GmEncounter, hero: number, combo: BeastCombo | undefined, target: number, weapon?: string) {
  const form = gmHeroForm(board, hero)
  if (weapon?.startsWith('beast-') && (form?.profileId === 'alligator-crocodile' || form?.profileId === 'hippopotamus')
    && heldByBeast(board, hero, target)) return 'bite' as const
  if (weapon === 'beast-weasel-giant-creature-0' && board.enemies.find(enemy => enemy.id === target)?.conditions.includes('restrained')) return 'bite' as const
  if (!combo || combo.victim !== target) return
  if (form?.profileId === 'scorpion-giant' && combo.index === 1) return 'claws' as const
  if (form?.profileId === 'bear' && combo.index === 2) return 'bite' as const
  if (form?.profileId === 'owl-bear' && combo.index === 1) return 'rend' as const
}
