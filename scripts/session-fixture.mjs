// Both session probes use the same validated tavern, sources and target.
import { party } from '../tests/fixtures/gm-expedition.ts'
import { tavernEncounter } from '../tests/fixtures/legacy-tavern.ts'
import { initialGmTable, gmBackup, readGmBackup } from '@vagabond/domain/gm-table'

export function sessionFixture(lit) {
  const table = initialGmTable()
  table.heroes = party()
  const board = tavernEncounter(1, table.heroes, false)
  if (lit) {
    board.lighting = {
      profile: 'tavern',
      level: 'atmospheric',
      ambient: 'dark',
      points: [
        { x: 3, y: 5, light: { id: 'fixture', on: true, squares: 6, color: '#ffb043', appearance: 'orb' } },
        { x: 10, y: 7, light: { id: 'fixture', on: true, squares: 6, color: '#63bbff', appearance: 'orb' } },
      ],
    }
    board.tokens.find((t) => t.scenery === 'fireplace').lights = [{ id: 'fixture', band: 'near', on: true }]
  }
  table.sessions[0].encounters[0] = board
  const enemy = board.tokens.find((t) => t.kind === 'enemy')
  Object.assign(
    board.enemies.find((t) => t.id === enemy.enemyId),
    { hp: 7, maxHp: 12 },
  )
  if (!readGmBackup(gmBackup(table))) throw Error('Invalid session fixture')
  return { table, board, enemy }
}
