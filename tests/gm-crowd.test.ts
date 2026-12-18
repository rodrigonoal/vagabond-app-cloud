import { describe, expect, it } from 'vitest'
import { ancestries } from '@vagabond/rulebook/people'
import { deriveCharacter } from '@vagabond/domain/character'
import { gmHeroCombat } from '@vagabond/domain/gm-hero-combat'
import { gmHeroActions } from '@vagabond/domain/gm-action-range'
import { planStrike, startStrike } from '@vagabond/domain/gm-offense'
import { gmTrackTurns } from '@vagabond/domain/gm-movement'
import { gmBackup, readGmBackup, newEncounter } from '@vagabond/domain/gm-table'
import { initialGmPresentationSettings, projectGmScene } from '@vagabond/domain/gm-presentation'
import {
  citizens,
  chooseName,
  cultures,
  groups,
  namePool,
  populate,
  populationCells,
} from '@vagabond/domain/gm-population'
import { jobs, validCivilian } from '@vagabond/domain/gm-civilian'
import { idleClock, idleBlocked, idleProfile } from '../apps/web/src/art/idle-profile'
import { advancedPlayClass } from './fixtures/class-play'
import { battleFixture } from './fixtures/gm-battle'
import { crowdFixture, scenes } from './fixtures/gm-crowd'
import type { Origin } from '@vagabond/domain/appearance'

describe('crowds', () => {
  it('covers the playable catalog in each naming mode', () => {
    expect(Object.keys(cultures).sort()).toEqual(ancestries.map((a) => a.id).sort())
    for (const key of Object.keys(cultures) as Origin[]) {
      expect(namePool(key).size, key).toBeGreaterThanOrEqual(100)
      for (const gender of ['neutral', 'masculine', 'feminine'] as const)
        expect(chooseName(key, gender, 7, new Set())).toBeTruthy()
      for (const job of Object.keys(jobs) as (keyof typeof jobs)[]) {
        const batch = citizens(newEncounter(1), { seed: 46, ancestry: key, count: 6, job })
        for (const c of batch) expect(validCivilian(c.civilian), JSON.stringify(c)).toBe(true)
      }
    }
  })
  it('creates stable records, resolves collisions and persists whole groups', () => {
    const { board, table } = crowdFixture('tavern')
    const options = { seed: 17, count: 60, job: 'local' } as const
    const people = citizens(board, options)
    const b = populate(board, people)
    expect(populate(board, citizens(board, options))).toEqual(b)
    expect(new Set(b.enemies.map((e) => e.name)).size).toBe(60)
    const r = citizens(b, options)
    expect(r[0].name).not.toBe(people[0].name)
    expect(r[0].civilian).toEqual(people[0].civilian)
    expect(new Set(b.tokens.filter((t) => t.enemyId).map((t) => [t.x, t.y].join())).size).toBe(60)
    for (const preset of Object.keys(groups) as (keyof typeof groups)[])
      expect(citizens(b, { ...options, preset })).toHaveLength(60)
    table.sessions[0].encounters[0] = b
    expect(readGmBackup(gmBackup(table))?.sessions[0].encounters[0].enemies).toEqual(b.enemies)
    b.enemies[0].civilian!.portrait.ancestry = 'invalid'
    expect(readGmBackup(gmBackup(table))).toBeFalsy()
  })
  it('protects walls, water, doorways, furniture, occupants and isolated levels', () => {
    for (const id of Object.keys(scenes) as (keyof typeof scenes)[])
      expect(populationCells(crowdFixture(id).board).length).toBeGreaterThan(15)
    const b = newEncounter(1)
    b.relief = [{ x: 3, y: 3, level: 2, material: 'stone' }]
    const base = { name: '', kind: 'object', symbol: 'box', color: 'ink', y: 2 } as const
    b.tokens = [
      { ...base, id: 1, x: 1, terrain: 'water' },
      { ...base, id: 2, x: 2, scenery: 'table' },
      { ...base, id: 3, x: 3, terrain: 'wall' },
      { ...base, id: 4, x: 4, door: 'open' },
      { ...base, id: 5, x: 6, kind: 'npc' },
    ]
    const pts = populationCells(b)
    expect(pts).not.toContainEqual({ x: 3, y: 3 })
    for (const x of [1, 2, 3, 4, 5, 6]) expect(pts).not.toContainEqual({ x, y: 2 })
    expect(populate(b, citizens(b, { seed: 1, count: 5 }), { start: { x: 1, y: 2 }, end: { x: 4, y: 2 } })).toBe(b)
  })
  it('projects only the chosen disguise without private data', () => {
    const b = newEncounter(1)
    const e = populate(b, citizens(b, { seed: 8, count: 1, preset: 'captain' }))
    const project = () =>
      JSON.stringify(projectGmScene({ encounter: e, heroes: [] }, initialGmPresentationSettings, 'pt'))
    expect(project()).not.toMatch(/ratman|whiskers|Ricardo|revealed|civilianSeed|occupation|Rixa/i)
    expect(project()).toContain('captain')
    e.enemies[0].civilian!.revealed = true
    expect(project()).toContain('whiskers')
  })
})
it('uses independent phases, tracks flight and respects impairments', () => {
  expect(new Set(Array.from({ length: 20 }, (_, i) => idleClock(i, 'breath').offset)).size).toBe(20)
  expect(idleProfile('harpy', false)).toBe('breath')
  expect(idleProfile('harpy', true)).toBe('medium')
  expect(idleProfile('human', true)).toBe('hover')
  expect(idleProfile('skeleton', false)).toBe('still')
  expect(idleBlocked([], 0)).toBe(true)
  for (const s of ['unconscious', 'restrained', 'paralyzed', 'incapacitated'] as const)
    expect(idleBlocked([s])).toBe(true)
})
it('offers the Ratman bite after damage, once per turn, independently of occupied hands', () => {
  const { table, hero, encounter: b } = battleFixture()
  const draft = { ...advancedPlayClass('rogue', 1), ancestry: 'ratman' }
  const sheet = deriveCharacter(draft)
  expect(sheet.ancestry).toMatchObject({ homebrew: true, size: 'Médio', type: 'Criptídeo' })
  expect(sheet.countPerk('skirmisher')).toBe(1)
  hero.combat = gmHeroCombat(sheet)
  expect(hero.combat.ignoresReflexHinder).toBe(true)
  const action = gmHeroActions(hero, 'remote').find((a) => a.names[1] === 'Filthy Bite')!
  expect(action.detail?.[0]).toBe('d4')
  const s = startStrike({ type: 'hero', id: hero.id }, action, 'remote', hero)
  s.outcome = 'pass'
  s.targets = [{ type: 'creature', id: 1, name: 'Goblin' }]
  s.parts = [{ type: 'pierce', raw: 4 }]
  const apply = (t: typeof table) => planStrike(t, 1, t.sessions[0].encounters[0], s)!.next
  expect(apply(table).sessions[0].encounters[0].enemies[0].conditions).toEqual([])
  s.infect = true
  s.parts[0].raw = 1
  expect(apply(table).sessions[0].encounters[0].enemies[0].conditions).toEqual([])
  s.parts[0].raw = 4
  const next = apply(table),
    after = next.sessions[0].encounters[0]
  expect(after.enemies[0].conditions).toContain('sickened')
  expect(after.enemies[0].effects?.[0]).toMatchObject({ die: 4 })
  expect(after.tokens[0].biteSpent).toBe(true)
  expect(apply(next).sessions[0].encounters[0].enemies[0].effects).toHaveLength(1)
  expect(readGmBackup(gmBackup(next))).toBeTruthy()
  expect(gmTrackTurns(after, true, true).tokens[0].biteSpent).toBeUndefined()
  expect(b.tokens[0].biteSpent).toBeUndefined()
})
