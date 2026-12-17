import { presentationFixture } from './gm-presentation'
import { gmCreatureFootprint } from '@vagabond/domain/gm-size'
import type { GmHero } from '@vagabond/domain/gm-table'

export function battleFixture() {
  const fixture = presentationFixture()
  const { hero, creature, encounter, table } = fixture
  delete encounter.underlay
  encounter.surface = 'stone'
  encounter.overlays = []
  encounter.tokens.length = 1
  encounter.enemies = []
  hero.conditions = []
  hero.heroClass = 'Mago'
  hero.hp = 8
  hero.mana = hero.maxMana = 10
  hero.level = 4
  hero.cloudHeroId = '00000000-0000-4000-8000-000000000001'
  hero.combat = {
    classId: 'wizard',
    castMax: 6,
    castCheck: { names: ['Arcana', 'Arcana'], difficulty: 10 },
    attacks: [{ names: ['Espada', 'Sword'], damage: 'd8 + 1', range: 5, difficulty: 11, crit: 19 }],
    spells: ['burn', 'freeze', 'zap', 'cure', 'hymn', 'missile', 'fear'],
    perks: [],
    modes: [],
    luck: 1,
    fatigue: 0,
    modifiers: [],
  }
  const ally: GmHero = {
    ...hero,
    id: 2,
    name: 'Lia',
    cloudHeroId: undefined,
    hp: 3,
    conditions: ['blinded', 'sickened'],
    combat: undefined,
  }
  table.heroes.push(ally)
  encounter.heroIds.push(ally.id)
  Object.assign(encounter.tokens[0], { x: 3, y: 3 })
  encounter.tokens.push({ ...encounter.tokens[0], id: 7, heroId: 2, x: 2, y: 5 })
  const lineup = [
    ['goblin', 'Goblin', 4, 3],
    ['elemental-fire', 'Elemental', 5, 4],
    ['golem-iron', 'Ferro', 5, 1],
    ['troll', 'Troll', 7, 3],
    ['mage-fire', 'Piromante', 2, 1],
  ] as const
  for (const [index, [profileId, name, x, y]] of lineup.entries()) {
    const id = index + 1
    const enemy = {
      ...creature,
      ...(profileId === 'goblin' && { goblinRole: 'warrior' as const }),
      id,
      profileId,
      name,
      hp: 9,
      maxHp: 18,
      armor: 2,
      conditions: [],
      notes: '',
      attacks: '',
    }
    encounter.enemies.push(enemy)
    encounter.tokens.push({
      id: id + 1,
      enemyId: id,
      x,
      y,
      name,
      kind: 'enemy',
      symbol: 'skull',
      color: 'red',
      ...gmCreatureFootprint(enemy),
    })
  }
  return { ...fixture, ally, creature: encounter.enemies[0] }
}
