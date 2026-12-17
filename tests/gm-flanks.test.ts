import { it, expect } from 'vitest'
import { gmFlankers, gmBattleFlanks, gmAttackFlank, gmFlankVulnerable } from '@vagabond/domain/gm-size'
import { gmHeroActions, gmCreatureActions } from '@vagabond/domain/gm-action-range'
import { gmResolutionRecipients, newGmResolution, gmResolveEncounterStrike } from '@vagabond/domain/gm-resolution'
import { reviewStrike, startStrike } from '@vagabond/domain/gm-offense'
import { projectGmScene, initialGmPresentationSettings } from '@vagabond/domain/gm-presentation'
import { battleFixture } from './fixtures/gm-battle'

function formation() {
  const { encounter: board, hero, ally, table, creature } = battleFixture()
  const [a, b, t, c] = board.tokens
  board.tokens = [a, b, t]
  for (const token of board.tokens) token.publication = { visible: true, showConditions: true }
  Object.assign(a, { x: 2, y: 3, size: 'medium' })
  Object.assign(b, { x: 2, y: 2, size: 'medium' })
  Object.assign(t, { x: 3, y: 3, size: 'medium' })
  const heroes = table.heroes
  const participants = () =>
    gmBattleFlanks(board, heroes)
      .get(t.id)
      ?.map((p) => p.id)
      .sort()
  return { a, b, t, c, hero, ally, heroes, board, creature, participants }
}
it('uses Close and individual size, including a same-side diagonal pair and a third ally', () => {
  const { board, heroes, a, b, c, t, participants } = formation()
  expect(participants()).toEqual([1, 7])
  t.size = 'large'
  expect(participants()).toEqual([1, 7])
  a.size = 'small'
  expect(participants()).toBeUndefined()
  t.width = 2
  Object.assign(c, { x: 5, y: 2, side: 'party', size: 'medium' })
  board.tokens.push(c)
  expect(participants()).toEqual([c.id, b.id])
  a.size = 'medium'
  expect(participants()).toHaveLength(3)
  b.side = 'neutral'
  c.x = 6
  expect(gmFlankers(board, t, heroes)).toEqual([])
  expect(participants()).toBeUndefined()
})
it('recomputes on defeat, elevation and changes to a proposed copy without committing it', () => {
  const { board, heroes, ally, t, a, b, creature, participants } = formation()
  const copy = { ...board, tokens: board.tokens.map((p) => (p === a ? { ...p, x: 0 } : p)) }
  expect(gmBattleFlanks(copy, heroes).size).toBe(0)
  expect(participants()).toHaveLength(2)
  ally.hp = 0
  expect(participants()).toBeUndefined()
  ally.hp = 1
  creature.hp = 0
  expect(participants()).toBeUndefined()
  creature.hp = 1
  board.relief = [{ x: b.x, y: b.y, level: 2, material: 'stone', walkable: true, rim: 'stairs' }]
  expect(gmFlankers(board, t, heroes)).toEqual([])
  expect(participants()).toBeUndefined()
})
it('projects only visible qualifying pairs, respecting condition and name disclosure', () => {
  const { board, heroes, t, b, c } = formation()
  const scene = (conditions = true) =>
    projectGmScene({ encounter: board, heroes }, { ...initialGmPresentationSettings, conditions }, 'pt')
  const flank = () => scene().tokens.find((p) => p.id === t.id)?.flank
  expect(flank()?.by.sort()).toEqual([1, 7])
  b.publication = { visible: false }
  expect(flank()).toBeUndefined()
  board.tokens.push({
    ...c,
    x: 4,
    y: 3,
    side: 'party',
    size: 'medium',
    publication: { visible: true, showName: false },
  })
  expect(flank()?.by.sort()).toEqual([1, c.id])
  expect(scene(false).tokens.some((p) => p.flank)).toBe(false)
  t.publication = { visible: true, showConditions: false }
  expect(flank()).toBeUndefined()
})
it('adds two once per attack and preserves player reports and manual final damage', () => {
  const { board, heroes, hero, creature, b } = formation()
  const action = gmHeroActions(hero, 'remote').find((a) => a.id === 'weapon-0')!
  const draft = startStrike({ type: 'hero', id: hero.id }, action, 'remote', hero)
  draft.targets = [{ type: 'creature', id: creature.id, name: creature.name }]
  draft.parts = [
    { type: 'slash', raw: 4 },
    { type: 'cold', raw: 1 },
  ]
  const row = () => reviewStrike(board, heroes, draft)!.results[0]
  expect(row().unresolved).toBe(true)
  draft.roll = 13
  expect(row()).toMatchObject({ damage: 5, next: 4, vulnerable: true })
  draft.targets[0].final = 1
  expect(row().next).toBe(8)
  draft.targets[0].final = undefined
  b.x = 0
  expect(row().damage).toBe(3)
  draft.roll = 1
  expect(row().damage).toBe(0)
})
it('keeps Bravado attack-specific, and Situational Awareness separate from damage', () => {
  const { board, heroes, hero, a, t, b, c, participants } = formation()
  b.x = 0
  hero.combat!.perks.push('bravado', 'situational-awareness')
  expect(gmFlankVulnerable(hero)).toBe(false)
  expect(gmAttackFlank(board, heroes, a, t)).toEqual([a])
  expect(participants()).toBeUndefined()
  board.tokens.push({ ...c, x: 2, y: 4 })
  expect(gmAttackFlank(board, heroes, a, t)).toEqual([])
  const action = gmCreatureActions(board.enemies[0]).find((act) => act.kind === 'melee')!
  const target = gmResolutionRecipients(board, heroes, 1).find((r) => r.type === 'hero' && r.id === hero.id)!
  const draft = { ...newGmResolution(action, 'strike'), target, outcome: 'fail' as const, rawDamage: 3, armor: 0 }
  const apply = () => gmResolveEncounterStrike(board, heroes, 1, draft, action)?.hero
  expect(apply()?.hp).toBe(3)
  board.tokens.pop()
  expect(apply()?.hp).toBe(5)
})
it('matches individual checks throughout a crowded, mixed-size board', () => {
  const { board, t, heroes } = formation()
  board.tokens = Array.from({ length: 180 }, (_, i) => ({
    ...t,
    id: i + 100,
    x: i % 15,
    y: Math.floor(i / 15),
    size: i % 5 ? 'medium' : 'large',
    side: i % 2 ? 'opposition' : 'party',
  }))
  const groups = gmBattleFlanks(board, heroes)
  expect(groups.size).toBeGreaterThan(100)
  for (const p of board.tokens) expect(new Set(groups.get(p.id))).toEqual(new Set(gmFlankers(board, p, heroes)))
})
