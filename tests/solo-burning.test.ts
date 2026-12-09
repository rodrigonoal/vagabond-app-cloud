import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import { isGmEncounter, newEncounter } from '@vagabond/domain/gm-table'
import { readSheetTracking } from '@vagabond/domain/sheet-tracking'
import { applyEnemyBurn, applyHeroBurn, burnCondition, burnDamage, burnEnemy, enemyBurnDice, heroBurnDice, isBurnRolls } from '../apps/web/src/solo/combat-burning'
import { planCombatUse } from '../apps/web/src/solo/combat-alchemy'
import { advance, initialState } from '../apps/web/src/solo/engine'
import { decodeCommand } from '../apps/web/src/solo/library'
import { advancedPlayClass } from './fixtures/class-play'

const arcana = { source: 'burn:1', element: 'fire' } as const
const flask = { source: 'acid-basic:1', element: 'acid' } as const
const board = { ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 },
  enemies: [{ id: 1, name: 'Alvo', armor: 9, hp: 12, maxHp: 12, morale: 6, attacks: '', conditions: [] }] }
const enemyTurn = { passes: 0, checked: [], log: [], turn: { round: 1, damage: 0 } }
const base = { ...initialState(), party: ['iria'], pending: { id: 'event' as const, face: 1, target: 'encounter', tactical: board } }

describe('Em Chamas na Mesa Solo', () => {
  it('combina fontes distintas, renova a mesma fonte e resolve os dados antes da defesa', () => {
    let tactical = burnEnemy(board, 1, 4, arcana, 'Combustão')
    tactical = burnEnemy(tactical, 1, 6, arcana, 'Combustão')
    tactical = burnEnemy(tactical, 1, 4, flask, 'Ácido')
    expect(isGmEncounter(JSON.parse(JSON.stringify(tactical)))).toBe(true)
    const dice = enemyBurnDice(tactical.enemies[0])
    expect(dice.map(die => die.sides)).toEqual([6, 4])
    const command = { type: 'burnEnemyTurn' as const, actor: 1, round: 1, rolls: dice.map(die => ({ ...die, face: 1 })) }
    const enemy = advance({ ...base, pending: { ...base.pending, tactical, opposition: enemyTurn } }, decodeCommand(command)!)!
    expect(enemy.pending.tactical.enemies[0]).toMatchObject({ hp: 10, armor: 9, conditions: ['burning'], counters: [{ value: 4 }] })
    expect(enemy.pending.tactical.acted?.enemyIds ?? []).toEqual([])
    expect(enemy.pending.health).toEqual([{ name: 'Alvo', round: 1, before: 12, after: 10 }])
    expect(advance(enemy, command)).toBeUndefined()
    const next = applyEnemyBurn(enemy.pending.tactical, 1, [{ ...dice[0]!, sides: 4, face: 1 }])
    expect(next.enemies[0]).toMatchObject({ hp: 9, conditions: [], counters: [] })
    const manuallyCleared = { ...tactical, enemies: tactical.enemies.map(entry => ({ ...entry, conditions: [] })) }
    expect(enemyBurnDice(burnEnemy(manuallyCleared, 1, 4, arcana, 'Combustão').enemies[0])).toHaveLength(1)
  })

  it('lê registros antigos do mapa e preserva condições manuais sem dado na ficha', () => {
    const [enemy] = board.enemies
    expect(enemyBurnDice({ ...enemy!, conditions: ['burning'], counters: [{ id: 2, name: 'Em Chamas / Burning', value: 4 }] }))
      .toEqual([{ source: '2', sides: 4 }])
    const manual = { id: 'burning', note: 'Determinada pelo mestre' } as const
    const old = { id: 'burning', note: 'Cd4 · Dragão' } as const
    const conditions = burnCondition(burnCondition([manual, old], 6, arcana, 'Combustão'), 4, arcana, 'Combustão')
    const tracked = readSheetTracking(JSON.parse(JSON.stringify({ conditions })))!
    const dice = heroBurnDice(tracked.conditions)
    expect(dice.map(die => die.sides)).toEqual([4, 6])
    expect(applyHeroBurn(conditions, dice.map(die => ({ ...die, face: 1 })))).toEqual([manual,
      { id: 'burning', note: 'Cd4 · Combustão', burning: arcana }])
  })

  it('aplica a resistência dracônica, a fraqueza e a imunidade do tipo sem alterar os dados regressivos', () => {
    const conditions = burnCondition(burnCondition(undefined, 4, arcana, 'Combustão'), 4, flask, 'Ácido')
    const reported = heroBurnDice(conditions, 'fire').map(die => ({ ...die, face: 3 }))
    expect(reported.map(die => die.defense)).toEqual(['half', undefined])
    expect(burnDamage(reported)).toBe(4)
    const [target] = board.enemies
    const troll = burnEnemy({ ...board, enemies: [{ ...target!, profileId: 'troll' }] }, 1, 6, arcana, 'Combustão')
    const rolls = enemyBurnDice(troll.enemies[0]).map(die => ({ ...die, face: 1, extra: 6 }))
    expect(isBurnRolls(rolls)).toBe(true)
    expect(isBurnRolls(rolls.map(die => ({ ...die, extra: undefined })))).toBe(false)
    expect(applyEnemyBurn(troll, 1, rolls).enemies[0]).toMatchObject({ hp: 5, counters: [{ value: 4 }] })
    const dragon = burnEnemy({ ...board, enemies: [{ ...target!, name: 'Dragão vermelho', profileId: 'dragon-hatchling' }] }, 1, 4, arcana, 'Combustão')
    const resisted = enemyBurnDice(dragon.enemies[0]).map(die => ({ ...die, face: 1 }))
    expect(resisted[0]?.defense).toBe('immune')
    expect(applyEnemyBurn(dragon, 1, resisted).enemies[0]).toMatchObject({ hp: 12, conditions: [], counters: [] })
  })

  it('retoma o dano salvo uma vez, depois permite usar a Ação para apagar as chamas', () => {
    const conditions = burnCondition(undefined, 4, arcana, 'Combustão')
    const command = { type: 'burnHeroTurn' as const, key: 'burn-iria', actor: 1, round: 1, name: 'Iria', hp: 10,
      rolls: heroBurnDice(conditions).map(die => ({ ...die, face: 3 })) }
    const staged = advance(base, decodeCommand(command)!)!
    expect(staged.pending.burnReview).toMatchObject({ key: command.key, rolls: command.rolls })
    expect(advance(staged, command)).toBeUndefined()
    const done = advance(staged, { type: 'burnHeroApply', key: command.key })!
    expect(done.pending.opposition.log.at(-1)?.text[0]).toContain('−3 PV')
    expect(advance(done, command)).toBeUndefined()
    const choices = { ...advancedPlayClass('alchemist', 4), name: 'Iria', pack: 'alchemist', tracking: { hp: 7, conditions } }
    const extinguish = planCombatUse(choices, deriveCharacter(choices), {
      type: 'combatUse', key: 'use-end-fire', actor: 1, round: 1, cost: 'action', use: 'extinguish', item: 'burning',
    })!
    expect(extinguish.updated.tracking?.conditions).toEqual([])
    const confirmed = advance(advance(done, decodeCommand(extinguish.result)!)!, { type: 'combatUseApply', key: 'use-end-fire' })!
    expect(confirmed.pending.tactical.acted?.heroIds).toEqual([1])
    expect(confirmed.pending.movement.spent[1]?.usedAction).toBe(true)
  })
})
