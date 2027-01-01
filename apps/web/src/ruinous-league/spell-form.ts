import { deriveCharacter } from '@vagabond/domain/character'
import { damageRollText, printedDamageRoll } from '@vagabond/domain/attack-dice'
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
    if (changed.tokens.some(t => t !== token && t.publication?.visible !== false &&
      (t.heroId || t.enemyId && changed.enemies.some(e => e.id === t.enemyId && e.hp) ||
        t.terrain === 'wall' || t.door && t.door !== 'open') && gmFootprintsOverlap(t, token))) return
    next = changed
  }
  return next
}

export function formLevel(sheet: ReturnType<typeof deriveCharacter>, steps = 0) {
  return effectivePolymorphLevel(sheet.level, sheet.features.some(f => f.id === 'feral-shift'), steps)
}

// Hero HP, inventory and the original appearance stay on the League copy.
// GM forms carry the body, footprint, marker to restore, speeds and defenses.
export function syncForms(state: LeagueBattle): LeagueBattle {
  let board = state.encounter
  if (!board.druidForms?.length) return state
  const battle = state.phase === 'heroes' || state.phase === 'enemies'
  const second = { ...state.secondWeapons }
  const timed = { ...state.formRounds }
  for (const { heroId } of board.druidForms) {
    const hero = state.heroes.find(h => h.id === heroId)
    if (!hero) continue
    const focus = Object.values(state.focus ?? {}).some(entries =>
      entries.some(entry => entry.spell === 'polymorph' && entry.targets.includes(heroId)))
    if (battle && !hero.fallen && (focus || timed[heroId] === board.time.round)) continue
    board = gmSetDruidForm(board, leagueCombatHero(hero))
    delete timed[heroId]
    if (second[heroId] === feralAction) delete second[heroId]
  }
  return board === state.encounter ? state : { ...state, encounter: board,
    secondWeapons: Object.keys(second).length ? second : undefined, formRounds: Object.keys(timed).length ? timed : undefined }
}

type BeastAttack = GearAttack & { naturalSource: 'pierce' | 'slash' | 'blunt' }

export function formAttacks(board: GmEncounter, hero: PartyHero, sheet = deriveCharacter(hero.choices), english = false): BeastAttack[] {
  const form = gmHeroForm(board, hero.id)
  if (!form) return []
  const shape = gmDruidProfile(form)
  if (!shape) return []
  const shapechanger = sheet.countPerk('shapechanger') > 0
  const casting = sheet.spells.find(({ entry }) => entry.id === 'polymorph')?.casts[0]?.id
  return gmHeroActions(leagueCombatHero(hero), 'touch', form).flatMap(action => {
    if (!action.id.startsWith('beast-') || action.kind === 'combo' || action.range?.area) return []
    const ranged = action.kind === 'ranged'
    const skill = sheet.skillList.find(s => s.id === (shapechanger && casting ? casting : ranged ? 'ranged' : 'brawl'))
    if (!skill || skill.difficulty == null) return []
    const roll = action.procedure?.match(/^\s*(\d+)(?:\s*\(([\dd]+)\))?/)
    const damage = printedDamageRoll(form.profileId === 'dog' ? form.variant ? 'd4' : '1' : roll?.[2] ?? roll?.[1])
    if (!damage) return []
    damage.bonus = action.attackBonus ?? 0
    const name = action.names[1]
    const naturalSource = /bite|sting|gore|horn|beak|tusk|quill|fang/i.test(name) ? 'pierce' as const
      : /claw|talon/i.test(name) ? 'slash' as const : 'blunt' as const
    return [{ naturalSource, id: action.id, name: action.names[english ? 1 : 0],
      range: rangeNames[ranged ? 'far' : 'close'], rangeDoubled: false, grip: null, criticEffect: attackCrit.pt,
      rangeFeet: action.range?.feet ?? (ranged ? null : rangeLimits.close), closeHindered: ranged,
      goldDie: undefined, piercing: 0, badMedicineMargin: undefined,
      criticalDamage: undefined, critic: 20, criticalParts: { aceKeen: 0, deadeye: 0, sharpshooter: 0, keen: 0, valor: 0 }, properties: [], notes: [],
      damage: damageRollText(damage), alternativeDamage: null, ammunition: undefined, ritualDagger: undefined,
      mechanics: { damage, alternative: undefined, ammunition: undefined, explosionFrom: undefined },
      skills: [{ id: skill.id, name: skill.name, trained: skill.trained, difficulty: skill.difficulty }] }]
  })
}
