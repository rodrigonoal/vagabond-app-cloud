import { spellById } from '@vagabond/domain/abilities'
import { deriveCharacter } from '@vagabond/domain/character'
import { planStudy, type StudyRequest } from '@vagabond/domain/sheet-study'
import { currentResources, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import type { PartyHero, PartySave } from './party-save'
import { spendLeagueStudy } from './study'
import { nextLeagueDawn } from './town-time'

export type SpellbookCommand =
  | { kind: 'page-master'; hero: number; spell: string }
  | ({ kind: 'recall'; hero: number; cost: 'action' | 'move' } & Omit<Extract<StudyRequest, { method: 'recall' }>, 'method'>)

export function changeSpellbook(hero: PartyHero, command: SpellbookCommand): PartyHero | undefined {
  const { choices } = hero
  const { tracking } = choices
  const sheet = deriveCharacter(choices)
  const conditions = sheetConditionEffects(sheet, tracking).active
  if (hero.id !== command.hero || hero.fallen || hero.stoneCurse || tracking?.wildShape || !currentResources(sheet, tracking).hp
    || conditions.has('incapacitated') || conditions.has('berserk')) return
  if (command.kind === 'page-master') {
    if (!sheet.features.some(f => f.id === 'page-master') || !spellById.has(command.spell)
      || sheet.spells.some(({ entry }) => entry.id === command.spell)) return
    const paid = spendLeagueStudy(hero)
    if (!paid) return
    return { ...paid, choices: { ...paid.choices, tracking: { ...paid.choices.tracking,
      temporarySpells: [...tracking?.temporarySpells ?? [], command.spell] } } }
  }
  const patch = planStudy(choices, sheet, { method: 'recall', replacement: command.replacement, acceptFatigue: command.acceptFatigue })
  if (!patch) return
  return { ...hero, choices: { ...choices, ...patch }, ...(patch.tracking?.fatigue === 5 && { fallen: true as const }) }
}

export function prepareSpellbook(party: PartySave, command: SpellbookCommand): PartySave | undefined {
  const room = party.exploration
  const inside = room && !room.outside
  if (party.battle || party.road?.pending || inside &&
    (room.check || room.trap || room.tracking || room.knock || room.pickpocket || room.collapse)) return
  const member = party.heroes.find(h => h.id === command.hero)
  const hero = member && changeSpellbook(member, command)
  if (!hero) return
  const updated = inside && hero.fallen ? { ...hero, dungeonDeathDawn: nextLeagueDawn(party.elapsedShifts) } : hero
  return { ...party, heroes: party.heroes.map(h => h === member ? updated : h) }
}
