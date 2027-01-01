import { beginLeagueBattle } from '../../apps/web/src/ruinous-league/combat-round'
import { placeLeagueEnemy } from '../../apps/web/src/ruinous-league/enemy-placement'
import { advancedPlayClass } from './class-play'
import { savedExploration } from './league-exploration'

export function stoneParty(where: 'road' | 'room' | 'combat') {
  const party = savedExploration(true)
  const exploration = party.exploration!
  const room = exploration.rooms[0]
  const wizard = advancedPlayClass('wizard', 1)
  party.heroes[0].choices = { ...wizard, name: 'Nara', spells: { ...wizard.spells, 'class-1': 'enflesh' },
    tracking: { ...wizard.tracking, relicSlots: { 'golden-needle': 1 }, inventory: [{ id: 'golden-needle', quantity: 1, carried: 1 }] } }
  room.tokens[0].name = 'Nara'
  room.heroIds.push(2)
  room.tokens.push({ ...room.tokens[0], x: 1, y: 2, id: 9, heroId: 2, name: 'Lia' })
  party.heroes.push({ id: 2, stoneCurse: { endsCondition: true }, choices: { ...advancedPlayClass('vanguard', 1), name: 'Lia',
    tracking: { hp: 3, conditions: [{ id: 'incapacitated', note: '' }] } } })
  if (where === 'road') return party
  exploration.outside = undefined
  exploration.visited = [1]
  if (where === 'combat') {
    const { encounter } = placeLeagueEnemy(room, { ...room.tokens[0], x: 4 }, 'archer')!
    party.battle = beginLeagueBattle(encounter, party.heroes, 21)!
    party.heroes = party.battle.heroes
  }
  return party
}
