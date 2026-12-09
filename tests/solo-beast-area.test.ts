import { afterEach, describe, expect, it, vi } from 'vitest'
import { gmSetHeroBeastForm } from '@vagabond/domain/gm-size'
import { linkedToken, newEncounter, placeParticipant } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmEnemy } from '@vagabond/domain/gm-table'
import { deriveCharacter } from '@vagabond/domain/character'
import { beastAreaCells, beastAreaEnemyDamage, beastAreaHeroLosses, beastAreaTargets, rollBeastArea } from '../apps/web/src/solo/beast-area'
import type { BeastAreaDraft } from '../apps/web/src/solo/beast-area'
import { advance } from '../apps/web/src/solo/engine'
import type { Command } from '../apps/web/src/solo/engine'
import { decodeCommand, replay } from '../apps/web/src/solo/library'
import { canTakeHeroAction, finishCriticalAction, isOpposition } from '../apps/web/src/solo/opposition'
import { castResources } from '../apps/web/src/solo/spell-cast'
import type { HeroLink } from '../apps/web/src/solo/PlayArea'
import { advancedPlayClass } from './fixtures/class-play'

const choices = { ...advancedPlayClass('druid', 8), name: 'Iria' }
const sheet = deriveCharacter(choices)
const hero: HeroLink = { id: 'iria', name: 'Iria', level: 8, heroClass: 'druid', hp: 12, maxHp: 12, mana: 8, luck: 3, speed: 30,
  fatigue: 0, casting: { sheet, resources: castResources(sheet, choices) }, skills: sheet.skillList, inventory: choices }
const ally: HeroLink = { ...hero, id: 'lia', name: 'Lia', heroClass: 'magus', armor: 1, saves: { fortitude: 12, reflex: 12, will: 12 } }
const enemy = (id: number, profileId = 'goblin'): GmEnemy => ({
  id, profileId, name: 'Alvo ' + id, hp: 30, maxHp: 30, armor: 2, morale: 8, conditions: [], attacks: '',
})
const combat: Command[] = [{ type: 'link', hero: hero.id }, { type: 'link', hero: ally.id }, { type: 'begin', id: 'settle' },
  { type: 'roll', face: 1 }, { type: 'confirm' }, { type: 'begin', id: 'travel', target: 'crossing', navigator: hero.id, speed: 35, pace: 'normal' },
  { type: 'confirm' }, { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [1, 2] }, { type: 'confirm' },
  { type: 'begin', id: 'event', target: 'encounter' }, { type: 'roll', face: 1 }]
const put = (board: GmEncounter, id: number, type: 'hero' | 'creature', x: number, y: number) => placeParticipant(board, { id, type }, x, y)
const scene = (enemies: GmEnemy[]) => ({ ...newEncounter(1), heroIds: [1, 2], enemies, time: { round: 1, scene: 0, shift: 0 } })
const shaped = (board: GmEncounter, profileId: string) => gmSetHeroBeastForm(board, 1, { profileId, variant: 0, continual: true, ownActions: false, usesCastingSkill: true })
const rng = (...faces: number[]) => vi.spyOn(Math, 'random').mockImplementation(() => faces.shift() ?? .5)

afterEach(() => vi.restoreAllMocks())

describe('Ações em área das feras', () => {
  it('resolves a 10-foot cone behind walls and applies separate Endure saves from shared gas damage', () => {
    const board = shaped(put(put(put(scene([enemy(1)]), 1, 'hero', 3, 3), 1, 'creature', 4, 3), 2, 'hero', 5, 3), 'beetle-bombardier')
    const draft: BeastAreaDraft = { actor: 1, kind: 'gas', point: { x: 7, y: 3 }, chosen: [] }
    expect(beastAreaCells(board, draft)).toContainEqual({ x: 5, y: 3 })
    expect(beastAreaTargets(board, draft, { round: 1, spent: {}, terrain: { '4,3': 'wall' } }, [hero, ally])).toEqual([])
    rng(.3, .7, .9, .9)
    const attempt = rollBeastArea(board, draft, 'beast-gas', [hero, ally])!
    expect(attempt.check).toMatchObject({ skill: 'survival', d20: 7 })
    expect(attempt.saves[0]).toMatchObject({ d20: 15, difficulty: 12, armor: 1 })
    expect(attempt.dice).toEqual([6, 6])
    expect(attempt.savagery).toBe(2)
    expect(beastAreaHeroLosses(board, attempt)).toEqual([{ actor: 2, hp: 12, nextHp: 6, luck: 3, loseFocus: false }])
    expect(beastAreaEnemyDamage({ ...attempt, check: { ...attempt.check!, difficulty: 12 } }, board.enemies[0]!, 2)).toBe(5)
    expect(beastAreaEnemyDamage({ ...attempt, check: { ...attempt.check!, difficulty: 12, d20: 1 } }, board.enemies[0]!, 2)).toBe(0)
  })

  it('uses the winter wolf footprint, optional targets, cold armor and immunity from the current form', () => {
    const map = put(put(put(put(scene([enemy(1), enemy(2, 'wolf-winter')]), 1, 'hero', 4, 4), 2, 'hero', 2, 4),
      1, 'creature', 5, 4), 2, 'creature', 5, 3)
    const board = shaped(map, 'wolf-winter')
    const targets = [1, 2].map(id => linkedToken(board, { type: 'creature', id })!.id)
    const draft = { actor: 1, kind: 'frost', chosen: [targets[1]!] } satisfies BeastAreaDraft
    rng(.9, .9, .9)
    const withImmunity = rollBeastArea(board, draft, 'beast-frost', [hero, ally])!
    expect(withImmunity.creatures).toEqual([targets[1]])
    expect(withImmunity.dice).toHaveLength(6)
    expect(withImmunity.savagery).toBe(0)
    expect(beastAreaEnemyDamage(withImmunity, board.enemies[1]!, 2)).toBe(0)
    vi.restoreAllMocks()
    rng(.9, .01, .5, .5, .5, .5, .5, .5)
    const multi = { ...draft, chosen: [targets[0]!, linkedToken(board, { type: 'hero', id: 2 })!.id] }
    const attempt = rollBeastArea(board, multi, 'beast-review', [hero, { ...ally, heroClass: 'druid' }])!
    expect(attempt.saves[0]).toMatchObject({ perDie: 2, hp: 12, armor: 1 })
    expect(beastAreaHeroLosses(board, attempt)[0]).toMatchObject({ nextHp: 7, loseFocus: true })
    expect(rollBeastArea(board, { ...draft, chosen: [999] }, 'beast-invalid', [hero, ally])).toBeUndefined()
  })

  it('resolves each critical save independently and queues their free Actions without spending normal Actions', () => {
    const withThird = { ...scene([enemy(1)]), heroIds: [1, 2, 3] }
    const board = shaped(put(put(put(put(withThird, 1, 'hero', 3, 3), 2, 'hero', 4, 3), 3, 'hero', 5, 3),
      1, 'creature', 9, 3), 'beetle-bombardier')
    const draft: BeastAreaDraft = { actor: 1, kind: 'gas', point: { x: 7, y: 3 }, chosen: [] }
    rng(.99, .99, .9, .9)
    const attempt = rollBeastArea(board, draft, 'beast-critical', [hero, ally, { ...ally, id: 'isa' }])!
    const start: Command[] = [...combat.slice(0, 2), { type: 'link', hero: 'isa' }, ...combat.slice(2),
      { type: 'tactical', board }, { type: 'beastAreaCheck', attempt }]
    const roll = replay(start)
    const apply: Command = { type: 'beastAreaApply', key: attempt.key }
    expect(advance(roll, apply)).toBeUndefined()
    const [first, second] = attempt.saves.map(save => save.token)
    const pick = (target: number, benefit: 'action' | 'luck') =>
      decodeCommand({ type: 'beastSaveCritical', key: attempt.key, target, benefit })!
    const choices = [pick(first!, 'action'), pick(second!, 'action')]
    const resolved = replay([...start, ...choices, apply]).pending!
    const opposition = resolved.opposition!
    expect(opposition.turn).toMatchObject({ reaction: 2, reactionQueue: [3] })
    expect(resolved.tactical?.acted?.heroIds).toEqual([1])
    expect(isOpposition(opposition, resolved.tactical!)).toBe(true)
    expect(canTakeHeroAction(resolved.tactical!, opposition, 2)).toBe(true)
    expect(canTakeHeroAction(resolved.tactical!, opposition, 3)).toBe(false)
    const remaining = finishCriticalAction(opposition, 2)
    expect(remaining?.turn?.reaction).toBe(3)
    expect(finishCriticalAction(remaining, 3)?.turn).toBeUndefined()
    const luck = replay([...start, choices[0]!, pick(second!, 'luck')]).pending!.beastArea!
    expect(beastAreaHeroLosses(board, luck)).toEqual([
      { actor: 2, hp: 12, nextHp: 12, luck: 3, loseFocus: false, react: true },
      { actor: 3, hp: 12, nextHp: 6, luck: 3, nextLuck: 4, loseFocus: false },
    ])
  })

  it('keeps Ward tied to the affected target and the selected critical benefit', () => {
    const board = shaped(put(put(scene([enemy(1)]), 1, 'hero', 3, 3), 1, 'creature', 4, 3), 'beetle-bombardier')
    const draft: BeastAreaDraft = { actor: 1, kind: 'gas', point: { x: 7, y: 3 }, chosen: [] }
    rng(.99, .9, .9)
    const attempt = rollBeastArea(board, draft, 'beast-ward', [hero, ally])!
    const rolled = replay([...combat, { type: 'tactical', board }, { type: 'beastAreaCheck', attempt }])
    const source = 'cast-ward-test'
    const base = { ...rolled, pending: { ...rolled.pending!, roundWards: { round: 1, heroes: [], enemies: [1],
      sources: [{ key: source, actor: 2, heroes: [], enemies: [1] }] } } }
    const target = attempt.creatures[0]!
    const ward = decodeCommand({ type: 'wardReact', source, skill: 'arcana', amount: 1, circumstance: 'normal',
      reaction: { actor: 2, source, skill: 'arcana', amount: 1, mana: 1, difficulty: 10, face: 19, modifier: 0, dice: [6] },
      hit: { type: 'beast', key: attempt.key, target, critical: 'luck' } })!
    const protectedState = advance(base, ward)!
    expect(advance(protectedState, ward)).toBeUndefined()
    expect(advance(protectedState, { type: 'beastAreaApply', key: attempt.key, critical: 'damage' })).toBeUndefined()
    const result = advance(protectedState, { type: 'beastAreaApply', key: attempt.key, critical: 'luck' })!
    expect(result.pending?.tactical?.enemies[0]?.hp).toBe(25)
  })

  it('replays the set of rolls, spends the feral action and requires the stored recharge roll', () => {
    const board = shaped(put(put(scene([enemy(1)]), 1, 'hero', 3, 3), 1, 'creature', 4, 3), 'beetle-bombardier')
    const draft = { actor: 1, kind: 'gas', point: { x: 7, y: 3 }, chosen: [] } satisfies BeastAreaDraft
    rng(.9, .9, .9)
    const attempt = rollBeastArea(board, draft, 'beast-replay', [hero, ally])!
    expect(attempt.dice).toEqual([6, 6])
    const start = decodeCommand(JSON.parse(JSON.stringify({ type: 'beastAreaCheck', attempt })))!
    const history: Command[] = [...combat, { type: 'tactical', board }, start]
    const rolled = replay(history)
    expect(advance(rolled, { type: 'tactical', board })).toBeUndefined()
    const base = { ...rolled, pending: { ...rolled.pending!, polymorph: [{ actor: 1, duration: { key: 'cast-form', round: 1, continual: true as const }, feralRound: 1 }] } }
    const applied = advance(base, { type: 'beastAreaApply', key: attempt.key })!
    expect(applied.pending?.beastArea).toBeUndefined()
    expect(applied.pending?.polymorph?.[0]?.feralRound).toBeUndefined()
    expect(applied.pending?.tactical?.enemies[0]?.hp).toBe(18)
    expect(applied.pending?.beastRecharges?.[0]?.die).toBe(6)
    const next = { ...applied.pending!.tactical!, time: { ...board.time, round: 2 } }
    expect(advance(applied, { type: 'tactical', board: next })).toBeUndefined()
    expect(advance(applied, { type: 'tactical', board: next, beastRechargeFaces: [1] })?.pending?.beastRecharges?.[0]?.die).toBe(4)
  })
})
