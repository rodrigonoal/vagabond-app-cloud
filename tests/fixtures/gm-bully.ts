import { battleFixture } from './gm-battle'
import { legacyIdentity } from '@vagabond/domain/appearance'
import { changeGrapple, type GrappleChange } from '@vagabond/domain/gm-grapple'
import type { GmTable } from '@vagabond/domain/gm-table'

export const board = (table: GmTable) => table.sessions[0].encounters[0]
export const grip = (table: GmTable, mode: GrappleChange['mode'], target = 2) =>
  changeGrapple(table, 1, 1, { by: 1, target, mode })
export function bullyTable() {
  const { table, hero, encounter } = battleFixture()
  Object.assign(hero.combat!, {
    perks: ['bully'], brawl: 9, size: 1,
    sprite: { ...legacyIdentity('Humano'), right: 'sword', left: 'shield', armor: 'medium' },
  })
  encounter.tokens = encounter.tokens.filter(t => t.id <= 3)
  encounter.enemies.length = 2
  Object.assign(encounter.enemies[1], { name: 'Alvo', goblinRole:'warrior', armor: 1, profileId: 'goblin' })
  Object.assign(encounter.tokens[2], { x: 2, y: 3, name: 'Alvo', width: 1, height: 1, footprint: undefined })
  return table
}
