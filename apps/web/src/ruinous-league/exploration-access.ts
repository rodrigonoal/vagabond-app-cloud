import { deriveCharacter } from '@vagabond/domain/character'
import { gmImmobile } from '@vagabond/domain/gm-movement'
import { linkedToken } from '@vagabond/domain/gm-table'
import { currentResources, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { leagueDoorCanReach } from './doors'
import type { PartySave } from './party-save'

export function explorationActorAt(party: Pick<PartySave, 'heroes' | 'exploration' | 'battle' | 'road'>, token: number, id: number) {
  const exploration = party.exploration
  if (!exploration || exploration.outside || exploration.collapse || exploration.check || exploration.trap || party.battle || party.road?.pending) return
  const room = exploration.rooms.find(({ id }) => id === exploration.current)
  const marker = room?.tokens.find((entry) => entry.id === token && entry.publication?.visible !== false)
  const actor = room && linkedToken(room, { type: 'hero', id })
  const hero = party.heroes.find((member) => member.id === id && !member.fallen)
  if (!room || !marker || !actor || !hero || !leagueDoorCanReach(room, actor, marker)) return
  const sheet = deriveCharacter(hero.choices)
  const { active } = sheetConditionEffects(sheet, hero.choices.tracking)
  if (!currentResources(sheet, hero.choices.tracking).hp || gmImmobile([...active])) return
  return { hero, sheet }
}
