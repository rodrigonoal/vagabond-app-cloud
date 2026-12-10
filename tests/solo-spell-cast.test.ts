import { afterEach, describe, expect, it, vi } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import { linkedToken, newEncounter, placeParticipant } from '@vagabond/domain/gm-table'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { advance } from '../apps/web/src/solo/engine'
import type { Command } from '../apps/web/src/solo/engine'
import { decodeCommand, replay } from '../apps/web/src/solo/library'
import { applyCastToBoard, applyCastToSheet, castHarm, castSkills, newCastDraft, prepareCast, rollCast, rollCastDamage, validCastDamage } from '../apps/web/src/solo/spell-cast'
import type { CastDraft } from '../apps/web/src/solo/spell-cast'
import { buyer } from './fixtures/purchases'

const wizard = {
  ...buyer, heroClass: 'wizard', name: 'Iria', trainings: { 0: 'brawl', 1: 'detect' },
  spells: { 'class-1': 'burn', 'class-2': 'ward', 'class-3': 'cure', 'class-4': 'gust' },
  tracking: { hp: 4, mana: 4, luck: 4 },
}
const round: GmEncounter = { ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 },
  enemies: [1, 2, 3].map(id => ({ id, name: 'Goblin ' + id, profileId: 'goblin', hp: 10, maxHp: 10, armor: id, morale: 8, conditions: [], attacks: '' })),
}
const place = (board: GmEncounter, type: 'hero' | 'creature', id: number, x: number, y: number) => placeParticipant(board, { id, type }, x, y)
const board = place(place(place(place(place(round, 'hero', 1, 1, 3), 'hero', 2, 9, 8), 'creature', 1, 3, 3), 'creature', 2, 4, 4), 'creature', 3, 3, 6)
const token = (id: number, type: 'hero' | 'creature' = 'creature') => linkedToken(board, { id, type })!.id
const burn: CastDraft = { ...newCastDraft(1, 'burn'), skill: 'arcana', delivery: 'cone', mode: 'both', point: { x: 5, y: 3 } }

afterEach(() => vi.restoreAllMocks())

describe('Conjuração direta no tabuleiro da Mesa Solo', () => {
  it('limita o cone aos marcadores dentro da área, salva a rolagem e aplica dano uma vez por alvo', () => {
    const plan = prepareCast(board, burn, wizard)!
    expect(plan).toMatchObject({ price: 3, skill: 'arcana', dice: { count: 1, sides: 6 },
      targets: [{ token: token(1), relation: 'ordinary' }, { token: token(2), relation: 'ordinary' }] })
    vi.spyOn(Math, 'random').mockReturnValueOnce(.92).mockReturnValueOnce(.84)
    const cast = rollCast('cast-cone', plan)
    expect(cast.d20).toEqual([19])
    const recorded = rollCastDamage(cast)
    expect(recorded.dice).toEqual([[6]])
    expect(validCastDamage(cast, recorded)).toBe(true)
    expect(validCastDamage(cast, { ...recorded, dice: [[6, 6]] })).toBe(false)
    const commands: Command[] = [{ type: 'link', hero: 'iria' }, { type: 'link', hero: 'lia' }, { type: 'begin', id: 'settle' },
      { type: 'roll', face: 1 }, { type: 'confirm' },
      { type: 'begin', id: 'travel', target: 'crossing', navigator: 'iria', speed: 35, pace: 'normal' }, { type: 'confirm' },
      { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [1, 2] }, { type: 'confirm' },
      { type: 'begin', id: 'event', target: 'encounter' }, { type: 'roll', face: 1 }, { type: 'tactical', board }]
    const start: Command = { type: 'spellCheck', cast }
    const rolling = replay([...commands, start], undefined)
    expect(rolling.pending?.spellCast).toMatchObject({ key: cast.key, d20: [19] })
    expect(advance(rolling, { type: 'spellApply', key: cast.key })).toBeUndefined()
    expect(advance(rolling, { type: 'tactical', board })).toBeUndefined()
    expect(advance(rolling, { type: 'confirm' })).toBeUndefined()
    const saved: Command = { type: 'spellDamage', key: cast.key, damage: recorded }
    const log = [...commands, start, saved].map(command => decodeCommand(JSON.parse(JSON.stringify(command)))!)
    const resumed = replay(log, undefined)
    expect(resumed.pending?.spellCast?.rolled).toEqual(recorded)
    const finished = advance(resumed, { type: 'spellApply', key: cast.key })!
    expect(finished.pending?.tactical?.enemies.map(enemy => [enemy.hp, enemy.conditions])).toEqual([[5, ['burning']], [6, ['burning']], [10, []]])
    expect(finished.pending?.tactical?.acted?.heroIds).toEqual([1])
    expect(advance(finished, { type: 'spellApply', key: cast.key })).toBeUndefined()
    expect(advance(finished, start)).toBeUndefined()
    const tracked = applyCastToSheet(wizard, resumed.pending!.spellCast!, true, 0)!
    expect(tracked.tracking).toMatchObject({ mana: 1, soloCombatReceipts: [cast.key] })
    expect(applyCastToSheet(tracked, resumed.pending!.spellCast!, true, 0)).toBe(tracked)
  })

  it('aplica o dado extra de Fraqueza sem Armadura e ignora alvo imune', () => {
    const plan = prepareCast(board, { ...burn, overrides: [
      { token: token(1), relation: 'weak' }, { token: token(2), relation: 'immune' },
    ] }, wizard)!
    const cast = { key: 'cast-weak', plan, d20: [20], rolled: { benefit: 'damage' as const, dice: [[3]], weak: [2] } }
    expect(validCastDamage(cast, cast.rolled)).toBe(true)
    expect(castHarm(cast, plan.targets[0]!, 9)).toBe(5 + plan.attribute!)
    const applied = applyCastToBoard(board, cast)
    expect(applied.enemies[0]?.conditions).toContain('burning')
    expect(applied.enemies[1]).toMatchObject({ hp: 10, conditions: [] })
  })

  it('confere o Toque e a Mana, registra a Concentração voluntária e reaplica o custo da falha uma vez', () => {
    const ward = { ...newCastDraft(1, 'ward'), delivery: 'touch' as const, focus: true }
    expect(prepareCast(board, { ...ward, targets: [token(2, 'hero')] }, wizard)).toBeUndefined()
    const plan = prepareCast(board, { ...ward, targets: [token(1, 'hero')] }, wizard)!
    const cast = rollCast('cast-ward', plan)
    expect(cast.d20).toEqual([])
    expect(applyCastToSheet({ ...wizard, tracking: { ...wizard.tracking, concentration: ['light'] } }, cast, true, 0)?.tracking)
      .toMatchObject({ mana: 4, concentration: ['ward'] })
    expect(castSkills(deriveCharacter(wizard), 'burn')[0]?.id).toBe('arcana')
    expect(prepareCast(board, burn, { ...wizard, tracking: { ...wizard.tracking, mana: 2 } })).toBeUndefined()
    const failed = { key: 'cast-fail', plan: prepareCast(board, burn, wizard)!, d20: [1] }
    const result = applyCastToSheet(wizard, failed, true, 0)!
    expect(currentResources(deriveCharacter(result), result.tracking).mana).toBe(1)
    expect(applyCastToSheet(result, failed, true, 0)).toBe(result)
    expect(applyCastToBoard(board, failed).enemies).toEqual(board.enemies)
  })

  it('encerra Cego e Enjoado com Curar, preservando outros estados e a Ação normal durante um crítico', () => {
    const target = token(1, 'hero')
    const plan = prepareCast(board, { ...newCastDraft(1, 'cure'), delivery: 'touch', targets: [target] }, wizard)!
    const cast = rollCast('cast-cure', plan)
    const sick = { ...wizard, tracking: { ...wizard.tracking, conditions: [
      { id: 'blinded' as const }, { id: 'sickened' as const }, { id: 'prone' as const },
    ] } }
    const healed = applyCastToSheet(sick, cast, true, 0, plan.targets[0])!
    expect(healed.tracking?.conditions).toEqual([{ id: 'prone' }])
    expect(healed.tracking?.mana).toBe(4 - plan.price)
    const alreadyActed = { ...board, acted: { heroIds: [1, 2], enemyIds: [] } }
    expect(applyCastToBoard(alreadyActed, cast, false).acted).toEqual(alreadyActed.acted)
  })
})
