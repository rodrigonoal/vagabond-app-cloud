import { newEncounter } from '@vagabond/domain/gm-table'
import { beginLeagueBattle } from '../../apps/web/src/ruinous-league/combat-round'
import { placeLeagueEnemy } from '../../apps/web/src/ruinous-league/enemy-placement'
import { readyParty } from '../../apps/web/src/ruinous-league/ready-party'

export function reinforcementBattle(profile: string, seed = 21) {
  const party = readyParty()
  const heroes = [0, 3].map((index, i) => ({ id: i + 1, choices: party[index].hero }))
  const room = newEncounter(1, 'Pátio')
  room.heroIds = [1, 2]
  room.tokens = heroes.map(({ choices, id }) => ({ id, name: choices.name, x: 2, y: id + 1,
    kind: 'hero', color: 'green', symbol: 'initials', heroId: id }))
  const { encounter } = placeLeagueEnemy(room, { ...room.tokens[0], x: 3 }, profile)!
  const battle = beginLeagueBattle(encounter, heroes, seed)!
  return { version: 1 as const, heroes, elapsedShifts: 2, distanceFromTown: 8, battle }
}

export function stickyBattle(seed = 11000) {
  const save = reinforcementBattle('gelatinous-cube', seed)
  save.heroes[0].choices.weapons = []
  save.battle.heroes[0].choices.weapons = []
  return save
}
